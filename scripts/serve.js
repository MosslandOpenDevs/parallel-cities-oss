// Loopback development server. Serve the demo and Three.js modules only.
import {createServer} from "node:http";
import {readFile,realpath} from "node:fs/promises";
import {webAsset} from "./web-assets.js";
import {extname,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const types={".txt":"text/plain",".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".jpg":"image/jpeg"};
const data=new Set(["city","effects","seoul","london","newyork","dubai","tokyo","paris","land","plurality","runoff"].map(k=>k+".json"));
function allowed(path){
  return path==="CDLA-Permissive-2.0.txt" || webAsset(path) || data.has(path) || /^[a-z][a-z0-9-]*\.(?:html|css|js)$/.test(path) ||
    /^node_modules\/three\/(?:build|examples\/jsm)\/(?:[\w-]+\/)*[\w.-]+\.js$/.test(path);
}

createServer(async(req,res)=>{
  const file=req.url.split("?")[0].slice(1)||"index.html";
  if(file==="favicon.ico")return res.writeHead(204).end();
  if(!["GET","HEAD"].includes(req.method))return res.writeHead(405).end();
  if(!allowed(file))return res.writeHead(404).end();
  try{
    const target=resolve(root,file);
    if(await realpath(target)!==target)return res.writeHead(404).end();
    const body=await readFile(target);
    res.writeHead(200,{
      "Content-Type":types[extname(file)]+"; charset=utf-8",
      "Content-Length":body.length,
      "Cache-Control":"no-store",
      "X-Content-Type-Options":"nosniff"
    });
    res.end(req.method==="HEAD"?undefined:body);
  }catch{
    res.writeHead(404).end();
  }
}).listen(8743,"127.0.0.1",()=>console.log("Parallel Earth · http://127.0.0.1:8743/earth.html"));
