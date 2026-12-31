// Regenerate the landmark cards from the same geometry used by the quiz.
// No source photograph, tile provider or network connection is required.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { page, browser, origin, faults } from "../tests/guide-harness.js";
import { lineup } from "../trail-quiz.js";

try {
  const p = await page({
    viewport: { width: 1320, height: 865 },
    reducedMotion: "reduce",
    colorScheme: "light",
    deviceScaleFactor: 1,
  });
  // Missing thumbnails do not participate in the stage capture on a first build.
  await p.route("**/assets/clue-*.jpg", (r) =>
    existsSync("." + new URL(r.request().url()).pathname)
      ? r.fallback()
      : r.fulfill({ path: "assets/trail-kyoto.jpg" }),
  );
  await p.goto(origin + "/trail-quest.html?city=kyoto&lang=en&motion=0");
  await p.addStyleTag({
    content:
      "#postcard{container-type:normal!important}#stage{position:fixed!important;top:150px!important;left:96px!important;margin:0!important;z-index:4;width:584px!important;height:332px!important;flex:none!important;border-radius:0!important}#controlStrip{display:none!important}",
  });
  for (const id of lineup) {
    if (id !== lineup[0]) {
      await p.click("#showAlbum");
      await p.click(`#collections [data-city="${id}"]`);
    }
    await p.waitForSelector(`#artifact[data-painted][data-city="${id}"]`);
    await p.waitForTimeout(230);
    const rect = await p.locator("#stage").boundingBox();
    assert.equal(rect.y, 150);
    assert.equal(rect.x, 96);
    assert.equal(rect.width, 584);
    assert.equal(rect.height, 332);
    await p.locator("#stage").screenshot({
      path: "assets/clue-" + id + ".jpg",
      quality: 92,
      animations: "disabled",
    });
    console.log(id);
  }
  assert.deepEqual(faults, []);
} catch (e) {
  console.error(e, faults);
  process.exitCode = 1;
} finally {
  await browser.close();
}
