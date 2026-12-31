import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  advance,
  cityCodes,
  stations,
  shifts,
  orderings,
  capacities,
  dates,
  directions,
  trucks,
  parse,
  dayLabel,
  schedule,
  stationNames,
  replay,
  contrast,
  month,
  trained,
  weekend,
  csvRows,
} from "../bike-model.js";
import { bikeQuestions } from "../bike-questions.js";
import { bikeRecords } from "../bike-data.js";

assert.deepEqual([...cityCodes].sort(), Object.keys(bikeQuestions).sort());
assert.equal(cityCodes.length, 8);
assert.equal(new Set(dates).size, 21);
const initial = parse(new URLSearchParams());
assert.deepEqual(
  parse(
    new URLSearchParams(
      "city=constructor&at=-1&day=10&shift=11&order=swap&load=24&cap=%3C&direction=AA&focus=99",
    ),
  ),
  initial,
);
assert.throws(() => schedule("oslo", 0, 6));
assert.throws(() => schedule("oslo", 1, 11));
assert.throws(() => advance(-1, 20, 1, 1, "net"));
assert.throws(() => advance(11, 10, 0, 5, "rent"));
assert.throws(() => advance(2, 12, 1.5, 0, "net"));
assert.throws(() => replay({ ...initial, direction: "AA" }));
assert.throws(() => replay({ ...initial, cap: 50 }));
assert.throws(() => replay({ ...initial, order: "unknown" }));
assert.equal(contrast(initial).avoided, 12);
assert.deepEqual(contrast(initial).trail, [0, 0, 3, 12, 12, 12, 12]);
assert.deepEqual(contrast(initial).byStation, [6, 6, 0]);
assert.equal(contrast({ ...initial, shift: 16 }).avoided, -12);
assert.equal(contrast({ ...initial, shift: 16, direction: "AB" }).avoided, 6);
assert.equal(trained(initial).suggest, "BA");
assert.equal(trained({ ...initial, shift: 16 }).suggest, "AB");
assert.equal(month(initial).sum, 172);
assert.equal(month({ ...initial, shift: 16 }).sum, -125);
assert.equal(replay({ ...initial, cap: 12, load: 12 }).qty, 6);
assert.equal(advance(2, 4, 6, 6, "net").gap, 0);
assert.equal(advance(2, 4, 6, 6, "rent").gap, 6);
assert.equal(advance(2, 4, 6, 6, "return").gap, 6);
// Cross-check both endpoint orders against one-at-a-time service.
let trials = 0,
  cells = 0,
  events = 0;
for (let cap = 1; cap <= 12; cap++)
  for (let start = 0; start <= cap; start++)
    for (let rent = 0; rent < 17; rent++)
      for (let back = 0; back < 17; back++)
        for (const order of orderings) {
          const r = advance(start, cap, rent, back, order);
          let n = start,
            low = 0,
            high = 0;
          const a = () => {
            if (n > 0) n--;
            else low++;
          };
          const b = () => {
            if (n < cap) n++;
            else high++;
          };
          const line =
            order === "net"
              ? Array.from({ length: Math.abs(rent - back) }, () =>
                  rent > back ? a : b,
                )
              : [
                  ...Array.from({ length: rent }, () => a),
                  ...Array.from({ length: back }, () => b),
                ];
          if (order === "return") line.reverse();
          for (const fn of line) fn();
          assert.equal(r.stock, n);
          assert.equal(r.low, low);
          assert.equal(r.high, high);
          assert.equal(r.gap, low + high);
          trials++;
        }
for (const city of cityCodes) {
  const raw = bikeRecords[city];
  assert.match(raw.sha256, /^[a-f0-9]{64}$/);
  const names = stationNames(city);
  assert.equal(new Set(names).size, 3);
  if (city === "toronto")
    assert.deepEqual(
      names.map((n) => n.split(" ")[0]),
      ["7000", "7015", "7019"],
    );
  assert(bikeQuestions[city].every((x) => x.length > 9));
  assert(readFileSync("assets/bike-" + city + ".jpg").length > 10000);
  for (const r of raw.stations) {
    assert.deepEqual(Object.keys(r).sort(), ["blocks", "name"]);
    assert(!/^[=+\-@\s]|[\n\r\u0000]/.test(r.name));
    assert.equal(r.blocks.length, 28);
    for (const d of r.blocks) {
      assert.equal(d.length, 24);
      for (const value of d) {
        assert(Number.isSafeInteger(value) && value >= 0);
        events += value;
      }
    }
  }
  for (const shift of shifts)
    for (const cap of capacities)
      for (const load of trucks)
        for (const order of orderings) {
          const config = { ...initial, city, shift, cap, load, order };
          for (const day of [11, 16]) {
            const h = trained({ ...config, day });
            assert.equal(h.days.length, weekend(day) ? 2 : 5);
            assert(
              h.days.every(
                (n) => n >= 4 && n <= 10 && weekend(n) === weekend(day),
              ),
            );
            assert(h.ranking.every((r) => r.total >= h.best.total));
            assert(h.suggest ? h.best.avoided > 0 : h.best.avoided <= 0);
          }
          for (const direction of directions) {
            const profile = { ...config, direction };
            const period = month(profile);
            let sum = 0;
            assert.equal(period.n + period.same + period.loss, 21);
            for (const day of dates) {
              const input = { ...profile, day };
              assert.equal(parse(new URLSearchParams(input)).day, day);
              const s = contrast(input);
              for (const result of [s.base, s.plan]) {
                assert.equal(result.frames.length, 7);
                assert.equal(
                  result.frames[0].values.reduce((n, v) => n + v.stock, 0),
                  cap * 1.5,
                );
                const final = result.frames[6].values.reduce(
                  (n, v) => n + v.stock,
                  0,
                );
                assert.equal(
                  final,
                  cap * 1.5 +
                    result.back -
                    result.rent +
                    result.low -
                    result.high,
                );
                let lost = 0;
                for (const [i, row] of result.frames.entries()) {
                  assert.equal(row.hour, shift + i);
                  for (const v of row.values) {
                    assert(v.stock >= 0 && v.stock <= cap);
                    assert(v.low <= v.rent && v.high <= v.back);
                    assert.equal(
                      v.before + v.back - v.high - v.rent + v.low,
                      v.stock,
                    );
                    lost += v.gap;
                  }
                  assert.equal(row.gap, lost);
                }
              }
              assert.equal(
                s.avoided,
                s.byStation.reduce((a, b) => a + b, 0),
              );
              assert.equal(s.avoided, s.trail.at(-1));
              assert(Math.abs(s.avoided) <= 2 * s.plan.qty);
              assert.equal(s.base.back, s.plan.back);
              assert.equal(s.base.rent, s.plan.rent);
              assert.equal(period.rows[day - 11].avoided, s.avoided);
              sum += s.avoided;
              cells++;
            }
            assert.equal(sum, period.sum);
          }
        }
  const csv = csvRows({ ...initial, city })
    .trim()
    .split("\r\n");
  assert.equal(csv.length, 19);
  assert(csv.slice(1).every((row) => row.includes(dayLabel(11))));
}
// A future change cannot influence a rule fitted on the first week.
const sample = bikeRecords.oslo.stations[0].blocks.at(-1),
  prior = trained(initial),
  before = sample[0];
try {
  sample[0] += 1000;
  assert.deepEqual(trained(initial), prior);
} finally {
  sample[0] = before;
}
console.log("Shared bikes", {
  cities: cityCodes.length,
  stationHours: cityCodes.length * 3 * 28 * 12,
  events,
  trials,
  cells,
});
