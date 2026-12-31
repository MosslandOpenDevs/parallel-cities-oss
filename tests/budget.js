import assert from "node:assert/strict";
import {
  newYork,
  proposals,
  helsinki,
  progress,
  initial,
  serialize,
  districts,
  caps,
  rounds,
  areas,
  years,
  scopes,
  themes,
} from "../budget-model.js";

let subsets = 0,
  pairs = 0,
  offers = 0;
assert.equal(districts.length, 26);
for (const district of districts) {
  const items = proposals(district);
  assert(items.length <= 20 && items.length >= 6);
  offers += items.length;
  const byId = [...items].sort((a, b) => a.id - b.id);
  const scores = caps.map(() => ({ v: 0, c: 0, m: 0 }));
  // Exhaust every subset, including over-budget ones, independently from the
  // runtime's dominance pruning. Traverse masks in ascending order for ties.
  function visit(i, c, v, m) {
    if (i >= 0) {
      visit(i - 1, c, v, m);
      const r = byId[i];
      visit(i - 1, c + r.cost, v + r.votes, m | (1 << i));
      return;
    }
    subsets++;
    for (let j = 0; j < caps.length; j++) {
      if (c > caps[j]) continue;
      const best = scores[j];
      if (v > best.v || (v === best.v && c < best.c)) scores[j] = { v, c, m };
    }
  }
  visit(byId.length - 1, 0, 0, 0);
  for (const [index, cap] of caps.entries()) {
    const ids = items.map((r) => r.id);
    const r = newYork(district, cap, [0, 23, ...ids, ...ids]);
    const expected = scores[index];
    assert.deepEqual([r.sum.cost, r.sum.votes], [expected.c, expected.v]);
    assert.deepEqual(
      [...r.sum.ids].sort((a, b) => a - b),
      byId.filter((a, i) => expected.m & (1 << i)).map((a) => a.id),
    );
    assert.deepEqual(r.own, r.votes);
    assert(r.sum.votes >= r.votes.votes);
    assert(r.own.cost <= cap && r.sum.cost <= cap);
    const saved = {
      ...initial(new URLSearchParams()),
      district,
      cap,
      selection: r.selection,
      mode: "own",
    };
    assert.deepEqual(initial(new URLSearchParams(serialize(saved))), saved);
    pairs++;
  }
}
assert.equal(offers, 328);
const a = newYork(31, 1e6);
assert.deepEqual(a.votes.ids, [1]);
assert.deepEqual(a.sum.ids, [2, 5, 8, 10, 12, 16, 19]);
assert.deepEqual(
  [a.votes.votes, a.sum.votes, a.sum.cost, a.archive.cost],
  [1674, 6369, 975000, 2300000],
);
assert.throws(() => newYork(23, 1e6), RangeError);
assert.throws(() => newYork(3, -1), RangeError);

const expected = [
  [10000000, 9745000, 54, 640],
  [8800000, 8723241, 45, 698],
  [8800000, 8686000, 75, 396],
  [4395620, 4233000, 44, 297],
];
let stresses = 0;
for (const [i, y] of rounds.entries()) {
  const totals = [0, 0, 0, 0];
  for (const area of areas(y)) {
    const b = helsinki(y, area, 0);
    assert(b.balance >= 0);
    [b.cap, b.cost, b.chosen.length, b.submitted].forEach(
      (v, j) => (totals[j] += v),
    );
    for (let s = 0; s < 16; s++) {
      const x = helsinki(y, area, s);
      assert.equal(x.balance, b.cap * 100 - b.cost * (100 + s));
      assert.equal(x.balance < 0, b.threshold !== null && b.threshold <= s);
      assert.equal(
        x.chosen.reduce((a, r) => a + r.extra, 0),
        x.delta,
      );
      stresses++;
    }
  }
  assert.deepEqual(totals, expected[i]);
}
assert.equal(stresses, 480);
assert.equal(helsinki(2025, 1, 5).balance, -8989700);
assert.throws(() => helsinki(2025, 0, 5), RangeError);
assert.throws(() => helsinki(2020, 0, 1.01), RangeError);

const all = progress(0, -1, -1);
assert.deepEqual(
  [all.count, all.cost, all.done.count, all.done.cost],
  [1447, 850063707, 855, 376348157],
);
assert.equal(progress(0, 0, -1).count, 69);
assert.equal(progress(0, -2, -1).count, 1378);
assert.equal(progress(2023, -2, -1).done.count, 22);
assert.equal(progress(2014, -2, -1).countPct, null);
assert.throws(() => progress(2020, -1, -1), RangeError);
let filters = 0;
for (const edition of [0, ...years]) {
  for (const topic of themes) {
    const rows = scopes.map((s) => progress(edition, s, topic));
    for (const key of ["count", "cost"]) {
      assert.equal(rows[0][key], rows[1][key] + rows[2][key]);
      for (const r of rows) {
        assert.equal(
          r.bins.reduce((s, b) => s + b[key], 0),
          r[key],
        );
        const pct = r[key + "Pct"];
        assert(r[key] === 0 ? pct === null : pct >= 0 && pct <= 100);
      }
    }
    filters += rows.length;
  }
}
assert.equal(filters, 432);
assert.deepEqual(
  initial(
    new URLSearchParams(
      "city=null&district=999&cap=-1&round=1998&mode=7&scope=3&topic=99&area=-1&year=2020&shock=Infinity&chosen=500.500.0",
    ),
  ),
  initial(new URLSearchParams()),
);
console.log("Civic budgets", { subsets, pairs, stresses, filters });
