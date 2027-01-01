import { chromium } from "playwright";
import { resolve, sep } from "node:path";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { scenario, variants, makeMeter } from "../moc-model.js";
const origin = "https://lab.invalid/";
const base = resolve(".");
const first = origin + "moc.html";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const failures = [],
  runs = { screens: 0, scenarios: 0, steps: 0 };
try {
  const p = await browser.newPage({
    locale: "ko-KR",
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 720 },
  });
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") failures.push(m.text());
  });
  await p.route("**/*", async (route) => {
    const u = new URL(route.request().url()),
      f = resolve(base, u.pathname.slice(1));
    if (
      u.origin + "/" !== origin ||
      !f.startsWith(base + sep) ||
      !/\.(css|js|html)$/.test(f)
    ) {
      failures.push(u.href);
      return route.abort();
    }
    return route.fulfill({ path: f });
  });
  await p.goto(first + "?scene=__proto__&case=x&date=bad");
  await p.waitForSelector("#workspace");
  await p.waitForFunction(() => document.querySelector("#map").width > 300);
  assert.equal(await p.getAttribute("html", "lang"), "ko");
  assert.equal(await p.inputValue("#date"), "2025-11-22");
  assert.equal(await p.locator("#date option").count(), 104);
  assert.equal(
    await p.locator("#scenes [aria-pressed=true]").getAttribute("data-scene"),
    "data",
  );
  const capture = async () => await p.locator("#map").screenshot();
  const before = await capture();
  const r = await p.locator("#map").boundingBox();
  await p.mouse.move(r.x + 220, r.y + 120);
  await p.mouse.down();
  await p.mouse.move(r.x + 316, r.y + 90, { steps: 5 });
  await p.mouse.up();
  const moved = await capture();
  assert(!before.equals(moved));
  await p.click("#reset");
  const firstReset = await capture();
  await p.click("#in");
  assert(!firstReset.equals(await capture()));
  await p.click("#reset");
  assert(firstReset.equals(await capture()));
  await p.locator("#map").press("ArrowRight");
  await p.locator("#map").blur();
  assert(!firstReset.equals(await capture()));
  await p.locator("#map").press("0");
  await p.locator("#map").blur();
  assert(firstReset.equals(await capture()));
  await p.click("#next");
  assert.equal(await p.textContent("#held"), "0.300");
  await p.click("#end");
  assert.equal(await p.textContent("#spent"), "0.300");
  await p.selectOption("#date", "2025-04-12");
  await p.waitForFunction(() =>
    document.querySelector("#v2").textContent.includes("169"),
  );
  await p.click("#auditTitle");
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#saveLog"),
  ]);
  const saved = await readFile(await download.path(), "utf-8");
  const ref = await scenario("data", "complete", "2025-04-12");
  assert.equal(saved, ref.log);
  async function submit(id, value) {
    await p.setInputFiles("#" + id + "Import", {
      name: "record.json",
      mimeType: "application/json",
      buffer: Buffer.from(value),
    });
    await p.waitForFunction((key) => {
      const msg = document.getElementById(key + "Info").textContent;
      return msg && !/읽는 중|Reading…|読込中/.test(msg);
    }, id);
  }
  await submit("receipt", saved);
  assert.equal(await p.getAttribute("#receiptInfo", "data-issue"), "no");
  await submit("receipt", saved.replace('"paid"', '"declined"'));
  assert.equal(await p.getAttribute("#receiptInfo", "data-issue"), "yes");
  await p.click("#auditTitle");
  await p.click('[data-scene="robot"]');
  await p.waitForSelector("#meterImport", { state: "attached" });
  await submit("meter", JSON.stringify(makeMeter("partial")));
  assert.equal(await p.textContent("#spent"), "0.480");
  await submit("meter", '{"claimedWh":900}');
  assert.equal(await p.getAttribute("#meterInfo", "data-issue"), "yes");
  assert.equal(await p.textContent("#spent"), "0.480");
  await p.click("#viewMode");
  assert(await p.isVisible("#flat"));
  for (const [width, height, lang] of [
    [320, 640, "en"],
    [390, 844, "ko"],
    [430, 932, "ja"],
    [768, 1024, "en"],
    [844, 390, "ko"],
    [1024, 768, "ja"],
    [1280, 720, "en"],
    [1440, 900, "ko"],
  ]) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    await p.click("#theme");
    runs.screens++;
    for (const [scene, cases] of Object.entries(variants)) {
      await p
        .locator('[data-scene="' + scene + '"]')
        .evaluate((el) => el.click());
      await p.waitForFunction(
        (s) =>
          document.querySelector("#scenes [aria-pressed=true]").dataset
            .scene === s,
        scene,
      );
      let controlTop = null;
      for (const key of cases) {
        const spec = await scenario(scene, key, "2025-04-12");
        await p
          .locator('[data-case="' + key + '"]')
          .evaluate((el) => el.click());
        await p.waitForFunction(
          (c) =>
            document.querySelector("#choices [aria-pressed=true]").dataset
              .case === c &&
            document.querySelector("#steps button:last-child").ariaCurrent ===
              "step",
          key,
        );
        runs.scenarios++;
        const values = await p.evaluate(() => {
          const q = (s) => document.querySelector(s);
          return [...document.querySelectorAll("#steps button")].map((el) => {
            el.click();
            const overflow = [
              ...document.querySelectorAll(
                "button, h1,h2,nav,.ind,.balances,.rule, #choices, .actors, .story",
              ),
            ]
              .filter(
                (k) => k.clientWidth > 0 && k.scrollWidth > k.clientWidth + 2,
              )
              .map((k) => k.id || k.className);
            return {
              width: document.documentElement.scrollWidth,
              overflow,
              top: Math.round(q("#play").getBoundingClientRect().top + scrollY),
              spent: q("#spent").textContent,
              held: q("#held").textContent,
              label: q("#headline").textContent,
              active: el.ariaCurrent,
            };
          });
        });
        for (const [idx, v] of values.entries()) {
          const msg = [scene, key, width, idx, JSON.stringify(v)].join(" ");
          assert(v.width <= width + 1, msg);
          assert.equal(v.overflow.length, 0, msg);
          assert.equal(v.active, "step", msg);
          assert.equal(v.spent, spec.history[idx].balance.spent, msg);
          assert.equal(v.held, spec.history[idx].balance.held, msg);
          assert(v.label.length > 1 && !/undefined|NaN/.test(v.label), msg);
          if (controlTop === null) controlTop = v.top;
          assert(
            Math.abs(controlTop - v.top) <= 2,
            msg + " baseline " + controlTop,
          );
          runs.steps++;
        }
      }
    }
  }
  await p.click("#help");
  assert(await p.isVisible("#dialog"));
  await p.keyboard.press("Escape");
  assert(!(await p.isVisible("#dialog")));
  assert.deepEqual(failures, []);
  console.log("MOC browser", runs);
} finally {
  await browser.close();
}
