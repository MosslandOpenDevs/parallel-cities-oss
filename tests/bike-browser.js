import assert from "node:assert/strict";
import { browser, page, size, origin, faults } from "./guide-harness.js";
import { parse, cityCodes, contrast, stationNames } from "../bike-model.js";
const base = origin + "/bike.html";
const query = (p) => new URL(p.url()).searchParams;
async function check(p, label) {
  await size(p, label);
  const bad = await p.evaluate(() => {
    const inner =
      "button,select,#labels,#locate,#rackList,#film,#set,#rackList .inventory,#days,.switchLine,.stationNote,.score,#verdict,#dispatch,#fields,#advice,.clockLine,#sensitivity,.zoom,#modelBadge";
    return [...document.querySelectorAll(inner)]
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
      .map((e) => [e.className || e.id, e.scrollWidth, e.clientWidth]);
  });
  assert.deepEqual(bad, [], label + JSON.stringify(bad));
  const state = parse(query(p)),
    r = contrast(state);
  const moved = query(p).get("base") !== "1",
    actual = moved ? r.plan : r.base;
  const values = actual.frames[state.at].values;
  for (const [i, num] of (
    await p.locator("#rackList strong").allTextContents()
  ).entries())
    assert.equal(num, values[i].stock + " / " + state.cap);
  if (await p.isVisible("#plan"))
    assert.equal(
      await p.locator("#plan .filled").count(),
      values.reduce((s, a) => s + a.stock, 0),
    );
  assert.equal(await p.locator("#rackList [aria-pressed=true]").count(), 1);
  assert(
    (await p.innerText("#station")).includes(
      stationNames(state.city)[state.focus].replace(/\s+/g, " "),
    ),
  );
  assert.equal(await p.locator("#days button").count(), 21);
  assert.equal(await p.inputValue("#moment"), String(state.at));
  assert.equal(await p.inputValue("#aug"), String(state.day));
}
async function fallback() {
  const p = await page();
  await p.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...args) {
      return k.includes("webgl") ? null : native.call(this, k, ...args);
    };
  });
  await p.goto(base + "?lang=ko&motion=0");
  await p.waitForSelector("#plan button");
  assert(!(await p.isVisible("#variant")));
  assert.equal(await p.innerText("#saving"), "12건 감소");
  await p.tap("#pm");
  assert.equal(await p.innerText("#saving"), "12건 증가");
  await p.tap("#apply");
  assert.equal(await p.inputValue("#trip"), "AB");
  assert.equal(await p.innerText("#saving"), "6건 감소");
  for (const id of cityCodes) {
    await p.selectOption("#town", id);
    for (const rule of ["rent", "return", "net"]) {
      await p.selectOption("#rule", rule);
      await p.tap("#reverse");
      await p.tap("#baseline");
      await p.tap("#plan button:nth-child(2)");
      assert.equal(query(p).get("focus"), "1");
      await check(p, id + " " + rule);
    }
  }
  await p.close();
}
try {
  await fallback();
  for (const [width, height, lang] of [
    [320, 710, "en"],
    [390, 844, "ko"],
    [744, 940, "ja"],
    [820, 1024, "en"],
    [1366, 850, "ko"],
  ]) {
    const p = await page({ viewport: { width, height }, locale: lang });
    await p.goto(base + "?motion=0&lang=" + lang);
    await p.waitForSelector("#view[data-painted]");
    await check(p, "initial " + width);
    await p.tap("#pm");
    await p.tap("#reverse");
    await p.tap("#variant");
    await p.tap("#plan button:nth-child(3)");
    await p.selectOption("#cargo", "12");
    await p.selectOption("#capacity", "12");
    await p.selectOption("#rule", "rent");
    await check(p, "plan " + width);
    await p.tap("#variant");
    await p.tap("#in");
    await p.tap("#out");
    await p.tap("#reset");
    await p.tap("#theme");
    await p.tap("#methodOpen");
    await p.waitForSelector("dialog[open]");
    await p.tap("#close");
    await p.tap('#days [data-day="16"]');
    await p.tap("#targets button:nth-child(5)");
    assert.equal(query(p).get("at"), "4");
    await p.tap("#baseline");
    await check(p, "compare " + width);
    await p.press("#moment", "Home");
    await p.tap("#run");
    await p.waitForFunction(
      () => document.getElementById("moment").value === "1",
    );
    await p.tap("#run");
    assert.equal(query(p).get("at"), "1");
    await p.selectOption("#town", "buenosaires");
    await check(p, "city change " + width);
    await p.selectOption("#town", "toronto");
    await p.tap("#backMap");
    await p.waitForSelector("#study [data-key=bike-toronto]");
    assert.equal(query(p).get("study"), "bike-toronto");
    await p.tap("#go");
    await p.waitForSelector("#view[data-painted]");
    assert.equal(await p.inputValue("#town"), "toronto");
    await p.close();
    console.log("Bike shift", width, lang);
  }
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
