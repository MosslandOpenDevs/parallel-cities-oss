import assert from "node:assert/strict";
import {
  cities,
  days,
  shifts,
  budgets,
  fees,
  bills,
  methods,
  compare,
  compareDays,
  samples,
  smallestMargin,
  reportBody,
  run,
  settings,
  leaders,
  matrix,
  hindsight,
  price,
  money,
} from "../moc-depot-model.js";
import { orders, reconcile } from "../moc-depot-ledger.js";
import { verify } from "../sdk/moc-spend/index.js";
const full = process.argv.includes("--full");
const day0 = "2025-02-12";
const zero = { city: "mexico", date: day0, start: 7 };
const edge = { ...zero, city: "auckland" };
const before = compare(edge);
assert.deepEqual(before.actual.wh, [32, 110, 205]);
assert.deepEqual(before.estimate, [35, 113, 201]);
assert.deepEqual(before.selected.stored, [297, 300]);
assert.deepEqual(before.scenarios.guard.stored, [300, 300]);
assert.deepEqual(before.selected.steps[0].paid, [5, 0]);
assert.equal(before.selected.spent, 1060);
assert.equal(before.lower.cost, 1012);
assert.deepEqual(smallestMargin(edge), {
  margin: 3,
  committed: 1072,
  grid: 253,
});
assert.equal(compare({ ...edge, margin: 2 }).selected.complete, 1);
const a = compare({ ...edge, margin: 3 });
assert.equal(a.selected.complete, 2);
assert.equal(a.selected.committed, 1072);
assert.deepEqual(a.selected.steps[0].paid, [8, 0]);
const mx = compare(zero);
assert.equal(mx.selected.complete, 2);
assert.equal(mx.selected.grid, 210);
assert.equal(mx.selected.spent, 900);
assert.equal(mx.selected.used, 390);
assert.equal(mx.scenarios.guard.spent, 1200);
assert.equal(mx.scenarios.last.complete, 1);
assert.deepEqual(leaders(mx), ["report"]);
assert.equal(compareDays(zero).counts.lower, 37);
assert.equal(compareDays(edge).counts.miss, 17);
for (const k of [
  "date",
  "budget",
  "start",
  "margin",
  "city",
  "method",
  "fee",
  "bill",
]) {
  for (const input of [
    null,
    -2,
    undefined,
    "-01",
    "1.5",
    {},
    [2],
    Infinity,
    NaN,
    "2025-02-03",
    "__proto__",
    "constructor",
  ]) {
    assert.deepEqual(settings({ [k]: input }), settings());
  }
}
assert.equal(cities.length, 36);
assert.equal(days.length, 44);
assert.equal(matrix(edge).length, 396);
assert(matrix(edge).every((row) => row.length === 33));
assert.equal(hindsight([0, 0, 0]).possible, false);
assert.equal(hindsight([0, 0, 500]).minimum, 300);
assert.equal(hindsight([0, 0, 500]).possible, true);
// Enumerate the first two hourly orders. The third is the remaining
// patrol demand after sunlight. No bound or scheduling policy is reused.
function exhaustive([x, y, z]) {
  let best = Infinity;
  for (let first = 0; first <= 150; first++) {
    if (x + first > 600 && first > 0) break;
    for (let next = 0; next <= 150; next++) {
      const delivered = Math.min(600, x + first + y + next);
      if (delivered < 300) continue;
      const last = Math.max(0, 600 - delivered - z);
      if (last > 150) continue;
      best = Math.min(best, first + next + last);
    }
  }
  return best;
}
const sum = (arr) => arr.reduce((n, m) => n + m, 0);
const mc = (s) => Number(s.replace(".", ""));
let checks = 0,
  journals = 0,
  blocks = 0,
  bounds = 0,
  partials = 0,
  strictlyBetter = 0;
