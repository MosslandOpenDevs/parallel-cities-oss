#!/usr/bin/env python3
"""Reduce August 2025 city bike endpoints to anonymous station-hour counts.

Run with a separate directory for original downloads. Only the resulting
aggregates are used by the app. See BIKES.md for assumptions and credits.
"""
from collections import Counter, defaultdict
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import unicodedata
import zipfile

ROOT = Path(__file__).resolve().parent.parent
FILES = {
    "oslo.csv": "https://data.urbansharing.com/oslobysykkel.no/trips/v1/2025/08.csv",
    "bergen.csv": "https://data.urbansharing.com/bergenbysykkel.no/trips/v1/2025/08.csv",
    "trondheim.csv": "https://data.urbansharing.com/trondheimbysykkel.no/trips/v1/2025/08.csv",
    "toronto.zip": "https://opendata.toronto.ca/toronto.parking.authority/bike-share-toronto-ridership-data/bikeshare-ridership-2025.zip",
    "montreal.zip": "https://cdn.bixi.com/wp-content/uploads/2026/02/DonneesOuvertes2025_010203040506070809101112.zip",
    "taipei.zip": "https://tcgbusfs.blob.core.windows.net/dotapp/youbike_second_ticket_opendata/2025/2025-08/202508_YouBike2.0%E7%A5%A8%E8%AD%89%E5%88%B7%E5%8D%A1%E8%B3%87%E6%96%99.zip",
    "buenosaires.zip": "https://cdn.buenosaires.gob.ar/datosabiertos/datasets/transporte-y-obras-publicas/bicicletas-publicas/recorridos-realizados-2025.zip",
    "helsinki.csv": "https://dev.hsl.fi/citybikes/od-trips-2025/2025-08.csv",
}
NORWAY = {"oslo", "bergen", "trondheim"}
START_HOURS = (6, 16)
DAYS = range(4, 32)
TRAIN = range(4, 11)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


@contextmanager
def records(file):
    if file.suffix == ".zip":
        with zipfile.ZipFile(file) as z:
            names = [n for n in z.namelist() if n.lower().endswith(".csv")]
            if file.stem == "toronto":
                names = [name for name in names if "2025_08" in name]
            require(len(names) == 1, "Expected one monthly or annual table")
            with z.open(names[0]) as stream:
                charset = "cp1252" if file.stem == "toronto" else "utf-8-sig"
                with io.TextIOWrapper(stream, encoding=charset, newline="") as f:
                    yield csv.reader(f)
    else:
        with file.open(encoding="utf-8-sig", newline="") as f:
            yield csv.reader(f)


def columns(city, rows):
    # Each pair identifies one timestamp and its station name.
    # Do not group trips by account, vehicle or rider.
    if city == "taipei":
        return ((0, 1), (2, 3))
    header = next(rows)
    a, b, c, d = {
        "montreal": ("STARTTIMEMS", "STARTSTATIONNAME", "ENDTIMEMS", "ENDSTATIONNAME"),
        "helsinki": ("Departure", "Departure station name", "Return", "Return station name"),
        "buenosaires": ("fecha_origen_recorrido", "nombre_estacion_origen",
                        "fecha_destino_recorrido", "nombre_estacion_destino"),
        "toronto": ("Start_Time", "Start_Station_Id", "End_Time", "End_Station_Id"),
    }.get(city, ("started_at", "start_station_name", "ended_at", "end_station_name"))
    return ((header.index(a), header.index(b)), (header.index(c), header.index(d)))


