import assert from "node:assert/strict";
import { book, offer, invoice, request, faults } from "../agent-gate.js";
import {
  replay,
  holdout,
  referenceDays,
  verify,
  defaults,
  costs,
  hindsight,
  receipt,
  modes,
} from "../agent-model.js";
import { evaluate, evidence, robotOutcomes } from "../agent-coverage.js";
import { recount, recountPairs } from "../agent-recount.js";
import { comparison } from "../market-model.js";
import { itinerary } from "../market-residents.js";

const terms = {
  service: "calendar",
  jobs: ["first", "second", "third"],
  cap: 7,
  limit: 5,
  end: 2,
};
const q = offer("calendar", "first", 4);
const make = () => book(terms);
for (const mutate of [
  (o) => (o.resource.url += "/outside"),
  (o) => (o.accepts[0].network = "demo:other"),
  (o) => (o.accepts[0].asset = "CASH"),
  (o) => (o.accepts[0].payTo = "other"),
  (o) => (o.accepts[0].scheme = "cash"),
  (o) => o.accepts[0].maxTimeoutSeconds++,
  (o) => o.accepts.push(o.accepts[0]),
  (o) => (o.x402Version = 1),
  (o) => (o.extra = true),
  ...[
    0,
    -1,
    4,
    4.5,
    "",
    null,
    true,
    "04",
    "4.0",
    "-2",
    " 4 ",
    "2e1",
    "4\n",
    "21",
  ].map((v) => (o) => (o.accepts[0].amount = v)),
]) {
  const gate = make(),
    bad = structuredClone(q);
  mutate(bad);
  assert.equal(gate.authorize("first", bad, 0).code, "quote");
  assert.equal(gate.totals().available, 7);
}
assert.throws(() => book({ ...terms, jobs: ["first", "first"] }));
assert.throws(() => book({ ...terms, jobs: ["first", "../second"] }));
assert.equal(make().authorize("other", q, 0).code, "scope");
assert.equal(make().authorize("first", q, 1).code, "window");
assert.equal(
  make().authorize("first", offer("assay", "first", 4), 0).code,
  "quote",
);
const gate = make();
const first = gate.authorize("first", q, 0);
assert.equal(first.code, "held");
const firstBill = invoice(first.payload);
assert.equal(gate.authorize("first", q, 0).code, "duplicate");
assert.equal(
  gate.authorize("first", offer("calendar", "first", 5), 0).code,
  "conflict",
);
assert.equal(gate.confirm("first", null).code, "pending");
assert.equal(
  gate.confirm("first", { ...firstBill, amount: "0" }).code,
  "mismatch",
);
assert.equal(
  gate.confirm("first", { ...firstBill, network: "demo:other" }).code,
  "mismatch",
);
assert.equal(
  gate.authorize("second", offer("calendar", "second", 4), 1).code,
  "cap",
);
const second = gate.authorize("second", offer("calendar", "second", 3), 1);
assert.equal(second.code, "held");
assert.equal(gate.totals().available, 0);
assert.equal(gate.confirm("second", firstBill).code, "mismatch");
assert.equal(
  gate.confirm("second", invoice(second.payload, false)).code,
  "released",
);
assert.equal(
  gate.confirm("second", invoice(second.payload, false)).code,
  "duplicate",
);
assert.equal(gate.confirm("second", invoice(second.payload)).code, "conflict");
assert.equal(gate.confirm("first", firstBill).code, "settled");
assert.equal(gate.confirm("first", firstBill).code, "duplicate");
assert.equal(
  gate.confirm("first", invoice(first.payload, false)).code,
  "conflict",
);
assert.equal(
  gate.authorize("third", offer("calendar", "third", 0), 2).code,
  "expired",
);
assert.equal(gate.authorize("first", q, 0).code, "window");
assert.deepEqual(gate.totals(), { charged: 4, held: 0, available: 3 });

for (const service of ["calendar", "assay"])
  for (const fault of faults) {
    const wallet = book({ ...terms, service });
    const action = request(wallet, service, "first", 0, 5, fault);
    const ok = ["none", "retry"].includes(fault);
    assert.equal(action.available, ok);
    const debit = ok || fault === "late" ? 5 : 0;
    const held = ["tamper", "timeout"].includes(fault) ? 5 : 0;
    assert.deepEqual(wallet.totals(), {
      charged: debit,
      held,
      available: 7 - debit - held,
    });
    for (const event of wallet.events())
      assert.equal(event.charged + event.held + event.available, 7);
  }
const run = (o) => replay({ ...defaults, ...o });
const ref = run({});
assert.deepEqual(
  [ref.given, ref.base, ref.delta, ref.plus, ref.minus, ref.changed],
  [4164, 4070, -114, 15, 10, 25],
);
assert.equal(run({ price: 1 }).delta, 42);
assert.equal(run({ year: 2024 }).delta, 488);
assert.equal(run({ price: 6 }).spend, 0);
assert.equal(run({ mode: "learn" }).delta, -231);
assert.equal(run({ mode: "learn" }).seen, 24);
assert.equal(run({ rule: 0, mode: "select" }).seen, 13);
assert.equal(holdout(defaults).best.mode, "select");
assert.equal(costs(defaults).perCall, 94 / 52);
assert.equal(ref.day[14].swing, -173);
assert.deepEqual(hindsight(defaults, 14), {
  late: [{ venue: 0, updated: "2025-05-16" }],
  mask: 3,
  changed: true,
  loc: 1,
  delta: 55,
});
assert.equal(hindsight({ ...defaults, mode: "off" }, 14), null);
assert.deepEqual(referenceDays(defaults, 14, 2).values, [10124, 6083]);
assert.equal(run({ price: 0, cap: 0 }).seen, 52);
assert.equal(run({ fault: "timeout", at: 0, cap: 4 }).held, 4);
assert.equal(run({ fault: "timeout", at: 0, cap: 4 }).seen, 0);
assert.deepEqual(run({ fault: "retry" }).day, ref.day);
assert.equal(run({ fault: "late" }).day[14].loc, ref.day[14].alt);
assert.equal(ref.day[14].loc, 0);
for (const [key, value] of Object.entries({
  year: 2026,
  k: 4,
  rule: 3,
  mode: "always",
  price: -1,
  cap: 1041,
  limit: 21,
  move: 1.5,
  end: 53,
  at: 52,
  fault: "more",
}))
  assert.throws(() => run({ [key]: value }));

