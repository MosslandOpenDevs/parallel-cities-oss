// Capture the actual WebGL demo with the bundled maps, in a single browser.
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("docs",{recursive:true});
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({viewport:{width:1240,height:760},reducedMotion:"reduce"});
  await p.goto("http://127.0.0.1:8743/earth.html#daily-tokyo");
  await p.waitForSelector("#pair");
  await p.addStyleTag({content:`
    .site,header,#controls,#season,#life,#pair aside,#focus{display:none!important}
    #pair article{top:5%;font-size:22px}
    footer{bottom:2%;font-size:14px;background:#fff9eadd;padding:6px 14px;border-radius:14px}
  `});
  await p.evaluate(()=>{
    const cards=document.querySelectorAll("#pair article");
    cards[0].innerHTML="<small>SHIBUYA　/　A</small>Cross on green";
    cards[1].innerHTML="<small>SHIBUYA　/　B</small>Stay for a concert";
    document.querySelector("footer span").textContent="Parallel Cities　·　Illustrative scenario";
  });
  await p.screenshot({path:"docs/shibuya.jpg",quality:89});
  await p.setViewportSize({width:760,height:464});
  await p.waitForFunction(()=>document.querySelector("#air").width===760);
  for(let i=0;i<24;i++){
    await p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},i*25/24);
    await p.screenshot({path:"output/preview-"+String(i).padStart(2,"0")+".png"});
  }
} finally {await browser.close();}
const result=spawnSync("ffmpeg",["-loglevel","error","-threads","1","-filter_complex_threads","1","-y","-framerate","6","-i","output/preview-%02d.png","-filter_complex","scale=570:-2,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer","-frames:v","24","-loop","0","-threads","1","docs/crossing.gif"],{stdio:"inherit"});
if(result.status!==0)throw Error("FFmpeg failed");
