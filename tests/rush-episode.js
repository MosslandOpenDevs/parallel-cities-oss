import { chromium } from "playwright";
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";

const browser = await chromium.launch({args:["--enable-gpu","--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({hasTouch:true,reducedMotion:"reduce"});
  const faults = [];
  page.on("pageerror", e => { faults.push(e.message); console.error(e.message); });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    const path = resolve("." + url.pathname);
    if (url.hostname !== "demo.invalid" || !path.startsWith(process.cwd()+sep)) return route.abort();
    return route.fulfill({path});
  });
  // Keep the map pending while checking the two actions that need computed trips.
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route("**/seoul.json", async route => {
    await gate;
    await route.fallback();
  }, {times:1});
  await page.goto("https://demo.invalid/rush.html?lang=en", {waitUntil:"domcontentloaded"});
  await page.waitForSelector("#waitLink:visible");
  await page.click("#method");
  for (const selector of ["#waitLink","#csv"]) {
    assert.equal(await page.isDisabled(selector),true);
    assert.ok((await page.innerText(selector)).trim());
  }
  resume();
  await page.waitForSelector("#waitLink:enabled");
  assert.equal(await page.isEnabled("#csv"),true);
  await page.tap("#waitLink");
  assert.equal(await page.evaluate(() => document.activeElement.id),"transferTitle");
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
      assert.equal(await page.locator("#lossRows button").count(),3);
      for (const [edge,stamp,before,after] of [
        [537805399,"11:59",23,541],[539905378,"09:32",0,347],[538605385,"08:41",0,128],
      ]) {
        const item = page.locator('[data-edge="'+edge+'"]');
        assert.ok((await item.boundingBox()).height>=44);
        if (width===1440) {await item.focus();await page.keyboard.press("Enter");}
        else await item.tap();
        assert.equal(await page.innerText("#clock"),stamp);
        assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
        assert.deepEqual((await page.locator("#overlay b:visible").allTextContents())
          .map(s=>Number(s.match(/\d+/)[0])),[before,after]);
        assert.ok((await page.innerText("#edgeReturn")).includes("+"+(after-before)));
        if (edge===537805399) {
          const activate = async id => {
            if (width === 1440) {
              await page.focus("#"+id);
              await page.keyboard.press("Enter");
            } else await page.tap("#"+id);
          };
          await activate("altCapacity");
          assert.match(await page.innerText("#shiftLocal"),/541 → 552/);
          assert.match(await page.innerText("#shiftNetwork"),/968 → 883/);
          assert.match(await page.innerText("#queueGap"),/11:59/);
          assert.equal(await page.getAttribute("#altCapacity","aria-pressed"),"true");
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
          const at = new URL(page.url()).hash.split("at=")[1];
          await activate("spanOpen");
          assert.match(await page.innerText("#shiftLocal"),/119 → 112/);
          assert.match(await page.innerText("#shiftNetwork"),/437 → 330/);
          assert.match(await page.innerText("#shiftElsewhere"),/27\.26.*-2\.99.*2\.63.*-39\.63/);
          assert.match(await page.innerText("#queueGap"),/06:09.*\+10/);
          if (width===390 && lang==="ko") {
            await page.reload();
            await page.waitForSelector("#spanPeak");
            assert.match(await page.innerText("#queueGap"),/06:09/);
          }
          await activate("spanBefore");
          assert.match(await page.innerText("#queueGap"),/05:55/);
          await activate("spanAfter");
          assert.match(await page.innerText("#queueGap"),/06:33/);
          await activate("spanPlay");
          await page.waitForTimeout(180);
          await activate("spanPlay");
          const frozenTime = await page.inputValue("#spanSeek");
          await page.waitForTimeout(120);
          assert.equal(await page.inputValue("#spanSeek"),frozenTime);
          await page.focus("#spanSeek");
          await page.keyboard.press("ArrowRight");
          assert.notEqual(await page.inputValue("#spanSeek"),frozenTime);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
          await activate("spanPeak");
          await activate("spanOpen");
          assert.match(await page.innerText("#queueGap"),/11:59/);
          await activate("altRoute");
          assert.match(await page.innerText("#shiftNetwork"),/968 → 1,409/);
          await activate("shiftJump");
          assert.match(await page.innerText("#shiftLocal"),/5386 → 5385 .*0 → 260/);
          assert.ok(page.url().includes("at="+at+"&spill=1"));
          if (lang==="ko" && width===390) {
            await page.reload();
            await page.waitForSelector("#shiftExit");
            assert.match(await page.innerText("#shiftLocal"),/0 → 260/);
          }
          await activate("shiftJump");
          assert.match(await page.innerText("#shiftLocal"),/541 → 546/);
          await activate("shiftExit");
          assert.ok(!page.url().includes("alt="));
          assert.equal(await page.innerText("#clock"),stamp);
          assert.ok((await page.innerText("#edgeReturn")).includes("+518"));
        }
        await page.keyboard.press("Enter");
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.edge),String(edge));
      }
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
      for (const [id,time,gap] of [
        ["fork","04:43","0.0"],["waitBegin","11:53","+28.8"],
        ["waitLeave","35:03","+1,417.8"],["tripEnd","41:46","+1,420.1"],
      ]) {
        await page.tap("#"+id);
        assert.equal(await page.innerText("#tripClock"),time);
        assert.equal(await page.innerText("#clock"),time);
        assert.ok((await page.innerText("#tripGap")).includes(gap));
        assert.equal(await page.getAttribute("#"+id,"aria-current"),"true");
        assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      }
      assert.equal(await page.getAttribute("#timeDelta","data-complete"),"true");
      for (const value of ["+1,638.6","+218.5","+1,420.1"])
        assert.ok((await page.innerText("#timeDelta")).includes(value));
      for (const [id,stamp,state] of [
        ["drive0","11:36","moving"],["wait0","06:16","waiting"],
        ["drive1","36:39","moving"],["wait1","23:28","waiting"]]) {
        const button = page.locator("#"+id);
        assert.ok((await button.boundingBox()).height>=44);
        assert.ok(await button.getAttribute("aria-label"));
        if (width===1440) {await button.focus();await page.keyboard.press("Enter");}
        else await button.tap();
        assert.equal(await page.innerText("#clock"),stamp);
        assert.equal(await page.getAttribute("#timeDelta","data-complete"),"false");
        assert.equal(await page.locator("#overlay b").nth(+id.at(-1)).getAttribute("data-state"),state);
        assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      }
      assert.equal(await page.locator(".costRow").first().getAttribute("data-state"),"arrived");
      assert.equal(await page.locator(".costRow").last().getAttribute("data-state"),"active");
      await page.tap("#tripEnd");
      const arena = await page.locator("#arena").boundingBox();
      assert.ok(arena.y >= -1 && arena.y + arena.height <= height);
      await page.tap("#pairZoom");
      assert.equal(await page.getAttribute("#pairZoom","aria-pressed"),"false");
      await page.tap("#pairZoom");
      assert.equal(await page.getAttribute("#pairZoom","aria-pressed"),"true");
      assert.equal(await page.innerText("#clock"),"41:46");
      await page.tap("#waitClip");
      assert.equal(await page.getAttribute("#waitClip","aria-pressed"),"true");
      if (width === 390 && lang === "ko") {
        await page.waitForSelector('#waitClip[aria-pressed="false"]',{timeout:18000});
        assert.equal(await page.innerText("#clock"),"35:03");
        assert.equal(await page.getAttribute("#waitLeave","aria-current"),"true");
      } else {
        await page.tap("#waitClip");
        const stopped = await page.innerText("#clock");
        await page.waitForTimeout(100);
        assert.equal(await page.innerText("#clock"),stopped);
      }
      assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      await page.click("#wide");
      await page.click("#resumeCar");
      assert.equal(await page.locator("#overlay b:visible").count(),2);
      for (const [id,stamp,phase,state] of [
        ["beforeWait","11:38","before","moving"],
        ["waitBegin","11:53","waiting","waiting"],
        ["waitLeave","35:03","after","moving"],
        ["afterWait","35:18","after","moving"],
      ]) {
        await page.tap("#"+id);
        assert.equal(await page.innerText("#tripClock"),stamp);
        assert.equal(await page.getAttribute("#waitContext","data-phase"),phase);
        assert.equal(await page.getAttribute("#overlay b:last-child","data-state"),state);
        assert.ok((await page.innerText("#impact")).includes(phase==="after"?"+1,389.0":"0.0"));
      }
      await page.tap("#contextPlay");
      await page.waitForTimeout(280);
      await page.tap("#contextPlay");
      const frozen = await page.innerText("#clock");
      await page.waitForTimeout(180);
      assert.equal(await page.innerText("#clock"),frozen);
      assert.equal(await page.getAttribute("#contextPlay","aria-pressed"),"false");
      assert.equal(await page.getAttribute("#waitClip","aria-pressed"),"false");
      await page.tap("#contextPlay");
      if (width === 390 && lang === "ko") {
        await page.waitForSelector('#contextPlay[aria-pressed="false"]',{timeout:24000});
        assert.equal(await page.innerText("#clock"),"35:18");
        assert.equal(await page.getAttribute("#play","aria-pressed"),"false");
      } else {
        await page.tap("#waitBegin");
        assert.equal(await page.getAttribute("#contextPlay","aria-pressed"),"false");
      }
      await page.tap("#tripSeek");
      const stamp = await page.innerText("#clock");
      assert.equal(stamp,await page.innerText("#tripClock"));
      assert.notEqual(stamp,"41:46");
      await page.focus("#tripSeek");
      await page.keyboard.press("ArrowRight");
      assert.notEqual(stamp,await page.innerText("#clock"));
      await page.tap("#tripPlay");
      await page.tap("#waitLink");
      assert.equal(await page.getAttribute("#tripPlay","aria-pressed"),"false");
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.click("#wide");
      assert.equal(await page.isVisible("#journey"),false);
      console.log(lang,width,await page.innerText("#episodeLabel"));
    }
    await page.selectOption("#close","1");
    await page.click("#gapEnd");
    assert.equal(await page.innerText("#clock"),"16:16");
    await page.selectOption("#close","-1");
    await page.waitForSelector("#episode",{state:"hidden"});
    assert.equal(await page.locator("#waitRows button").count(),0);
    assert.equal(await page.locator("#lossRows button").count(),0);
    assert.equal(await page.isVisible("#edgeReturn"),false);
  }
  assert.deepEqual(faults,[]);
} finally { await browser.close(); }
