import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createBook,
  restore,
  verify,
  readRecord,
  definePolicy,
  parseMoc,
  formatMoc,
  hashData,
} from "../index.js";
import {
  ai,
  robot,
  quoteAi,
  quoteRobot,
  meter,
  asset,
  policy,
  packet,
} from "../examples/policy.js";
const p = await policy(),
  delivery = {
    ...ai,
    id: "get",
    type: "deliver",
    digest: await hashData(packet),
    at: 4,
  };
const paid = {
  ...ai,
  ...asset,
  type: "confirm",
  id: "charge",
  amount: "0.300",
  transaction: "t0",
  at: 5,
};
const report = {
  ...robot,
  type: "meter",
  record: meter(),
  id: "measure",
  at: 1800,
};
const bill = {
  ...robot,
  ...asset,
  type: "confirm",
  id: "payment-01",
  transaction: "dock-01",
  amount: "1.2",
  at: 1801,
};
const refund = {
  ...ai,
  ...asset,
  type: "refund",
  id: "credit",
  transaction: "t0",
  credit: "c0",
  amount: "0.2",
  at: 6,
};
function initiate(...commands) {
  const book = createBook(p);
  for (const cmd of commands) book.submit(cmd);
  return book;
}
function invariant(b) {
  const { spent, available, held, budget, jobs } = b.snapshot();
  assert.equal(
    parseMoc(budget),
    parseMoc(held) + parseMoc(available) + parseMoc(spent),
  );
  assert.equal(
    parseMoc(spent),
    jobs.reduce((s, j) => s + parseMoc(j.charged) - parseMoc(j.refunded), 0n),
  );
  assert.equal(
    parseMoc(held),
    jobs.reduce((s, j) => s + parseMoc(j.held), 0n),
  );
}
test("decimal accounting never depends on floating point multiplication", () => {
  for (const n of [0n, 1n, 2n, 4n, 12345n, 1000000n, 999999999999999999n])
    assert.equal(parseMoc(formatMoc(n)), n);
  assert.equal(formatMoc(parseMoc("0.004") * 120n), "0.480");
  for (const n of [
    ".100",
    "00",
    "0.1234567",
    "-0",
    "1e-3",
    "1MOC",
    "1.",
    "-1",
    "0.1\n",
    "1000000000000",
    "１",
    "",
    false,
    1.0,
    NaN,
    Infinity,
    null,
    {},
  ])
    assert.throws(() => parseMoc(n));
});
test("strict policy and commands, no extra fields or arithmetic coercion", () => {
  for (const x of [
    { ...p, start: -0 },
    { ...p, jobs: [] },
    { ...p, jobs: [p.jobs[0], p.jobs[0]] },
    { ...p, budget: 5 },
    { ...p, end: 0 },
    { ...p, x: "unrelated" },
    { ...p, jobs: [{ ...p.jobs[1], buyer: "dock-07" }] },
  ])
    assert.throws(() => definePolicy(x));
  const b = initiate();
  for (const c of [
    { ...quoteAi, buyer: "  " },
    { ...quoteAi, units: 1.5 },
    { ...quoteAi, units: 0 },
    { ...quoteAi, amount: "0.3" },
    { ...quoteAi, type: "constructor" },
    { ...quoteAi, extra: "unused" },
    { ...quoteAi, unitPrice: "0.000000000001" },
    null,
    42,
  ])
    assert.throws(() => b.submit(c));
  assert.equal(b.snapshot().revision, 0);
});
test("job, buyer, seller, item, limit and quote scope", () => {
  for (const [patch, why] of [
    [{ job: "other" }, "job_scope"],
    [{ buyer: "x" }, "scope"],
    [{ seller: "elsewhere" }, "seller"],
    [{ item: "other" }, "scope"],
    [{ units: 2 }, "quantity"],
    [{ currency: "USD" }, "asset"],
    [{ network: "mainnet" }, "asset"],
    [{ unitPrice: "0.301" }, "price"],
    [{ expiresAt: 0 }, "expired"],
    [{ expiresAt: 2401 }, "expired"],
  ]) {
    const b = initiate(),
      r = b.submit({ ...quoteAi, ...patch });
    assert.equal(r.code, why);
    assert.equal(r.held, "0.000");
    assert.equal(r.accepted, false);
  }
  const cfg = structuredClone(p);
  cfg.jobs[0].limit = "0.299999";
  assert.equal(createBook(cfg).submit(quoteAi).code, "job_limit");
  const a = initiate(quoteAi);
  assert.equal(
    a.submit({ ...quoteRobot, order: ai.order }).code,
    "order_conflict",
  );
});
test("body, time, both IDs and amounts must agree. Late replies to a timely delivery are counted", async () => {
  const b = initiate(quoteAi);
  assert.equal(b.submit({ ...paid, id: "early", at: 1 }).code, "unverified");
  assert.equal(
    b.submit({
      ...delivery,
      id: "swapped",
      at: 2,
      digest: await hashData(packet + " "),
    }).code,
    "content",
  );
  assert.equal(
    b.submit({ ...delivery, id: "m", order: "x", at: 3 }).code,
    "no_reservation",
  );
  assert.equal(b.submit(delivery).code, "verified");
  assert.equal(
    b.submit({ ...delivery, id: "switched", digest: await hashData("other") })
      .code,
    "proof_conflict",
  );
  assert.equal(
    b.submit({ ...paid, id: "wrong", amount: "0.299999" }).code,
    "amount",
  );
  assert.equal(b.submit({ ...paid, id: "moc", currency: "ABC" }).code, "asset");
  assert.equal(
    b.submit({ ...paid, id: "different", seller: "other" }).code,
    "seller",
  );
  assert.equal(b.submit({ ...paid, id: "after", at: 3200 }).code, "paid");
  assert.equal(b.snapshot().spent, "0.300");
  const late = initiate(quoteAi);
  assert.equal(late.submit({ ...delivery, at: 90 }).code, "stale");
  assert.equal(
    late.submit({ ...delivery, id: "late", at: 110 }).code,
    "expired",
  );
  assert.equal(late.snapshot().held, "0.300");
  assert.equal(
    late.submit({ ...ai, type: "decline", id: "cancel", at: 111 }).code,
    "declined",
  );
  assert.equal(
    late.submit({ ...delivery, id: "again", at: 112 }).code,
    "closed",
  );
});
test("charge receipts are order bound and once-only. Refund IDs have their own limits", () => {
  const b = initiate(quoteAi, delivery, paid);
  const log = b.exportLog();
  assert.equal(b.submit(paid).replayed, true);
  assert.equal(b.exportLog(), log);
  assert.throws(() => b.submit({ ...paid, amount: "1" }), /id_conflict/);
  assert.throws(
    () => b.submit({ ...paid, id: "earlier", at: 1 }),
    /clock_reversed/,
  );
  assert.equal(b.submit({ ...paid, id: "again" }).code, "duplicate");
  assert.equal(
    b.submit({ ...paid, id: "also", transaction: "other" }).code,
    "already_paid",
  );
  assert.equal(
    b.submit({ ...ai, type: "decline", id: "cancel", at: 6 }).code,
    "already_paid",
  );
  assert.equal(b.submit(refund).code, "refunded");
  assert.equal(b.submit(refund).replayed, true);
  assert.equal(b.submit({ ...refund, id: "repeat" }).code, "credit_conflict");
  assert.equal(
    b.submit({ ...refund, id: "too-much", credit: "c1" }).code,
    "over_refund",
  );
  assert.equal(
    b.submit({
      ...refund,
      id: "unused",
      credit: "c1",
      amount: "0.1",
      transaction: "different",
    }).code,
    "unknown_payment",
  );
  assert.equal(
    b.submit({ ...refund, id: "left", credit: "c1", amount: "0.1" }).status,
    "refunded",
  );
  assert.equal(b.snapshot().spent, "0.000");
  invariant(b);
});
test("a transaction cannot settle a second job", () => {
  const b = initiate(quoteRobot, quoteAi, delivery, paid, report);
  assert.equal(
    b.submit({ ...bill, transaction: "t0" }).code,
    "transaction_conflict",
  );
  assert.equal(b.snapshot().held, "1.200");
  invariant(b);
});
test("disconnected meters, impossible paths and incomplete bills preserve the hold", () => {
  const cases = [
    [{ closed: false, claimedWh: null }, "meter_pending"],
    [{ station: "other" }, "meter_scope"],
    [{ job: "other" }, "meter_scope"],
    [{ samples: [[0, 1]] }, "meter_origin"],
    [
      {
        samples: [
          [0, 0],
          [10, 1],
          [9, 1],
        ],
      },
      "meter_sequence",
    ],
    [
      {
        samples: [
          [0, 0],
          [360, 60],
          [720, 59],
        ],
      },
      "meter_sequence",
    ],
    [
      {
        samples: [
          [0, 0],
          [359, 60],
        ],
      },
      "meter_power",
    ],
    [
      {
        samples: [
          [0, 0],
          [361, 60],
        ],
      },
      "meter_gap",
    ],
    [{ samples: [[0, 0]], claimedWh: 0 }, "no_delivery"],
    [{ samples: meter(120).samples }, "bill_mismatch"],
  ];
  for (const [patch, code] of cases) {
    const b = initiate(quoteRobot);
    assert.equal(
      b.submit({ ...report, record: { ...meter(), ...patch } }).code,
      code,
    );
    assert.equal(b.submit(bill).code, "unverified");
    assert.equal(b.snapshot().held, "1.200");
    invariant(b);
  }
  assert.equal(
    initiate(quoteRobot).submit({ ...report, at: 1799 }).code,
    "future_reading",
  );
  assert.equal(
    initiate({ ...quoteRobot, units: 120 }).submit(report).code,
    "over_delivery",
  );
});
test("a partial charge costs the delivered quantity and releases only on confirmation", () => {
  const b = initiate(quoteRobot);
  assert.equal(b.submit({ ...report, record: meter(120) }).code, "verified");
  assert.equal(b.snapshot().jobs[1].due, "0.480");
  assert.equal(b.submit(bill).code, "amount");
  assert.equal(b.snapshot().held, "1.200");
  assert.equal(b.submit({ ...bill, id: "exact", amount: "0.48" }).code, "paid");
  assert.equal(b.snapshot().available, "1.020");
  invariant(b);
});
test("a meter record copied in, a snapshot copied out and a policy captured at construction", () => {
  const g = structuredClone(p),
    b = createBook(g),
    r = structuredClone(report);
  g.jobs[1].limit = "0.01";
  g.jobs[1].evidence.maxWatts = 1;
  b.submit(quoteRobot);
  b.submit(r);
  r.record.samples.at(-1)[1] = 2;
  b.snapshot().jobs[1].due = "999";
  assert.equal(b.submit(bill).code, "paid");
  assert.ok(verify(p, b.exportLog()).ok);
});
test("the separately supplied policy and every result are checked during replay", () => {
  const b = initiate(quoteAi, quoteRobot, delivery, paid, report, bill),
    s = b.exportLog(),
    t = JSON.parse(s);
  assert.deepEqual(
    restore(p, JSON.stringify(t, null, 2)).snapshot(),
    b.snapshot(),
  );
  assert.ok(!verify({ ...p, budget: "5" }, s).ok);
  for (const bad of [
    s.slice(0, -1),
    s.replace('"events":', '"events":[],"events":'),
    s.replace('"simulation":true', '"simulation":false'),
    s.replace('"revision":1', '"revision":1.0'),
    s.replace('"paid"', '"declined"'),
    s.replace('"spent":"0.300"', '"spent":"0.111"'),
    s.replace('"buyer":', '"other":false,"buyer":'),
    s + "[]",
    "{}",
    "null",
    "[".repeat(17) + "]".repeat(17),
  ])
    assert.equal(verify(p, bad).ok, false);
  for (let i = 0; i < t.events.length; i++) {
    const v = structuredClone(t);
    v.events.splice(i, 1);
    assert.equal(verify(p, JSON.stringify(v)).ok, false);
  }
  assert.throws(() => readRecord('{"x":1,"x":2}'));
  assert.deepEqual(readRecord(' { "label" : "one two" } '), {
    label: "one two",
  });
});
test("overlapping purchases, partial use, retries and exhaustion on a grid of budgets", async () => {
  let count = 0;
  for (let cents = 0; cents <= 160; cents++)
    for (const reverse of [false, true])
      for (const wh of [60, 120, 180, 240, 300]) {
        const config = { ...p, budget: formatMoc(BigInt(cents) * 10000n) };
        const b = createBook(config);
        const pairs = reverse ? [quoteRobot, quoteAi] : [quoteAi, quoteRobot];
        let left = cents,
          spent = 0;
        for (const q of pairs) {
          const a = b.submit(q),
            needed = q === quoteAi ? 30 : 120;
          assert.equal(a.accepted, left >= needed);
          if (left >= needed) {
            left -= needed;
            spent += needed === 30 ? 30 : wh * 0.4;
          }
          assert.equal(b.submit(q).replayed, true);
          invariant(b);
        }
        for (const act of [
          delivery,
          paid,
          { ...report, record: meter(wh) },
          { ...bill, amount: formatMoc(4000n * BigInt(wh)) },
        ]) {
          b.submit(act);
          invariant(b);
        }
        assert.equal(parseMoc(b.snapshot().spent), BigInt(spent) * 10000n);
        assert.equal(b.snapshot().held, "0.000");
        assert.equal(verify(config, b.exportLog()).ok, true);
        count++;
      }
  assert.equal(count, 1610);
});

