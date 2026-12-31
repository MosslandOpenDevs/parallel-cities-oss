"""Extract a fixed Melbourne summer month. Run from the project root."""
import argparse
import json
from datetime import date
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

parser = argparse.ArgumentParser()
parser.add_argument("--check", action="store_true")
args = parser.parse_args()
base = "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/"
counts = "pedestrian-counting-system-monthly-counts-per-hour"
locations = "pedestrian-counting-system-sensor-locations"


def get(dataset, **params):
    url = base + dataset + ("/records?" + urlencode(params) if params else "")
    with urlopen(url, timeout=35) as response:
        return json.load(response)


for dataset in (counts, locations):
    meta = get(dataset)["metas"]["default"]
    print(dataset, meta["license"], meta["license_url"], flush=True)
    if "creativecommons.org/licenses/by/4.0/" not in meta["license_url"]:
        raise ValueError("Review licence before regenerating")

ids = [1, 5]
where = "location_id in (1,5)"
sites = get(locations, where=where, order_by="location_id")["results"]
if [r["location_id"] for r in sites] != ids:
    raise ValueError("Station list changed")
short = [[r["location_id"], r["sensor_description"], r["sensor_name"],
          r["direction_1"], r["direction_2"]] for r in sites]
days = {date(2025, 2, i).isoformat(): [[None, None] for _ in range(14)] for i in range(1, 29)}
where += " and sensing_date >= date'2025-02-01' and sensing_date < date'2025-03-01' and hourday >= 8 and hourday <= 21"
seen = set()
offset = 0
while True:
    page = get(counts, where=where, order_by="sensing_date,hourday,location_id",
               limit=100, offset=offset)
    for r in page["results"]:
        d, h, i = r["sensing_date"], r["hourday"], ids.index(r["location_id"])
        if (d, h, i) in seen or not 8 <= h <= 21 or r["sensor_name"] != short[i][2]:
            raise ValueError("Unexpected sensor or duplicate")
        seen.add((d, h, i))
        n = r["pedestriancount"]
        if n is not None and (type(n) is not int or n < 0):
            raise ValueError("Invalid observation")
        days[d][h-8][i] = n
    offset += len(page["results"])
    if offset >= page["total_count"]:
        break
    if not page["results"]:
        raise ValueError("Incomplete page")

dump = lambda value: json.dumps(value, separators=(",", ":"))
source = ("// City of Melbourne, CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/\n"
          "// Hourly counts and sensor locations, subset reshaped by scripts/melbourne-data.py\n"
          f"export const sites = {dump(short)};\nexport const records = {{\n" +
          "".join(f'  "{day}":{dump(rows)},\n' for day, rows in days.items()) + "};\n")
out = Path("melbourne-data.js")
print(len(seen), "records", short)
if args.check:
    if source != out.read_text(encoding="utf8"):
        raise SystemExit("Public snapshot differs")
else:
    out.write_text(source, encoding="utf8")
