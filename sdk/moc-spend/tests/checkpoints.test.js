import { test } from "node:test";
import assert from "node:assert/strict";
import { verify } from "../index.js";
import {
  reconcileSteps,
  relaySteps,
  grantSteps,
} from "../examples/checkpoints.js";

const parcel = ["R1", "R2", "R3"].flatMap((from, i) => {
  const at = 7 * (i + 1),
    leg = i + 1,
    to = leg === 3 ? "D4" : "R" + (i + 2);
  const shared = { from, to, leg, parcel: "PX-17" };
  return [
    { ...shared, type: "send", logged: at - 1, observed: at - 1 },
    { ...shared, type: "receive", logged: at, observed: at },
  ];
});
const report = (day, stage, id) => ({
  type: "report",
  actor: "maker",
  day,
  stage,
  id,
  evidence: id,
});
const review = (day, stage, id, amount) => ({
  type: "review",
  actor: "reviewer",
  day,
  stage,
  id,
  amount,
});
const project = [
  report(1, 0, "A"),
  review(2, 0, "A", 400),
  report(3, 1, "B"),
  review(4, 1, "B", 350),
  report(5, 2, "C"),
  review(6, 2, "C", 250),
];

test("a late receipt unlocks only the confirmed prefix and a retry does not add a fee", async () => {
  const late = parcel
    .filter((x, i) => i !== 3)
    .concat({ ...parcel[3], logged: 24 }, { ...parcel[3], logged: 25 });
  for (const [at, spent, held] of [
    [0, "0.000", "0.450"],
    [7, "0.120", "0.330"],
    [23.9, "0.120", "0.330"],
    [24, "0.450", "0.000"],
    [25, "0.450", "0.000"],
  ]) {
    const { policy, log, snapshot } = await reconcileSteps(
      relaySteps(late, at),
    );
    assert.equal(snapshot.spent, spent);
    assert.equal(snapshot.held, held);
    assert.ok(verify(policy, log).ok);
    if (at >= 24)
      assert.deepEqual(
        JSON.parse(log)
          .events.filter((e) => e.result.code === "paid")
          .map((e) => e.command.at),
        [7, 24, 24],
      );
  }
});
test("a report total, unrelated receipt or changed endpoint cannot authorize a parcel", async () => {
  for (const patch of [
    { parcel: "other" },
    { to: "D4" },
    { from: "R3" },
    { observed: 12 },
    { observed: 15 },
  ]) {
    const sample = structuredClone(parcel);
    Object.assign(sample[3], patch);
    const result = await reconcileSteps(relaySteps(sample, 25));
    assert.equal(result.snapshot.spent, "0.120");
  }
  assert.throws(() => relaySteps(parcel.slice().reverse(), 25));
  assert.throws(() => relaySteps(parcel, 26));
});
test("grants distinguish missing evidence, reviewer identity, stage order, duplicate evidence and cost", async () => {
  const go = (x) =>
    reconcileSteps(grantSteps(x, 12)).then((r) => r.snapshot.spent);
  assert.equal(await go(project), "1000.000");
  for (const [index, patch] of [
    [2, { evidence: null }],
    [2, { evidence: "A" }],
    [3, { actor: "maker" }],
    [3, { actor: "guest" }],
    [3, { id: "A" }],
    [3, { amount: 351 }],
    [2, { stage: 2 }],
  ]) {
    const sample = structuredClone(project);
    Object.assign(sample[index], patch);
    assert.equal(await go(sample), "400.000");
  }
  const repaired = project
    .slice(0, 2)
    .concat(
      { ...project[2], evidence: null },
      project[3],
      report(5, 1, "B2"),
      review(6, 1, "B2", 350),
    );
  assert.equal(await go(repaired), "750.000");
});
test("the checkpoint adapter refuses mismatched sellers, services, fees and times", async () => {
  const chain = relaySteps(parcel, 25);
  for (const patch of [
    { seller: "R1" },
    { price: "0.001" },
    { service: "order-1" },
    { at: 2 },
    { at: 26 },
  ]) {
    const sample = structuredClone(chain);
    Object.assign(sample.completed[1], patch);
    await assert.rejects(reconcileSteps(sample));
  }
  const tamper = structuredClone(chain);
  tamper.completed.reverse();
  await assert.rejects(reconcileSteps(tamper));
});
