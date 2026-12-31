import assert from "node:assert/strict";
import { gallery, sample, destination } from "../guide-model.js";
import { browser, origin, url, faults, page, size } from "./guide-harness.js";
const screens = [
  [320, 664, "en"],
  [390, 844, "ko"],
  [768, 1024, "ja"],
  [844, 390, "en"],
  [1024, 768, "ko"],
  [1440, 900, "ja"],
];
const check = () => assert.deepEqual(faults, []);
async function scenes(p) {
  const [width, height] = [1280, 800];
  await p.setViewportSize({ width, height });
  await p.goto(url + "?motion=0");
  assert.equal(await p.getAttribute("html", "lang"), "ko");
  let total = 0;
  for (const story of gallery) {
    for (const i of [0, 1]) {
      if (i === 1) await p.locator("#examples button").nth(1).click();
      const here = await p.evaluate(() => {
        const e = (id) => document.getElementById(id);
        return [
          e("question").innerText,
          e("try").getAttribute("href"),
          e("fallback").hidden,
          e("examples").querySelector("button[aria-pressed=true]")?.textContent,
          e("curve").querySelectorAll("rect").length,
          e("reason").innerText,
        ];
      });
      const m = sample(story, i);
      assert.equal(here[0], story.question[0]);
      assert(here[1].startsWith(destination(m) + "&"), here[1]);
      assert(here[2]);
      assert(here[3]);
      assert(here[4] > 2 * m.frames.length);
      assert.equal(here[5], story.answer[0]);
      const expected = story.kind === "streets" ? "#roadModel" : "#model";
      assert(await p.isVisible(expected));
      await size(p, story.key + i);
      check();
      total++;
    }
    await p.click("#next");
  }
  console.log(
    total,
    "live views with matching links, renderer, chart, and copy",
  );
}
async function filters(p) {
  for (const [width, height, lang] of screens) {
    await p.setViewportSize({ width, height });
    await p.goto(url + "?lang=" + lang + "&motion=0");
    await p.click("#theme");
    await p.tap("#subjects button:nth-child(3)");
    assert.equal(await p.locator(".tile").count(), 8);
    await p.selectOption("#region", { value: "4" });
    assert.equal(await p.locator(".tile").count(), 4);
    await p.fill("#search", "YAOUNDE");
    assert.equal(await p.locator(".tile").count(), 1);
    await p.tap(".tile");
    assert.equal(
      await p.textContent("#city"),
      gallery.find((x) => x.id === "yaounde").place[lang],
    );
    await p.tap("#examples button:nth-child(2)");
    await p.tap("#in");
    await p.tap("#reset");
    await p.focus("#slider");
    await p.keyboard.press("Home");
    assert.equal(await p.inputValue("#slider"), "0");
    await p.tap("#play");
    assert.equal(await p.getAttribute("#play", "aria-pressed"), "true");
    await p.tap("#method");
    assert.equal(await p.getAttribute("#play", "aria-pressed"), "false");
    assert(await p.isVisible("#notes"));
    assert(await p.isVisible("#notes a[href='reach-roofs.js']"));
    await size(p, "method " + width);
    await p.keyboard.press("Escape");
    await p.click("#clear");
    for (let i = 0; i < 4; i++) await p.click("#load");
    assert.equal(await p.locator(".tile").count(), 54);
    assert(await p.isHidden("#load"));
    await size(p, "all " + width);
    for (const [idx, item] of gallery.entries()) {
      const problem = await p.evaluate((i) => {
        document.querySelectorAll(".tile")[i].click();
        const active = document.querySelectorAll("#examples button");
        if (i % 2) active[1].click();
        const faults = [];
        for (const e of document.querySelectorAll(
          "main,header,section,button:not(.tile),#caption,#scenario,.stamp,.heading,.tag,.actions,#measure,.reading,.scrub,.chart,.numbers",
        )) {
          if (!e.offsetWidth) continue;
          if (e.scrollWidth > e.clientWidth + 2)
            faults.push([
              e.id || e.className || e.tagName,
              e.clientWidth,
              e.scrollWidth,
            ]);
        }
        if (
          /undefined|NaN|Infinity|\[object Object\]/.test(
            document.querySelector(".feature").textContent,
          )
        )
          faults.push(["bad text"]);
        if (document.getElementById("clock").textContent.length === 0)
          faults.push(["clock"]);
        return faults;
      }, idx);
      assert.deepEqual(
        problem,
        [],
        item.key + " width " + width + " " + JSON.stringify(problem),
      );
      check();
    }
    console.log(width, lang, "54 stories plus filters");
  }
}
async function roundtrip(p) {
  await p.setViewportSize({ width: 390, height: 844 });
  for (const key of [
    "streets-nairobi",
    "counts-taipei",
    "solar-toronto",
    "cart-melbourne",
    "cinema-jakarta",
  ]) {
    await p.goto(url + "?story=" + key + "&side=1&motion=0&lang=ja&at=2");
    const link = await p.getAttribute("#try", "href");
    await p.tap("#try");
    await p.waitForURL(origin + "/" + link);
    await p.waitForLoadState("load");
    const back = key.startsWith("cart") ? "#home" : "#navGuide";
    const target = new URL(await p.getAttribute(back, "href"), origin);
    assert.equal(target.pathname, "/guide.html");
    for (const [k, v] of [
      ["story", key],
      ["side", "1"],
      ["at", "2"],
      ["lang", "ja"],
    ])
      assert.equal(target.searchParams.get(k), v, key + " " + k);
    await p.tap(back);
    await p.waitForURL("**/guide.html?*");
    assert.equal(
      await p.getAttribute("#examples button:nth-child(2)", "aria-pressed"),
      "true",
    );
    assert.equal(
      await p.inputValue("#slider"),
      key === "counts-taipei" ? "5" : "2",
    );
    check();
  }
}
try {
  const p = await page();
  await scenes(p);
  await filters(p);
  await roundtrip(p);
  await p.close();
  const fallback = await page({ reducedMotion: "reduce" });
  await fallback.addInitScript(() => {
    const method = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (id, ...args) {
      return id.startsWith("webgl") ? null : method.call(this, id, ...args);
    };
  });
  await fallback.goto(url + "?story=__proto__&side=7&at=-1");
  await fallback.waitForFunction(
    () => document.querySelector("#photo").naturalWidth > 0,
  );
  assert(await fallback.isVisible("#fallback"));
  await fallback.tap("#play");
  await fallback.tap("#play");
  await fallback.tap("#next");
  await fallback.tap("#examples button:nth-child(2)");
  await fallback.waitForFunction(
    () =>
      document.querySelector("#photo").complete &&
      document.querySelector("#photo").naturalWidth > 0,
  );
  assert.match(
    await fallback.getAttribute("#photo", "src"),
    /streets-nairobi-1\.jpg$/,
  );
  check();
  console.log("Return links and WebGL fallback passed");
} finally {
  await browser.close();
}
