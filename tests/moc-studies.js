import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  clock,
  dates,
  chooseSlot,
  session,
  seasonal,
  themes,
  routeCheck,
  labelOrder,
  connect,
  electricity,
} from "../moc-studies.js";
import { intervals, works } from "../moc-records.js";
import { hashData, verify } from "../sdk/moc-spend/index.js";
assert.equal(dates.length, 28);
let windows = 0;
for (const date of dates) {
  const rows = intervals[date];
  assert.equal(rows.length, 48);
  for (let start = 0; start < 48; start++)
    for (let end = start + 1; end <= 48; end++) {
      const x = session(date, start, end);
      const query = rows.slice(start, end);
      const low = Math.min(...query.map((v) => v[0]));
      assert.equal(x.selected, start + query.findIndex((v) => v[0] === low));
      assert.equal(x.immediate, rows[start][1] * 3);
      assert.equal(x.forecast, low * 3);
      assert.equal(x.actual, rows[x.selected][1] * 3);
      assert.equal(x.best, Math.min(...query.map((v) => v[1])) * 3);
      assert.equal(x.avoided, x.immediate - x.actual);
      windows++;
    }
}
const bounds = [0, 1, 47, 48];
assert.deepEqual(bounds.map(clock), ["00:00", "00:30", "23:30", "24:00"]);
assert.throws(() => session("2025-01-15", 0, 48));
assert.throws(() => session(dates[0], 2, 2));
assert.throws(() => session(dates[0], -1, 20));
assert.equal(chooseSlot(new Array(48).fill(42), 6, 13), 6);
const t = await electricity("2025-11-22", 36, 48);
assert.equal(t.avoided, 267);
assert.equal(t.charge.spent, "1.200");
assert.equal(t.selected, 47);
assert.equal(session("2025-02-22", 12, 20).avoided, -69);
for (const [a, b, lo, hi, tie] of [
  [36, 48, 27, 0, 1],
  [12, 20, 18, 3, 7],
  [0, 12, 20, 4, 4],
]) {
  const r = seasonal(a, b);
  assert.deepEqual([r.lower, r.higher, r.ties], [lo, hi, tie]);
}
assert.equal(connect(true, false), null);
assert.equal(connect(true, true, 90, 98), null);
assert.equal(connect(false, false, 91, 98), null);
assert.deepEqual(connect(false, false, 98, 91), [98, 97, 95, 96, 91]);
for (const c of themes.route) {
  const x = await routeCheck(c);
  assert(verify(x.policy, x.receipt).ok);
  assert.equal(x.open, c === "up");
  assert.equal(x.charge.spent, ["up", "down"].includes(c) ? "0.050" : "0.000");
  if (x.open) assert.deepEqual(x.trace, [92, 99, 96, 95, 97, 98]);
  else assert.equal(x.trace, null);
  if (["conflict", "single", "repeat"].includes(c))
    assert.equal(x.charge.held, "0.050");
}
let labels = 0;
for (const [k, work] of works.entries()) {
  assert.equal(
    await hashData(
      await readFile(
        new URL("../assets/moc/" + work.id + ".jpg", import.meta.url),
      ),
    ),
    work.sha256,
  );
  for (const lang of ["en", "ko", "ja"])
    for (const c of themes.label) {
      const x = await labelOrder(k, lang, c);
      assert(verify(x.policy, x.receipt).ok);
      assert.equal(
        x.charge.spent,
        ["correct", "duplicate"].includes(c) ? "0.120" : "0.000",
      );
      if (["wrong", "language"].includes(c))
        assert.equal(x.charge.held, "0.120");
      if (c === "duplicate")
        assert.deepEqual(
          x.stages.map((y) => y.code),
          ["reserved", "verified", "paid", "duplicate"],
        );
      labels++;
    }
}
console.log("Study checks", {
  days: dates.length,
  windows,
  artOrders: labels,
  routeReviews: themes.route.length,
});
