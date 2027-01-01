import assert from "node:assert/strict";
import { readRecord, parseMoc, verify } from "../sdk/moc-spend/index.js";
import {
  scenario,
  meterState,
  matchMeter,
  makeMeter,
  getStudy,
  inspectReceipt,
  selectDay,
  featured,
  variants,
} from "../moc-model.js";
import {
  translator,
  locales,
  pickLanguage,
  scenarioLabels,
  narrate,
} from "../moc-story.js";

const last = {
  data: ["0.300", "0.000", "0.000", "0.300", "0.000", "0.000"],
  robot: ["1.200", "0.480", "0.000", "0.000", "1.200", "0.480"],
  pool: ["1.200", "0.300", "1.500", "0.300"],
};
const totals = { days: 0, configurations: 0, beats: 0 };
for (const yr of [2024, 2025]) {
  const sample = getStudy(yr);
  assert.equal(sample.days.length, 52);
  for (const day of sample.days) {
    totals.days++;
    for (const item of day.picks)
      assert.equal(
        item.cards,
        Math.min(250, Math.floor(day.counts[item.site] / 20)),
      );
    // The raw archive can contain rows revised later. Only eligible rows may reach the buyer.
    const included = day.listings.map((x) => x.some((r) => r < day.date));
    assert(day.training.every((x) => x.date < day.date));
    for (const ref of [day.free, day.paid])
      assert(ref.dates.every((d) => d < day.date));
    for (const s of Object.keys(variants)) {
      if (s === "robot" && day.date !== featured) continue;
      for (const [i, c] of variants[s].entries()) {
        totals.configurations++;
        const p = await scenario(s, c, day.date),
          record = readRecord(p.log);
        const delivered = JSON.parse(p.bytes);
        assert.deepEqual([delivered.baseball, delivered.arena], included);
        assert(verify(p.policy, p.log).ok);
        assert.equal(inspectReceipt(p, p.log), "match");
        assert.deepEqual(p.history.at(-1).balance, record.final);
        assert.equal(record.final.spent, last[s][i]);
        if (c === "corrected")
          assert.deepEqual(
            p.history.slice(2).map((x) => x.events[0].result.code),
            ["bill_mismatch", "verified", "paid"],
          );
        if (c === "partial" || c === "corrected")
          assert.equal(record.final.available, "1.020");
        if (c === "mismatch" || c === "offline")
          assert.equal(record.final.held, "1.200");
        if (c === "stale" || c === "tamper")
          assert.equal(record.final.held, "0.300");
        if (c === "cancel")
          assert.equal(
            record.final.jobs.find((x) => x.id === "delivery-01").status,
            "declined",
          );
        if (c === "retry")
          assert.equal(
            record.events.filter((x) => x.result.code === "paid").length,
            1,
          );
        for (const [n, { balance: b }] of p.history.entries()) {
          assert.equal(
            parseMoc(b.budget),
            parseMoc(b.held) + parseMoc(b.available) + parseMoc(b.spent),
          );
          assert(parseMoc(b.available) >= 0n);
          for (const lang of locales) {
            const t = translator(lang);
            const words = narrate(p, n, t);
            const l = scenarioLabels(t, s);
            assert(l.choices[c].every(Boolean));
            assert.equal(l.steps.length, 5);
            assert(Object.keys(words).length === 6);
            for (const key of ["title", "body", "rule", "flow", "status"])
              assert(words[key] && !/undefined|NaN|null/.test(words[key]));
            totals.beats++;
          }
        }
        record.final.spent = "32.000";
        assert.equal(inspectReceipt(p, JSON.stringify(record)), "unknown");
        if (s === "robot") {
          const end = meterState(p, 4),
            wh = end.wh;
          assert.equal(meterState(p, 0).percent, 18);
          assert.equal(end.stored, 180 + wh * 0.9);
          assert.equal(end.percent, wh === 300 ? 45 : 28.8);
          assert.equal(end.closed, c !== "offline");
          assert.equal(end.seconds, wh === 300 ? 1800 : 720);
          assert.equal(end.loss, 0.1 * wh);
          if (c === "corrected") {
            assert.equal(meterState(p, 2).reading, 300);
            assert.equal(end.reading, 120);
          }
          for (let k = 0; k <= 40; k++) {
            const m = meterState(p, k / 10);
            assert(Math.abs(m.seconds / 6 - m.wh) < 0.01);
            assert(Math.abs(m.stored + m.loss - 180 - m.wh) < 0.01);
          }
        }
      }
    }
  }
}
const manifest = await scenario("data", "complete");
assert.equal(
  inspectReceipt(manifest, (await scenario("data", "refund")).log),
  "different",
);
assert.equal(
  inspectReceipt(manifest, (await scenario("pool", "both")).log),
  "unknown",
);
assert.equal(selectDay("bogus").date, featured);
assert.equal(selectDay(featured).picks[1].change, 106);
assert.equal(selectDay("2025-04-12").picks[1].change, -169);
assert.equal(pickLanguage(null, ["es", "ko-KR"]), "ko");
assert.equal(pickLanguage("ja", ["ko-KR"]), "ja");
for (const c of ["complete", "partial", "offline", "mismatch"]) {
  const meter = makeMeter(c);
  assert.equal(matchMeter(JSON.stringify(meter)), c);
  assert.equal(
    matchMeter(JSON.stringify({ ...meter, station: "dock-08" })),
    null,
  );
  assert.equal(matchMeter(JSON.stringify({ ...meter, arbitrary: 1 })), null);
  assert.equal(matchMeter(JSON.stringify({ ...meter, samples: [] })), null);
  assert.equal(
    matchMeter(JSON.stringify(meter).replace("{", '{"job":"delivery-01",')),
    null,
  );
}
for (const raw of [
  "null",
  "[0,3]",
  "1e999",
  "{}",
  "[]",
  "{",
  "x".repeat(10000),
])
  assert.equal(matchMeter(raw), null);
await assert.rejects(scenario("bad", "complete"));
await assert.rejects(scenario("data", "incorrect"));
console.log("MOC scenarios", totals);
