import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prepare, simulateRush, sample, peak, longestExcess } from "../rush-model.js";
const nodes = JSON.parse(readFileSync("seoul.json", "utf8")).nodes;
const drivers = prepare(nodes);
assert.equal(drivers.length, 2040);
assert.equal(longestExcess([0, -1, 0]), null);
assert.deepEqual(longestExcess([1, 0, 2, -1]), { start: 0, end: 1 });
assert.deepEqual(longestExcess([1, 0, 1, 3, -1]), { start: 2, end: 4 });
const original = simulateRush(drivers);
assert.deepEqual(original.series, simulateRush(drivers).series);
for (const closed of [-1, 0, 1, 2, 3]) {
  const result = closed === -1 ? original : simulateRush(drivers, closed);
  const gaps = Array.from({length: Math.max(original.duration, result.duration)+1},
    (_, t) => (result.series[t] ?? 0) - (original.series[t] ?? 0));
  const interval = longestExcess(gaps);
  assert.deepEqual(interval, [
    null, {start:197,end:2133}, {start:363,end:976}, {start:381,end:837}, null,
  ][closed+1]);
  if (interval) {
    assert.ok(gaps[interval.start-1] <= 0 && gaps[interval.end] <= 0);
    assert.ok(gaps.slice(interval.start,interval.end).every(v => v > 0));
    if (closed === 1) assert.equal(result.series[interval.end], 2);
  }
  const p = peak(result);
  let count = 0;
  const entries = new Map();
  for (const r of result.runs) {
    assert.notEqual(r.path.k, closed);
    assert.equal(r.path.ids[0], r.p.start);
    assert.equal(r.path.ids.at(-1), r.p.end);
    assert.ok(Math.abs(r.seconds - r.wait - r.path.free) < 1e-6);
    assert.equal(sample(r, r.finish), null);
    const s = sample(r, p.time);
    if (s?.wait && r.path.edges[s.j] === p.e) count++;
    r.entry.forEach((time, j) => {
      assert.ok(time >= r.arrival[j] && time < r.arrival[j + 1]);
      const key = r.path.edges[j];
      if (!entries.has(key)) entries.set(key, []);
      entries.get(key).push([r.arrival[j], time]);
    });
  }
  for (const times of entries.values()) {
    times.sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < times.length; i++) {
      assert.ok(times[i][0] >= times[i - 1][0]);
      assert.ok(times[i][1] - times[i - 1][1] >= 0.619999);
    }
  }
  assert.equal(count, p.count);
  for (let t = 0; t <= result.duration; t += 40)
    assert.equal(
      result.series[t],
      result.runs.filter((r) => sample(r, t)?.wait > 0).length,
    );
  console.log(closed, (result.mean / 60).toFixed(2), p.count);
}
const fixed = simulateRush(drivers, 0, 1, false),
  more = simulateRush(drivers, 0, 2, false);
assert.equal(fixed.reroutes, 0);
assert.ok(more.mean < fixed.mean);
assert.equal(Math.round(fixed.mean / 6), 268);
