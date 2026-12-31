import test from "node:test";
import assert from "node:assert/strict";
import { createBook, definePolicy, inspectRefresh } from "../index.js";

const common = { currency: "MOC", network: "simulation" };
const old = {
  id: "old",
  buyer: "stand",
  seller: "calendar",
  item: "game-1",
  limit: "0.3",
  priceCeiling: "0.3",
  evidence: {
    kind: "data",
    digest: "a".repeat(64),
    validFrom: 0,
    validUntil: 50,
  },
};
const next = {
  ...old,
  id: "next",
  evidence: { ...old.evidence, validFrom: 10, validUntil: 90 },
};
function setup(patch = {}) {
  const policy = definePolicy({
    id: "versions",
    budget: "0.300",
    start: 0,
    end: 100,
    jobs: [old, { ...next, ...patch }],
  });
  const book = createBook(policy);
  const query = (at = 20, job = "next", log = book.exportLog()) =>
    inspectRefresh(policy, log, { job, at });
  const steps = [
    {
      ...common,
      type: "reserve",
      at: 1,
      buyer: "stand",
      item: "game-1",
      units: 1,
      unitPrice: "0.300",
      expiresAt: 15,
    },
    { type: "deliver", at: 2, digest: old.evidence.digest },
    { ...common, type: "confirm", transaction: "txn", at: 3, amount: "0.3" },
    {
      ...common,
      type: "refund",
      transaction: "txn",
      at: 4,
      credit: "credit-a",
      amount: "0.1",
    },
    {
      ...common,
      type: "refund",
      transaction: "txn",
      at: 5,
      credit: "credit-b",
      amount: "0.2",
    },
  ];
  const run = (n) =>
    steps
      .slice(0, n)
      .forEach((e, i) =>
        assert.ok(
          book.submit({
            ...e,
            id: "step" + i,
            job: "old",
            seller: "calendar",
            order: "order1",
          }).accepted,
        ),
      );
  return { run, book, query, policy };
}
test("a new lookup can reuse a paid version even when there is no budget left", () => {
  const { run, query, book } = setup();
  assert.deepEqual(query(), {
    action: "request_quote",
    reason: "first_version",
  });
  run(3);
  const before = book.exportLog();
  assert.equal(book.snapshot().available, "0.000");
  for (const at of [10, 49])
    assert.deepEqual(query(at), { action: "reuse", source: "old" });
  assert.equal(query(50).reason, "expired_copy");
  assert.equal(query(20, "old").reason, "existing_order");
  assert.equal(book.exportLog(), before);
});
test("the buyer, seller, item and exact reference are all part of a version", () => {
  for (const patch of [
    { buyer: "other" },
    { seller: "alt" },
    { item: "game-2" },
    { evidence: { ...next.evidence, digest: "b".repeat(64) } },
  ]) {
    const { run, query } = setup(patch);
    run(3);
    assert.deepEqual(query(), {
      action: "request_quote",
      reason: patch.evidence ? "changed_version" : "first_version",
    });
  }
});
test("holds, partial credits and full credits require review", () => {
  for (const n of [1, 2, 4, 5]) {
    const { run, query } = setup();
    run(n);
    assert.deepEqual(query(), {
      action: "review",
      reason: n < 3 ? "pending_order" : "credited_order",
    });
  }
});
test("a stale, backwards or foreign lookup cannot silently create an order", () => {
  const { run, query, book, policy } = setup();
  run(3);
  for (const at of [9, 90, 100]) assert.equal(query(at).reason, "stale");
  assert.equal(query(2).reason, "clock_reversed");
  for (const args of [
    [-1],
    [1.1],
    [10, "bad"],
    [20, "next", book.exportLog().replace('"paid"', '"idle"')],
  ])
    assert.throws(() => query(...args));
  assert.throws(() =>
    inspectRefresh(policy, book.exportLog(), {
      at: 10,
      job: "next",
      seller: "someone",
    }),
  );
  assert.throws(() =>
    setup({
      evidence: { kind: "meter", maxWh: 50, maxWatts: 100, maxGap: 10 },
    }).query(),
  );
});
