import assert from "node:assert/strict";
import {
  audit,
  amount,
  days,
  exportMonth,
  fees,
  gate,
  initial,
  modes,
  order,
  packet,
  policy,
  priorChoice,
  replay,
  selection,
} from "../moc-cart-model.js";
import { records } from "../melbourne-data.js";
import { hashData, verify } from "../sdk/moc-spend/index.js";
assert.equal(days.length, 28);
assert.deepEqual(
  selection("?date=2025-02-30&slot=13&mode=other&lag=1&fee=0.3"),
  initial,
);
assert.equal(selection("?slot=11&lag=3").slot, 5);
assert.equal(selection("?slot=10&lag=3").slot, 10);
for (const v of [
  { slot: 13 },
  { lag: 0 },
  { mode: "wrong" },
  { date: "2027-01-01" },
  { rate: 100 },
  { fee: "2.0" },
  { base: -1 },
])
  await assert.rejects(replay({ ...initial, ...v }));
assert.throws(() => gate([1, 2, 3]));
assert(!gate([-3, 1, 1, 1, 0, 0, 0]));
assert.throws(() => priorChoice([], 2, 1));
assert.throws(() => packet(days[0], 13, [1]));
const data = await replay(initial),
  next = await replay({ ...initial, date: days[8] });
assert.deepEqual(data.score.units, [56, 52]);
assert.equal(amount(data.score.net), "−0.700");
assert.deepEqual(next.score.units, [52, 60]);
assert.equal(amount(next.score.net), "+0.500");
assert.equal(
  data.decision.received,
  JSON.stringify({
    dataset: "melbourne-pedestrians-2025-02",
    schema: "cart-summary@1",
    date: "2025-02-01",
    hourBeginning: "13:00",
    sites: ["bourke-street-mall", "princes-bridge"],
    passes: [2538, 2832],
  }),
);
assert.equal(
  data.decision.envelope.jobs[0].evidence.digest,
  await hashData(data.decision.received),
);
assert(!verify(next.decision.envelope, data.decision.journal).ok);
assert(
  !verify(
    data.decision.envelope,
    data.decision.journal.replace('"spent":"0.300"', '"spent":"1.000"'),
  ).ok,
);
for (const mode of modes) {
  const r = await order({ ...initial, mode });
  assert.equal(
    r.reason,
    {
      skip: "skip",
      buy: "paid",
      late: "stale",
      altered: "content",
      repeat: "duplicate",
    }[mode],
  );
  assert.equal(
    r.steps.filter((x) => x.paid).length,
    Number(["buy", "repeat"].includes(mode)),
  );
  if (r.reason === "skip") {
    assert.equal(r.steps.length, 0);
    assert.equal(r.received, null);
  } else {
    assert.equal(r.steps[0].held, "0.300");
    assert.equal(r.steps.at(-1).held, "0.000");
  }
  assert(verify(r.envelope, r.journal).ok);
}
const costly = await order({ ...initial, fee: "0.600" });
assert.equal(costly.reason, "price");
assert.equal(costly.received, null);
const month = audit(initial);
assert.equal(month.cases.length, 364);
assert.equal(month.wins, 146);
assert.equal(month.losses, 212);
assert.equal(month.ties, 6);
assert.equal(month.amountPaid, "109.200");
assert.equal(month.net, "55200000");
assert.deepEqual(month.check, {
  total: 182,
  bought: 42,
  free: "80300000",
  always: "33500000",
  adaptive: "80900000",
  saved: "42.000",
});
assert.equal(audit({ ...initial, lag: 3 }).check.adaptive, "62100000");
const copy = structuredClone(records);
copy[days[19]][1] = [9000, 0];
const changed = audit(initial, copy);
assert.deepEqual(changed.dates.slice(0, 19), month.dates.slice(0, 19));
assert.equal(changed.dates[19].cells[0].site, month.dates[19].cells[0].site);
assert.equal(
  changed.dates[19].cells[0].freeSite,
  month.dates[19].cells[0].freeSite,
);
assert.equal(changed.dates[19].cells[0].ask, month.dates[19].cells[0].ask);
assert.equal(
  changed.dates[19].cells[0].priorNetAdvantage,
  month.dates[19].cells[0].priorNetAdvantage,
);
assert(
  month.dates
    .slice(0, 14)
    .every((d) => d.cells.every((x) => x.priorNetAdvantage === null)),
);
assert.notEqual(
  changed.dates[19].cells[0].gross,
  month.dates[19].cells[0].gross,
);
const pair = records[days[0]][6];
try {
  records[days[0]][6] = [1, 9999];
  const later = await replay(initial);
  assert.deepEqual(later.decision, data.decision);
  assert.notDeepEqual(later.score, data.score);
} finally {
  records[days[0]][6] = pair;
}
let probes = 0,
  checks = 0,
  exposures = 0,
  replayed = 0;
