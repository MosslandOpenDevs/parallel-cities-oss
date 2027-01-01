import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
import { readFile } from "node:fs/promises";
import { chromium, webkit, firefox } from "playwright";
import { verify } from "../agent-model.js";

const name = process.env.BROWSER ?? "chromium";
const browser = await { chromium, webkit, firefox }[name].launch(
  name === "chromium" ? { args: ["--enable-unsafe-swiftshader"] } : {},
);
const base = "https://demo.invalid/";
const errors = [];
const root = process.cwd() + sep;
const windows = [
  [1366, 768, "ko"],
  [320, 640, "en"],
  [390, 844, "ko"],
  [820, 1180, "ja"],
  [844, 390, "en"],
  [1440, 900, "ja"],
];
try {
  for (const [width, height, lang] of windows) {
    const touch = width < 1000;
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      locale: lang,
      colorScheme: width === 844 ? "dark" : "light",
      reducedMotion: touch ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", async (r) => {
      const url = new URL(r.request().url());
      const path = resolve("." + url.pathname);
      if (url.origin + "/" !== base || !path.startsWith(root)) {
        errors.push(url.href);
        return r.abort();
      }
      return url.pathname === "/favicon.ico"
        ? r.fulfill({ status: 204 })
        : r.fulfill({ path });
    });
    const tap = (sel) => (touch ? p.tap(sel) : p.click(sel));
    const check = async (stage) => {
      const issues = await p.evaluate(() => {
        const outside = [
          ...document.querySelectorAll(
            "button,p,h1,h2,a,dl,div,select,section,span",
          ),
        ].filter((el) => {
          if (!el.offsetWidth || el.classList.contains("sr")) return false;
          const b = el.getBoundingClientRect();
          return (
            b.left < -1 ||
            b.right > innerWidth + 1 ||
            el.scrollWidth > el.clientWidth + 3
          );
        });
        if (document.documentElement.scrollWidth > innerWidth)
          outside.push(document.documentElement);
        return outside
          .map((e) => [
            e.id || e.className || e.tagName,
            e.scrollWidth,
            e.clientWidth,
          ])
          .slice(0, 10);
      });
      assert.deepEqual(issues, [], stage + " at " + width);
      assert.deepEqual(errors, []);
    };
    const amount = async (id) =>
      (await p.innerText(id)).replace(/[^\d−+-]/g, "").replace("−", "-");
    await p.goto(base + "agent.html");
    assert.equal(await p.getAttribute("html", "lang"), lang);
    assert.equal(await amount("#net"), "-114");
    assert.equal(await amount("#swing"), "-173");
    await check("default");
    await tap("#why");
    assert.ok((await p.innerText("#content")).includes("2025-05-16"));
    assert.ok((await p.innerText("#content")).includes("+55"));
    await check("late listing");
    await p.keyboard.press("Escape");
    await tap("#one");
    assert.equal(await amount("#net"), "+42");
    await p.focus("#price");
    await p.keyboard.press("ArrowRight");
    assert.equal(await amount("#net"), "-10");
    await tap("#one");
    await tap("#reset");
    await tap("[data-year='2024']");
    assert.equal(await amount("#net"), "+488");
    await tap("[data-year='2025']");
    await p.selectOption("#mode", "learn");
    assert.equal(await amount("#net"), "-231");
    await check("learned rule");
    await p.selectOption("#mode", "each");
    await tap("#terms");
    await p.fill("#i-limit", "3");
    await tap("#apply");
    assert.equal(await amount("#net"), "0");
    await tap("#terms");
    await p.fill("#i-limit", "21");
    await tap("#apply");
    assert.equal(await p.locator("#dialog").isVisible(), true);
    await p.fill("#i-limit", "5");
    await p.fill("#i-cap", "60");
    await tap("#apply");
    await p.selectOption("#fault", "timeout");
    assert.equal(await amount("#held"), "4");
    assert.equal(await amount("#paid"), "56");
    assert.equal(await amount("#left"), "0");
    await p.selectOption("#fault", "retry");
    assert.equal(await amount("#paid"), "60");
    assert.equal(await amount("#held"), "0");
    assert.equal(await p.locator("#path b").count(), 4);
    await check("same request twice");
    await tap("#reset");
    await tap("[data-axis=swing]");
    await tap("#best");
    assert.equal(await amount("#swing"), "+102");
    await tap("#worst");
    const y = await p
      .locator("#play")
      .evaluate((e) => e.getBoundingClientRect().top + scrollY);
    await tap("#prev");
    await tap("#next");
    const y2 = await p
      .locator("#play")
      .evaluate((e) => e.getBoundingClientRect().top + scrollY);
    assert.ok(Math.abs(y2 - y) < 2);
    await tap("#play");
    await p.waitForFunction(
      () => document.querySelector("#seek").value !== "14",
    );
    await tap("#play");
    await tap("#journal");
    assert.equal(await p.locator("tbody tr").count(), 52);
    await tap("[data-day='14']");
    assert.equal(await p.locator("#seek").inputValue(), "14");
    await tap("#theme");
    await check("theme");
    await tap("#shared");
    await check("shared allowance");
    assert.equal(await p.inputValue("#poolCap"), "6");
    assert.equal(await p.locator("#poolHistory>div").count(), 4);
    await p.selectOption("#poolOutcome", "timeout");
    await p.selectOption("#poolFirst", "assay");
    const [poolLog] = await Promise.all([
      p.waitForEvent("download"),
      tap("#poolSave"),
    ]);
    const poolText = await readFile(await poolLog.path(), "utf8");
    const record = JSON.parse(poolText);
    assert.deepEqual(record.summary, {
      separate: 7,
      reserved: 3,
      overshoot: 1,
      settled: [],
      charged: 0,
      held: 3,
      available: 3,
    });
    await tap("#poolReset");
    const inputPool = (s) =>
      p.setInputFiles("#poolFile", {
        name: "pool.json",
        mimeType: "application/json",
        buffer: Buffer.from(s),
      });
    await inputPool(poolText.replace('"held":3', '"held":0'));
    await p.waitForSelector('#poolProof[data-match="false"]');
    assert.equal(await p.inputValue("#poolFirst"), "calendar");
    await inputPool(poolText);
    await p.waitForSelector('#poolProof[data-match="true"]');
    assert.equal(await p.inputValue("#poolOutcome"), "timeout");
    await p.focus("#poolCap");
    await p.keyboard.press("ArrowRight");
    await p.selectOption("#poolOutcome", "retry");
    assert.equal(await p.inputValue("#poolCap"), "7");
    await check("shared retries");
    await tap("#poolRestart");
    await check("reserved after restart");
    assert.equal(new URL(p.url()).searchParams.get("lab"), "restart");
    assert.match(await p.innerText("#rsNum1"), /^3/);
    await tap('[data-rs="pass"]');
    assert.match(await p.innerText("#rsNum0"), /^3/);
    await tap('[data-rs="decline"]');
    assert.match(await p.innerText("#rsNum0"), /^4/);
    await tap('[data-limit="7"]');
    await tap('[data-stage="1"]');
    assert.match(await p.innerText("#rsNum1"), /^7/);
    await tap('[data-stage="2"]');
    await tap("#rsMore summary");
    assert.equal(await p.locator("#rsRows>div").count(), 7);
    const [restartLog] = await Promise.all([
      p.waitForEvent("download"),
      tap("#rsSave"),
    ]);
    const log = await readFile(await restartLog.path(), "utf8");
    assert.deepEqual(JSON.parse(log).summary, {
      charged: 4,
      held: 0,
      available: 3,
    });
    const inputRestart = (s) =>
      p.setInputFiles("#rsFile", {
        name: "restart.json",
        mimeType: "application/json",
        buffer: Buffer.from(s),
      });
    await inputRestart(log);
    await p.waitForSelector('#rsNotice[data-state="match"]');
    await inputRestart(log.replace('"charged": 4', '"charged": 5'));
    await p.waitForSelector('#rsNotice[data-state="error"]');
    assert.equal(
      await p.getAttribute('[data-rs="pending"]', "aria-pressed"),
      "true",
    );
    await check("restart, seven entries");
    await tap("#rsBack");
    assert.equal(await p.inputValue("#poolCap"), "7");
    assert.equal(new URL(p.url()).searchParams.has("lab"), false);
    await check("shared again");

    await tap("#close");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      tap("#save"),
    ]);
    const raw = await readFile(await download.path(), "utf8");
    assert.ok(verify(raw).ok);
    const send = (s) =>
      p.setInputFiles("#file", {
        name: "sample.json",
        mimeType: "application/json",
        buffer: Buffer.from(s),
      });
    await send(raw.replace('"base":4070', '"base":4069'));
    await p.waitForSelector("#proof.bad");
    await send(raw);
    await p.waitForSelector("#proof.good");
    await tap("#inspect");
    await tap("#tamper");
    assert.ok((await p.innerText("#proof")).length > 4);
    await tap("#trust");
    await p.waitForSelector("#profiles .profile");
    assert.deepEqual(await p.locator("#profiles .figure").allTextContents(), [
      "64.3%",
      "61.5%",
    ]);
    await tap("#showAll");
    assert.equal(await p.locator(".tiles .hidden").count(), 0);
    await tap("#perfect");
    assert.equal(await p.locator(".tiles .hidden").count(), 25);
    await p.selectOption("#weeks", "13");
    assert.ok((await p.innerText("#spin")).includes("20"));
    await tap("#defer");
    await check("small sample");
    await tap("#reset");
    await tap("[data-domain='robot']");
    assert.equal(await p.locator("#instances .compass").count(), 16);
    const rates = await p.locator("#profiles .figure").allTextContents();
    assert.notEqual(rates[0], rates[1]);
    await p.selectOption("#width", "100");
    await p.selectOption("#force", "4");
    assert.equal(
      await p.locator(".profile .figure").first().innerText(),
      "100.0%",
    );
    await p.selectOption("#force", "24");
    await check("timeline cross-check");
    await p.selectOption("#language", lang === "ja" ? "ko" : "ja");
    assert.equal(await p.inputValue("#force"), "24");
    await p.reload();
    assert.equal(await p.inputValue("#force"), "24");
    await tap("[data-domain=city]");
    await tap("#spend");
    await p.waitForSelector("#net");
    assert.equal(await amount("#net"), "-114");
    await check("return");
    {
      await tap("#best");
      await tap("#map");
      await p.waitForSelector("#date");
      assert.match(await p.innerText("#date"), /22/);
      await p.waitForSelector("#loading[hidden]", {
        state: "attached",
        timeout: 30000,
      });
      assert.ok(p.url().includes("date=2025-11-22"));
      assert.ok(await p.locator("#goHomeText").isVisible());
      assert.ok((await p.innerText("#goHomeText")).trim().length > 1);
      await tap("#goHome");
      await p.waitForSelector("#swing");
      assert.equal(await amount("#swing"), "+102");
      await check("map return");
    }
    await p.close();
    console.log(name, width, height, lang, "OK");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
