// Serve local modules from a synthetic origin. No third-party API requests.
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
import { chromium } from "playwright";
import { cities } from "../world-model.js";
import { ids, sampleDays, run } from "../counters-model.js";
import { names, evaluate, limits } from "../reach-model.js";

const errors = [],
  base = "https://demo.invalid/";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const screens = [
  [320, 690, "en"],
  [390, 844, "ko"],
  [820, 1180, "ja"],
  [844, 390, "ko"],
  [1024, 768, "en"],
  [1440, 900, "ja"],
];
async function create(fallback = false) {
  const page = await browser.newPage({
    locale: "ko-KR",
    hasTouch: true,
    acceptDownloads: true,
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push(e.stack || e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url()),
      file = resolve("." + u.pathname);
    if (
      u.origin !== "https://demo.invalid" ||
      !file.startsWith(process.cwd() + sep)
    ) {
      errors.push("Unexpected network origin");
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  if (fallback)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type.startsWith("webgl") ? null : get.call(this, type, ...rest);
      };
    });
  return page;
}
function check(page) {
  return page.evaluate(() => {
    const problems = [];
    for (const e of document.querySelectorAll(
      "body,main,header,section,aside,button,footer,.controls,.topics,.origin,.bar,.transport,#decision,#sky,#toolbar,#result,#graph,#calendar,.trackRow,dialog[open]",
    )) {
      if (!e.offsetWidth || e.closest("[hidden]")) continue;
      if (e.scrollWidth > e.clientWidth + 2)
        problems.push([
          e.id || e.className || e.textContent.slice(0, 12),
          e.scrollWidth,
          e.clientWidth,
        ]);
    }
    if (document.documentElement.scrollWidth > innerWidth + 1)
      problems.push(["page", document.documentElement.scrollWidth, innerWidth]);
    if (
      /undefined|NaN|Infinity|\[object Object\]/.test(document.body.innerText)
    )
      problems.push("missing value");
    return problems;
  });
}
async function layout(page, tag) {
  const issues = await check(page);
  assert.deepEqual(issues, [], tag + " " + JSON.stringify(issues));
}
async function csv(page, id, rows) {
  const waiting = page.waitForEvent("download");
  await page.click("#" + id);
  const file = await waiting;
  const stream = await file.createReadStream();
  let data = "";
  for await (const b of stream) data += b.toString();
  const lines = data.trim().split(/\r?\n/);
  assert.equal(lines.length - 1, rows, file.suggestedFilename());
  assert(!/undefined|NaN|Infinity/.test(data));
  await file.delete();
}
async function baseCase(p, name, query = "") {
  await p.goto(base + name + ".html?" + query);
  await p.waitForFunction(
    () => document.querySelector("#result b")?.textContent.length,
  );
  assert.deepEqual(errors, []);
}
const choice = async (p, group, i, attr = "data-option") =>
  p
    .locator("#" + group + " button[" + attr + "]")
    .nth(i)
    .click();
