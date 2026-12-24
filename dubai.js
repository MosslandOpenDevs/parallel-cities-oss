import { cities } from "./atlas-model.js";
import {arrive,hold,languageMenu,load,local,number,setLanguage,siteLinks,tr} from "./site.js";
import {areas,cityNames,skyQuestion} from "./words.js";
const $=id=>document.getElementById(id);
let limit=24,light=false;
for(const key of Object.keys(cities)){
  $(key).classList.toggle("active",key==="dubai");
  $(key).onclick=()=>location.hash=key;
}
window.onhashchange=()=>location.reload();
document.querySelector("footer").remove();
// The address names the city, not the button to move to.
document.activeElement?.blur();
// The question and the labels do not wait for the map, the largest part.
const release=hold("theme","gate","reset");
words();
languageMenu($("language"),words);
// The scenes of the city ride come only with the ride.
const framed=parent!==window,cinema=framed&&new URLSearchParams(location.search).has("earth");
const film=cinema?["daily","seasons","companion"]:[];
const [data,T,{createView},...scenes]=await Promise.all([load("dubai.json"),
  ...["three","./han-view.js",...film.map(name=>"./"+name+".js")].map(name=>arrive(import(name)))]);
const {daily,illuminate,companion}=Object.assign({},...scenes);
data.variantCount=data.buildings.length;
const view=createView($("map"),data);
const {camera,control,mat}=view.trafficContext();
const peak=Math.max(...data.buildings.map(b=>b[0]));
function cap(){
  limit=Number($("gate").value);
  view.alternative(data.buildings.map(([h,b,c,p])=>[Math.min(h,limit),b,c,p]));
  $("right").textContent=limit+" m";
  $("affected").textContent=number(data.buildings.length);
  $("mean").textContent=number(data.buildings.filter(b=>b[0]>limit).length);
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
  themeLabel();
}
function themeLabel(){
  $("theme").textContent=light?tr("☾ 야경","☾ Night","☾ 夜"):tr("☀ 주간","☀ Day","☀ 昼");
}
function words(){
  document.title=tr("도시 지도 비교","Compare city maps","都市の地図を比べる")+" · Parallel Cities";
  siteLinks($("pages"));
  for(const [id,name] of Object.entries(cityNames))$(id).textContent=tr(...name);
  $("gate").replaceChildren(...[12,24,48,100].map(h=>
    new Option(tr(h+" m 제한",h+" m limit","高さ"+h+" mまで"),h,false,h===limit)));
  $("gate").setAttribute("aria-label",tr("높이 제한","Height limit","高さ制限"));
  const texts={
    title:tr(...skyQuestion).replace("24",limit),
    label:tr(...cityNames.dubai)+" · "+tr(...areas.dubai)+" · "+tr("가상 실험","Simulation","仮想実験"),
    reset:tr("시점 복원","Reset view","視点を戻す"),
    pin:tr("같은 건물 윤곽, 높이만 다름","Same outlines, other heights","同じ輪郭、高さだけ変更"),
    sideA:tr("● 지도 최고 높이","● Tallest on the map","● 地図上の最高"),
    sideB:tr("● 가상 상한","● Simulated limit","● 仮想の上限"),
    factA:tr("전체 형상","All shapes","すべての形"),
    factB:tr("높이가 바뀌는 형상","Shapes lowered","低くなる形"),
    factC:tr("최고 높이 차이","Cut from the tallest","最高の高さの差"),
    how:tr("높이 상한을 바꾸고 두 도시를 끌어 같은 각도에서 비교하세요. 건물의 위치와 바닥 윤곽은 그대로입니다.",
      "Change the limit and drag the two cities to compare them from one angle. Places and outlines stay the same.",
      "高さの上限を変え、二つの街をドラッグして同じ角度から比べてください。建物の位置と輪郭は変わりません。"),
    limits:tr("지도에는 추정한 높이와 빠진 부분이 있습니다. 실제 건물 높이나 도시계획의 효과로 볼 수 없습니다.",
      "Some heights are estimates and some parts are missing. This shows neither real heights nor the effect of a plan.",
      "地図には推定した高さや欠けた部分があります。実際の高さや都市計画の効果を示すものではありません。")
  };
  for(const [id,text] of Object.entries(texts))$(id).textContent=text;
  themeLabel();
}
$("gate").onchange=()=>{cap();words();};
$("reset").onclick=reset;
$("theme").onclick=()=>{light=!light;theme();};
$("left").textContent=peak+" m";
window.speak=code=>{setLanguage(code);words();};
view.compare(true);
cap();theme();reset();
release();
const smooth=t=>{t=Math.max(0,Math.min(t,1));return t*t*(3-2*t);};
if(framed)document.body.classList.add("embedded");
if(cinema){
  document.body.classList.add("shoot");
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
    return {peak,limit,late:0};
  };
  window.explore=()=>{
    life(camera,25);
    mat.uniforms.season.value=0;
    history.replaceState(null,"",local(location.pathname)+location.hash);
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
