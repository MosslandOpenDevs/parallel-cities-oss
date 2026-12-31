import assert from "node:assert/strict";
import { page, browser, origin, faults, size } from "./guide-harness.js";
import {
  compare,
  cities,
  clock,
  seriesCSV,
  includes,
} from "../observatory-model.js";
import { readFile } from "node:fs/promises";
import { check, receipts } from "../observatory-ledger.js";
import { questions } from "../observatory-questions.js";

const link = origin + "/observatory.html?motion=0";
let views = 0,
  reports = 0;
const params = (p) => Object.fromEntries(new URL(p.url()).searchParams);
const text = (p, id) => p.locator("#" + id).innerText();
async function visit(p, suffix = "") {
  await p.goto(link + suffix);
  await p.waitForSelector("#lab[data-ready]");
}
async function inspect(p, expected) {
  await size(p, expected);
  views++;
  const query = params(p),
    m = compare(query),
    at = Number(query.at);
  const values = await p.evaluate(() => {
    const nodes = (q) => [...document.querySelectorAll(q)];
    return {
      time: document.querySelector("#time").textContent,
      figures: nodes("#counts b").map((e) => Number(e.textContent)),
      values: nodes("#strategies button").map((b) => [
        b.dataset.goal,
        ...nodes('[data-goal="' + b.dataset.goal + '"] span').map((e) =>
          Number(e.textContent),
        ),
      ]),
      active: nodes("#feeds button").map((e) => e.dataset.state),
      current: nodes("#ticks [aria-pressed=true]").map((e) =>
        Number(e.dataset.tick),
      ),
      flow: nodes(
        "#step,#billLine,#readout,#cameraRow,#motion,#targetHead,#traceLegend,#valueGap,.chartHead,.obTools,.sideTag,.grid,.shiftHead,.introBar,.selectionBar,#identifiers,.tagPoint,#cost,.chain,.hours",
      )
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
        .map((e) => [e.id || e.className, e.scrollWidth, e.clientWidth]),
    };
  });
  assert.deepEqual(
    values.flow,
    [],
    expected + " " + JSON.stringify(values.flow),
  );
  assert.equal(values.time, clock(at % 24));
  assert.deepEqual(values.current, [at % 24]);
  assert.deepEqual(values.figures, [m.r.records, m.r.reach, m.r.pair]);
  assert.deepEqual(
    values.active,
    m.frames[at].providers.map((v) =>
      !v.active ? "empty" : v.chosen ? "yes" : "off",
    ),
  );
  for (const [goal, ...nums] of values.values) {
    const r = goal === "manual" ? m.r : m.options[goal];
    assert.deepEqual(nums, [r.records, r.reach, r.pair]);
  }
  assert.equal(
    await text(p, "title"),
    questions[query.city][["ko", "en", "ja"].indexOf(query.lang)],
  );
}
async function save(p, id) {
  const got = p.waitForEvent("download");
  await p.click("#" + id);
  const dl = await got;
  const contents = await readFile(await dl.path(), "utf8");
  await dl.delete();
  return contents.replace(/^\ufeff/, "");
}
async function book(p, state, paid, held) {
  await p.waitForSelector('#paymentDetails[data-ready="' + state + '"]');
  const q = params(p),
    r = await receipts(q, state, Number(q.slot));
  const policy = JSON.parse(await save(p, "policy")),
    log = await save(p, "journal"),
    docs = JSON.parse(await save(p, "claims"));
  const audit = await check(q, state, Number(q.slot), policy, log);
  assert(audit.ok);
  assert.deepEqual(docs, r.proofs);
  assert.equal(audit.snapshot.spent, paid);
  assert.equal(audit.snapshot.held, held);
  assert.equal(Number(q.slot), r.focus);
  reports += docs.length;
  await inspect(p, state);
}
function independentRange(m) {
  let biggest = -1,
    n = -1;
  for (let h = 0; h < 696; h++) {
    const nums = m.source
      .map((d) => (d.flags[h] === "1" && d.values[h] >= 0 ? d.values[h] : null))
      .filter((v) => v !== null);
    const diff = Math.max(...nums) - Math.min(...nums);
    if (nums.length >= 2 && diff > biggest) {
      biggest = diff;
      n = h;
    }
  }
  return n;
}
try {
  const p = await page({ viewport: { width: 1366, height: 768 } });
  await visit(p, "&city=bilbao&lang=ko");
  await p.waitForSelector("#screen[data-painted]");
  for (const [mask, at] of [
    [76, 7],
    [84, 8],
    [84, 325],
    [86, 325],
  ]) {
    const r = params(p);
    assert.equal(Number(r.mask), mask);
    assert.equal(Number(r.at), at);
    await inspect(p, "bilbao " + mask);
    await p.click("#advance");
  }
  assert.equal(params(p).slot, "1");
  await book(p, "wrong", "0.300", "0.100");
  await p.click("#restored");
  await book(p, "restored", "0.400", "0.000");
  await p.click("#normal");
  await book(p, "normal", "0.400", "0.000");
  await p.click("#tabMonth");
  assert.equal(await save(p, "csv"), seriesCSV(params(p)));
  await p.click("#tabCities");
  assert.equal(await p.locator("[data-visit]").count(), 30);
  await p.click("#onlyChanged");
  assert.equal(await p.locator("[data-visit]").count(), 14);
  await p.click("[data-visit=aarhus]");
  await p.click("#tabMonth");
  assert.equal(await p.locator("[data-day]").count(), 29);
  await p.click("#nextEmpty");
  assert.equal(
    await p.locator("#readState").getAttribute("data-quality"),
    "empty",
  );
  await p.click("#sheet");
  await p.click("#tabChoose");
  for (const [j, city] of cities.entries()) {
    const lang = ["ko", "en", "ja"][j % 3];
    await p.selectOption("#language", lang);
    await p.selectOption("#area", city);
    await p.selectOption("#cap", "3");
    const m = compare({ city });
    await p.click('[data-goal="records"]');
    await inspect(p, city);
    await p.click("#trace");
    await p.click("#maxGap");
    const n = independentRange(m);
    assert.equal(params(p).at, String(n));
    assert.equal(
      await p.locator("#advance").getAttribute("data-action"),
      "assign",
    );
    assert.equal(
      await p.locator("#curve [data-curve]").count(),
      m.source.length,
    );
    assert.equal(
      await p.locator("#cursor g").count(),
      m.frames[n].providers.filter(
        (v) => v.active && v.flag === "1" && v.value >= 0,
      ).length,
    );
    await inspect(p, city + " range");
    await p.click("#advance");
    assert.equal(params(p).n, "2");
    assert.equal(params(p).target, "manual");
    assert.equal(compare(params(p)).frames[n].covered, 2);
    await p.click("#sheet");
    await inspect(p, city + " pair");
    await p.selectOption("#cap", String(m.capacity));
    await p.click("#recommended");
    assert.equal(compare(params(p)).r.gaps, m.full.gaps);
    await inspect(p, city + " all");
    await p.click("#clear");
    await p.click("#tabPayments");
    await p.waitForSelector("#paymentDetails[data-ready=blank]");
    assert(await p.isDisabled("#journal"));
    await p.click("#tabChoose");
    await p.click('[data-slot="1"]');
    assert(includes(compare(params(p)).r.mask, 1));
    await p.click("#tabSources");
    await inspect(p, city + " source");
    await p.click("#tabChoose");
    if (j % 5 === 0) await p.click("#theme");
  }
  await p.close();
  for (const [width, height, lang] of [
    [320, 680, "en"],
    [350, 720, "ko"],
    [360, 742, "ja"],
    [390, 844, "ko"],
    [430, 900, "en"],
    [740, 720, "ja"],
    [768, 1024, "en"],
    [820, 1180, "ko"],
    [844, 390, "ja"],
    [1024, 768, "en"],
    [1440, 900, "ja"],
  ]) {
    const q = await page({ viewport: { width, height }, locale: lang });
    await visit(
      q,
      "&lang=" + lang + "&city=reykjavik&example=range&view=chart",
    );
    await q.waitForSelector("#cursor");
    assert.equal(params(q).at, "201");
    await inspect(q, width + " range");
    await q.tap("#advance");
    await q.waitForSelector("#screen[data-painted]");
    await inspect(q, width + " assigned");
    await q.tap("#advance");
    await q.waitForSelector("#paymentDetails[data-ready=wrong]");
    await q.tap("#restored");
    await q.waitForSelector("#paymentDetails[data-ready=restored]");
    await inspect(q, width + " paid");
    for (const name of ["Choose", "Month", "Cities", "Sources"]) {
      await q.tap("#tab" + name);
      await inspect(q, width + " " + name);
    }
    await q.tap('[data-source="0"]');
    await inspect(q, width + " detail");
    await q.keyboard.press("Escape");
    await q.tap("#sheet");
    await inspect(q, width + " sheet");
    await q.close();
  }
  const z = await page({ viewport: { width: 375, height: 740 } });
  await z.addInitScript(() => {
    const base = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (x, ...args) {
      return x === "webgl2" ? null : base.call(this, x, ...args);
    };
  });
  await visit(
    z,
    "&city=constructor&target=__proto__&mask=3&n=-8&at=696&lang=ko&slot=9&tab=payments",
  );
  assert.equal(params(z).city, "bilbao");
  assert.equal(params(z).at, "7");
  assert.equal(params(z).n, "3");
  assert(await z.isDisabled("#garage"));
  assert.equal(await z.locator("#room").getAttribute("data-mode"), "2d");
  await z.click("[data-stamp='6'] >> nth=0");
  await z.click("#trace");
  await z.click("#maxGap");
  await inspect(z, "fallback");
  await z.close();
  assert.deepEqual(faults, []);
  console.log(
    "30 city contrasts, " +
      views +
      " layouts, 3 journals, " +
      reports +
      " checked reports, 3 languages and WebGL fallback",
  );
} finally {
  await browser.close();
}
