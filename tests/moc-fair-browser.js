import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { page, origin, browser, faults, size } from "./guide-harness.js";
import { fair, plans, names, exposure } from "../moc-fair-model.js";
import { matchFile, runBook } from "../moc-fair-ledger.js";
import { tasks } from "../festival-stories.js";
const url = origin + "/moc-fair.html?motion=0";
const config = (p) => fair(Object.fromEntries(new URL(p.url()).searchParams));
const wait = async (p, phase) =>
  p.waitForFunction(
    (phase) =>
      document.querySelector("#fair").dataset.step === phase &&
      !document.querySelector("#orderBox").hasAttribute("aria-busy"),
    phase,
  );
const open = async (p, query = "") => {
  await p.goto(url + query);
  await p.waitForSelector("body[data-ready]");
};
let checked = 0,
  proofs = 0,
  models = 0;
async function validate(p) {
  await size(p, "fair " + p.url());
  const s = config(p),
    c = s.config;
  const record = c.step === "draft" ? null : await runBook(c);
  const data = await p.evaluate(() => {
    const el = (id) => document.getElementById(id);
    return {
      city: el("fair").dataset.city,
      full: el("fair").dataset.solved === "true",
      price: el("quoteNums").querySelector("b").textContent,
      focus: document.querySelector("#lenses [aria-pressed=true]").dataset
        .focus,
      score: Number(el("fair").dataset.score),
      title: document.querySelector("#postcards h3").textContent,
      cards: el("cityTiles").querySelectorAll("button").length,
      lang: document.documentElement.lang,
      phase: el("fair").dataset.step,
      count: el("evidence").querySelectorAll("button").length,
      mode: el("viewBox").dataset.mode,
      text: el("finding").textContent,
      next: el("mainAction").dataset.action,
    };
  });
  assert.equal(data.city, c.city);
  assert.equal(data.cards, 3);
  assert.equal(data.focus, c.focus);
  assert.equal(data.phase, c.step);
  assert.equal(data.mode, c.view === "flat" ? "flat" : "3d");
  assert.equal(
    data.title,
    tasks[c.city][["ko", "en", "ja"].indexOf(data.lang)],
  );
  assert.equal(data.score, record ? record.score : s.bid.score);
  assert.equal(data.full, s.solved);
  assert.equal(
    data.price,
    record ? record.totals.spent : (s.bid.total / 1000).toFixed(3),
  );
  if (record) assert.equal(data.count, record.blocked.length);
  assert.ok(data.text.length > 2);
  checked++;
  return data.next;
}
let scenes = 0;
async function tour(p, mode) {
  const before = config(p).config;
  await p.tap("#showMe");
  await p.waitForSelector('#walkthrough[open][data-frame="0"]');
  assert.equal(await p.getAttribute("#walkthrough", "data-mode"), mode);
  assert.equal(await p.getAttribute("#roll", "data-status"), "paused");
  const first = await p.locator("#tourPoint").textContent();
  assert.ok(first.length > 3);
  assert.equal(await p.getAttribute("#walkthrough", "data-city"), before.city);
  for (let i = 0; i < 8; i++) {
    if (i) await p.tap("#nextBeat");
    assert.equal(await p.getAttribute("#walkthrough", "data-frame"), String(i));
    assert.ok((await p.locator("#tourCount").textContent()).includes("MOC"));
    assert.ok(
      await p.evaluate(() => {
        const d = document.getElementById("walkthrough");
        return (
          d.scrollHeight <= d.clientHeight + 2 &&
          d.scrollWidth <= d.clientWidth + 2
        );
      }),
    );
    scenes++;
  }
  await p.locator("#scrub").fill("32000");
  assert.equal(await p.getAttribute("#roll", "data-status"), "complete");
  await p.tap("#roll");
  await p.waitForSelector('#walkthrough[data-frame="0"]');
  assert.equal(await p.getAttribute("#roll", "data-status"), "playing");
  await p.tap("#roll");
  assert.equal(await p.getAttribute("#roll", "data-status"), "paused");
  await p.tap("#newStop");
  await p.waitForSelector(
    '#walkthrough[open][data-frame="0"]:not([aria-busy])',
  );
  assert.notEqual(
    await p.getAttribute("#walkthrough", "data-city"),
    before.city,
  );
  await p.tap("#closeTour");
  await p.waitForSelector("#walkthrough", { state: "hidden" });
  assert.deepEqual(config(p).config, before);
  await validate(p);
}
async function download(p, el) {
  const [r] = await Promise.all([p.waitForEvent("download"), p.tap(el)]);
  const data = await readFile(await r.path(), "utf8");
  await r.delete();
  return data;
}
async function receipt(p) {
  const c = config(p).config;
  await p.tap(c.step === "replay" ? "#alternative" : "#receipt");
  await p.waitForSelector("#bookPane[open]");
  const a = await download(p, "#proofSave");
  assert.ok(await matchFile(c, a));
  for (const value of [a, a.replace('"exhibition"', '"other"')]) {
    await p.setInputFiles("#proofOpen", {
      name: "order.json",
      mimeType: "application/json",
      buffer: Buffer.from(value),
    });
    await p.waitForFunction(
      (v) => document.querySelector("#proofResult").dataset.pass === v,
      String(value === a),
    );
  }
  await p.tap("#exitBook");
  proofs++;
}
try {
  const p = await page({ viewport: { width: 1440, height: 880 } });
  await open(p);
  assert.equal(await validate(p), "fit");
  await p.waitForSelector('#showcase[data-painted="true"]');
  await p.tap("#mainAction");
  assert.equal(await validate(p), "hold");
  await p.tap("#mainAction");
  await wait(p, "held");
  assert.equal(await validate(p), "inspect");
  await p.tap("#mainAction");
  await wait(p, "inspect");
  assert.equal(await validate(p), "fixed");
  for (const i of [2, 0, 1]) {
    await p.tap('[data-correct="' + i + '"]');
    await wait(p, i === 1 ? "fixed" : "inspect");
    await validate(p);
  }
  await p.tap("#mainAction");
  await wait(p, "replay");
  await validate(p);
  await receipt(p);
  await p.tap("#mainAction");
  await wait(p, "draft");
  assert.equal(config(p).f.city, "cusco");
  for (const lens of ["clock", "power", "photo", "record", "wide"]) {
    await p.tap('#lenses [data-focus="' + lens + '"]');
    await validate(p);
  }
  await p.tap("#mode2");
  await p.tap('#plan [data-focus="power"]');
  assert.equal(config(p).config.focus, "power");
  await tour(p, "flat");
  await p.tap("#mode3");
  await p.tap("#roomList");
  await size(p, "finder");
  assert.equal(await p.locator("#destinations button").count(), 30);
  assert.equal(await download(p, "#listCSV"), exposure(fair()));
  await p.fill("#lookUp", "Medellin");
  assert.equal(await p.locator("#destinations button").count(), 1);
  await p.fill("#lookUp", "アピア");
  await p.tap('[data-room="cusco"]');
  await p.tap("#moreDates");
  assert.equal(await p.locator("#monthly button").count(), 44);
  const csv = await download(p, "#dailyCSV");
  assert.equal(csv.trim().split("\r\n").length, 45);
  await p.tap('[data-day="2025-05-18"]');
  await p.tap("#useDay");
  assert.equal(config(p).minimum, 1092);
  await p.selectOption("#maxPay", "1200");
  assert.equal(config(p).best.score, 3);
  await p.tap("#moreDates");
  await p.tap('[data-day="2025-02-16"]');
  await p.tap("#useDay");
  assert.equal(config(p).minimum, null);
  await p.tap("#moreDates");
  await p.tap("#restoreDay");
  await p.tap("#useDay");
  assert.equal(config(p).config.date, config(p).f.date);
  await p.selectOption("#mistakes", "none");
  await p.tap("#mainAction");
  await p.tap("#mainAction");
  await wait(p, "held");
  await p.tap("#mainAction");
  await wait(p, "fixed");
  await validate(p);
  await p.tap("#retry");
  await p.selectOption("#maxPay", "1000");
  await p.tap("#startAgain");
  for (const v of plans) {
    await p.tap('[data-set="' + v + '"]');
    assert.equal(config(p).config.set, v);
    await validate(p);
  }
  await p.tap('[data-card="0"]');
  await p.fill("#volume", "0");
  assert.equal(config(p).bid.total, 300);
  await p.tap('[data-set="A"]');
  assert.equal(config(p).bid.issue, "empty");
  await validate(p);
  await tour(p, "studio");
  await p.close();
  const widths = [
    [390, 844, "ko"],
    [820, 1180, "ja"],
    [1366, 768, "en"],
  ];
  for (const [w, h, l] of widths) {
    const p = await page({ viewport: { width: w, height: h }, locale: l });
    await open(p, "&lang=" + l);
    for (const [index, city] of names.entries()) {
      if (index) await p.tap("#nextRoom");
      await p.waitForFunction(
        (id) => document.querySelector("#showcase").dataset.city === id,
        city,
      );
      let key = await validate(p);
      assert.equal(config(p).f.city, city);
      if (key === "fit") {
        await p.tap("#mainAction");
        key = await validate(p);
      }
      assert.equal(key, "hold");
      assert.equal(config(p).solved, true);
      if (index % 5 === 0 || process.argv.includes("--all")) {
        await p.tap("#mainAction");
        await wait(p, "held");
        await validate(p);
        await p.tap("#mainAction");
        await wait(p, "inspect");
        await validate(p);
        await p.tap("#mainAction");
        await wait(p, "fixed");
        await validate(p);
        await p.tap("#mainAction");
        await wait(p, "replay");
        await validate(p);
        if (index === 0) await receipt(p);
      }
      if (index % 4 === 1) {
        await p.tap("#theme");
        await validate(p);
      }
      if (index === 0) await tour(p, "studio");
      models++;
    }
    await p.close();
  }
  const p2 = await page({ viewport: { width: 320, height: 648 } });
  await p2.addInitScript(() => {
    const old = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (v, ...p) {
      return v === "webgl2" ? null : old.call(this, v, ...p);
    };
  });
  await open(p2, "&city=cusco&set=BC&step=inspect");
  assert.ok(await p2.isDisabled("#mode3"));
  assert.ok(await p2.isVisible("#plan"));
  assert.equal(await p2.locator("#plan .missing").count(), 1);
  assert.match(await p2.innerText("#plan .disputed"), /123 ≠ 133 Wh/);
  await validate(p2);
  await tour(p2, "flat");
  await open(p2, "&tour=1&lang=ko&city=cusco");
  await p2.waitForSelector(
    '#walkthrough[open][data-city="cusco"][data-frame="0"]',
  );
  await p2.tap("#tryThis");
  await wait(p2, "draft");
  assert.equal(config(p2).config.fault, "clock");
  assert.equal(config(p2).config.limit, 1000);
  assert.equal(new URL(p2.url()).searchParams.has("tour"), false);
  await p2.close();
  assert.deepEqual(faults, []);
  console.log(JSON.stringify({ checked, proofs, models, scenes }));
} finally {
  await browser.close();
}
