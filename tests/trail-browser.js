import assert from "node:assert/strict";
import { browser, page, size, origin, faults } from "./guide-harness.js";
import { ids, places, plan, atlas } from "../trail-model.js";
import { settle } from "../trail-ledger.js";
const url = origin + "/trail.html";
const devices = [
  [320, 690, "en"],
  [390, 844, "ko"],
  [740, 712, "ja"],
  [820, 1180, "ja"],
  [1024, 768, "en"],
  [1366, 768, "ko"],
  [844, 390, "ja"],
];
async function state(p, tag) {
  await p.waitForSelector("body[data-ready=true] #till[aria-busy=false]");
  await size(p, tag);
  const s = await p.evaluate(() => {
    const $ = (sel) => document.querySelector(sel);
    const buttons = (sel) => [...document.querySelectorAll(sel + " button")];
    return {
      config: Object.fromEntries(new URL(location.href).searchParams),
      method: $("#criteria [aria-pressed=true]").dataset.mode,
      number: $("#number").textContent,
      quote: $("#quote").textContent,
      trip: $("#departures [aria-pressed=true]").dataset.tour,
      itinerary: buttons("#itinerary").map(
        (b) => b.querySelector("b").textContent,
      ),
      selected: $("#anchors [aria-pressed=true]").dataset.n,
      title: $("#spotTitle").href,
      account: ["paid", "frozen", "room"].map((id) => $("#" + id).textContent),
      records: buttons("#receipts").map((b) => b.dataset.status),
      over: [
        ...document.querySelectorAll(
          "#clockBar,#legCount,#selection,#mapHint,#readout,#itinerary,#criteria,#mileage,#funds,#summaryBand,#insight,#example,#method[open],#actions,.barLine,#balance,#planner,#review,#study,#dest,#list,#variants,#how,#basis,#sources,#methodNotes,#cities",
        ),
      ]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        .map((e) => e.id || e.className),
    };
  });
  const q = s.config;
  const m = plan(q);
  assert.equal(s.number, m.chosen.count + " / 5", tag);
  assert.equal(s.quote, m.chosen.cost, tag);
  assert.equal(s.trip, q.trip, tag);
  assert.equal(s.selected, q.site, tag);
  assert.equal(s.method, m.config.mode, tag);
  assert.equal(
    s.title,
    "https://www.wikidata.org/wiki/" + places[q.city].sites[+q.site].q,
    tag,
  );
  assert.deepEqual(
    s.itinerary,
    m.chosen.rows[+q.trip - 1].tour.map((n) => places[q.city].sites[n][q.lang]),
    tag,
  );
  const { snapshot, ledger } = await settle(m.config, q.lang);
  assert.deepEqual(
    s.account,
    [snapshot.spent, snapshot.held, snapshot.available],
    tag,
  );
  assert.deepEqual(
    s.records,
    ledger.map((e) => e.status),
    tag,
  );
  assert.deepEqual(s.over, [], tag);
  return q;
}
async function markers(p, id, view, fit = true) {
  const label = id + "/" + view;
  await p
    .locator("#complex")
    .evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await p.waitForSelector(
    '#complex[data-mode="' +
      view +
      '"] ' +
      (view === "map" ? "#traces" : "#town[data-painted]") +
      '[data-city="' +
      id +
      '"]',
  );
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const s = await p.evaluate(() => {
    const box = document.querySelector("#complex").getBoundingClientRect();
    const buttons = [
      ...document.querySelectorAll("#anchors button:not([hidden])"),
    ];
    const problems = [];
    const items = buttons.map((b) => {
      const r = b.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      if (document.elementFromPoint(x, y) !== b)
        problems.push([
          "touch",
          b.dataset.n,
          document.elementFromPoint(x, y)?.id,
        ]);
      if (
        r.left < box.left - 0.5 ||
        r.top < box.top - 0.5 ||
        r.right > box.right + 0.5 ||
        r.bottom > box.bottom + 0.5
      )
        problems.push(["edge", b.dataset.n]);
      if (b.offsetWidth < 24 || b.offsetHeight < 24)
        problems.push(["size", b.dataset.n]);
      return { x, y, w: r.width, n: b.dataset.n };
    });
    items.forEach((a, i) =>
      items.slice(i + 1).forEach((b) => {
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.w + 1)
          problems.push(["intersect", a.n, b.n]);
      }),
    );
    const traces = document.querySelector("#traces");
    return {
      problems,
      total: items.length,
      lines: document.querySelectorAll("#leaders line[visibility=visible]")
        .length,
      map: traces.getBoundingClientRect().width > 0,
      leg: traces.querySelectorAll(".journey-lines path").length,
    };
  });
  if (fit) assert.equal(s.total, 6, label);
  assert.equal(s.lines, s.total, label);
  assert.deepEqual(s.problems, [], label);
  assert.equal(s.map, view === "map", label);
  if (s.map) assert.equal(s.leg, 4, label);
}
try {
  const p = await page({
    viewport: { width: 1366, height: 800 },
    reducedMotion: "reduce",
  });
  await p.goto(url + "?city=kyoto&lang=ko&motion=0");
  const found = new Set();
  for (const i of new Set(ids.map((k) => places[k].region))) {
    await p.selectOption("#zone", String(i));
    const list = await p
      .locator("#cities button")
      .evaluateAll((buttons) => buttons.map((b) => b.dataset.city));
    assert.deepEqual(
      list.sort(),
      ids.filter((k) => places[k].region === i).sort(),
    );
    await p.locator("#cities img").evaluateAll((imgs) =>
      Promise.all(
        imgs.map((img) => {
          img.loading = "eager";
          return img.decode();
        }),
      ),
    );
    list.forEach((k) => found.add(k));
  }
  assert.equal(found.size, ids.length);
  await p.selectOption("#zone", "-1");
  for (const [i, id] of ids.entries()) {
    const [width, height] = devices[i % devices.length];
    await p.setViewportSize({ width, height });
    await p.selectOption("#city", id);
    assert.equal((await state(p, id)).city, id);
    await markers(p, id, "3d");
    await p.tap("#render2d");
    await markers(p, id, "map");
    await p.tap("#anchors button[data-n='2']");
    assert.equal((await state(p, id)).site, "2");
    await p.tap("#four");
    assert.equal((await state(p, id)).extra, String(atlas(id).exact[1]));
    await p.tap("#five");
    assert.equal((await state(p, id)).extra, String(atlas(id).exact[2]));
    await p.tap("#mistake");
    assert.equal((await state(p, id)).issue, "mismatch");
    await p.tap("#render3d");
  }
  await p.close();

  for (const [width, height, lang] of devices) {
    const pp = await page({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    await pp.goto(url + "?city=brisbane&lang=" + lang + "&motion=0");
    assert.equal((await state(pp, width)).city, "brisbane");
    await markers(pp, "brisbane", "3d");
    await pp.tap("#in");
    await pp.tap("#in");
    await markers(pp, "brisbane", "3d", false);
    await pp.tap("#reset");
    await pp.tap("#challenge");
    assert.equal((await state(pp, width)).pool, "1.200");
    assert.equal(await pp.innerText("#number"), "3 / 5");
    await pp.tap("#four");
    assert.equal(await pp.innerText("#number"), "4 / 5");
    await pp.tap("#zero");
    assert.equal(await pp.innerText("#number"), "3 / 5");
    await pp.tap("#five");
    if (width <= 1150) {
      await pp.tap("#quick");
      assert.equal((await state(pp, width)).mode, "near");
      await pp.tap("#quick");
      assert.equal((await state(pp, width)).mode, "share");
    }
    await pp.tap("#render2d");
    await markers(pp, "brisbane", "map");
    await pp.tap("#anchors button[data-n='5']");
    await pp.tap("#bookmark");
    const picked = await state(pp, width);
    assert.equal(picked.pin, "5");
    assert.equal(picked.mode, "pick");
    await pp.tap("#departures [data-tour='3']");
    await pp.tap("#itinerary button:nth-child(3)");
    const middle = await state(pp, width);
    assert.equal(middle.trip, "3");
    assert.equal(middle.at, "200");
    await pp.reload();
    assert.deepEqual(await state(pp, width), middle);
    await pp.tap("#theme");
    await pp.tap("#method summary");
    assert.equal(await pp.locator("#sources a").count(), 7);
    await pp.tap("#cities button[data-city=kyoto]");
    assert.equal((await state(pp, width)).city, "kyoto");
    await pp.tap("#full summary");
    await pp.tap("#list button[data-city=cartagena]");
    assert.equal((await state(pp, width)).city, "cartagena");
    await pp.close();
  }
  const review = await page({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  });
  await review.goto(url + "?city=doha&lang=ko&motion=0#entrances");
  const same = await state(review, "sensitivity");
  assert.equal(await review.isVisible("#alternate"), true);
  assert.match(await review.innerText("#alternate b"), /1,606/);
  assert.match(await review.innerText("#alternate p"), /147/);
  assert.equal(await review.locator("#shiftRows button").count(), 6);
  for (const index of [1, 3, 2]) {
    await review.tap("#testRadius button:nth-child(" + index + ")");
    await review.tap("#shiftRows button:nth-child(" + index + ")");
    assert.equal(
      await review.getAttribute(
        "#shiftRows button:nth-child(" + index + ")",
        "aria-pressed",
      ),
      "true",
    );
    assert.deepEqual(await state(review, "sensitivity " + index), same);
  }
  await review.selectOption("#city", "edinburgh");
  assert.match(await review.innerText("#alternate b"), /1,648/);
  await review.selectOption("#city", "kyoto");
  assert.equal(await review.isVisible("#alternate"), false);
  await review.close();
  const off = await page();
  await off.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : get.call(this, type, ...args);
    };
  });
  await off.goto(
    url +
      "?city=__proto__&trip=99&pool=constructor&pin=-1&mode=toString&lang=ja&issue=wrong",
  );
  const q = await state(off, "fallback");
  assert.equal(q.city, "kyoto");
  assert.equal(q.pool, "1.500");
  assert.equal(q.mode, "share");
  assert.equal(await off.isVisible("#perspective"), false);
  await markers(off, "kyoto", "map");
  await off.close();
  assert.deepEqual(faults, []);
  console.log(
    "24 city tours, 144 landmarks, 3D and coordinate markers, seven viewport sizes, SDK budgets and holds, locale, restore, fallback",
  );
} finally {
  await browser.close();
}