test("a corrected bill cannot rewrite a closed, previously observed delivery", () => {
  const b = initiate(quoteRobot);
  assert.equal(
    b.submit({ ...report, record: { ...meter(120), claimedWh: 300 } }).code,
    "bill_mismatch",
  );
  const saved = b.exportLog();
  for (const candidate of [
    meter(60),
    meter(300),
    { ...meter(120), closed: false },
  ]) {
    const v = restore(p, saved);
    assert.equal(
      v.submit({ ...report, id: "new-bill", record: candidate }).code,
      "meter_conflict",
    );
    assert.equal(
      v.submit({ ...robot, id: "cancel", type: "decline", at: 1800 }).code,
      "delivery_started",
    );
    assert.equal(v.snapshot().held, "1.200");
    assert.equal(
      v.submit({ ...report, record: meter(120), id: "correct" }).code,
      "verified",
    );
    const corrected = { ...bill, amount: "0.48" };
    assert(v.submit(corrected).paymentRecorded);
    assert(!v.submit(corrected).paymentRecorded);
    assert(!v.submit({ ...corrected, id: "another-id" }).paymentRecorded);
    assert.equal(v.snapshot().spent, "0.480");
    invariant(v);
  }
});
test("an open reading can be extended without losing its prefix", () => {
  const b = initiate(quoteRobot);
  assert.equal(
    b.submit({
      ...report,
      at: 720,
      record: { ...meter(120), closed: false, claimedWh: null },
    }).code,
    "meter_pending",
  );
  assert.equal(
    b.submit({ ...report, at: 720, id: "bad", record: meter(60) }).code,
    "meter_conflict",
  );
  assert.equal(b.submit({ ...report, id: "full" }).code, "verified");
  assert.equal(b.submit(bill).paymentRecorded, true);
  invariant(b);
});
test("a supplier decline cannot release a hold for a verified delivery", () => {
  const b = initiate(quoteAi, delivery);
  assert.equal(
    b.submit({ ...ai, id: "cancel", type: "decline", at: 4 }).code,
    "delivery_started",
  );
  assert.equal(b.snapshot().held, "0.300");
  assert.equal(b.submit(paid).paymentRecorded, true);
  assert.equal(b.submit(paid).paymentRecorded, false);
  invariant(b);
});
test("policy and command discriminators must be values", () => {
  let touched = false;
  const bad = () => {
    touched = true;
    throw Error("unexpected callback");
  };
  const q = Object.defineProperty({ ...quoteAi }, "type", { get: bad });
  const spec = structuredClone(p);
  Object.defineProperty(spec.jobs[0].evidence, "kind", { get: bad });
  assert.throws(() => createBook(spec));
  assert.throws(() => createBook(p).submit(q));
  assert(!touched);
});
