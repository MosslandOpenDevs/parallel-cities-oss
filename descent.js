import * as T from "three";
import { createView } from "./han-view.js";
import { sample } from "./rush-model.js";

export function ease(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}

// The descent stops at the approach node. Below it the geometry is illustrative.
export function aerial(root, data, runs, showcase = false) {
  const view = createView(root, data);
  const { camera, control, renderer, group } = view.trafficContext();
  control.enabled = false;
  if (showcase) view.jamsil(null,true,true,true);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.2));
  // Resizing clears the canvas, including the paused opening frame.
  new ResizeObserver(() => view.draw(0,true)).observe(root);
  const dots = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(runs.length * 3), 3);
  dots.setAttribute("position", xyz);
  const traffic = new T.Points(dots, new T.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:false,
    vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(21000./(-p.z),5.,16.);}`,
    fragmentShader:`void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(mix(vec3(1.),vec3(.06,.61,1.),smoothstep(.09,.24,d)),1.-smoothstep(.08,.5,d));}`
  }));
  traffic.frustumCulled = false;
  group.add(traffic);
  const node = id => new T.Vector3(data.nodes[id][0], 14, data.nodes[id][1]);
  const focus = node(5378);
  const marker = new T.Group();
  group.add(marker);
  for (const [radius, opacity] of [[1,1],[1.28,.4],[1.6,.16]]) {
    const ring = new T.Mesh(new T.RingGeometry(radius-.055,radius,64),
      new T.MeshBasicMaterial({color:0x49ffe0, transparent:true, opacity, depthTest:false}));
    marker.add(ring);
  }
  marker.add(new T.Mesh(new T.CircleGeometry(.22,32),
    new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true})));
  let route, driver;
  return (s, person, dark) => {
    if (driver?.p.id !== person.id) {
      driver = runs.find(r => r.p.id === person.id);
      if (route) {
        group.remove(route);
        route.geometry.dispose();
        route.material.dispose();
      }
      const points = driver.path.ids.slice(0,driver.path.control+1).map(node);
      route = new T.Line(new T.BufferGeometry().setFromPoints(points),
        new T.LineBasicMaterial({color:0x48ffcd, depthTest:false}));
      group.add(route);
    }
    const u = ease(s/7.7);
    const time = person.time - Math.min(person.time-person.depart,90)*(1-ease(s/6));
    let n=0;
    for (const r of runs) {
      const p = sample(r,time);
      if (!p) continue;
      const [a,b] = r.path.ids.slice(p.j,p.j+2).map(id=>data.nodes[id]);
      xyz.setXYZ(n++,a[0]+(b[0]-a[0])*p.f,18,a[1]+(b[1]-a[1])*p.f);
    }
    dots.setDrawRange(0,n);
    xyz.needsUpdate = true;
    const p = sample(driver,time);
    marker.position.copy(p ? node(driver.path.ids[p.j]).lerp(node(driver.path.ids[p.j+1]),p.f) : focus);
    const aim = new T.Vector3(-270,10,510).lerp(marker.position,ease(s/5.2));
    const angle = 1.18*(1-u)+.47;
    let height = 2620*Math.pow(.052,u);
    const back = height*(.93-.62*u);
    camera.position.copy(aim).add(new T.Vector3(Math.sin(angle)*back,height,Math.cos(angle)*back));
    if (showcase && s < 4) {
      const blend = 1-ease(s/4);
      camera.position.lerp(new T.Vector3(700,650,2490),blend);
      aim.lerp(new T.Vector3(100,180,1400),blend);
      height = camera.position.y;
    }
    camera.lookAt(aim);
    marker.quaternion.copy(camera.quaternion);
    marker.scale.setScalar(camera.position.distanceTo(marker.position)*(.025+.003*Math.sin(s*5)));
    view.theme(dark);
    view.draw(0,true);
    return Math.round(height);
  };
}
