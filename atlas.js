import { cities, experiment, position, journeyMeters } from "./atlas-model.js";
import { base as standard,parse } from "./effects-model.js";
import { arrive,duration,head,hold,lang,languageMenu,load,local,setLanguage,siteLinks,tr } from "./site.js";
import { areas,cityNames,policies } from "./words.js";
const $ = id=>document.getElementById(id);
const framed = window.parent !== window;
const cinema = framed && new URLSearchParams(location.search).has("earth");
// #london, or a trip of the policy effects such as #london-1/13&car=20.
const {scenario,trip:wanted,assumptions}=parse(location.hash);
const [asked,gate="0"]=scenario.split("-");
const key = Object.hasOwn(cities,asked)?asked:"london";
const city=cities[key];
let night=true, trips, selected, time=0, running=!matchMedia("(prefers-reduced-motion: reduce)").matches;
const {car,walk,size,draw}=key===asked?assumptions:standard;
for(const k of Object.keys(cities)){
  $(k).classList.toggle("active",k===key);
  $(k).onclick=()=>{if(k!==key)location.hash=k;};
}
window.onhashchange=()=>location.reload();
// The address names the city, not the button to move to.
document.activeElement?.blur();
// The question and the labels do not wait for the map, the largest part.
const release=hold("theme","gate","reset","controls");
words();
let sayWind=()=>{};
/** Say everything in the chosen language. The trip and the moment stay. */
function translate(){
  words();
  if(!trips)return;
  const person=$("person").value,moment=time;
  run();
  $("person").value=person;
  select();
  time=moment;
  paint();
  sayWind();
}
languageMenu($("language"),translate);
// The scenes of the city ride come only with the ride.
const film=cinema?["daily","seasons","city-details","block-model","companion"]:[];
const [data,T,{createView},{observationWheel},...scenes]=await Promise.all([load(key+".json"),
  ...["three","./han-view.js","./wheel.js",...film.map(name=>"./"+name+".js")].map(name=>arrive(import(name)))]);
