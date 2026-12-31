import assert from "node:assert/strict";
import { browser, page, origin, faults } from "../tests/guide-harness.js";
import { cities, examples, compare } from "../plaza-model.js";
try {
  const p = await page({
    viewport: { width: 1370, height: 950 },
    reducedMotion: "reduce",
    locale: "en",
  });
  await p.goto(origin + "/plaza.html?theme=light&lang=en&motion=0");
  await p.waitForSelector("#market[data-painted]");
  await p.addStyleTag({
    content: `#scene{width:680px;height:410px;min-height:410px;flex:none;border-radius:0}
 #motion,#timeHere,#sceneTools{display:none}`,
  });
  for (const { id } of cities) {
    const date = examples(id).rain.date;
    const run = compare({ city: id, date })[1];
    // Keep the captured stage consistent with the first view opened by its link.
    await p.selectOption("#city", id);
    await p.waitForFunction(
      ([id, date]) => {
        const params = new URLSearchParams(location.search);
        return (
          params.get("city") === id &&
          params.get("date") === date &&
          document.querySelector("#market").dataset.turn === "11"
        );
      },
      [id, date],
    );
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    assert.equal(await p.locator("#scene").getAttribute("data-format"), "3d");
    await p
      .locator("#scene")
      .screenshot({
        path: "assets/plaza-" + id + ".jpg",
        quality: 90,
        animations: "disabled",
      });
    console.log(id, date, run.wet, run.final.open);
  }
  await p.close();
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
