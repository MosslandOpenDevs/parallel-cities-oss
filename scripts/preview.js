// Capture the actual WebGL demo with the bundled maps, in a single browser.
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("docs",{recursive:true});
mkdirSync("output",{recursive:true});
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({viewport:{width:1240,height:760},reducedMotion:"reduce",locale:"en-US"});
  await p.goto("http://127.0.0.1:8743/earth.html#daily-tokyo");
  await p.waitForSelector("#pair");
  await p.addStyleTag({content:`
    .site,header,#dock,#focus{display:none!important}
    #pair article{top:5%;font-size:22px}
    #scene footer{font-size:14px;text-align:center}
  `});
  // The stage is drawn again for its new size.
  await p.waitForTimeout(500);
  await p.screenshot({path:"docs/shibuya.jpg",quality:89});
  await p.setViewportSize({width:760,height:464});
  await p.addStyleTag({content:"#pair article{font-size:17px;max-width:none;white-space:nowrap}"});
  await p.waitForFunction(()=>document.querySelector("#air").width===760);
  for(let i=0;i<24;i++){
    await p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},i*25/24);
    await p.screenshot({path:"output/preview-"+String(i).padStart(2,"0")+".png"});
  }
} finally {await browser.close();}
const result=spawnSync("ffmpeg",["-loglevel","error","-threads","1","-filter_complex_threads","1","-y","-framerate","6","-i","output/preview-%02d.png","-filter_complex","scale=570:-2,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer","-frames:v","24","-loop","0","-threads","1","docs/crossing.gif"],{stdio:"inherit"});
if(result.status!==0)throw Error("FFmpeg failed");
