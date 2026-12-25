// A fragment-only navigation does not load a new document. Reinitialize the iframe.
// The browser's back button from a city to the globe is the exception: popstate below has handled it.
let returned=false;
window.addEventListener("hashchange",()=>{if(returned)returned=false;else location.reload();});

import {seasons,atmosphere} from "./seasons.js";
import {stamps} from "./emblems.js";
import {globe,places} from "./globe.js";
import {address,base,parse} from "./effects-model.js";
import {duration,lang,languageMenu,local,tr} from "./site.js";
import {areas,cityNames,policies,skyQuestion} from "./words.js";
import {stories,words} from "./ride-words.js";
stamps();
const $=id=>document.getElementById(id);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
let render,failed=false;
function apologize(){
  if(!failed)return;
  const link=document.createElement("a");
  link.href=local("effects.html");
  link.textContent=tr("정책 효과는 지도 두 장으로 볼 수 있습니다 ›","The policy effects need no 3D ›","政策効果は3Dなしで見られます ›");
  $("introText").replaceChildren(tr("3D 지도를 열지 못했습니다. ","The 3D map did not open. ","3D地図を開けませんでした。"),link);
  $("choices").hidden=$("space").hidden=true;
}
let lon=63,lat=48,day=false,mini=false,traffic=true,city=null,ready=false,playing=false,exploring=false;
let gate=0,assumptions=base,travelers=[];
let identical=false,weather=true,moment=null,resume=0,wasPlaying=false;
let s=0,last=0,drag=null,from,revision=0;
let frame=$("city");
languageMenu($("language"),()=>{
  words();
  frame.contentWindow?.speak?.(lang);
  apologize();
  if(render)draw();
});
try {render=await globe($("space"));}
catch {
  failed=true;
  apologize();
  throw Error("Globe unavailable");
}
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
/** "서울로", but "런던으로": the particle follows the last sound of the name. */
function toward(name){
  const end=(name.charCodeAt(name.length-1)-0xac00)%28;
  return tr(name+(end&&end!==8?"으로":"로"),"To "+name,name+"へ");
}
const trip=()=>travelers[+$("traveler").value]?.id??null;
const here=()=>address(city+"-"+gate,trip(),assumptions);
function playLabel(ended){
  $("play").textContent=playing?tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止"):
    ended?tr("↻ 다시","↻ Again","↻ 再生"):tr("▶ 재생","▶ Play","▶ 再生");
}
/** What the two people do at this moment, or how the ride ended. */
function status(info,walking){
  const late=duration(info.late);
  if(s>=25){
    if(info.late<1)return tr("도착 시간이 같습니다","Both arrive at the same time","到着は同じ時刻です");
    return walking?tr("걸으면 "+late+" 더 걸립니다","Walking takes "+late+" longer","歩くと"+late+"長くかかります"):
      tr(late+" 늦게 도착합니다","Arrives "+late+" later",late+"遅れて着きます");
  }
  if(walking)return tr("같은 길을 차와 도보로","The same way by car and on foot","同じ道を車と徒歩で");
  if(s>=15&&traffic){
    const [a,b]=info.states.map(q=>Math.round(q.traveled)+" m"),t=Math.floor(s-15);
    return (s<20?tr("빨간불","Red light","赤信号"):tr("파란불","Green light","青信号"))+" · "+
      tr(`${t}초간 ${a}와 ${b} 이동`,`${a} and ${b} in ${t} s`,`${t}秒で${a}と${b}進行`);
  }
  if(info.late<1)return tr("같은 길입니다","The same way","同じ道です");
  return tr(info.extra+" 더 멉니다",info.extra+" farther",info.extra+"遠くなります")+
    (info.maximum?tr(" · 240건 중 최대"," · the most of 240"," · 240件中で最大"):"");
}
function draw(){
  if(exploring)return;
  const daily=moment!==null,sky=city==="dubai",walking=city==="newyork";
  $("pair").hidden=$("same").hidden=!daily;
  $("focus").hidden=!mini||!city||s<5;
  // The day is drawn around the first policy of a city.
  $("life").hidden=!city||!ready||(gate>0&&!sky);
  $("life").textContent=tr("도시의 하루","One day","街の一日");
  $("life").setAttribute("aria-pressed",daily);
  $("style").textContent=day?tr("밤 지도","Night","夜の地図"):tr("종이 지도","Paper","紙の地図");
  const active=mini&&city&&ready;
  $("season").hidden=!active;
  $("air").hidden=!active||!weather||s<3.9;
  if(active){
    const name=tr(...seasons[city][0]);
    $("season").textContent=tr("가상 날씨: ","Made-up weather: ","仮想の天気: ")+name;
    $("season").setAttribute("aria-pressed",weather);
    if(!$("air").hidden){
      $("air").style.opacity=ease((s-3.9)/2);
      atmosphere($("air"),city,moment??s,daily?1:ease((s-8.5)/3.2),daily&&innerHeight>=innerWidth);
    }
  }
  $("traveler").hidden=$("status").hidden=$("me").hidden=sky;
  $("traffic").hidden=sky||walking;
  $("who").hidden=!city||!ready||daily||s<8.5;
  $("mini").setAttribute("aria-pressed",mini);
  $("land").hidden=Boolean(city);
  $("credits").hidden=!city;
  $("synthetic").textContent=daily?tr("가상 장면","Made-up scene","仮想の場面"):tr("가상 통행","Synthetic trips","仮想の移動");
  if(!city||!ready){render(lon,lat,3.8,day||mini);return;}
  const [x,y]=places[city],name=tr(...cityNames[city]);
  const focus=ease(s/3.4),zoom=ease((s-1.6)/4.4),fade=ease((s-3.9)/2.0);
  const turn=((x-from[0]+540)%360+360)%360-180;
  if(fade<1)render(from[0]+focus*turn,from[1]+focus*(y-from[1]),3.8*Math.exp(-4.45*zoom),day||mini);
  $("space").style.opacity=1-fade;
  $("flare").style.opacity=.72*Math.sin(Math.PI*fade)**3;
  const policy=policies[city]?.[gate];
  $("stage").textContent=name+" · "+tr(...areas[city]);
  if(s<3.8){
    $("caption").textContent=toward(name);
    $("chapter").hidden=false;
    $("seam").hidden=$("labels").hidden=true;
    $("seek").value=s;
    playLabel();
    return;
  }
  const info=frame.contentWindow.sceneAt(s,day||mini,mini,traffic,weather,moment,identical);
  $("caption").textContent=s<4?toward(name):s<8.5?tr(...(policy?.question??skyQuestion)):
    sky?tr("같은 도시, 두 스카이라인","One city, two skylines","同じ街、二つのスカイライン"):
    walking?tr("같은 거리, 다른 속도","Same streets, different speeds","同じ通り、違う速さ"):
    tr("한 사람, 두 개의 경로","One person, two routes","一人に二つの経路");
  $("chapter").hidden=s>10.2||daily;
  $("seam").hidden=s<8.5||daily;
  $("seam").style.opacity=ease((s-8.5)/.7);
  $("labels").hidden=s<=10.2||daily;
  const sides={
    bridge:[tr("열림","Open","開通"),tr("닫힘","Closed","閉鎖")],
    crossing:[tr("차가 다님","With cars","車あり"),tr("차 없음","Car-free","車なし")],
    walk:[tr("자동차","By car","車"),tr("도보","On foot","徒歩")]
  }[policy?.place];
  for(let i=0;i<2;i++){
    const card=$("labels").children[i];
    if(sky){
      card.textContent=i?tr("상한 ","Limit ","上限 ")+info.limit+" m":tr("지도 최고 ","Tallest on the map ","地図上の最高 ")+info.peak+" m";
      continue;
    }
    const left=info.remaining[i];
    const distance=left<1000?Math.ceil(left)+" m":(left/1000).toFixed(2)+" km";
    card.textContent=sides[i]+" · "+(s<15?info.distances[i]:left<.01?tr("도착 ✓","Arrived ✓","到着 ✓"):
      tr(distance+" 남음",distance+" left","残り"+distance));
    if(s>=15 && traffic && !walking){
      const state=info.states[i];
      const speed=left<.01?0:Math.round(state.hero.v*3.6);
      const sub=document.createElement("small");
      sub.textContent=speed+" km/h · "+tr("정지 "+state.stopped+"대",state.stopped+" stopped","停止"+state.stopped+"台");
      const bar=document.createElement("i");
      bar.style.setProperty("--level",Math.min(100,state.stopped*9)+"%");
      const detail=document.createElement("em");
      detail.textContent=tr("이 길을 쓰는 통행 "+state.count+"건",state.count+" trips use this road","この道を使う移動"+state.count+"件");
      card.append(sub,bar,detail);
    }
  }
  if(!sky)$("status").textContent=status(info,walking);
  // The ride leads to the other trips of the policy, and back to where it came from.
  $("outcome").textContent=sky?tr("낮아지는 건물 모두 보기 ›","See every building it lowers ›","低くなる建物をすべて見る ›"):
    tr("240건과 비교 ›","Compare all 240 trips ›","240件と比べる ›");
  $("outcome").href=local("effects.html"+here());
  if(daily){
    const [before,person,after,other]=stories[city].map(text=>tr(...text));
    $("caption").textContent=person+" → "+other;
    $("pair").dataset.mode=city+identical;
    const cards=$("pair").children;
    cards[0].firstElementChild.textContent="A · "+before;
    cards[0].lastElementChild.textContent=person;
    cards[1].firstElementChild.textContent="B · "+(identical?before:after);
    cards[1].lastElementChild.textContent=identical?person:other;
    $("same").firstElementChild.textContent=tr("같은 사람의 하루, 가상 장면입니다.","One person's day, in made-up scenes.","同じ人の一日を描いた仮想の場面です。");
    $("mirror").textContent=tr("B도 A와 같은 조건으로","Give B the same conditions as A","BもAと同じ条件にする");
    $("mirror").setAttribute("aria-pressed",identical);
    $("seek").value=(moment-5)*25/6;
    playLabel(moment===11);
    return;
  }
  $("seek").value=s;
  playLabel(s>=25);
}
// A new address in the same iframe would add its own step to the browser's history.
// A new iframe that gets its address before it is inserted does not.
function load(url){
  const next=frame.cloneNode(false);
  if(url)next.src=url;
  else next.removeAttribute("src");
  next.hidden=!url;
  frame.replaceWith(next);
  frame=next;
}
function start(key,{dailyView=false,index=0,wanted=null,chosen=base}={}){
  if(city)return;
  const token=++revision;
  $("space").inert=true;
  // The ride keeps the 24 m limit, the second of the height policies.
  gate=key==="dubai"?1:index;assumptions=chosen;travelers=[];
  city=key;from=[lon,lat];s=0;playing=false;ready=false;
  $("intro").hidden=$("choices").hidden=true;
  $("dock").hidden=$("home").hidden=$("chapter").hidden=false;
  $("stage").textContent=tr(...cityNames[key])+" · "+tr(...areas[key]);
  $("caption").textContent=tr("지도를 불러오는 중…","Loading the map…","地図を読み込み中…");
  for(const id of Object.keys(places)) $(id).style.display=id===key?"":"none";
  $("space").style.pointerEvents="none";
  frame.inert=true;
  frame.style.pointerEvents="none";
  // The page in it shows its own header until the map is there.
  frame.style.visibility="hidden";
  const deadline=performance.now()+18000;
  function waitForMap(){
    if(revision!==token||exploring)return;
    if(!frame.contentWindow.sceneAt){
      if(!frame.contentWindow.failed&&performance.now()<deadline){setTimeout(waitForMap,60);return;}
      $("caption").textContent=tr("지도를 불러오지 못했습니다. 지구로 돌아가 다시 시도하세요.","The map did not load. Go back to the globe and try again.","地図を読み込めませんでした。地球に戻ってもう一度お試しください。");
      return;
    }
    frame.style.visibility="";
    travelers=frame.contentWindow.travelers;
    $("traveler").replaceChildren(...travelers.map(({id,delta},i)=>
      new Option("#"+id+(key==="newyork"?" · ":" · +")+delta+" m",i)));
    // A trip from the policy effects starts where its two routes part.
    const at=travelers.findIndex(({id})=>id===wanted);
    if(at>=0){
      $("traveler").value=at;
      frame.contentWindow.pickTraveler(at);
      s=8.5;
    }
    ready=true;
    $("controls").hidden=false;
    playing=!reduced;
    last=performance.now();
    if(!/^#(mini|daily)-/.test(location.hash))history.replaceState(history.state,"",here());
    if(dailyView)$("life").click();
    else draw();
  };
  load("atlas.html?earth&lang="+lang+address(key+"-"+gate,wanted,assumptions));
  setTimeout(waitForMap,100);
  draw();
}
function choose(key){
  if(city)return;
  history.pushState(null,"","#"+key+"-0");
  history.replaceState({globe:history.length},"");
  start(key);
}
function home(){
  // The globe is one step back when the city was chosen on it and nothing was opened in the map since.
  if(history.state?.globe===history.length){history.back();return;}
  history.replaceState(null,"",location.pathname+location.search);
  showGlobe();
}
window.addEventListener("popstate",()=>{
  if(location.hash||!city)return;
  returned=true;
  showGlobe();
});
function showGlobe(){
  moment=null;
  revision++;
  load("");
  $("space").inert=false;
  $("space").style.pointerEvents="";exploring=playing=ready=false;city=null;lon=63;lat=48;
  $("scene").hidden=$("intro").hidden=$("choices").hidden=false;
  for(const id of ["back","labels","chapter","seam","controls","dock","home"]) $(id).hidden=true;
  $("space").style.opacity=1;
  $("flare").style.opacity=0;
  for(const id of Object.keys(places)) $(id).style.display="";
  draw();
}
for(const id of Object.keys(places)){
  $(id).onclick=$("go"+id[0].toUpperCase()+id.slice(1)).onclick=()=>choose(id);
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
  draw();
};
$("play").onclick=()=>{if(moment===11)moment=5;if(s>=25)s=0;playing=!playing;last=performance.now();draw();};
$("seek").oninput=()=>{playing=false;if(moment!==null)moment=5+6*(+$("seek").value)/25;else s=+$("seek").value;draw();};
$("split").onclick=()=>{moment=null;s=8.5;playing=!reduced;last=performance.now();draw();};
$("traffic").onclick=()=>{
  traffic=!traffic;
  $("traffic").setAttribute("aria-pressed",traffic);
  draw();
};
$("traveler").onchange=()=>{
  frame.contentWindow.pickTraveler(Number($("traveler").value));
  history.replaceState(history.state,"",here());
  s=reduced?19:12.5;
  playing=!reduced;
  last=performance.now();
  draw();
};
$("me").onclick=()=>{moment=null;s=reduced?19:12;playing=!reduced;last=performance.now();draw();};
$("enter").onclick=()=>{
  $("focus").hidden=true;
  moment=null;
  $("air").hidden=true;
  exploring=true;playing=false;frame.onload=null;
  $("scene").hidden=$("dock").hidden=true;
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
new ResizeObserver(()=>requestAnimationFrame(()=>requestAnimationFrame(draw))).observe($("view"));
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

// #london-1/13&car=20 is a trip of the policy effects.
// #mini-london and #daily-london open the miniature and its day.
const [,opening="",place=""]=/^#(mini-|daily-)?(.*)$/.exec(location.hash)??[];
const {scenario,trip:wanted,assumptions:chosen}=parse("#"+place);
const [key,index="0"]=scenario.split("-");
if(Object.hasOwn(places,key)){
  if(opening)$("mini").click();
  const known=policies[key]?.[index]?Number(index):0;
  start(key,{dailyView:opening==="daily-",index:known,
    wanted:known===Number(index)?wanted:null,chosen});
}
