import { chromium } from "playwright";
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";

const browser = await chromium.launch({args:["--enable-gpu","--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({reducedMotion:"reduce"});
  const faults = [];
  page.on("pageerror", e => { faults.push(e.message); console.error(e.message); });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    const path = resolve("." + url.pathname);
    if (url.hostname !== "demo.invalid" || !path.startsWith(process.cwd()+sep)) return route.abort();
    return route.fulfill({path});
  });
  for (const lang of ["ko","en","ja"]) {
    await page.goto("https://demo.invalid/rush.html?lang="+lang);
    await page.waitForSelector("#gapStart",{timeout:15000});
    assert.equal(await page.getAttribute("html","lang"),lang);
    for (const [width,height] of [[390,844],[820,1180],[1440,900]]) {
      await page.setViewportSize({width,height});
      for (const [id,time] of [["gapStart","03:17"],["gapEnd","35:33"]]) {
        await page.click("#"+id);
        assert.equal(await page.innerText("#clock"),time);
        assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
        assert.equal(await page.getAttribute("#"+id,"aria-current"),"true");
      }
      assert.match(await page.getAttribute("#graph","aria-label"), /03:17 – 35:33/);
      await page.focus("#toChart");
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"toMap");
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"toChart");
      await page.click("#graph");
      const selected = await page.innerText("#clock");
      assert.notEqual(selected,"35:33");
      await page.click("#toMap");
      assert.equal(await page.innerText("#clock"),selected);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.click("#play");
      assert.equal(await page.getAttribute("#play","aria-pressed"),"true");
      await page.click("#waitLink");
      assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      const paused = await page.innerText("#clock");
      await page.waitForTimeout(150);
      assert.equal(await page.innerText("#clock"),paused);
      const first = page.locator("#waitRows article").first();
      assert.equal(await first.getAttribute("data-crossing"),"1");
      assert.match(await first.innerText(),/1,420.1/);
      await first.locator('[data-target="entry"]').click();
      assert.equal(await page.innerText("#clock"),"23:28");
      assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      assert.equal(await page.locator("#overlay b:visible").count(),0);
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"transferTitle");
      await first.locator('[data-target="driver"]').click();
      assert.equal(await page.innerText("#clock"),"23:28");
      assert.equal(await page.locator("#overlay b:visible").count(),2);
      assert.match(await page.innerText("#overlay b:last-child"),/#581/);
      console.log(lang,width,await page.innerText("#episodeLabel"));
    }
    await page.selectOption("#close","1");
    await page.click("#gapEnd");
    assert.equal(await page.innerText("#clock"),"16:16");
    await page.selectOption("#close","-1");
    await page.waitForSelector("#episode",{state:"hidden"});
    assert.equal(await page.locator("#waitRows button").count(),0);
  }
  assert.deepEqual(faults,[]);
} finally { await browser.close(); }
