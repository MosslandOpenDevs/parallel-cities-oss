import assert from "node:assert/strict";
import {
  scenario,
  purchase,
  preview,
  reportRows,
  strategies,
  incidents,
  csv,
  advise,
} from "../transfer-desk-model.js";
import { simulate, ids, periods } from "../transfer-model.js";
import { verify, parseMoc } from "../sdk/moc-spend/index.js";

let receipts = 0,
  comparisons = 0;
const detroit = await purchase();
assert.equal(detroit.config.city, "detroit");
assert.deepEqual(detroit.acquired, { late: 3 });
assert.equal(detroit.advice.hold, 2);
assert.equal(detroit.advice.score, 12);
assert.equal(detroit.actual.balance, -12);
assert.equal(detroit.regret, 12);
assert.deepEqual(
  detroit.snapshot.groups.map((g) => g.available),
  ["0.500", "0.000", "0.500"],
);
assert.deepEqual(detroit.orders[1].actions, [
  { type: "reserve", code: "group_limit" },
]);
assert.equal(detroit.snapshot.available, "0.800");
assert.equal(detroit.snapshot.held, "0.000");
assert.equal(detroit.snapshot.spent, "0.700");
assert.equal(
  verify(detroit.policy, detroit.journal.replace(/"group_limit"/, '"reserved"'))
    .ok,
  false,
);
assert.equal(
  verify((await purchase({ pool: "1.300" })).policy, detroit.journal).ok,
  false,
);
assert.equal(
  verify((await purchase({ riders: 43 })).policy, detroit.journal).ok,
  false,
);
const rows = reportRows({ pool: "1.300", first: "selective" });
assert.equal(
  rows.reduce((sum, row) => sum + parseMoc(row.spent), 0n),
  19600000n,
);
assert.equal(
  rows.reduce((sum, row) => sum + row.actual.balance, 0),
  154,
);
assert.equal(rows.filter((row) => row.status.load === "skip").length, 2);
assert.equal(
  reportRows({}).reduce((sum, row) => sum + row.actual.balance, 0),
  106,
);
assert.deepEqual(
  scenario({
    incident: "__proto__",
    first: "bad",
    city: "constructor",
    riders: "65.4",
    pool: "1.400",
    late: 90,
  }),
  scenario(),
);
for (const city of ids)
  for (const slot of periods)
    for (const first of strategies)
      for (const incident of incidents)
        for (const pool of ["1.200", "1.300"]) {
          const config = { city, slot, first, incident, pool };
          for (const settings of [
            config,
            { ...config, change: 16, late: 0, riders: 0, limit: 1 },
            { ...config, change: 1, late: 12, riders: 65, limit: 3 },
          ]) {
            const r = await purchase(settings),
              ref = preview(settings);
            assert.deepEqual(r.advice, ref.advice);
            for (const k of [
              "acquired",
              "status",
              "spent",
              "held",
              "expected",
              "regret",
            ])
              assert.deepEqual(r[k], ref[k]);
            assert.ok(r.regret >= 0);
            assert.equal(r.actual.balance, ref.actual.balance);
            assert.equal(r.actual.held, r.advice.hold);
            if (r.status.arrival !== "paid") assert.equal(r.advice.late, 0);
            if (r.status.load !== "paid") assert.equal(r.advice.riders, 30);
            for (const part of r.orders) {
              if (part.status !== "paid") assert.equal(part.value, null);
              const reserve = part.after;
              assert.equal(
                parseMoc(reserve.limit),
                parseMoc(reserve.spent) +
                  parseMoc(reserve.held) +
                  parseMoc(reserve.available),
              );
            }
            const amount =
              parseMoc(r.snapshot.spent) + parseMoc(r.snapshot.held);
            assert.ok(amount <= parseMoc(pool));
            assert.equal(verify(r.policy, r.journal).ok, true);
            receipts++;
          }
          const data = csv(config).trim().split("\r\n");
          assert.equal(data.length, 17);
          assert.ok(data.every((line) => line.split(",").length === 21));
        }
for (const city of ids)
  for (const slot of periods)
    for (const limit of [1, 2, 3])
      for (const change of [1, 4, 16])
        for (let late = 0; late <= 12; late++) {
          const c = { city, slot, limit, late, change, pool: "1.300" };
          const choices = new Set();
          for (let riders = 0; riders <= 65; riders++) {
            const a = preview({ ...c, riders }),
              b = preview({ ...c, riders, first: "selective" });
            assert.equal(a.advice.hold, b.advice.hold);
            assert.equal(a.regret, 0);
            assert.equal(b.regret, 0);
            assert.ok(parseMoc(b.spent) <= parseMoc(a.spent));
            const data = simulate({ ...c, riders });
            const value = data.held
              ? change * ((data.alternative - data.plan) / 60 - data.held) -
                riders * data.held
              : 0;
            assert.equal(a.actual.balance, Math.max(0, value));
            choices.add(a.advice.hold);
            comparisons++;
          }
          const x = preview({ ...c, first: "selective" });
          assert.equal(x.status.load === "skip", choices.size === 1);
          // Hidden host data cannot change the result if no corresponding report is purchased.
          assert.deepEqual(
            advise({ ...c, late: 12, riders: 65 }),
            advise({ ...c, late: 0, riders: 0 }),
          );
        }
console.log(
  receipts,
  "grouped receipts,",
  comparisons,
  "independent bus decisions verified",
);
