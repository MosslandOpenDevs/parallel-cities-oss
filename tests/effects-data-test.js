// The assumptions of the route model, and the numbers saved in effects.json.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities, draws, experiment, inside } from "../atlas-model.js";
import {
  base,
  bin,
  caps,
  cases,
  pace,
  speedIndex,
  timeCuts,
  tries,
} from "../effects-model.js";
import { compute } from "../scripts/effects-data.js";
const load = (name) =>
  JSON.parse(readFileSync(new URL("../" + name + ".json", import.meta.url)));
const near = (a, b, room = 1e-9) =>
  assert.ok(Math.abs(a - b) < room, `${a} ${b}`);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const counted = (values) => {
  const counts = Array(timeCuts.length + 2).fill(0);
  for (const value of values) counts[bin(value, timeCuts)]++;
  return counts;
};

// A city worked out by hand. 12 places share a west hub, 20 share an east hub.
// The bridge between the hubs is 100 m long and the way around it 400 m, so a
// closure adds 300 m to every trip whatever its ends are.
const nodes = [
  [0, 0, 1, 2],
  [100, 0, 0, 3],
  [0, 150, 0, 3],
  [100, 150, 1, 2],
];
for (let i = 0; i < 32; i++) {
  const west = i < 12;
  nodes.push([west ? -10 - i : 110 + i, 0, west ? 0 : 1]);
  nodes[west ? 0 : 1].push(nodes.length - 1);
}
const toy = {
  label: "TOY",
  origins: [-50, -5, -5, 5],
  ends: [105, -5, 150, 5],
  gates: [["bridge", [[0, 1]]]],
};
const trips = experiment(nodes, toy, 0);
assert.equal(trips.length, 240);
for (const { extra, paths } of trips) {
  near(extra, 300);
  near(paths[1].meters - paths[0].meters, 300);
}
// 300 m take 36 s at 30 km/h, 108 s at 10 km/h and 18 s at 60 km/h.
for (const [car, seconds, group] of [
  [30, 36, 1],
  [10, 108, 2],
  [60, 18, 1],
]) {
  const rows = cases({ nodes }, toy, 0, { car });
  for (const { value } of rows) near(value, seconds);
  assert.equal(counted(rows.map((row) => row.value))[group], 240);
}
// Walked instead of driven: a 121 m trip takes 87.12 s on foot at 5 km/h and
// 14.52 s by car at 30 km/h. The slower the car, the smaller the difference.
near(pace({ walk: true }, { car: 30, walk: 5 }) * 121, 72.6);
near(pace({ walk: true }, { car: 10, walk: 5 }) * 121, 43.56);

// An area keeps its middle and scales its sides. Size 1 is the published one.
const line = Array.from({ length: 11 }, (_, i) => [i, 0]);
const ids = (size) => inside(line, [2, -1, 8, 1], size);
assert.deepEqual(ids(), [2, 3, 4, 5, 6, 7, 8]);
assert.deepEqual(ids(0.5), [4, 5, 6]);
assert.deepEqual(ids(1.5), [1, 2, 3, 4, 5, 6, 7, 8, 9]);

// Draw 1 is the sample published before, and later draws go on from there.
const seoul = load("seoul");
const first = experiment(seoul.nodes, cities.seoul, 0);
assert.deepEqual(
  experiment(seoul.nodes, cities.seoul, 0, { size: 1, draw: 1 }),
  first,
);
assert.equal(first[0].id, 213);
near(first[0].extra, 1719.375, 1e-3);
assert.deepEqual(
  counted(cases(seoul, cities.seoul, 0).map((row) => row.value)),
  [20, 43, 105, 72, 0, 0, 0],
);
const areas = ["origins", "ends"].map((k) =>
  inside(seoul.nodes, cities.seoul[k]),
);
const sequence = draws(...areas);
const seen = new Set();
for (let draw = 1; draw <= 4; draw++) {
  const [from, to] = sequence.next().value;
  assert.equal(new Set(from).size, 12);
  assert.equal(new Set(to).size, 20);
  assert.ok(from.every((id) => areas[0].includes(id)));
  assert.ok(to.every((id) => areas[1].includes(id)));
  seen.add(from + "|" + to);
  const own = experiment(seoul.nodes, cities.seoul, 0, { draw });
  assert.deepEqual(
    [...new Set(own.map(({ paths }) => paths[0].ids[0]))].sort((a, b) => a - b),
    from.toSorted((a, b) => a - b),
  );
}
assert.equal(seen.size, 4);

