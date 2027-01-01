import assert from "node:assert/strict";
import {
  sharedBudget,
  poolReplay,
  verifyPool,
  initialPool,
  services,
  outcomes,
} from "../agent-pool.js";
import { offer, invoice } from "../agent-gate.js";
const names = Object.keys(services);
const quote = (name) => offer(name, services[name].id, services[name].price);
let n = 0;
for (const cap of Array.from({ length: 11 }, (_, i) => i))
  for (const first of names)
    for (const outcome of outcomes) {
      const record = poolReplay({ cap, first, outcome });
      const { events, summary } = record;
      const second = names.find((x) => x !== first),
        a = services[first].price,
        b = services[second].price;
      const before = a <= cap && outcome !== "reroute" ? a : 0;
      const held = ["timeout", "mismatch"].includes(outcome) ? before : 0;
      const paid = held || outcome === "void" ? 0 : before;
      const secondPaid = b <= cap - held - paid ? b : 0;
      assert.equal(summary.held, held);
      assert.equal(summary.charged, paid + secondPaid);
      assert.equal(summary.available, cap - held - paid - secondPaid);
      assert.equal(summary.reserved, before + (b <= cap - before ? b : 0));
      assert.equal(summary.separate, before + (b <= cap ? b : 0));
      for (const e of events) {
        assert.equal(e.held + e.charged + e.available, cap);
        assert.ok(Math.min(e.held, e.charged, e.available) >= 0);
      }
      assert.deepEqual(verifyPool(JSON.stringify(record, null, 2)), record);
      assert.equal(
        verifyPool(
          JSON.stringify(record).replace('"policy":', '"policy":{},"policy":'),
        ),
        null,
      );
      const copy = structuredClone(record);
      for (const e of copy.events) {
        e.held++;
        assert.equal(verifyPool(JSON.stringify(copy)), null);
        e.held--;
      }
      n++;
    }
assert.equal(verifyPool("[]"), null);
assert.throws(() => poolReplay({ ...initialPool, cap: 5.5 }));
assert.throws(() => poolReplay({ ...initialPool, first: "__proto__" }));
assert.throws(() => poolReplay({ ...initialPool, outcome: "replace" }));
const budget = sharedBudget(6);
assert.equal(budget.authorize("__proto__", {}).code, "scope");
assert.equal(budget.authorize("calendar", quote("assay")).code, "quote");
const a = budget.authorize("calendar", quote("calendar"));
assert.equal(budget.authorize("assay", quote("assay")).code, "cap");
assert.equal(budget.confirm("assay", invoice(a.payload)).code, "unknown");
assert.equal(budget.confirm("calendar", null).code, "pending");
assert.equal(
  budget.confirm("calendar", invoice(a.payload, false)).code,
  "released",
);
assert.equal(budget.confirm("calendar", invoice(a.payload)).code, "conflict");
assert.equal(budget.authorize("calendar", quote("calendar")).code, "duplicate");
assert.equal(budget.authorize("assay", quote("assay")).code, "held");
assert.deepEqual(budget.totals(), { charged: 0, held: 3, available: 3 });
const wallet = sharedBudget(7);
const calls = await Promise.all(
  Array.from({ length: 32 }, async (_, i) => {
    const key = names[i % 2],
      record = wallet.authorize(key, quote(key));
    if (!record.payload) return record.code;
    await Promise.resolve();
    const own = invoice(record.payload);
    // Arrivals reversed or mislabeled must not release a different hold.
    const other = names.find((x) => x !== key);
    assert.ok(
      ["mismatch", "unknown"].includes(wallet.confirm(other, own).code),
    );
    return wallet.confirm(key, own).code;
  }),
);
assert.equal(calls.filter((x) => x === "duplicate").length, 30);
assert.deepEqual(wallet.totals(), { charged: 7, held: 0, available: 0 });
console.log(
  n,
  "shared-budget traces, altered logs and 32 concurrent requests passed",
);
