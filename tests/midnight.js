import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  atlas,
  byId,
  parse,
  slots,
  when,
  qualifies,
  plan,
  distance,
  windows,
  stamp,
  listCSV,
  seasons,
  minTime,
  maxTime,
} from "../midnight-model.js";
import { citiesWithStories as known } from "../discover-model.js";
assert.equal(atlas.length, 200);
assert.equal(new Set(atlas.map((c) => c.code)).size, 115);
assert.equal(new Set(atlas.map((c) => c.zone)).size, 131);
const source = readFileSync(
  new URL("../scripts/midnight-zones.tsv", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .slice(1);
const ref = new Map(source.map((s) => s.split("\t")));
assert.equal(ref.size, 200);
assert.equal(atlas.filter((c) => c.offset[0] !== c.offset[1]).length, 83);
assert.equal(when(-541).reached, 14);
assert.equal(when(-540).reached, 19);
assert.equal(when(-780).reached, 5);
assert.equal(when(659).reached, 199);
assert.equal(when(660).reached, 200);
assert.equal(when(660).inside, 195);
assert.equal(Math.round(distance(byId("apia"), byId("pagopago"))), 121);
assert.equal(parse({ city: "xyz", other: "xyz", minute: "-12345" }).time, -780);
assert.equal(
  parse({ month: "7", minute: "5000", mode: "event" }).time,
  maxTime,
);
assert.equal(parse({ city: "tokyo", other: "tokyo" }).compare.id, "paris");
for (const row of known) {
  const c = byId(row.id);
  assert.equal(c.zone, ref.get(row.id));
  assert.deepEqual([c.lon, c.lat], row.xy);
  assert.equal(c.code, row.place.code);
  for (const lang of ["ko", "en", "ja"]) assert.equal(c[lang], row.place[lang]);
}
let checks = 0,
  candidates = 0;
for (let m = 0; m < 2; m++) {
  const a = slots(m);
  assert.equal(a.length, m === 0 ? 30 : 28);
  assert.equal(new Set(a.flatMap((x) => x.list)).size, 200);
  assert.equal(a.at(-1).time - a[0].time, 1440);
  for (const c of atlas) {
    const start = -c.offset[m];
    assert.equal(stamp(start, c.offset[m], m).time, "00:00");
    for (let i = minTime; i <= maxTime; i += 15) {
      const dt = new Date(seasons[m] + (i + c.offset[m]) * 60000).toISOString();
      const s = stamp(i, c.offset[m], m);
      assert.equal(s.full + "T" + s.time, dt.slice(0, 16));
      checks++;
    }
  }
  for (const [k, [first, last]] of windows.entries()) {
    const samples = [];
    for (let i = minTime; i <= maxTime; i += 15) {
      const eligible = new Set(
        atlas.filter((c) => {
          const rel = i + c.offset[m];
          return first <= rel && rel <= last - 30;
        }),
      );
      assert.equal(eligible.size, when(i, m, k).open);
      for (const c of atlas)
        assert.equal(eligible.has(c), qualifies(c, i, m, k));
      if (eligible.size) samples.push({ i, eligible });
    }
    const { best, both, full, assignments, missed } = plan(m, k);
    assert.equal(new Set(assignments.flat()).size, 200);
    assert.equal(assignments.flat().length, 200);
    assert.equal(missed.length, 200 - both.n);
    for (const [j, ids] of assignments.entries()) {
      assert.ok(ids.length);
      for (const id of ids) assert.ok(qualifies(byId(id), full[j], m, k));
    }
    // Independent dynamic program. Every start covers a consecutive
    // range of offsets. Minimize count by extending the covered prefix.
    const starts = slots(m).map(({ list }) => list[0]),
      cost = [0];
    for (let j = 0; j < starts.length; j++) {
      for (const s of samples) {
        if (!s.eligible.has(starts[j])) continue;
        let n = j;
        while (n < starts.length && s.eligible.has(starts[n])) n++;
        for (let end = j + 1; end <= n; end++)
          cost[end] = Math.min(cost[end] ?? Infinity, cost[j] + 1);
      }
    }
    assert.equal(cost.at(-1), full.length);
    let target = 0;
    for (const a of samples)
      for (const b of samples) {
        if (b.i - a.i < 30) continue;
        const hit = new Set([...a.eligible, ...b.eligible]);
        target = Math.max(target, hit.size);
        candidates++;
      }
    assert.equal(both.n, target);
    assert.equal(best.n, Math.max(...samples.map((r) => r.eligible.size)));
    assert.equal(both.first + both.second - both.common, target);
    assert.equal(
      both.n,
      [
        [184, 135, 199],
        [189, 135, 199],
      ][m][k],
    );
    const exported = listCSV(best.time, m, k).trim().split("\r\n");
    assert.equal(exported.length, 201);
    assert.ok(exported.every((row) => row.split('","').length === 22));
  }
}
console.log(
  JSON.stringify({
    checks,
    candidates,
    regions: 115,
    places: 200,
    configurations: 6,
  }),
);
