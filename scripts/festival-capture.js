import { page, browser, origin, faults } from "../tests/guide-harness.js";
import { names } from "../festival-model.js";
import assert from "node:assert/strict";

try {
  const p = await page({
    viewport: { width: 1340, height: 920 },
    locale: "en",
    reducedMotion: "reduce",
  });
  await p.route("**/assets/festival-*.jpg", (r) =>
    r.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    }),
  );
  await p.goto(origin + "/festival.html?lang=en&theme=light&motion=0");
  await p.addStyleTag({
    content: `#stage{flex:none;width:640px;height:332px;min-height:0}
 #stageTools,#placeA,#stageData{display:none}#labels span{font-size:12px}#labels span.camera{font-size:14px}`,
  });
  for (let i = 0; i < names.length; i++) {
    const id = names[i];
    await p.selectOption("#route", id);
    const dark = i % 3 === 2 || [0, 18, 25].includes(i);
    if (
      (await p.evaluate(() =>
        document.documentElement.classList.contains("dark"),
      )) !== dark
    )
      await p.click("#theme");
    await p.waitForSelector(
      '#landscape[data-place="' + id + '"][data-painted=true]',
    );
    await p.waitForFunction(() => document.querySelector("#labels .camera"));
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    await p
      .locator("#stage")
      .screenshot({
        path: "assets/festival-" + id + ".jpg",
        quality: 91,
        animations: "disabled",
      });
    console.log(id);
  }
  assert.deepEqual(faults, []);
  await p.close();
} catch (err) {
  console.error(faults.slice(0, 3));
  throw err;
} finally {
  await browser.close();
}
