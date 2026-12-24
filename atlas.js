import {daily} from "./daily.js";
import {illuminate} from "./seasons.js";
import {details} from "./city-details.js";
import { block,volume } from "./block-model.js";
import {companion} from "./companion.js";
import { observationWheel } from "./wheel.js";
import * as T from "three";
import { createView } from "./han-view.js";
import { cities, experiment, position, journeyMeters } from "./atlas-model.js";
const $ = id=>document.getElementById(id);
const cinema = location.search === "?earth" && window.parent !== window;
const key = Object.hasOwn(cities,location.hash.slice(1))?location.hash.slice(1):"london";
const city=cities[key];
const data=await (await fetch(key+".json")).json();
if(key==="london") data.buildings=data.buildings.filter(([h,,,p])=>!(h===136.5 && p[0]===-276.3));
const replaced=cinema?data.buildings.filter(([h,,,p])=>
  (key==="paris"&&h===21.6&&p[0]===454.2)||
  (key==="newyork"&&h===366)||
  (key==="seoul"&&h>=408&&Math.abs(p[0]-147)<100)):[];
if(replaced.length)data.buildings=data.buildings.filter(row=>!replaced.includes(row));
const view=createView($("map"),data);
const {camera,group,control}=view.trafficContext();
const wheel=key==="london"?observationWheel(view.trafficContext().scene):()=>{};
view.compare(true);
let night=true, trips, selected, time=0, running=!matchMedia("(prefers-reduced-motion: reduce)").matches;
const speed=30/3.6;
let walkRatio=6;
const duration=seconds=>Math.floor(seconds/60)+"분 "+Math.floor(seconds%60)+"초";
const km=m=>(m/1000).toFixed(2)+" km";
function cameraScale(){
  const aspect=$("map").clientHeight/$("map").clientWidth;
  return Math.max(1,Math.min(2,2*aspect),Math.min(3.15,1.45*aspect));
}
function reset(){
  const [x,z]=city.center;
  const factor=cameraScale();
  control.target.set(x,0,z);
  control.maxDistance=18500;
  camera.position.set(x,city.span*1.06*factor,z+city.span*.68*factor);
  control.update();
}
function add(obj,i,order){
  obj.userData.mask=1<<i;
  obj.renderOrder=order;
  obj.frustumCulled=false;
  group.add(obj);
  return obj;
}
const dots=[0,1].map(i=>{
  const geo=new T.BufferGeometry();
  const attr=new T.BufferAttribute(new Float32Array(240*3),3);
  geo.setAttribute("position",attr);
  const particles=add(new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=10.;}`,
    fragmentShader:`void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.),vec3(.07,.45,.87),smoothstep(.11,.26,r)),1.-smoothstep(.16,.5,r));}`
  })),i,2);
  const marker=add(new T.Mesh(new T.SphereGeometry(city.span*.012,16,12),
    new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true})),i,5);
  return {attr,particles,marker};
});
const lines=[];
function path(route,i,width,color,order){
  const vertices=[];
  for(let j=1;j<route.length;j++){
    const [a,b]=route[j-1], [c,d]=route[j];
    const len=Math.hypot(a-c,b-d);
    if(!len)continue;
    const u=(b-d)*width/len, v=(c-a)*width/len;
    vertices.push(a+u,12,b+v,a-u,12,b-v,c+u,12,d+v,c+u,12,d+v,a-u,12,b-v,c-u,12,d-v);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  lines.push(add(new T.Mesh(geometry,new T.MeshBasicMaterial({
    color,side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false
  })),i,order));
}
function select(){
  selected=trips[+$("person").value];
  for(const o of lines){group.remove(o);o.geometry.dispose();o.material.dispose();}
  lines.length=0;
  selected.paths.forEach((r,i)=>{
    path(r.path,i,city.span*.008,0x051532,3);
    path(r.path,i,city.span*.0045,i?0xff9540:0x00efc5,4);
    $(i?"right":"left").textContent=km(r.meters);
  });
  for(const [a,b] of city.gates[+$("gate").value][1])
    path([data.nodes[a],data.nodes[b]],1,city.span*.007,0xff345e,1);
  $("extra").textContent=city.walk?duration(selected.paths[0].meters*(walkRatio-1)/speed):"+"+km(selected.extra);
  $("pin").textContent="가상 통행 #"+selected.id+" · 재생 18배속 · 빨간색은 차단";
  if(city.walk)$("pin").textContent="가상 통행 #"+selected.id+" · 같은 경로";
  time=0;
  paint();
}
function run(){
  const n=+$("gate").value;
  trips=experiment(data.nodes,city,n);
  $("title").textContent=city.walk||key==="tokyo"?city.question:city.gates[n][0]+" 통행을 막으면?";
  $("affected").textContent=trips.filter(t=>t.extra>0).length+" / 240";
  $("mean").textContent=Math.round(trips.reduce((sum,t)=>sum+t.extra,0)/240)+" m";
  $("person").replaceChildren(...trips.map((t,i)=>new Option("#"+t.id+" · +"+km(t.extra),i)));
  $("time").max=Math.ceil(Math.max(...trips.map(t=>t.paths[1].meters))/speed*(city.walk?walkRatio:1));
  if(city.walk){
    const average=trips.reduce((sum,t)=>sum+t.paths[0].meters,0)/trips.length;
    $("affected").textContent=duration(average/speed);
    $("mean").textContent=duration(average*walkRatio/speed);
    $("person").replaceChildren(...trips.map((t,i)=>new Option("#"+t.id+" · "+km(t.paths[0].meters),i)));
  }
  select();
}
function paint(){
  dots.forEach(({attr,particles,marker},i)=>{
    const meters=time*speed/(city.walk&&i?walkRatio:1);
    let count=0;
    for(const t of trips){
      const r=t.paths[i];
      if(meters>=r.meters)continue;
      const [x,z]=position(r,meters);
      attr.setXYZ(count++,x,18,z);
    }
    attr.needsUpdate=true;
    particles.geometry.setDrawRange(0,count);
    const r=selected.paths[i], [x,z]=position(r,meters);
    marker.position.set(x,18,z);
    $("s"+i).textContent=meters+.001>=r.meters?"도착 ✓":km(r.meters-meters)+" 남음";
  });
  $("clock").textContent=duration(time);
  $("play").textContent=running?"Ⅱ 정지":"▶ 재생";
  $("time").value=time;
  view.draw(0,true);
}
for(const k of Object.keys(cities)){
  $(k).classList.toggle("active",k===key);
  $(k).onclick=()=>{if(k!==key)location.hash=k;};
}
window.onhashchange=()=>location.reload();
$("theme").onclick=()=>{
  night=!night;
  document.body.classList.toggle("light",!night);
  $("theme").textContent=night?"☀ 주간":"☾ 야경";
  view.theme(night);
  wheel(!night);
  paint();
};
$("arrive").onclick=()=>{running=false;time=selected.paths[0].meters/speed;paint();};
$("person").onchange=select;
$("gate").onchange=run;
$("play").onclick=()=>{if(time>=+$("time").max)time=0;running=!running;paint();};
$("time").oninput=()=>{running=false;time=+$("time").value;paint();};
$("reset").onclick=()=>{reset();paint();};
$("label").textContent=city.label+"　/　"+city.river+" · 합성 실험";
$("gate").replaceChildren(...city.gates.map(([name],i)=>new Option(name,i)));
if(city.walk){
  document.querySelector(".card").firstChild.data="● 자동차 30 km/h";
  $("after").firstChild.data="● 도보 5 km/h";
  document.querySelectorAll("article").forEach((a,i)=>a.firstChild.data=["평균 자동차","평균 도보","선택한 통행 시간 차이"][i]);
  $("arrive").textContent="자동차 도착 순간";
  $("person").setAttribute("aria-label","경로가 긴 순서");
  document.querySelectorAll("p")[0].textContent="맨해튼 미드타운에서 같은 240개 통행을 자동차와 도보로 비교합니다. 첫 사례는 가장 긴 경로입니다.";
  document.querySelectorAll("p")[1].textContent="두 세계 모두 같은 도로 중심선을 사용합니다. 실제 보행로, 횡단 제한, 대중교통, 신호와 혼잡을 생략한 가상 속도 실험입니다.";
}
$("gate").setAttribute("aria-label","실험 조건");
view.theme(night);
reset();
run();
if(city.walk&&!cinema){
  const {windPanel}=await import("./ny-wind.js");
  const average=trips.reduce((sum,t)=>sum+t.paths[0].meters,0)/trips.length;
  const longest=Math.max(...trips.map(t=>t.paths[1].meters));
  const seconds=kmh=>Math.floor(average*3.6/kmh);
  windPanel(kmh=>{
    walkRatio=30/kmh;
    $("after").firstChild.data="● 도보 "+kmh.toFixed(2)+" km/h";
    $("time").max=Math.ceil(longest*walkRatio/speed);
    time=Math.min(time,Number($("time").max));
    $("mean").textContent=duration(average*walkRatio/speed);
    $("extra").textContent=duration(selected.paths[0].meters*(walkRatio-1)/speed);
    paint();
    return "모의 도보 "+kmh.toFixed(2)+" km/h · 평균 "+$("mean").textContent+
      " (기본 대비 +"+duration(Math.floor(average*walkRatio/speed)-Math.floor(average*6/speed))+")";
  },seconds,duration);
}
let last=performance.now();
function tick(now){
  if (cinema && document.body.classList.contains("shoot")) return;
  if(running && now-last>=33){
    time=Math.min(+$("time").max,time+Math.min(300,now-last)*.018);
    if(time>=+$("time").max)running=false;
    last=now;
    paint();
  }else if(!running){last=now;view.draw(0,false);}
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

if (cinema) {
  document.body.classList.add("shoot","embedded");
  view.trafficContext().mat.uniforms.printStyle.value=1;
  running=false;
  control.enabled=false;
  const smooth = t=>{ t=Math.min(1,Math.max(0,t)); return t*t*(3-2*t); };
  const {scene,mat}=view.trafficContext();
  const study=details(key,scene);
  const fill=new T.HemisphereLight(0xfff8de,0xb3c9fa,1.85);
  const sun=new T.DirectionalLight(0xfff1cd,2.1);
  sun.position.set(-12,23,8);
  scene.add(fill,sun);
  const life=daily(scene,key);
  const rides=[0,1].map(i=>{
    const ride=companion(i,key);
    add(ride.root,i,0);
    return ride;
  });
  window.travelers=trips.map(t=>({id:t.id,delta:Math.round(city.walk?t.paths[0].meters:t.extra)}));
  window.pickTraveler=index=>{
    $("person").value=String(index);
    select();
  };
  let previous, blocks;
  window.sceneAt = (s,light,mini=false,traffic=true,weather=true,moment=null,identical=false) => {
    if(previous!==selected){
      blocks=[0,1].map(i=>block(volume(trips,selected,i)));
      previous=selected;
    }
    mat.uniforms.printStyle.value=mini?2:1;
    fill.intensity=light?1.95:1.1;
    sun.intensity=light?2.3:1.55;
    illuminate(key,mat,sun,fill,s,mini&&weather);
    night=!light;
    view.theme(night);
    wheel(!night);
    study.visible=s<14.8;
    const [x,z]=city.center, span=city.span;
    const factor=cameraScale();
    const dive=smooth((s-3.3)/5.2);
    const split=smooth((s-8.5)/3.2);

    const rise=smooth((s-7.6)/4.1);
    const scale=1+(factor-1)*rise;
    const back=span*(.09+.24*dive+.35*rise)*scale;
    const y=span*scale*(.18+1.6*(1-dive)**2+.88*rise);
    const close=smooth((s-4.5)/3.1)*(1-rise);
    const heading=(1-dive)*.6+close*(key==="london"?-1.05:.5);
    const flyX=x+close*(key==="london"?-280:key==="seoul"?847:key==="newyork"?98:key==="paris"?465:key==="tokyo"?-14:0);
    const flyZ=z+close*(key==="london"?80:key==="seoul"?1496:key==="newyork"?154:key==="paris"?-82:0);
    const detail=({tokyo:95,paris:128,newyork:655})[key];
    const range=detail?back*(1-close)+detail*close:back*(1-.35*close);
    const height=detail?y*(1-close)+close*({tokyo:146,paris:83,newyork:435})[key]:y*(1-.28*close);
    camera.position.set(flyX+range*Math.sin(heading),height,flyZ+range*Math.cos(heading));
    camera.lookAt(flyX,close*(key==="seoul"?235:key==="newyork"?175:detail?10:65),flyZ);
    view.compare(true,moment===null?split:1,moment!==null,moment!==null&&identical);
    group.visible=s>=8.5;
    const u=smooth((s-12)/6);
    const base=selected.paths[0].meters;
    const meters=journeyMeters(base,s,speed);
    time=meters/speed;
    const origin=journeyMeters(base,15,speed);
    const states=blocks.map((sample,i)=>{
      const state=sample(s-15);
      state.origin=origin;
      if(!traffic||city.walk){
        state.free=true;
        state.vehicles=[];
        state.stopped=0;
        state.walk=city.walk&&i===1;
        if(state.walk)state.origin=origin/6;
        state.hero={x:(meters-origin)/(state.walk?6:1),v:speed/(state.walk?6:1)};
      }
      return state;
    });
    const progress=states.map(state=>city.walk?meters/(state.walk?6:1):s<15?meters:origin+state.hero.x);
    states.forEach((state,i)=>state.traveled=Math.max(0,Math.min(selected.paths[i].meters,progress[i])-origin));
    const cars=rides.map((ride,i)=>ride.update(selected.paths[i],progress[i],s>=14.8,states[i],mini&&weather));
    for(const o of lines) o.material.opacity=smooth((s-9.1)/2.2)*(1-smooth((s-14.5)/1.65));
    for(const {marker,particles} of dots){
      marker.material.opacity=1-smooth((s-14.9)/.8);
      marker.scale.setScalar(Math.max(.025,Math.pow(.017,smooth((s-13.5)/3.3))));
      particles.material.visible=s<15;
    }
    const start=camera.position.clone();
    const center=new T.Vector3(flyX,close*(key==="seoul"?235:key==="newyork"?175:detail?10:65),flyZ);
    const down=Math.pow(.006,u);
    const follow=smooth((s-12)/3.5);
    const tilt=smooth((s-14.6)/3.6);
    if(s>12)life(camera,25);
    view.follow(s<=12?(i,cam,cut)=>{
      cut.set(0,0,0);
      life(cam,moment??s,moment!==null,moment!==null||split>0?i:0);
    }:(i,cam,cutaway)=>{
      const p=cars[i];
      const yaw=p.angle+(i?-.075:.075)*Math.min(1,cam.aspect*1.5);
      const focus=center.clone().lerp(new T.Vector3(p.x,5.65,p.z),follow);
      const zoom=(down-.006)/.994;
      const distance=18+Math.max(0,.54-cam.aspect)*29;
      const ahead=4*tilt;
      focus.x-=ahead*Math.sin(p.angle);
      focus.z-=ahead*Math.cos(p.angle);
      const offset=new T.Vector3(distance*Math.sin(yaw),5.2,distance*Math.cos(yaw));
      cam.position.copy(focus).add(offset.lerp(start.clone().sub(center),zoom));
      cam.lookAt(focus);
      cutaway.set(p.x,p.z,115*smooth((s-14)/2));
    });
    paint();
    return {question:city.question,title:city.gates[0][0],trip:selected.id,extra:km(selected.extra), maximum:selected===trips[0],
      states,remaining:selected.paths.map((r,i)=>Math.max(0,r.meters-progress[i])),delay:duration((city.walk?base*5:selected.extra)/speed),late:(city.walk?base*5:selected.extra)/speed,
      distances:selected.paths.map(p=>km(p.meters)),split};
  };
  window.explore = () => {
    life(camera,25);
    mat.uniforms.season.value=0;
    history.replaceState(null,"",location.pathname+location.hash);
    document.body.classList.remove("shoot");
    document.body.classList.toggle("light",!night);
    $("theme").textContent=night?"☀ 주간":"☾ 야경";
    view.compare(true);
    view.follow(null);
    study.visible=true;
    for(const ride of rides)ride.root.clear();
    for(const {marker,particles} of dots){
      marker.material.opacity=1;
      marker.scale.setScalar(1);
      particles.material.visible=true;
    }
    group.visible=true;
    for(const o of lines)o.material.opacity=1;
    control.enabled=true;
    reset();
    paint();
    requestAnimationFrame(tick);
  };
}
