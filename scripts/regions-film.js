import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
mkdirSync("output",{recursive:true});
const b=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
const ff=spawn("ffmpeg",["-y","-loglevel","error","-f","image2pipe","-framerate","12","-i","-","-threads","1","-c:v","libx264","-crf","17","-pix_fmt","yuv420p","-movflags","+faststart","output/four-cities.mp4"],{stdio:["pipe","inherit","inherit"]});
const done=once(ff,"close");
try {
  for(const [key,title,a,z] of [
    ["newyork","뉴욕 · 자동차와 도보",14.2,23],
    ["tokyo","도쿄 · 시부야 교차로 차단",7.8,13.6],
    ["paris","파리 · 퐁루아얄 차단",9.6,14.6],
    ["dubai","두바이 · 건물 높이 제한",8,22]
  ]){
    const p=await b.newPage({viewport:{width:720,height:1280},reducedMotion:"reduce",locale:"ko-KR"});
    await p.goto("http://127.0.0.1:8743/earth.html#mini-"+key);
    await p.waitForSelector("#controls");
    await p.addStyleTag({content:`
      button,#controls,#chapter,#traveler,#outcome{display:none!important}
      .site .home{font-size:30px!important}.site :not(.home){display:none!important} #labels{top:15%} #labels b{font-size:21px}
      #status{font-size:19px} footer{font-size:15px}
      .pin{display:none}
    `});
    await p.evaluate(title=>document.querySelector(".site .home").textContent=title,title);
    for(let i=0;i<48;i++){
      await p.evaluate(s=>{
        const el=document.getElementById("seek");
        el.value=s;
        el.dispatchEvent(new Event("input"));
      },a+(z-a)*i/47);
      if(!ff.stdin.write(await p.screenshot({type:"jpeg",quality:94})))await once(ff.stdin,"drain");
    }
    await p.close();
  }
}finally{
  ff.stdin.end();
  await b.close();
}
if((await done)[0])throw Error("Encoding failed");
