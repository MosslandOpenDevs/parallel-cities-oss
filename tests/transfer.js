import assert from "node:assert/strict";
import {
  ids,
  settings,
  simulate,
  response,
  spreadsheet,
  clock,
  chapters,
  interpolate,
  rider,
  periods,
  phase,
} from "../transfer-model.js";
import { timetables } from "../transfer-times.js";
import { stations, morning } from "../transfer-cities.js";
assert.equal(ids.length, 16);
assert.deepEqual(Object.keys(stations).sort(), Object.keys(timetables).sort());
assert.deepEqual(Object.keys(morning).sort(), Object.keys(timetables).sort());
let scenarios = 0,
  comparisons = 0,
  pointCount = 0;
for (const city of ids) {
  const base = simulate({ city });
  assert.deepEqual(morning[city], [base.config.late, base.penalty]);
  assert.equal(timetables[city].samples.length, 3);
  for (const slot of periods) {
    const audit = simulate({ city, slot });
    scenarios++;
    assert.equal(audit.one.events.at(-1)[0], audit.two.events[0][0]);
    assert.deepEqual(
      audit.two.events.map((e) => e[0]),
      audit.next.events.map((e) => e[0]),
    );
    for (const trip of [audit.one, audit.two, audit.next]) {
      assert(trip.name && trip.events.length >= 3);
      let tail = 0;
      for (const [id, a, d] of trip.events) {
        assert(
          a >= tail && d >= a && Number.isInteger(d) && Number.isInteger(a),
        );
        tail = d;
        const [name, lat, lon] = audit.stops[id];
        assert(name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180);
      }
    }
    for (const limit of [0, 1, 2, 3]) {
      const rows = response({ city, slot, limit });
      const csv = spreadsheet({ city, slot, limit }).trim().split("\r\n");
      assert.equal(csv.length, 14);
      for (const [late, x] of rows.entries()) {
        const ready = audit.one.events.at(-1)[1] + late * 60 + 60;
        const schedule = [audit.two, audit.next].map((v) => [
          v.events[0][2],
          v.events.at(-1)[1],
        ]);
        // Independent minute enumeration. Take the first qualifying departure.
        let target;
        for (const [i, [dep, end]] of schedule.entries()) {
          for (let hold = 0; hold <= (i === 0 ? limit : 0); hold++) {
            if (dep + hold * 60 >= ready) {
              target = {
                missed: i === 1,
                end: end + hold * 60,
                board: dep + hold * 60,
                held: hold,
              };
              break;
            }
          }
          if (target) break;
        }
        assert(target);
        assert.equal(x.ready, ready);
        for (const k of Object.keys(target)) assert.equal(x[k], target[k]);
        assert.equal(x.held > 0 && x.missed, false);
        assert(
          x.board >= ready &&
            x.end > x.board &&
            x.end <= x.sameDelay &&
            x.wait >= 0,
        );
        assert.equal(x.penalty, (x.end - audit.plan) / 60);
        assert.equal(x.config.late, late);
        assert.equal(csv[late + 1].split(",")[15], clock(x.end));
        assert.equal(+csv[late + 1].split(",")[18], x.balance);
        const without = simulate({ ...x.config, limit: 0 });
        assert.equal(x.sameDelay, without.end);
        assert.equal(x.recovered, (without.end - x.end) / 60);
        const intervals = chapters(x);
        assert.equal(intervals[0].t, x.start);
        assert.equal(intervals.at(-1).t, x.end);
        assert(
          intervals.every(
            (u, i, a) => i === 0 || (u.ms > a[i - 1].ms && u.t > a[i - 1].t),
          ),
        );
        assert.equal(phase(x, x.arrival), "crossing");
        assert.equal(phase(x, x.board), "outbound");
        assert.equal(phase(x, x.end), "arrived");
        for (const t of [
          x.start,
          x.focus,
          x.scheduled,
          x.arrival,
          x.ready,
          x.board - 1,
          x.board,
          x.end,
          ...intervals.map((i) => i.t),
        ]) {
          const ms = interpolate(intervals, "t", t);
          assert(Math.abs(interpolate(intervals, "ms", ms) - t) < 1e-5);
          for (const baseline of [false, true]) {
            const [a, b, p] = rider(x, t, baseline);
            assert(x.stops[a] && x.stops[b] && p >= 0 && p <= 1, city);
            pointCount++;
          }
        }
        for (const n of [1, 2, 4, 7, 16])
          for (const already of [0, 1, 17, 42, 65]) {
            const result = simulate({
              ...x.config,
              change: n,
              riders: already,
            });
            assert.equal(result.end, x.end);
            assert.equal(
              result.balance,
              ((without.end - target.end) * n - target.held * 60 * already) /
                60,
            );
            if (x.held) assert.equal(result.balance > 0, n >= result.threshold);
            comparisons++;
          }
      }
    }
  }
}
const bel = simulate({ city: "belfast", limit: 2 });
assert.deepEqual(
  [bel.start, bel.arrival, bel.ready, bel.plan, bel.end, bel.sameDelay].map(
    (v) => clock(v),
  ),
  ["08:33", "08:45", "08:46", "08:53", "08:55", "09:21"],
);
assert.deepEqual(
  [bel.held, bel.saved, bel.onboard, bel.balance, bel.threshold],
  [2, 104, 84, 20, 4],
);
const same = ids.map((city) => simulate({ ...bel.config, city }));
assert.deepEqual(
  [
    same.filter((x) => x.balance > 0).length,
    same.filter((x) => x.balance < 0).length,
    same.filter((x) => x.held && !x.balance).length,
    same.filter((x) => !x.held).length,
  ],
  [6, 8, 1, 1],
);
assert.equal(simulate({ ...bel.config, city: "detroit" }).balance, -12);
assert.equal(simulate({ ...bel.config, city: "rennes" }).balance, 0);
for (const v of [
  -1,
  "",
  "3.7",
  "12e0",
  " 1",
  "constructor",
  "__proto__",
  [],
  null,
  Infinity,
  NaN,
  {},
  true,
]) {
  assert.deepEqual(
    settings({ city: v, slot: v, limit: v, change: v, riders: v, late: v }),
    settings(),
  );
}
console.log(
  ids.length,
  "cities",
  scenarios,
  "transfers",
  comparisons,
  "policy and load cases",
  pointCount,
  "map positions",
);
