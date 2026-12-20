import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { experiment, dist, shortest } from "../han-model.js";
const read = (f) => JSON.parse(readFileSync(f + ".json", "utf8"));
const d = read("seoul"),
  c = read("city");
const { trips, votes, edges } = experiment(d, c);
assert.deepEqual(votes, [read("plurality"), read("runoff")]);
assert.equal(d.openCityCount, 128);
assert.ok(d.buildings.slice(0, d.openCityCount).some((b) => b[0] === 554.5));
assert.equal(d.buildings.slice(0, d.openCityCount).filter(b => b[1] > 0).length, 6);
assert.equal(d.nodes.length, 9356);
for (const [i, n] of d.nodes.entries())
  for (const j of n.slice(2)) assert.ok(d.nodes[j].slice(2).includes(i));
for (const t of trips)
  for (const [key, r] of Object.entries(t)) {
    assert.equal(r.ids[0], t.base.ids[0]);
    assert.equal(r.ids.at(-1), t.base.ids.at(-1));
    let length = 0;
    for (let i = 1; i < r.ids.length; i++) {
      const a = r.ids[i - 1],
        b = r.ids[i];
      assert.ok(
        d.nodes[a].slice(2).includes(b) ||
          (edges[key]?.includes(a) && edges[key].includes(b)),
      );
      length += dist(d.nodes[a], d.nodes[b]);
    }
    assert.ok(Math.abs(length - r.meters) < 1e-6);
    assert.ok(r.meters <= t.base.meters);
    if (key !== "base") {
      const [a, b] = edges[key];
      const distance = (i, j) => shortest(d.nodes, i)(j).meters;
      const [u, v] = [r.ids[0], r.ids.at(-1)];
      const expected = Math.min(
        t.base.meters,
        dist(d.nodes[a], d.nodes[b]) +
          Math.min(
            distance(u, a) + distance(b, v),
            distance(u, b) + distance(a, v),
          ),
      );
      assert.ok(Math.abs(expected - r.meters) < 1e-5);
    }
  }
assert.equal(Math.round(trips[0].B.meters - trips[0].A.meters), 701);
for (const key of ["base", "A", "B", "C"])
  console.log(
    key,
    trips.reduce((s, t) => s + t[key].meters, 0),
  );
