import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("output",{recursive:true});
const b=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
 const p=await b.newPage({viewport:{width:1280,height:820},reducedMotion:"reduce",locale:"ko-KR"});
 const errors=[];
 p.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
 await p.goto("http://127.0.0.1:8743/earth.html");
 await p.waitForSelector("canvas");
 const snap=name=>p.screenshot({path:"output/world-"+name+".png"});
 await snap("globe");
 await p.click("#mini");
 for(const key of ["newyork","tokyo","paris","dubai"]){
   await p.click("#go"+key[0].toUpperCase()+key.slice(1));
   await p.waitForSelector("#controls",{timeout:20000});
   for(const s of [8,12,19]){
     await p.locator("#seek").evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event("input"))},s);
     await snap(key+s);
   }
   console.log(key,await p.innerText("#labels"));
   await p.click("#enter");
   const child=p.frameLocator("#city");
   await child.locator("#reset").click();
   if(key==="dubai"){
     await child.locator("#gate").selectOption("48");
     assert.equal(await child.locator("#right").innerText(),"48 m");
   }else await child.locator("#arrive").click();
   await snap(key+"-atlas");
   await p.click("#back");
 }
 await p.setViewportSize({width:390,height:844});
 await p.waitForTimeout(350);
 await snap("mobile");
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);
}finally{await b.close()}
