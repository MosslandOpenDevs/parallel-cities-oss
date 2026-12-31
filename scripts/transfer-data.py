#!/usr/bin/env python3
"""Build or verify dated bus connections from Kujala et al.'s city archives.

Give a directory containing the original ZIPs. The inputs and optional
downloads are kept outside this project. No walking distances are used.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import sqlite3
import tempfile
import urllib.request
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SOURCE = "https://zenodo.org/records/1186215/files/"


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def path_for(folder, key, info, fetch):
    f = folder / (key + ".zip")
    if fetch and not f.exists():
        folder.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=folder, delete=False) as output:
            tmp = Path(output.name)
            try:
                with urllib.request.urlopen(SOURCE + f.name + "?download=1", timeout=300) as source:
                    shutil.copyfileobj(source, output)
                output.flush()
                require(digest(tmp) == info["sha256"], key + " · unexpected checksum")
                tmp.replace(f)
            finally:
                tmp.unlink(missing_ok=True)
    require(digest(f) == info["sha256"], key + " · unexpected input")
    return f


def digest(f):
    h = hashlib.sha256()
    with f.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def clean(name):
    return re.sub(r"\s+", " ", name.strip())


def part(db, date, trip, first, last, stops, edges):
    trips = db.execute("""
      SELECT r.route_I, r.name, r.type, d.day_start_ut
      FROM days d JOIN trips t ON d.trip_I=t.trip_I
      JOIN routes r ON r.route_I=t.route_I
      WHERE d.date=? AND t.trip_I=?
    """, (date, trip)).fetchall()
    require(len(trips) == 1, (date, trip))
    route, label, mode, midnight = trips[0]
    require(mode == 3, (trip, mode))
    path = list(db.execute("""
      SELECT s.stop_I,t.arr_time_ds,t.dep_time_ds,s.name,s.lat,s.lon
      FROM stop_times t JOIN stops s ON s.stop_I=t.stop_I
      WHERE t.trip_I=? ORDER BY t.seq
    """, (trip,)))
    ids = [v[0] for v in path]
    require(ids.count(first) == ids.count(last) == 1 and ids.index(first) < ids.index(last), trip)
    items = path[ids.index(first):ids.index(last)+1]
    events = []
    for stop, arrive, leave, name, lat, lon in items:
        require(0 <= arrive <= leave < 86400, stop)
        stops[stop] = [clean(name), round(lat, 6), round(lon, 6)]
        if events:
            prior = events[-1]
            require(prior[2] <= arrive, trip)
            edges.add((prior[0], stop, midnight + prior[2], midnight + arrive, trip, route))
        events.append([stop, arrive, leave])
    return {"id": trip, "route": route, "name": clean(label), "events": events}


def window(db, date, row, stops, edges):
    arriving, departing, later, origin, hub, destination = row
    first = part(db, date, arriving, origin, hub, stops, edges)
    main = part(db, date, departing, hub, destination, stops, edges)
    next_bus = part(db, date, later, hub, destination, stops, edges)
    require(main["name"] != first["name"] and main["route"] == next_bus["route"], row)
    require([e[0] for e in main["events"]] == [e[0] for e in next_bus["events"]], row)
    a, b = first["events"][-1][1], main["events"][0][2]
    c, d = next_bus["events"][0][2], main["events"][-1][1]
    e = next_bus["events"][-1][1]
    require(all(s % 60 == 0 for s in [first["events"][0][2], a, b, c, d, e]), row)
    require(120 <= b-a <= 360 and c-b >= 14*60 and e-d >= 12*60, row)
    # Use the two earliest services of this route to the chosen destination
    # once a passenger can board. No inference about other route options.
    available = list(db.execute("""
      SELECT DISTINCT t.trip_I, u.dep_time_ds, v.arr_time_ds FROM trips t
      JOIN days y ON t.trip_I=y.trip_I
      JOIN stop_times u ON u.trip_I=t.trip_I
      JOIN stop_times v ON v.trip_I=t.trip_I
      WHERE y.date=? AND t.route_I=? AND u.stop_I=? AND v.stop_I=?
      AND u.seq < v.seq AND u.dep_time_ds BETWEEN ? AND ?
      ORDER BY u.dep_time_ds, t.trip_I
    """, (date, main["route"], hub, destination, a+60, c)))
    require(available == [(departing, b, d), (later, c, e)], ("other services", row, available))
    return [first, main, next_bus]


def record(path, windows):
    prefix = path.stem + "/"
    with zipfile.ZipFile(path) as z, tempfile.TemporaryDirectory() as directory:
        read = lambda name: z.read(prefix + name).decode("utf-8")
        stats = next(csv.DictReader(io.StringIO(read("stats.csv")), delimiter=";"))
        date = stats["extract_start_date"]
        tmp = Path(directory) / "trips.sqlite"
        with tmp.open("wb") as f, z.open(prefix + "week.sqlite") as stream:
            shutil.copyfileobj(stream, f)
        db = sqlite3.connect(tmp.as_uri() + "?mode=ro&immutable=1", uri=True)
        db.execute("pragma query_only=on")
        db.execute("pragma trusted_schema=off")
        stops, edges = {}, set()
        try:
            samples = [window(db, date, row, stops, edges) for row in windows]
        finally:
            db.close()
        # Independent representation of the same day. Check all adjacent
        # segments with Unix timestamps, route IDs and source trip IDs.
        segments = len(edges)
        selected = {e[4] for e in edges}
        with z.open(prefix + "network_temporal_day.csv") as other:
            rows = csv.reader(io.TextIOWrapper(other, encoding="utf-8"), delimiter=";")
            next(rows)
            for r in rows:
                if int(r[5]) in selected:
                    edges.discard(tuple(int(r[i]) for i in (0, 1, 2, 3, 5, 7)))
        require(not edges, (path.stem, len(edges), sorted(edges)[:2]))
        print(path.stem, date, len(samples), "transfers,", len(stops), "stops,", segments, "links")
    return {"date": date, "stops": stops, "samples": samples}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    folder = args.folder.resolve()
    require(folder != ROOT and ROOT not in folder.parents, "Keep ZIPs outside the checkout")
    spec = json.loads((HERE / "transfer-selections.json").read_text())
    rows = []
    for key, info in spec.items():
        require(bool(re.fullmatch("[a-z]+", key)), key)
        source = path_for(folder, key, info, args.fetch)
        data = record(source, info["windows"])
        rows.append("  " + key + ": " + json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":")) + ",")
    js = "// Selected timetable data · see TRANSFERS.md for sources and terms by city.\n"
    js += "export const timetables = {\n" + "\n".join(rows) + "\n};\n"
    target = ROOT / "transfer-times.js"
    if args.check:
        require(target.read_text() == js, "Timetable output does not match")
    else:
        target.write_text(js)


if __name__ == "__main__":
    main()
