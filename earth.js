// A fragment-only navigation does not load a new document. Reinitialize the iframe.
window.addEventListener("hashchange",()=>location.reload());

import {seasons,atmosphere} from "./seasons.js";
import {stamps} from "./emblems.js";
stamps();
import {globe, places} from "./globe.js";
const $=id=>document.getElementById(id);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let render;
try {render=await globe($("space"));}
catch {
  $("introText").innerHTML='<a href="atlas.html">지구 화면을 열 수 없습니다. 도시 비교로 이동 ↗</a>';
  throw Error("Globe unavailable");
}
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
let lon=63,lat=48,day=false,mini=false,traffic=true,city=null,ready=false,playing=false,exploring=false;
let identical=false,weather=true,moment=null,resume=0,wasPlaying=false;
const stories={
  seoul:["잠실대교 개방","유람선에서 쉬기","잠실대교 폐쇄 · 통근선 운항","배로 출근하기"],
  london:["웨스트민스터교 개방","강변을 따라 걷기","교량 폐쇄 · 입구 통제","우회 안내 기다리기"],
  tokyo:["차량과 신호 공유","신호에 맞춰 건너기","보행 전용 · 거리 공연","광장에 머물기"],
  paris:["퐁루아얄 개방","광장 산책하기","교량 폐쇄 · 자전거 우회로","자전거로 돌아가기"],
  newyork:["차량 진입 허용","옥상 주차장으로","차 없는 거리 · 옥상 재활용","빙판에서 스케이트 타기"],
  dubai:["고층 건축 허용","전망대에서 관람","높이 상한 24 m · 수변 데크","물가에서 관람"]
};
const late=seconds=>{
  const total=Math.round(seconds),m=Math.floor(total/60);
  return (m?m+"분 ":"")+total%60+"초";
};
let s=0,last=0,drag=null,from,revision=0;
const frame=$("city");
function draw(){
  if(exploring)return;
  $("pair").hidden=moment===null;
  $("focus").hidden=!mini||!city||s<5;
  $("life").hidden=!city||!ready;
  $("life").textContent=moment===null?"도시의 하루":"↩ 비교로";
  $("life").setAttribute("aria-pressed",moment!==null);
  const active=mini&&city&&ready;
  $("season").hidden=!active;
  $("air").hidden=!active||!weather||s<3.9;
  if(active){
    const [name,time]=seasons[city];
    $("season").textContent=weather?"가상 "+time+"　"+name:"날씨 켜기";
    $("season").setAttribute("aria-pressed",weather);
    if(!$("air").hidden){
      $("air").style.opacity=ease((s-3.9)/2);
      atmosphere($("air"),city,moment??s,moment===null?ease((s-8.5)/3.2):1,moment!==null&&innerHeight>=innerWidth);
    }
  }
  const sky=city==="dubai", walking=city==="newyork";
  $("me").hidden=sky;
  $("traffic").hidden=!city||s<12.4||sky||walking;
  $("who").hidden=!city||s<12.4||sky;
  $("mini").setAttribute("aria-pressed",mini);
  if(!city||!ready){render(lon,lat,3.8,day||mini);return;}
  const [x,y,name,label,river]=places[city];
  const focus=ease(s/3.4),zoom=ease((s-1.6)/4.4),fade=ease((s-3.9)/2.0);
  const turn=((x-from[0]+540)%360+360)%360-180;
  if(fade<1)render(from[0]+focus*turn,from[1]+focus*(y-from[1]),3.8*Math.exp(-4.45*zoom),day||mini);
  $("space").style.opacity=1-fade;
  $("flare").style.opacity=.72*Math.sin(Math.PI*fade)**3;
  if(s<3.8){
    $("credits").textContent="© OpenStreetMap contributors · ODbL";
    $("stage").textContent=label+"　/　"+river+"　·　01 · 지구";
    $("caption").textContent=name+"으로";
    $("chapter").hidden=false;
    $("seam").hidden=$("labels").hidden=true;
    $("seek").value=s;
    $("play").textContent=playing?"Ⅱ 정지":"▶ 재생";
    return;
  }
  const info=frame.contentWindow.sceneAt(s,day||mini,mini,traffic,weather,moment,identical);
  $("stage").textContent=label+"　/　"+river+"　·　"+(s<4?"01 · 지구":s<8.5?"02 · 진입":"03 · 분기");
  $("caption").textContent=s<4?name+"으로":s<8.5?(info.question||info.title+"를 건널 수 없다면?"):(sky?"같은 도시, 두 스카이라인":walking?"같은 거리, 다른 속도":"한 사람, 두 개의 경로");
  $("chapter").hidden=s>10.2;
  $("seam").hidden=s<8.5;
  $("seam").style.opacity=ease((s-8.5)/.7);
  $("labels").hidden=s<=10.2;
  for(let i=0;i<2;i++){
    if(sky){
      $("labels").children[i].textContent=info.labels[i];
      continue;
    }
    const left=info.remaining[i];
    const distance=left<.01?"도착 ✓":(left<1000?Math.ceil(left)+" m":(left/1000).toFixed(2)+" km")+" 남음";
    const card=$("labels").children[i];
    card.textContent=(walking?(i?"도보 · ":"자동차 · "):(i?"차단 · ":"개방 · "))+(s>=15?distance:info.distances[i]);
    if(s>=15 && traffic && !walking){
      const state=info.states[i];
      const speed=left<.01?0:Math.round(state.hero.v*3.6);
      const sub=document.createElement("small");
      sub.textContent=speed+" km/h · 정지 "+state.stopped+"대";
      const bar=document.createElement("i");
      bar.style.setProperty("--level",Math.min(100,state.stopped*9)+"%");
      const detail=document.createElement("em");
      detail.textContent="구간 이용 "+state.count+"건";
      card.append(sub,bar,detail);
    }
  }
  if(!sky){
  $("who").firstElementChild.textContent="ANOTHER ME　/　시민 #"+info.trip;
  $("who").children[3].textContent=s<15?"같은 시각, 두 세계의 나":info.remaining[0]>0?"차량 추적 · 가상 거리":info.delay==="0분 0초"?"도착 차이 1초 미만":"도착 시간 차이 "+info.delay;
  if(traffic&&!walking&&s>=15&&!sky){
    const moved=info.states.map(q=>Math.round(q.traveled));
    $("who").children[3].textContent=(s<20?"적색 "+Math.ceil(20-s)+"초":"녹색")+" · "+Math.floor(s-15)+"초간 "+moved.join("m / ")+"m";
  }
  if(walking)$("who").children[3].textContent="30 vs 5 km/h · 도착 차이 "+info.delay;
  // The ride ends with what it showed, and leads to the other 239 trips.
  $("outcome").hidden=s<25;
  $("outcome").textContent=(walking?"걸으면 ":"")+(info.late<1?"도착 시간이 같습니다":late(info.late)+" 늦게 도착합니다")+" · 240건 모두 보기 ›";
  $("outcome").href="effects.html#"+city+"-0/"+info.trip;
  }
  $("credits").textContent=(s>10.2&&!walking&&!sky?"#"+info.trip+(info.maximum?" · 최대 우회 +":" · 우회 +")+info.extra+"　":"")+"© OpenStreetMap contributors · ODbL";
  if(s>=15)$("credits").textContent="가상 거리 · "+$("credits").textContent;
  if(moment!==null){
    $("stage").textContent=label+"　/　가상 일상";
    $("chapter").hidden=true;
    $("caption").textContent=stories[city][1]+" → "+stories[city][3];
    const pair=$("pair");
    const mode=city+identical;
    if(pair.dataset.mode!==mode){
      pair.dataset.mode=mode;
      $("mirror").textContent=identical?"다른 선택 적용":"같은 조건 보기";
      $("mirror").setAttribute("aria-pressed",identical);
      for(const i of [0,1]){
        const card=pair.children[i],j=identical?0:i;
        card.firstElementChild.textContent=(i?"B　":"A　")+stories[city][2*j];
        card.lastElementChild.textContent=stories[city][2*j+1];
      }
    }
    $("seek").value=(moment-5)*25/6;
    $("play").textContent=playing?"Ⅱ 정지":moment===11?"↻ 다시":"▶ 재생";
    return;
  }
  $("seek").value=s;
  $("play").textContent=playing?"Ⅱ 정지":s>=25?"↻ 다시":"▶ 재생";
}
function start(key,dailyView=false){
  if(city)return;
  const token=++revision;
  $("space").inert=true;
  city=key;from=[lon,lat];s=0;playing=false;ready=false;
  $("intro").hidden=$("choices").hidden=true;
  $("home").hidden=$("chapter").hidden=false;
  $("stage").textContent=places[key][3];
  $("caption").textContent="도시를 준비하고 있습니다…";
  $("credits").textContent="© OpenStreetMap contributors · ODbL";
  for(const id of Object.keys(places)) $(id).style.display=id===key?"":"none";
  $("space").style.pointerEvents="none";
  frame.inert=true;
  frame.style.pointerEvents="none";
  frame.hidden=false;
  const deadline=performance.now()+18000;
  function waitForMap(){
    if(revision!==token||exploring)return;
    if(!frame.contentWindow.sceneAt){
      if(performance.now()<deadline){setTimeout(waitForMap,60);return;}
      $("caption").textContent="지도 로드 실패 · 지구로 돌아가 다시 시도하세요";
      return;
    }
    $("traveler").replaceChildren(...frame.contentWindow.travelers.map(({id,delta},i)=>
      new Option("#"+id+(key==="newyork"?" · ":" · +")+delta+"m",i)));
    ready=true;
    $("controls").hidden=false;
    playing=!reduced;
    last=performance.now();
    if(dailyView)$("life").click();
    else draw();
  };
  frame.src="atlas.html?earth#"+key;
  setTimeout(waitForMap,100);
}
function home(){
  moment=null;
  revision++;
  frame.onload=null;
  frame.hidden=true;
  $("space").inert=false;
  frame.removeAttribute("src");
  $("space").style.pointerEvents="";exploring=playing=ready=false;city=null;lon=63;lat=48;
  $("scene").hidden=$("intro").hidden=$("choices").hidden=false;
  for(const id of ["back","labels","chapter","seam","controls","home"]) $(id).hidden=true;
  $("credits").textContent="";
  $("space").style.opacity=1;
  $("flare").style.opacity=0;
  for(const id of Object.keys(places)) $(id).style.display="";
  draw();
}
for(const id of Object.keys(places)){
  $(id).onclick=$("go"+id[0].toUpperCase()+id.slice(1)).onclick=()=>start(id);
}
$("back").onclick=$("home").onclick=home;
$("life").onclick=()=>{
  if(moment===null){
    identical=false;resume=s;wasPlaying=playing;
    if(!mini)$("mini").click();
    moment=reduced?8:5;s=7.6;playing=!reduced;
  }else{
    moment=null;s=resume;playing=wasPlaying;
  }
  last=performance.now();
  draw();
};
$("mirror").onclick=()=>{identical=!identical;draw();};
$("season").onclick=()=>{weather=!weather;draw();};
$("mini").onclick=()=>{
  mini=!mini;
  document.body.classList.toggle("day",day||mini);
  draw();
};
$("style").onclick=()=>{
  mini=false;
  day=!day;
  document.body.classList.toggle("day",day);
  $("style").textContent=day?"☾ 야간 지도":"☀ 종이 판화";
  draw();
};
$("play").onclick=()=>{if(moment===11)moment=5;if(s>=25)s=0;playing=!playing;last=performance.now();draw();};
$("seek").oninput=()=>{playing=false;if(moment!==null)moment=5+6*(+$("seek").value)/25;else s=+$("seek").value;draw();};
$("split").onclick=()=>{moment=null;s=8.5;playing=!reduced;last=performance.now();draw();};
$("traffic").onclick=()=>{
  traffic=!traffic;
  $("traffic").textContent=traffic?"합성 정체 ✓":"정속 비교";
  $("traffic").setAttribute("aria-pressed",traffic);
  draw();
};
$("traveler").onchange=()=>{
  frame.contentWindow.pickTraveler(Number($("traveler").value));
  s=reduced?19:12.5;
  playing=!reduced;
  last=performance.now();
  draw();
};
$("me").onclick=()=>{moment=null;s=reduced?19:12;playing=!reduced;last=performance.now();draw();};
$("enter").onclick=()=>{
  $("pair").hidden=moment===null;
  $("focus").hidden=true;
  moment=null;
  $("air").hidden=true;
  exploring=true;playing=false;frame.onload=null;
  $("scene").hidden=true;
  $("space").style.opacity=$("flare").style.opacity=0;
  $("space").style.pointerEvents="none";
  $("back").hidden=false;
  frame.inert=false;
  frame.style.pointerEvents="auto";
  frame.contentWindow.sceneAt(s,day||mini,mini,traffic,weather,moment,identical);
  frame.contentWindow.explore();
};
$("space").onpointerdown=e=>{
  if(city||e.target.closest("button"))return;
  drag=[e.clientX,e.clientY,lon,lat];
  $("space").setPointerCapture(e.pointerId);
};
$("space").onpointermove=e=>{
  if(!drag||city)return;
  lon=drag[2]+(drag[0]-e.clientX)*.28;
  lat=Math.max(-76,Math.min(76,drag[3]+(e.clientY-drag[1])*.22));
  draw();
};
$("space").onlostpointercapture=()=>drag=null;
// The map iframe resizes its drawing buffer in a ResizeObserver.
window.onresize=()=>requestAnimationFrame(()=>requestAnimationFrame(draw));
window.onkeydown=e=>{if(e.key==="Escape"&&city)home();};
function tick(now){
  if(ready&&playing&&now-last>=32){
    if(moment!==null)moment=Math.min(11,moment+Math.min(180,now-last)/1000);
    else s=Math.min(25,s+Math.min(180,now-last)/1000);
    last=now;
    if(s>=25||moment===11)playing=false;
    draw();
  }
  requestAnimationFrame(tick);
}
draw();requestAnimationFrame(tick);

if(location.hash.startsWith("#mini-") && Object.hasOwn(places,location.hash.slice(6))){
  $("mini").click();
  start(location.hash.slice(6));
}

if(location.hash.startsWith("#daily-") && Object.hasOwn(places,location.hash.slice(7))){
  $("mini").click();
  start(location.hash.slice(7),true);
}
