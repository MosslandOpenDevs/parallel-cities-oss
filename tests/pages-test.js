// The city ride: languages, widths, sizes, and what a
// visitor does.
//   node tests/pages-test.js [ride] [trip]
//   BROWSER=webkit node tests/pages-test.js
import * as playwright from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities } from "../atlas-model.js";
import { address, base as standard, cases } from "../effects-model.js";
import { canvasText, layout } from "./layout.js";
const base = "http://127.0.0.1:8743/";
const engine = process.env.BROWSER || "chromium";
const read = (name) => JSON.parse(readFileSync(name + ".json"));
const languages = ["ko", "en", "ja"],
  widths = [
    [320, 640],
    [390, 844],
    [820, 1180],
    [1440, 900],
  ];
const browser = await playwright[engine].launch(
  engine === "chromium" ? { args: ["--enable-unsafe-swiftshader"] } : {},
);
const faults = [],
  // Everything that is wrong in some language and width, listed at the end.
  wrong = [];
async function open(path, options) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    locale: "ko-KR",
    viewport: { width: 390, height: 844 },
    ...options,
  });
  await context.addInitScript(canvasText);
  const page = await context.newPage();
  page.on("pageerror", (e) => faults.push(e.message));
  page.on("console", (m) => m.type() === "error" && faults.push(m.text()));
  await page.goto(base + path);
  return page;
}
/** Check one state of a page at every width and in every language. */
async function everywhere(page, state, labels, frame) {
  for (const [width, height] of widths) {
    await page.setViewportSize({ width, height });
    for (const lang of languages) {
      for (const part of page.frames())
        await part.evaluate(() => window.drawn?.clear());
      await page.selectOption("#language", lang);
      await page.waitForTimeout(120);
      const options = { labels, type: width < 760 ? 14 : 13 },
        label = `${state} ${width} ${lang}`;
      for (const [part, name] of [
        [page, label],
        [frame, label + " map"],
      ])
        if (part)
          await layout(part, lang, name, options).catch((e) =>
            wrong.push(
              ...(e.actual ?? [e.message]).map((x) => name + ": " + x),
            ),
          );
    }
  }
  await page.selectOption("#language", "ko");
  await page.setViewportSize({ width: 390, height: 844 });
}
const checks = {
  async ride() {
    // The stage of the ride and the map in the explorer.
    const labels = "#view, main:has(#map)";
    const p = await open("earth.html");
    await p.waitForSelector("#space canvas");
    await everywhere(p, "globe", labels);
    await p.click("#goSeoul");
    await p.locator("#controls").waitFor();
    const seek = (s) =>
      p.locator("#seek").evaluate((e, s) => {
        e.value = s;
        e.dispatchEvent(new Event("input"));
      }, s);
    for (const s of [9, 25]) {
      await seek(s);
      await everywhere(p, "ride " + s, labels);
    }
    await p.click("#enter");
    await p.waitForTimeout(500);
    const map = p.frames().find((f) => f.url().includes("atlas.html"));
    await everywhere(p, "explorer", labels, map);
    // The ride speaks the language that was chosen beside the map.
    await p.selectOption("#language", "en");
    await p.click("#back");
    await layout(p, "en", "globe after the explorer", { labels });
    await p.click("#goLondon");
    await p.locator("#controls").waitFor();
    await layout(p, "en", "London after the explorer", { labels, type: 14 });
  },
  /** One trip on the effects page, in the city and back again. */
  async trip() {
    for (const [city, assumptions] of [
      ["seoul-0", {}],
      ["london-1", { car: 20, size: 1.25, draw: 4 }],
      ["newyork-0", { walk: 7 }],
    ]) {
      // The most delayed trip under these assumptions.
      const [key, index] = city.split("-"),
        rows = cases(read(key), cities[key], Number(index), assumptions),
        { id } = rows.reduce((a, b) => (b.value > a.value ? b : a));
      const p = await open(
        "effects.html?lang=en" +
          address(city, id, { ...standard, ...assumptions }),
      );
      const effects = () =>
        p.waitForSelector(`main[data-scenario="${city}"]:not([aria-busy])`);
      await effects();
      const delay = await p.innerText("#delta"),
        answer = await p.innerText("#answer"),
        { hash } = new URL(p.url());
      await p.click("#ride");
      await p.locator("#controls").waitFor({ timeout: 60000 });
      assert.equal(new URL(p.url()).hash, hash);
      assert.equal(new URL(p.url()).searchParams.get("lang"), "en");
      assert.match(
        await p.locator("#traveler option:checked").innerText(),
        new RegExp("#" + id),
      );
      await p.locator("#seek").evaluate((e) => {
        e.value = 25;
        e.dispatchEvent(new Event("input"));
      });
      assert.ok(
        (await p.innerText("#status")).includes(
          delay.replace(/ (later|longer)$/, ""),
        ),
        `${await p.innerText("#status")} / ${delay}`,
      );
      await p.click("#outcome");
      await effects();
      assert.equal(new URL(p.url()).hash, hash);
      assert.ok((await p.innerText("#case")).endsWith("#" + id));
      assert.equal(await p.innerText("#answer"), answer);
      assert.equal(await p.innerText("#delta"), delay);
      await p.context().close();
    }
    // A height limit has no traveler to follow.
    const p = await open("effects.html#dubai-0");
    await p.waitForSelector('main[data-scenario="dubai-0"]:not([aria-busy])');
    assert.equal(await p.isVisible("#ride"), false);
    await p.context().close();
  },
};
try {
  const chosen = process.argv.slice(2);
  for (const name of chosen.length ? chosen : Object.keys(checks)) {
    await checks[name]();
    assert.deepEqual(faults, [], name);
    assert.deepEqual(wrong, [], name);
    console.log(engine, name, "passed");
  }
} finally {
  await browser.close();
}
