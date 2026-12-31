import assert from "node:assert/strict";
import {
  cities,
  dates,
  options,
  split,
  compare,
  table,
  conditions,
  thresholds,
  policies,
  targets,
  examples,
  cap,
  outcomeAt,
  timelineCsv,
} from "../plaza-model.js";

for (const [tasks, expected] of [
  [
    ["supply", "build", "inspect"],
    [15, 30, 15],
  ],
  [
    ["supply", "build", "cover"],
    [10, 20, 30],
  ],
  [
    ["build", "cover"],
    [0, 24, 36],
  ],
  [
    ["supply", "inspect"],
    [30, 0, 30],
  ],
  [["build"], [0, 60, 0]],
]) {
  const work = tasks.map((task) => ({ task }));
  assert.deepEqual(split(work, "effort"), expected);
  assert.equal(split(work, "last").filter((x) => x === 60).length, 1);
  assert.equal(
    split(work, "equal").filter((x) => x === 60 / work.length).length,
    tasks.length,
  );
}
for (const names of [
  ["build", "supply"],
  ["cover", "inspect"],
  ["build", "build"],
  ["constructor"],
  ["x"],
])
  assert.throws(() =>
    split(
      names.map((task) => ({ task })),
      "equal",
    ),
  );
assert.throws(() => split([], "not_a_rule"));
assert.deepEqual(
  options({
    date: "2029-02-30",
    city: "__proto__",
    weather: "invalid",
    policy: "constructor",
  }),
  options(),
);
const dry = compare({ city: "dubai", date: "2025-05-18" });
assert.deepEqual(
  dry.map((x) => x.final.provided),
  [35, 55, 37],
);
assert.deepEqual(
  dry.map((x) => x.final.open),
  [6, 10, 7],
);
const wet = compare({ city: "singapore", date: "2025-05-18" });
assert.deepEqual(
  wet.map((x) => x.final.provided),
  [30, 30, 25],
);
assert.deepEqual(
  wet.map((x) => x.final.open),
  [5, 5, 5],
);
assert.deepEqual(
  wet[1].frames.map((f) => f.open),
  [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
);
const sao = { city: "saopaulo", date: "2025-05-10" };
assert.deepEqual(
  compare(sao).map((x) => x.final.provided),
  [31, 45, 30],
);
assert.deepEqual(
  compare({ ...sao, rule: "trade" }).map((x) => x.final.provided),
  [31, 32, 45],
);
assert.deepEqual(
  compare({ ...sao, rule: "field" }).map((x) => x.final.provided),
  [31, 22, 25],
);
assert.deepEqual(
  compare({ ...sao, rule: "always" }).map((x) => x.final.provided),
  [45, 45, 45],
);

// Independently count crates, frames, uncovered stalls, stalled repairs,
// protected stalls and awards without reference to the 3D geometry.
let runs = 0,
  rounds = 0;
for (const city of cities) {
  const pair = examples(city.id);
  assert.notEqual(pair.rain.date, pair.dry.date);
  const text = timelineCsv({ city: city.id, date: pair.rain.date })
    .trim()
    .split("\r\n");
  assert.equal(text.length, 37);
  assert.ok(text.every((row) => row.split(",").length === 33));
  for (const [i, date] of dates.entries()) {
    for (const rule of conditions)
      for (const weather of thresholds) {
        const group = compare({ city: city.id, date, rule, weather });
        for (const run of group) {
          const cost = { normal: 50, heavy: 100, sensitive: 20, dry: Infinity }[
            weather
          ];
          let inventory = 0,
            built = 0,
            waiting = 0,
            open = 0,
            protectedCount = 0,
            service = 0,
            closed = 0,
            rests = 0,
            paid = 0;
          let eligible = [true, true, true];
          for (const f of run.frames) {
            const rain = city.samples[i][f.hour * 4 + 1];
            assert.equal(f.rain, rain / 100);
            if (rain >= cost && open > 0) {
              open--;
              waiting++;
              closed++;
            }
            const supply = eligible[0] && inventory < 10;
            const build = eligible[1] && inventory > built;
            const cover = eligible[2] && waiting > 0;
            const inspect =
              eligible[2] && !cover && built > open + protectedCount + waiting;
            const load = [
              Number(supply),
              Number(build) * 2,
              cover ? 3 : Number(inspect),
            ];
            if (supply) inventory++;
            if (build) built++;
            if (cover) {
              waiting--;
              protectedCount++;
            }
            if (inspect) open++;
            rests += eligible.filter((a) => !a).length;
            const active = load.reduce((n, x) => n + Number(x !== 0), 0);
            const total = load.reduce((n, x) => n + x, 0);
            if (active) paid += 60;
            for (let r = 0; r < 3; r++) {
              let pay = 0;
              if (load[r]) {
                if (run.config.policy === "last")
                  pay = load.slice(r + 1).some((x) => x > 0) ? 0 : 60;
                else if (run.config.policy === "equal") pay = 60 / active;
                else pay = (60 * load[r]) / total;
              }
              assert.equal(f.awards[r], pay);
              eligible[r] = !load[r] || pay >= targets[rule][r];
            }
            service += open + protectedCount;
            assert.equal(f.open, open + protectedCount);
            assert.equal(
              f.tiles.filter((t) => t === "crate").length,
              inventory - built,
            );
            assert.equal(
              f.tiles.filter((t) => t === "built").length,
              built - open - protectedCount - waiting,
            );
            assert.equal(f.closures, waiting);
            assert.equal(f.stopped, closed);
            assert.equal(f.repairs, protectedCount);
            assert.equal(f.rests, rests);
            assert.equal(f.provided, service);
            assert.deepEqual(outcomeAt(run, f.index, 0), f.before);
            assert.deepEqual(outcomeAt(run, f.index), f.tiles);
            assert.equal(
              f.points.reduce((p, n) => p + n, 0),
              paid,
            );
            rounds++;
          }
          assert.equal(paid + run.final.unallocated, cap);
          if (rule === "always" && weather === "normal") {
            assert.ok(closed <= pair.rain.closures);
            if (date === pair.rain.date)
              assert.equal(closed, pair.rain.closures);
          }
          runs++;
        }
        if (rule === "always")
          assert.ok(
            group.every((r) => r.final.provided === group[0].final.provided),
          );
      }
  }
}
assert.equal(table(sao).length, 36);
assert.equal(runs, 36 * 56 * 3 * 4 * 4);
console.log(
  runs,
  "shifts",
  rounds,
  "rounds, 36 highlighted pairs checked independently.",
);
