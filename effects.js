import {cities} from "./atlas-model.js";
import {concentration,cases,bin,timeCuts,heightCuts,caps} from "./effects-model.js";

const $=id=>document.getElementById(id);
const menu=$("scenario"),main=document.querySelector("main"),canvas=document.querySelector("canvas");
const ctx=canvas.getContext("2d");
const choices=new Map();
for(const key of ["seoul","london","paris","tokyo","newyork","dubai"]){
  const city=cities[key];
  for(const [index,option] of (city.sky?caps:city.gates).entries()){
    const label=city.name+" · "+(city.sky?option+" m 높이 제한":option[0]+(city.walk?"":" 차단"));
    const id=key+"-"+index;
    choices.set(id,{key,city,index,label});
    menu.add(new Option(label,id));
  }
}
const colors=["#69edd4","#ffb472"];
const fmt=n=>Number(n.toFixed(2)).toLocaleString("ko");
let revision=0;
async function load(){
  const token=++revision;
  const [scenario,caseId]=location.hash.slice(1).split("/");
  menu.value=choices.has(scenario)?scenario:"seoul-0";
  const {key,city,index,label}=choices.get(menu.value);
  main.hidden=true;
  $("summary").textContent="불러오는 중…";
  const response=await fetch(key+".json");
  const data=await response.json();
  if(token!==revision)return;
  const rows=cases(data,city,index).sort((a,b)=>b.value-a.value||a.id-b.id);
  const cuts=city.sky?heightCuts:timeCuts;
  const names=city.sky?["미변경","0 초과 12 미만","12–24","24–50","50–100","100 이상"]:
    ["미변경","0 초과 1 미만","1–3","3–5","5–10","10–20","20 이상"];
  const groups=names.map(()=>[]);
  for(const row of rows)groups[bin(row.value,cuts)].push(row);
  const unit=city.sky?"m":"초";
  const value=v=>fmt(v)+" "+unit;
  const mean=rows.reduce((s,r)=>s+r.value,0)/rows.length;
  $("summary").replaceChildren(...[["전체",rows.length],["미변경",groups[0].length],
    ["평균",value(mean)],["최대",value(rows[0].value)]].map(([key,v])=>{
      const node=document.createElement("span"),b=document.createElement("b");
      b.textContent=v;
      node.append(key+" ",b);
      return node;
    }));
  $("metric").textContent=city.sky?"높이 감소 (m) · 건물 형상 수":"추가 시간 (분) · 통행 건수";
  $("title").textContent=label;
  $("method").textContent=city.sky?"동일 건물 형상 · 높이 비례 모식도":
    (city.walk?"같은 도로망 · 자동차 30 km/h → 도보 5 km/h":"자동차 30 km/h · 혼잡 미반영")+" · 동일 축척 · A 출발 / B 도착";
  const {affected,top,share,ranks}=concentration(rows);
  const limit=rows[top-1];
  $("cutoff").disabled=!top;
  $("share").textContent=top?top+" / "+affected+"건 · "+(city.sky?"총 높이 감소량":"총 추가 시간")+"의 "+(share*100).toFixed(1)+"%":"변경 사례 없음";
  $("threshold").textContent=top?"경계 "+value(limit.value)+" · 건수 올림 · 경계 동률 모두 포함":"";
  const plotX=i=>600*i/(rows.length-1);
  const plotY=v=>95-90*v/(rows[0].value||1);
  const points=rows.map((r,i)=>plotX(i)+" "+plotY(r.value));
  const path="M"+points.join(" L");
  $("curve").setAttribute("d",path);
  $("area").setAttribute("d",path+" L600 100 H0Z");
  $("topCurve").setAttribute("d",top?"M"+points.slice(0,top).join(" L"):"");
  $("avgLine").setAttribute("d","M0 "+plotY(mean)+"H600");
  const slider=$("position");
  slider.max=rows.length-1;
  slider.oninput=()=>focusRow(rows[Number(slider.value)]);
  $("cutoff").onclick=()=>focusRow(limit);
  let selected,at;
  function draw(){
    const group=groups[selected],row=group[at];
    const {first,last,index:position}=ranks.get(row.id);
    const rank=first===last?first+"위":first+"–"+last+"위 동률";
    $("rank").textContent="전체 "+rows.length+"건 중 "+rank+(position<top?" · 상위군":"");
    $("average").textContent="평균 대비 "+(row.value>=mean?"+":"−")+value(Math.abs(row.value-mean));
    const px=plotX(position);
    $("needle").setAttribute("d","M"+px+" 0V100");
    $("dot").setAttribute("cx",px);
    $("dot").setAttribute("cy",plotY(row.value));
    slider.value=position;
    slider.setAttribute("aria-valuetext",rank+" · "+value(row.value));
    $("caseLink").href="#"+menu.value+"/"+row.id;
    $("count").textContent=(at+1)+" / "+group.length;
    $("prev").disabled=$("next").disabled=group.length===1;
    $("selection").textContent=names[selected]+(selected?city.sky?" (m)":" (분)":"")+" · 변화량 내림차순";
    $("case").textContent=(city.sky?"건물 형상":"통행")+" #"+row.id;
    $("delta").textContent=(city.sky?"감소 ":"추가 ")+value(row.value);
    const sides=city.walk?["자동차","도보"]:["기존","변경"];
    [row.before,row.after].forEach((v,i)=>{
      const distance=city.sky?"":" · "+fmt(row.paths[i].meters/1000)+" km";
      $(i?"after":"before").textContent=sides[i]+" "+value(v)+distance;
    });
    canvas.setAttribute("aria-label",[$("case"),$("before"),$("after")].map(n=>n.textContent).join(" "));
    ctx.clearRect(0,0,880,430);
    ctx.fillStyle="#344a60";ctx.fillRect(439,0,2,430);
    if(city.sky){
      for(const [i,h] of [row.before,row.after].entries()){
        const height=336*h/Math.max(row.before,1),x=140+i*440;
        ctx.strokeStyle="#566b80";ctx.setLineDash([6,5]);ctx.strokeRect(x,46,160,336);ctx.setLineDash([]);
        ctx.fillStyle=colors[i];ctx.fillRect(x,382-height,160,height);
        ctx.fillStyle="#08152066";
        for(let y=370;y>390-height;y-=16)ctx.fillRect(x+8,y,144,6);
      }
      return;
    }
    const points=row.paths.flatMap(p=>p.path);
    const [x,z]=[0,1].map(i=>points.map(p=>p[i]));
    const minX=Math.min(...x),minZ=Math.min(...z);
    const w=Math.max(...x)-minX,h=Math.max(...z)-minZ;
    const scale=342/Math.max(w,h,1);
    row.paths.forEach(({path},i)=>{
      ctx.save();ctx.translate(440*i,0);ctx.beginPath();ctx.rect(0,0,439,430);ctx.clip();
      const X=p=>220+(p[0]-minX-w/2)*scale,Y=p=>215+(p[1]-minZ-h/2)*scale;
      ctx.beginPath();
      for(const p of data.nodes)for(let j=2;j<p.length;j++){
        const q=data.nodes[p[j]];
        ctx.moveTo(X(p),Y(p));ctx.lineTo(X(q),Y(q));
      }
      ctx.strokeStyle="#27425a";ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.lineJoin="round";
      for(const p of path)ctx.lineTo(X(p),Y(p));
      ctx.strokeStyle=colors[i];ctx.lineWidth=7;ctx.stroke();
      ctx.textAlign="center";ctx.font="bold 22px system-ui";
      for(const [p,name] of [[path[0],"A"],[path.at(-1),"B"]]){
        ctx.beginPath();ctx.arc(X(p),Y(p),18,0,Math.PI*2);ctx.fillStyle=colors[i];ctx.fill();
        ctx.fillStyle="#07131f";ctx.fillText(name,X(p),Y(p)+8);
      }
      ctx.restore();
    });
  }
  function focusRow(row){
    const i=bin(row.value,cuts);
    select(i,groups[i].indexOf(row));
  }
  function select(i,offset=0){
    selected=i;at=offset;
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    draw();
  }
  const buttons=groups.map((group,i)=>{
    const button=document.createElement("button"),pct=100*group.length/rows.length;
    button.innerHTML=`<span>${names[i]}</span><i><b style="width:${pct}%;min-width:${group.length?2:0}px"></b></i><strong>${group.length}</strong><small>${pct.toFixed(1)}%</small>`;
    button.disabled=!group.length;
    button.onclick=()=>select(i);
    return button;
  });
  $("bins").replaceChildren(...buttons);
  for(const [id,d] of [["prev",-1],["next",1]])$(id).onclick=()=>{
    at=(at+d+groups[selected].length)%groups[selected].length;draw();
  };
  focusRow(rows.find(r=>String(r.id)===caseId)??rows[0]);
  main.hidden=false;
  main.dataset.scenario=menu.value;
}
function refresh(){
  load().catch(error=>{console.error(error);if(main.hidden)$("summary").textContent="자료 로드 실패 · 새로고침해 주세요";});
}
menu.onchange=()=>{location.hash=menu.value;};
window.onhashchange=refresh;
refresh();
