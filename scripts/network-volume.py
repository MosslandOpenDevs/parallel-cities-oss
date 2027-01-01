"""Rebuild an anonymous weekly traffic summary for cross-checking allocation rules.

Usage: python scripts/network-volume.py PATH_TO_LOCAL_PARQUET_DIRECTORY
Input inventory: network-partitions.csv. Output: one JSON document on stdout.
"""
import csv
from datetime import date, timedelta
from hashlib import sha256
import json
from pathlib import Path
import sys

import duckdb

SNAPSHOT = "2987826782184557252"
FILES = Path(__file__).with_name("network-partitions.csv")
COLUMNS = {
    1: "n * 100 <= total + 99",
    10: "n * 10 <= total + 9",
    25: "n * 4 <= total + 3",
}


def check(path):
    with FILES.open(encoding="utf-8", newline="") as src:
        entries = list(csv.DictReader(src))
    if len(entries) != 26:
        raise ValueError("Expected 26 daily partitions")
    for i, entry in enumerate(entries):
        stamp = date(2026, 7, 6) + timedelta(weeks=i)
        if entry["date"] != str(stamp):
            raise ValueError("Non-consecutive Monday")
        file = path / Path(entry["source_object"]).name
        if not file.is_file() or sha256(file.read_bytes()).hexdigest() != entry["sha256"]:
            raise ValueError("Source file missing or changed for " + str(stamp))
        yield str(file), int(entry["rows"])


def weekly(con):
    # Helium daily reports can be revised. Use the latest receipt for
    # each device and epoch. Do not retain a list of device keys.
    spec = ", ".join(
        "sum(bytes) filter (where " + boundary + ")" for boundary in COLUMNS.values()
    )
    return con.execute("""
        with ranked as (
          select epoch_start_timestamp::date as stamp,
                 rewarded_bytes_transferred_total as bytes,
                 row_number() over (
                   partition by hotspot_pubkey, epoch_start_timestamp
                   order by received_timestamp desc, file_ts desc, record_index desc
                 ) as edition
          from raw
        ), devices as (
          select stamp, bytes, count(*) over (partition by stamp) as total,
                 row_number() over (partition by stamp order by bytes desc) as n
          from ranked
          where edition = 1 and bytes > 0
        )
        select stamp, count(*), sum(bytes), """ + spec + """
        from devices group by stamp order by stamp
    """).fetchall()


def export(path):
    files, counts = zip(*check(path))
    with duckdb.connect(":memory:") as con:
        con.execute("set TimeZone='UTC'")
        con.execute("set threads = 2")
        con.read_parquet(list(files), hive_partitioning=False).create_view("raw")
        coverage = con.execute("""
          select epoch_start_timestamp::date, count(*),
                 count(distinct epoch_start_timestamp),count(hotspot_pubkey),
                 count(rewarded_bytes_transferred_total),count(received_timestamp)
          from raw group by 1 order by 1""").fetchall()
        if len(coverage) != len(counts):
            raise ValueError("Incomplete daily input")
        for i, (stamp, n, epochs, keys, records, receipts) in enumerate(coverage):
            if (stamp != date(2026, 7, 6) + timedelta(weeks=i) or
                    epochs != 1 or not (n == counts[i] == keys == records == receipts)):
                raise ValueError("Ambiguous daily input")
        rows = weekly(con)
    if len(rows) != 26:
        raise ValueError("Unexpected empty day")
    return {
        "schema": "mossland.mobile-volume.v1",
        "snapshot": SNAPSHOT,
        "days": [
            {"date": str(stamp), "n": n, "bytes": total, "top": dict(zip(COLUMNS, groups))}
            for stamp, n, total, *groups in rows
        ],
    }


if __name__ == "__main__":
    print(json.dumps(export(Path(sys.argv[1])), separators=(",", ":")))
