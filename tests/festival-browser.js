import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { page, browser, origin, faults, size } from "./guide-harness.js";
import {
  names,
  current,
  seats,
  count,
  profileCSV,
  rangeCSV,
  has,
} from "../festival-model.js";
import { compare, album } from "../festival-ledger.js";
import { tasks } from "../festival-stories.js";
const url = origin + "/festival.html?motion=0";
const state = (p) => current(Object.fromEntries(new URL(p.url()).searchParams));
const settle = async (p) =>
  p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
let sites = 0,
  views = 0,
  payments = 0,
  checks = 0;
async function open(p, city = "medellin") {
  await p.goto(url + "&city=" + city);
  await p.waitForSelector('#ticket[data-ready="' + city + '"]');
}
async function check(p) {
  const s = state(p);
  await size(p, [s.config.city, s.config.mode, s.config.camera].join("/"));
  const a = await p.evaluate(() => {
    const by = (k) => document.getElementById(k);
    const all = (s) => Array.from(document.querySelectorAll(s));
    const data = {
      city: by("stage").dataset.city,
      mode: by("stage").dataset.view,
      lang: document.documentElement.lang,
      task: by("prompt").textContent,
      camera: document.querySelector("[data-seat][aria-pressed=true]").dataset
        .seat,
      selected: Number(
        document.querySelector("#beams [aria-pressed=true]").dataset.light,
      ),
      visible: all("#beams .visible").map((n) => Number(n.dataset.light)),
      lens: all(".numRow .slots").map((n) => n.querySelectorAll(".own").length),
      map: by("navDiscover").href,
      back: by("atlas").href,
      answers: all("#offers small").map((v) => +v.textContent.split("/")[0]),
      chosen: document.querySelector("#offers [aria-pressed=true]").dataset
        .select,
      height: Number(by("elevation").value),
      waiting: by("photo").disabled,
    };
    return data;
  });
  assert.equal(a.city, s.r.city);
  assert.equal(a.mode, s.config.mode);
  assert.equal(a.task, tasks[a.city][["ko", "en", "ja"].indexOf(a.lang)]);
  assert.equal(a.camera, s.config.camera);
  assert.equal(a.selected, s.config.light);
  assert.equal(a.chosen, s.config.choice);
  assert.deepEqual(
    a.answers,
    s.rows.map((v) => v.size),
  );
  assert.deepEqual(a.lens, s.masks.map(count));
  assert.deepEqual(
    a.visible,
    [1, 2, 3, 4, 5, 6, 7].filter((i) => has(s.masks[s.at], i - 1)),
  );
  assert.equal(a.height, s.config.height);
  assert.equal(a.map, a.back);
  const u = new URL(a.back);
  assert.equal(u.searchParams.get("study"), "festival-" + s.r.city);
  assert.equal(u.searchParams.get("lang"), a.lang);
  checks++;
}
async function download(p, selector) {
  const [job] = await Promise.all([
    p.waitForEvent("download"),
    p.tap(selector),
  ]);
  const bytes = await readFile(await job.path());
  await job.delete();
  return bytes;
}
async function phase(p, id) {
  await p.waitForSelector('#receipt[data-phase="' + id + '"]');
  const s = state(p);
  const result = await album(s.config);
  assert.equal(s.config.phase, id);
  assert.equal(result.ok, true);
  const m = result.snapshot;
  for (const key of ["spent", "held", "available"])
    assert.equal(await p.textContent('[data-balance="' + key + '"]'), m[key]);
  assert.equal(
    await p.locator("#confirmed .new,#confirmed .own").count(),
    count(result.paidMask),
  );
  payments++;
}
async function shotCheck(p) {
  const s = state(p);
  const receipt = await album(s.config);
  await p.tap("#photo");
  await p.waitForSelector("#prints[open]");
  const slots = (await p.getAttribute("#postcard", "data-slots"))
    .split(",")
    .map(Number);
  assert.equal(slots.length, 7);
  const mask = receipt.ok ? receipt.paidMask : s.masks[0];
  slots.forEach((v, i) => {
    if (has(mask, i)) {
      assert(v >= 0 && has(s.masks[v], i));
      if (has(s.masks[0], i)) assert.equal(v, 0);
    } else assert.equal(v, -1);
  });
  const bytes = await download(p, "#printSave");
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  assert.equal(bytes.readUInt32BE(16), 1800);
  assert.equal(bytes.readUInt32BE(20), 1200);
  await p.tap("#exitPrint");
}
try {
  const p = await page({ viewport: { width: 1320, height: 831 } });
  await open(p);
  for (const [idx, city] of names.entries()) {
    await p.selectOption("#language", ["ko", "en", "ja"][idx % 3]);
    await p.selectOption("#route", city);
    await p.waitForSelector(
      '#landscape[data-place="' + city + '"][data-painted=true]',
    );
    await settle(p);
    await check(p);
    assert.equal(await p.locator("#labels span").count(), 10, city);
    assert.equal(await p.locator("#lineup [data-city]").count(), 5);
    await p.tap("#eye");
    for (const camera of seats) {
      await p.tap('[data-seat="' + camera + '"]');
      await settle(p);
      await check(p);
      const st = state(p);
      assert.equal(
        await p.locator("#labels .lit").count(),
        count(st.masks[st.at]),
        city + " camera " + camera,
      );
      assert.equal(await p.locator("#labels .hidden-lamp").count(), 0);
      views++;
    }
    await p.tap("#plan");
    await check(p);
    await p.tap("#profile");
    await check(p);
    await p.selectOption("#limit", "300");
    if (state(p).bid.allowed) {
      await p.tap("#getOrder");
      await phase(p, "hold");
      await p.tap('[data-act="missing"]');
      await phase(p, "missing");
      await p.tap('[data-act="replace"]');
      await phase(p, "replace");
      await p.tap('[data-act="repeat"]');
      await phase(p, "repeat");
    }
    sites++;
  }
  await p.selectOption("#route", "cusco");
  await p.selectOption("#limit", "300");
  await p.tap("#getOrder");
  await phase(p, "hold");
  await p.tap('[data-act="missing"]');
  await phase(p, "missing");
  await shotCheck(p);
  await p.tap("#proof");
  const raw = (await download(p, "#download")).toString();
  assert(await compare(state(p).config, raw));
  await p.tap("#exitBill");
  await p.tap('[data-act="replace"]');
  await phase(p, "replace");
  await shotCheck(p);
  assert(!(await compare(state(p).config, raw)));
  await p.tap("#sourceTitle");
  assert.equal(
    (await download(p, "#exportRange")).toString(),
    rangeCSV(state(p)),
  );
  assert.equal(
    (await download(p, "#exportProfile")).toString(),
    profileCSV(state(p)),
  );
  await p.tap("#revise");
  await p.tap("#getOrder");
  await p.tap('[data-act="confirm"]');
  await phase(p, "confirm");
  await p.tap('[data-act="retry"]');
  await phase(p, "retry");
  await p.tap("#theme");
  await phase(p, "retry");
  await p.reload();
  await phase(p, "retry");
  await p.close();
  for (const [width, height] of [
    [320, 683],
    [390, 838],
    [844, 390],
    [768, 1024],
    [820, 1180],
    [1024, 768],
    [1440, 900],
  ]) {
    const v = await page({ viewport: { width, height } });
    await open(v, "nagasaki");
    await v.waitForSelector("#landscape[data-painted=true]");
    await check(v);
    await v.tap("#raise");
    await check(v);
    assert.equal(state(v).config.height, 120);
    assert.equal(count(state(v).masks[0]), 7);
    await v.tap("#profile");
    await check(v);
    await v.tap("#plan");
    await check(v);
    await v.close();
  }
  const v = await page({ viewport: { width: 390, height: 840 } });
  await v.addInitScript(() => {
    window.WebGL2RenderingContext = undefined;
  });
  await open(v);
  await v.waitForSelector('#stage[data-view="plan"]');
  await check(v);
  await v.tap("#placeA");
  await v.focus("#flatMap");
  await v.keyboard.press("ArrowRight");
  await v.keyboard.press("Enter");
  assert.equal(state(v).config.x, 30);
  await v.tap("#controls");
  await v.tap("#restoreA");
  await check(v);
  assert.equal(state(v).config.x, 29);
  await v.close();
  assert.deepEqual(faults, []);
  console.log(JSON.stringify({ sites, views, payments, checks, viewports: 7 }));
} finally {
  await browser.close();
}
