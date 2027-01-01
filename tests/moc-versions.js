import assert from "node:assert/strict";
import { calendarState } from "../market-residents.js";
import {
  series,
  days,
  amount,
  replayVersions,
  summary,
} from "../moc-versions.js";
import { verify, parseMoc } from "../sdk/moc-spend/index.js";
assert.deepEqual(summary, {
  queries: 416,
  versions: 143,
  unchanged: 67,
  triple: 2,
});
const test = series({
  date: "2025-01-18",
  listings: [
    ["2025-01-04", "2025-01-16"],
    ["2025-01-17", "2025-01-18"],
  ],
});
assert.deepEqual(
  test.map((r) => r.flags),
  [
    [true, false],
    [true, false],
    [true, false],
    [true, true],
  ],
);
assert.deepEqual(
  test.map((r) => r.changed),
  [true, false, false, true],
);
let billed = 0n,
  all = 0n,
  runs = 0;
for (const day of days) {
  assert.deepEqual(day.checks.at(-1).flags, calendarState(day.date));
  for (const mode of ["changes", "each"]) {
    const full = await replayVersions(day.date, mode);
    for (let i = 0; i < 4; i++) {
      const res = i === 3 ? full : await replayVersions(day.date, mode, i + 1);
      const fresh = new Set(day.checks.slice(0, i + 1).map((r) => r.payload))
        .size;
      assert.deepEqual(res.rows, full.rows.slice(0, i + 1));
      const count = mode === "changes" ? fresh : i + 1;
      assert.equal(res.snapshot.spent, amount(count));
      assert.equal(res.snapshot.held, "0.000");
      assert.equal(JSON.parse(res.log).events.length, 3 * count);
      assert.ok(verify(res.policy, res.log).ok);
      runs++;
    }
    if (mode === "changes") billed += parseMoc(full.snapshot.spent);
    else all += parseMoc(full.snapshot.spent);
  }
}
assert.equal(billed, parseMoc("42.9"));
assert.equal(all, parseMoc("124.8"));
for (const args of [
  ["absent"],
  [days[0].date, "unknown"],
  [days[1].date, "each", 5],
])
  await assert.rejects(replayVersions(...args));
console.log(
  "Data pricing",
  runs,
  "prefix replays,",
  summary.queries,
  "checks,",
  summary.versions,
  "new answers",
);
