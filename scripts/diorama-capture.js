import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync,readFileSync} from "node:fs";
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  for(const key of ["london","tokyo","newyork","paris","dubai","seoul"]){
    const p=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:"reduce",locale:"ko-KR"});
    const errors=[];
    p.on("console",msg=>{if(msg.type()==="error"&&/shader|WebGL/i.test(msg.text()))errors.push(msg.text());});
    p.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
    await p.goto("http://127.0.0.1:8743/earth.html#mini-"+key);
    await p.waitForSelector("#controls");
    for(const t of [3,8,16,20,23]){
      await p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},t);
      if(t===3)assert.equal(await p.locator("#"+key+" svg").isVisible(),true);
      if(t>=16)assert.match(await p.locator("#scene footer").textContent(),/가상 통행/);
      await p.screenshot({path:"output/bay-"+key+t+".png"});
      if(t===8||t>=20){
        const style=await p.addStyleTag({content:"#scene,#focus{visibility:hidden}"});
        await p.screenshot({path:"output/model-"+key+t+".png"});
        await style.evaluate(el=>el.remove());
      }
      assert.deepEqual(errors,[]);
    }
    const weather=p.locator("#season");
    assert.match(await weather.textContent(),/^가상 날씨: /);
    const labels=await p.locator("#labels").textContent();
    const sample=()=>p.locator("#air").evaluate(c=>c.toDataURL().slice(-1200));
    const before=await sample();
    await weather.click();
    assert.equal(await p.locator("#air").isVisible(),false);
    assert.equal(await p.locator("#labels").textContent(),labels);
    await weather.click();
    assert.equal(await sample(),before);
    await p.setViewportSize({width:390,height:844});
    await p.locator("#seek").evaluate(el=>{el.value=19;el.dispatchEvent(new Event("input"));});
    await p.waitForFunction(()=>{
      const canvas=document.querySelector("#city").contentDocument.querySelector("#map canvas");
      const gl=canvas.getContext("webgl2"),pixel=new Uint8Array(4);
      gl.readPixels(95,420,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      return canvas.width===390&&pixel[0]+pixel[1]+pixel[2]>0;
    });
    await p.waitForFunction(()=>document.querySelector("#air").width===390);
    await p.screenshot({path:"output/phone-"+key+".png"});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
    assert.deepEqual(errors,[]);
    await p.close();
    console.log(key);
  }
  const sheet=await browser.newPage({viewport:{width:1800,height:1530}});
  const pairs=["seoul","london","tokyo","paris","newyork","dubai"];
  const image=name=>"data:image/png;base64,"+readFileSync("output/"+name+".png","base64");
  await sheet.setContent(`<style>
    body{margin:38px;background:#102536;color:#fff2d3;font:23px system-ui}
    header,footer{display:flex;justify-content:space-between;align-items:center}
    header{margin-bottom:27px;letter-spacing:3px}b{font-size:36px}
    main{display:grid;grid-template-columns:1fr 1fr;gap:22px}
    article{display:flex;gap:3px;border-radius:22px;overflow:hidden}
    div{height:426px;width:466px;position:relative;overflow:hidden}
    img{position:absolute;width:800px;left:-167px;top:-44px}
    div+div{width:382px}
    div+div img{width:860px;top:-64px;left:-24px}
    footer{margin-top:24px;font-size:20px;color:#ccdada}
  </style>
  <header><b>PARALLEL EARTH</b>06　 /　 MINIATURE CITIES</header>
  <main>${pairs.map((k,i)=>`<article><div><img src="${image(`model-${k}8`)}"></div>
  <div><img style="left:${i===1||i===4?-454:-24}px" src="${image(`model-${k}${i===1||i===0?23:20}`)}"></div></article>`).join("")}</main>
  <footer>© OpenStreetMap contributors · ODbL <span>가상 거리와 합성 통행　/　Illustrative streets & synthetic trips</span></footer>`);
  await sheet.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
  await sheet.screenshot({path:"output/miniature-cities.png"});
}finally{await browser.close();}
