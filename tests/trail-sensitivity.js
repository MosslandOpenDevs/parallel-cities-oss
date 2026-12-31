import assert from "node:assert/strict";
import { atlas, ids, chain, places, metres, bearing } from "../trail-model.js";
import { radii, variations, variationTable } from "../trail-sensitivity.js";
let runs = 0,
  published = 0;
assert.throws(() => variations("perth", 200));
assert.throws(() => variations("unknown"));
// Enumerate both remaining choices. This check is independent of the
// shortcut based on the cheapest route to each missing shop.
function solve(id, site, change) {
  const points = places[id].sites.map((row, i) =>
    i === site ? { xy: change.xy } : row,
  );
  const order = atlas(id)
    .all.map((r) => chain({ sites: points }, r.via))
    .sort((a, b) => a.distance - b.distance || Number(a.code) - Number(b.code));
  const first = order[0];
  assert.equal(change.code, first.code);
  assert.equal(change.first, first.distance);
  const bits = order.map((r) => r.via.reduce((m, n) => m | (1 << n), 0));
  let threshold = Infinity;
  for (const [a, row] of order.entries())
    for (let b = a; b < order.length; b++) {
      if ((bits[0] | bits[a] | bits[b]) === 62)
        threshold = Math.min(
          threshold,
          Math.max(row.distance, order[b].distance) - first.distance,
        );
    }
  assert.equal(change.reach, threshold);
  assert.equal(change.delta, threshold - atlas(id).exact[2]);
}
const original = JSON.stringify(places);
for (const id of ids) {
  for (const radius of radii) {
    const v = variations(id, radius);
    const csv = variationTable(id, radius).trim().split("\r\n");
    assert.equal(csv.length, v.alternative ? 27 : 26);
    assert(csv.every((row) => row.split(",").length === 10));
    assert.equal(v.baseline, atlas(id).exact[2]);
    assert.equal(v.rows.length, 6);
    assert.equal(
      v.rows[v.strongest].strength,
      Math.max(v.baseline - v.lo, v.hi - v.baseline),
    );
    for (const row of v.rows) {
      assert.equal(row.shifts.length, 4);
      const start = places[id].sites[row.site].xy;
      row.shifts.forEach((value, k) => {
        assert.equal(metres(start, value.xy), radius);
        const a = bearing(start, value.xy);
        assert(Math.abs(((a - k * 90 + 540) % 360) - 180) < 1e-5);
        solve(id, row.site, value);
        runs++;
      });
    }
    if (v.alternative && radius === 50) {
      const alt = v.alternative;
      assert.equal(alt.delta, { doha: 147, edinburgh: 1 }[id]);
      assert.equal(alt.reach, { doha: 1606, edinburgh: 1648 }[id]);
      assert.equal(alt.step, { doha: 191, edinburgh: 2 }[id]);
      solve(id, alt.site, alt);
      published++;
    }
  }
}
assert.equal(JSON.stringify(places), original);
console.log(
  runs,
  "shifted entrance cases and",
  published,
  "alternate published coordinates, exhaustive route check",
);
