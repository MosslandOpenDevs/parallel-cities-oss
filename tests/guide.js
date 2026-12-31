import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  gallery,
  themes,
  sample,
  findStory,
  filterStories,
  destination,
} from "../guide-model.js";
import { parseSelection, series, cities } from "../world-model.js";
import { initial, ids } from "../counters-model.js";
import { parse, names } from "../reach-model.js";

assert.equal(gallery.length, 54);
assert.equal(new Set(gallery.map((s) => s.key)).size, 54);
assert.equal(new Set(gallery.map((s) => s.id)).size, 38);
assert.equal(
  new Set(gallery.map((s) => s.place.code)).size,
  Array.from(new Set([...cities.map((c) => c.code), "ET", "CM"])).length,
);
assert.equal(new Set(gallery.map((s) => s.place.region)).size, 6);
assert.deepEqual(
  ids.slice().sort(),
  gallery
    .filter((s) => s.kind === "counts")
    .map((s) => s.id)
    .sort(),
);
assert.deepEqual(
  names.slice().sort(),
  gallery
    .filter((s) => s.kind === "streets")
    .map((s) => s.id)
    .sort(),
);
assert.deepEqual(
  cities.map((s) => s.id).sort(),
  gallery
    .filter((s) => ["solar", "water", "cinema", "courier"].includes(s.kind))
    .map((s) => s.id)
    .sort(),
);
assert.deepEqual(
  themes.map((k) => filterStories(k, -1, "").length),
  [10, 8, 9, 9, 9, 9],
);
assert.equal(findStory("__proto__", "taipei").id, "taipei");
assert.equal(findStory("none", "constructor"), gallery[0]);
assert.deepEqual(
  filterStories("", -1, "도쿄").map((s) => s.id),
  ["tokyo", "tokyo"],
);
assert.equal(filterStories("streets", 4, "Yaounde")[0].id, "yaounde");
assert.equal(filterStories("streets", 1, "ヤウンデ").length, 0);
assert.equal(filterStories("", -1, "서울").length, 0);
assert.throws(() => sample(gallery[1], 2));
assert.throws(() => sample({ id: "paris" }, 1));

let frames = 0;
for (const g of gallery) {
  for (const text of [g.question, g.answer]) {
    assert.equal(text.length, 3);
    assert(
      text.every(
        (s) =>
          typeof s === "string" &&
          s.trim().length > 4 &&
          !/NaN|undefined|<|>/.test(s),
      ),
    );
  }
  assert.notDeepEqual(g.options[0], g.options[1]);
  for (const i of [0, 1]) {
    const m = sample(g, i),
      url = destination(m);
    assert(!url.includes("undefined"));
    assert(!url.includes("null"));
    const data = readFileSync("assets/stories/" + g.key + "-" + i + ".jpg");
    assert(data.length > 4000);
    assert.equal(data.readUInt16BE(), 0xffd8);
    assert.equal(data.readUInt16BE(data.length - 2), 0xffd9);
    assert(Number.isFinite(m.a) && Number.isFinite(m.b));
    assert(m.frames[m.point]);
    for (const f of m.frames) {
      assert(f.label && Number.isFinite(f.a) && Number.isFinite(f.b));
      frames++;
    }
    for (const pt of [0, m.point, m.frames.length - 1]) {
      const query = destination(m, pt).split("?")[1];
      if (m.page === "world") {
        const s = parseSelection(query);
        assert.deepEqual(
          [s.id, s.topic, s.d, s.h, s.choice],
          [g.id, g.kind, m.row.d, pt, m.row.choice],
        );
      } else if (m.page === "counters") {
        const s = initial(query);
        assert.deepEqual(
          [s.id, s.date, s.index, s.point],
          [g.id, m.date, 1, pt],
        );
      } else if (m.page === "reach") {
        const s = parse(query);
        assert.deepEqual(
          [s.id, s.mode, s.choice, s.i],
          [g.id, m.mode, m.choice, pt],
        );
      } else {
        const q = new URLSearchParams(query);
        assert.equal(m.page, "melbourne");
        assert.equal(q.get("slot"), String(pt));
        assert.equal(q.get("date"), m.date);
      }
    }
    assert.throws(() => destination(m, m.frames.length), RangeError);
  }
}
const both = (key) => [0, 1].map((i) => sample(findStory(key), i));
const values = (key) => both(key).map((s) => [s.a, s.b]);
const saved = (key) => both(key).map((s) => Math.round(10 * (s.a - s.b)) / 10);
const impacts = (key) =>
  both("streets-" + key).map((s) => [s.study.changed, s.b]);
assert.deepEqual(values("counts-paris"), [
  [2378, 1243],
  [230, 618],
]);
assert.deepEqual(values("cart-melbourne"), [
  [56, 52],
  [52, 60],
]);
assert.deepEqual(values("streets-nairobi"), [
  [32, 18],
  [18, 30],
]);
assert.deepEqual(impacts("yaounde"), [
  [28, 25],
  [35, 21],
]);
assert.deepEqual(impacts("tokyo"), [
  [13, 31],
  [18, 31],
]);
assert.deepEqual(impacts("newyork"), [
  [15, 33],
  [21, 33],
]);
assert.deepEqual(impacts("paris"), [
  [5, 15],
  [1, 14],
]);
assert.deepEqual(impacts("london"), [
  [2, 16],
  [12, 13],
]);
assert.deepEqual(values("streets-dubai")[1], [28, 5]);
assert.deepEqual(saved("water-rome"), [3.2, 240]);
assert.equal(
  both("water-rome")[1].frames.reduce((n, f) => n + f.inflow, 0),
  0,
);
assert.deepEqual(saved("water-lagos"), [22.4, 202.4]);
assert.deepEqual(
  both("water-lima").map((m) => m.frames[0].opening / 10),
  [76.8, 436.8],
);
assert.deepEqual(
  both("water-vancouver").map((m) => m.frames[0].opening / 10),
  [1.6, 359.2],
);
assert.deepEqual(
  both("water-london").map((m) => m.frames[0].opening / 10),
  [136, 496],
);
assert.deepEqual(saved("water-cairo"), [39.2, 39.2]);
assert.deepEqual(values("courier-paris"), [
  [15, 10],
  [15, 0],
]);
assert.deepEqual(
  both("courier-bangkok").map((m) => m.frames.at(-1).a),
  [10, 22],
);
assert.deepEqual(
  both("courier-seattle").map((m) => m.frames.at(-1).b),
  [9, 0],
);
assert.deepEqual(values("solar-zurich"), [
  [6.6, 0.703],
  [6.6, 0],
]);
assert.deepEqual(values("cinema-jakarta"), [
  [3, 4],
  [1, 0],
]);
assert.equal(both("cinema-singapore")[1].frames[20].rain, 0.2);
assert.equal(series("nairobi", "cinema", 1).up, 56);
for (const id of [
  "mexico",
  "seattle",
  "taipei",
  "buenosaires",
  "paris",
  "dublin",
]) {
  const [a, b] = both("counts-" + id);
  assert(a.a > a.b && b.a < b.b);
}
console.log("City stories", {
  stories: gallery.length,
  cities: 38,
  countriesOrAreas: new Set(gallery.map((r) => r.place.code)).size,
  pairs: gallery.length * 2,
  frames,
});
