import assert from "node:assert/strict";
import {
  cities,
  dates,
  series,
  parseSelection,
  focusHour,
  frame,
  topics,
  types,
  timeLabel,
  weather,
} from "../world-model.js";
import { globe, maps } from "../world-areas.js";
import { describe } from "../world-text.js";
import {
  ids,
  initial,
  run,
  summary,
  sampleDays,
  source,
  tableRows,
} from "../counters-model.js";

assert.equal(cities.length, 36);
assert.equal(new Set(cities.map((c) => c.id)).size, 36);
assert.equal(dates.length, 56);
assert.equal(globe.includes("NaN"), false);
assert.deepEqual(
  Object.keys(maps),
  cities.map((c) => c.id),
);
for (let locale = 0; locale < 3; locale++) {
  const set = describe((...choices) => choices[locale]);
  for (const type of types) {
    assert.equal(set[type].options.length, 3);
    assert.ok(set[type].question.length > 8);
    assert.ok(set[type].details.length > 40);
  }
}
let total = 0,
  weatherHours = 0,
  film = [0, 0, 0];
const sum = (v, k) => v.reduce((s, row) => s + row[k], 0);
function dateAt(city, d, h) {
  const utc =
    Date.parse(dates[d]) +
    h * 3600000 -
    Math.floor(city.offsets[Math.floor(d / 14)] / 60) * 3600000;
  const local = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: city.tz,
  }).format(utc);
  const [year, month, day] = dates[d].split("-");
  assert.equal(local.split(", ")[0], [day, month, year].join("/"));
  assert.equal(local.slice(-5), timeLabel(city, d, h));
}
for (const city of cities) {
  const { id } = city;
  assert.ok(maps[id].land.startsWith("M"));
  for (const path of Object.values(maps[id]))
    assert.ok(!/NaN|undefined|Infinity/.test(path));
  assert.equal(city.samples.length, 56);
  for (let d = 0; d < 56; d++) {
    const raw = city.samples[d];
    assert.equal(raw.length, 96);
    assert.ok(raw.every(Number.isSafeInteger));
    if ([0, 13].includes(d % 14)) for (const h of [0, 23]) dateAt(city, d, h);
    for (let h = 0; h < 24; h++) {
      const { rain, sun, wind, temp } = weather(city, d, h);
      assert.ok(
        rain >= 0 &&
          rain < 300 &&
          sun >= 0 &&
          sun <= 1500 &&
          wind >= 0 &&
          temp >= -65 &&
          temp < 70,
      );
      weatherHours++;
    }
  }
  for (const type of types) {
    let prior;
    for (let choice = 0; choice < 3; choice++) {
      const data = series(id, type, choice);
      assert.equal(data.up + data.down + data.tie, 56);
      assert.equal(data.low.delta, Math.min(...data.rows.map((r) => r.delta)));
      assert.equal(data.high.delta, Math.max(...data.rows.map((r) => r.delta)));
      assert.equal(
        data.middle.delta,
        data.rows.map((r) => r.delta).sort((a, b) => a - b)[27],
      );
      for (const r of data.rows) {
        assert.equal(r.frames.length, 24);
        assert.ok(r.frames[focusHour(r)]);
        assert.equal(r.value, topics[type][choice]);
        assert.equal(r.delta, type === "cinema" ? r.b - r.a : r.a - r.b);
        if (type !== "cinema") {
          assert.ok(r.delta >= 0);
          if (prior) assert.ok(r.delta >= prior.rows[r.d].delta);
        } else if (choice === 1) film[Math.sign(r.delta) + 1]++;
        let first = 0,
          second = 0;
        for (const f of r.frames) {
          total++;
          assert.ok(
            Number.isSafeInteger(f.a) &&
              Number.isSafeInteger(f.b) &&
              f.a >= 0 &&
              f.b >= 0,
          );
          if (type === "solar") {
            assert.equal(f.generated, f.used + f.unused);
            assert.equal(f.b + f.used, f.need);
            assert.equal(f.a, f.need);
            assert.equal(r.a, 6600);
          } else if (type === "water") {
            assert.equal(f.opening + f.inflow, f.overflow + f.tank + f.draw);
            assert.equal(f.draw + f.b, f.need);
            assert.equal(
              f.opening,
              f.h
                ? r.frames[f.h - 1].tank
                : r.d % 14
                  ? data.rows[r.d - 1].frames[23].tank
                  : 0,
            );
            assert.ok(f.tank >= 0 && f.tank <= f.capacity);
            assert.equal(r.a, 2400);
          } else if (type === "courier") {
            first += f.arrivals - f.dispatchedA;
            second += f.arrivals - f.dispatchedB;
            assert.equal(f.a, first);
            assert.equal(f.b, second);
            assert.ok(f.b <= f.a);
            assert.equal(f.wet, f.rain >= 0.5);
          } else {
            assert.equal(f.a, Number(f.slotA && f.rain < 0.2 && f.sun <= 150));
            assert.equal(f.b, Number(f.slotB && f.rain < 0.2 && f.sun <= 150));
          }
        }
        for (const k of ["a", "b"])
          assert.equal(
            r[k],
            type === "courier"
              ? Math.max(...r.frames.map((f) => f[k]))
              : sum(r.frames, k),
          );
      }
      prior = data;
    }
  }
}
assert.equal(total, 580608);
assert.equal(weatherHours, 48384);
assert.deepEqual(film, [31, 834, 1151]);
assert.equal(frame("cinema", 17, { rain: 0.2, sun: 150 }, 17).a, 0);
assert.equal(frame("cinema", 17, { rain: 0.19, sun: 150 }, 17).a, 1);
assert.equal(frame("courier", 2, { rain: 0.5 }, 8).b, 1);
assert.equal(frame("water", 120, { rain: 2 }, 8).overflow, 400);
const base = parseSelection(
  "?city=__proto__&topic=toString&hour=&date=no&plan=9",
);
assert.deepEqual(base, parseSelection(""));
assert.equal(base.h, 17);
assert.equal(dates[base.d], "2025-05-05");
const queues = series(base.id, base.topic).rows[base.d];
assert.deepEqual([queues.a, queues.b], [30, 10]);
assert.equal(
  series("newyork", "cinema").rows.find((r) => r.date === "2025-02-08").delta,
  -1,
);
assert.equal(series("cairo", "courier").tie, 56);
assert.equal(series("dubai", "courier").tie, 56);
assert.throws(() => series("bad", "courier"), RangeError);
assert.throws(() => series("tokyo", "cinema", 3), RangeError);
assert.throws(() => weather(cities[0], 53, 24), RangeError);
console.log({
  weatherHours,
  simulatedHours: total,
  cities: cities.length,
  film,
});

