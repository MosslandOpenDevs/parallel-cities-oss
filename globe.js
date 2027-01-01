import * as T from "three";
const rad = Math.PI / 180;
export const places = {
  newyork: [-73.986,40.757],
  tokyo: [139.7015,35.6595],
  paris: [2.3295,48.860],
  dubai: [55.274,25.197],
  london: [-.1155,51.504],
  seoul: [127.101,37.526]
};
// Keep the projected dots on their coordinates. Give each label a separate
// touch target, even when two cities project to nearly the same position.
function placeLabels(anchors, width, height) {
  const placed = [];
  for (const {el, x, y} of anchors) {
    const above = ["london", "tokyo", "newyork"].includes(el.id);
    const sign = above ? -1 : 1;
    let best, cost = Infinity;
    for (const dy of [26, 48, -26, -48, 72, -72, 96, -96]) {
      for (const dx of [0, -32, 32, -66, 66, -96, 96]) {
        const left = Math.max(40, Math.min(width - 40, x + dx));
        const top = Math.max(23, Math.min(height - 23, y + dy * sign));
        const overlap = placed.some(p => Math.abs(p.left - left) < 78 && Math.abs(p.top - top) < 46);
        const covers = anchors.some(p => Math.abs(p.x - left) < 39 && Math.abs(p.y - top) < 20);
        const score = Math.hypot(left - x, top - y) + (dy < 0 ? 16 : 0) +
          (covers ? 150 : 0) + (overlap ? 500 : 0);
        if (score < cost) {
          cost = score;
          best = {left, top};
        }
      }
    }
    placed.push(best);
    const dx = x - best.left, dy = y - best.top;
    el.style.left = best.left + "px";
    el.style.top = best.top + "px";
    el.style.setProperty("--dot-x", dx + "px");
    el.style.setProperty("--dot-y", dy + "px");
    el.style.setProperty("--leader", Math.hypot(dx, dy) + "px");
    el.style.setProperty("--bearing", Math.atan2(dy, dx) + "rad");
  }
}
function vector(lon,lat) {
  return new T.Vector3(Math.sin(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),Math.cos(lon*rad)*Math.cos(lat*rad));
}
function chart(rings){
  const canvas=document.createElement("canvas");
  canvas.width=4096;canvas.height=2048;
  const c=canvas.getContext("2d");
  c.fillStyle="black";c.fillRect(0,0,4096,2048);
  c.fillStyle="#a00000";c.strokeStyle="#ffff00";c.lineWidth=2;
  for(const ring of rings){
    c.beginPath();
    for(const [x,y] of ring)c.lineTo((180+x)*4096/360,(90-y)*2048/180);
    c.closePath();c.fill();c.stroke();
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=T.RepeatWrapping;
  return map;
}
export async function globe(root,options={}){
  const map=chart(options.rings ?? await (await fetch("land.json")).json());
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  root.prepend(renderer.domElement);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.001,60);
  const uniforms={land:{value:map},day:{value:0},zoom:{value:0}};
  const vertexShader=`varying vec3 norm;varying vec3 eye;varying vec2 pos;
    void main(){norm=normal;vec4 p=modelViewMatrix*vec4(position,1.);
    eye=normalize(-p.xyz);pos=uv;gl_Position=projectionMatrix*p;}`;
  const sphere=new T.SphereGeometry(1,192,112);
  const globe=new T.Mesh(sphere,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    uniform sampler2D land;uniform float day,zoom;
    varying vec3 norm;varying vec3 eye;varying vec2 pos;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 uv=pos+vec2(.25,0.);
      vec2 m=texture2D(land,uv).rg;
      float shore=m.g;
      float ground=smoothstep(.18,.56,m.r);
      float front=max(0.,dot(normalize(viewMatrix*vec4(norm,0.)).xyz,normalize(eye)));
      float rim=pow(1.-front,2.8);
      vec2 axis=uv*vec2(36.,18.);
      vec2 grid=abs(fract(axis+.5)-.5)/max(fwidth(axis),vec2(.0001));
      float line=1.-smoothstep(.1,1.0,min(grid.x,grid.y));
      float shade=.5+.5*dot(normalize(norm),normalize(vec3(.54,.86,.2)));
      float ink=.5+.5*sin((uv.x*2.+uv.y)*2200.);
      vec2 cell=uv*vec2(660.,330.);
      float seed=hash(floor(cell));
      float dots=smoothstep(.89,1.,seed)*(1.-smoothstep(.04,.36,length(fract(cell)-.5)));
      vec3 sea=mix(vec3(.015,.064,.155),vec3(.60,.81,.83),day);
      vec3 soil=mix(vec3(.065,.29,.39),vec3(.98,.92,.74),day);
      vec3 color=mix(sea,soil,ground)*(.53+.57*shade);
      color+=ground*(ink-.5)*.055;
      color+=mix(vec3(.15,.61,.66),vec3(-.52,-.48,-.34),day)*shore;
      color+=mix(vec3(.9,.68,.38),vec3(-.25,-.31,-.3),day)*dots*ground;
      color+=mix(.10,-.13,day)*line;
      color+=rim*mix(vec3(.24,.70,1.),vec3(.15,.18,.16),day);
      gl_FragColor=vec4(color,1.);
    }`}));
  scene.add(globe);
  const air=new T.Mesh(sphere,new T.ShaderMaterial({uniforms,side:T.BackSide,transparent:true,
    vertexShader,fragmentShader:`uniform float day;varying vec3 norm;varying vec3 eye;
    void main(){float k=abs(dot(mat3(viewMatrix)*normalize(norm),normalize(eye)));
    gl_FragColor=vec4(.23,.68,1.,(1.-smoothstep(.05,.37,k))*.68*(1.-day*.55));}`}));
  air.scale.setScalar(1.065);scene.add(air);
  let seed=92;
  const rand=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const stars=new T.BufferGeometry().setFromPoints(Array.from({length:5600},()=>vector(rand()*360,Math.asin(rand()*2-1)/rad).multiplyScalar(18)));
  const field=new T.Points(stars,new T.PointsMaterial({color:0xadcff4,size:.037,transparent:true,opacity:.68}));
  scene.add(field);
  let w,h;
  function render(lon,lat,range,day){
    if(w!==root.clientWidth||h!==root.clientHeight){
      w=root.clientWidth;h=root.clientHeight;
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
    uniforms.day.value=+day;
    field.visible=!day;
    air.visible=range>.12;
    const radius=1+range*Math.max(1,h/w);
    camera.position.copy(vector(lon,lat)).multiplyScalar(radius);
    camera.lookAt(0,0,0);
    renderer.render(scene,camera);
    const anchors=[];
    for(const [id,[x,y]] of Object.entries(options.points ?? places)){
      const el=document.getElementById(id), pt=vector(x,y);
      const front=pt.dot(camera.position)>=1;
      if(options.project){
        pt.project(camera);
        options.project(id,(pt.x+1)*w/2,(1-pt.y)*h/2,front);
        continue;
      }
      el.hidden=!front;
      pt.project(camera);
      if(!front)continue;
      const left=(pt.x+1)*w/2,top=(1-pt.y)*h/2;
      if(!root.inert)anchors.push({el,x:left,y:top});
      else {
        el.style.left=left+"px";
        el.style.top=top+"px";
      }
    }
    if(anchors.length)placeLabels(anchors,w,h);
   }
  render.dispose=()=>{
    for(const item of [field.material,stars,air.material,globe.material,sphere,map,renderer])item.dispose();
    renderer.domElement.remove();
  };
  return render;
}
