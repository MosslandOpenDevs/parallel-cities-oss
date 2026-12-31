import assert from "node:assert/strict";
import { page, origin, browser, faults, size } from "./guide-harness.js";
import { districts, areas, rounds, years } from "../budget-model.js";

const query = (p) => new URL(p.url()).searchParams;
const entry = origin + "/budget.html";
async function fit(p, name) {
  await size(p, name);
  const clipped = await p.evaluate(() =>
    [
      ...document.querySelectorAll(
        "button,select,label,summary,#chapters,#currentItem,.line,.setup,.choice,.focusRow,.meter,#pavilion,.selection,.tableHead,.civic,#context",
      ),
    ]
      .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
      .map((e) => [e.id, e.className, e.clientWidth, e.scrollWidth]),
  );
  assert.deepEqual(clipped, [], name);
}
async function cities(p, tag) {
  await p.waitForSelector("#item0");
  assert.equal(await p.locator(".line").count(), 20);
  assert.match(await p.innerText("#lead"), /1,674/);
  await fit(p, tag + " base");
  await p.tap("#option-sum");
  assert.match(await p.innerText("#lead"), /6,369/);
  await p.tap("#option-own");
  await p.tap("#empty");
  assert.equal(query(p).get("chosen"), "");
  await p.tap("#item0");
  await p.tap("#take");
  assert.equal(query(p).get("chosen"), "1");
  await p.tap("#forward");
  assert(await p.isDisabled("#take"));
  await p.tap("#back");
  await p.tap("#take");
  await p.tap("#forward");
  await p.tap("#take");
  assert.equal(query(p).get("chosen"), "2");
  await p.reload();
  await p.waitForSelector("#item0");
  assert.equal(query(p).get("chosen"), "2");
  assert.match(await p.innerText("#lead"), /1,524/);
  await p.selectOption("#edition", "45");
  assert.equal(await p.locator(".line").count(), 6);
  await p.selectOption("#section", "500000");
  await fit(p, tag + " smaller cap");
  await p.tap("#hel");
  assert.match(await p.innerText("#lead"), /89,897/);
  await p.focus("#extra");
  await p.keyboard.press("Home");
  assert.match(await p.innerText("#lead"), /3,353/);
  await p.keyboard.press("ArrowRight");
  assert.match(await p.innerText("#lead"), /15,297/);
  await p.selectOption("#edition", "2019");
  await p.selectOption("#section", "0");
  assert.equal(await p.locator(".line").count(), 11);
  await p.selectOption("#edition", "2025");
  assert.equal(await p.inputValue("#section"), "1");
  await p.selectOption("#section", "2");
  await fit(p, tag + " eastern");
  await p.tap("#paris");
  assert.match(await p.innerText("#lead"), /20.2%/);
  await p.tap("#option-cost");
  assert.match(await p.innerText("#lead"), /11%/);
  await p.selectOption("#edition", "2014");
  await fit(p, tag + " no projects");
  assert.equal(await p.locator(".line").count(), 7);
  assert(!/\d/.test(await p.innerText("#lead")));
  await p.selectOption("#section", "0");
  await p.selectOption("#field", "10");
  await fit(p, tag + " theme");
  await p.tap("#default");
  await p.tap("#theme");
  await p.tap("#limitations summary");
  await fit(p, tag + " restored");
  assert.equal(await p.locator("#detail p").count(), 3);
  await p.tap("#advance");
  assert.equal(query(p).get("city"), "ny");
  await p.tap("#default");
  await fit(p, tag + " return");
}
async function noGPU(p) {
  await p.addInitScript(() => {
    const c = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) {
      return k.startsWith("webgl") ? null : c.call(this, k, ...a);
    };
  });
}
try {
  for (const [width, height, locale] of [
    [320, 664, "en"],
    [390, 844, "ko"],
    [820, 1180, "ja"],
    [1366, 820, "en"],
  ]) {
    const p = await page({ viewport: { width, height }, locale });
    if (width === 320) await noGPU(p);
    await p.goto(entry + "?lang=" + locale + "&motion=0");
    if (width > 320) {
      await p.waitForSelector("#view[data-painted]");
      for (const id of ["in", "out", "reset"]) await p.tap("#" + id);
      await p.locator("#view").press("ArrowRight");
      await p.locator("#view").press("Home");
      await p.tap("#motion");
      await p.tap("#motion");
    } else {
      await p.tap("#flat button:nth-child(5)");
      assert.match(await p.innerText("#currentItem"), /#5 /);
      await p.tap("#default");
    }
    await cities(p, String(width));
    await p.goto(
      origin +
        "/guide.html?lang=" +
        locale +
        "&story=counts-paris&at=13&side=1&motion=0",
    );
    await p.tap("#inspectCosts");
    await p.waitForSelector("#extra");
    assert.equal(query(p).get("city"), "hel");
    await p.selectOption("#language", locale === "ko" ? "ja" : "ko");
    await p.tap("#stories");
    await p.waitForSelector("#explore");
    for (const [key, value] of [
      ["story", "counts-paris"],
      ["at", "13"],
      ["side", "1"],
    ])
      assert.equal(query(p).get(key), value);
    assert.deepEqual(faults, []);
    console.log("Budget navigation and selection", width, locale);
    await p.close();
  }
  const p = await page({ viewport: { width: 390, height: 844 } });
  await noGPU(p);
  await p.goto(entry);
  for (const i of districts) {
    await p.selectOption("#edition", String(i));
    await fit(p, "district " + i);
  }
  await p.tap("#hel");
  for (const y of rounds) {
    await p.selectOption("#edition", String(y));
    for (const a of areas(y)) {
      await p.selectOption("#section", String(a));
      await fit(p, "budget " + y + " " + a);
    }
  }
  await p.tap("#paris");
  for (const year of years) {
    await p.selectOption("#edition", String(year));
    await fit(p, "edition " + year);
  }
  assert.deepEqual(faults, []);
  console.log(
    "Passed all New York districts, Helsinki areas and Paris editions",
  );
  await p.close();
} finally {
  await browser.close();
}
