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
  // The ride says what it showed. The link opens the same trip among all 240.
  const seek=t=>p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},t);
  await p.goto(base+"#mini-seoul");
  await p.locator('#city[src$="#seoul"]').waitFor();
  await p.locator("#controls").waitFor();
  assert.equal(await p.locator("#stage").textContent(),"SEOUL　/　한강　·　01 · 지구");
  await seek(19);
  assert.equal(await p.locator("#outcome").isVisible(),false);
  await seek(25);
  assert.equal(await p.innerText("#outcome"),"3분 26초 늦게 도착합니다 · 240건 모두 보기 ›");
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
  // A new vote reports its winners beside the button, without moving the page.
  await p.setViewportSize({width:390,height:844});
  await p.goto(root+"index.html");
  await p.locator("#update").scrollIntoViewIfNeeded();
  await p.selectOption("#pref","CBA");
  const spot=()=>p.evaluate(()=>["#update","#editor"].map(id=>Math.round(document.querySelector(id).getBoundingClientRect().top)));
  const before=await spot();
  await p.click("#update");
  assert.match(await p.innerText("#notice"),/^재투표 완료 · 최다 득표 [ABC], 결선 투표 [ABC] 당선 · /);
  assert.deepEqual(await spot(),before);
  const [asked,told]=await Promise.all(["#update","#notice"].map(id=>p.locator(id).boundingBox()));
  assert.ok(told.y-asked.y<120);
  assert.deepEqual(errors,[]);
  console.log("Fragment navigation, map credit, traveler replay, outcome, shared header and new vote passed");
} finally {
  await browser.close();
}
