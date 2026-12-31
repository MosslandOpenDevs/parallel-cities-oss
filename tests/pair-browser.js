import assert from "node:assert/strict";
import { browser, page, origin, faults, size } from "./guide-harness.js";
import { journeys, config, compare } from "../pair-model.js";
import { dates } from "../world-model.js";
const query = (p) => new URL(p.url()).searchParams;
async function check(p, where) {
  await size(p, where);
  const r = await p.evaluate(() => {
    const problems = [
      ...document.querySelectorAll(
        "button,select,nav,.cityStrip,.readout,.performance,.ending,#pairJumps,.strips,.pairTopics,.rollup,.who,.playhead,.transport2,.scale,.monthRow,.railPair,#matrix,#configRight",
      ),
    ]
      .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
      .map((e) => [e.id || e.className, e.clientWidth, e.scrollWidth]);
    const b = (id) => document.getElementById(id).getBoundingClientRect();
    if (b("scrub").right > b("pairJumps").left + 1)
      problems.push(["touch overlap"]);
    return problems;
  });
  assert.deepEqual(r, [], where + " " + JSON.stringify(r));
}
async function sweep(p) {
  await p.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
      return type.includes("webgl") ? null : native.call(this, type, ...opts);
    };
  });
  await p.goto(origin + "/pair.html?route=1&lang=ko");
  await p.waitForSelector(".regionMap svg");
  assert(await p.isDisabled("#viewMode"));
  for (const [i, j] of journeys.entries()) {
    await p.selectOption("#tour", String(i));
    const a = config(query(p)),
      run = compare(a.left, a.right, j.topic, a.choice);
    assert.equal(a.left, j.left);
    assert.equal(a.right, j.right);
    assert.equal(a.d, run.far.d);
    assert.equal(await p.locator(".monthRow button").count(), 56);
    assert.equal(
      await p.locator(".monthRow [data-team='a']").count(),
      run.ahead,
    );
    await check(p, "route " + i);
    await p.tap("#counter");
    const d = dates.indexOf(query(p).get("date"));
    assert(run.days[d].margin * run.far.margin < 0);
    await p.tap("#minGap");
    assert.equal(query(p).get("date"), dates[run.near.d]);
    await p.tap("#maxGap");
    await p.tap("#swap");
    assert.equal(query(p).get("left"), j.right);
    assert.equal(query(p).get("date"), dates[run.far.d]);
    await p.tap("#swap");
    for (const id of ["0", "1", "2"]) {
      await p.selectOption("#capacity", id);
      assert.equal(query(p).get("plan"), id);
      assert.equal(query(p).get("date"), dates[run.far.d]);
    }
  }
}
try {
  const p = await page({ viewport: { width: 390, height: 844 } });
  await sweep(p);
  await p.close();
  console.log(
    "All 18 featured pairs, 54 settings, reversal days and map fallback",
  );
  for (const [width, height, locale] of [
    [320, 660, "en"],
    [390, 844, "ko"],
    [820, 1180, "ja"],
    [1366, 816, "en"],
  ]) {
    const p = await page({ viewport: { width, height }, locale });
    p.setDefaultTimeout(14000);
    await p.goto(
      origin +
        "/guide.html?lang=" +
        locale +
        "&motion=0&story=counts-paris&at=13&side=1",
    );
    await p.tap("#pairStart");
    await p.waitForSelector("#city1 canvas[data-painted]");
    assert.equal(query(p).get("date"), "2025-02-11");
    assert.match(await p.innerText("#city0 .dayTotal"), /4.348/);
    assert.match(await p.innerText("#city1 .dayTotal"), /0.402/);
    await check(p, "first " + width);
    await p.tap("#plain");
    assert.equal(query(p).get("scenario"), "a");
    assert.match(await p.innerText("#city0 .quantity"), /0%/);
    await p.tap("#test");
    assert.match(await p.innerText("#city0 .quantity"), /100%/);
    await p.tap("#in");
    await p.tap("#reset");
    await p.tap("#viewMode");
    assert(await p.isVisible("#city1 .regionMap"));
    await p.tap("#viewMode");
    assert(await p.isVisible("#city0 canvas"));
    const graph = await p.locator("#pairGraph").boundingBox();
    await p.tap("#scrub", {
      position: { x: 10 + (graph.width * 5) / 23, y: 14 },
    });
    assert.equal(query(p).get("hour"), "5");
    await p.locator("#scrub").press("ArrowRight");
    assert.equal(query(p).get("hour"), "6");
    await p.tap("#endHour");
    assert.equal(query(p).get("hour"), "23");
    await p.selectOption("#speed", "4");
    await p.tap("#run");
    await p.waitForFunction(
      () => Number(document.querySelector("#scrub").value) >= 1,
    );
    await p.tap("#run");
    await p.tap("#bestHour");
    assert.equal(query(p).get("hour"), "12");
    await p.tap("#explain");
    await check(p, "table " + width);
    assert.equal(await p.locator("#matrix tbody tr").count(), 48);
    await p.tap("#methods");
    await p.selectOption("#tour", "10");
    assert.match(await p.innerText("#city1 .stamp"), /:30/);
    await p.tap("#theme");
    await check(p, "Mumbai " + width);
    await p.selectOption("#tour", "16");
    await check(p, "cinema " + width);
    await p.tap("#originLink");
    await p.waitForSelector("#pairStart");
    for (const [k, v] of [
      ["story", "counts-paris"],
      ["side", "1"],
      ["at", "13"],
    ])
      assert.equal(query(p).get(k), v);
    await p.tap("#pairStart");
    await p.waitForSelector("#city1 .inspect");
    await p.selectOption("#capacity", "0");
    await p.tap("#city1 .inspect");
    await p.waitForSelector("#startPair");
    assert.equal(query(p).get("city"), "dublin");
    await p.tap("#startPair");
    await p.waitForSelector("#city1 .place");
    assert.equal(query(p).get("left"), "dubai");
    assert.equal(query(p).get("right"), "dublin");
    assert.equal(query(p).get("plan"), "0");
    assert.deepEqual(faults, []);
    console.log("Two scenes, charts and return links", width, locale);
    await p.close();
  }
} finally {
  await browser.close();
}
