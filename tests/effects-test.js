import {chromium} from "playwright";
import assert from "node:assert/strict";
import {policyEffects} from "../scripts/policy-effects.js";
import {cases,concentration} from "../effects-model.js";
import {cities} from "../atlas-model.js";
import {readFileSync} from "node:fs";
const base=process.argv[2]||"http://127.0.0.1:8743/";
const {travel,heights}=policyEffects();
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({reducedMotion:"reduce"});
  const faults=[];
  p.on("pageerror",e=>faults.push(e.message));
  for(const [width,height] of [[1440,920],[820,1180],[390,844]]){
    await p.setViewportSize({width,height});
    await p.goto(base+"earth.html");
    await p.locator('a[href="effects.html"]').click();
    await p.waitForSelector("main[data-scenario]");
    const ids=await p.locator("#scenario option").evaluateAll(a=>a.map(n=>n.value));
    assert.equal(ids.length,12);
    for(const id of ids){
      const [key,index]=id.split("-");
      const group=key==="dubai"?heights:travel;
      const row=group.scenarios.filter(s=>s.city===key)[index];
      await p.selectOption("#scenario",id);
      await p.waitForSelector('main[data-scenario="'+id+'"]',{timeout:8000});
      const rows=cases(JSON.parse(readFileSync(key+".json")),cities[key],Number(index))
        .sort((a,b)=>b.value-a.value||a.id-b.id);
      const {top,share,ranks}=concentration(rows);
      assert.ok((await p.innerText("#share")).includes((share*100).toFixed(1)+"%"));
      await p.click("#cutoff");
      const edge=rows[top-1];
      assert.ok((await p.innerText("#case")).endsWith("#"+edge.id));
      assert.ok((await p.getAttribute("#caseLink","href")).endsWith(id+"/"+edge.id));
      assert.equal(await p.inputValue("#position"),String(top-1));
      assert.match(await p.innerText("#delta"),key==="dubai"?/ m$/:/ 초$/);
      await p.locator("#position").fill(String(rows.length-1));
      const tail=ranks.get(rows.at(-1).id);
      if(tail.first!==tail.last)assert.ok((await p.innerText("#rank")).includes(tail.first+"–"+tail.last+"위 동률"));
      assert.ok((await p.innerText("#case")).endsWith("#"+rows.at(-1).id));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(width===1440)console.log(id,top,(share*100).toFixed(1),edge.id);
      const counts=[row.unchanged,...row.positiveBins];
      assert.deepEqual((await p.locator("#bins strong").allTextContents()).map(Number),counts);
      for(const [i,n] of counts.entries()){
        const b=p.locator("#bins button").nth(i);
        assert.equal(await b.isDisabled(),!n);
        if(!n)continue;
        await b.click();
        assert.equal(await p.innerText("#count"),"1 / "+n);
        const first=await p.innerText("#case");
        const delta=Number((await p.innerText("#delta")).split(" ")[1].replaceAll(",",""));
        const edges=[0,...group.boundaries,Infinity];
        assert.ok(i?delta>=edges[i-1]&&delta<edges[i]:delta===0);
        if(n>1){
          await p.click("#next");
          assert.notEqual(await p.innerText("#case"),first);
          await p.click("#prev");
          assert.equal(await p.innerText("#case"),first);
        }
      }
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    const link=await p.locator("#caseLink").evaluate(a=>a.href);
    const watched=await p.innerText("#case");
    await p.goto(link);
    await p.reload();
    await p.waitForSelector("main[data-scenario]");
    assert.equal(await p.innerText("#case"),watched);
    assert.deepEqual(faults,[]);
    console.log(width,ids.length,"scenarios passed");
  }
}finally{await browser.close();}
