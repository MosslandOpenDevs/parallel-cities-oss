"""Render a small time-zone extract using pinned local source archives.

Python 3.9+, pyshp 2.3.1, zic. No run-time lookup or network access.
"""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
import subprocess
import tarfile
import tempfile
from zoneinfo import ZoneInfo

import shapefile


DATA = "01b4a91cec5167ed48c11e8ab78f2048cead78ce94b0cafcad0ae8c5a3044d3d"
PLACES = "2963ee08f7743f13f37d5243acd77a2f7a510e26a36c7e04b920f1b381f2b251"
SOURCES = "africa antarctica asia australasia europe northamerica southamerica etcetera backward".split()
RADIUS = 3 * 24 * 60
TABLE = Path(__file__).with_name("clock-selections.json")


def require(test, err):
    if not test:
        raise ValueError(err)


def check(path, fingerprint):
    require(path.is_file() and path.stat().st_size < 1_048_576, path)
    require(sha256(path.read_bytes()).hexdigest() == fingerprint, "source hash " + path.name)


def read_clock(archive, root):
    with tarfile.open(archive, "r:gz") as tar:
        require(tar.extractfile("version").read().strip() == b"2026f", "version")
        for entry in SOURCES:
            member = tar.getmember(entry)
            require(member.isfile() and member.size < 2**20, entry)
            (root / entry).write_bytes(tar.extractfile(member).read())
    subprocess.run(["zic", "-d", "zones", *SOURCES], cwd=root, check=True)


def part(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def emit(key, rows):
    return "export const "+key+"={\n"+",\n".join("  "+part(k)+":"+part(v) for k, v in rows.items())+"\n};\n"


def locations(archive, chips, root):
    output, zones = {}, {}
    with shapefile.Reader(str(archive)) as table:
        samples = table.records()
    for chip in chips:
        place = chip["id"]
        code = chip["zone"]
        require(re.fullmatch("[a-z]+", place) and place not in output, place)
        require(re.fullmatch(r"[A-Za-z_]+/[a-zA-Z_-]+", code), code)
        with (root / "zones" / code).open("rb") as f:
            zones[place] = ZoneInfo.from_file(f, key=code)
        candidates = [r for r in samples if (r.iso_a2, r.nameascii) == (chip["code"], chip["slug"])]
        require(len(candidates) == 1, place)
        row = candidates[0]
        xy = [round(row.longitude, 4), round(row.latitude, 4)]
        output[place] = {k:v for k,v in chip.items() if k != "slug"}
        output[place]["xy"] = xy
        output[place]["ne"] = int(row.ne_id)
    return output, zones


def replay(config, zones):
    # Treat the wall labels as coordinates. They acquire meaning only after
    # round-trip conversion through a particular zone at a UTC instant.
    origin = datetime.fromisoformat(config["stamp"]).replace(tzinfo=timezone.utc)
    source = config["city"]
    peer = config["other"]
    hit = []
    periods = []
    digest = sha256()
    for rel in range(-RADIUS, RADIUS + 1):
        instant = origin + timedelta(minutes=rel)
        offsets = []
        for key in (source, peer):
            wall = instant.astimezone(zones[key])
            secs = int(wall.utcoffset().total_seconds())
            require(secs % 60 == 0, key)
            offsets.append(secs // 60)
            if key == source and wall.replace(tzinfo=None) == origin.replace(tzinfo=None):
                hit.append(rel)
        if not periods or offsets != periods[-1][1:]:
            periods.append([rel] + offsets)
        digest.update((",".join(map(str, (rel, *offsets))) + "\n").encode("ascii"))
    require(len(hit) == config["count"], (config["city"], hit))
    require(len(periods) in (1, 2, 3), source)
    return {**config, "periods": periods, "test": digest.hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("tzdata", "places", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    check(args.tzdata, DATA)
    check(args.places, PLACES)
    spec = json.loads(TABLE.read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        read_clock(args.tzdata, root)
        cities, zones = locations(args.places, spec["places"], root)
        requests = {r["city"]:replay(r,zones) for r in spec["routes"]}
    require(set(cities) == set(requests) | {r["other"] for r in requests.values()}, "unused city")
    require(len(requests) == len(spec["routes"]) == 30, "request count")
    body = "// IANA tzdb 2026f and Natural Earth populated places 5.1.2. See CLOCKS.md.\n"
    body += emit("clocks", cities) + emit("orders", requests)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(body, encoding="utf-8")
    print(len(cities), "locations,", len(requests), "orders,", (RADIUS*2+1)*len(requests), "UTC minutes")


if __name__ == "__main__":
    main()
