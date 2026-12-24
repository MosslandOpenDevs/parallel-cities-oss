import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
    locale: "ko-KR",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(-500));
  });
  await p.goto("http://127.0.0.1:8743/portal.html?render");
  await p.waitForFunction(() => window.stage, null, { timeout: 7000 });
  for (const [name, mask, dual, follow] of [
    ["portal", 0, false, false],
    ["me", 4, true, false],
    ["follow", 4, true, true],
  ]) {
    await p.evaluate((v) => window.stage(v), {
      mask,
      dual,
      follow,
      time: 245,
      ratio: 0.5,
    });
    await p.screenshot({ path: "output/" + name + ".png" });
  }

  await p.click("#portal");
  await p.click("#none");
  assert.equal(await p.innerText("#right"), "0명 건널 수 있음");
  await p.locator("#wipe").focus();
  await p.keyboard.press("End");
  assert.equal(
    await p.locator("#rail").evaluate((el) => el.style.left),
    "100%",
  );
  await p.keyboard.press("Home");
  assert.equal(await p.locator("#rail").evaluate((el) => el.style.left), "0%");
  await p.click("#me");
  assert.equal(await p.innerText("#right"), "길 없음");
  await p.locator("#bridges button").nth(2).click();
  assert.equal(
    (await p.innerText("#right")).replaceAll("\u00a0", " "),
    "12분 59초",
  );
  await p.click("#all");
  assert.equal(await p.innerText("#left"), await p.innerText("#right"));
  await p.selectOption("#person", "680");
  await p.click("#best");
  assert.equal(
    await p.locator("#bridges button").first().getAttribute("aria-pressed"),
    "true",
  );
  await p.click("#none");
  await p.click("#pick");
  await p.locator("#scene").click({ position: { x: 530, y: 116 } });
  await p.locator("#scene").click({ position: { x: 810, y: 412 } });
  assert.equal(await p.inputValue("#person"), "681");
  assert.equal(await p.innerText("#right"), "길 없음");
  await p.click("#best");
  assert.notEqual(await p.innerText("#right"), "길 없음");
  await p.screenshot({ path: "output/portal-custom.png" });
  await p.click("#portal");
  await p.click("#all");
  await p.click("#theme");
  await p.click("#demo");
  await p.waitForTimeout(450);
  await p.click("#demo");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#me");
  await p.waitForTimeout(250);
  await p.screenshot({ path: "output/portal-mobile.png" });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await p.evaluate(() => window.story(20));
  assert.equal(await p.innerText("#rsub"), "도착 ✓");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
