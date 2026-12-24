import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  for(const key of ["seoul","london","tokyo","paris","newyork","dubai"]){
    const p=await browser.newPage({viewport:{width:960,height:640},reducedMotion:"reduce",locale:"ko-KR"});
    const errors=[];
    p.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
    await p.goto("http://127.0.0.1:8743/earth.html#daily-"+key);
    await p.waitForSelector("#life[aria-pressed=true]");
    const seek=t=>p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},t);
    const worldPixels=()=>p.evaluate(()=>{
      const canvas=document.querySelector("#city").contentDocument.querySelector("#map canvas");
      const off=document.createElement("canvas");
      const vertical=canvas.height>canvas.width;
      // The second view starts at a whole pixel, also when the height is odd.
      const start=Math.ceil((vertical?canvas.height:canvas.width)/2);
      const w=off.width=vertical?canvas.width:canvas.width-start;
      const h=off.height=vertical?canvas.height-start:canvas.height;
      const ctx=off.getContext("2d");
      const pixels=[0,1].map(side=>{
        ctx.drawImage(canvas,vertical?0:-start*side,vertical?-start*side:0);
        return ctx.getImageData(0,0,w,h).data;
      });
      let total=0;
      for(let i=0;i<pixels[0].length;i++)total+=Math.abs(pixels[0][i]-pixels[1][i]);
      return total/(3*w*h);
    });
    async function checkChoice(){
      const before=await worldPixels();
      assert(before>1,key+" worlds should differ");
      await p.click("#mirror");
      const same=await worldPixels();
      console.log(key,before.toFixed(3),same.toFixed(4));
      assert(same<.1,key+" baseline should match in both views");
      await p.click("#mirror");
      const after=await worldPixels();
      assert(before===after,key+" replay should be deterministic");
    }
    await checkChoice();
    await p.screenshot({path:"output/paired-"+key+".png"});
    // Compare the scene alone. The controls over it are blended a little differently each time.
    const style=await p.addStyleTag({content:"#scene,#focus,#air,#dock{visibility:hidden}"});
    await seek(6);
    const first=await p.screenshot();
    await seek(12.5);
    const middle=await p.screenshot({path:"output/daily-"+key+".png"});
    assert(!first.equals(middle));
    await seek(6);
    assert(first.equals(await p.screenshot()));
    await style.evaluate(el=>el.remove());
    await p.setViewportSize({width:390,height:844});
    await p.waitForFunction(()=>document.querySelector("#air").width===390);
    await checkChoice();
    await p.screenshot({path:"output/life-"+key+".png"});
    await p.click("#life");
    assert.equal(await p.locator("#seek").inputValue(),"0");
    await seek(19);
    const labels=await p.locator("#labels").textContent();
    await p.click("#life");
    await p.click("#life");
    assert.equal(await p.locator("#seek").inputValue(),"19");
    assert.equal(await p.locator("#labels").textContent(),labels);
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(key);
  }
}finally{await browser.close();}
