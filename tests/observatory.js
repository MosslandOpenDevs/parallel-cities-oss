import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { channels } from "../observatory-data.js";
import {
  cities,
  tags,
  bits,
  summary,
  compare,
  atlas,
  seriesCSV,
  swap,
  settings,
  locations,
} from "../observatory-model.js";
import { receipts, check, report } from "../observatory-ledger.js";
import { verify } from "../sdk/moc-spend/index.js";

const full = process.argv.includes("--full");
const audit = JSON.parse(
  readFileSync(new URL("../scripts/observatory-inputs.json", import.meta.url)),
).audit;
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
let work = 0,
  orders = 0,
  gross = 0,
  rare = 0,
  negative = 0,
  zeros = 0,
  times = 0,
  documents = 0;
const points = new Set();
const seenAreas = new Set();
assert.equal(cities.length, 30);
const totals = {};
const cmp = {
  records: (a, b) =>
    b.records - a.records || b.reach - a.reach || b.pair - a.pair,
  reach: (a, b) =>
    b.reach - a.reach || b.pair - a.pair || b.records - a.records,
  pair: (a, b) => b.pair - a.pair || b.reach - a.reach || b.records - a.records,
};
for (const [j, city] of cities.entries()) {
  const data = channels[city];
  const item = audit.find((a) => a.id === city);
  assert.equal(item.param.cities[0], locations[city].area);
  assert.equal(item.param.countries[0], locations[city].code);
  assert.equal(item.param.dataset, 2);
  assert.deepEqual(item.param.pollutants, ["NO2"]);
  assert.equal(item.param.dateTimeStart, "2024-02-01T00:00:00Z");
  assert.equal(item.param.dateTimeEnd, "2024-03-01T00:00:00Z");
  assert.deepEqual(
    item.selected,
    item.inputs
      .filter((x) => x.valid >= 348)
      .map((x) => x.point)
      .sort()
      .slice(0, 3),
  );
  assert.deepEqual(
    item.selected,
    data.map((s) => s.point),
  );
  assert.ok(data.length === 2 || data.length === 3);
  seenAreas.add(locations[city].code);
  for (const stream of data) {
    const { point, values, flags } = stream;
    assert(!points.has(point));
    points.add(point);
    assert.equal(values.length, 696);
    assert.equal(flags.length, 696);
    assert.equal(
      hash([point, flags, values]),
      item.inputs.find((x) => x.point === point).series,
    );
    for (let i = 0; i < 696; i++) {
      const code = flags[i],
        numeric = Number.isFinite(values[i]);
      assert.equal(numeric, ["1", "2", "3"].includes(code));
      totals[code] = (totals[code] || 0) + 1;
      gross += Number(numeric);
      rare += Number(code === "2" || code === "3");
      negative += Number(values[i] < 0);
      zeros += Number(values[i] === 0);
    }
  }
  const capacity = data.length * 3;
  const byCount = Array.from({ length: capacity + 1 }, () => []);
  // Independent hourly enumeration. The model instead uses block histograms.
  for (let mask = 0; mask < 2 ** capacity; mask++) {
    const cards = Array.from({ length: capacity }, (_, i) => i).filter(
      (i) => Math.floor(mask / 2 ** i) % 2,
    );
    const n = cards.length;
    assert.equal(bits(mask), n);
    const hours = Array(696).fill(0);
    const reward = data.map(() => 0);
    for (const i of cards) {
      const source = Math.floor(i / 3);
      reward[source]++;
      for (let day = 0; day < 29; day++)
        for (let h = 0; h < 8; h++) {
          const t = day * 24 + (i % 3) * 8 + h;
          if (data[source].values[t] !== null) hours[t]++;
        }
    }
    const records = hours.reduce((a, b) => a + b),
      reach = hours.filter((x) => x).length,
      pair = hours.filter((x) => x >= 2).length;
    const r = { mask, records, reach, pair, maxPacks: Math.max(...reward) };
    byCount[n].push(r);
    const result = summary({ city, n: n || 1, target: "manual", mask }).r;
    for (const key of Object.keys(r)) assert.equal(result[key], r[key]);
    assert.equal(result.cost, (n / 10).toFixed(3));
    work++;
    times += 696;
  }
  for (let n = 1; n <= capacity; n++) {
    for (const target of tags) {
      const independent = [...byCount[n]].sort(
        (a, b) =>
          cmp[target](a, b) || a.maxPacks - b.maxPacks || a.mask - b.mask,
      )[0];
      const input = { city, n, target };
      const { r, options, missed, full: ideal } = summary(input);
      assert.equal(options.n, byCount[n].length);
      assert.equal(r.mask, independent.mask);
      assert.equal(missed + r.reach, ideal.reach);
      if (n === 3 || full) {
        const m = compare(input);
        assert.equal(
          m.calendar.reduce((t, d) => t + d.reach, 0),
          r.reach,
        );
        assert.equal(m.frames.filter((f) => f.covered >= 2).length, r.pair);
        assert.equal(
          m.calendar.reduce((t, d) => t + d.gain - d.loss, 0),
          m.gain,
        );
        const action = swap(input);
        const opt = Math.max(
          ...byCount[n]
            .filter((x) => bits(x.mask ^ r.mask) <= 2)
            .map((x) => x.reach),
        );
        assert.equal(action?.delta ?? 0, opt - r.reach);
        for (const k of m.cards.filter((s) => (1 << s.slot) & r.mask)) {
          const body = report(m, k.slot),
            stream = m.source[k.i];
          assert.equal(body.point, stream.point);
          assert.equal(body.buckets.length, 29);
          for (const [i, [flags, values]] of body.buckets.entries()) {
            const start = i * 24 + 8 * k.block;
            assert.equal(flags, stream.flags.slice(start, start + 8));
            assert.deepEqual(values, stream.values.slice(start, start + 8));
          }
          documents++;
        }
      }
      if (full || n === 3) {
        const state = ["normal", "wrong", "restored"][
          (j + n + tags.indexOf(target)) % 3
        ];
        const a = await receipts(input, state);
        assert(verify(a.policy, a.journal).ok);
        assert.equal(
          a.snapshot.spent,
          ((n - (state === "wrong" ? 1 : 0)) / 10).toFixed(3),
        );
        assert.equal(a.snapshot.held, state === "wrong" ? "0.100" : "0.000");
        assert.equal(a.snapshot.available, "0.000");
        if (state === "wrong") {
          assert.equal(a.rows.filter((r) => r.status === "content").length, 1);
          assert.equal(a.paid.mask, r.mask ^ (1 << a.focus));
        } else assert.equal(a.paid.mask, r.mask);
        orders++;
      }
    }
  }
  const csv = seriesCSV({ city }).trim().split("\r\n");
  assert.equal(csv.length, 697);
  assert(csv.every((row) => row.split(",").length === 8 + data.length * 4));
  assert(
    csv.every((row) => !row.includes("undefined") && !row.includes("NaN")),
  );
}
assert.equal(seenAreas.size, 29);
assert.equal(points.size, 85);
assert.equal(gross, 57772);
assert.equal(rare, 192);
assert.equal(negative, 332);
assert.equal(zeros, 49);
assert.deepEqual(totals, { 1: 57580, 2: 192, X: 1116, M: 129, "-": 143 });
const a = atlas();
assert.equal(a.filter((s) => s.gain > 0).length, 14);
assert.equal(
  a.reduce((sum, s) => sum + s.gain, 0),
  3144,
);
assert.equal(a.filter((s) => s.full.gaps > 0).length, 5);
const b = compare();
assert.equal(b.area.id, "bilbao");
assert.equal(b.r.reach, 464);
assert.equal(b.r.records, 696);
assert.equal(b.gain, 231);
assert.equal(b.loss, 1);
assert.equal(b.first, 8);
const s = swap();
assert.deepEqual([s.add, s.drop, s.delta], [4, 3, 231]);
const c = { city: "bilbao", n: 3, target: "reach" };
const f = compare(c).frames[325];
assert.deepEqual(
  f.providers.map((r) => [r.value, r.chosen]),
  [
    [13, false],
    [null, true],
    [10, false],
  ],
);
const d = swap({ city: "bilbao", n: 4, target: "manual", mask: s.to.mask });
assert.equal(d.delta, 1);
assert.equal(d.drop, -1);
for (const state of ["normal", "wrong", "restored"]) {
  const r = await receipts(c, state, 4);
  const warn = state === "wrong";
  assert.equal(r.snapshot.spent, warn ? "0.200" : "0.300");
  assert.equal(r.paid.reach, warn ? 464 : 695);
  assert((await check(c, state, 4, r.policy, r.journal)).ok);
  assert(
    !(await check({ ...c, city: "tampere" }, state, 4, r.policy, r.journal)).ok,
  );
  assert(
    !(
      await check(
        c,
        state,
        4,
        r.policy,
        r.journal.replace("audit-4", "audit-0"),
      )
    ).ok,
  );
}
assert.equal(summary({ city: "aarhus", n: 6 }).r.gaps, 22);
assert.equal(
  settings({
    city: "constructor",
    target: "constructor",
    n: "01",
    mask: "not a number",
  }).city,
  "bilbao",
);
assert.equal(
  settings({ city: "aarhus", target: "manual", mask: 64, n: 1 }).target,
  "records",
);
assert.equal(
  settings({ city: "bilbao", target: "manual", mask: 15, n: 1 }).target,
  "records",
);
await assert.rejects(receipts({ target: "manual", mask: 0 }));
console.log("Observation coverage", {
  work,
  times,
  orders,
  documents,
  gross,
  rare,
  zeros,
  negative,
});
