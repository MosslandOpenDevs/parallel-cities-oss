import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { population, solve, measure, position } from "../flow-model.js";
import { experiment } from "../han-model.js";
const read = (f) => JSON.parse(readFileSync(f + ".json", "utf8"));
const data = read("seoul"),
  { nodes } = data,
  { edges } = experiment(data, read("city")),
  pop = population(nodes);
assert.deepEqual(pop, population(nodes));
assert.equal(pop.people.length, 680);
assert.equal(pop.zones.length, 34);
const base = solve(nodes, pop.people);
for (const k of ["base", "A", "B", "C"]) {
  const routes = k === "base" ? base : solve(nodes, pop.people, edges[k]);
  const stats = measure(pop, base, routes);
  assert.equal(stats.gain, { base: 0, A: 174, B: 163, C: 128 }[k]);
  assert.equal(
    stats.sum.toFixed(1),
    stats.cells.reduce((s, r) => s + r.saved * r.count, 0).toFixed(1),
  );
  assert.equal(
    stats.counts.reduce((s, r) => s + r.count, 0),
    routes.reduce((s, r) => s + r.ids.length - 1, 0),
  );
  for (const [i, r] of routes.entries()) {
    const p = pop.people[i];
    assert.equal(r.ids[0], p.start);
    assert.equal(r.ids.at(-1), p.end);
    assert.ok(r.meters <= base[i].meters + 0.00001);
    assert.ok(Math.abs(r.seconds - (r.meters * 3.6) / p.speed) < 1e-6);
    assert.ok(position(nodes, r, 90));
    assert.ok(position(nodes, r, 230));
    assert.deepEqual(position(nodes, r, p.depart), nodes[p.start].slice(0, 2));
    assert.equal(position(nodes, r, p.depart - 1), null);
    assert.equal(position(nodes, r, r.at.at(-1)), null);
  }
  console.log(k, stats.gain, (stats.sum / 60).toFixed(1));
}
const [a, b] = ["A", "B"].map((k) =>
  measure(pop, base, solve(nodes, pop.people, edges[k])),
);
const differences = a.cells.map((c, i) => c.saved - b.cells[i].saved);
assert.equal(differences.filter((n) => n > 0.05).length, 20);
assert.equal(differences.filter((n) => n < -0.05).length, 3);
assert.equal(differences[20].toFixed(1), "40.3");
