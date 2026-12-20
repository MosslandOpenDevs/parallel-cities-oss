import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p = await browser.newPage({reducedMotion:"reduce"});
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("response", r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()); });
  const base = "http://127.0.0.1:8743/earth.html";
  for(const file of ["output/local.json","sel.json",".git/config","package-lock.json"]){
    assert.equal((await p.request.get(new URL(file,base).href)).status(),404);
  }
  await p.goto(base);
  await p.waitForSelector("#space canvas");
  for (const key of ["tokyo","seoul"]) {
    await p.goto(base+"#daily-"+key);
    await p.locator(`#pair[data-mode="${key}false"]`).waitFor();
    assert.equal(await p.locator("#life").getAttribute("aria-pressed"),"true");
    assert.equal(await p.locator("#credits").getAttribute("href"),"https://www.openstreetmap.org/copyright");
  }
  await p.goto(base+"#mini-london");
  await p.locator('#city[src$="#london"]').waitFor();
  await p.locator("#controls").waitFor();
  await p.click("#me");
  await p.waitForSelector("#who");
  assert.match(await p.innerText("#who"), /ANOTHER ME/);
  assert.deepEqual(errors,[]);
  console.log("Fragment navigation, map credit and traveler replay passed");
} finally {
  await browser.close();
}
