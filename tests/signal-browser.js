import assert from "node:assert/strict";
import {chromium} from "playwright";
import {resolve,sep} from "node:path";
const browser=await chromium.launch();
try{
  const p=await browser.newPage({locale:"ja-JP",hasTouch:true,reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route("**/*",r=>{
    const u=new URL(r.request().url()),path=resolve("."+u.pathname);
    if(u.hostname!=="demo.invalid"||!path.startsWith(process.cwd()+sep)){
      errors.push("external request");return r.abort();
    }
    return r.fulfill({path});
  });
  const base="https://demo.invalid/signal.html";
  await p.goto(base+"?date=2025-04-13");
  assert.equal(await p.getAttribute("html","lang"),"ja");
  assert.ok(await p.isVisible("#error"));
  for(const [width,height] of [[320,700],[390,844],[844,390],[820,1180],[1366,768],[1440,900]]){
    await p.setViewportSize({width,height});
    for(const lang of ["ko","en","ja"]){
      await p.goto(base+"?lang="+lang+"&date=2025-04-12");
      assert.match(await p.innerText("#delta"),/-169/);
      assert.match(await p.innerText("#estimate"),/5.3/);
      assert.equal(await p.getAttribute("#checkout","href"),"moc.html?scene=data&lang="+lang+"&date=2025-04-12");
      await p.tap("#theme");await p.tap("#before");
      assert.equal(await p.isVisible("#yearly"),false);
      assert.equal(await p.isVisible("#schedule"),false);
      assert.equal(await p.locator("#evidence div").count(),2);
      await p.tap("#reveal");await p.tap("#next");
      assert.equal(await p.inputValue("#date"),"2025-04-19");
      await p.focus("#seek");await p.keyboard.press("ArrowLeft");
      assert.equal(await p.inputValue("#date"),"2025-04-12");
      await p.tap("#learn");
      await p.tap("#gain");assert.match(await p.innerText("#delta"),/\+/);
      await p.tap("#loss");assert.match(await p.innerText("#delta"),/-/);
      await p.tap("#wrong");
      await p.selectOption("#year","2024");await p.selectOption("#sample","9");
      await p.tap("#proof");await p.tap("#method");
      assert.equal(await p.locator("#evidence div").count(),3);
      const issues=await p.evaluate(()=>[...document.querySelectorAll("body,button,a,select,section,.line,#scores div")].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.tagName));
      assert.deepEqual(issues,[],lang+width+issues.join(","));
      assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector("#spark b")).animationName),"none");
      await p.tap("#play");await p.tap("#play");
    }
    console.log(width,"passed");
  }
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.selectOption("#language","ko");
  await p.focus("#seek");await p.keyboard.press("Home");await p.click("#play");
  await p.waitForFunction(()=>document.getElementById("seek").value==="1");
  await p.click("#play");
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
