import assert from "node:assert/strict";
import { browser, origin, page, size, faults } from "./guide-harness.js";
import { lineup, puzzle, letters } from "../trail-quiz.js";

const base = origin + "/trail-quest.html";
const param = (p, key) => new URL(p.url()).searchParams.get(key);
let checked = 0;
async function check(p, label) {
  await size(p, label);
  const over = await p.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "#stage,#sourceRow,.intro,.pictureBar,.pictureFoot,.optionText,#clue,#answers,#album[open] h3,#progressMark,.labelRow,.row,#actions,#instructions,#helpBlock,#controlStrip,.entryLinks",
      ),
    )
      .filter(
        (n) =>
          n.clientWidth > 1 &&
          (n.scrollWidth > n.clientWidth + 2 ||
            n.scrollHeight > n.clientHeight + 2),
      )
      .map((n) => [
        n.id || n.className,
        n.scrollWidth - n.clientWidth,
        n.scrollHeight - n.clientHeight,
      ]),
  );
  assert.deepEqual(over, [], label + " " + JSON.stringify(over));
  checked++;
}
async function ready(p, id) {
  await p.waitForSelector(`#artifact[data-painted][data-city=${id}]`);
  assert.equal(await p.getAttribute("body", "data-city"), id);
}
async function map(p, id) {
  await p.waitForSelector("#diagram .homePin");
  const values = await p.evaluate(() => {
    const rect = (e) => e.getBoundingClientRect();
    const box = rect(document.querySelector("#chart"));
    const marks = [...document.querySelectorAll("#pins button")].map(rect);
    return marks.map((r, i) => [
      r.width,
      r.height,
      r.x >= box.x &&
        r.y >= box.y &&
        r.right <= box.right &&
        r.bottom <= box.bottom,
      Math.min(
        ...marks.map((p, k) =>
          i === k ? Infinity : Math.hypot(p.x - r.x, p.y - r.y),
        ),
      ),
    ]);
  });
  assert.equal(values.length, 3);
  for (const [w, h, inside, space] of values)
    assert(
      w >= 40 && h >= 40 && inside && space >= 44.9,
      id + JSON.stringify(values),
    );
}
async function solved(p, q, lang) {
  await p.waitForSelector("body[data-done=true] #discovery");
  assert.equal(await p.innerText("#foundName"), q.goal.site[lang]);
  assert.equal(await p.textContent("#fact"), q.story.note[lang]);
  assert.equal(await p.getAttribute("#credit", "href"), q.story.url);
  assert.equal(
    await p.getAttribute("#coordinates", "href"),
    "https://www.wikidata.org/wiki/" + q.goal.site.q,
  );
  const dest = new URL(await p.locator("#guided").evaluate((a) => a.href));
  assert.equal(dest.pathname, "/trail.html");
  for (const [key, want] of Object.entries({
    city: q.id,
    pin: q.goal.n,
    site: q.goal.n,
    extra: q.allowance,
    mode: "pick",
    lang,
    album: param(p, "album"),
  }))
    assert.equal(dest.searchParams.get(key), String(want));
  await check(p, "solved " + q.id);
}
try {
  const p = await page({
    viewport: { width: 1200, height: 830 },
    reducedMotion: "reduce",
  });
  await p.goto(base + "?lang=ko&city=__proto__&album=999");
  let first = 0;
  for (const [i, id] of lineup.entries()) {
    const q = puzzle(id),
      lang = ["ko", "en", "ja"][i % 3];
    await ready(p, id);
    await p.selectOption("#language", lang);
    assert.equal(await p.textContent("#question"), q.story.prompt[lang]);
    assert.equal(await p.locator("#answers button").count(), 3);
    assert.deepEqual(
      await p.locator("#answers b").allTextContents(),
      q.choices.map((x) => x.site[lang]),
    );
    assert.equal(param(p, "motion"), "0");
    if (i % 5 === 0) await p.click("#theme");
    await check(p, "new " + id);
    if (i % 3 === 0) {
      const bad = letters[(q.answer + 1) % 3];
      await p.tap("#answers [data-option=" + bad + "]");
      await map(p, id);
      assert(await p.isDisabled("#answers [data-option=" + bad + "]"));
      assert(await p.isVisible("#helpBlock"));
      await p.reload();
      await map(p, id);
      assert.equal(param(p, "tried"), bad);
      await check(p, "retry " + id);
      await p.tap("#pins button:nth-child(" + (q.answer + 1) + ")");
    } else if (i % 3 === 1) {
      await p.click("#showHint");
      await map(p, id);
      await p.click("#object");
      await p.focus("#answers [data-option=" + letters[q.answer] + "]");
      await p.keyboard.press("Enter");
    } else {
      await p.tap("#answers [data-option=" + letters[q.answer] + "]");
      first++;
    }
    await solved(p, q, lang);
    assert.equal(await p.textContent("#foundCount"), i + 1 + " / 24");
    assert.equal([...param(p, "album")].filter((x) => x === "1").length, first);
    await p.tap("#locator");
    await map(p, id);
    assert.equal(await p.locator("#pins button[data-mark=yes]").count(), 1);
    assert.equal(await p.locator("#pins button:disabled").count(), 3);
    await p.click("#forward");
  }
  await p.waitForSelector("#album[open]");
  assert.equal(await p.locator("#collections button.earned").count(), 24);
  assert.equal(await p.locator("#collections img").count(), 24);
  await p.locator("#collections img").evaluateAll((els) =>
    Promise.all(
      els.map((el) => {
        el.loading = "eager";
        return el.decode();
      }),
    ),
  );
  assert(
    await p
      .locator("#collections img")
      .evaluateAll((els) =>
        els.every((el) => el.naturalWidth === 584 && el.naturalHeight === 332),
      ),
  );
  await check(p, "complete");
  await p.keyboard.press("Escape");
  assert(!(await p.isVisible("#album")));
  await p.reload();
  await p.click("#forward");
  await p.click("#newGame");
  await ready(p, "kyoto");
  assert.equal(param(p, "album"), "0".repeat(24));
  await p.goBack();
  await p.waitForSelector("body[data-done=true]");
  assert.equal(await p.textContent("#foundCount"), "24 / 24");
  await p.close();
  const shapes = [
    [320, 690],
    [390, 844],
    [680, 420],
    [740, 718],
    [820, 1180],
    [1024, 768],
    [1366, 788],
  ];
  for (const [index, [width, height]] of shapes.entries()) {
    const p = await page({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const lang = ["en", "ja", "ko"][index % 3];
    await p.goto(base + "?city=cartagena&lang=" + lang);
    await ready(p, "cartagena");
    await check(p, "base " + width);
    await p.tap("#showHint");
    await map(p, "cartagena");
    await check(p, "map " + width);
    await p.tap("#pins button:nth-child(2)");
    await solved(p, puzzle("cartagena"), lang);
    await p.tap("#showAlbum");
    await check(p, "album " + width);
    await p.tap("#collections [data-city=sanfrancisco]");
    await ready(p, "sanfrancisco");
    await p.click("#theme");
    await p.click("#motion");
    assert.equal(param(p, "motion"), "1");
    await p.click("#motion");
    await p.click("#in");
    await p.click("#reset");
    await check(p, "controls " + width);
    await p.close();
  }
  const f = await page({ viewport: { width: 332, height: 720 } });
  await f.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.includes("webgl") ? null : get.call(this, kind, ...args);
    };
  });
  await f.goto(base + "?city=doha&lang=ko");
  await f.waitForSelector("#stage[data-display=photo] #staticPostcard");
  await f.locator("#staticPostcard").evaluate((e) => e.decode());
  assert.equal(await f.isVisible("#controlStrip"), false);
  await f.tap("#locator");
  await map(f, "doha");
  await f.tap("#pins button:first-child");
  await solved(f, puzzle("doha"), "ko");
  await f.tap("#guided");
  await f.waitForSelector("body[data-ready=true] #till[aria-busy=false]");
  assert.equal(param(f, "city"), "doha");
  await f.tap("#quizLink");
  await solved(f, puzzle("doha"), "ko");
  await f.close();
  assert.deepEqual(faults, []);
  console.log(
    "Landmark quiz · 24 answers & restored album · 3 languages · " +
      checked +
      " layouts · WebGL fallback & pinned tour",
  );
} catch (e) {
  console.error(faults.slice(0, 3));
  throw e;
} finally {
  await browser.close();
}
