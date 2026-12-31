import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  citiesWithStories as all,
  validPin,
  wrap,
  frame,
  topics,
  filter,
  country,
  regionName,
} from "../discover-model.js";
import { gallery, filterStories } from "../guide-model.js";
import { groupPins, hit } from "../discover-groups.js";
const places = all.map((c) => c.id),
  keys = all.flatMap((c) => c.stories.map((r) => r.id));
assert.equal(new Set(places).size, 200);
assert.equal(new Set(all.map((c) => c.place.code)).size, 115);
assert.equal(keys.length, 267);
assert.equal(new Set(keys).size, keys.length);
assert.deepEqual(
  keys
    .filter(
      (key) =>
        !/^(budget|bike|library|transfer|plaza|trail|observatory|clock|festival)-/.test(
          key,
        ),
    )
    .sort(),
  gallery.map((s) => s.key).sort(),
);
assert.equal(all.filter((c) => c.route).length, 36);
assert.equal(validPin("__proto__"), all[0]);
const areas = new Set();
const themes = Object.keys(topics((a) => a));
for (const c of all) {
  const [x, y] = c.xy;
  assert(
    Number.isFinite(x) &&
      Number.isFinite(y) &&
      Math.abs(x) <= 180 &&
      Math.abs(y) <= 90,
  );
  assert.equal(validPin(c.id), c);
  areas.add(c.place.region);
  for (const [i, l] of ["ko", "en", "ja"].entries()) {
    const place = c.place[l],
      area = regionName(c.place.region, (...list) => list[i]);
    assert(place && area && country(c.place.code, l));
    assert(
      filter(-1, "any", place).some((r) => r.id === c.id),
      place,
    );
  }
  if (c.route) {
    assert.notEqual(c.other.id, c.id);
    const other = validPin(c.other.id);
    assert.equal(other.route, c.route);
    assert.equal(other.other.id, c.id);
  } else assert.equal(c.other, null);
  for (const r of c.stories) {
    assert(themes.includes(r.theme));
    assert.equal(
      filter(c.place.region, r.theme, c.id).find((e) => e.id === c.id)
        .stories[0].id,
      r.id,
    );
    if (r.kind === "festival")
      assert.equal(r.href, "festival.html?city=" + c.id);
    else if (r.kind === "clock")
      assert.equal(r.href, "clocks.html?city=" + c.id);
    else if (r.kind === "observatory")
      assert.equal(r.href, "observatory.html?city=" + c.id);
    else if (r.kind === "trail")
      assert.equal(r.href, "trail.html?city=" + c.id);
    else if (r.kind === "plaza")
      assert.equal(r.href, "plaza.html?city=" + c.id);
    else if (r.kind === "transfer")
      assert.equal(r.href, "transfer.html?city=" + c.id);
    else if (r.kind === "library")
      assert.equal(r.href, "library.html?city=" + c.id);
    else if (r.kind === "bike") assert.equal(r.href, "bike.html?city=" + c.id);
    else if (r.budget) assert.equal(r.href, "budget.html?city=" + r.budget);
    else assert.equal(r.href, "guide.html?story=" + r.id);
    const img = readFileSync(r.image);
    assert(
      img.length > 3000 &&
        img.readUInt16BE() === 0xffd8 &&
        img.readUInt16BE(img.length - 2) === 0xffd9,
    );
  }
}
assert.equal(filter(-1, "festival").length, 30);
assert.equal(filter(-1, "any", "festival heights").length, 30);
assert.equal(filter(-1, "clock").length, 30);
assert.equal(filter(-1, "any", "tzdb").length, 30);
assert.equal(filter(-1, "observatory").length, 30);
assert.equal(filter(-1, "any", "NO₂").length, 30);
assert.equal(filter(-1, "plaza").length, 36);
assert.equal(areas.size, 6);
assert.equal(
  [...areas].reduce((n, i) => n + filter(i).length, 0),
  200,
);
assert.equal(
  themes.reduce(
    (n, i) => n + filter(-1, i).flatMap((c) => c.stories).length,
    0,
  ),
  267,
);
const placesFor = (term) => filter(-1, "any", term).map((r) => r.id);
for (const [term, ids] of [
  ["메데인 빛 축제", ["medellin"]],
  ["Medellin terrain", ["medellin"]],
  ["長崎 地形", ["nagasaki"]],
  ["시차 아피아", ["apia"]],
  ["Almaty IANA", ["almaty"]],
  ["コロンボ 時差", ["colombo"]],
  ["대기 빌바오", ["bilbao"]],
  ["Milan EEA", ["milan"]],
  ["タリン 観測", ["tallinn"]],
  ["로마", ["rome"]],
  ["ニューヨーク 予算", ["newyork"]],
  ["뉴욕 예산", ["newyork"]],
  [
    "MossCoin",
    all
      .filter((c) =>
        c.stories.some((s) =>
          [
            "transfer",
            "trail",
            "observatory",
            "clock",
            "festival",
            "cart",
            "bike",
          ].includes(s.kind),
        ),
      )
      .map((c) => c.id),
  ],
  [
    "MOC",
    all
      .filter((c) =>
        c.stories.some((s) =>
          [
            "transfer",
            "trail",
            "observatory",
            "clock",
            "festival",
            "cart",
            "bike",
          ].includes(s.kind),
        ),
      )
      .map((c) => c.id),
  ],
  [
    "US",
    [
      "seattle",
      "newyork",
      "losangeles",
      "detroit",
      "chicago",
      "washington",
      "sanfrancisco",
      "honolulu",
      "phoenix",
    ],
  ],
  [
    "United States",
    [
      "seattle",
      "newyork",
      "losangeles",
      "detroit",
      "chicago",
      "washington",
      "sanfrancisco",
      "honolulu",
      "phoenix",
    ],
  ],
  ["JP", ["tokyo", "osaka", "kyoto", "nagasaki"]],
  ["청수사 교토", ["kyoto"]],
  ["기요미즈데라", ["kyoto"]],
  ["야사카", ["kyoto"]],
  ["清水寺", ["kyoto"]],
  ["京都 名所", ["kyoto"]],
  ["kyoto MOC", ["kyoto"]],
  ["가게 브리즈번", ["brisbane"]],
  ["Prado", ["madrid"]],
  ["ヤウンデ", ["yaounde"]],
  ["Omastadi", ["helsinki"]],
  ["Yaounde", ["yaounde"]],
  ["스웨덴", ["stockholm"]],
  ["키갈리 인구", ["kigali"]],
  ["WorldPop Prague", ["prague"]],
  ["図書館 ボゴタ", ["bogota"]],
  ["Estonia library", ["tallinn"]],
  ["싱가포르 영화", ["singapore"]],
  ["버스 디트로이트", ["detroit"]],
  ["가판대 상파울루", ["saopaulo"]],
  ["Singapore market square", ["singapore"]],
  ["広場 大阪", ["osaka"]],
  ["Belfast wait", ["belfast"]],
  ["プラハ 乗り換え", ["prague"]],
  ["France bus", ["grenoble", "bordeaux", "nantes", "rennes"]],
  ["Paris budget", ["paris"]],
  ["파리 예산 환승", []],
]) {
  assert.deepEqual(placesFor(term), ids, term);
  const expected = filter(-1, "any", term)
    .flatMap((c) =>
      c.stories
        .filter(
          (r) =>
            !r.budget &&
            ![
              "bike",
              "library",
              "transfer",
              "plaza",
              "trail",
              "observatory",
              "clock",
              "festival",
            ].includes(r.kind),
        )
        .map((r) => r.id),
    )
    .sort();
  assert.deepEqual(
    filterStories("", -1, term)
      .map((s) => s.key)
      .sort(),
    expected,
    term,
  );
}
assert.equal(filter(-1, "budget").length, 3);
assert.equal(filter(-1, "any", "Paris budget")[0].stories.length, 1);
for (const a of all)
  for (const b of all) {
    const start = [...a.xy, 2.57],
      end = [...b.xy, 0.61];
    const mid = frame(start, end, 0.5),
      target = frame(start, end, 1);
    assert.deepEqual(frame(start, end, 0), start);
    assert(Math.abs(mid[0] - start[0]) <= 90);
    assert(Math.abs(wrap(target[0] - end[0])) < 1e-7);
    assert(Math.abs(target[1] - end[1]) < 1e-7);
    assert(Math.abs(target[2] - end[2]) < 1e-7);
  }
console.log(
  "200 cities, 115 countries and areas, 267 cases, 40,000 camera paths, 3 languages",
);

for (const radius of [21, 25]) {
  const pts = all.map((c) => ({ id: c.id, x: c.xy[0], y: c.xy[1] }));
  for (const active of places) {
    const view = groupPins(pts, active, radius);
    assert.equal(view[0].id, active);
    assert.deepEqual(view.flatMap((p) => p.members).sort(), [...places].sort());
    for (const p of view) {
      assert.equal(hit(view, p.x, p.y, true).id, p.id);
      for (const id of p.members) {
        const q = pts.find((v) => v.id === id);
        assert(Math.hypot(q.x - p.x, q.y - p.y) < radius);
      }
    }
  }
}
assert.deepEqual(groupPins([], null, 25), []);
assert.equal(hit([], 10, 10, true), null);
