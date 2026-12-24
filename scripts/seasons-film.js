import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync } from "node:fs";

mkdirSync("output",{recursive:true});
const daily=process.argv.includes("--daily");
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
const ff=spawn("ffmpeg",["-y","-loglevel","error","-threads","1","-f","image2pipe","-framerate","12","-i","-","-threads","1","-c:v","libx264","-crf","16","-pix_fmt","yuv420p","-movflags","+faststart",daily?"output/daily.mp4":"output/seasons.mp4"],{stdio:["pipe","inherit","inherit"]});
const done=once(ff,"close");
try{
  for(const [key,name,start] of [
    ["seoul","서울",6.4],["london","런던",20.8],["tokyo","도쿄",18.1],
    ["paris","파리",6.4],["newyork","뉴욕",18.1],["dubai","두바이",22.4]
  ]){
    const p=await browser.newPage({viewport:{width:540,height:960},reducedMotion:"reduce"});
    await p.goto("http://127.0.0.1:8743/earth.html#mini-"+key);
    await p.waitForSelector("#controls");
    if(daily)await p.click("#life");
    await p.addStyleTag({content:`
      #mirror,#life,#controls,#who,#labels,#chapter,header button,#focus{display:none!important}
      header{justify-content:center}.site .home{font-size:30px!important}.site :not(.home){display:none!important}
      #pair article{top:15%;font-size:19px}#pair article+article{top:53%}#pair aside{font-size:14px}#pair small{font-size:14px}
      #season{font-size:16px;padding:9px 16px;top:10%}
      footer{font-size:13px;display:block;text-align:center;font-weight:700}
      footer a, footer span{display:block}
    `});
    await p.evaluate(([n,story])=>{
      document.querySelector(".site .home").textContent=n+"　·　Parallel Earth";
      if(story)document.querySelector("footer span").textContent="가상 일상　/　"+document.querySelector("#caption").textContent;
    },[name,daily]);
    for(let i=0;i<(daily?36:24);i++){
      await p.locator("#seek").evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event("input"));},daily?6.25+i*25/72:start+i/12);
      if(!ff.stdin.write(await p.screenshot({type:"jpeg",quality:95})))await once(ff.stdin,"drain");
    }
    console.log(key);
    await p.close();
  }
}finally{
  ff.stdin.end();
  await browser.close();
}
if((await done)[0])throw Error("Encoding failed");
