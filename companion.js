import {frontage} from "./frontage.js";
import {neighborhood} from "./block-view.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { position } from "./atlas-model.js";

// A small moving street model. The forward axis of the car is local -Z.
export function companion(index,key) {
  const shop=frontage(key), lane=key==="tokyo"||key==="london"?-1:1;
  const root=new T.Group(), car=new T.Group();
  root.add(car);
  const paint=index?0xff782c:0x00d9ae;
  const edge=index?0xffca57:0x76ffec;
  const flat=color=>new T.MeshBasicMaterial({color});
  const lit=color=>new T.MeshStandardMaterial({color,roughness:.62});
  const glass=lit(0x17344b), body=lit(paint), rubber=lit(0x192638);
  function mesh(parent,geo,mat,x,y,z){
    const obj=new T.Mesh(geo,mat);
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function box(parent,mat,x,y,z,w,h,d,r=0){
    return mesh(parent,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  const shadow=flat(0x162332);
  box(car,shadow,0,.025,0,2.16,.04,4.75);
  box(car,body,0,.72,0,2.04,.92,4.55,.25);
  box(car,glass,0,1.23,.12,1.86,1.01,2.98,.36);
  box(car,body,0,1.72,.17,1.62,.16,2.3,.075);
  box(car,rubber,0,.44,2.26,1.86,.22,.14,.05);
  box(car,flat(0xfffae2),0,.65,2.29,.49,.17,.035);
  const brake=flat(0xff2533);
  for(const side of [-1,1]){
    for(const z of [-1.46,1.46]){
      mesh(car,new T.CylinderGeometry(.41,.41,.3,18),rubber,side*.95,.415,z).rotation.z=Math.PI/2;
      mesh(car,new T.CylinderGeometry(.235,.235,.32,12),lit(0xb4c4cb),side*.96,.415,z).rotation.z=Math.PI/2;
    }
    box(car,body,side*.92,1.37,.14,.06,.6,.13);
    box(car,body,side*1.08,1.16,-.94,.25,.14,.21,.06);
    box(car,brake,side*.69,.88,2.26,.47,.21,.08,.04);
    box(car,flat(0xfff9b7),side*.68,.83,-2.26,.49,.2,.1,.04);
    box(car,flat(edge),side*.38,1.81,.14,.08,.02,2.12);
  }
  const ring=mesh(car,new T.RingGeometry(2.92,3,64),flat(edge),0,.08,0);
  ring.rotation.x=-Math.PI/2;
  const finish=new T.Group();
  root.add(finish);
  for(const side of [-1,1]){
    box(finish,lit(0x184554),side*3.98,2.75,0,.16,5.5,.16);
    box(finish,flat(edge),side*3.98,4.8,0,.25,.58,.25);
  }
  box(finish,body,0,5.55,0,8.35,.42,.38,.08);
  for(let k=0;k<16;k++){
    box(finish,flat(k%2?0xffffff:0x254052),k*.5-3.75,.034,0,.5,.02,.43);
    box(finish,flat(k%2?0x254052:0xffffff),k*.5-3.75,.034,-.43,.5,.02,.43);
  }
  const scenery=new T.Group();
  root.add(scenery);
  const pool=[];
  const cube=new T.BoxGeometry(), leaf=new T.IcosahedronGeometry(1,0);
  const wood=lit(0x774e37), greens=[lit(0x42ae89),lit(0x97ca63),lit(0x268a77)];
  const white=flat(0xffedbd), asphalt=lit(0x455469), sidewalk=lit(0xccc5ad);
  // Local road UVs keep wet highlights and drop rings on the asphalt.
  const rainClock={value:-1};
  if(key==="london")asphalt.onBeforeCompile=shader=>{
    shader.uniforms.rainClock=rainClock;
    shader.vertexShader="varying vec2 streetUV;\n"+shader.vertexShader.replace("#include <uv_vertex>",
      "#include <uv_vertex>\nstreetUV=uv;");
    shader.fragmentShader="varying vec2 streetUV;uniform float rainClock;\n"+
      shader.fragmentShader.replace("#include <opaque_fragment>", `
        if(rainClock>=0.){
          vec2 q=streetUV*vec2(12.,7.);
          float seed=fract(sin(dot(floor(q),vec2(14.7,58.3)))*4312.5);
          float age=fract(rainClock*1.9+seed);
          float ring=abs(length(fract(q)-.5)-age*.42);
          float ripple=(1.-smoothstep(.01,.055,ring))*(1.-age)*step(.8,seed);
          float streak=sin(q.y*51.+sin(q.x*12.))*cos(q.y*18.+q.x);
          float x=streetUV.x+.021*streak;
          float glow=exp(-abs(x-.12)*24.)+exp(-abs(x-.89)*35.);
          outgoingLight=outgoingLight*.7+vec3(.03,.075,.14)*(.62+.26*streak)
            +vec3(.68,.31,.12)*glow*(.32+.29*streak)+vec3(.21,.34,.45)*ripple;
        }
        #include <opaque_fragment>`);
  };
  for(let i=0;i<36;i++){
    const part=new T.Group();
    pool.push(part);
    scenery.add(part);
    box(part,sidewalk,0,-.15,0,14.6,.23,4.6);
    box(part,asphalt,0,-.065,0,8,.12,4.55);
    box(part,white,-1.65*lane,.006,0,.085,.018,2);
    for(const sign of [-1,1]){
      box(part,white,sign*3.65,.006,0,.085,.02,4.3);
      if(i%2)continue;
      shop(part,i,sign);
      if(i%6!==0)continue;
      const x=sign*5.05;
      mesh(part,cube,wood,x,1.18,0).scale.set(.24,2.4,.24);
      const color={seoul:0xffbd27,tokyo:0xffa6bc,paris:0x74a238,dubai:0x509754}[key];
      const tree=mesh(part,leaf,color?lit(color):greens[(i+sign+1)%3],x,3,0);
      tree.scale.set(1.13,1.48+i%3*.25,1.13);
      tree.rotation.y=i;
      if(key==="dubai"){
        tree.scale.set(.4,.55,.4);
        for(let j=0;j<7;j++){
          const f=mesh(part,leaf,greens[j%3],x,3,0);
          f.rotation.set(0,j*.897,-.28,"YXZ");
          f.translateX(1);f.scale.set(1.26,.2,.42);
        }
      }
      const shade=mesh(part,new T.CircleGeometry(1.6,12),shadow,x+.25,.015,.34);
      shade.rotation.x=-Math.PI/2;
      if(i%4===0){
        box(part,rubber,sign*4.32,1.95,2,.105,3.9,.105);
        box(part,rubber,sign*3.96,3.9,2,.84,.12,.13);
        box(part,white,sign*3.57,3.8,2,.41,.15,.22);
      }
    }
  }
  let anchor;
  function at(r,m){
    // Unroll the tiny street exhibit about the route tangent so that facades
    // on the next bend cannot intersect a vehicle or the tracking camera.
    if(anchor){
      const {x,z,angle,d}=anchor;
      return {x:x-(m-d)*Math.sin(angle),z:z-(m-d)*Math.cos(angle),angle};
    }
    const [x,z]=position(r,Math.max(0,m));
    const a=position(r,Math.max(0,m-2)), b=position(r,m+2);
    return {x,z,angle:Math.atan2(a[0]-b[0],a[1]-b[1])};
  }
  const traffic=neighborhood(root,at,key,lane);
  return {root,update(r,m,visible,state,weather=false){
    rainClock.value=weather?state.t:-1;
    if(key==="newyork"){
      sidewalk.color.setHex(weather?0xe5f1ff:0xccc5ad);
      sidewalk.emissive.setHex(weather?0x526180:0);
      greens.forEach((mat,i)=>mat.color.setHex(weather?0xb6cedc:[0x42ae89,0x97ca63,0x268a77][i]));
    }
    anchor=null;
    const d=Math.min(m,r.meters);
    const p=at(r,d);
    anchor={...p,d};
    traffic(r,state.origin,state,visible);
    brake.color.setHex(state.hero.v<2 || m>=r.meters?0xff2517:0xb21a23);

    car.position.set(p.x,4.65,p.z);
    car.rotation.y=p.angle;

    const end=at(r,r.meters);
    finish.visible=visible && r.meters-m<68;
    finish.position.set(end.x,4.65,end.z);
    finish.rotation.y=end.angle;
    car.visible=visible&&!state.walk;
    scenery.visible=visible;
    m=Math.min(m,r.meters);
    const rise=Math.min(1,Math.max(0,(state.t-1)/1.2));
    if(visible)pool.forEach((part,i)=>{
      const first=Math.floor(m/4)-9;
      const d=4*(first+((i-first)%36+36)%36);
      part.visible=d>=0&&d<=r.meters+74;
      if(!part.visible)return;
      const q=at(r,Math.min(d,r.meters));
      const beyond=Math.max(0,d-r.meters);
      part.position.set(q.x-beyond*Math.sin(q.angle),4.65-(Math.floor(d/4)%2)*.004,q.z-beyond*Math.cos(q.angle));
      part.rotation.y=q.angle;
      for(const obj of part.children)if(obj.isGroup){
        obj.visible=rise>0;
        obj.scale.y=.001+.999*rise*rise*(3-2*rise);
      }
    });
    return p;
  }};
}
