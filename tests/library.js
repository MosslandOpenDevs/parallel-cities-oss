import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ids,
  gridFor,
  total,
  epochs,
  radii,
  cells,
  cellName,
  cellOf,
  options,
  estimate,
  replay,
  ownership,
  parse,
  csv,
  compare,
} from "../library-model.js";
import { missions } from "../library-questions.js";

import { bookGrid } from "../library-grid.js";
assert.deepEqual([...ids].sort(), Object.keys(missions).sort());
assert.deepEqual([...ids].sort(), Object.keys(bookGrid).sort());
assert.equal(new Set(Object.values(bookGrid).map((v) => v.iso)).size, 33);
assert.equal(
  readFileSync("scripts/library-inputs.sha256", "utf8").trim().split("\n")
    .length,
  166,
);
assert.equal(ids.length, 36);
assert.equal(total, 441);
assert.deepEqual(epochs, [2000, 2005, 2010, 2015, 2020]);
assert.deepEqual(radii, [2000, 3000, 4000]);
for (const k of cells) assert.equal(cellOf(cellName(k)), k);
assert.equal(cellOf("A00"), -1);
assert.equal(cellOf("V02"), -1);
assert.equal(cellOf("A01"), 0);
assert.equal(cellName(440), "U21");
assert.equal(cellName(220), "K11");
assert.throws(() => gridFor("__proto__"));
assert.throws(() => gridFor("constructor"));
assert.deepEqual(
  parse(
    new URLSearchParams(
      "city=__proto__&mode=manual&stop=K11&r=5000&year=2021&view=unknown",
    ),
  ),
  {
    id: "kigali",
    radius: 3000,
    mode: "cover",
    manual: null,
    year: 2020,
    flat: false,
  },
);
const world = (xy) => {
  const a = (xy[0] * Math.PI) / 180,
    b = (xy[1] * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
};
function metres(a, b) {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    z = a[2] - b[2];
  return Math.round(
    12742017.6 * Math.asin(Math.sqrt(x * x + y * y + z * z) / 2),
  );
}
// Independent full scan using Cartesian chord lengths for the distances.
function count(g, ds, a, b, r, i) {
  let reached = 0,
    total = 0,
    first = 0,
    overlap = 0,
    weighted = 0;
  for (const k of g.valid) {
    const w = g.frames[i].weights[k],
      x = ds[a][k],
      y = b === null ? Infinity : ds[b][k];
    total += w;
    weighted += Math.min(x, y) * w;
    if (x <= r || y <= r) reached += w;
    if (x <= r && y <= r) overlap += w;
    if (x <= r) first += w;
  }
  return { reached, total, first, overlap, weighted, a, b };
}
const byPeople = (a, b) =>
  b.reached - a.reached ||
  a.weighted - b.weighted ||
  (a.b ?? a.a) - (b.b ?? b.a);
const byDistance = (a, b) => a.weighted - b.weighted || byPeople(a, b);
let checked = 0,
  samples = 0,
  candidates = 0,
  grows = 0;
const trade = [0, 0, 0];
for (const id of ids) {
  const g = gridFor(id);
  const [x, y] = g.points[220];
  assert(
    Math.abs(x - g.city.xy[0]) < 0.0043 && Math.abs(y - g.city.xy[1]) < 0.0043,
    id,
  );
  assert.equal(g.frames.length, epochs.length);
  assert(
    missions[id].length === 4 &&
      missions[id].slice(1).every((s) => s.length >= 12),
  );
  assert(g.city.region >= 0 && g.city.region <= 5);
  assert(g.stepX > 390 && g.stepX <= 930 && g.stepY === 927);
  assert(g.peak > 100);
  assert.throws(() => estimate(g, 7, 3000, 220));
  assert.throws(() => estimate(g, 0, 2000, 220, 220));
  assert.throws(() => replay(g, 3000, "toString"));
  const pts = g.points.map(world);
  const ds = pts.map((p) => pts.map((q) => metres(p, q)));
  for (const k of g.valid)
    for (const m of g.valid) assert.equal(ds[k][m], g.distances[k][m]);
  for (const frame of g.frames) {
    assert.equal(frame.weights.length, total);
    for (const [k, n] of frame.weights.entries()) {
      assert(Number.isSafeInteger(n) && n >= -1);
      assert.equal(n >= 0, g.land.has(k));
      if (n >= 0) samples++;
    }
  }
  const b0 = g.valid
    .filter((k) => g.frames[0].weights[k] > 0)
    .map((k) => count(g, ds, k, null, 3000, 0))
    .sort(byPeople)[0].a;
  for (const [j, r] of radii.entries()) {
    const choices = options(g, r);
    assert.equal(choices.a, b0);
    const rank = (index) =>
      g.valid
        .filter((k) => k !== b0 && g.frames[index].weights[k] > 0)
        .map((k) => count(g, ds, b0, k, r, index));
    const was = rank(0),
      current = rank(4);
    candidates += was.length + current.length;
    assert.equal(choices.past, was.sort(byPeople)[0].b);
    assert.equal(choices.cover, current.sort(byPeople)[0].b);
    assert.equal(choices.distance, current.sort(byDistance)[0].b);
    if (choices.distance !== choices.cover) trade[j]++;
    const m = compare(g, r);
    if (j === 1 && m.move) grows++;
    assert(m.exchange >= 0 && m.travel >= 0 && m.gain >= 0);
    const manual = current.at(-1).b;
    const state = parse(
      new URLSearchParams({
        city: id,
        mode: "manual",
        stop: cellName(manual),
        r: String(r),
        year: "2005",
      }),
    );
    assert.equal(state.manual, manual);
    assert.equal(state.year, 2005);
    for (const rule of ["past", "cover", "distance", "base", "manual"]) {
      const rows = replay(g, r, rule, manual);
      assert.equal(rows.length, 5);
      for (const [i, v] of rows.entries()) {
        const c = count(
          g,
          ds,
          b0,
          rule === "manual" ? manual : choices[rule],
          r,
          i,
        );
        assert.deepEqual(
          [v.population, v.first, v.covered, v.overlap, v.totalMetres],
          [c.total, c.first, c.reached, c.overlap, c.weighted],
        );
        assert.equal(v.covered + v.unserved, v.population);
        assert(
          v.mean <= v.previousMean &&
            v.overlap <= v.first &&
            v.added >= 0 &&
            v.covered >= v.first,
        );
        let included = 0;
        for (const k of cells) {
          const side = ownership(g, k, v);
          if (side === "absent") {
            assert(!g.land.has(k));
            continue;
          }
          if (side !== "out") included += g.frames[i].weights[k];
        }
        assert.equal(included, v.covered);
        checked++;
      }
    }
  }
  const rows = csv(g, 3000, "cover").trim().split("\r\n");
  assert.equal(rows.length, 2206);
  assert(rows.every((x) => x.split(",").length === 16));
}
assert.equal(samples, 65425);
assert.equal(checked, 2700);
assert.deepEqual(trade, [36, 31, 28]);
assert.equal(grows, 17);
const bogota = compare(gridFor("bogota"), 3000);
assert.equal(bogota.exchange, 33808);
assert.equal(Math.round(bogota.travel * 1000), 1036);
const k = compare(gridFor("kigali"), 3000);
assert.deepEqual(
  [k.initial.population, k.now.population, k.now.added],
  [605038, 1290875, 212825],
);
assert.equal(cellName(k.now.b), "L06");
console.log(
  samples,
  "estimates,",
  candidates,
  "stop candidates,",
  checked,
  "five-epoch plan snapshots across 36 locations.",
);
