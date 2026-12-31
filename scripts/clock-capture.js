import { page, browser, origin, faults } from "../tests/guide-harness.js";
import { ids } from "../clock-model.js";
import assert from "node:assert/strict";

try {
  const p = await page({
    viewport: { width: 1270, height: 950 },
    deviceScaleFactor: 1.15,
    locale: "en",
    reducedMotion: "reduce",
  });
  await p.goto(origin + "/clocks.html?lang=en&theme=light&motion=0");
  await p.addStyleTag({
    content: "#stage{flex:none;width:640px;height:332px;min-height:0}",
  });
  for (const city of ids) {
    await p.selectOption("#route", city);
    await p.waitForSelector(
      '#towers[data-place="' + city + '"][data-painted=true]',
    );
    assert.equal(await p.getAttribute("#stage", "data-map"), "3d");
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    await p
      .locator("#stage")
      .screenshot({
        path: "assets/clock-" + city + ".jpg",
        quality: 91,
        animations: "disabled",
      });
    console.log(city);
  }
  assert.deepEqual(faults, []);
  await p.close();
} finally {
  await browser.close();
}
