import assert from "node:assert/strict";
import { courses, task } from "../guide-route-model.js";
import { browser, url, faults, page, size } from "./guide-harness.js";
const q = (p) => new URL(p.url()).searchParams;
async function open(w, h, lang, flat) {
  const p = await page({
    locale: lang,
    viewport: { width: w, height: h },
    reducedMotion: "reduce",
  });
  if (flat)
    await p.addInitScript(() => {
      const old = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith("webgl") ? null : old.call(this, k, ...args);
      };
    });
  await p.goto(url + "?trip=start&lang=" + lang + "&motion=0");
  await p.waitForSelector("#tripChoices button");
  return p;
}
async function checkRound(p, route, i, correct) {
  const expected = task(route.stories[i]);
  const guess = (expected.winner + (correct ? 0 : 1)) % 3;
  const tag = route.stories[i].key;
  assert.equal(q(p).get("story"), tag);
  assert(await p.isHidden("#compare"));
  assert(await p.isHidden("#tripReport"));
  assert(await p.isHidden("#visual .chart"));
  assert.equal(await p.locator("#tripChoices button").count(), 3);
  assert.equal(await p.locator("#tripClues span").count(), 2);
  await size(p, tag + " start");
  await p.tap("#tripChoices button:nth-child(" + (guess + 1) + ")");
  assert(await p.isHidden("#tripChoices"));
  assert(await p.isVisible("#tripWhy"));
  assert.equal(q(p).get("picks")[i], "abc"[guess]);
  const winners = await p
    .locator("#tripBars div")
    .evaluateAll((list) => list.map((x) => x.classList.contains("winner")));
  assert.deepEqual(
    winners,
    [0, 1].map((n) => expected.winner === 2 || n === expected.winner),
  );
  await size(p, tag + " result");
  assert.deepEqual(faults, []);
}
try {
  for (const [width, height, lang] of [
    [320, 660, "ko"],
    [390, 844, "ja"],
    [820, 1180, "en"],
  ]) {
    const p = await open(width, height, lang, true);
    if (width === 390) await p.tap("#theme");
    for (const [j, route] of courses.entries()) {
      assert.equal(await p.inputValue("#tripList"), route.key);
      for (let i = 0; i < 6; i++) {
        await checkRound(p, route, i, i !== 2);
        if (i === 5) {
          assert(await p.isVisible("#tripFinish"));
          assert((await p.textContent("#tripScore")).includes("5"));
        }
        if (i !== 5 || j !== 8) await p.tap("#tripNext");
      }
    }
    await p.tap("#tripRedo");
    assert.equal(q(p).get("picks"), "------");
    await p.tap("#tripExit");
    assert.equal(q(p).get("trip"), null);
    assert(await p.isVisible("#examples"));
    await p.tap("#tripStart");
    assert.equal(q(p).get("trip"), "remix");
    await p.close();
    console.log(width, lang, "54 decisions and nine summaries");
  }
  for (const [w, h, l] of [
    [390, 844, "ko"],
    [820, 1180, "ja"],
    [1366, 768, "en"],
  ]) {
    const p = await open(w, h, l, false);
    for (const [i, story] of courses[0].stories.entries()) {
      const model = story.kind === "streets" ? "#roadModel" : "#model";
      assert(await p.isVisible(model));
      await checkRound(p, courses[0], i, true);
      const status = q(p).get("picks");
      if (i === 1) {
        await p.selectOption("#language", l === "en" ? "ko" : "en");
        await p.tap("#theme");
        assert.equal(q(p).get("picks"), status);
        await p.reload();
        await p.waitForSelector("#tripWhy");
      }
      await p.tap("#tripDetail");
      assert(await p.isVisible("#examples"));
      await p.tap("#try");
      const back = story.kind === "cart" ? "#home" : "#navGuide";
      await p.waitForSelector(back);
      if (story.kind === "cart") {
        await p.tap("#mocCart");
        await p.waitForSelector("#steps button");
        await p.tap("#cart");
        await p.waitForSelector("#mocCart");
      }
      await p.tap(back);
      await p.waitForSelector("#tripExplore");
      assert.equal(q(p).get("picks"), status);
      assert.equal(q(p).get("story"), story.key);
      await p.tap("#tripExplore");
      assert(await p.isVisible("#tripWhy"));
      await p.tap("#tripNext");
      assert.deepEqual(faults, []);
    }
    await p.selectOption("#tripList", "locker");
    await p.tap("#tripRail button:nth-child(4)");
    assert.equal(q(p).get("story"), "streets-london");
    await p.tap("#tripExit");
    assert(await p.isVisible("#examples"));
    console.log(w, l, "3D, languages, confirmations and return links");
    await p.close();
  }
} finally {
  await browser.close();
}