def tallies(file):
    city = file.stem
    # The Montreal archive gives Unix milliseconds. America/Toronto (EDT)
    # was UTC-04 throughout the selected weeks. Norwegian files use UTC.
    first = int(datetime.fromisoformat("2025-08-04T00:00:00-04:00").timestamp()) * 1000
    after = first + 28 * 86400000
    hourly = defaultdict(Counter)
    seen = Counter()
    aliases = defaultdict(Counter)
    with records(file) as source:
        endpoints = columns(city, source)
        at_least = 1 + max(max(pair) for pair in endpoints)
        for row in source:
            if len(row) < at_least:
                seen["short"] += 1
                continue
            # The Toronto August 2025 archive repeats the origin label in
            # the destination-name field, even for distinct station IDs.
            # Use endpoint IDs. Derive display names only from departures.
            if city == "toronto":
                require(row[4] != "Start_Station_Name", "Duplicate header")
                if row[endpoints[0][1]] != row[endpoints[1][1]] and row[4] == row[7]:
                    seen["misleadingDestinationName"] += 1
                if row[4] and row[endpoints[0][0]][:10] < "2025-08-11":
                    aliases[row[endpoints[0][1]].strip()][row[4].strip()] += 1
            for kind, (time, place) in enumerate(endpoints):
                stamp = row[time]
                if city == "montreal":
                    if not (len(stamp) == 13 and stamp.isdigit()):
                        continue
                    ms = int(stamp)
                    if not first <= ms < after:
                        continue
                    offset = (ms - first) // 3600000
                    day, hour = offset // 24 + 4, offset % 24
                else:
                    if len(stamp) < 13 or not stamp.startswith("2025-08-"):
                        continue
                    day, hour = int(stamp[8:10]), int(stamp[11:13])
                    if city in NORWAY:
                        require(stamp.endswith("+00:00"), "Expected UTC source stamps")
                        hour += 2
                        day += hour // 24
                        hour %= 24
                    if day not in DAYS:
                        continue
                if not (6 <= hour < 12 or 16 <= hour < 22):
                    continue
                label = unicodedata.normalize("NFC", row[place].strip())
                if not label or label.lower() in {"null", "nan", "none", "0", "-"}:
                    continue
                if city == "buenosaires":
                    label = re.sub(r"^\d+\s*-\s*", "", label).strip()
                if not label:
                    continue
                hourly[label][day, hour, kind] += 1
                seen["starts" if kind == 0 else "returns"] += 1
    require(seen["starts"] and seen["returns"], "Empty source")
    return hourly, seen, aliases


def week_totals(counts):
    delta = []
    volume = 0
    days = 0
    for d in TRAIN:
        a, b = [sum(counts[d, h, side] for h in range(6, 12)) for side in (0, 1)]
        volume += a+b
        if a+b:
            days += 1
        if d <= 8:
            delta.append(a-b)
    return sum(delta), volume, days


def panel(hourly):
    # Freeze the sites before inspecting the three subsequent weeks.
    stats = {k: week_totals(v) for k, v in hourly.items()}
    sites = [k for k, (_, _, days) in stats.items() if days >= 6]
    require(len(sites) >= 3, "Too few instrumented stations")
    high = min(sites, key=lambda k: (-stats[k][0], k))
    low = min((k for k in sites if k != high), key=lambda k: (stats[k][0], k))
    busy = min((k for k in sites if k not in {high, low}), key=lambda k: (-stats[k][1], k))
    return [high, low, busy]


def reduce(file):
    hourly, totals, aliases = tallies(file)
    stations = panel(hourly)
    require(len(set(stations)) == 3, "Bad selection")
    result = []
    for name in stations:
        counts = hourly[name]
        require(0 < len(name) < 180 and name[0] not in "=+-@",
                "Unexpected station label")
        blocks = [[counts[d, shift + h, side] for shift in START_HOURS
                   for h in range(6) for side in (0, 1)] for d in DAYS]
        require(sum(sum(b) for b in blocks) == sum(counts.values()), "Missing events")
        display = name
        if file.stem == "toronto":
            require(name.isdigit() and aliases[name], "Missing departure label")
            label = min(aliases[name], key=lambda x: (-aliases[name][x], x))
            display = name + " · " + label
            print(display, aliases[name][label], flush=True)
        result.append({"name": display, "blocks": blocks})
    print(file.stem, len(hourly), dict(totals), [(k,week_totals(hourly[k])) for k in stations],flush=True)
    return {"sha256":digest(file), "stations": result}


def build(rows):
    for city in rows:
        require(city.isalpha(), "Invalid key")
    return ("// Hourly station counts. Codes and attribution in BIKES.md.\n"
            "export const bikeRecords = " +
            json.dumps(rows, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
            + ";\n")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder", type=Path)
    p.add_argument("--fetch", action="store_true", help="Download missing originals")
    p.add_argument("--check", action="store_true", help="Compare with the bundled aggregate")
    args = p.parse_args()
    source = args.folder.resolve()
    require(ROOT not in (source, *source.parents), "Keep source files outside the repository")
    source.mkdir(exist_ok=True, parents=True, mode=0o700)
    data = {}
    for name, link in FILES.items():
        file = source / name
        if args.fetch and not file.is_file():
            partial = file.with_suffix(file.suffix+".part")
            require(not partial.is_symlink(), "Unexpected symbolic link")
            subprocess.run(["curl", "-fsSL", "--max-time", "2400", "--retry", "2",
                            "-o", str(partial), link], check=True)
            partial.replace(file)
        data[file.stem] = reduce(file)
    js = build(data)
    output = ROOT / "bike-data.js"
    if args.check:
        require(js == output.read_text(encoding="utf-8"), "A file or aggregate has changed")
    else:
        output.write_text(js, encoding="utf-8")


if __name__ == "__main__":
    main()
