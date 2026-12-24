import { chromium } from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({viewport:{width:1440,height:980},reducedMotion:"reduce",locale:"ko-KR"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.text().includes("WebGLProgram"))errors.push(m.text())});
  await p.goto("http://127.0.0.1:8743/atlas.html");
  await p.waitForSelector("canvas");
  for(const [key,n,m] of [["london",92,128],["seoul",220,20]]){
    await p.waitForFunction(n=>document.querySelector("#affected")?.textContent===n+" / 240",n);
    await p.click("#arrive");
    assert.match(await p.innerText("#s0"),/도착/);
    assert.match(await p.innerText("#s1"),/남음/);
    await p.screenshot({path:"output/atlas-"+key+".png"});
    await p.click("#theme");
    await p.selectOption("#gate","1");
    assert.equal(await p.innerText("#affected"),m+" / 240");
    await p.selectOption("#person","239");
    assert.equal(await p.innerText("#extra"),"+0.00 km");
    if(key==="london")await p.click("#seoul");
  }
  await p.setViewportSize({width:390,height:844});
  await p.click("#reset");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
