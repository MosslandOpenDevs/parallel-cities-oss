import assert from "node:assert/strict";
import { cities, types, dates, series } from "../world-model.js";
import {
  journeys,
  config,
  compare,
  focal,
  timeline,
  fields,
  exportDay,
} from "../pair-model.js";
assert.equal(
  new Set(journeys.flatMap(({ left, right }) => [left, right])).size,
  36,
);
const defaultState = config(new URLSearchParams());
assert.deepEqual(defaultState, {
  left: "dubai",
  right: "dublin",
  topic: "solar",
  choice: 1,
  d: 8,
  h: 12,
  view: "scene",
  scenario: "b",
});
assert.deepEqual(
  config(
    new URLSearchParams(
      "route=999&left=bad&right=dubai&topic=map&hour=24&plan=4&date=null",
    ),
  ),
  defaultState,
);
assert.throws(() => compare("paris", "paris", "solar", 1), RangeError);
let pairs = 0,
  days = 0,
  steps = 0;
for (const topic of types) {
  for (let i = 0; i < 3; i++) {
    for (const a of cities) {
      for (const r of series(a.id, topic, i).rows) {
        const points = timeline(r);
        const x = points.at(-1);
        assert.equal(x.a, r.a);
        assert.equal(x.b, r.b);
        assert.equal(x.delta, r.delta);
        for (let h = 0; h < 24; h++) {
          const prev = h ? points[h - 1] : { a: 0, b: 0 };
          const point = points[h],
            f = r.frames[h];
          for (const key of ["a", "b"])
            assert.equal(
              point[key],
              topic === "courier"
                ? Math.max(prev[key], f[key])
                : prev[key] + f[key],
            );
          assert.equal(
            point.delta,
            topic === "cinema" ? point.b - point.a : point.a - point.b,
          );
          assert.equal(
            point.clock,
            String(h).padStart(2, "0") + (a.id === "mumbai" ? ":30" : ":00"),
          );
          steps++;
        }
      }
    }
    for (const [j, a] of cities.entries())
      for (const b of cities.slice(j + 1)) {
        const run = compare(a.id, b.id, topic, i);
        const reverse = compare(b.id, a.id, topic, i);
        assert.equal(run.ahead + run.behind + run.ties, 56);
        assert.equal(run.ahead, reverse.behind);
        assert.equal(run.far.d, reverse.far.d);
        assert.equal(run.plus.d, reverse.minus.d);
        assert.equal(run.near.d, reverse.near.d);
        for (const row of run.days) {
          const d = row.d;
          assert.equal(row.left.date, dates[d]);
          assert.equal(row.right.date, dates[d]);
          assert.equal(row.left.value, row.right.value);
          assert.equal(row.left.choice, row.right.choice);
          assert.equal(row.margin, -reverse.days[d].margin || 0);
          assert(
            row.margin >= run.minus.margin && row.margin <= run.plus.margin,
          );
          assert(Math.abs(row.margin) <= Math.abs(run.far.margin));
          assert(Math.abs(row.margin) >= Math.abs(run.near.margin));
          days++;
        }
        pairs++;
      }
  }
}
for (const [i, j] of journeys.entries()) {
  const s = config(new URLSearchParams({ route: i + 1 }));
  assert.equal(s.left, j.left);
  const run = compare(j.left, j.right, j.topic, j.choice);
  assert(run.ahead > 0 && run.behind > 0);
  for (const day of [run.far, run.near, run.plus, run.minus]) {
    const user = { ...s, d: day.d, h: focal(day) };
    assert.deepEqual(config(new URLSearchParams(fields(user))), user);
    const table = exportDay(user)
      .trim()
      .split("\r\n")
      .map((r) => r.split(","));
    assert.equal(table.length, 49);
    for (const row of table) assert.equal(row.length, 13);
    assert.equal(+table[24][12], day.left.delta);
    assert.equal(+table[48][12], day.right.delta);
  }
}
const x = compare("dubai", "dublin", "solar", 1);
assert.deepEqual(
  [x.ahead, x.behind, x.far.left.delta, x.far.right.delta],
  [39, 17, 4348, 402],
);
assert.equal(pairs, 7560);
assert.equal(days, 423360);
assert.equal(steps, 580608);
console.log("City pairs", { pairs, days, steps });
