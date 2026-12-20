import * as T from "three";
import { greenAt, stopLine } from "./block-model.js";

// Reuse three batches across frames and both directions of travel.
export function neighborhood(root,at,key,lane) {
  const layer=new T.Group();
  root.add(layer);
  const batch=(geometry,material)=>{
    const mesh=new T.InstancedMesh(geometry,material,1600);
    mesh.frustumCulled=false;
    layer.add(mesh);
    return mesh;
  };
  const cubes=batch(new T.BoxGeometry(),new T.MeshStandardMaterial());
  const heads=batch(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial());
  const lamps=batch(new T.BoxGeometry(),new T.MeshBasicMaterial());
  const frame=new T.Object3D(), local=new T.Object3D(), world=new T.Matrix4(), color=new T.Color();
  function part(c,x,y,z,w,h,d,rot=0,dest=cubes){
    local.position.set(x,y,z);
    local.rotation.set(rot,0,0);
    local.scale.set(w,h,d);
    local.updateMatrix();
    world.multiplyMatrices(frame.matrix,local.matrix);
    const n=dest.count++;
    dest.setMatrixAt(n,world);
    dest.setColorAt(n,color.setHex(c));
  }
  function place(route,d,side,reverse=false){
    const q=at(route,Math.min(route.meters,d));
    const beyond=Math.max(0,d-route.meters);
    const sin=Math.sin(q.angle), cos=Math.cos(q.angle);
    frame.position.set(q.x+side*cos-beyond*sin,4.68,q.z-side*sin-beyond*cos);
    frame.rotation.y=q.angle+(reverse?Math.PI:0);
    frame.updateMatrix();
  }
  const paint=[0x4480c7,0xfcce5d,0xe4e7dc,0xac6fa9,0x6dabc1,0xe88471];
  const coats=[0xf6a746,0x408b9f,0xe96263,0x6f72cb,0x6aaa6d,0xf7ebcf];
  function vehicle(id,slow,oncoming=false){
    const bus=oncoming&&id%3===1&&(key==="london"||key==="seoul");
    if(bus){
      const levels=key==="london"?2:1, color=levels===2?0xe11d2c:0x175bdf;
      part(color,0,1+levels*.55,0,2.14,1.4+levels*1.1,8);
      for(let j=0;j<levels;j++){
        part(0x192b43,0,1.54+1.23*j,0,2.18,.88,8.04);
        for(let k=-3;k<=3;k++)part(color,0,1.54+1.23*j,k,2.21,.89,.09);
      }
      part(0x151f33,0,1.94,-4.04,1.95,.34,.07);
      for(let k=-2;k<=2;k++)part(0xffd073,.25*k,1.94,-4.09,.14,.14,.05,0,lamps);
      for(const side of [-1,1]){
        part(0xffed96,side*.76,.7,-4.03,.36,.2,.12,0,lamps);
        for(const z of [-2.6,2.6])part(0x182532,side,.39,z,.29,.78,.85);
      }
      return;
    }
    const cab=id%2===0&&["dubai","newyork","seoul"].includes(key);
    const c=cab?({dubai:0xffedc3,newyork:0xffb400,seoul:0xff6612})[key]:paint[id%paint.length];
    if(key==="paris")frame.matrix.scale(new T.Vector3(.93,1,.8));
    if(key==="tokyo")frame.matrix.scale(new T.Vector3(.89,1.15,.83));
    const roof=id%4===1?1.53:1.34;
    part(0x283343,0,.04,0,2.03,.045,4.46);
    part(c,0,.72,0,1.91,.85,4.22);
    part(0x213955,0,roof,0,1.73,(roof-1)*2,2.65);
    if(cab)part(0xffedaa,0,2*roof-.81,0,.68,.21,.29);
    part(cab&&key==="dubai"?0xd71a23:c,0,2*roof-.97,0,1.74,.12,2.25);
    part(0xe4e2ce,0,.58,2.13,.46,.17,.06);
    for(const k of [-1,1]){
      for(const z of [-1.29,1.29])part(0x1e2836,.91*k,.35,z,.25,.66,.75);
      part(slow?0xff2312:0x902e34,.65*k,.91,2.13,.47,.23,.06,0,lamps);
      part(0xfff1ac,.65*k,.86,-2.13,.48,.18,.07,0,lamps);
      if(slow) part(0xf44827,.65*k,.024,2.35,.44,.012,.4,0,lamps);
    }
    if(slow)part(0xff2417,0,2*roof-1.11,1.35,.65,.08,.06,0,lamps);
  }
  function walker(i,t,v){
    if(i%3===1){
      if(key==="tokyo"||key==="london"){
        part(0x364456,.35,1.55,0,.04,1.3,.04);
        part(key==="tokyo"?0xffbaca:0x254878,0,2.12,0,.74,.22,.74,0,heads);
      }else if(key==="dubai"||key==="newyork"){
        part(key==="dubai"?0xffecc8:0xd94125,0,1.81,-.07,.33,.07,.36,0,heads);
      }else part(key==="paris"?0xcf8d48:0x162636,.35,.57,0,.16,.38,.49);
    }
    const phase=t*v*5+i*1.71;
    const bounce=.045*Math.abs(Math.cos(phase));
    const coat=coats[i%6], skin=[0xe8b789,0x946642,0xf8d5b6][i%3];
    part(0x746d65,.08,.004,.08,.34,.018,.29,0,heads);
    part(coat,0,1.02+bounce,0,.45,.62,.31);
    part(skin,0,1.56+bounce,0,.215,.245,.22,0,heads);
    part(i%4===0?0xf5ac39:0x3f302e,0,1.68+bounce,.02,.227,.15,.24,0,heads);
    if(i%3===0)part(0x253353,0,1.06+bounce,.21,.35,.43,.18);
    for(const side of [-1,1]){
      const angle=side*Math.sin(phase)*.58;
      part(0x263956,side*.119,.39+bounce,-.18*angle,.16,.69,.18,angle);
      part(0xfff4d1,side*.119,.09+bounce,-.49*angle-.05,.17,.11,.27);
      part(coat,side*.27,1.04+bounce,.21*angle,.127,.47,.15,-angle);
      part(skin,side*.27,.78+bounce,.37*angle,.125,.15,.14);
    }
  }
  return (r,origin,state,visible)=>{
    layer.visible=visible;
    if(!visible)return;
    const {vehicles,t,hero}=state;
    cubes.count=heads.count=lamps.count=0;
    for(const q of vehicles){
      if(!q.id || q.x<hero.x-25 || q.x>hero.x+93)continue;
      place(r,origin+q.x,0);
      vehicle(q.id,q.v<2);
    }
    // Opposing traffic and walkers are illustrative, excluded from queue counts.
    for(let i=0;!state.walk&&i<13;i++){
      const x=8+i*20-7.3*t+Math.sin(i)*3;
      if(x<hero.x-25||x>hero.x+85)continue;
      place(r,origin+x,-2.57*lane,true);
      vehicle(i+4,false,true);
    }
    for(let i=0;i<48;i++){
      const dir=i%4<2?1:-1;
      const v=1.12+.08*(Math.floor(i/2)%5);
      const x=-18+Math.floor(i/2)*8.1+3*Math.sin(i*2.6)+t*v*dir;
      if(x<hero.x-16||x>hero.x+64)continue;
      place(r,origin+x,(i%2?1:-1)*(dir>0?5.90:6.68),dir<0);
      walker(i,t,v);
    }
    if(state.walk){
      for(let i=0;i<12;i++){
        place(r,origin+9+i*3.6-t*1.2,i%2?2.4:-2.4,true);
        walker(i,t,1.2);
      }
      place(r,origin+hero.x,0);
      walker(0,t,hero.v);
      part(0xff7b18,0,.04,0,1.3,.03,1.3,0,lamps);
    } else {
    place(r,origin+stopLine+2.3,0);
    frame.matrix.scale(new T.Vector3(lane,1,1));
    const red=!state.free && t<greenAt;
    part(0xfff3d4,1,.013,0,5,.025,.24);
    part(0x263d4e,3.86,2.48,0,.15,4.96,.16);
    part(0x263d4e,2.68,4.89,0,2.45,.15,.18);
    part(0x162336,1.6,4.72,0,1.62,.66,.34);
    part(red?0xff3425:0x692521,1.2,4.72,.18,.44,.44,.05,0,lamps);
    part(red?0x18524b:0x34ffc0,2,4.72,.18,.44,.44,.05,0,lamps);
    }
    for(const mesh of [cubes,heads,lamps]){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  };
}
