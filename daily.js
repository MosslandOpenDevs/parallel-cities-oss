import * as T from "three";

// Local stage centre, eye height, camera setback and focus above the stage.
// These miniature scenes are illustrative and never enter the route graph.
const stages={
  seoul:[-620,0,-130,30,89,6],
  london:[-308,3,112,6,17,1.5],
  tokyo:[-83.9,4.85,2,36,30,0],
  paris:[465,3,-72,7,20,2],
  newyork:[-152,330,-252,12,30,1],
  dubai:[52,0,251,75,129,9]
};
const tau=2*Math.PI, {sin,cos}=Math;
const wrap=(v,n)=>v-n*Math.floor(v/n);
const cream=0xffefd0,ink=0x162d46,red=0xf53241;
const colors=[red,0xffad13,0x13b199,0x347aff,0xfe619d,cream,0x8133bd];
export function daily(scene,key){
  const [x,y,z,height,distance,aim]=stages[key];
  const root=new T.Group();
  root.position.set(x,y,z);
  scene.add(root);
  function batch(geo,count,lit=true){
    const mesh=new T.InstancedMesh(geo,lit?new T.MeshStandardMaterial():new T.MeshBasicMaterial(),count);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const cubes=batch(new T.BoxGeometry(),key==="tokyo"?2200:1200);
  const balls=batch(new T.IcosahedronGeometry(1,1),500);
  const cones=batch(new T.ConeGeometry(1,1,10),100);
  const lights=batch(new T.BoxGeometry(),720,false);
  const wheels=batch(new T.TorusGeometry(.35,.048,5,18),48);
  let changed=false,featured=false;
  function beacon(a,b,d,t,size=1){
    if(!featured)return;
    const y=b+size*(.7+.18*sin(t*4));
    for(const side of [-1,1]){
      part(0xffe72c,a+side*.27*size,y,d,.84*size,.32*size,.33*size,0,lights,0,side*.76);
      part(ink,a+side*.27*size,y-.16*size,d,.91*size,.4*size,.29*size,0,cubes,0,side*.76);
    }
  }
  const pen=new T.Object3D(),tint=new T.Color();
  function part(c,a,b,d,w,h,l,yaw=0,mesh=cubes,pitch=0,roll=0){
    pen.position.set(a,b,d);
    pen.rotation.set(pitch,yaw,roll,"YXZ");
    pen.scale.set(w,h,l);
    pen.updateMatrix();
    const n=mesh.count++;
    mesh.setMatrixAt(n,pen.matrix);
    mesh.setColorAt(n,tint.setHex(c));
  }
  function person(i,t,a,d,yaw,b=0,umbrella=false,skate=false,hero=false){
    const q=t*(skate?2.8:5.8)+i*3.74;
    const swing=sin(q),up=b+.055*Math.abs(cos(q)),c=hero?0xffde19:colors[i%7];
    const dx=cos(yaw),dz=-sin(yaw);
    if(skate){
      part(0x739cbb,a,.025,d,.37,.024,.63,yaw,balls);
      part(cream,a,up+1.94,d,.095,.095,.095,0,balls);
    }
    part(c,a,up+1,d,.52,.73,.38,yaw,cubes,skate?-.2:0);
    part(0xf7bd91,a,up+1.57,d,.225,.25,.23,0,balls);
    part(skate?colors[(i+3)%7]:ink,a,up+1.72,d,.24,.16,.245,0,balls);
    for(const s of [-1,1]){
      const kick=s*swing;
      const offset=.14*s+(skate?.16*kick:0);
      part(ink,a+offset*dx-.15*kick*dz,b+.37,d+offset*dz+.15*kick*dx,.17,.68,.2,yaw,cubes,-kick*.5);
      part(c,a+s*dx*(skate?.52:.32),up+1.05,d+s*dz*(skate?.52:.32),.15,.61,.17,yaw,cubes,kick*.56,s*(skate?1.24:.22));
    }
    if(umbrella){
      part(cream,a+.26,up+1.64,d,.033,1.25,.033);
      part(hero?0xffde19:colors[(i+2)%7],a,up+2.17,d,.88,.45,.88,0,cones,0,.1*sin(q*.45));
      part(ink,a,up+2.43,d,.045,.09,.045);
    }
  }
  function cruise(t){
    const a=7*(t-8),b=.13*sin(t*2);
    part(ink,a,1+b,0,52,2.4,12);
    part(cream,a,3+b,0,54,2.2,12.4);
    for(let j=0;j<2;j++){
      const h=5.6+j*3.6+b;
      part(0x1d5874,a-j*2,h,0,43-j*6,3,10);
      part(cream,a-j*2,h+1.5,0,46-j*6,.55,11.5);
      for(let k=-6;k<=6-j*2;k++){
        part(0xffdc80,a+k*3.1,h,5.04,2.5,1.55,.12,0,lights);
      }
    }
    part(red,a-11,12+b,0,4,3,3);
    part(cream,a+10,13+b,0,.23,6,.23);
    part(red,a+8.6,15+b,0,3,1.5,.25,sin(t*5)*.25);
    // Keep the highlighted traveller at the rail on both sailings.
    const rows=changed?5:1,cols=changed?16:10;
    for(let row=0;row<rows;row++)for(let j=0;j<cols;j++){
      const px=(j-cols/2)*1.85;
      person(j+row*cols,t*.17,a+px,4-row*1.62,Math.PI,11+b,false,false,row===0&&j===cols/2);
    }
    if(changed){
      part(0x00bac2,a,3+b,0,54.1,1.35,12.6);
      for(let i=-5;i<=5;i++)part(cream,a+i*4,13.8+b,-4,.12,5.6,.12);
      part(0x12b6c4,a,16.6+b,-3.5,32,.3,2.1);
      for(const side of [-1,1]){
        part(0x06b2da,a+side*21,4.75+b,0,6,3,11.7);
        for(let k=0;k<3;k++)part(0xe0ffff,a+side*21+k-1,5+b,5.9,.5,1.76,.12,0,lights);
      }
    }else{
      for(const x of [-14,-7,5,12]){
        part(cream,a+x,12.5+b,-1,.16,3.5,.16);
        part(x<0?red:0xffa51e,a+x,14.4+b,-1,3.1,1.8,3.1,0,cones);
      }
    }
    beacon(a,13+b,4,t,3.8);
    for(let j=0;j<120;j++){
      const u=wrap(t*.36+j*.137,1);
      part(j%3?0xffcb98:0xffffff,a+24-u*96,.22,(j%2?1:-1)*(6+u*14+sin(j)*1.6),4*(1-u)+.1,.12,.53,(j%2?1:-1)*.18,lights);
    }
    return a;
  }
  function pier(t){
    part(0x896652,0,-.33,0,9,.65,84);
    for(const s of [-1,1]){
      for(let i=-9;i<=9;i++)part(ink,s*4.3,.6,i*4,.13,1.2,.13);
      part(ink,s*4.3,1.17,0,.1,.14,82);
      for(let i=-4;i<=4;i++){
        part(ink,4*s,1.85,i*9,.14,3.7,.14);
        part(0xffdb86,4*s,3.82,i*9,.44,.69,.44,0,lights);
        part(ink,4*s,4.32,i*9,.49,.4,.49,0,cones);
      }
    }
    if(changed){
      for(let j=-5;j<=5;j++){
        part(j%2?red:cream,j*.72,.92,-3,.74,.72,.24);
        if(j%4===0)part(ink,j*.72,.48,-3,.14,.96,.16);
      }
      for(const side of [-1,1]){
        part(ink,3*side,2,-3,.12,4,.14);
        part(0xff3934,3*side,3.7,-3,1.5,1.55,.22,0,lights);
        part(cream,3*side,3.7,-2.85,1.17,.24,.1,0,lights);
      }
      for(let i=0;i<40;i++){
        const row=Math.floor(i/4),a=(i%4-1.5)*1.82;
        const d=-1.5+row*2.04+Math.max(0,8-t)*.33;
        person(i,t*.14,a,d,0,0,true,false,i===5);
        if(i===5)beacon(a,2.55,d,t);
      }
      return;
    }
    for(let i=0;i<72;i++){
      const dir=i%4<2?1:-1;
      const a=(i%4-1.5)*1.82+.12*sin(i+t);
      const d=wrap(Math.floor(i/4)*3.6+dir*t*1.45+i%4*3,65)-32;
      person(i,t,a,d,dir>0?Math.PI:0,0,true,false,i===21);
      if(i===21)beacon(a,2.55,d,t);
    }
  }
  function crossing(t){
    if(changed){
      part(0x097f8f,0,.08,0,25,.12,25);
      for(let k=0;k<4;k++){
        const a=k%2?9:-9,d=k<2?-9:9;
        part(cream,a,1.55,d,.13,3,.13);
        part(colors[k],a,3.3,d,2.8,1.4,2.8,0,cones);
        part(cream,a,.66,d,2.4,.14,1.4);
      }
      part(0xf8486c,0,.4,0,9,.65,5);
      for(const side of [-1,1]){
        part(ink,4*side,1.7,-1,1.2,3.4,1.3);
        for(let j=0;j<5;j++){
          const h=1.2+2.7*Math.abs(sin(t*3+j*.8));
          part(j%2?0x48e9e4:0xffce31,side*(.55+j*.74),h/2,-2.4,.52,h,.23,0,lights);
        }
      }
      for(let j=-2;j<=2;j++){
        person(j+4,t*2,j*1.52,0,Math.PI,.8+Math.abs(sin(t*4+j))*.6);
        part(0xffd941,j*1.52,.49,2.52,1.2,.16,.1,0,lights);
      }
      for(let j=0;j<235;j++){
        const ring=Math.floor(j/47),theta=j*tau/47+.06*ring+t*.035;
        const r=7.9+ring*2.37;
        const a=r*sin(theta),d=r*cos(theta);
        person(j,t*.36,a,d,theta,.17+.18*Math.max(0,sin(t*5+j*.2)),false,false,j===17);
        if(j===17)beacon(a,2.2,d,t,2.25);
      }
      return;
    }
    for(let i=0;i<240;i++){
      const lane=Math.floor(i/48),angle=lane===4?Math.PI/4:lane*Math.PI/2;
      const dir=i%2?1:-1;
      const jitter=sin(i*72.68);
      const u=(Math.floor(i%48/4)-5.5)*1.87+dir*((t-8)*(1.45+.13*jitter)+1.35*sin(lane*3.4+i%4))+.55*jitter;
      const v=(lane===4?0:15)+(i%4-1.5)*1.13+.22*cos(i*45.71+t);
      if(i===217)beacon(u*cos(angle)+v*sin(angle),2,v*cos(angle)-u*sin(angle),t,2.25);
      person((i*31+Math.floor(i/4))%251,t,u*cos(angle)+v*sin(angle),v*cos(angle)-u*sin(angle),angle-dir*Math.PI/2,0,false,false,i===217);
    }
  }
  function plaza(t){
    part(0xe8cdab,0,-.22,0,56,.42,24);
    if(changed){
      part(0x187f76,0,.012,1,55,.04,5);
      for(let j=-13;j<=13;j++)part(cream,j*2,.04,1,1,.03,.09);
      for(let j=0;j<20;j++){
        const dir=j%2?1:-1;
        const a=wrap(Math.floor(j/2)*4+dir*(t-8)*2.25+20,40)-20,d=1+dir*1.14;
        for(const side of [-1,1]){
          part(ink,a+side*.64,.41,d,1,1,1,0,wheels);
          part(cream,a+side*.64,.41,d,.61,.04,.04,0,cubes,0,t*dir*9);
          part(0xffb02a,a+side*.32,.63,d,.82,.11,.13,0,cubes,0,-side*.58);
        }
        person(j,t,a,d,-dir*Math.PI/2,.34,false,false,j===1);
        part(0xffbf26,a+dir*.58,.96,d,.09,1,.12);
        part(ink,a+dir*.58,1.42,d,.13,.09,.72);
        if(j===1)beacon(a,2.2,d,t);
      }
    }else{
      for(let i=0;i<16;i++){
        const a=wrap(i*3+t*1.1,48)-24,d=-3+i%3;
        person(i,t,a,d,-Math.PI/2,0,false,false,i===5);
        if(i===5)beacon(a,2,d,t);
      }
    }
    for(let i=0;i<54;i++){
      const phase=wrap(t-5.6-i*.034,7);
      const lift=changed?.74+.22*sin(i+t):Math.max(0,sin(phase*.91))**2;
      const a=sin(i*3.7)*(3+lift*5)+sin(i+t)*.45,d=cos(i*4.19)*3.5+sin(i*36.4)*1.2-lift*5;
      const b=.23+lift*(2.2+i%7*.69);
      part(i%3?0x718098:cream,a,b,d,.2,.19,.32,0,balls);
      part(ink,a,b+.19,d-.19,.13,.14,.13,0,balls);
      for(const s of [-1,1]){
        const flap=lift*sin(t*18+i);
        part(0x475372,a+s*(.16+.19*lift),b+flap*.22,d,.16+.48*lift,.07,.31,0,cubes,0,s*flap);
      }
    }
  }
  function rink(t){
    part(ink,0,-2,0,38,3.8,26);
    if(!changed){
      part(0x364350,0,-.09,0,37,.17,25);
      for(const side of [-1,1])for(let j=-5;j<=5;j++){
        const a=j*3,d=side*7;
        part(cream,a-1.46,.03,d,.09,.04,6);
        part(colors[(j+6)%7],a,.77,d,2.15,1,4.45);
        part(ink,a,1.44,d,1.92,.74,2.66);
        part(colors[(j+6)%7],a,1.86,d,1.95,.18,2.25);
        for(const k of [-1,1])part(0xffec92,a+k*.7,.87,d-side*2.26,.49,.24,.1,0,lights);
      }
      for(let i=0;i<7;i++)person(i,t,(i-3)*4+1.2*(t-8),i%2*2-1,-Math.PI/2,0,false,false,i===3);
      beacon(1.2*(t-8),2,1,t,1.6);
      return;
    }
    part(0x8bceef,0,-.09,0,37,.17,25,0,lights);
    for(const s of [-1,1]){
      part(cream,18*s,.52,0,.25,1,24);
      part(red,0,.52,12*s,36,1,.23);
      for(let i=-17;i<=17;i++)part(i%2?0xffd43f:0xffffff,i,1.2,12*s,.2,.21,.21,0,lights);
    }
    for(let k=0;k<3;k++)for(let j=0;j<100;j++){
      const q=j*tau/100;
      part(0xbfedff,(15-3*k)*cos(q),.005,(10-2.5*k)*sin(q),.95,.01,.06,-Math.atan2((10-2.5*k)*cos(q),-(15-3*k)*sin(q)),lights);
    }
    for(let i=0;i<38;i++){
      const j=i%3,q=t*(.32+j*.062)+Math.floor(i/3)*tau/13+j;
      const a=15-j*3+.43*sin(i+t),b=10-j*2.5+.4*cos(i+t);
      if(i===2)beacon(a*cos(q),2.2,b*sin(q),t,1.6);
      person(i,t,a*cos(q),b*sin(q),Math.atan2(a*sin(q),-b*cos(q)),0,false,true,i===2);
    }
  }
  function fountain(t){
    const h=changed?4:31;
    for(const side of [-1,1])part(0x14758b,side*17,h/2,36,6,h,9);
    part(0x14758b,0,h-1,36,44,2,10);
    for(let j=2;j<h;j+=4)for(const side of [-1,1])part(cream,side*17,j,36,6.3,.52,9.3);
    part(cream,0,h,36,48,.54,13);
    for(let i=0;i<44;i++){
      const a=(i%22-10.5)*1.87+sin(t*.6+i)*.4,d=i<22?33:38;
      person(i,t*.24,a,d,0,h+.3,false,false,i===32);
      if(i===32)beacon(a,h+2.3,d,t,4);
    }
    if(changed)for(let i=-2;i<=2;i++){
      part(cream,i*9,6,41,.26,4,.26);
      part(colors[i+3],i*9,8.6,41,3.5,1.45,3.5,0,cones);
    }
    for(let i=-21;i<=21;i++){
      part(0xe2ffff,i*2.55,.25,14*cos(i*.18)+12,1.8,.34,1.7,0,balls);
      const h=4+(.5+.5*sin(t*3-i*.41))*(35+18*cos(i*.29));
      for(let j=0;j<12;j++){
        const u=wrap(j/12+t*.58,1);
        part(j%3?0xe4ffff:0x80eaff,i*2.55+sin(t+i*.1)*u*5,1+4*u*(1-u)*h,14*cos(i*.18)+u*12,.78,1+h*.095,.8,0,lights);
      }
    }
  }
  return (camera,t,close=false,world=0)=>{
    changed=world===1;featured=close;
    root.visible=close||t<14.8;
    if(!root.visible)return;
    const meshes=[cubes,balls,cones,lights,wheels];
    for(const mesh of meshes)mesh.count=0;
    const a=({seoul:cruise,london:pier,tokyo:crossing,paris:plaza,newyork:rink,dubai:fountain})[key](t)||0;
    for(const mesh of meshes){
      if(mesh.count>mesh.instanceMatrix.count)throw Error("Daily scene exceeds instance capacity");
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
    if(!close)return;
    const angle=(key==="newyork"?-2.52:0)+.19*sin(t*.45);
    const scale=Math.max(1,Math.min(1.85,.94/camera.aspect));
    camera.position.set(x+a+sin(angle)*distance*scale,y+height*scale,z+cos(angle)*distance*scale);
    camera.lookAt(x+a,y+aim,z);
  };
}
