// The city ride and the rush hour: languages, widths, sizes, and what a
// visitor does.
//   node tests/pages-test.js [ride] [trip] [rush]
//   BROWSER=webkit node tests/pages-test.js
import * as playwright from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities } from "../atlas-model.js";
import { address, base as standard, cases } from "../effects-model.js";
import { peak, prepare, simulateRush } from "../rush-model.js";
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
const bottom = (page, id) =>
  page.evaluate(
    (id) => document.querySelector(id).getBoundingClientRect().bottom,
    id,
  );
/** Where things stand on the page, to see that nothing jumps. */
const places = (page, ids) =>
  page.evaluate(
    (ids) =>
      ids.map((id) => {
        const { top, height } = document
          .querySelector(id)
          .getBoundingClientRect();
        return [id, Math.round(top + scrollY), Math.round(height)].join(" ");
      }),
    ids,
  );
/** The chosen language reaches the address, the storage and the next page. */
async function language(path, texts) {
  const page = await open(path, { locale: "en-US" });
  await page.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await page.locator("h1").first().innerText(), texts.en);
  await page.selectOption("#language", "ja");
  assert.equal(await page.locator("h1").first().innerText(), texts.ja);
  assert.equal(await page.getAttribute("html", "lang"), "ja");
  assert.equal(new URL(page.url()).searchParams.get("lang"), "ja");
  await page.goto(base + path);
  await page.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await page.locator("h1").first().innerText(), texts.ja);
  await page.context().close();
  // The address wins over the stored choice and the browser.
  const other = await open(path + "?lang=ko", { locale: "ja-JP" });
  await other.waitForFunction(() => document.querySelector("h1").textContent);
  assert.equal(await other.locator("h1").first().innerText(), texts.ko);
  assert.equal(await other.inputValue("#language"), "ko");
  await other.context().close();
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
  async rush() {
    await language("rush.html", {
      ko: "다리를 닫으면 어디가 막힐까?",
      en: "Close a bridge: what jams?",
      ja: "橋を閉じると、どこが混む？",
    });
    const p = await open("rush.html");
    const ready = () => p.waitForSelector("#load", { state: "hidden" });
    await ready();
    await everywhere(p, "rush", "#arena, .key");
    // The answer, both maps and the button to play share a phone screen.
    for (const lang of languages) {
      await p.selectOption("#language", lang);
      assert.ok((await bottom(p, "#play")) <= 844, lang);
    }
    await p.selectOption("#language", "en");
    // Every closure says what the model says.
    const drivers = prepare(read("seoul").nodes);
    const spoken = (seconds) => {
      const s = Math.round(seconds),
        m = Math.floor(s / 60);
      return [m && m + " min", s % 60 && (s % 60) + " s"]
        .filter(Boolean)
        .join(" ");
    };
    for (const [closed, factor, adaptive] of [
      [0, 1, true],
      [1, 1, true],
      [2, 1.5, true],
      [0, 1, false],
      [-1, 0.75, true],
    ]) {
      await p.selectOption("#close", String(closed));
      await p.selectOption("#cap", String(factor).replace(/^0/, ""));
      await p.selectOption("#route", adaptive ? "on" : "off");
      const [a, b] = [-1, closed].map((k) =>
          simulateRush(drivers, k, factor, adaptive),
        ),
        text = (await p.innerText("#answer")).replaceAll("\u00a0", " ");
      assert.ok(
        text.includes(`holds ${peak(b).count.toLocaleString("en")} cars`),
        text,
      );
      const late = b.mean - a.mean;
      if (closed < 0) assert.match(text, /two cities are the same/);
      else
        assert.ok(
          text.includes(
            `${spoken(Math.abs(late))} ${late > 0 ? "longer" : "shorter"}`,
          ),
          `${text} / ${late}`,
        );
      assert.equal(
        (await p.innerText("#facts dd >> nth=0")).replaceAll("\u00a0", " "),
        `${spoken(a.mean)} → ${spoken(b.mean)}`,
      );
    }
    // Moving through the morning changes numbers, not places.
    const parts = ["#answer", "#arena", "#track", "#views", "#graph", "#facts"];
    const before = await places(p, parts);
    for (const time of [0, 300, 700, 1500, 2600]) {
      await p.locator("#time").evaluate((e, t) => {
        e.value = t;
        e.dispatchEvent(new Event("input"));
      }, time);
      assert.deepEqual(await places(p, parts), before, String(time));
    }
    await p.selectOption("#close", "0");
    await p.selectOption("#cap", "1");
    await p.click("#peak");
    assert.equal(await p.innerText("#clock"), "11:59");
    assert.match(await p.locator("#overlay").innerText(), /541 cars/);
    // The older pages are announced as Korean ones.
    assert.match(await p.innerText("#more"), /in Korean only/);
    assert.deepEqual(
      await p
        .locator("#more a")
        .evaluateAll((a) => a.map((e) => [e.getAttribute("href"), e.hreflang])),
      [
        ["street.html", "ko"],
        ["portal.html", "ko"],
      ],
    );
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
