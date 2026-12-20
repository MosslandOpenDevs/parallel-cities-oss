import { mass } from "./skyline-model.js";
import { crossings } from "./portal-model.js";

const $ = id => document.getElementById(id);
export function skyline(nodes, original) {
  const reference = mass(original);
  const district = {x:147,z:1496,radius:600};
  let ratio = 1, worker, serial = 0, result;
  function render(r) {
    result = r;
    const a = r.base, b = r.changed;
    const delta = b.wait-a.wait;
    $("effect").textContent = "차량당 전체 대기 " + (delta>0?"+":"") + delta.toFixed(1)+"초";
    $("metrics").innerHTML = [
      ["잠실 도착",r.original,r.target,"대"],
      ["전체 통행",a.vehicles,b.vehicles,"대"],
      ["평균 대기",a.wait.toFixed(1),b.wait.toFixed(1),"초"],
      ["동시 대기 최대",a.peak,b.peak,"대"]
    ].map(([label,u,v,unit])=>`<span>${label}<strong>${u} → ${v}${unit}</strong></span>`).join("");
    const max = Math.max(...[...a.bridges,...b.bridges].map(q=>q.count));
    $("crossings").innerHTML = crossings.map((name,i)=>{
      const u = a.bridges[i], v = b.bridges[i];
      const delay = q => q.count ? (q.delay/q.count).toFixed(1)+"초" : "—";
      return `<tr><th>${name}</th><td><i style="width:${100*u.count/max}%"></i><i style="width:${100*v.count/max}%"></i></td><td>${u.count} → ${v.count}</td><td>${delay(u)} → ${delay(v)}</td></tr>`;
    }).join("");
    $("ratio").textContent = "합성 규모 지수 "+(100*r.ratio).toFixed(1)+"% · 잠실 도착 수요 "+(100*r.factor).toFixed(1)+"%"+(r.capped?" (상한 적용)":"");
    $("outcome").hidden = false;
  }
  function update() {
    if (!$("demandLab").open) return;
    const request = {id:++serial, ratio, sensitivity:Number($("response").value),closed:$("closure").checked?0:-1};
    $("outcome").hidden = true;
    $("effect").textContent = "두 세계의 통행을 계산 중…";
    if (!worker) {
      worker = new Worker("./skyline-worker.js",{type:"module"});
      worker.onmessage = ({data})=>{if(data.id===serial) render(data.result);};
      worker.onerror = ()=>{
        $("effect").textContent = "계산을 마치지 못했습니다. 조건을 다시 선택하세요.";
        worker.terminate();
        worker = null;
      };
      Object.assign(request,{nodes,district});
    }
    worker.postMessage(request);
  }
  $("response").onchange = $("closure").onchange = $("demandLab").ontoggle = update;
  $("saveDemand").onclick = ()=>{
    const link = document.createElement("a");
    link.download = "jamsil-demand.json";
    link.href = URL.createObjectURL(new Blob([JSON.stringify({
      synthetic:true,district,crossings, delayUnit:"total seconds",...result
    },null,2)],{type:"application/json"}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  return rows=>{ratio=mass(rows)/reference;update();};
}
