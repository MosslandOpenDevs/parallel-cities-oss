import assert from "node:assert/strict";
import { browser, origin, faults, page } from "../tests/guide-harness.js";
import { ids, plan } from "../trail-model.js";
try {
  const p = await page({
    viewport: { width: 1340, height: 819 },
    locale: "en",
    reducedMotion: "reduce",
  });
  // The gallery below the model refers to the images being generated.
  // No thumbnail is required for rendering its source scene.
  await p.route(origin + "/assets/trail-*.jpg", (r) =>
    r.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="1"/>',
    }),
  );
  await p.goto(origin + "/trail.html?lang=en&motion=0&theme=light");
  await p.waitForSelector("body[data-ready=true] #town[data-painted]");
  await p.addStyleTag({
    content: `#complex{width:672px;height:376px;min-height:376px;flex:none;border-radius:0}
 #anchors,#leaders,#camTools,#motion{display:none}`,
  });
  for (const city of ids) {
    await p.selectOption("#city", city);
    const q = plan({ city }),
      r = q.chosen.rows[q.useful];
    const progress = r.legs.indexOf(Math.max(...r.legs)) + 0.43;
    await p.evaluate(
      (x) => {
        const bar = document.querySelector("#seek");
        bar.value = x;
        bar.dispatchEvent(new Event("input"));
      },
      Math.round(progress * 100),
    );
    await p.waitForSelector(
      'body[data-ready=true] #town[data-city="' + city + '"]',
    );
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    assert.equal(await p.locator("#complex").getAttribute("data-mode"), "3d");
    await p
      .locator("#complex")
      .screenshot({
        path: "assets/trail-" + city + ".jpg",
        quality: 91,
        animations: "disabled",
      });
    console.log(city, r.code, r.distance);
  }
  assert.deepEqual(faults, []);
  await p.close();
} finally {
  await browser.close();
}
