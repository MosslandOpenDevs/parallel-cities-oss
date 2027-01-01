import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { decisionFile } from "../market-model.js";
const engine = process.env.BROWSER || "chromium";
const browser = await { chromium, webkit, firefox }[engine].launch(
  engine === "chromium" ? { args: ["--enable-unsafe-swiftshader"] } : {},
);
const origin = "https://demo.invalid/";
const scenarios = [
  [1440, 900, "ko"],
  [820, 1180, "ja"],
  [390, 844, "en"],
  [320, 640, "ko"],
  [844, 390, "ja"],
];
const errors = [];
const root = resolve(".");
try {
  for (const [width, height, lang] of scenarios) {
    const touch = width < 1000;
    const page = await browser.newPage({
      viewport: { width, height },
      locale: lang,
      hasTouch: touch,
      reducedMotion: touch ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(7500);
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (!url.startsWith(origin)) {
        errors.push(url);
        return route.abort();
      }
      const path = resolve(new URL(url).pathname.slice(1));
      if (!path.startsWith(root + sep)) return route.abort();
      if (path.endsWith("/favicon.ico")) return route.fulfill({ status: 204 });
      return route.fulfill({ path });
    });
    const click = (s) => (touch ? page.tap(s) : page.click(s));
    const load = async (id, value) =>
      page.setInputFiles(id, {
        name: "record.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(value)),
      });
    const save = async (selector) => {
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        click(selector),
      ]);
      return JSON.parse(readFileSync(await download.path(), "utf8"));
    };
    const visible = async (label) => {
      const issues = await page.evaluate(() => {
        const list = [];
        if (document.documentElement.scrollWidth > innerWidth)
          list.push("page overflow");
        for (const el of document.querySelectorAll(
          "button,a,select,.meter,.panel,.policy,.badge,.net",
        )) {
          const box = el.getBoundingClientRect();
          if (
            !box.height ||
            !box.width ||
            getComputedStyle(el).visibility === "hidden"
          )
            continue;
          if (box.left < -1 || box.right > innerWidth + 1)
            list.push([el.id || el.className, "bounds", box.left, box.right]);
          if (
            el.scrollWidth > el.clientWidth + 2 &&
            el.clientWidth &&
            !el.matches("select")
          )
            list.push([
              el.id || el.className,
              "overflow",
              el.scrollWidth,
              el.clientWidth,
            ]);
        }
        const [a, b] = [...document.querySelectorAll("#map button")].map((el) =>
          el.getBoundingClientRect(),
        );
        if (
          a &&
          b &&
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom
        )
          list.push("map label overlap");
        return list;
      });
      assert.deepEqual(
        issues,
        [],
        label + " " + width + " " + JSON.stringify(issues),
      );
    };
    await page.goto(origin + "market.html");
    await page.waitForSelector("#map button");
    assert.equal(await page.getAttribute("html", "lang"), lang);
    await visible("start");
    assert.equal(await page.isVisible("#review"), false);
    assert.equal(await page.locator(".person").count(), 2);
    await click("#method");
    await page.waitForSelector("#dialog[open]");
    await page.keyboard.press("Escape");
    await click("[data-view='2d']");
    await click("#plus");
    await click("#restore");
    await click("#map button:first-of-type");
    assert.equal(await page.isVisible("#focusNote"), true);
    await click("#restore");
    if (await page.isEnabled("[data-view='3d']"))
      await click("[data-view='3d']");
    await click(".person:first-child");
    await click("#peak");
    assert.equal(await page.inputValue("#week"), "37");
    await click("#calendar");
    await click(".venueButton:first-of-type");
    assert.equal(await page.getAttribute("#map", "data-venue"), "baseball");
    await click("#restore");
    const source = await save("#save");
    assert.deepEqual(source, decisionFile(2024, 250));
    await click("#siteA");
    assert.equal(await page.inputValue("#week"), "40");
    assert.match(await page.innerText("#outcome"), /121/);
    assert.equal(await page.locator("#sensitivity.risk").count(), 0);
    await visible("result");
    await click("[data-stock='275']");
    assert.match(await page.innerText("#stableDetail"), /13/);
    await click("#switchDay");
    assert.equal(await page.locator("#sensitivity.risk").count(), 1);
    await click("[data-stock='250']");
    await click("#switchMode");
    assert.equal(await page.locator("#policySet button").count(), 3);
    await click("#applyVote");
    await visible("ballot");
    assert.match(await page.innerText(".choices"), /15 : 12/);
    assert.match(await page.innerText(".choices"), /1 : 2/);
    await click("[data-rule='0']");
    assert.equal(
      await page.getAttribute("#policySet button:first-child", "aria-pressed"),
      "true",
    );
    await click("#costExample");
    assert.match(await page.innerText("#netLabel"), /\+45/);
    await click("#applyVote");
    await click("[data-rule='1']");
    assert.match(await page.innerText("#netLabel"), /-7/);
    await click("#change");
    assert.equal(await page.inputValue("#week"), "51");
    assert.match(await page.innerText("#dayMessage"), /-7/);
    await click("#nextSplit");
    await click("#samples");
    assert.equal(await page.locator("#dialog tbody tr").count(), 7);
    for (const size of [5, 9, 7]) {
      await click('[data-near="' + size + '"]');
      assert.equal(await page.locator("#dialog tbody tr").count(), size);
    }
    await click("#close");
    await visible("mobile policy");
    const before = await page.inputValue("#week");
    await page.selectOption("#language", lang === "en" ? "ko" : "en");
    assert.equal(await page.inputValue("#week"), before);
    assert.match(await page.innerText("#netLabel"), /-7/);
    await click("#applyVote");
    await load("#voteFile", {
      schema: "mossland.decisions.v1",
      kind: "ballots",
      rows: [["G1", 1, 1]],
    });
    await page.waitForSelector(".choices button:disabled");
    assert.equal(await page.locator(".choices button:disabled").count(), 2);
    await click("#close");
    await click("#switchMode");
    await click("#compare summary");
    await page.waitForSelector("#stationPair");
    assert.equal(await page.locator("#stationPair option").count(), 107);
    await visible("network");
    await click("#cross");
    assert.equal(await page.inputValue("#count"), "7");
    await click("#undo");
    assert.equal(await page.inputValue("#count"), "8");
    await load("#import", source);
    await page.waitForSelector("#recordStatus:not(.risk)");
    assert.match(await page.innerText("#outcome"), /123/);
    source.rows[0][1]++;
    await load("#import", source);
    await page.waitForSelector("#recordStatus.risk");
    assert.match(await page.innerText("#outcome"), /123/);
    await click("#again");
    assert.equal(await page.isVisible("#plan"), true);
    await page.selectOption("#target", "2025");
    await click("#wait");
    await page.locator("#week").press("Home");
    await click("#play");
    await page.waitForFunction(
      () => +document.getElementById("week").value >= 1,
    );
    await click("#play");
    assert.equal(await page.getAttribute("#play", "aria-pressed"), "false");
    assert.deepEqual(errors, []);
    console.log("Jamsil", engine, width, height, lang, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
