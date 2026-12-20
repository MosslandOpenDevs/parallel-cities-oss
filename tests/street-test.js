import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { demand, simulateStreet, signal } from "../street-model.js";
const a = demand(JSON.parse(readFileSync("seoul.json", "utf8")).nodes);
assert.deepEqual(
  a.map((f) => f.length),
  [202, 756],
);
for (const g of [24, 38, 55])
  for (const n of [1, 2])
    for (const f of a) {
      const m = simulateStreet(f, g, n);
      const last = m.frames.at(-1);
      assert.equal(last.passed, f.length);
      assert.equal(last.exited, f.length);
      let through = 0;
      for (const q of m.frames) {
        const light = signal(q.time, g);
        if (light.red) assert.equal(q.passed, through);
        through = q.passed;
        const prev = [];
        for (const x of q.cars) {
          assert.ok(x.v >= 0);
          if (prev[x.lane] !== undefined)
            assert.ok(prev[x.lane] - x.s >= 2 - 1e-6);
          prev[x.lane] = x.s - (x.bus ? 11 : 4.6);
          if (light.phase >= g + 8 && light.phase < g + 29)
            assert.ok(x.s < 5 || prev[x.lane] > 10);
        }
      }
      console.log(
        g,
        n,
        f.length,
        last.time,
        m.maxQueue,
        (m.waiting / f.length).toFixed(1),
      );
    }

import { commuters } from "../street-model.js";
const pair = a.map(flow => simulateStreet(flow));
const people = commuters(pair);
assert.equal(people.length,114);
assert.equal(people[0].id,1276);
assert.equal(people[0].delta.toFixed(1),"912.2");
for (const person of people) person.pair.forEach((p,i)=>{
  assert.equal(p.id,person.id);
  assert.ok(p.depart <= p.time && p.time <= p.enter && p.enter < p.exit);
  const at = t => pair[i].frames[Math.round(t*5)].cars.some(q=>q.id===person.id);
  assert.ok(at(p.enter) && at(p.exit-0.2) && !at(p.exit));
});
assert.equal((people[56].delta + people[57].delta) / 2, 450.6);
assert.equal(people.find(p => p.id === 1055).delta, 0);
