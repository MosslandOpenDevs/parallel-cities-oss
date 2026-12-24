// How the policy effects move when the assumptions move. All of it is synthetic.
//   node scripts/effects-data.js          compare effects.json with the model
//   node scripts/effects-data.js --write  compute effects.json again
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { cities, draws, inside } from "../atlas-model.js";
import { bin, pace, timeCuts, tries } from "../effects-model.js";
import { prepare, simulateRush } from "../rush-model.js";

const file = new URL("../effects.json", import.meta.url);
const load = (key) =>
  JSON.parse(readFileSync(new URL(`../${key}.json`, import.meta.url)));

// Metres from one place to every other, by road.
function router(nodes, blocked) {
  const first = [0],
    to = [],
    metres = [];
  nodes.forEach(([x, z, ...near], a) => {
    for (const b of near) {
      if (
        blocked.some(([u, v]) => (a === u && b === v) || (a === v && b === u))
      )
        continue;
      to.push(b);
      metres.push(Math.hypot(x - nodes[b][0], z - nodes[b][1]));
    }
    first.push(to.length);
  });
  const from = Int32Array.from(first),
    end = Int32Array.from(to),
    length = Float64Array.from(metres);
  // A binary heap in two lists: the distance, and the place it belongs to.
  const near = [],
    place = [];
  return (start) => {
    const far = new Float64Array(nodes.length).fill(Infinity);
    let size = 1;
    near[0] = far[start] = 0;
    place[0] = start;
    while (size) {
      const value = near[0],
        a = place[0],
        last = near[--size],
        moved = place[size];
      let i = 0;
      for (let c = 1; c < size; c = 2 * i + 1) {
        if (c + 1 < size && near[c + 1] < near[c]) c++;
        if (near[c] >= last) break;
        near[i] = near[c];
        place[i] = place[c];
        i = c;
      }
      near[i] = last;
      place[i] = moved;
      if (value > far[a]) continue;
      for (let e = from[a]; e < from[a + 1]; e++) {
        const b = end[e],
          sum = value + length[e];
        if (sum >= far[b]) continue;
        far[b] = sum;
        let i = size++;
        for (; i && near[(i - 1) >> 1] > sum; i = (i - 1) >> 1) {
          near[i] = near[(i - 1) >> 1];
          place[i] = place[(i - 1) >> 1];
        }
        near[i] = sum;
        place[i] = b;
      }
    }
    return far;
  };
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
// The middle 90 percent of the draws, by nearest rank.
const middle = (list) => {
  const sorted = list.toSorted((a, b) => a - b);
  return [0.05, 0.95].map((p) => sorted[Math.round(p * (sorted.length - 1))]);
};
const empty = () => Array(timeCuts.length + 2).fill(0);

export function area(nodes, city, size) {
  const starts = inside(nodes, city.origins, size),
    ends = inside(nodes, city.ends, size);
  const open = router(nodes, []),
    shut = city.gates.map(([, edges]) => router(nodes, edges));
  const speeds = (city.walk ? tries.walk : [0]).flatMap((walk) =>
    tries.car.map((car) => pace(city, { car, walk })),
  );
  // Extra metres of every possible trip. A walked trip counts in full.
  const place = new Map(ends.map((b, j) => [b, j]));
  const metres = city.gates.map(() => new Map());
  const policies = city.gates.map(() => ({
    sum: 0,
    all: speeds.map(empty),
  }));
  for (const a of starts) {
    const before = open(a);
    city.gates.forEach((_, k) => {
      const after = city.walk ? null : shut[k](a);
      const row = Float64Array.from(ends, (b) => {
        const value = after ? after[b] - before[b] : before[b];
        if (!Number.isFinite(value)) throw Error("Disconnected");
        return value < 1e-6 ? 0 : value;
      });
      metres[k].set(a, row);
      for (const value of row) {
        policies[k].sum += value;
        speeds.forEach((pace, s) => {
          policies[k].all[s][bin(value * pace, timeCuts)]++;
        });
      }
    });
  }
  const pairs = starts.length * ends.length;
  const samples = draws(starts, ends);
  const means = city.gates.map(() => []),
    counts = city.gates.map(() => speeds.map(() => []));
  for (const _ of tries.draw) {
    const [from, to] = samples.next().value;
    city.gates.forEach((_, k) => {
      const values = from.flatMap((a) => {
        const row = metres[k].get(a);
        return to.map((b) => row[place.get(b)]);
      });
      means[k].push(sum(values) / values.length);
      speeds.forEach((pace, s) => {
        const count = empty();
        for (const value of values) count[bin(value * pace, timeCuts)]++;
        counts[k][s].push(count);
      });
    });
  }
  const round = (metres) => Math.round(metres * 10) / 10;
  return {
    pairs,
    policies: policies.map(({ sum, all }, k) => ({
      mean: round(sum / pairs),
      range: middle(means[k]).map(round),
      all,
      // Least and most trips of each delay in the middle 90 percent.
      sample: counts[k].map((draws) =>
        empty().map((_, i) => middle(draws.map((count) => count[i]))),
      ),
    })),
    // Draws in which the first policy delays more, then the second.
    ...(means[1] && {
      wins: [
        means[0].filter((v, i) => v > means[1][i]).length,
        means[1].filter((v, i) => v > means[0][i]).length,
      ],
    }),
  };
}
// Seoul also has a model in which cars wait in line at the bridges.
export function queues(nodes, city) {
  const drivers = prepare(nodes);
  return [
    [510, 1],
    [2040, 1],
    [2040, 1.5],
  ].map(([cars, capacity]) => {
    const step = drivers.length / cars;
    const some = drivers
      .filter((_, i) => i % step === 0)
      .map((driver, i) => ({ ...driver, id: i + 1 }));
    const open = simulateRush(some, -1, capacity);
    return {
      cars,
      capacity,
      policies: city.gates.map((_, k) => {
        const shut = simulateRush(some, k, capacity);
        // Trips that get shorter come first. A second either way is no change.
        const all = [0, ...empty()];
        shut.runs.forEach((run, i) => {
          const value = run.seconds - open.runs[i].seconds;
          all[value <= -1 ? 0 : 1 + bin(value < 1 ? 0 : value, timeCuts)]++;
        });
        return { mean: Math.round((shut.mean - open.mean) * 10) / 10, all };
      }),
    };
  });
}
export function compute() {
  const result = {};
  for (const [key, city] of Object.entries(cities)) {
    if (city.sky) continue;
    const { nodes } = load(key);
    result[key] = { areas: tries.size.map((size) => area(nodes, city, size)) };
    if (key === "seoul") result[key].queues = queues(nodes, city);
  }
  return result;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const text = JSON.stringify(compute()) + "\n";
  if (process.argv.includes("--write")) writeFileSync(file, text);
  else if (readFileSync(file, "utf8") !== text)
    throw Error("effects.json is out of date. Run it again with --write.");
}
