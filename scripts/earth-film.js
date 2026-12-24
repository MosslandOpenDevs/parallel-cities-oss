import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output",{recursive:true});
const street=process.argv.includes("--street");
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  for(const city of ["seoul","london"]){
    if(process.argv[2] && process.argv[2]!=="--street" && process.argv[2]!==city)continue;
    const p=await browser.newPage({viewport:{width:1080,height:720},reducedMotion:"reduce",locale:"ko-KR"});
    p.on("pageerror",e=>console.error(e.message));
    await p.goto("http://127.0.0.1:8743/earth.html");
    await p.waitForSelector("#space canvas");
    await p.addStyleTag({content:`
      #controls, header button, #traveler, #traffic, #outcome, .site :not(.home) {display:none!important}
      footer {font-size:14px}
      #chapter {top:12%}
      #labels {top:10%}
    `});
    if(street||city==="london")await p.evaluate(()=>document.querySelector("#mini").click());
    if(street)await p.evaluate(city=>{
      document.querySelector(".site .home").textContent="Parallel Cities　/　"+(city==="seoul"?"서울 · 잠실대교":"런던 · 웨스트민스터교");
      document.querySelector("footer span").textContent="합성 교통 · 신호 대기 실험";
    },city);
    const snap=()=>p.screenshot({type:"jpeg",quality:95});
    const opening=await snap();
    await p.click("#"+city);
    await p.waitForFunction(()=>!document.querySelector("#controls").hidden);
    const ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate","15","-i","-",
      "-threads","1","-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",
      "output/"+(street?"street-traffic-":"another-earth-")+city+".mp4"],{stdio:["pipe","inherit","inherit"]});
    const done=once(ff,"close");
    if(!street)for(let i=0;i<15;i++)if(!ff.stdin.write(opening))await once(ff.stdin,"drain");
    for(let i=street?225:0;i<(street?390:375);i++){
      await p.evaluate(s=>{
        const seek=document.getElementById("seek");
        seek.value=s;
        seek.dispatchEvent(new Event("input"));
      },Math.min(25,i/15));
      if(!ff.stdin.write(await snap()))await once(ff.stdin,"drain");
    }
    ff.stdin.end();
    if((await done)[0])throw Error("Video encoding failed");
    console.log(city+" complete");
    await p.close();
  }
}finally{await browser.close()}