const {daily,illuminate,details,block,volume,companion}=Object.assign({},...scenes);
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
const speed=car/3.6;
let walkRatio=car/walk;
const floored=seconds=>duration(Math.floor(seconds)).replace("\u00a0"," ");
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
  $("pin").textContent=tr("가상 통행 #","Synthetic trip #","仮想の移動 #")+selected.id+
    (city.walk?"":tr(" · 빨간색은 차단"," · red is closed"," · 赤は閉鎖"));
  time=0;
  paint();
}
function run(){
  const n=+$("gate").value;
  trips=experiment(data.nodes,city,n,{size,draw});
  $("title").textContent=tr(...policies[key][n].question);
  $("affected").textContent=trips.filter(t=>t.extra>0).length+" / 240";
  $("mean").textContent=Math.round(trips.reduce((sum,t)=>sum+t.extra,0)/240)+" m";
  $("person").replaceChildren(...trips.map((t,i)=>new Option("#"+t.id+" · +"+km(t.extra),i)));
  $("time").max=Math.ceil(Math.max(...trips.map(t=>t.paths[1].meters))/speed*(city.walk?walkRatio:1));
  if(city.walk){
    const average=trips.reduce((sum,t)=>sum+t.paths[0].meters,0)/trips.length;
    $("affected").textContent=floored(average/speed);
    $("mean").textContent=floored(average*walkRatio/speed);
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
    const left=km(r.meters-meters);
    $("s"+i).textContent=meters+.001>=r.meters?tr("도착 ✓","Arrived ✓","到着 ✓"):tr(left+" 남음",left+" left","残り"+left);
  });
  $("clock").textContent=duration(Math.floor(time));
  playLabel();
  $("time").value=time;
  view.draw(0,true);
}
$("theme").onclick=()=>{
  night=!night;
  document.body.classList.toggle("light",!night);
  themeLabel();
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
function playLabel(){
  $("play").textContent=running?tr("Ⅱ 정지","Ⅱ Pause","Ⅱ 停止"):tr("▶ 재생","▶ Play","▶ 再生");
}
function themeLabel(){
  $("theme").textContent=night?tr("☀ 주간","☀ Day","☀ 昼"):tr("☾ 야경","☾ Night","☾ 夜");
}
/** Every text that stays while the clock runs. */
function words(){
  siteLinks($("pages"));
  for(const [id,name] of Object.entries(cityNames))$(id).textContent=tr(...name);
  const gates=policies[key],picked=$("gate").value||String(gates[gate]?Number(gate):0);
  $("gate").replaceChildren(...gates.map(({name},i)=>new Option(tr(...name),i)));
  $("gate").value=picked;
  const place=gates[0].place;
  const texts={
    label:tr(...cityNames[key])+" · "+tr(...areas[key])+" · "+tr("가상 실험","Simulation","仮想実験"),
    reset:tr("시점 초기화","Reset view","視点を戻す"),
    sideA:"● "+(city.walk?tr("자동차 ","By car, ","車 ")+car+" km/h":place==="crossing"?tr("차가 다님","With cars","車あり"):tr("열림","Open","開通")),
    sideB:"● "+(city.walk?tr("도보 ","On foot, ","徒歩 ")+walk+" km/h":place==="crossing"?tr("차 없음","Car-free","車なし"):tr("닫힘","Closed","閉鎖")),
    factA:city.walk?tr("자동차 평균 시간","Mean by car","車の平均"):tr("우회 통행","Trips that detour","遠回りする移動"),
    factB:city.walk?tr("도보 평균 시간","Mean on foot","徒歩の平均"):tr("평균 우회 거리(240건)","Mean detour of 240","240件の平均の遠回り"),
    factC:tr("선택한 통행의 차이","Chosen trip: difference","選んだ移動の差"),
    arrive:city.walk?tr("자동차 도착 순간","When the car arrives","車が着く瞬間"):tr("먼저 도착한 순간","When the first arrives","先に着く瞬間"),
    how:city.walk?tr("미드타운에서 같은 통행 240건을 자동차와 도보로 비교합니다. 처음에는 가장 긴 통행을 보여 줍니다.",
      "The same 240 trips in Midtown by car and on foot. The longest one opens first.",
      "ミッドタウンの同じ240件の移動を車と徒歩で比べます。最初は一番長い移動を表示します。"):
      tr("두 지도를 끌거나 확대해 비교하세요. 흰 점은 같은 시각에 출발한 가상 통행 240건이고, 굵은 선은 선택한 통행입니다. 처음에는 우회 거리가 가장 긴 경로를 보여 줍니다.",
      "Drag or zoom the two maps. The white dots are 240 synthetic trips that start together, and the thick line is the chosen one. The longest detour opens first.",
      "二つの地図をドラッグや拡大で比べてください。白い点は同時に出発した仮想の移動240件、太い線は選んだ移動です。最初は一番遠回りの移動を表示します。"),
    limits:city.walk?tr("두 지도 모두 같은 도로 중심선을 따라갑니다. 보행로와 횡단 제한, 대중교통, 신호, 혼잡은 넣지 않았습니다.",
      "Both maps follow the same road centre lines. Footpaths, crossings, public transport, signals and congestion are left out.",
      "どちらの地図も同じ道路の中心線をたどります。歩道、横断の制限、公共交通、信号、混雑は含みません。"):
      tr("도시마다 일부 도로만 쓰고, 막힌 길을 뺀 최단 거리로 시속 "+car+" km로 달립니다. 혼잡과 신호, 일방통행은 넣지 않았습니다. 길 안내나 도시끼리의 비교에는 쓸 수 없습니다.",
      "Each city uses part of its roads. Cars take the shortest road left open at "+car+" km/h. Congestion, signals and one-way streets are left out. Not for navigation or for ranking cities.",
      "都市ごとに一部の道路だけを使い、通れる道の最短距離を時速"+car+" kmで走ります。混雑、信号、一方通行は含みません。道案内や都市どうしの比較には使えません。"),
  };
  for(const [id,text] of Object.entries(texts))$(id).textContent=text;
  head(tr("도시 지도 비교","Compare city maps","都市の地図を比べる"),texts.label+". "+texts.how);
  $("gate").setAttribute("aria-label",tr("정책","Policy","政策"));
  $("time").setAttribute("aria-label",tr("출발 후 지난 시간","Time since the start","出発からの時間"));
  $("person").setAttribute("aria-label",tr("통행 선택, 차이가 큰 순서","Choose a trip, largest difference first","移動を選ぶ(差の大きい順)"));
  $("title").textContent=tr(...policies[key][picked].question);
  playLabel();
  themeLabel();
}
view.theme(night);
reset();
run();
release();
const at=trips.findIndex(t=>t.id===wanted);
if(at>0){$("person").value=at;select();}
window.speak=code=>{setLanguage(code);translate();};
if(city.walk&&!cinema){
  const {windPanel}=await import("./ny-wind.js");
  const average=trips.reduce((sum,t)=>sum+t.paths[0].meters,0)/trips.length;
  const longest=Math.max(...trips.map(t=>t.paths[1].meters));
  const seconds=kmh=>Math.floor(average*3.6/kmh);
  let pace=walk;
  const apply=kmh=>{
    pace=kmh;
    walkRatio=30/kmh;
    $("sideB").textContent="● "+tr("도보 ","On foot, ","徒歩 ")+kmh.toFixed(2)+" km/h";
    $("time").max=Math.ceil(longest*walkRatio/speed);
    time=Math.min(time,Number($("time").max));
    $("mean").textContent=floored(average*walkRatio/speed);
    $("extra").textContent=floored(selected.paths[0].meters*(walkRatio-1)/speed);
    paint();
    const mean=average*walkRatio/speed,more=Math.floor(mean)-Math.floor(average*6/speed);
    return ()=>tr(`모의 도보 ${kmh.toFixed(2)} km/h · 평균 ${floored(mean)} (기본 대비 +${floored(more)})`,
      `Simulated walk ${kmh.toFixed(2)} km/h · mean ${floored(mean)} (+${floored(more)} against the default)`,
      `計算の徒歩${kmh.toFixed(2)} km/h · 平均${floored(mean)}(基本より+${floored(more)})`);
  };
  const again=windPanel(apply,seconds,floored);
  sayWind=()=>{apply(pace);again();};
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

if (framed) document.body.classList.add("embedded");
if (cinema) {
  document.body.classList.add("shoot");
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
      blocks=[0,1].map(i=>block(volume(trips,selected,i),speed));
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
        if(state.walk)state.origin=origin/walkRatio;
        state.hero={x:(meters-origin)/(state.walk?walkRatio:1),v:speed/(state.walk?walkRatio:1)};
      }
      return state;
    });
    const progress=states.map(state=>city.walk?meters/(state.walk?walkRatio:1):s<15?meters:origin+state.hero.x);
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
    return {trip:selected.id,extra:km(selected.extra), maximum:selected===trips[0],
      states,remaining:selected.paths.map((r,i)=>Math.max(0,r.meters-progress[i])),
      late:(city.walk?base*(walkRatio-1):selected.extra)/speed,
      distances:selected.paths.map(p=>km(p.meters)),split};
  };
  window.explore = () => {
    life(camera,25);
    mat.uniforms.season.value=0;
    history.replaceState(null,"",local(location.pathname)+location.hash);
    document.body.classList.remove("shoot");
    document.body.classList.toggle("light",!night);
    themeLabel();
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
