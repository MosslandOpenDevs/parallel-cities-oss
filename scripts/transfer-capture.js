import assert from "node:assert/strict";
import { browser, page, origin, faults } from "../tests/guide-harness.js";
import { ids, simulate } from "../transfer-model.js";
try {
  const p = await page({
    viewport: { width: 1340, height: 930 },
    locale: "en",
    reducedMotion: "reduce",
  });
  await p.goto(
    origin + "/transfer.html?lang=en&theme=light&motion=0&view=scene",
  );
  await p.addStyleTag({
    content: `#scene{width:676px;min-height:410px;height:410px;flex:none;border-radius:0;background:linear-gradient(135deg,#f5f6ec,#dcebed)}
 #camera,#motion{display:none}`,
  });
  await p.waitForSelector("#busModel[data-painted]");
  for (const city of ids) {
    await p.selectOption("#city", city);
    await p.click("#cap2");
    const s = simulate({ city, limit: 2 });
    const t = s.arrival + 39;
    await p.evaluate((t) => {
      const x = document.querySelector("#cursor");
      x.value = t;
      x.dispatchEvent(new Event("input", { bubbles: true }));
    }, t);
    await p.waitForFunction(
      ([city, t]) => {
        const v = document.querySelector("#busModel").dataset;
        return v.city === city && Number(v.time) === t;
      },
      [city, t],
    );
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    assert.equal(await p.locator("#scene").getAttribute("data-mode"), "3d");
    await p
      .locator("#scene")
      .screenshot({
        path: "assets/transfer-" + city + ".jpg",
        animations: "disabled",
        quality: 90,
      });
    console.log(city, s.one.name, s.two.name, s.gap);
  }
  assert.deepEqual(faults, []);
  await p.close();
} finally {
  await browser.close();
}
