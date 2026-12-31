import { page, browser, origin, faults } from "../tests/guide-harness.js";
import { compare, cities } from "../observatory-model.js";
import assert from "node:assert/strict";
try {
  const p = await page({
    viewport: { width: 1190, height: 920 },
    deviceScaleFactor: 1.15,
    locale: "en",
    reducedMotion: "reduce",
  });
  await p.goto(origin + "/observatory.html?lang=en&motion=0&theme=light");
  await p.addStyleTag({
    content:
      "#room{background:var(--field);border-radius:0;width:665px;flex:none;height:389px;min-height:0;margin:0}",
  });
  for (const city of cities) {
    const m = compare({ city });
    const frame =
      m.frames.find((f) => !f.incoming) ??
      m.frames.find((f) => f.incoming === 1) ??
      m.frames.find((f) => f.covered >= 2) ??
      m.frames[m.first];
    await p.selectOption("#area", city);
    await p.selectOption("#pickDay", String(frame.day));
    await p.locator('[data-tick="' + frame.hour + '"]').click();
    await p.waitForSelector(
      '#screen[data-city="' + city + '"][data-painted="true"]',
    );
    assert.equal(await p.locator("#room").getAttribute("data-mode"), "3d");
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await p
      .locator("#room")
      .screenshot({
        path: "assets/observatory-" + city + ".jpg",
        animations: "disabled",
        quality: 91,
      });
    console.log(city, frame.n, m.r.reach, m.gain);
  }
  assert.deepEqual(faults, []);
  await p.close();
} finally {
  await browser.close();
}
