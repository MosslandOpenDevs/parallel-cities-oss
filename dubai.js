import {daily} from "./daily.js";
import {illuminate} from "./seasons.js";
import * as T from "three";
import {companion} from "./companion.js";
import { cities } from "./atlas-model.js";
import { createView } from "./han-view.js";
const $=id=>document.getElementById(id);
const data=await (await fetch("dubai.json")).json();
data.variantCount=data.buildings.length;
const view=createView($("map"),data);
const {camera,control,mat}=view.trafficContext();
let limit=24,light=false;
const peak=Math.max(...data.buildings.map(b=>b[0]));
function cap(){
  limit=Number($("gate").value);
  view.alternative(data.buildings.map(([h,b,c,p])=>[Math.min(h,limit),b,c,p]));
  $("right").textContent=limit+" m";
  $("affected").textContent=data.buildings.length.toLocaleString();
  $("mean").textContent=data.buildings.filter(b=>b[0]>limit).length;
  $("extra").textContent=(peak-limit).toFixed(1)+" m";
}
function reset(){
  control.target.set(0,345,0);
  camera.position.set(970,945,1720);
  control.update();
}
function theme(){
  view.theme(!light);
  document.body.classList.toggle("light",light);
  $("theme").textContent=light?"☾ 야경":"☀ 주간";
}
$("title").textContent="두바이 다운타운의 높이를 제한하면?";
$("label").textContent="DUBAI　/　건물 높이 실험";
$("gate").replaceChildren(...[12,24,48,100].map(h=>new Option(h+" m 제한",h,false,h===24)));
$("gate").setAttribute("aria-label","높이 제한");
$("gate").onchange=cap;
$("reset").onclick=reset;
$("theme").onclick=()=>{light=!light;theme();};
$("pin").textContent="같은 건물 윤곽 · 높이만 변경";
document.querySelector("footer").remove();
document.querySelector(".card").firstChild.data="● 지도 최고 높이";
$("after").firstChild.data="● 가상 상한";
$("left").textContent=peak+" m";
document.querySelectorAll("article").forEach((a,i)=>a.firstChild.data=["전체 형상","높이 변경 형상","최고 높이 차이"][i]);
document.querySelectorAll("p")[0].textContent="높이 상한을 바꾸고 드래그로 두 도시를 같은 각도에서 관찰하세요. 건물의 위치와 바닥 윤곽은 유지합니다.";
document.querySelectorAll("p")[1].textContent="지도에는 추정 높이와 누락된 건물 부분이 있습니다. 최고 높이는 추출한 형상의 값입니다. 실제 건축물 높이나 도시계획 효과로 해석할 수 없습니다.";
for(const key of Object.keys(cities)){
  $(key).classList.toggle("active",key==="dubai");
  $(key).onclick=()=>location.hash=key;
}
window.onhashchange=()=>location.reload();
view.compare(true);
cap();theme();reset();
const smooth=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t);};
const cinema=location.search==="?earth"&&parent!==window;
if(cinema){
  document.body.classList.add("shoot","embedded");
  control.enabled=false;
  window.travelers=[];
  const {scene,group}=view.trafficContext();
  const sun=new T.DirectionalLight(0xffedd5,2);
  sun.position.set(-12,23,8);
  const fill=new T.HemisphereLight(0xfff5de,0xb3c9fa,1.8);
  scene.add(sun,fill);
  const life=daily(scene,"dubai");
  const rides=[0,1].map(i=>{
    const ride=companion(i,"dubai");
    ride.root.userData.mask=1<<i;
    group.add(ride.root);
    return ride;
  });
  // Illustrative viewing axis, independent of the mapped height experiment.
  const route={path:[[0,520],[0,120]],lengths:[0,400],meters:400};
  window.sceneAt=(s,day,mini,traffic,weather=true,moment=null,identical=false)=>{
    sun.intensity=2;fill.intensity=1.8;
    illuminate("dubai",mat,sun,fill,s,mini&&weather);
    light=day;
    view.theme(!day);
    mat.uniforms.printStyle.value=mini?2:1;
    const approach=smooth((s-3.3)/5),split=smooth((s-8.5)/3.2);
    const a=s*.13-.5;
    const r=1840+3750*(1-approach)+220*Math.cos(s*.45);
    camera.position.set(Math.sin(a)*r,720+3600*(1-approach)+210*Math.cos(.27*s),Math.cos(a)*r);
    camera.lookAt(0,335,0);
    view.compare(true,moment===null?split:1,moment!==null,moment!==null&&identical);
    const t=Math.max(0,s-15),x=t*6;
    const p=rides.map(ride=>ride.update(route,120+x,s>=14.8,{origin:120,t,hero:{x,v:6},vehicles:[],free:true}))[0];
    const start=camera.position.clone(),zoom=(Math.pow(.006,smooth((s-12)/6))-.006)/.994;
    const center=new T.Vector3(0,335,0);
    if(s>12)life(camera,25);
    view.follow(s<=12?(i,cam,cut)=>{
      cut.set(0,0,0);
      life(cam,moment??s,moment!==null,moment!==null||split>0?i:0);
    }:(i,cam,cut)=>{
      const gaze=smooth((s-20)/4);
      const focus=center.clone().lerp(new T.Vector3(0,7,p.z-4),smooth((s-12)/3.5));
      cam.position.copy(focus).add(new T.Vector3(0,4.2,18).lerp(start.clone().sub(center),zoom));
      cam.position.lerp(new T.Vector3(530,325,1570),gaze);
      cam.lookAt(focus.lerp(new T.Vector3(14,315,-24),gaze));
      cut.set(0,p.z,256*smooth((s-14)/2)*(1-gaze));
    });
    view.draw(0,true);
    return {question:cities.dubai.question,labels:["지도 최고 "+peak+" m","상한 "+limit+" m"]};
  };
  window.explore=()=>{
    life(camera,25);
    mat.uniforms.season.value=0;
    history.replaceState(null,"",location.pathname+location.hash);
    document.body.classList.remove("shoot");
    view.follow(null);
    for(const ride of rides)group.remove(ride.root);
    control.enabled=true;
    theme();reset();view.compare(true);
    tick();
  };
}
function tick(){view.draw(0,false);requestAnimationFrame(tick);}
if(!cinema)tick();
