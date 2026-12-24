import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
 const page=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:"reduce",locale:"ko-KR"});
 const errors=[];
 page.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
 page.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,500))});
 await page.goto("http://127.0.0.1:8743/earth.html");
 const snap=async id=>page.screenshot({path:"output/earth-"+id+".png"});
 await page.waitForSelector("#space canvas");
 await snap("globe");
 for(const key of ["seoul","london"]){
   if(key==="london"){await page.click("#style");await snap("day");}
   await page.click("#"+key,{timeout:5000});
   await page.waitForSelector("#controls",{timeout:12000});
   assert.equal(await page.innerText("#play"),"▶ 재생");
   await page.click("#mini");
   await page.click("#me");
   for(const s of [3,5,8,10,15,16,19,22,25]){
     await page.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"))},s);
     if(s===19){
       const cards=await page.locator("#labels b").allTextContents();
       assert.match(cards[0],/30 km.h · 정지 0대/);
       assert.ok(cards[1].includes(key==="seoul"?"168건":"100건"));
       assert.doesNotMatch(cards[1],/정지 0대/);
       assert.match(await page.innerText("#status"),/초간 [0-9]+ m와 [0-9]+ m 이동/);
     }
     await snap(key+s);
   }
   assert.match(await page.innerText("#labels"),/도착/);
   assert.match(await page.innerText("#status"),/늦게 도착합니다/);
   await page.click("#mini");
   await snap(key+"-ride");
   await page.click("#traffic");
   await page.selectOption("#traveler","239");
   await page.locator("#seek").evaluate(el=>{el.value=25;el.dispatchEvent(new Event("input"))});
   assert.match(await page.innerText("#who"),/도착 시간이 같습니다/);
   await page.click("#traffic");
   await page.click("#enter");
   await page.frameLocator("#city").locator("#arrive").click({timeout:5000});
   if(key==="london"){
     const child=page.frameLocator("#city");
     await child.locator("#seoul").click();
     await child.locator("#title").filter({hasText:"잠실대교"}).waitFor({timeout:12000});
     assert.equal(await child.locator("#gate").isVisible(),true);
   }
   await page.click("#back");

 }
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(300);
 await snap("mobile");
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.reload();
 await page.click("#goSeoul");
 await page.waitForFunction(()=>document.querySelector("#seek").valueAsNumber===25 &&
   !document.querySelector("#labels").hidden,null,{timeout:100000});
 await snap("mobile-split");
 await page.click("#home");
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
