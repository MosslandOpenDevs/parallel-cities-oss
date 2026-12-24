import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("output",{recursive:true});
const b=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p=await b.newPage({viewport:{width:1280,height:800},reducedMotion:"reduce",locale:"ko-KR"});
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
  await p.goto("http://127.0.0.1:8743/street.html#fly");
  await p.waitForSelector("#cinema",{timeout:9000});
  assert.match(await p.innerText("#hold"),/재생/);
  for(const s of [0,4,6.6,8,10.8,13]){
    await p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"))},s);
    await p.locator("#board").screenshot({path:"output/dive-"+s+".png"});
  }
  await p.click("#skip");
  assert.equal(await p.isVisible("#cinema"),false);
  await p.setViewportSize({width:390,height:844});
  await p.selectOption("#person","1055");
  await p.click("#descend");
  assert.match(await p.innerText("#alt"),/1055/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#cinema"),false);
  assert.deepEqual(errors,[]);
} finally {await b.close()}
