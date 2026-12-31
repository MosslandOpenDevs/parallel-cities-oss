import assert from "node:assert/strict";
import { browser, page, origin, faults, size } from "./guide-harness.js";
import { ids, periods, simulate, clock } from "../transfer-model.js";

const file = origin + "/transfer.html";
async function inspect(p, context) {
  await size(p, context);
  const anomalies = await p.evaluate(() => {
    const invalid = [];
    for (const n of document.querySelectorAll(
      ".modes, .modes button, .console, #phase, #chart, #clockbar, #citiesTally, .trip-tools, .location, #matrix, #outcome, #station, #limits, #method[open] p, .place, .strip, .opener",
    )) {
      if (!n.clientWidth) continue;
      if (
        n.scrollWidth > n.clientWidth + 2 ||
        n.scrollHeight > n.clientHeight + 2
      )
        invalid.push([
          n.id || n.className,
          n.scrollWidth,
          n.clientWidth,
          n.scrollHeight,
          n.clientHeight,
        ]);
      if (
        n.closest(".modes") &&
        n.tagName === "BUTTON" &&
        n.getBoundingClientRect().height < 28
      )
        invalid.push("small " + n.id);
    }
    return invalid;
  });
  assert.deepEqual(anomalies, [], context);
}
try {
  const full = await page({
    viewport: { width: 1280, height: 812 },
    reducedMotion: "reduce",
  });
  await full.goto(file + "?lang=ko&view=map");
  await full.waitForSelector("#routeMap[data-time]");
  for (const city of ids) {
    await full.selectOption("#city", city);
    for (const slot of periods) {
      await full.click("#" + slot);
      const sample = simulate({ city, slot });
      assert.equal(await full.innerText("#reach"), clock(sample.end));
      await full.click("#try");
      const tested = simulate({ city, slot, limit: sample.required });
      assert.equal(await full.innerText("#reach"), clock(tested.end));
      assert.equal(
        await full.locator("#citiesList button").count(),
        ids.length,
      );
      assert.equal(
        await full
          .locator("#citiesList [aria-current]")
          .getAttribute("data-balance"),
        String(tested.balance),
      );
      assert.equal(await full.locator("#matrix button").count(), 13);
      await full.click("#dest");
      assert.equal(await full.innerText("#now"), clock(tested.end, true));
      await inspect(full, city + " " + slot);
    }
  }
  await full.close();
  for (const [width, height, locale] of [
    [320, 690, "en"],
    [390, 844, "ko"],
    [740, 805, "ja"],
    [820, 1180, "en"],
    [1024, 748, "ko"],
    [1366, 790, "ja"],
    [844, 390, "en"],
  ]) {
    const p = await page({
      viewport: { width, height },
      reducedMotion: "reduce",
      locale,
    });
    await p.goto(file);
    await p.waitForSelector("#busModel[data-painted]");
    assert.equal(await p.getAttribute("html", "lang"), locale);
    await p.tap("#try");
    assert.equal(await p.innerText("#reach"), "08:55");
    await p.tap("#theme");
    await p.tap("#citiesList [data-city=detroit]");
    assert.equal(await p.innerText("#reach"), "08:40");
    assert.equal(
      await p
        .locator("#citiesList [aria-current]")
        .getAttribute("data-balance"),
      "-12",
    );
    await p.click("#cap0");
    await p.click("#cap2");
    await p.click("#origin");
    assert.equal(await p.getAttribute("#scene", "data-mode"), "2d");
    await p.click("#hub");
    assert.equal(await p.getAttribute("#scene", "data-mode"), "3d");
    await p.click("#toMap");
    await p.click("#toScene");
    await p.click("#in");
    await p.click("#out");
    await p.click("#reset");
    await p.click("#methodOpen");
    await inspect(p, width + " method");
    await p.keyboard.press("Escape");
    await p.click("#late");
    await p.locator("#late").press("End");
    await p.click("#matrix button:nth-child(4)");
    for (const lang of ["ko", "ja", "en"]) {
      await p.selectOption("#language", lang);
      await inspect(p, width + " " + lang);
      assert.equal(await p.locator("#city").inputValue(), "detroit");
    }
    await p.click("#navDiscover");
    await p.waitForSelector("#go");
    assert.equal(
      new URL(p.url()).searchParams.get("study"),
      "transfer-detroit",
    );
    await p.click("#go");
    await p.waitForSelector("#busModel[data-painted]");
    assert.equal(await p.inputValue("#city"), "detroit");
    await p.close();
    console.log("Transfer", width, locale);
  }
  const fallback = await page({ viewport: { width: 345, height: 764 } });
  await fallback.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...opts) {
      return /webgl/.test(t) ? null : native.call(this, t, ...opts);
    };
  });
  await fallback.goto(file + "?city=kuopio&view=scene&late=3");
  await fallback.waitForSelector("#routeMap[data-time]");
  assert.equal(await fallback.getAttribute("#scene", "data-mode"), "2d");
  await fallback.click("#cap2");
  await inspect(fallback, "fallback");
  await fallback.close();
  assert.deepEqual(faults, []);
  console.log(
    ids.length,
    "cities,",
    ids.length * 3,
    "journeys, 7 sizes, hold policies, directory returns and 2D fallback",
  );
} finally {
  await browser.close();
}