const expected = {
  seattle: [29908, 80684],
  paris: [203694, 141467, 143037, 127035],
  newyork: [2817676, 3996847],
  dublin: [447610, 628580],
  zurich: [91123, 40045],
  mexico: [9329, 9898],
  singapore: [63894],
  buenosaires: [21731, 19282],
  taipei: [247916, 266218],
};
assert.equal(ids.length, 9);
let count = 0,
  days = 0,
  replay = 0;
for (const id of ids) {
  const src = source(id);
  const raw = Object.values(src).flat();
  const totals = expected[id].map(() => 0);
  for (const x of raw)
    x.slice(-totals.length).forEach((v, i) => {
      assert.ok(Number.isSafeInteger(v) && v >= 0);
      totals[i] += v;
    });
  assert.deepEqual(totals, expected[id]);
  count += raw.length;
  days += sampleDays(id).length;
  for (let idx = 0; idx < 3; idx++) {
    const data = summary(id, idx);
    assert.equal(data.up + data.down + data.tie, data.rows.length);
    assert.equal(data.high.delta, Math.max(...data.rows.map((v) => v.delta)));
    assert.equal(data.low.delta, Math.min(...data.rows.map((v) => v.delta)));
    for (const row of data.rows) {
      const { a, b, delta, frames, value } = row;
      assert.equal(
        frames.length,
        { buenosaires: 18, taipei: 21, zurich: 96, singapore: 17 }[id] ?? 24,
      );
      const table = tableRows(row);
      assert.equal(table.length, frames.length + 1);
      assert.ok(
        table.every(
          (r) => r.length === table[0].length && !r.includes(undefined),
        ),
      );
      const peak = id === "paris" || id === "buenosaires";
      const metric = (k) =>
        peak
          ? Math.max(...frames.map((f) => f[k]))
          : sum(frames, k) / (id === "singapore" ? 17 : 1);
      assert.equal(a, metric("a"));
      assert.equal(b, metric("b"));
      assert.equal(delta, id === "zurich" ? b - a : a - b);
      assert.ok(frames[row.point]);
      for (const [i, f] of frames.entries()) {
        replay++;
        assert.ok(f.a >= 0 && f.b >= 0);
        const prev = frames[i - 1];
        if (id === "seattle") {
          const ratio =
            prev && prev.x + prev.y ? prev.x / (prev.x + prev.y) : 0.5;
          assert.equal(f.capB[0], Math.round(value * ratio));
          assert.equal(f.capB[0] + f.capB[1], value);
        }
        if (id === "mexico")
          for (const k of ["stockA", "stockB"]) {
            const x = f[k];
            assert.ok(x.after >= 0 && x.after <= 60);
            assert.equal(
              (prev ? prev[k].after : 30) +
                x.moved +
                f.y -
                f.x +
                x.lost -
                x.full,
              x.after,
            );
            assert.equal(
              k === "stockB" && i === value ? x.start : x.moved,
              k === "stockB" && i === value ? 30 : 0,
            );
          }
        if (id === "newyork")
          assert.equal(frames.filter((f) => f.capB[0] === 8000).length, 4);
        if (id === "paris")
          assert.equal(f.a, i === 8 || i === 9 ? f.x + f.y : 0);
        if (id === "zurich") {
          assert.ok(delta >= 0);
          const q = frames.slice(i - (i % 4), i - (i % 4) + 4);
          assert.equal(f.smoothed * 4, sum(q, "actual"));
        }
        if (id === "dublin")
          for (const p of ["A", "B"]) {
            const used = frames
              .slice(0, i + 1)
              .reduce(
                (s, g) => s + g.wanted[0] + g.wanted[1] - g[p.toLowerCase()],
                0,
              );
            assert.equal(used + f["left" + p][0] + f["left" + p][1], 700);
          }
        if (id === "taipei") {
          assert.equal(f.hour, i < 2 ? i : i + 3);
          assert.equal(f.b, f.hour >= value ? f.x : f.y);
          assert.equal(f.a, f.y);
        }
        if (id === "buenosaires")
          for (const p of ["A", "B"]) {
            assert.match(f.label, /^(?:1[5-9]):(00|15|30|45)$/);
            for (let j = 0; j < 2; j++) {
              assert.ok(f["used" + p][j] <= 4);
              const prior = prev ? prev["queue" + p][j] : 0;
              if (p === "B" && f.capB[j] > 45) assert.ok(prior >= value);
              assert.equal(
                f["queue" + p][j],
                Math.max(0, prior + (j ? f.y : f.x) - f["cap" + p][j]),
              );
            }
          }
        if (id === "singapore") {
          assert.equal(f.showB, frames[Math.floor(i / value) * value].x);
          assert.ok(f.stamp.endsWith("+08:00") && f.lastB <= i);
          if (idx === 0) assert.equal(f.b, 0);
        }
      }
    }
  }
}
assert.deepEqual([count, days, replay], [7939, 250, 23817]);
const p = run("paris", "2025-08-27");
assert.deepEqual([p.a, p.b, p.totalA, p.totalB], [2378, 1243, 4366, 3574]);
assert.equal(summary("paris").down, 9);
assert.deepEqual(initial("?city=bad&date=no&plan=3&step=x"), initial(""));
assert.throws(() => run("seattle", "__proto__", 1));
assert.throws(() => run("bad", "2025-08-04", 0));
console.log({ citySamples: count, days, replay });
