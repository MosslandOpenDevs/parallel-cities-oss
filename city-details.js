import * as T from "three";

// Small architectural studies anchored to the local map's metre grid.
export function details(key,scene){
  const root=new T.Group();
  scene.add(root);
  const stone=0xffe2a1,steel=0x174766;
  function mesh(geometry,color,x,y,z){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.48}));
    obj.position.set(x,y,z);
    root.add(obj);
    return obj;
  }
  const box=(c,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
  function bar(a,b,width,color){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5);
    const rod=box(color,...mid.toArray(),width,u.distanceTo(v),width);
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());
  }
  if(key==="paris"){
    root.position.set(465,0,-112.5);
    root.rotation.y=-.36;
    box(0x9bd8ed,0,1,0,61,2,61);
    const pyramid=mesh(new T.ConeGeometry(26,21.6,4),0x339dc7,0,12.8,0);
    pyramid.rotation.y=Math.PI/4;
    for(const s of [-1,1])for(let j=0;j<10;j++){
      const a=18.4,b=a*(1-j/10),h=23.6-2.16*j;
      for(const d of [-1,1]){
        bar([d*(a-2*b),2,s*a],[d*(a-b),h,s*(a-b)],.28,0xd9ffff);
        bar([s*a,2,d*(a-2*b)],[s*(a-b),h,d*(a-b)],.28,0xd9ffff);
      }
    }
    for(const x of [-45,45])for(const z of [-45,45]){
      mesh(new T.ConeGeometry(9,8,4),steel,x,5,z).rotation.y=Math.PI/4;
    }
  }
  if(key==="tokyo"){
    root.position.set(-83.9,0,2);
    box(0x33445c,0,4.65,0,42,.12,42);
    for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4]){
      const r=angle===Math.PI/4?0:15;
      for(let j=-9;j<=9;j++){
        const x=j*1.42;
        box(0xfffcdd,x*Math.cos(angle)+r*Math.sin(angle),4.79,r*Math.cos(angle)-x*Math.sin(angle),.77,.08,5).rotation.y=angle;
      }
    }
    for(let j=0;j<4;j++){
      const x=-22+14*j;
      box(steel,x,28,-23,13,18,1);
      box([0xfd3661,0x1468e8,0xf48218,0x19afaf][j],x,28,-22,12,17,1);
      for(let i=0;i<6;i++)box(stone,x,23+i*2,-21.4,5+3*Math.sin(i+j),1,.2);
    }
  }
  if(key==="seoul"){
    root.position.set(147,0,1496);
    const radii=[65,59,51,41,30,17];
    for(let j=0;j<5;j++){
      mesh(new T.CylinderGeometry(radii[j+1],radii[j],104,32),0x498fb4,0,52+104*j,0);
      for(let k=0;k<16;k++){
        const angle=k*Math.PI/8;
        const p=n=>[Math.sin(angle)*radii[n],104*n,Math.cos(angle)*radii[n]];
        bar(p(j),p(j+1),1.45,0xbeeafa);
      }
    }
    for(const side of [-1,1])bar([side*15,514,0],[side*8,554,0],8,stone);
  }
  if(key==="newyork"){
    root.position.set(98,0,154);
    root.rotation.y=.5;
    for(let j=0;j<5;j++){
      const size=88-j*13;
      box(j%2?0xa68563:0xd2b78f,0,30+j*60,0,size,60,size);
      for(let k=-4;k<=4;k++){
        for(const s of [-1,1]){
          box(steel,k*size/10,30+j*60,s*size/2,2,56,1);
          box(steel,s*size/2,30+j*60,k*size/10,1,56,2);
        }
      }
    }
    mesh(new T.ConeGeometry(17,26,4),steel,0,313,0);
    box(stone,0,346,0,2,40,2);
  }
  return root;
}
