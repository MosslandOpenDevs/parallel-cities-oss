import assert from "node:assert/strict";
import {
  comparison,
  fork,
  plazaQuestion,
  marketPlaces,
  questionFor,
} from "../plaza-study.js";
import {
  examples,
  dates,
  cities,
  thresholds,
  conditions,
  compare,
  policies,
  timelineCsv,
} from "../plaza-model.js";
let rivals = 0;
for (const { id: city } of cities) {
  assert(marketPlaces.has(city));
  const featured = examples(city).rain.date;
  const sample = plazaQuestion(city);
  assert.deepEqual(sample, questionFor(compare({ city, date: featured })));
  assert(
    sample.length === 3 &&
      sample.every((s) => s.length > 5 && !/undefined|NaN|Infinity/.test(s)),
  );
  for (const date of dates)
    for (const weather of thresholds)
      for (const rule of conditions) {
        const rows = compare({ city, date, weather, rule });
        for (const [i, a] of rows.entries()) {
          const b = rows[(i + 1) % 3],
            data = fork(a, b);
          const requested = comparison(rows, policies[i], b.config.policy);
          assert.equal(requested.b, b);
          const crossing = a.frames.findIndex(
            (x, n) => x.open !== b.frames[n].open,
          );
          assert.equal(data.crossing, crossing);
          const assigned = (frame) =>
            frame.actions.map((r) => r.task + "." + r.slot).join();
          const work = a.frames.findIndex(
            (x, n) => assigned(x) !== assigned(b.frames[n]),
          );
          const payment = a.frames.findIndex(
            (x, n) => x.awards.join() !== b.frames[n].awards.join(),
          );
          assert.equal(data.work, work);
          assert.equal(data.payment, payment);
          assert.equal(
            data.gap,
            a.frames.reduce((d, x, n) => d + x.open - b.frames[n].open, 0),
          );
          if (work >= 0) {
            assert(work > payment && payment >= 0);
            const af = a.frames[work],
              bf = b.frames[work];
            const absent = af.ready.findIndex((z, n) => z !== bf.ready[n]);
            assert(absent >= 0);
            const rest = af.ready[absent] ? b : a;
            assert(rest.frames[work - 1].next[absent]);
          }
          if (crossing >= 0) assert(work >= 0 && work <= crossing);
          if (rule === "always") {
            assert.equal(work, -1);
            assert.equal(crossing, -1);
          }
          assert.equal(
            data.at,
            crossing >= 0
              ? crossing
              : work >= 0
                ? work
                : payment >= 0
                  ? payment
                  : 11,
          );
          rivals++;
        }
      }
  const csv = timelineCsv({ city, date: featured }).trim().split("\r\n");
  assert.equal(csv.length, 37);
  assert(csv.every((r) => r.split(",").length === 33));
}
const basic = { city: "saopaulo", date: "2025-05-10" };
for (const [rule, points] of [
  ["flat", [31, 45, 30]],
  ["trade", [31, 32, 45]],
  ["always", [45, 45, 45]],
  ["field", [31, 22, 25]],
])
  assert.deepEqual(
    compare({ ...basic, rule }).map((x) => x.final.provided),
    points,
  );
const s = compare({ city: "singapore", date: "2025-05-18" });
assert.deepEqual(
  s.map((x) => x.final.open),
  [5, 5, 5],
);
assert.deepEqual(
  s.map((x) => x.final.provided),
  [30, 30, 25],
);
assert.equal(comparison(s, "equal").b, s[2]);
console.log(
  rivals,
  "rule pairs checked for payout timing, skipped work, available stalls and cumulative service.",
);
