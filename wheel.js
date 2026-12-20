import * as T from "three";

// Illustrative observation wheel aligned to the long axis of the London footprint.
export function observationWheel(scene){
  const root=new T.Group();
  root.position.set(-289,72,73);
  root.rotation.y=-1.698;
  scene.add(root);
  const rim=new T.MeshBasicMaterial({color:0xffdb8e});
  const ink=new T.MeshBasicMaterial({color:0x224b62});
  const glass=new T.MeshBasicMaterial({color:0x74e3de});
  function part(geometry,material,x=0,y=0,z=0){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  function strut(a,b,r,material){
    const dir=b.clone().sub(a);
    const mesh=part(new T.CylinderGeometry(r,r,dir.length(),6),material);
    mesh.position.lerpVectors(a,b,.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  }
  for(const z of [-2,2])part(new T.TorusGeometry(60,1.35,6,96),rim,0,0,z);
  const capsule=new T.SphereGeometry(1,10,7);
  for(let i=0;i<32;i++){
    const angle=i*Math.PI/16;
    const x=Math.cos(angle), y=Math.sin(angle);
    const cabin=part(capsule,glass,64*x,64*y);
    cabin.scale.set(3.6,2.7,4.2);
    strut(new T.Vector3(0,0,i%2?6:-6),new T.Vector3(61*x,61*y,0),.32,rim);
  }
  for(const dir of [-1,1])
    strut(new T.Vector3(0,0,5),new T.Vector3(28*dir,-69,23),2.1,ink);
  part(new T.SphereGeometry(5,12,8),rim);
  return day=>{
    rim.color.setHex(day?0x345366:0xffcd85);
    glass.color.setHex(day?0xc36038:0x68f4ec);
    ink.color.setHex(day?0x244657:0xb1c6df);
  };
}
