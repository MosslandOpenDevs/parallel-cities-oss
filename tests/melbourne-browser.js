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
      errors.push("nonlocal resource");return r.abort();
    }
    return r.fulfill({path});
  });
  const base="https://demo.invalid/melbourne.html";
  await p.goto(base+"?date=bad");
  assert.equal(await p.getAttribute("html","lang"),"ja");
  assert.ok(await p.isVisible("#error"));
  for(const [width,height] of [[320,700],[390,844],[820,1180],[844,390],[1366,768],[1440,900]]){
    await p.setViewportSize({width,height});
    for(const lang of ["ko","en","ja"]){
      await p.goto(base+"?lang="+lang);
      assert.equal(await p.getAttribute("#home","href"),"world.html?lang="+lang);
      assert.equal(await p.getAttribute("#motion","aria-pressed"),"false");
      assert.equal(await p.locator("#rows tr").count(),6);
      assert.equal(await p.isVisible("#totals"),false);
      await p.tap("#theme");
      const position=()=>p.evaluate(()=>document.querySelector("#control").getBoundingClientRect().top+scrollY);
      const top=await position();
      assert.ok(await p.isDisabled("#targetTime"));
      await p.tap("#chooseB");
      assert.match(await p.innerText("#result"),/4/);
      assert.match(await p.innerText("#unitB"),/52/);
      assert.equal(await p.locator("#rows tr").count(),7);
      assert.ok(Math.abs(await position()-top)<2,"shift "+lang+width);
      await p.tap("#advance");await p.focus("#chooseA");await p.keyboard.press("Enter");
      assert.match(await p.innerText("#unitA"),/56/);
      await p.selectOption("#rate","3");assert.match(await p.innerText("#unitA"),/84/);
      await p.selectOption("#lag","3");assert.equal(await p.getAttribute("#timeline","max"),"10");
      await p.selectOption("#date","2025-02-28");
      await p.focus("#timeline");await p.keyboard.press("End");await p.tap("#advance");
      assert.match(await p.innerText("#clock"),/21:00/);
      await p.tap("#prev");await p.tap("#next");
      await p.tap("#jump");assert.ok(await p.isDisabled("#chooseB"));
      await p.selectOption("#date","2025-02-01");
      await p.selectOption("#lag","1");
      await p.tap("#scan");
      assert.equal(await p.locator("#hours button").count(),13);
      assert.ok(await p.isDisabled("#gap"));
      await p.locator("#hours button").nth(5).tap();
      assert.match(await p.innerText("#sourceTime"),/B \+294/);
      assert.match(await p.innerText("#targetTime"),/A \+174/);
      await p.focus("#sourceTime");await p.keyboard.press("Enter");
      assert.match(await p.innerText("#snapshot"),/2,538/);
      assert.match(await p.innerText("#clock"),/13:00/);
      await p.tap("#targetTime");
      assert.match(await p.innerText("#countA"),/2,808/);
      assert.equal(await p.inputValue("#rate"),"3");
      await p.tap("#archive");assert.ok(await p.isVisible("#totals"));
      await p.tap("#tableTitle");
      const overflow=await p.evaluate(()=>[...document.querySelectorAll("body,article,section,button,.options,header")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.tagName));
      assert.deepEqual(overflow,[],lang+width+" "+overflow.join(","));
    }
    console.log(width,"passed");
  }
  await p.selectOption("#language","ko");
  await p.emulateMedia({reducedMotion:"no-preference"});
  await p.waitForFunction(()=>document.querySelector("#motion").getAttribute("aria-pressed")==="true");
  const frame=()=>p.evaluate(()=>document.querySelector("#mall").toDataURL());
  const image=await frame();await p.waitForTimeout(150);assert.ok(image!==await frame());
  await p.click("#motion");const still=await frame();await p.waitForTimeout(120);assert.ok(still===await frame());
  await p.focus("#timeline");await p.keyboard.press("Home");
  await p.click("#play");await p.waitForFunction(()=>document.querySelector("#chooseA").disabled);
  await p.waitForFunction(()=>document.querySelector("#timeline").value==="3");
  assert.match(await p.innerText("#clock"),/11:00/);
  await p.click("#play");assert.equal(await p.getAttribute("#play","aria-pressed"),"false");
  // Inject a test-only absence without editing the public snapshot.
  await p.route("**/melbourne-data.js",r=>r.fulfill({
    contentType:"text/javascript",
    body:"export const records={ '2025-02-01':Array.from({length:14},(_,i)=>i===6?[null,100]:[0,100]) };"
  }));
  await p.goto(base+"?lang=en&slot=0");
  await p.tap("#scan");await p.tap("#gap");
  assert.equal(await p.inputValue("#timeline"),"5");
  assert.match(await p.innerText("#result"),/Missing/);
  assert.match(await p.innerText("#countA"),/—/);
  assert.equal(await p.locator("#hours .gap").count(),2);
  await p.tap("#sourceTime");
  assert.match(await p.innerText("#countA"),/^0 /);
  await p.tap("#gap");assert.equal(await p.inputValue("#timeline"),"6");
  assert.match(await p.innerText("#result"),/Missing/);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
