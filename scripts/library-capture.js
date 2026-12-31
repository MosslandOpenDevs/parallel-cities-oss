import assert from "node:assert/strict";
import { browser, page, origin, faults } from "../tests/guide-harness.js";
import { ids } from "../library-model.js";

try {
  const p = await page({
    viewport: { width: 1332, height: 956 },
    locale: "en",
    reducedMotion: "reduce",
  });
  await p.goto(origin + "/library.html?lang=en&mode=cover&motion=0&year=2020");
  await p.addStyleTag({
    content: `#scene{width:676px;min-height:410px;height:410px;flex:none;border-radius:0;background:linear-gradient(135deg,#f5f6ec,#dcebed)}
 #camera,#sceneLabels,#instruction{display:none} .pin{font-size:16px;width:31px;height:31px}`,
  });
  await p.waitForSelector("#columns[data-drawn]");
  for (const id of ids) {
    await p.selectOption("#city", id);
    await p.waitForFunction(
      (id) => document.querySelector("#columns").dataset.city === id,
      id,
    );
    assert.equal(await p.locator(".pin:not([hidden])").count(), 2, id);
    await p
      .locator("#scene")
      .screenshot({
        path: "assets/library-" + id + ".jpg",
        quality: 88,
        animations: "disabled",
      });
    console.log(id, await p.locator("#share").innerText());
  }
  assert.deepEqual(faults, []);
  await p.close();
} finally {
  await browser.close();
}
