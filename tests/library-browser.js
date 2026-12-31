import assert from "node:assert/strict";
import { browser, page, origin, faults, size } from "./guide-harness.js";
import { ids, gridFor, replay } from "../library-model.js";

const file = origin + "/library.html";
const selected = (p, name) =>
  p.locator("#" + name).getAttribute("aria-pressed");
const ratio = async (p) => p.innerText("#share");
async function check(p, label) {
  await size(p, label);
  const broken = await p.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".mast,.tools,#heads,.toggle,#key,#position,#decision,#summary,.row,.stats,#figures,#lesson,.credits,.actions,#sceneLabels,#epochs,#comparison,#otherCases,#recommend,#letters,#radius",
      ),
    ]
      .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
      .map((n) => [n.id || n.className, n.clientWidth, n.scrollWidth]),
  );
  assert.deepEqual(broken, [], label);
}
try {
  const all = await page({ viewport: { width: 1280, height: 862 } });
  await all.goto(file + "?lang=en&view=2d");
  await all.waitForSelector("#topdown[data-drawn]");
  for (const id of ids) {
    await all.selectOption("#city", id);
    assert.equal(await all.locator("#city").inputValue(), id);
    const g = gridFor(id);
    for (const radius of [2000, 3000, 4000]) {
      await all.selectOption("#radius", String(radius));
      const rates = replay(g, radius, "cover").map(
        (v) => (v.share * 100).toFixed(1) + "%",
      );
      assert.deepEqual(
        await all.locator("#epochs small").allInnerTexts(),
        rates,
      );
      assert.equal(await ratio(all), rates.at(-1));
      assert.equal(await all.locator("#topdown").getAttribute("data-city"), id);
    }
    await check(all, id);
  }
  await all.close();
  for (const [width, height, lang] of [
    [320, 680, "en"],
    [390, 844, "ko"],
    [740, 718, "ja"],
    [820, 1180, "ja"],
    [1024, 768, "ko"],
    [1366, 862, "en"],
    [844, 390, "ko"],
  ]) {
    const p = await page({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    await p.goto(file + "?city=bogota&lang=" + lang);
    await p.waitForSelector("#columns[data-drawn]");
    assert.equal(await p.locator("#city").inputValue(), "bogota");
    assert.equal(await ratio(p), "26.1%");
    await check(p, "Bogotá " + width);
    await p.tap("#distance");
    assert.equal(await p.innerText("#average"), "4.73 km");
    assert.match(await p.innerText("#custom"), /J06/);
    await p.tap("#epochs button:first-child");
    assert.equal(await p.innerText("#stamp"), "2000");
    await p.tap("#reset");
    await p.tap("#in");
    await p.tap("#out");
    await p.tap("#methodOpen");
    await check(p, "method " + width);
    await p.tap("#close");
    await p.tap("#base");
    await p.tap("#two");
    await p.waitForSelector("#topdown[data-drawn]");
    await p.tap("#custom");
    await p.waitForSelector("#pinPicker[open]");
    await p.selectOption("#col", "3");
    await p.selectOption("#row", { value: "14" });
    assert(await p.locator("#place").isDisabled());
    await p.selectOption("#row", { value: "7" });
    assert(await p.locator("#place").isEnabled());
    await check(p, "manual " + width);
    await p.tap("#place");
    assert.equal(await selected(p, "custom"), "true");
    assert.match(await p.innerText("#custom"), /D08/);
    await p.reload();
    await p.waitForSelector("#topdown[data-drawn]");
    assert.equal(await selected(p, "custom"), "true");
    assert.match(await p.innerText("#custom"), /D08/);
    await p.selectOption("#city", "kigali");
    await p.tap("#three");
    await p.waitForSelector('#columns[data-city="kigali"]');
    assert.equal(await ratio(p), "37.8%");
    await p.tap("#theme");
    await p.tap("#choice");
    await p.tap('#comparison [data-rule="distance"]');
    assert.equal(await selected(p, "distance"), "true");
    await p.tap("#time");
    await p.tap('#comparison [data-rule="past"]');
    assert.equal(await selected(p, "past"), "true");
    await p.tap("#switch");
    await check(p, "switch " + width);
    await p.selectOption("#language", lang === "en" ? "ko" : "en");
    await p.tap("#following");
    assert.equal(await p.locator("#city").inputValue(), "kampala");
    await p.tap("#previous");
    assert.equal(await p.locator("#city").inputValue(), "kigali");
    await p.tap("#replay");
    await p.waitForFunction(
      () => document.getElementById("stamp").textContent === "2000",
    );
    await p.tap("#replay");
    if (width === 820) {
      await p.tap("#replay");
      await p.waitForFunction(
        () => document.getElementById("stamp").textContent === "2020",
        null,
        { timeout: 12000 },
      );
      assert.equal(await ratio(p), "37.8%");
    }
    await check(p, "clock " + width);
    await p.close();
    console.log("Verified library", width, lang);
  }
  const p = await page();
  await p.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : orig.call(this, type, ...args);
    };
  });
  await p.goto(file + "?city=notknown&year=2400&mode=manual&stop=Z99&lang=ko");
  await p.waitForSelector("#topdown[data-drawn]");
  assert(!(await p.isVisible("#three")));
  assert.equal(await ratio(p), "37.8%");
  await p.tap("#distance");
  await p.tap("#base");
  assert.equal(await ratio(p), "21.3%");
  await p.close();
  assert.deepEqual(faults, []);
  console.log(
    "36 cities, 108 radius choices, 7 layouts and the canvas fallback verified.",
  );
} finally {
  await browser.close();
}