let cases = 0;
for (const year of [2024, 2025])
  for (const k of [5, 7, 9])
    for (const rule of [0, 1, 2]) {
      const expected = itinerary(comparison(year, 250), k).strategies[rule];
      assert.deepEqual(
        run({ year, k, rule }).day.map((d) => d.loc),
        expected.stops.map((s) => s.pick),
      );
      for (const mode of modes)
        for (const [price, limit, cap, end, move] of [
          [0, 0, 0, 52, 0],
          [4, 5, 260, 52, 20],
          [20, 20, 1040, 52, 50],
          [3, 3, 39, 52, 1],
          [5, 1, 20, 52, 0],
          [3, 5, 100, 4, 0],
          [1, 5, 1, 0, 50],
        ])
          for (const fault of faults) {
            const p = {
              ...defaults,
              year,
              k,
              rule,
              mode,
              price,
              limit,
              cap,
              end,
              move,
              fault,
              at: cases % 52,
            };
            const r = replay(p);
            assert.equal(recount(p, r).length, 52);
            assert.ok(r.available >= 0 && r.charged + r.held <= cap);
            assert.ok(
              r.events.every(
                (e) =>
                  e.available >= 0 &&
                  e.held >= 0 &&
                  e.charged >= 0 &&
                  e.available + e.held + e.charged === cap,
              ),
            );
            assert.equal(r.day.at(-1).cumulative, r.delta);
            assert.ok(r.seen <= end);
            if (mode === "off") assert.equal(r.delta, 0);
            const settled = r.events
              .filter((e) => e.code === "settled")
              .map((e) => e.id);
            assert.equal(new Set(settled).size, settled.length);
            cases++;
          }
    }
const base = receipt(defaults);
for (const fault of faults)
  assert.ok(
    verify(JSON.stringify(receipt({ ...defaults, fault }), null, 2)).ok,
  );
for (const text of [
  "",
  "{}",
  "bad",
  null,
  JSON.stringify(base).replace("{", '{"format":"other",'),
  "a".repeat(131073),
]) {
  assert.equal(verify(text).ok, false);
}
for (const mutate of [
  (r) => r.result.day[0].spent++,
  (r) => (r.result.events[1].code = "held"),
  (r) => (r.policy.cap = 1000),
  (r) => (r.policy.url = "https://example.invalid"),
  (r) => r.result.day.splice(2, 1),
  (r) => r.result.delta++,
  (r) => r.result.events.push(r.result.events[1]),
]) {
  const edited = structuredClone(base);
  mutate(edited);
  assert.equal(verify(JSON.stringify(edited)).ok, false);
}

const city = evaluate(defaults, { omit: 40 });
assert.deepEqual(
  [
    city.visible,
    city.verified,
    city.robust,
    city.a.missing,
    city.a.correct,
    city.b.correct,
  ],
  [1, -1, null, 10, 27, 32],
);
assert.equal(evaluate(defaults, { weeks: 13 }).visible, null);
assert.equal(
  evaluate({ ...defaults, mode: "off" }, { defer: true }).b.precision,
  null,
);
assert.equal(evaluate(defaults, { omit: 0 }).visible, -1);
assert.equal(evaluate(defaults, { weeks: 4 }).enough, false);
assert.throws(() => evidence(10, 7, 4, 0));
assert.throws(() => evaluate(defaults, { domain: "unknown" }));
assert.deepEqual(robotOutcomes(), [3512, 83, 75, 170]);
assert.throws(() => recountPairs(0, 0, [0, 0, 0, 0]));
for (const width of [0, 100, 200])
  for (const force of [0, 4, 8, 12, 16, 20, 24, 28, 32]) {
    const raw = robotOutcomes(width, force);
    const { byAngle, perAngle } = recountPairs(width, force, raw);
    assert.equal(byAngle.length, 16);
    assert.equal(perAngle.length, 16);
    for (const omit of [0, 10, 40, 100])
      for (const defer of [false, true]) {
        const { a, b, detail } = evaluate(defaults, {
          domain: "robot",
          width,
          force,
          omit,
          defer,
        });
        assert.equal(a.n, b.n);
        for (const record of [a, b]) {
          assert.equal(
            record.shown + record.missing + record.deferred,
            record.n,
          );
          assert.ok(record.low <= record.high && record.high <= 1);
        }
        assert.equal(detail.caught, defer ? 0 : raw[3]);
      }
  }
console.log(
  cases,
  "season replays, two service policies, receipt rejection and G1 cross-checks passed",
);
