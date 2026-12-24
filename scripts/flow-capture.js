import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("output", { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 1040 },
    locale: "ko-KR",
    colorScheme: "dark",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:8743/flow.html?render");
  await p.waitForFunction(() => window.seekFlow, null, { timeout: 7000 });
  for (const mode of ["flow", "live", "gain"]) {
    await p.evaluate((mode) => window.seekFlow(230, mode), mode);
    assert.equal(await p.innerText("#moving0"), "680명");
    assert.equal(await p.innerText("#moving1"), "680명");
    await p.screenshot({ path: "output/" + mode + ".png" });
  }
  await p.selectOption("#filter", "right");
  assert.equal(await p.locator("#zones button").count(), 3);
  await p.locator("#zones button").first().click();
  assert.match(await p.innerText("#verdict"), /N04/);
  const download = p.waitForEvent("download");
  await p.click("#csv");
  let csv = "";
  for await (const chunk of await (await download).createReadStream())
    csv += chunk;
  assert.equal(csv.split("\n").length, 35);
  await p.selectOption("#filter", "all");
  await p.click("#sky");
  await p.waitForSelector(".is3d", { timeout: 5000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: "output/sky.png" });
  await p.click("#gain");
  await p.click("#theme");
  await p.screenshot({ path: "output/flow-light.png" });
  await p.selectOption("#pair select >> nth=1", "A");
  assert.equal(await p.innerText("#total0"), await p.innerText("#total1"));
  await p.selectOption("#pair select >> nth=1", "base");
  assert.match(await p.innerText("#total1"), /0\.0분/);
  await p.click("#live");
  await p.click("#plus");
  await p.click("#center");
  await p.setViewportSize({ width: 375, height: 812 });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  await p.evaluate(() => window.seekFlow(1200, "live"));
  assert.equal(await p.innerText("#arrived0"), "680명");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
