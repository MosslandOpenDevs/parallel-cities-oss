import assert from "node:assert/strict";
import { page, browser, origin, faults, size } from "./guide-harness.js";
import {
  compare,
  cities,
  settings,
  compareDays,
  methods,
  money,
} from "../moc-depot-model.js";
import { reconcile } from "../moc-depot-ledger.js";
import { readFile } from "node:fs/promises";
const url = origin + "/moc-depot.html?motion=0";
let layouts = 0,
  citiesChecked = 0;
async function check(p, tag) {
  await size(p, tag);
  const actual = await p.evaluate(() => {
    const id = (k) => document.getElementById(k).textContent;
    const controls = Array.from(document.querySelectorAll("#rules button")).map(
      (b) => [
        b.dataset.method,
        ...[...b.children].slice(1).map((x) => x.textContent),
      ],
    );
    return [id("aCharge"), id("bCharge"), controls];
  });
  const m = compare(Object.fromEntries(new URL(p.url()).searchParams));
  if (new URL(p.url()).searchParams.get("at") === "180")
    assert.deepEqual(
      actual.slice(0, 2),
      m.selected.stored.map((n) => n + " / 300 Wh"),
      tag,
    );
  assert.deepEqual(
    actual[2],
    methods.map((k) => [
      k,
      m.scenarios[k].complete + " / 2",
      money(m.scenarios[k].committed),
    ]),
    tag,
  );
  layouts++;
}
async function download(p, sel) {
  const ready = p.waitForEvent("download");
  await p.click(sel);
  const file = await ready;
  const body = await readFile(await file.path(), "utf8");
  await file.delete();
  return body;
}
async function replay(p, amount) {
  await p.waitForSelector("#ledger[data-replay=ok]");
  assert.equal(await p.innerText("#sums>div:nth-child(3) b"), amount + " MOC");
  const policy = JSON.parse(await download(p, "#savePolicy"));
  const journal = await download(p, "#saveLog");
  const c = settings(Object.fromEntries(new URL(p.url()).searchParams));
  const r = await reconcile(c, policy, journal);
  assert.equal(r.ok, true);
  assert.equal(r.snapshot.held, amount);
}
try {
  for (const [width, height, lang] of [
    [1366, 768, "ko"],
    [390, 844, "en"],
    [820, 1180, "ja"],
    [320, 690, "ko"],
    [740, 860, "ja"],
    [1024, 768, "en"],
    [844, 390, "en"],
  ]) {
    const p = await page({ viewport: { width, height } });
    await p.goto(url + "&lang=" + lang);
    await p.waitForSelector("#robots[data-painted]");
    await check(p, "opening " + width);
    assert.match(await p.innerText("#reason"), /0\.300/);
    await p.tap("#tryNext");
    assert.equal(await p.inputValue("#city"), "auckland");
    assert.equal(await p.innerText("#aCharge"), "297 / 300 Wh");
    await p.tap("#tryNext");
    assert.equal(await p.inputValue("#margin"), "3");
    await check(p, "buffer " + width);
    await p.tap("#less");
    assert.match(await p.innerText("#reason"), /1 Wh/);
    await p.tap("#more");
    assert.match(await p.innerText("#aCharge"), /^300 /);
    await p.tap("#toOrders");
    await p.tap("#billOver");
    await p.waitForSelector("#ledger[data-replay=ok]");
    assert.equal(await p.innerText("#sums .alert b"), "0.032 MOC");
    if (width === 1366) await replay(p, "0.032");
    await p.tap("[data-order=courier-1] summary");
    await check(p, "alert " + width);
    await p.tap("#billFixed");
    await p.waitForSelector("#ledger[data-replay=ok]");
    if (width === 1366) await replay(p, "0.000");
    assert.equal(await p.innerText("#sums>div:nth-child(2) b"), "1.072 MOC");
    await p.tap("#billOk");
    await p.tap("#tabHistory");
    await p.tap("#clearMargin");
    await p.tap("#onlyBoth");
    assert.equal(
      await p.locator(".day:visible").count(),
      compareDays({ city: "auckland" }).both,
    );
    await check(p, "filtered " + width);
    await p.tap("#onlyBoth");
    assert.equal(await p.locator(".day:visible").count(), 44);
    await p.tap('.day[data-date="2025-02-12"]');
    await check(p, "date " + width);
    await p.tap("#tabCities");
    assert.equal(await p.locator("#cityRows button").count(), 36);
    if (width === 390)
      assert.equal(
        (await download(p, "#saveMatrix")).trim().split("\n").length,
        396,
      );
    await p.tap("[data-pick=osaka]");
    await check(p, "city " + width);
    await p.tap("#tabEnergy");
    await p.tap("#rawTitle");
    await p.tap("#diagram");
    await p.tap('[data-minute="60"]');
    assert.equal(await p.textContent("#clock"), "08:00");
    await p.tap("#theme");
    await p.selectOption("#language", lang === "ko" ? "ja" : "ko");
    await check(p, "translated " + width);
    await p.tap("#change");
    await p.selectOption("#start", "15");
    await p.selectOption("#budget", "0.600");
    await check(p, "settings " + width);
    await p.tap("#apply");
    assert.equal(await p.innerText("#clock"), "18:00");
    await p.tap('[data-method="guard"]');
    await p.tap("#change");
    await p.tap("[data-example=singapore]");
    assert.equal(await p.inputValue("#city"), "singapore");
    assert.equal(await p.inputValue("#margin"), "0");
    await p.tap("#garage3d");
    await p.waitForSelector("#robots[data-city=singapore]");
    await check(p, "Singapore " + width);
    await p.close();
  }
  const p = await page({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name.startsWith("webgl") ? null : get.call(this, name, ...args);
    };
  });
  await p.goto(
    url + "&budget=oops&margin=-20&city=oops&at=-1&tab=abc&method=oops&fee=0.8",
  );
  await p.waitForSelector('#scene[data-mode="2d"]');
  assert.equal(await p.inputValue("#city"), "mexico");
  assert.equal(await p.inputValue("#margin"), "0");
  assert.equal(await p.isDisabled("#garage3d"), true);
  const all = cities.map((c) => c.id);
  for (const id of all) {
    await p.selectOption("#city", id);
    for (const method of methods) {
      await p.click('[data-method="' + method + '"]');
      await check(p, id + method);
    }
    citiesChecked++;
  }
  await p.close();
  assert.deepEqual(faults, []);
  console.log("Depot routes, fallback, policy receipts and history", {
    layouts,
    citiesChecked,
  });
} finally {
  await browser.close();
}
