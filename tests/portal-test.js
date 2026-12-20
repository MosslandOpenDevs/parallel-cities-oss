import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { studio, gate, network, south } from "../portal-model.js";
const { nodes } = JSON.parse(readFileSync("seoul.json", "utf8"));
const m = studio(nodes),
  counts = [0, 0, 0, 0];
nodes.forEach((a, i) =>
  a.slice(2).forEach((j) => {
    const k = gate(a, nodes[j]);
    if (k >= 0 && j > i) counts[k]++;
  }),
);
assert.deepEqual(counts, [2, 1, 2, 3]);
assert.deepEqual(network(nodes, 15), nodes);
assert.equal(m.run(0).count, 0);
assert.equal(m.run(0).mean, null);
for (let mask = 0; mask < 16; mask++) {
  const w = m.run(mask);
  if (mask) assert.equal(w.count, 680);
  for (const [i, r] of w.routes.entries()) {
    const p = m.people[i];
    assert.notEqual(south(nodes[p.start]), south(nodes[p.end]));
    if (!r) {
      assert.equal(mask, 0);
      assert.equal(m.locate(r, i, 300), nodes[p.start]);
      continue;
    }
    assert.equal(r.ids[0], p.start);
    assert.equal(r.ids.at(-1), p.end);
    for (let j = 1; j < r.ids.length; j++) {
      const k = gate(nodes[r.ids[j - 1]], nodes[r.ids[j]]);
      assert.ok(k === -1 || mask & (1 << k));
    }
    for (let k = 0; k < 4; k++)
      assert.ok(m.run(mask | (1 << k)).routes[i].meters <= r.meters + 0.0001);
  }
}
for (const mask of [1, 2, 4, 8, 15])
  console.log(mask, m.run(mask).count, (m.run(mask).mean / 60).toFixed(2));
assert.equal((m.run(4).routes[0].seconds / 60).toFixed(1), "13.0");
assert.equal((m.run(15).routes[0].seconds / 60).toFixed(1), "7.3");
