"""Check the 24 landmark sets without making network requests.

Python 3.9+. Read the pinned TSV in city groups of seven. Within each
group row zero is the city marker and rows one through six define the
starting point and the five stops. See TRAIL.md for the assumptions.
"""
import argparse
import csv
from itertools import permutations
import json
import math
from pathlib import Path
import re
import sys


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def load_table(table):
    with table.open(encoding="utf-8", newline="") as fp:
        reader = csv.DictReader(fp, delimiter="\t")
        require(reader.fieldnames == ["item", "longitude", "latitude", "country_item"], "header")
        rows = list(reader)
    require(len(rows) == 168, "expected 24 city groups")
    points = {}
    for i, row in enumerate(rows):
        item, country = row["item"], row["country_item"]
        require(all(re.fullmatch(r"Q[1-9]\d*", key) for key in (item, country)), "item ID")
        require(item not in points, "duplicate " + item)
        x, y = float(row["longitude"]), float(row["latitude"])
        require(-180 <= x <= 180 and -90 <= y <= 90, "invalid point for " + item)
        if i % 7 == 0:
            national_id = country
            origin = (x, y)
        require(country == national_id, "unexpected country for " + item)
        require(metres(origin, (x, y)) <= 5500, "check offset for " + item)
        points[item] = (x, y, country)
    return points


def metres(a, b):
    x1, y1, x2, y2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = (math.sin((y1-y2)/2) ** 2
         + math.cos(y1) * math.cos(y2) * math.sin((x1-x2)/2) ** 2)
    return math.floor(12742017.6 * math.asin(math.sqrt(min(1.0, h))) + 0.5)


def detours(group):
    # Exhaustive reference calculation. It deliberately retains all 60
    # ordered routes and both orders of each pair for the other two trips.
    tours = []
    for stops in permutations(range(1, 6), 3):
        trip = (0, *stops, 0)
        distance = sum(metres(group[i], group[j]) for i, j in zip(trip, trip[1:]))
        tours.append((distance, stops))
    length, first = min(tours)
    covered = set(first)
    limits = {k: math.inf for k in (3, 4, 5)}
    for dl, l in tours:
        for dr, r in tours:
            n = len(covered.union(l, r))
            limits[n] = min(limits[n], max(dl, dr)-length)
    return length, limits[4], limits[5]


def queries(keys):
    for i in range(0, len(keys), 42):
        subset = " ".join("wd:" + k for k in keys[i:i+42])
        yield ("SELECT ?item ?coord ?country WHERE {\n"
               "  VALUES ?item { " + subset + " }\n"
               "  ?item wdt:P625 ?coord ; wdt:P17 ?country .\n}")


def read_checks(keys, files):
    by_item = {key: set() for key in keys}
    for file in files:
        bindings = json.loads(file.read_text(encoding="utf-8"))["results"]["bindings"]
        for row in bindings:
            key = row["item"]["value"].split("/")[-1]
            if key not in by_item or not all(k in row for k in ("coord", "country")):
                continue
            country = row["country"]["value"].split("/")[-1]
            match = re.fullmatch(r"Point\(([-\d.eE+]+) ([-\d.eE+]+)\)", row["coord"]["value"])
            require(match, "unknown point format " + key)
            x, y = (round(float(v), 6) for v in match.groups())
            by_item[key].add((x, y, country))
    return by_item


def main():
    opts = argparse.ArgumentParser(description=__doc__)
    mode = opts.add_mutually_exclusive_group()
    mode.add_argument("--queries", action="store_true", help="print four separate SPARQL queries")
    mode.add_argument("--check", nargs="+", type=Path, help="compare local WDQS JSON results")
    args = opts.parse_args()
    points = load_table(Path(__file__).with_suffix(".tsv"))
    keys = list(points)
    if args.queries:
        print("\n\n".join(queries(keys)))
        return
    if args.check:
        check = read_checks(keys, args.check)
        missing = [k for k in keys if points[k] not in check[k]]
        require(not missing, "missing or changed coordinates or countries: " + ", ".join(missing))
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["city", "reference", "first_loop_m", "exact_four_extra_m", "all_five_extra_m"])
    for i in range(0, len(points), 7):
        ids = keys[i+1:i+7]
        group = [points[k] for k in ids]
        writer.writerow([keys[i], "pinned", *detours(group)])
        if args.check:
            for index, key in enumerate(ids):
                for alt in sorted(check[key] - {points[key]}):
                    if alt[2] != points[key][2]:
                        continue
                    copy = group.copy()
                    copy[index] = alt
                    writer.writerow([keys[i], key + " alternate", *detours(copy)])


if __name__ == "__main__":
    main()
