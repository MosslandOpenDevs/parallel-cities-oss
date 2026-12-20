import { vote, simulate } from "../model.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) => JSON.parse(readFileSync(name + ".json"));
const c = read("city");
for (const rule of ["plurality", "runoff"]) {
  const e = vote(c, rule),
    a = simulate(c, e);
  assert.deepEqual(e, read(rule));
  assert.deepEqual(a, simulate(read("city"), read(rule)));
  assert.equal(a.trips[0].minutes, rule === "plurality" ? 28 : 13);
  assert.equal(
    a.districts.N.saved + a.districts.S.saved,
    a.trips.reduce((s, t) => s + t.baseline - t.minutes, 0),
  );
  assert.throws(() => simulate({ ...c, budget: 1 }, e));
  console.log(rule, a.districts);
}
c.residents[4][0] = "ABC";
const control = ["plurality", "runoff"].map((r) => simulate(c, vote(c, r)));
assert.deepEqual(
  control.map((x) => x.election.winner),
  ["A", "A"],
);
assert.deepEqual(control[0].trips, control[1].trips);

import { compare } from "../model.js";
const original = read("city");
const pair = ["plurality", "runoff"].map((r) => simulate(original, read(r)));
const { rows, ...stats } = compare(pair);
assert.deepEqual(stats, {
  delta: -63,
  average: -7,
  faster: 6,
  slower: 3,
  unchanged: 0,
  extraCost: 15,
});
assert.equal(compare(control).unchanged, 9);
for (const winner of "ABC") {
  const manual = simulate(original, { rule: "scenario", winner, rounds: [] });
  assert.equal(manual.spent, original.cost[winner]);
  assert.equal(compare([manual, manual]).delta, 0);
}
assert.deepEqual(
  [..."ABC"].map((winner) => {
    const {
      districts: { N, S },
    } = simulate(original, { rule: "scenario", winner, rounds: [] });
    return N.saved + S.saved;
  }),
  [80, 143, 144],
);

import { sweep } from "../sensitivity.js";
const grid = sweep(original);
assert.equal(grid.length, 17);
assert.equal(grid.map((d) => d.leaders.join("")).join(""), "AAAABBBBCCCCCCCCC");
assert.deepEqual(grid[8].input, original);
assert.equal(grid[7].outcomes.B.saved, 132);
assert.equal(grid[8].outcomes.C.saved, 144);
assert.equal(compare([grid[8].outcomes.B, grid[8].outcomes.C]).slower, 4);
assert.ok(
  sweep({ ...original, budget: 90 }).every((d) => d.leaders.join("") === "A"),
);
