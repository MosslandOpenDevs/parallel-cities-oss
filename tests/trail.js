import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  places,
  ids,
  routeCsv,
  question,
  settings,
  methods,
  budgets,
  atlas,
  plan,
  metres,
} from "../trail-model.js";
import { settle } from "../trail-ledger.js";
import { verify, hashData } from "../sdk/moc-spend/index.js";
const catalog = new Map(
  readFileSync("scripts/trail-locations.tsv", "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((row) => {
      const [id, x, y, cc] = row.split("\t");
      return [id, { xy: [+x, +y], cc }];
    }),
);
assert.equal(catalog.size, 168);
assert.equal(ids.length, 24);
const idsSeen = new Set();
const defaults = settings({
  city: "__proto__",
  extra: "NaN",
  pool: "1e9",
  pin: "-1",
  issue: "constructor",
  mode: "toString",
});
assert.deepEqual(defaults, settings({}));
const wide = process.argv.includes("--full");
let cases = 0,
  receipts = 0;
async function verifyLedger(input, l) {
  const x = plan(input);
  const { ledger, paid, reused, policy, journal, snapshot } = await settle(
    input,
    l,
  );
  const disputed = x.config.issue === "mismatch",
    denied = disputed ? x.chosen.rows[0].via[0] : null;
  assert.equal(verify(policy, journal).ok, true);
  assert.equal(paid, x.chosen.count - Number(disputed));
  assert.equal(ledger.length, 9);
  const cache = new Map();
  const order = x.chosen.rows.flatMap((r) => r.via);
  for (const [k, line] of ledger.entries()) {
    const i = order[k];
    assert.equal(line.spot, i);
    assert.equal(line.tour, 1 + Math.floor(k / 3));
    assert.equal(line.step, (k % 3) + 1);
    if (i === denied) {
      assert.equal(line.status, k === 0 ? "mismatch" : "await");
      assert.equal(line.card, null);
    } else {
      assert.equal(line.status, cache.has(i) ? "reuse" : "paid");
      if (cache.has(i)) assert.equal(line.source, cache.get(i));
      else cache.set(i, line.id);
      assert.equal(line.card.language, l);
      assert.equal(line.card.site, places[input.city].sites[i].q);
      assert.equal(
        await hashData(JSON.stringify(line.card)),
        policy.jobs[k].evidence.digest,
      );
    }
    assert.equal(
      Math.round(1000 * (+line.spent + +line.held + +line.available)),
      Math.round(Number(x.config.pool) * 1000),
    );
  }
  assert.equal(snapshot.held, disputed ? "0.300" : "0.000");
  assert.equal(
    reused,
    x.chosen.visits.reduce(
      (s, n, i) => s + (denied === i + 1 ? 0 : Math.max(0, n - 1)),
      0,
    ),
  );
  assert.equal(snapshot.groups[0].spent, snapshot.spent);
  assert.equal(snapshot.groups[0].held, snapshot.held);
  for (const g of snapshot.groups)
    assert(+g.spent + Number(g.held) <= Number(g.limit) + 1e-10);
  const log = JSON.parse(journal);
  log.events[0].command.unitPrice = "0.400";
  assert.equal(verify(policy, JSON.stringify(log)).ok, false);
  receipts++;
}
for (const id of ids) {
  const info = places[id],
    m = atlas(id);
  assert.equal(info.sites.length, 6);
  for (const site of [info, ...info.sites]) {
    assert(/^Q\d+$/.test(site.q));
    assert(!idsSeen.has(site.q));
    idsSeen.add(site.q);
    assert.deepEqual(site.xy, catalog.get(site.q).xy);
    assert.equal(catalog.get(site.q).cc, catalog.get(info.q).cc);
    assert(metres(site.xy, info.xy) < 5500);
    for (const k of ["ko", "en", "ja"])
      assert(site[k] && site[k].trim() === site[k]);
  }
  assert.equal(m.all.length, 60);
  assert.equal(new Set(m.all.map((t) => t.code)).size, 60);
  assert.equal(m.routes.length, 10);
  assert.equal(m.pairs.length, 55);
  assert.equal(m.gates[0], 0);
  assert(m.gates[2] >= m.gates[1]);
  assert(question(id).every((s) => s.length > 7));
  const breaks = Array.from(
    new Set(
      m.routes.flatMap((r) => [
        r.distance - m.base.distance,
        Math.max(0, r.distance - m.base.distance - 1),
      ]),
    ),
  );
  for (const extra of breaks)
    for (const pool of budgets)
      for (const pin of [1, 2, 3, 4, 5]) {
        const v = plan({ city: id, pin, extra, pool });
        const [near, pick, share] = v.variants;
        assert.equal(near.count, 3);
        assert.equal(near.extra, 0);
        assert.equal(
          share.count,
          Math.max(
            ...m.exact.map((g, i) =>
              g <= extra && i + 3 <= v.budget ? i + 3 : 0,
            ),
          ),
        );
        for (const option of v.variants) {
          assert.equal(
            option.visits.reduce((a, b) => a + b),
            9,
          );
          assert.equal(option.count, option.byTour.flat().length);
          assert.equal(option.count, new Set(option.byTour.flat()).size);
          assert.equal(option.rows[0], m.base);
          assert(option.worst <= extra);
          assert(option.count <= v.budget);
          assert.equal(option.total - option.extra, near.total);
          assert(option.key.length === 11);
        }
        const allowed = m.pairs.filter(
          (p) => p.count <= v.budget && p.worst <= extra,
        );
        assert.equal(
          Math.max(...allowed.map((p) => p.visits[pin - 1])),
          pick.visits[pin - 1],
        );
        for (const a of allowed) {
          if (a.count === share.count) {
            assert(a.peak >= share.peak);
            if (a.peak === share.peak) {
              assert(a.squares >= share.squares);
              if (a.squares === share.squares) assert(a.total >= share.total);
            }
          }
        }
        cases += 3;
      }
  const rows = routeCsv({ city: id }).trim().split("\r\n");
  assert.equal(rows.length, 10);
  assert(rows.every((s) => s.split(",").length === 19));
  const samples = wide
    ? [...new Set(m.routes.map((r) => r.distance - m.base.distance))]
    : [m.gates[2]];
  for (const extra of samples)
    for (const mode of methods)
      for (const pool of budgets)
        for (const issue of ["ok", "mismatch"]) {
          await verifyLedger(
            { city: id, mode, pool, extra, issue },
            ["ko", "en", "ja"][receipts % 3],
          );
        }
}
assert.equal(idsSeen.size, 168);
assert.deepEqual(atlas("brisbane").exact, [0, 644, 316]);
assert.deepEqual(atlas("perth").exact, [0, 442, 280]);
for (const [city, extra] of [
  ["brisbane", 316],
  ["perth", 280],
]) {
  assert.equal(plan({ city, pool: "1.200", extra }).chosen.count, 3);
  assert.equal(plan({ city, pool: "1.500", extra }).chosen.count, 5);
}
assert.deepEqual(atlas("kyoto").gates, [0, 10, 797]);
assert.equal(atlas("cartagena").gates[1], 2285);
console.log(
  ids.length,
  "city anchors, 144 landmarks,",
  cases,
  "policy outcomes and",
  receipts,
  "SDK replays with 9 guide decisions each.",
);