for (const lag of [1, 2, 3])
  for (const rate of [1, 2, 3])
    for (const base of [0, 1])
      for (const fee of fees) {
        const params = { ...initial, base, rate, lag, fee };
        const table = audit(params);
        const full = exportMonth(params).trim().split("\n");
        assert.equal(full.length, 1 + 28 * (14 - lag));
        const ticks = Math.round(Number(fee) * 10);
        let total = 0,
          free = 0,
          adaptive = 0,
          buys = 0;
        for (let s = 0; s < 14 - lag; s++) {
          const past = [];
          for (let i = 0; i < days.length; i++) {
            const date = days[i],
              raw = records[date],
              one = table.dates[i].cells[s],
              later = raw[s + lag].map((n) => Math.floor((n * rate) / 100));
            const choice = ticks > 3 ? base : Number(raw[s][1] > raw[s][0]),
              earned = later[choice] - later[base] - (ticks > 3 ? 0 : ticks);
            assert.equal(Number(one.net) / 1e5, earned);
            assert.equal(one.site, choice);
            assert.equal(one.ask === null, i < 14);
            probes++;
            if (base === 0 && rate === 2) {
              const individual = await replay({ ...params, date, slot: s });
              assert.equal(individual.decision.site, one.site);
              assert.equal(individual.score.net, one.net);
              assert(
                verify(
                  await policy({ ...params, date, slot: s }),
                  individual.decision.journal,
                ).ok,
              );
              replayed++;
            }
            if (i >= 7) {
              let diff = 0;
              for (let j = i - 7; j < i; j++) {
                const z = records[days[j]][s + lag];
                diff += z[1] - z[0];
              }
              const alt = later[Number(diff > 0)] - later[base];
              assert.equal(Number(one.free) / 1e5, alt);
              if (i >= 14) {
                let signal = 0;
                for (let j = 0; j < 7; j++) signal += past[past.length - 1 - j];
                const ask = signal > 0 && ticks <= 3;
                assert.equal(one.ask, ask);
                assert.equal(
                  one.priorNetAdvantage,
                  ticks > 3 ? null : String(signal * 100000),
                );
                const exported = full[i * (14 - lag) + s + 1].split(",");
                assert.equal(
                  exported[15],
                  ticks > 3 ? "" : (signal / 10).toFixed(3),
                );
                assert.equal(
                  exported[16],
                  "AB"[ask ? choice : Number(diff > 0)],
                );
                total += earned;
                free += alt;
                adaptive += ask ? earned : alt;
                buys += Number(ask);
                exposures++;
              }
              past.push(earned - alt);
            }
          }
        }
        assert.equal(Number(table.check.always) / 1e5, total);
        assert.equal(Number(table.check.free) / 1e5, free);
        assert.equal(Number(table.check.adaptive) / 1e5, adaptive);
        assert.equal(table.check.bought, buys);
        checks++;
      }
console.log({ probes, checks, exposures, replayed });
