import * as T from "three";
import {tr} from "./site.js";

// Two characters stand above each other. Longer words lie across the shop.
const word=words=>words.split(" ")[0].length;
const styles={
  seoul:[0xdce5e2,0x83a9bf,0xee632f,tr("약국 분식 서점 꽃집","CAFE NOODLES BOOKS FLOWERS","薬局 軽食 書店 花屋")],
  london:[0x983e32,0xb65e39,0xbc152a,"PUB TEA BOOKS BAKERY"],
  newyork:[0x944333,0x695452,0xffb300,"DELI PIZZA JAZZ BAGEL"],
  tokyo:[0x8792ad,0xd9cabc,0xff245f,"寿司 本屋 喫茶 旅館"],
  paris:[0xffe0ad,0xe9cfa7,0x12685d,"CAFÉ PAIN VIN FLEURS"],
  dubai:[0x4493ac,0x226882,0xe29e36,"قهوة سوق تمر عطور"]
};

// One reusable eight-metre shop bay per variant. Local +X points into the block.
export function frontage(key){
  const [a,b,accent,words]=styles[key];
  const stone=0xfff0ce, iron=0x243347, glass=0x214862;
  const london=key==="london", paris=key==="paris", ny=key==="newyork";
  const tokyo=key==="tokyo", vertical=tokyo||(key==="seoul"&&word(words)<3), gulf=key==="dubai";
  const variants=words.split(" ").map((word,i)=>{
    const pieces=[],root=new T.Group();
    function box(color,x,y,z,w,h,d,angle=0){
      const o=new T.Object3D();
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;o.updateMatrix();
      pieces.push([o.matrix,color]);
    }
    const floors=key==="dubai"?1+i%2:(london?2:paris?4:ny?5:4)+(paris?0:i%3);
    const top=3.6+3*floors;
    const trim=i%2?accent:tokyo?0x1258cd:iron;
    box(i%2?a:b,11.6,top/2,0,8,top,8.06);
    box(glass,7.54,1.5,0,.18,3,7.8);
    for(let z=-3.8;z<4;z+=1.9)box(trim,7.4,1.5,z,.24,3,.16);
    for(let j=0;j<floors;j++){
      const y=5.1+j*3;
      box(gulf?accent:stone,7.51,y-1.44,0,.36,.16,8);
      for(const z of [-2.55,0,2.55]){
        box(london||paris?stone:iron,7.5,y,z,.25,2.24,1.82);
        box((j+i+Math.round(z))%4?glass:0xffce71,7.34,y,z,.12,1.94,1.5);
        box(stone,7.25,y,z,.08,1.9,.072);
        if(london)box(stone,7.23,y+.34,z,.1,.1,1.54);
      }
      if(paris||ny){
        box(iron,7,y-.99,0,1.12,.11,7.5);
        box(iron,6.49,y-.18,0,.08,.085,7.5);
        for(let k=-9;k<=9;k++)box(iron,6.49,y-.58,k*.4,.05,.78,.05);
        if(ny)for(let k=0;k<10;k++)box(iron,6.8,y-1+k*.3,(j%2?1:-1)*(k*.4-2),.85,.09,.45);
      }
    }
    box(paris?iron:stone,11.5,top+.19,0,8.45,.42,8.2);
    if(paris||london){
      box(iron,11.6,top+1,0,7,1.9,8);
      for(const z of [-2.6,0,2.6])box(stone,8,top+1,z,.62,1.32,1);
      box(a,10,top+2,-3,.82,2,1);
    }
    for(let k=0;k<16;k++)box(k%2&&paris?stone:trim,6.95,2.86,k*.49-3.68,1.55,.21,.5,.24);
    if(london&&i===1){
      box(accent,5,.99,1,1.05,2.1,1.02);
      box(accent,5,2.15,1,1.17,.24,1.14);
      for(let j=0;j<5;j++)for(let k=-1;k<=1;k++)
        box(j===4?stone:glass,5+k*.28,.52+j*.34,1.52,.23,.26,.04);
    }
    if(gulf)for(let j=-3;j<=3;j++)box(stone,7.1,top/2,j, .18,top,.1);
    const canvas=document.createElement("canvas");
    canvas.width=vertical?128:512;canvas.height=vertical?384:128;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle=new T.Color(trim).getStyle();ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#fff6d7";ctx.textAlign="center";ctx.font="bold 94px sans-serif";
    if(vertical) [...word].forEach((c,n)=>ctx.fillText(c,64,143+n*155));
    else ctx.fillText(word,256,94,470);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.BoxGeometry(vertical?1.35:3.4,vertical?4:1,.14),new T.MeshBasicMaterial({map:texture}));
    sign.position.set(vertical?6.37:7.18,vertical?5.65:3.65,2.45);
    if(!vertical)sign.rotation.y=-1.14;
    root.add(sign);
    const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),pieces.length);
    pieces.forEach(([m,c],n)=>{batch.setMatrixAt(n,m);batch.setColorAt(n,new T.Color(c));});
    root.add(batch);
    return root;
  });
  return (parent,i,side)=>{
    const model=variants[(i/2+(side<0?1:0))%4].clone();
    if(side<0){
      const sign=model.children[0];
      sign.position.x*=-1;
      sign.rotation.y*=-1;
      model.children[1].rotation.y=Math.PI;
    }
    parent.add(model);
  };
}
