// Render each of the two entry points at its highlighted hour or origin.
// Existing files are replaced only when the capture task is explicitly run.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { gallery } from "../guide-model.js";

const doc = String.raw`<!doctype html><html lang="en"><head>
<style>
*{box-sizing:border-box}
body{margin:0;overflow:hidden}
main{height:322px;position:relative;background:linear-gradient(155deg,#c8e1f5,#eaf3f2 78%)}
main[data-sky=road]{background:radial-gradient(ellipse at 50% 40%,#fcfeff 5%,#dceef8 98%)}
main[data-sky=day]{background:radial-gradient(ellipse at 78% 25%,#fffbdf94,transparent 55%),linear-gradient(165deg,#b5dff5,#eaf3f9)}
main[data-sky=dusk]{background:linear-gradient(149deg,#ccdcf1,#ffd0bd 92%)}
main[data-sky=night]{background:linear-gradient(140deg,#293653,#5a6489)}
main[data-sky=rain]{background:linear-gradient(165deg,#adc8de,#dcece6 93%)}
canvas{position:absolute;inset:0;width:100%;height:100%}
#credit{position:absolute;left:8px;bottom:7px;border-radius:4px;color:#203747;background:#fffe;padding:3px 6px;font:11px system-ui}
#credit:empty{display:none}
</style>
<script type="importmap">{"imports":{"three":"./node_modules/three/build/three.module.js","three/addons/":"./node_modules/three/examples/jsm/"}}</script></head>
<body><main><canvas id="city"></canvas><canvas hidden id="street"></canvas><div id="credit"></div></main>
<script type="module">
import {gallery,sample} from "./guide-model.js";
import {diorama}from "./world-stage.js";
import {streetScene}from "./guide-stage.js";
import {streets3D}from "./reach-stage.js";
const city=document.getElementById("city"),street=document.getElementById("street");
const study=diorama(city,streetScene),routes=streets3D(street,()=>{},()=>{});
study.animate(false);
window.draw=(id,side)=>{
 const card=gallery.find(x=>x.key===id),model=sample(card,side);
 const geo=model.kind==="streets",f=model.frames[model.point],h=f.hour??f.h;
 city.hidden=geo;street.hidden=!geo;
 study.active(!geo);routes.active(geo);
 document.querySelector("main").dataset.sky=geo?"road":h<6||h>=19?"night":f.rain>=.5?"rain":h<8||h>=17?"dusk":"day";
 document.getElementById("credit").textContent=geo?"© OpenStreetMap contributors"+(model.id==="yaounde"?" · © Microsoft":""):"";
 if(geo){routes.set(model.study,model.point,false);routes.at(0)}
 else {
  study.set(model.row,model.point,false,"b");
  study.control("reset");
 }
 return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))));
};
</script></body></html>`;
const out = "assets/stories";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 568, height: 322 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url()),
      file = resolve("." + u.pathname);
    if (
      u.hostname !== "stories.invalid" ||
      !file.startsWith(process.cwd() + sep)
    )
      return r.abort();
    return u.pathname === "/scene.html"
      ? r.fulfill({ body: doc, contentType: "text/html" })
      : r.fulfill({ path: file });
  });
  await page.goto("https://stories.invalid/scene.html");
  await page.waitForFunction(() => typeof window.draw === "function");
  let frames = 0;
  for (const card of gallery) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(card.key))
      continue;
    for (const side of [0, 1]) {
      await page.evaluate(([key, i]) => window.draw(key, i), [card.key, side]);
      if (errors.length) throw Error(errors[0]);
      await page.screenshot({
        path: out + "/" + card.key + "-" + side + ".jpg",
        quality: 88,
        type: "jpeg",
      });
      frames++;
    }
  }
  console.log(frames, "local 3D previews");
} finally {
  await browser.close();
}
