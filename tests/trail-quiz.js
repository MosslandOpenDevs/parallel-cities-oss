import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cards } from "../trail-stories.js";
import { ids, plan } from "../trail-model.js";
import { labels } from "../trail-layout.js";
import {
  defaultCity,
  letters,
  lineup,
  chapters,
  puzzle,
  clean,
  choose,
  query,
  tally,
  view,
  visit,
  nextCity,
  mapPoints,
} from "../trail-quiz.js";

assert.equal(chapters.length, 6);
for (const c of chapters) assert.equal(c.length, 4);
assert.equal(new Set(lineup).size, 24);
assert.deepEqual(lineup.slice().sort(), ids.slice().sort());
assert.deepEqual(Object.keys(cards).sort(), ids.slice().sort());
assert.throws(() => puzzle("__proto__"), RangeError);
assert.equal(clean({ city: "toString" }).city, defaultCity);
for (const album of [
  "",
  null,
  undefined,
  33,
  "9".repeat(24),
  "1".repeat(25),
  "1".repeat(23) + "4",
  "0<script>",
  " 0".repeat(12),
]) {
  assert.equal(clean({ album }).album, "0".repeat(24));
}
let s = clean();
let a = clean();
let checked = 0,
  closest = Infinity;
const counts = [0, 0, 0];
const sources = new Set();
const art = new Set();
const delta = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const [i, id] of lineup.entries()) {
  const q = puzzle(id);
  const v = cards[id];
  assert(q === puzzle(id));
  assert.equal(s.city, id);
  assert.equal(q.choices.length, 3);
  assert.equal(q.choices[q.answer], q.goal);
  assert.equal(q.city.sites[v.place], q.goal.site);
  assert.equal(q.chapter, Math.floor(i / 4));
  assert.equal(q.index, i);
  assert(v.source.length >= 2 && new URL(v.url).protocol === "https:");
  sources.add(v.url);
  const data = readFileSync(
    new URL("../assets/clue-" + id + ".jpg", import.meta.url),
  );
  assert(data.length > 7500 && data.readUInt16BE(0) === 0xffd8);
  art.add(data.toString("base64"));
  counts[q.answer]++;
  assert.equal(
    new Set(q.choices.map((f) => f.octant + "-" + f.length)).size,
    3,
  );
  for (const name of ["en", "ja", "ko"]) {
    assert(v.prompt[name].length > 9 && v.note[name].length > 16, id);
    assert.equal(new Set(q.choices.map((c) => c.site[name])).size, 3);
    for (const c of q.choices)
      assert(
        c.site[name].length > 0 &&
          c.length > 0 &&
          c.octant >= 0 &&
          c.octant < 8,
      );
  }
  const m = plan({
    city: id,
    mode: "pick",
    pin: q.goal.n,
    pool: "1.500",
    extra: q.allowance,
  });
  assert.equal(m.config.extra, q.allowance);
  assert(m.chosen.rows[m.useful].via.includes(q.goal.n));
  assert(m.chosen.visits[q.goal.n - 1] > 0);
  const wrong = [0, 1, 2].filter((n) => n !== q.answer);
  const missed = choose(s, wrong[0]);
  assert.equal(missed.map, true);
  assert(missed.helped && !missed.found);
  assert.equal(choose(missed, wrong[0]), missed);
  assert.equal(tally(missed).found, i);
  const twice = choose(missed, wrong[1]);
  assert.equal(twice.wrong.length, 2);
  assert.deepEqual(clean(query(twice)), twice);
  assert.equal(choose(twice, q.answer).album[i], "2");
  const hint = view(view(s, true), false);
  assert.equal(hint.helped, true);
  assert.equal(choose(hint, q.answer).album[i], "2");
  const back = visit(visit(missed, lineup[(i + 1) % 24]), id);
  assert(back.helped && !back.found);
  assert.equal(choose(back, q.answer).album[i], "2");
  for (const n of [3, -1, "0", Infinity, NaN, 1.23])
    assert.equal(choose(s, n), s);
  s = choose(s, q.answer);
  a = choose(view(a, true), q.answer);
  assert.equal(tally(s).first, i + 1);
  assert.equal(tally(a).first, 0);
  assert.equal(s.album[i], "1");
  assert.equal(a.album[i], "2");
  assert.deepEqual(s, clean(query(s)));
  for (let n = 0; n < 3; n++) assert.equal(choose(s, n), s);
  assert.equal(view(s, true).album, s.album);
  assert.equal(nextCity(s), lineup[i + 1] ?? null);
  if (i < 23) {
    s = visit(s, nextCity(s));
    a = visit(a, nextCity(a));
  }
  for (const w of [
    254, 264, 286, 292, 309, 312, 320, 332, 346, 364, 424, 542, 602, 694, 920,
  ]) {
    for (const h of [
      158, 163, 175, 182, 208, 224, 245, 277, 330, 394, 440, 528,
    ]) {
      const px = mapPoints(q, w, h),
        pts = labels(px, w, h, 42, 0, true);
      assert.deepEqual(pts[0], px[0]);
      const tag = [id, w, h].join(" ");
      for (let k = 1; k < 4; k++) {
        assert(pts[k], tag);
        const [x, y] = pts[k];
        assert(x >= 20 && x <= w - 20 && y >= 20 && y <= h - 20, tag);
        assert(!(x > w - 54 && y < 48), tag);
        for (let j = 0; j < k; j++) {
          const d = delta(pts[k], pts[j]);
          closest = Math.min(closest, d);
          assert(d >= 45, tag);
        }
        for (let j = 0; j < 4; j++)
          if (k !== j) assert(delta(pts[k], px[j]) > 25, tag);
      }
      checked++;
    }
  }
}
assert.deepEqual(counts, [8, 8, 8]);
assert.equal(sources.size, 24);
assert.equal(art.size, 24);
assert.equal(s.album, "1".repeat(24));
assert.equal(a.album, "2".repeat(24));
for (const item of [s, a]) {
  const stats = tally(item);
  assert(stats.complete);
  assert.deepEqual(stats.byCourse, [4, 4, 4, 4, 4, 4]);
  assert.equal(nextCity(visit(item, defaultCity)), null);
}
console.log(
  "Landmark quiz · 24 cards · 72 texts · 24 pinned itineraries · " +
    checked +
    " marker layouts · closest centres " +
    closest.toFixed(1) +
    "px",
);
