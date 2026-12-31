import assert from "node:assert/strict";
import { browser, origin, page, size, faults } from "./guide-harness.js";
import { puzzle, lineup } from "../trail-quiz.js";

let checks = 0;
try {
  for (const [width, height, first] of [
    [320, 690, "ko"],
    [390, 844, "ja"],
    [820, 1180, "en"],
    [1366, 810, "ko"],
  ]) {
    const p = await page({
      viewport: { width, height },
      locale: first,
      reducedMotion: "reduce",
    });
    await p.goto(
      origin + "/trail-quest.html?lang=" + first + "&city=cartagena&theme=dark",
    );
    await p.click("#answers [data-option=B]");
    await p.click("#showAlbum");
    await p.click("#readerLink");
    await p.waitForSelector("body[data-ready=true] #set-4");
    assert.equal(new URL(p.url()).hash, "#set-4");
    assert(await p.isVisible("#return"));
    assert.equal(await p.locator("article").count(), 24);
    assert.equal(await p.locator("aside").count(), 6);
    await p
      .locator("img")
      .evaluateAll((photos) => Promise.all(photos.map((e) => e.decode())));
    for (const l of ["ko", "ja", "en"]) {
      await p.selectOption("#language", l);
      await size(p, "field guide " + width + " " + l);
      const notes = await p.locator("article p").allTextContents();
      assert.deepEqual(
        notes,
        lineup.map((key) => puzzle(key).story.note[l]),
      );
      const sources = await p
        .locator("article .sources a:first-child")
        .evaluateAll((a) => a.map((node) => node.getAttribute("href")));
      assert.deepEqual(
        sources,
        lineup.map((key) => puzzle(key).story.url),
      );
      for (let n = 1; n < 7; n++) {
        const row = "#set-" + n + " aside";
        await p.click(row + " button");
        assert(await p.isVisible(row + " p"));
        assert.equal(
          await p.getAttribute(row + " button", "aria-expanded"),
          "true",
        );
        await p.keyboard.press("Enter");
        assert(!(await p.isVisible(row + " p")));
        checks++;
      }
      await p.click("#contents");
      await p.click("#toc a[href='#set-6']");
      const rect = await p.locator("#set-6").boundingBox();
      assert(rect.y >= 55 && rect.y < 130);
    }
    await p.tap("#return");
    await p.waitForSelector("body[data-done=true] #foundName");
    assert.equal(
      await p.textContent("#foundName"),
      puzzle("cartagena").goal.site.en,
    );
    assert.equal(await p.textContent("#foundCount"), "1 / 24");
    await p.goto(origin + "/trail-book.html?lang=ko");
    await p.waitForSelector("body[data-ready=true]");
    assert(!(await p.isVisible("#return")));
    assert.equal(await p.locator(".quiz").count(), 0);
    await p.close();
  }
  assert.deepEqual(faults, []);
  console.log(
    "Landmark reader · 24 references & notes · " +
      checks +
      " disclosure checks · 3 languages, 4 sizes, progress intact",
  );
} finally {
  await browser.close();
}
