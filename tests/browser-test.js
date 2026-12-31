import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p = await browser.newPage({reducedMotion:"reduce",locale:"ko-KR"});
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("response", r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()); });
  const base = "http://127.0.0.1:8743/earth.html";
  for(const file of ["output/local.json","sel.json",".git/config","package-lock.json"]){
    assert.equal((await p.request.get(new URL(file,base).href)).status(),404);
  }
  await p.goto(base);
  await p.waitForSelector("#space canvas");
  // The browser's back button and the button on the page both lead from a city to the globe.
  const steps=await p.evaluate(()=>history.length);
  for (const leave of [()=>p.goBack(),()=>p.click("#home"),()=>p.keyboard.press("Escape")]) {
    await p.click("#goLondon");
    await p.locator("#controls").waitFor();
    assert.match(new URL(p.url()).hash,/^#london-0/);
    assert.equal(await p.evaluate(()=>history.length),steps+1);
    await leave();
    await p.locator("#intro").waitFor();
    assert.equal(new URL(p.url()).hash,"");
    assert.equal(await p.locator("#city").isVisible(),false);
  }
  for (const key of ["tokyo","seoul"]) {
    await p.goto(base+"#daily-"+key);
    await p.locator(`#pair[data-mode="${key}false"]`).waitFor();
    assert.equal(await p.locator("#life").getAttribute("aria-pressed"),"true");
    assert.equal(await p.locator("#credits").getAttribute("href"),"https://www.openstreetmap.org/copyright");
  }
  await p.goto(base+"#mini-london");
  await p.locator('#city[src$="#london-0"]').waitFor();
  await p.locator("#controls").waitFor();
  await p.click("#me");
  await p.waitForSelector("#who");
  // The ride says what it showed. The link opens the same trip among all 240.
  const seek=t=>p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},t);
  await p.goto(base+"#mini-seoul");
  await p.locator('#city[src$="#seoul-0"]').waitFor();
  await p.locator("#controls").waitFor();
  assert.equal(await p.locator("#stage").textContent(),"서울 · 한강");
  await seek(2);
  assert.equal(await p.locator("#outcome").isVisible(),false);
  await seek(19);
  assert.equal(await p.innerText("#outcome"),"전체 240건과 비교 ›");
  await seek(25);
  assert.equal((await p.innerText("#status")).replaceAll("\u00a0"," "),"3분 26초 늦게 도착합니다");
  // The way back never covers the controls of the map.
  await p.click("#enter");
  const map=await p.locator("#city").boundingBox(),back=await p.locator("#back").boundingBox();
  assert.ok(back.y>=map.y+map.height);
  await p.click("#back");
  await p.click("#goSeoul");
  await p.locator("#controls").waitFor();
  await seek(25);
  await p.click("#outcome");
  await p.waitForSelector("main[data-scenario='seoul-0']");
  assert.match(await p.innerText("#case"),/#213$/);
  // One header and one page edge on every page.
  const root=base.replace("earth.html","");
  for(const width of [390,1440]){
    await p.setViewportSize({width,height:844});
    const places=new Set();
    for(const file of ["earth","effects","index","rush","atlas","portal","flow","seoul","street"]){
      await p.goto(root+file+".html");
      await p.waitForFunction(()=>[...document.querySelectorAll(".site a")].every(a=>a.textContent));
      const head=await p.evaluate(()=>{
        const box=q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top].map(Math.round);};
        return {
          name:document.querySelector(".site .home").textContent,
          at:box(".site .home"),
          links:[...document.querySelectorAll(".site nav a")].map(a=>a.getAttribute("href")),
          source:document.querySelector(".site .repo").href,
          current:document.querySelector(".site [aria-current]")?.getAttribute("href")??null,
          low:[...document.querySelectorAll(".site a")].filter(a=>a.getBoundingClientRect().height<44).length,
          wide:document.documentElement.scrollWidth-innerWidth
        };
      });
      assert.equal(head.current,["earth","effects","index","rush"].includes(file)?file+".html":null);
      assert.equal(head.low,0);
      assert.equal(head.wide,0,file);
      delete head.current;
      places.add(JSON.stringify(head));
    }
    assert.equal(places.size,1,[...places].join("\n"));
  }
  assert.deepEqual(errors,[]);
  console.log("Fragment navigation, map credit, traveler replay, outcome, and shared header passed");
} finally {
  await browser.close();
}
