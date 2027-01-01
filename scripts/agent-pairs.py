"""Recount G1 outcomes from the pinned public pairs table (see AGENT.md)."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys

DIGEST = "70174560e969c23ecefebc7d8a3f31b27f7a0807d77e86f2ff6d504835e1ae6e"


def recount(raw):
    if hashlib.sha256(raw).hexdigest() != DIGEST:
        raise ValueError("This table differs from the documented release")
    groups = {}
    visited = set()
    for row in csv.DictReader(io.StringIO(raw.decode("utf-8"))):
        duration = int(row["duration_ms"])
        phase = int(row["phase_a_ms"])
        bearing = float(row["direction_deg"])
        force = int(row["impulse_Ns"])
        key = (duration, force, bearing, phase)
        a, b = bool(row["fall_a_ms"]), bool(row["fall_b_ms"])
        if (key in visited or int(row["phase_b_ms"]) != phase + 50 or
                int(row["change_in_fall"]) != int(b) - int(a)):
            raise ValueError("Inconsistent pair")
        visited.add(key)
        cells = groups.setdefault((duration, force), [0, 0, 0, 0])
        cells[int(a) * 2 + int(b)] += 1
    if len(visited) != 3840 or len(groups) != 16 or any(sum(r) != 240 for r in groups.values()):
        raise ValueError("Incomplete grid")
    return [[width, force, *cells] for (width, force), cells in sorted(groups.items())]


SWEEP = "8b8cce46a4beabf015e33c6081a14595324e80b39f4f1b01fcb94fd67f24e1eb"


def phases(raw, pairs):
    if hashlib.sha256(raw).hexdigest() != SWEEP:
        raise ValueError("This sweep differs from the documented release")
    masks = {}
    seen = set()
    for row in csv.DictReader(io.StringIO(raw.decode("utf-8"))):
        phase = int(row["phaseMs"])
        angle = float(row["directionDeg"])
        width = int(row["durationMs"])
        force = int(row["impulseNs"])
        key = (width, force, angle, phase)
        if (row["unstable"] != "false" or key in seen or phase not in range(0, 800, 50)
                or angle % 22.5 or not 0 <= angle < 360):
            raise ValueError("Unexpected sweep")
        seen.add(key)
        values = masks.setdefault((width, force), [0] * 16)
        if row["fallTime"] != "":
            values[int(angle / 22.5)] |= 1 << (phase // 50)
    if len(seen) != 4096:
        raise ValueError("Incomplete sweep")
    for row in csv.DictReader(io.StringIO(pairs.decode("utf-8"))):
        key = (int(row["duration_ms"]), int(row["impulse_Ns"]))
        mask = masks[key][int(float(row["direction_deg"]) / 22.5)]
        for side in ("a", "b"):
            phase = int(row["phase_" + side + "_ms"])
            if bool(mask & (1 << (phase // 50))) != bool(row["fall_" + side + "_ms"]):
                raise ValueError("Disagreement between pair and sweep")
    return [[width, force, *values] for (width, force), values in sorted(masks.items())]


if __name__ == "__main__":
    raw = Path(sys.argv[1]).read_bytes()
    rows = recount(raw)
    masks = phases(Path(sys.argv[2]).read_bytes(), raw)
    print("// Derived counts from G1 pulse pairs. See scripts/agent-pairs.py and AGENT.md.")
    print("// Duration, impulse, neither falls, B only, A only, both.")
    print("export const pairedOutcomes = [")
    for values in rows:
        print("  " + json.dumps(values) + ",")
    print("];")


    print("// Fall bits from a separate pass over sweep.csv. Each direction spans 16 offsets.")
    print("export const fallMasks = [")
    for values in masks:
        print("  " + json.dumps(values) + ",")
    print("];")