for (const place of cities) {
  const city = place.id;
  for (const start of shifts)
    for (const date of days) {
      const obs = samples({ city, start, date });
      const { actual, history, estimate } = obs;
      const smallest = hindsight(actual.wh);
      assert.equal(new Date(date) - new Date(history[0].date), 3 * 864e5);
      assert.equal(new Date(date) - new Date(history[2].date), 864e5);
      for (let i = 0; i < 3; i++) {
        assert.equal(
          estimate[i],
          history.map((r) => r.wh[i]).sort((a, b) => a - b)[1],
        );
        assert.equal(actual.wh[i], Math.round(actual.sunlight[i] * 0.48));
      }
      assert(
        obs.stamps.every((v) => v.endsWith(city === "mumbai" ? ":30" : ":00")),
      );
      if (full || date === day0) {
        const e = exhaustive(actual.wh);
        assert.equal(e, smallest.possible ? smallest.minimum : Infinity);
        bounds++;
      }
      for (const budget of budgets) {
        const cap = mc(budget);
        const v = compare({ city, date, start, budget });
        assert.equal(
          v.scenarios.guard.complete === 2,
          smallest.possible && cap >= smallest.cost,
        );
        assert(v.scenarios.guard.spent <= v.scenarios.now.spent);
        assert.equal(v.scenarios.guard.complete, v.scenarios.now.complete);
        // Paying for a historical estimate can cost a departure, or lower
        // commitments when both robots still make their deadlines.
        if (
          v.scenarios.report.complete === 2 &&
          v.scenarios.report.committed < v.scenarios.guard.committed
        )
          strictlyBetter++;
        if (v.scenarios.report.complete < v.scenarios.guard.complete)
          partials++;
        for (const s of Object.values(v.scenarios)) {
          assert.equal(s.committed, s.grid * price + s.cost);
          assert.equal(s.available + s.held + s.spent, cap);
          assert.equal(s.used + s.grid, sum(s.stored));
          assert(s.spent >= 0 && s.available >= 0 && s.held >= 0);
          assert.equal(s.steps[1].stored[0], s.steps[2].stored[0]);
          if (s.complete === 2)
            assert(s.grid >= smallest.minimum && smallest.possible);
          for (const step of s.steps) {
            assert.equal(step.excess + sum(step.solar), actual.wh[step.t]);
            assert(sum(step.paid) <= 150);
            assert.equal(step.available + step.held + step.spent, cap);
            for (const i of [0, 1]) {
              assert(
                step.start[i] + step.paid[i] + step.solar[i] ===
                  step.stored[i] && step.stored[i] <= 300,
              );
              if (step.t === 2 && i === 0)
                assert.equal(step.solar[i] + step.paid[i], 0);
            }
            blocks++;
          }
          checks++;
        }
      }
      const altered = {
        ...obs,
        actual: { ...actual, wh: [actual.wh[0], 0, 601] },
      };
      const altered2 = {
        ...obs,
        actual: { ...actual, wh: [actual.wh[0], actual.wh[1], 0] },
      };
      for (const method of methods) {
        const direct = run(obs, method);
        assert.deepEqual(run(altered, method).steps[0], direct.steps[0]);
        assert.deepEqual(
          run(altered2, method).steps.slice(0, 2),
          direct.steps.slice(0, 2),
        );
      }
    }
  const length = full ? days.length : 3;
  for (let i = 0; i < length; i++) {
    const base = {
      city,
      date: days[i],
      margin: i % 5 === 0 ? 3 : i % 151,
      budget: budgets[i % 7],
      start: shifts[i % 3],
      fee: fees[(i + cities.indexOf(place)) % 3],
    };
    for (const method of methods) {
      const input = {
        ...base,
        method,
        bill: bills[(i + methods.indexOf(method)) % 3],
      };
      const r = await orders(input);
      const { selected: s } = compare(input);
      if (method === "report") assert.deepEqual(r.card, reportBody(input));
      else assert.equal(r.card, null);
      assert.equal(r.snapshot.held, money(s.held));
      assert.equal(r.snapshot.spent, money(s.spent));
      assert.equal(r.snapshot.groups[0].available, r.snapshot.available);
      assert.equal(r.snapshot.groups.length, 4);
      assert.equal(
        r.rows.filter((a) => a.id === "sun-card").length,
        s.cost ? 1 : 0,
      );
      assert.equal(
        r.rows.filter((a) => a.status === "bill_mismatch").length,
        s.held ? 1 : 0,
      );
      assert(verify(r.policy, r.journal).ok);
      journals++;
    }
  }
}
assert(strictlyBetter > 0 && partials > 0);
for (const bill of bills) {
  const input = { ...edge, bill, margin: 3 };
  const r = await orders(input);
  assert.equal(r.snapshot.held, bill === "over" ? "0.032" : "0.000");
  assert.equal(r.snapshot.spent, bill === "over" ? "1.040" : "1.072");
  const first = r.rows[1];
  assert.equal(first.claim, bill === "ok" ? 8 : 18);
  assert.equal(first.units, 8);
  assert((await reconcile(input, r.policy, r.journal)).ok);
  const change = JSON.parse(r.journal);
  change.final.spent = "1.073";
  assert(!(await reconcile(input, r.policy, JSON.stringify(change))).ok);
  const wrong = { ...r.policy, budget: "1.199" };
  assert(!(await reconcile(input, wrong, r.journal)).ok);
  assert(!(await reconcile({ ...input, margin: 2 }, r.policy, r.journal)).ok);
}
console.log("Two charging bays", {
  cases: checks,
  blocks,
  journals,
  bounds,
  strictlyBetter,
  missed: partials,
});
