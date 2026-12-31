#!/usr/bin/env python3
"""Extract local August 2025 count series. Keep source files outside the checkout."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import argparse
import csv
import hashlib
import io
import json
import subprocess
import time
import zipfile

ROOT = Path(__file__).resolve().parent.parent
URLS = {
    "buenos-aires.zip": "https://cdn.buenosaires.gob.ar/datosabiertos/datasets/sbase/subte-viajes-molinetes/molinetes-2025.zip",
    "taipei-aug.csv": "https://tcgmetro.blob.core.windows.net/stationod/%E8%87%BA%E5%8C%97%E6%8D%B7%E9%81%8B%E6%AF%8F%E6%97%A5%E5%88%86%E6%99%82%E5%90%84%E7%AB%99OD%E6%B5%81%E9%87%8F%E7%B5%B1%E8%A8%88%E8%B3%87%E6%96%99_202508.csv",
    "sea.csv": "https://data.seattle.gov/resource/65db-xm6k.csv?%24where=date+between+%272025-01-01T00%3A00%3A00%27+and+%272025-12-31T23%3A00%3A00%27&%24order=date&%24limit=10000",
    "zh.csv": "https://data.stadt-zuerich.ch/dataset/ted_taz_verkehrszaehlungen_werte_fussgaenger_velo/download/2025_verkehrszaehlungen_werte_fussgaenger_velo.csv",
    "mexico.csv": "https://ecobici.cdmx.gob.mx/wp-content/uploads/2025/09/2025-08.csv",
    "mta-aug.csv": "https://data.ny.gov/resource/5wq4-mkjj.csv?%24select=transit_timestamp%2Cstation_complex_id%2Csum%28ridership%29+as+riders&%24where=station_complex_id+in+%28%27611%27%2C%27610%27%29+and+transit_mode%3D%27subway%27+and+transit_timestamp+between+%272025-08-01T00%3A00%3A00%27+and+%272025-08-31T23%3A00%3A00%27&%24group=transit_timestamp%2Cstation_complex_id&%24order=transit_timestamp%2Cstation_complex_id&%24limit=2000",
    "paris-2025.zip": "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/comptage-velo-historique-donnees-compteurs/attachments/2025_comptage_velo_donnees_compteurs_zip",
    "dublin.csv": "https://data.smartdublin.ie/dataset/cc421859-1f4f-43f6-b349-f4ca0e1c60fa/resource/ca145381-cedf-475a-9b96-6e43b76c8a98/download/pedestrian-counts-1-jan-31-december-2025.csv"
}
DAYS = [f"2025-08-{day:02}" for day in range(1, 32)]
PAIRS = [
    "100057445-104057445", "100057445-101057445",
    "100050876-102050876", "100050876-103050876",
]
MTA = ["610","611"]


def check(condition, message):
    if not condition:
        raise ValueError(message)


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.reader(stream)


def sample_dates():
    for day in [4, 9]:
        for hour in range(6, 23):
            yield day, hour, f"sg-2025-08-{day:02}-{hour}.json"


def get_files(cache, fetch):
    sources = dict(URLS)
    for day, hour, filename in sample_dates():
        sources[filename] = (
            "https://api.data.gov.sg/v1/transport/taxi-availability"
            f"?date_time=2025-08-{day:02}T{hour:02}:00:00"
        )
    delayed = False
    for name, url in sources.items():
        path = cache / name
        check(not path.is_symlink(), f"unexpected link: {name}")
        if path.is_file():
            continue
        if not fetch:
            raise FileNotFoundError(name)
        if delayed:
            time.sleep(2)
        temp = path.with_name(path.name + ".part")
        check(not temp.is_symlink(), name)
        subprocess.run(["curl", "-fLsS", "--compressed", "--proto", "=https",
                        "--connect-timeout", "15", "--max-time", "240",
                        "--retry", "2", "-o", temp, url], check=True)
        temp.chmod(0o600)
        temp.replace(path)
        delayed = True


def numbers(row):
    out = []
    for v in row:
        n = float("".join(v.split()).replace(",", "."))
        check(n >= 0 and n.is_integer(), "invalid value")
        out.append(int(n))
    return out


def to_day(rows, step=60):
    minutes_per_day = 1440
    per_day = minutes_per_day // step
    values = {d: [None] * per_day for d in DAYS}
    for ts, vs in rows:
        dt = datetime.fromisoformat(ts)
        day = dt.date().isoformat()
        slot = (dt.hour * 60 + dt.minute) // step
        check(not (dt.second or dt.microsecond or dt.minute % step), "unaligned")
        check(values[day][slot] is None, "duplicate " + ts)
        values[day][slot] = numbers(vs)
    for day, v in values.items():
        check(None not in v, "missing " + day)
    return values


def seattle(file):
    it = rows(file)
    check(next(it)[2:] == ["fremont_bridge_nb", "fremont_bridge_sb"], "Seattle columns")
    for dt, total, n, s in it:
        if dt.startswith("2025-08-"):
            check(int(n)+int(s)==int(total), "directions")
            yield dt, [n, s]


def dublin(file):
    it = rows(file)
    header = next(it)
    for idx, name in [(19,"College Green/Church Lane"),(43,"Grafton st/Monsoon")]:
        check(header[idx] == name, f"Dublin column {idx}")
    for row in it:
        if row[0][2:10] == "/08/2025":
            dt = datetime.strptime(row[0], "%d/%m/%Y %H:%M")
            yield dt.isoformat(), [row[19], row[43]]


def zurich(file):
    it = rows(file)
    check(next(it)[:4] == ["FK_STANDORT","DATUM","VELO_IN","VELO_OUT"], "Zürich columns")
    for row in it:
        if row[0] == "2989" and row[1].startswith("2025-08-"):
            check(row[-2:] == ["2682278","1248324"], "LV95")
            yield row[1], row[2:4]


def paris(file):
    out = {}
    with zipfile.ZipFile(file) as archive:
        names = [name for name in archive.namelist() if name.lower().endswith(".csv")]
        check(len(names) == 1, "Paris archive")
        with archive.open(names[0]) as stream:
            it = csv.reader(io.TextIOWrapper(stream,encoding="cp1252",errors="replace"))
            header = next(it)
            check(header[0] == "Identifiant du compteur", "Paris header")
            for row in it:
                if row[0] not in PAIRS or not row[5].startswith("2025-08-"):
                    continue
                dt = row[5].strip()
                check(dt.endswith("+0200"), "Paris CEST")
                slot = out.setdefault(dt[:19],[None]*4)
                index = PAIRS.index(row[0])
                check(slot[index] is None, "Paris duplicate")
                slot[index] = row[4]
    check(all(None not in v for v in out.values()), "Paris missing counts")
    return to_day(out.items())


def newyork(file):
    out = {}
    it = rows(file)
    check(next(it) == ["transit_timestamp", "station_complex_id", "riders"], "MTA fields")
    for ts, station, count in it:
        check(station in MTA, "unknown station")
        slot = out.setdefault(ts, [None, None])
        idx = MTA.index(station)
        check(slot[idx] is None, "MTA duplicate")
        slot[idx] = count
    check(all(None not in v for v in out.values()), "MTA missing estimates")
    return to_day(out.items())


def mexico(file):
    # Only the last six fields (station and time) are used.
    it = rows(file)
    check(next(it)[-6:] == ["Ciclo_Estacion_Retiro", "Fecha_Retiro", "Hora_Retiro",
                             "Ciclo_EstacionArribo", "Fecha_Arribo", "Hora_Arribo"],
          "ECOBICI columns")
    totals = {d:[[0,0] for _ in range(24)] for d in DAYS}
    records = 0
    for row in it:
        if not row:
            continue
        records += 1
        check(len(row)>=6, "ECOBICI short row")
        for direction, (station, day, stamp) in enumerate([row[-6:-3],row[-3:]]):
            if station != "027" or not day.endswith("/08/2025"):
                continue
            dt = datetime.strptime(day+" "+stamp, "%d/%m/%Y %H:%M:%S")
            totals[dt.date().isoformat()][dt.hour][direction] += 1
    check(records == 1610967, "unexpected ECOBICI file size")
    return totals


def taipei(file):
    # Exactly two directed station pairs. Unreported 02-04 hours stay absent.
    first, second = "台北車站", "西門"
    hours = ["00","01"]+[f"{i:02}" for i in range(5,24)]
    data = {d: {h:[None,None] for h in hours} for d in DAYS}
    it = rows(file)
    check(next(it) == ["日期", "時段", "進站", "出站", "人次"], "Taipei fields")
    for day, hour, start, end, val in it:
        if start == first and end == second:
            idx = 0
        elif start == second and end == first:
            idx = 1
        else:
            continue
        slot = data[day][hour]
        check(slot[idx] is None, "duplicate Taipei pair")
        slot[idx] = int(val)
    check(all(None not in slot for d in data.values() for slot in d.values()), "Taipei missing")
    return {d: [[int(h),*v] for h,v in items.items()] for d,items in data.items()}



def buenos_aires(file):
    # The monthly archive contains groups with different day/month notation.
    # These two gate IDs have day-first strings for all 31 days and no gaps
    # in 15:00 <= bin start < 19:30. Do not aggregate a whole station.
    ids = ["LineaC_Constitucion_Turn24","LineaC_Retiro_Turn07"]
    days = {d:[[None,None] for _ in range(18)] for d in DAYS}
    with zipfile.ZipFile(file) as archive:
        matches = [s for s in archive.namelist() if "202508_PAX15min-ABC" in s]
        check(len(matches)==1,"expected August ABC file")
        with archive.open(matches[0]) as stream:
            it = csv.reader(io.TextIOWrapper(stream,encoding="utf-8-sig",newline=""))
            check(next(it)[0].split(";")[-1]=="pax_TOTAL","passage count")
            for [row] in it:
                d,stamp,end,line,gate,place,paid,passes,other,n=row.split(";")
                if gate not in ids:
                    continue
                check(line=="LineaC" and d.split("/")[1]=="8","mixed date order")
                if not "15:00:00"<=stamp<"19:30:00":
                    continue
                t = datetime.strptime(d+" "+stamp,"%d/%m/%Y %H:%M:%S")
                idx = ids.index(gate)
                slot = days[t.date().isoformat()][(t.hour-15)*4+t.minute//15]
                check(t.minute%15==0 and slot[idx] is None,"duplicate or invalid interval")
                check((t+timedelta(minutes=15)).strftime("%H:%M:%S")==end, "invalid end")
                slot[idx] = int(n)
    check(all(None not in v for hours in days.values() for v in hours),"missing gate interval")
    return days



def singapore(cache):
    dataset = {}
    for day, hour, name in sample_dates():
        data = json.loads((cache/name).read_bytes())
        check(len(data["features"]) == 1, "taxi snapshot")
        feature = data["features"][0]
        stamp = datetime.fromisoformat(feature["properties"]["timestamp"])
        expected = datetime(2025,8,day,hour,0,0,tzinfo=timezone(timedelta(hours=8)))
        check(timedelta(0) < expected - stamp <= timedelta(seconds=60), "unexpected sample time")
        count = feature["properties"]["taxi_count"]
        check(count == len(feature["geometry"]["coordinates"]) and count>0, "taxi total")
        dataset.setdefault(stamp.date().isoformat(),[]).append([stamp.isoformat(),count])
    return dataset


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    cache = args.cache.resolve()
    if cache == ROOT or ROOT in cache.parents:
        parser.error("Downloads must stay outside the checkout")
    cache.mkdir(exist_ok=True, parents=True, mode=0o700)
    get_files(cache, args.fetch)
    shared = {
        "seattle": to_day(seattle(cache/"sea.csv")),
        "dublin": to_day(dublin(cache/"dublin.csv")),
        "zurich": to_day(zurich(cache/"zh.csv"),15),
        "newyork": newyork(cache/"mta-aug.csv"),
        "singapore": singapore(cache),
        "mexico": mexico(cache/"mexico.csv"),
        "buenosaires": buenos_aires(cache/"buenos-aires.zip"),
        "taipei": taipei(cache/"taipei-aug.csv"),
    }
    derived = paris(cache/"paris-2025.zip")
    for key, values in (list(shared.items()) + [("paris",derived)]):
        items = [v for day in values.values() for v in day]
        columns = list(zip(*items))
        print(key, len(items), [sum(v) for v in columns if isinstance(v[0],int)])
    for name, var, data, note in [
        ("world-counts.js", "counts", shared,
         "Selected August 2025 counts. See COUNTERS.md for credits, terms and scope."),
        ("world-paris.js", "parisCounts", derived,
         "Derived database © Ville de Paris, Paris Data, ODbL 1.0. https://opendatacommons.org/licenses/odbl/1-0/"),
    ]:
        lines = ["// "+note, "export const "+var+" = {"]
        for key, values in data.items():
            lines.append(json.dumps(key)+":"+json.dumps(values,separators=(",",":"))+",")
        lines += ["};",""]
        raw = "\n".join(lines).encode()
        dest = ROOT/name
        if args.check:
            check(dest.read_bytes() == raw, "changed "+name)
        else:
            dest.write_bytes(raw)
        print(name, hashlib.sha256(raw).hexdigest())


if __name__ == "__main__":
    main()