const param = (p, key) => new URL(p.url()).searchParams.get(key);
async function allCases(p) {
  await baseCase(p, "world", "lang=en&view=map&motion=0");
  const n = await p.evaluate(
    async (ids) => {
      let total = 0;
      const el = (id) => document.getElementById(id);
      for (const id of ids) {
        el("browse").click();
        el("cityList")
          .querySelector('[data-city="' + id + '"]')
          .click();
        for (let j = 0; j < 4; j++) {
          el("topics").children[j].click();
          if (
            el("allOutcomes").children.length !== 36 ||
            !el("geography").querySelector("svg") ||
            el("calendar").querySelectorAll("[data-day]").length !== 56
          )
            throw Error(id);
          for (let k = 0; k < 3; k++) {
            el("plans").children[k].click();
            if (
              el("plans").children[k].getAttribute("aria-pressed") !== "true" ||
              /NaN|undefined|Infinity/.test(el("result").textContent) ||
              !el("result").querySelector("b")?.textContent
            )
              throw Error(id + " plan " + k);
            total++;
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      return total;
    },
    cities.map((c) => c.id),
  );
  assert.equal(n, 432);
  console.log(n, "city and weather options");
  await baseCase(p, "counters", "lang=ja&view=flat&motion=0");
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    await choice(p, "cities", i, "data-place");
    assert.equal(param(p, "city"), id);
    const days = sampleDays(id);
    assert.equal(await p.locator("#calendar button").count(), days.length);
    const result = await p.evaluate(() => {
      const get = (id) => document.getElementById(id);
      let total = 0;
      for (let k = 0; k < 3; k++) {
        get("plans").children[k].click();
        const count = get("calendar").children.length;
        for (let j = 0; j < count; j++) {
          get("calendar").children[j].click();
          const date = get("date").value,
            table = get("rows");
          if (
            !date ||
            !table.querySelector("tr.active") ||
            !get("diagram").innerHTML.length ||
            /NaN|undefined/.test(get("result").textContent)
          )
            throw Error(date + " " + k);
          total++;
        }
      }
      return [total, get("rows").children.length];
    });
    assert.deepEqual(result, [
      days.length * 3,
      run(id, days.at(-1), 2).frames.length,
    ]);
  }
  console.log("750 city counter dates and plans");
  await baseCase(p, "reach", "lang=ko&view=map&motion=0");
  let cases = 0;
  for (const id of names) {
    await p.selectOption("#city", id);
    const results = await p.evaluate(() => {
      const get = (id) => document.getElementById(id),
        out = [];
      for (let i = 0; i < 3; i++) {
        get("modes").children[i].click();
        for (let j = 0; j < 3; j++) {
          get("limits").children[j].click();
          for (let k = 0; k < 5 - i; k++) {
            get("options").children[k].click();
            const score = get("result").querySelector("b strong").textContent;
            if (
              !get("overhead").querySelector("svg") ||
              get("dots").children.length !== 48
            )
              throw Error("missing result");
            out.push([i, j, k, Number(score)]);
          }
        }
      }
      return out;
    });
    for (const [i, j, k, score] of results) {
      const expected = evaluate(
        id,
        ["radius", "second", "closed"][i],
        k,
        limits[j],
      );
      assert.equal(score, expected.after);
      cases++;
    }
  }
  assert.equal(cases, 288);
  console.log(cases, "district settings");
}
async function interaction(p, name) {
  const reach = name === "reach",
    weather = name === "world";
  const page2d = weather ? "geography" : reach ? "overhead" : "diagram";
  await baseCase(
    p,
    name,
    "lang=ko&motion=1&city=" +
      (reach ? "nairobi" : weather ? "singapore" : "paris"),
  );
  assert.equal(await p.isDisabled("#scene"), false);
  await p.click("#in");
  await p.click("#out");
  await p.focus("#model");
  await p.keyboard.press("ArrowLeft");
  await p.click("#reset");
  await p.click(weather || reach ? "#map" : "#flat");
  assert(await p.isVisible("#" + page2d));
  await p.click("#scene");
  assert(await p.isVisible("#model"));
  await p.click("#theme");
  await p.click("#motion");
  await p.click("#motion");
  for (const [width, height, lang] of screens) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    assert.equal(await p.getAttribute("html", "lang"), lang);
    await layout(p, name + " " + width + " " + lang);
    if (reach) {
      await p.tap("#top");
      await p.tap("#reset");
      await p.selectOption("#city", "yaounde");
      await choice(p, "modes", 1);
      await choice(p, "options", 2);
      await choice(p, "limits", 2);
      await p.selectOption("#pick", {index:47});
      assert.equal(
        await p.getAttribute("#dots [data-index='47']", "aria-pressed"),
        "true",
      );
      await p.click("#map");
      await p.locator("#trails [data-o]").first().dispatchEvent("click");
      assert.equal(await p.inputValue("#pick"), "0");
      await p.click("#highlight");
      await p.focus("#position");
      await p.keyboard.press("End");
      assert.equal(await p.inputValue("#position"), "1000");
      await p.click("#scene");
      await p.tap("#next");
    } else {
      if (weather) {
        await p.tap("#browse");
        await p.fill("#search", "Tokyo");
        assert.equal(await p.locator("#cityList button").count(), 1);
        await p.tap("#cityList button");
        await choice(p, "topics", 2, "data-topic");
        await p.selectOption("#date", "12");
      } else {
        await choice(p, "cities", 0, "data-place");
        await p.selectOption("#date", "2025-08-05");
        await p.focus("#hour");
        await p.keyboard.press("Home");
        await p.keyboard.press("ArrowRight");
        await p.keyboard.press("ArrowRight");
        assert.equal(await p.inputValue("#hour"), "5");
        await p.keyboard.press("ArrowLeft");
        assert.equal(await p.inputValue("#hour"), "1");
        await choice(p, "switch", 0);
        await choice(p, "cities", 7, "data-place");
      }
      await choice(p, "plans", 2);
      await p.focus("#hour");
      await p.keyboard.press("Home");
      await p.tap("#forward");
      await p.tap("#backHour");
      assert.equal(await p.inputValue("#hour"), "0");
    }
    await p.tap("#method");
    assert(await p.isVisible("#notes"));
    await layout(p, name + " method " + width);
    await p.keyboard.press("Escape");
    assert(!(await p.isVisible("#notes")));
    await p.selectOption("#speed", "4");
    await p.tap("#play");
    await p.waitForFunction(
      (id) => Number(document.getElementById(id).value) > 0,
      reach ? "position" : "hour",
    );
    await p.tap("#play");
    await layout(p, name + " replay " + width);
    assert.deepEqual(errors, []);
  }
  if (reach) await csv(p, "export", 48);
  else {
    if (weather) await p.click("#method");
    await csv(p, "exportDay", 24);
    await csv(p, "exportSample", weather ? 56 : 31);
    if (weather) await p.keyboard.press("Escape");
  }
  console.log(
    name,
    screens.length,
    "layouts, gestures, languages and downloads",
  );
}
try {
  const p = await create();
  await allCases(p);
  for (const name of ["world", "counters", "reach"]) await interaction(p, name);
  await p.close();
  const fallback = await create(true);
  for (const [name, el] of [
    ["world", "geography"],
    ["reach", "overhead"],
    ["counters", "diagram"],
  ]) {
    await baseCase(
      fallback,
      name,
      "lang=ja&city=constructor&plan=9&date=not-a-date",
    );
    assert(await fallback.isVisible("#" + el));
    assert(await fallback.isDisabled("#scene"));
    await fallback.click("#play");
    await fallback.click("#play");
    await fallback.click("#theme");
  }
  assert.deepEqual(errors, []);
  console.log("2D fallback passed");
} finally {
  await browser.close();
}
