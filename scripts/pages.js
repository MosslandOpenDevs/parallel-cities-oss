// Build a self-contained site. Only allow web assets tracked by the public repo.
import {execFileSync} from "node:child_process";
import {mkdir, readFile, writeFile, copyFile, rm} from "node:fs/promises";
import {webAsset} from "./web-assets.js";
import {dirname} from "node:path";

const out="output/pages";
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
const tracked=execFileSync("git",["ls-files","-z"],{encoding:"utf8"}).split("\0");
const data=new Set(["city","effects","land","seoul","london","paris","dubai","tokyo","newyork","plurality","runoff"].map(k=>k+".json"));
for(const file of tracked){
  if(/^[a-z][a-z0-9-]*\.html$/.test(file)){
    const page=(await readFile(file,"utf8"))
      .replaceAll("./node_modules/three/","./vendor/three/")
      .replaceAll('href="index.html"','href="ballot.html"');
    await writeFile(out+"/"+(file==="index.html"?"ballot.html":file),page);
    if(file==="earth.html")await writeFile(out+"/index.html",page);
  }else if(file==="NOTICE.md"){
    const source="https://github.com/MosslandOpenDevs/parallel-cities-oss/blob/main/";
    const notice=(await readFile(file,"utf8"))
      .replace(/\]\((?!https?:|#)([^)]+)\)/g, `](${source}$1)`);
    await writeFile(out+"/"+file,notice);
  }else if(webAsset(file)){
    await mkdir(dirname(out+"/"+file),{recursive:true});
    await copyFile(file,out+"/"+file);
  }else if(data.has(file)||file==="LICENSE"||file==="CDLA-Permissive-2.0.txt"||
    file==="sitemap.xml"||file==="llms.txt"||
    (/^[a-z][a-z0-9-]*\.(js|css)$/.test(file)&&file!=="run.js")){
    await copyFile(file,out+"/"+file);
  }
}
for(const file of ["LICENSE","build/three.module.js","build/three.core.js",
  "examples/jsm/controls/OrbitControls.js","examples/jsm/geometries/RoundedBoxGeometry.js"]){
  const target=out+"/vendor/three/"+file;
  await mkdir(dirname(target),{recursive:true});
  await copyFile("node_modules/three/"+file,target);
}