// Heights that were recorded never move. Estimated ones do.
const dubai = load("dubai");
const lowered = (index, guess) =>
  cases(dubai, cities.dubai, index, { guess }).filter((row) => row.value > 0)
    .length;
assert.equal(dubai.buildings.filter(([, , source]) => !source).length, 242);
assert.deepEqual(
  caps.map((_, i) => lowered(i, 1)),
  [264, 189, 114, 94],
);
assert.equal(lowered(0, 1.1), 1098);
assert.equal(lowered(1, 2.5), 1038);
for (const [i, row] of cases(dubai, cities.dubai, 0, { guess: 2 }).entries())
  near(row.before, dubai.buildings[i][0] * (dubai.buildings[i][2] ? 2 : 1));

// The file holds exactly what the model gives now.
const saved = load("effects");
assert.deepEqual(saved, compute(), "Run node scripts/effects-data.js --write");
for (const [key, { areas }] of Object.entries(saved)) {
  const city = cities[key],
    data = key === "seoul" ? seoul : load(key);
  areas.forEach((area, i) => {
    const size = tries.size[i];
    assert.equal(
      area.pairs,
      inside(data.nodes, city.origins, size).length *
        inside(data.nodes, city.ends, size).length,
    );
    area.policies.forEach((own, k) => {
      own.all.forEach((counts, s) => {
        assert.equal(
          counts.reduce((a, b) => a + b, 0),
          area.pairs,
        );
        for (const [low, high] of own.sample[s])
          assert.ok(0 <= low && low <= high && high <= 240);
      });
      assert.ok(own.range[0] <= own.mean && own.mean <= own.range[1]);
      // The route model of the page agrees with the faster one of the script:
      // the first draws lie in the range of their own class about as often as
      // the middle 90 percent should hold them.
      if (size !== 1) return;
      const speed = speedIndex(city, base);
      let within = 0;
      for (let draw = 1; draw <= 20; draw++) {
        const values = cases(data, city, k, { draw }).map((row) => row.value);
        const extra = mean(values) / pace(city, base);
        if (extra >= own.range[0] - 0.1 && extra <= own.range[1] + 0.1)
          within++;
        if (draw === 1) {
          const counts = counted(values);
          counts.forEach((n, g) => {
            // One outlying class would be bad luck, not an error.
            const [low, high] = own.sample[speed][g];
            assert.ok(n >= low - 40 && n <= high + 40, `${key} ${k} ${g}`);
          });
        }
      }
      assert.ok(within >= 14, `${key} ${k}: ${within} of 20 draws`);
    });
    // Counting the wins of 30 draws from the routes agrees with the 1,000, give
    // or take three standard errors.
    if (area.wins && size === 1) {
      let wins = 0;
      for (let draw = 1; draw <= 30; draw++) {
        const [a, b] = [0, 1].map((k) =>
          mean(experiment(data.nodes, city, k, { draw }).map((t) => t.extra)),
        );
        if (a > b) wins++;
      }
      near(wins / 30, area.wins[0] / 1000, 0.28);
    }
  });
}
// The order of the two London bridges depends on which trips are drawn.
assert.deepEqual(
  saved.london.areas.map(({ wins }) => wins),
  [
    [940, 60],
    [388, 612],
    [285, 715],
  ],
);
// The queue model: a longer line, a longer delay. The order stays.
const [few, many, wider] = saved.seoul.queues;
assert.ok(few.policies[0].mean < wider.policies[0].mean);
assert.ok(wider.policies[0].mean < many.policies[0].mean);
for (const { cars, policies } of saved.seoul.queues) {
  assert.ok(policies[0].mean > policies[1].mean);
  for (const { all } of policies)
    assert.equal(
      all.reduce((a, b) => a + b, 0),
      cars,
    );
}
console.log("Assumptions of the route model and effects.json passed");
