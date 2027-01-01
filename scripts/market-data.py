"""Extract Saturday exit counts, calendar overlaps and station points.
Run with five original CSVs. See MARKET.md for the input file names.
"""
import argparse
import csv
import datetime as dt
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path

YEARS = (2023, 2024, 2025)
FOCUS = {217: "잠실새내", 218: "종합운동장"}
EXCLUDE = {"잠실나루", "잠실", *FOCUS.values()}
VENUES = ("잠실야구장", "잠실실내체육관")
ROOT = Path(__file__).resolve().parents[1]


def ensure(condition, reason):
    if not condition:
        raise ValueError(reason)


def saturdays(year):
    date = dt.date(year, 1, 1)
    date += dt.timedelta(days=(5 - date.weekday()) % 7)
    while date.year == year:
        yield date.isoformat()
        date += dt.timedelta(days=7)


def positions(file):
    points = {}
    with file.open(encoding="utf-8-sig", newline="") as stream:
        for line in csv.reader(stream):
            if line[2] != "2호선" or not line[0].isdigit():
                continue
            number = int(line[0])
            if number in FOCUS:
                ensure(line[1].split("(")[0] == FOCUS[number], "Station name")
                ensure(number not in points, "Duplicate position")
                lon, lat = map(float, line[3:5])
                ensure(127 < lon < 127.2 and 37.4 < lat < 37.6, "Station bounds")
                points[number] = [lon, lat]
    ensure(set(points) == set(FOCUS), "Missing position")
    return [points[i] for i in FOCUS]


def venue_periods(file):
    periods = [[] for _ in VENUES]
    details = {}
    with file.open(encoding="cp949", newline="") as stream:
        for item in csv.DictReader(stream):
            if item["시설명"] not in VENUES:
                continue
            start, end = item["시작일"], item["종료일"]
            if end < "20230101" or start > "20251231":
                continue
            for date in (start, end):
                dt.datetime.strptime(date, "%Y%m%d")
            ensure(start <= end, "Check the venue date range")
            number, category = int(item["순번"]), int(item["분야코드"])
            ensure(number not in details and category in range(1, 5), "Duplicate or unknown event")
            periods[VENUES.index(item["시설명"])].append((start, end, number))
            # Retain only the last filing day so same-day and later changes
            # can be left out of the decision replay.
            stamps = [item["등록일"], item["수정일"]]
            updated = max(dt.date.fromisoformat(t[:10]) for t in stamps if t)
            details[number] = [category, start, end, updated.isoformat()]
    return periods, details


def extract(files):
    hours = {y: list(saturdays(y)) for y in YEARS}
    dates = {d for group in hours.values() for d in group}
    totals, names = defaultdict(dict), defaultdict(set)
    for year, file in zip(YEARS, files):
        with file.open(encoding="cp949", newline="") as stream:
            rows = csv.reader(stream)
            header = next(rows)
            ensure(re.fullmatch(r"13\D+14\D*", header[14]), "13:00 to 14:00 column")
            for r in rows:
                if r[5] != "하차" or r[1] not in dates or not re.fullmatch("[1-8]호선", r[2]):
                    continue
                ident = (int(r[2][0]), int(r[3]))
                if ident[0] == 2 and ident[1] not in FOCUS:
                    continue
                stamp = r[1]
                ensure(int(stamp[:4]) == year, "Wrong file year")
                ensure(stamp not in totals[ident], "Duplicate station and date")
                names[ident].add(r[4].split("(")[0].replace(" ", ""))
                text = r[14].strip()
                value = int(text) if text else None
                ensure(value is None or 0 <= value <= 5_000_000, "Exit count")
                totals[ident][stamp] = value

    def complete(ident):
        series = totals[ident]
        return (len(names[ident]) == 1 and set(series) == dates
                and None not in series.values())

    for number, title in FOCUS.items():
        ensure(complete((2, number)) and names[2, number] == {title}, "Missing station data")
    # Each platform is eligible at most once per line. Numeric pairing does not
    # imply that the stations are adjacent or serve the same population.
    codes = {code for code in totals if code[0] != 2 and complete(code)
             and not (names[code] & EXCLUDE)}
    rest = codes.copy()
    pairs = []
    for code in sorted(codes):
        line, n = code
        other = (line, n + 1)
        if code not in rest or other not in rest:
            continue
        rest.difference_update((code, other))
        values = [[[totals[k][d] for d in hours[y]] for k in (code, other)]
                  for y in YEARS]
        pairs.append([line, n, next(iter(names[code])), next(iter(names[other])), values])
    ensure(len(pairs) == 107, "Review coverage before changing the comparison sample")
    data = {}
    for year in YEARS:
        data[year] = [[stamp, *(totals[2, num][stamp] for num in FOCUS)]
                      for stamp in hours[year]]
    return data, pairs


def format_file(constants):
    text = "// Derived by scripts/market-data.py. See MARKET.md and NOTICE.md.\n"
    for label, value in constants.items():
        data = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        text += "export const " + label + " = " + data + ";\n"
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("annual", type=Path, nargs=3, help="2023, 2024, 2025 in order")
    parser.add_argument("stations", type=Path)
    parser.add_argument("schedule", type=Path)
    parser.add_argument("--write", action="store_true", help="Update the snapshots")
    args = parser.parse_args()
    years, pairs = extract(args.annual)
    periods, details = venue_periods(args.schedule)
    calendar = {}
    for rows in years.values():
        for stamp, *_ in rows:
            day = stamp.replace("-", "")
            matches = [sorted(i for a, b, i in venue if a <= day <= b) for venue in periods]
            if any(matches):
                calendar[stamp] = matches
    shown = {i for items in calendar.values() for entries in items for i in entries}
    files = {
        "market-observations.js": format_file(dict(
            stationPoints=positions(args.stations), historyByYear=years,
            schedule=calendar, calendarPeriods={i: details[i] for i in sorted(shown)},
        )),
        "market-network.js": format_file(dict(comparisonPairs=pairs)),
    }
    for file in args.annual + [args.stations, args.schedule]:
        print(hashlib.sha256(file.read_bytes()).hexdigest(), file.name)
    for name, contents in files.items():
        target = ROOT / name
        if args.write:
            target.write_text(contents, encoding="utf-8")
        else:
            ensure(target.read_text(encoding="utf-8") == contents, "Changed data: " + name)
        print(name, len(contents.encode("utf-8")), "bytes")


if __name__ == "__main__":
    main()
