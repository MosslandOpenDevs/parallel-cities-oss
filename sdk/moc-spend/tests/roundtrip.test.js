import test from "node:test";
import assert from "node:assert/strict";
import { roundTrip } from "../examples/roundtrip.js";
import { verify } from "../index.js";
for (const [title, opts, spent, held, charges, requests] of [
  ["both, corrected invoice and lost replies", {}, "0.780", "0.000", 2, 3],
  ["both, short session", { dock: "partial" }, "0.780", "0.000", 2, 2],
  ["calendar mismatch", { file: "changed" }, "0.480", "0.300", 1, 3],
  ["energy disagreement", { dock: "disputed" }, "0.300", "1.200", 1, 2],
  ["meter stops responding", { dock: "open" }, "0.300", "1.200", 1, 2],
  ["both held", { file: "changed", dock: "open" }, "0.000", "1.500", 0, 2],
  ["calendar first", { budget: "1.200" }, "0.300", "0.000", 1, 1],
  ["robot first", { budget: "1.200", first: "power" }, "0.480", "0.000", 1, 2],
  ["no budget", { budget: "0" }, "0.000", "0.000", 0, 0],
]) {
  test("two local services: " + title, async () => {
    const { snapshot: s, trace, log, manifest } = await roundTrip(opts);
    assert(!trace.some((r) => r.code === "future_reading"));
    assert.equal(s.spent, spent);
    assert.equal(s.held, held);
    assert.equal(trace.filter((v) => v.paymentRecorded).length, charges);
    assert.equal(trace.filter((v) => v.replayed).length, charges);
    assert.equal(trace.filter((v) => v.code === "duplicate").length, charges);
    assert.equal(trace.filter((v) => v.status === 402).length, 2);
    assert.equal(trace.filter((v) => v.status === 200).length, requests);
    assert.deepEqual(verify(manifest, log).snapshot, s);
  });
}
