import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
mkdirSync("output",{recursive:true});
const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport:{width:720,height:1280},reducedMotion:"reduce",locale:"ko-KR"});
  await page.goto("http://127.0.0.1:8743/street.html#fly");
  await page.waitForSelector("#cinema");
  await page.addStyleTag({content:`
    #board.flying {position:fixed;inset:0;height:100vh;border-radius:0;z-index:15}
    #cinema {padding:95px 38px}
    #cinema nav {display:none}
    #cinema small {font-size:19px}
    #caption {font-size:40px;margin-top:18px}
    #cinema footer {bottom:80px;font-size:17px}
  `});
  const ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate","15","-i","-","-c:v","libx264","-threads","1","-pix_fmt","yuv420p","-crf","17","-movflags","+faststart","output/descent.mp4"],{stdio:["pipe","inherit","inherit"]});
  const done=once(ff,"close");
  for(let i=0;i<210;i++){
    await page.locator("#seek").evaluate((el,s)=>{
      el.value=s;
      el.dispatchEvent(new Event("input"));
    },Math.min(13,i/15));
    const frame=await page.screenshot({type:"jpeg",quality:94});
    if(!ff.stdin.write(frame)) await once(ff.stdin,"drain");
  }
  ff.stdin.end();
  if((await done)[0]) throw Error("Video encoding failed");
} finally {await browser.close()}
