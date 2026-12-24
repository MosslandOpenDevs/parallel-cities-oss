import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("output", { recursive: true });
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1480, height: 1020 },
    locale: "ko-KR",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:8743/street.html?render");
  await p.waitForFunction(() => window.seekStreet, null, { timeout: 7000 });
  for (const [name, t, k] of [
    ["street", 473, "cross"],
    ["aerial", 485, "air"],
    ["wheel", 499, "driver"],
    ["street-night", 475, "cross"],
  ]) {
    if (name === "street-night") await p.click("#theme");
    await p.evaluate(([t, k]) => window.seekStreet(t, k), [t, k]);
    await p.screenshot({ path: "output/" + name + ".png" });
  }
  await p.click("#one");
  assert.equal(await p.inputValue("#person"),"1276");
  assert.match(await p.innerText("#gap"),/15분 12.2초/);
  assert.match(await p.innerText("#cards"),/출구 도착.*진입로로 이동 중/s);
  await p.screenshot({path:"output/another-street.png"});
  await p.click("#ride");
  await p.click("#play");
  assert.match(await p.innerText("#cards"),/주행 중/);
  await p.screenshot({path:"output/another-ride.png"});
  await p.selectOption("#person","1055");
  assert.equal(await p.innerText("#gap"),"동시 도착");
  await p.click("#begin");
  await p.click("#finish");
  assert.equal((await p.innerText("#cards")).match(/출구 도착/g).length,2);
  await p.selectOption("#green", "24");
  assert.equal(await p.inputValue("#person"),"1055");
  await p.selectOption("#lanes", "1");
  await p.click("#red");
  await p.evaluate(() => window.seekStreet(430, "cross"));
  assert.match(await p.innerText("#phase"), /정지/);
  await p.click("#go");
  await p.evaluate(() => window.seekStreet(450, "air"));
  assert.match(await p.innerText("#phase"), /진행/);
  await p.click("#plot");
  const download = p.waitForEvent("download");
  await p.click("#method");
  await p.click("#csv");
  const dl = await download;
  assert.equal(dl.suggestedFilename(), "street.csv");
  let csv = "";
  for await (const bytes of await dl.createReadStream()) csv += bytes;
  assert.match(csv, /true,24,1,3772,closed,756,0,0,0/);
  await p.setViewportSize({ width: 390, height: 845 });
  await p.click("#one");
  await p.waitForTimeout(300);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
