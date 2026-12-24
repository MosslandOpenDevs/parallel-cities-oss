import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1480, height: 1080 },
    locale: "ko-KR",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:8743/rush.html?render");
  await p.waitForFunction(() => window.seekRush, null, { timeout: 9000 });
  await p.evaluate(() => window.seekRush(470));
  await p.screenshot({ path: "output/rush.png", fullPage: true });
  await p.click("#peak");
  await p.screenshot({ path: "output/queue.png" });

  assert.match(await p.innerText("#overlay"), /541대/);
  await p.click("#driver");
  await p.evaluate(() => window.seekRush(480));
  await p.screenshot({ path: "output/rush-me.png" });
  await p.selectOption("#close", "-1");
  assert.match(await p.innerText("#facts"), /0 \/ 2,040 \/ 0/);
  await p.selectOption("#cap", "2");
  await p.selectOption("#route", "off");
  await p.click("#theme");
  await p.click("#method");
  const download = p.waitForEvent("download");
  await p.click("#csv");
  let csv = "";
  for await (const chunk of await (await download).createReadStream())
    csv += chunk;
  assert.equal(csv.split("\n").length, 2041);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#wide");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
