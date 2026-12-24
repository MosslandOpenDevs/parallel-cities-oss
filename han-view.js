import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { titled, tr } from "./site.js";
import { crossings } from "./words.js";
const v = (p, y = 0) => new T.Vector3(p[0], y, p[1]);
/**
 * One finger up or down scrolls the page past a map, sideways it moves the map.
 * Two fingers always belong to the map.
 */
function passPage(root, surface) {
  let start = null;
  surface.style.touchAction = "pan-y";
  surface.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  root.addEventListener(
    "pointerdown",
    (e) => {
      start = e.pointerType === "touch" && e.isPrimary ? e : null;
    },
    true,
  );
  // Until the finger goes sideways it may be scrolling, so the map holds still.
  root.addEventListener(
    "pointermove",
    (e) => {
      if (
        start &&
        Math.abs(e.clientX - start.clientX) <=
          Math.abs(e.clientY - start.clientY)
      )
        e.stopPropagation();
      else start = null;
    },
    true,
  );
}
export function createView(root, d, exp) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 5, 30000);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  root.append(renderer.domElement);
  const control = new OrbitControls(camera, renderer.domElement);
  passPage(root, renderer.domElement);
  control.maxPolarAngle = 1.49;
  control.minDistance = 200;
  control.maxDistance = 6800;
  const night = { value: 0 };
  let dirty = true,
    split = false,
    separation = 1,
    stack = false,
    mirror = false,
    follow = null,
    mask = 3;
  control.addEventListener("change", () => (dirty = true));
  new ResizeObserver(() => {
    camera.aspect = root.clientWidth / root.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(root.clientWidth, root.clientHeight, false);
    dirty = true;
  }).observe(root);
  let positions = [],
    types = [];
  function tri(a, b, c, t) {
    positions.push(...a, ...b, ...c);
    types.push(t, t, t);
  }
  function flat(poly, h, t) {
    const pts = [];
    for (let i = 0; i < poly.length; i += 2)
      pts.push(new T.Vector2(poly[i], poly[i + 1]));
    const xyz = pts.map((q) => [q.x, h, q.y]);
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, []))
      tri(xyz[a], xyz[b], xyz[c], t);
  }
  flat([-9000, -9000, 9000, -9000, 9000, 9000, -9000, 9000], -2, 0);
  d.parks.forEach((p) => flat(p, -1, 1));
  d.water.forEach((p) => flat(p, 0, 2));
  d.bridges.forEach((p) => flat(p, 2, 3));
  for (const [w, p] of d.roads)
    for (let i = 2; i < p.length; i += 2) {
      const [a, b, c, e] = p.slice(i - 2, i + 2),
        l = Math.hypot(a - c, b - e);
      if (!l) continue;
      const u = (((e - b) * w) / l) * 0.58,
        z = (((a - c) * w) / l) * 0.58,
        h = 3 + w * 0.04;
      const q = [
        [a - u, h, b - z],
        [a + u, h, b + z],
        [c + u, h, e + z],
        [c - u, h, e - z],
      ];
      tri(q[0], q[1], q[2], 4);
      tri(q[0], q[2], q[3], 4);
    }
  function buildings(rows) {
    for (const [h, base, src, p] of rows) {
      if (p.length < 6 || h <= base) continue;
      flat(p, h + 4, 5);
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length,
          a = p[i],
          b = p[i + 1],
          c = p[j],
          e = p[j + 1];
        const q = [
          [a, base + 3, b],
          [c, base + 3, e],
          [c, h + 4, e],
          [a, h + 4, b],
        ];
        if (!base) {
          const dx = h * 0.47,
            dz = -h * 0.22;
          const sh = [
            [a, 1, b],
            [c, 1, e],
            [c + dx, 1, e + dz],
            [a + dx, 1, b + dz],
          ];
          tri(sh[0], sh[1], sh[2], 8);
          tri(sh[0], sh[2], sh[3], 8);
        }
        const type = h > 180 ? 7 : 6;
        tri(q[0], q[1], q[2], type);
        tri(q[0], q[2], q[3], type);
      }
    }
  }
  function geometry(rows) {
    buildings(rows);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("kind", new T.Float32BufferAttribute(types, 1));
    positions = [];
    types = [];
    return geo;
  }
  const count = d.variantCount ?? d.openCityCount ?? 0;
  const geo = geometry(d.buildings.slice(count));
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season:{value:0},filmTime:{value:0},night, cutaway:{value:new T.Vector3()}, printStyle: {value:0}, highlight: { value: 0 } },
    vertexShader: `
 attribute float kind;varying float tag;varying vec3 w;
 void main(){w=position;tag=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 uniform float season;uniform float filmTime;uniform vec3 cutaway;uniform float printStyle;uniform float highlight;uniform float night;varying float tag;varying vec3 w;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
 void main(){
 float dist=distance(cameraPosition,w);
 if(cutaway.z>0. && tag>4.5 && length(w.xz-cutaway.xy)<cutaway.z)discard;
 vec3 day=vec3(.81,.85,.84),dark=vec3(.08,.14,.21);
 if(tag>.5){day=vec3(.47,.74,.55);dark=vec3(.045,.29,.26);}
 if(tag>1.5){
 float wave=sin(w.x*.09+sin(w.z*.17))*sin(w.z*.33+w.x*.13)*.027;
 float shine=exp(-abs(w.x+w.z*.33+850.)*.002);
 day=vec3(.09,.59,.70)+vec3(.15,.24,.18)*shine+wave;
 dark=vec3(.02,.23,.41)+vec3(.02,.15,.2)*shine+wave*.55;
 }
 if(tag>2.5){day=vec3(.96,.95,.86);dark=vec3(.9,.62,.28);}
 if(tag>3.5){day=vec3(.98,.98,.96);dark=vec3(.72,.53,.33);}
 if(tag>4.5){day=vec3(.98,.99,1.);dark=vec3(.22,.30,.43);}
 if(tag>5.5){
 vec3 n=normalize(cross(dFdx(w),dFdy(w)));
 float light=dot(n,normalize(vec3(-.8,.55,.3)))*.27+.72;
 float floorY=w.y/3.5;
 float windowMask=step(.32,fract(floorY))*step(.14,fract((w.x+w.z)/3.1));
 float lit=step(.68,hash(vec2(floor((w.x+w.z)/3.1),floor(floorY))));
 float detail=1.-smoothstep(900.,3900.,dist);
 day=mix(vec3(.91,.96,1.),vec3(.37,.67,.86),tag>6.5?.86:.17)*light+vec3(.05,.06,.08);
 day-=windowMask*.19*detail;
 dark=vec3(.19,.28,.43)*light+windowMask*lit*vec3(.93,.65,.28)*(.25+.75*detail);
 if(tag>6.5){dark+=vec3(.06,.22,.32)+.26*step(.86,fract(w.y/15.));day+=.14*step(.86,fract(w.y/15.));}
 }
 day=mix(day,vec3(.02,.42,.98)*(.38+day.g),highlight*.85);
 dark=mix(dark,vec3(.02,1.,.84)*(.5+dark.g),highlight*.8);
 if(tag>7.5){day=vec3(.60,.68,.73);dark=vec3(.06,.10,.17);}
 if(printStyle>1.5){
   vec3 color=vec3(.62,.77,.68);
   if(tag>.5)color=vec3(.30,.65,.41);
   if(tag>1.5)color=vec3(.08,.61,.71)+.025*cos((w.z+w.x*.27)*.35);
   if(tag>2.5)color=vec3(.99,.80,.51);
   if(tag>3.5)color=vec3(.36,.435,.51);
   if(tag>4.5){
     float id=hash(vec2(floor(w.y),.73));
     vec3 roof=mix(vec3(.97,.48,.30),vec3(1.,.87,.54),id);
     color=tag<5.5?roof:vec3(.96,.90,.72)*(.4+day.g*.57);
     if(tag>6.5)color=mix(vec3(.10,.49,.63),vec3(.41,.78,.83),day.g);
     if(tag>7.5)color=vec3(.44,.58,.54);
   }
   day=color;
 }else if(printStyle>.5){
   float hatch=smoothstep(.65,.95,sin((gl_FragCoord.x+gl_FragCoord.y)*1.23));
   float fleck=hash(floor(gl_FragCoord.xy));
   day=mix(vec3(.095,.212,.248),vec3(1.,.954,.816),clamp((day.g-.42)*1.65,0.,1.));
   if(tag<.5)day=vec3(.79,.769,.67);
   if(tag>.5&&tag<1.5)day=vec3(.38,.60,.47);
   if(tag>1.5&&tag<2.5){
     day=vec3(.105,.47,.54)+.05*sin(w.z*.4+w.x*.04);
     dark+=vec3(0.,.045,.045);
   }
   if(tag>2.5&&tag<4.5)day=vec3(.99,.91,.71);
   if(tag>5.5)day-=vec3(.12,.1,.09)*hatch;
   day+=(fleck-.5)*.05;
   dark=dark*vec3(.83,1.,1.04)+vec3(.0,.018,.03)*hatch;
 }
 vec3 sky=mix(vec3(.72,.86,.97),vec3(.035,.08,.18),night);
 if(season>0.){
   bool water=tag>1.5&&tag<2.5;
   bool roof=tag>4.5&&tag<5.5;
   float wave=sin(w.z*.38+filmTime*2.+sin(w.x*.09))*sin(w.x*.14+w.z*.47);
   if(season==1.){
     sky=vec3(1.,.54,.36);
     day=day*vec3(1.03,.70,.72)+vec3(.06,.01,.08);
     if(water){
       float glitter=exp(-abs(w.x+w.z*.49+150.+70.*wave)*.003);
       day=mix(vec3(.24,.22,.47),vec3(1.,.46,.2),glitter)+max(0.,wave)*glitter*vec3(.9,.73,.29);
     }
   }else if(season==2.){
     sky=vec3(.46,.59,.73);
     day=mix(day.bgr*.46+vec3(.04,.09,.15),day*.65,.4);
     if(water)day=vec3(.09,.21,.31)+wave*.075;
   }else if(season==3.){
     sky=vec3(1.,.81,.87);
     day=mix(day,roof?vec3(.98,.51,.66):sky,.24);
   }else if(season==4.){
     sky=vec3(.95,.9,.82);
     day=mix(day*vec3(1.,.96,.86),sky,.17);
   }else if(season==5.){
     sky=vec3(.11,.14,.31);
     day=roof?vec3(.73,.85,1.):day*vec3(.24,.32,.62);
     if(tag>5.5&&fract(w.y/5.)<.49&&hash(floor(vec2((w.x+w.z)/4.,w.y/5.)))>.66)
       day=vec3(1.,.7,.27);
   }else{
     sky=vec3(1.,.81,.54);
     day=mix(day*vec3(1.15,.92,.65),sky,.16);
   }
   day=mix(day,sky,smoothstep(0.,season==4.?950.:4600.,dist)*.47);
 }
 gl_FragColor=vec4(mix(mix(day,dark,night),sky,smoothstep(1500.,3300.,length(w.xz-vec2(-500.,0.)))),1.);
 }`,
  });
  scene.add(new T.Mesh(geo, mat));
  const layerMaterial = mat.clone();
  layerMaterial.uniforms.night = night;
  layerMaterial.uniforms.season=mat.uniforms.season;
  layerMaterial.uniforms.filmTime=mat.uniforms.filmTime;
  layerMaterial.uniforms.cutaway = mat.uniforms.cutaway;
  layerMaterial.uniforms.printStyle = mat.uniforms.printStyle;
  const layer = new T.Mesh(geometry(d.buildings.slice(0,count)),layerMaterial);
  scene.add(layer);
  const baseline = layer.geometry;
  let alternative;
  let wipe = null;
  const sky = new T.Mesh(
    new T.SphereGeometry(26000, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { night,season:mat.uniforms.season },
      vertexShader: `varying vec3 ray;void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `uniform float season;uniform float night;varying vec3 ray;void main(){vec3 dir=normalize(ray);float h=smoothstep(-.03,.28,dir.y);vec3 sky=mix(mix(vec3(.72,.86,.97),vec3(.24,.58,.88),h),mix(vec3(.035,.08,.18),vec3(.018,.026,.09),h),night);float sun=length(dir-normalize(vec3(-.16,.07,-1.)));sky+=vec3(1.,.86,.65)*exp(-sun*12.)*(.85-.68*night);if(season==1.)sky=mix(vec3(1.,.54,.36),vec3(.39,.2,.55),h);
      if(season==2.)sky=mix(vec3(.46,.59,.73),vec3(.18,.24,.39),h);
      if(season==3.)sky=mix(vec3(1.,.81,.87),sky,h);
      if(season==4.)sky=mix(vec3(.95,.9,.82),vec3(.59,.78,.84),h);
      if(season==5.)sky=mix(vec3(.11,.14,.31),vec3(.025,.035,.13),h);
      if(season==6.)sky=mix(vec3(1.,.81,.54),sky,h*.6);
      gl_FragColor=vec4(sky,1.);}`,
    }),
  );
  scene.add(sky);
  const pins = [];
  /** A label in the language of the page. `name` gives its text. */
  function label(name, p, h, color) {
    const el = document.createElement("span");
    el.textContent = name();
    if (color) el.style.background = color;
    document.getElementById("tags")?.append(el);
    pins.push([el, v(p, h), name]);
  }
  let landmark = true;
  label(
    () =>
      landmark
        ? tr("롯데월드타워", "Lotte World Tower", "ロッテワールドタワー")
        : tr("잠실", "Jamsil", "蚕室"),
    [147, 1496],
    568,
  );
  label(() => titled(crossings[0]), [-800, 224], 30);
  label(() => titled(crossings[2]), [280, -853], 25);
  const group = new T.Group();
  scene.add(group);
  const movers = [];
  function tube(pts, r, col, order) {
    const curve = new T.CurvePath();
    for (let i = 1; i < pts.length; i++)
      curve.add(new T.LineCurve3(pts[i - 1], pts[i]));
    const mesh = new T.Mesh(
      new T.TubeGeometry(curve, Math.max(100, pts.length * 2), r, 6, false),
      new T.MeshBasicMaterial({
        color: col,
        depthTest: false,
        depthWrite: false,
      }),
    );
    mesh.renderOrder = order;
    mesh.userData.mask = mask;
    group.add(mesh);
  }
  function route(trip, keys) {
    while (pins.length > 3) pins.pop()[0].remove();
    group.children.forEach((o) => {
      o.geometry.dispose();
      o.material.dispose();
    });
    group.clear();
    movers.length = 0;
    // Where labels meet, the later one stays: the chosen bridges come last.
    const chosen = [];
    const colors = night.value
      ? ["#ffad42", "#37ffeb"]
      : ["#ff5800", "#004bef"];
    for (const [k, edge] of Object.entries(exp.edges)) {
      const [a, b] = edge.map((n) => v(d.nodes[n], 13)),
        i = keys.indexOf(k);
      mask = (keys[0] === k ? 1 : 0) + (keys[1] === k ? 2 : 0);
      if (i >= 0) {
        tube([a, b], 17, "#15263f", 1);
        tube([a, b], 12, "#ffffff", 2);
        const step = b.clone().sub(a).normalize(),
          side = new T.Vector3(-step.z, 0, step.x);
        for (const ratio of [0.28, 0.72]) {
          const u = a.clone().lerp(b, ratio);
          for (const sign of [-1, 1]) {
            const foot = u.clone().addScaledVector(side, sign * 16),
              top = foot.clone().add(new T.Vector3(0, 112, 0));
            tube([foot, top], 4, colors[i], 2);
            for (const delta of [-170, -115, -60, 60, 115, 170])
              tube(
                [top, foot.clone().addScaledVector(step, delta)],
                1.4,
                "#ffffff",
                2,
              );
          }
        }
      }
      const mid = a.clone().lerp(b, 0.5);
      const name = [
        () => tr(k + " 가상교", "Bridge " + k, "橋" + k),
        [mid.x, mid.z],
        70,
        i < 0 ? "#51637e" : i ? "#004bc8" : "#c54508",
      ];
      if (i < 0) label(...name);
      else chosen.push(name);
    }
    keys.forEach((k, i) => {
      mask = 1 << i;
      const shift = split ? 0 : i ? 6 : -6;
      const pts = trip[k].path.map((q) => v([q[0] + shift, q[1]], 22));
      tube(pts, 7, "#ffffff", 3);
      tube(pts, 5, colors[i], 4);
      const marker = new T.Mesh(
        new T.SphereGeometry(23, 20, 12),
        new T.MeshBasicMaterial({ color: colors[i], depthTest: false }),
      );
      marker.renderOrder = 6;
      marker.userData.mask = mask;
      group.add(marker);
      const outline = new T.Mesh(
        new T.SphereGeometry(32, 20, 12),
        new T.MeshBasicMaterial({ color: "#ffffff", depthTest: false }),
      );
      outline.renderOrder = 5;
      outline.userData.mask = mask;
      group.add(outline);
      movers.push({ pts, marker, outline });
    });
    label(() => tr("도착", "End", "到着"), trip.base.path.at(-1), 100);
    label(() => tr("출발", "Start", "出発"), trip.base.path[0], 100);
    for (const name of chosen) label(...name);
    dirty = true;
  }
  function cameraAt(key, t, roof = 0) {
    const narrow = root.clientWidth / root.clientHeight < 1;
    const center = v(t.base.path[0]).lerp(v(t.base.path.at(-1)), 0.5);
    const [eye, look] = {
      river: [
        [740, 1930, 3260],
        [-790, 0, 220],
      ],
      tower: roof > 620 ? [[1150,1050,3150],[147,555,1496]] : [
        [700, 545, 2370],
        [60, 225, 1300],
      ],
      plan: [
        [-610, 4470, 70],
        [-610, 0, 65],
      ],
      trip: [[center.x + 440, 2340, center.z + 1350], center.toArray()],
    }[key];
    control.target.fromArray(look);
    camera.position.fromArray(eye);
    if (key === "trip") {
      const bounds = new T.Box3().setFromPoints(
        Object.values(t).flatMap((route) => route.path.map((p) => v(p))),
      );
      bounds.getCenter(control.target);
      const size = bounds.getSize(new T.Vector3());
      const height = Math.max(
        1750,
        1.88 * size.z,
        (1.68 * size.x * root.clientHeight * (split ? 2 : 1)) /
          root.clientWidth,
      );
      camera.position
        .copy(control.target)
        .add(new T.Vector3(0, height, height * 0.2));
    } else if (narrow)
      camera.position
        .sub(control.target)
        .multiplyScalar(1.34)
        .add(control.target);
    control.update();
    dirty = true;
  }
  function draw(distance, force) {
    if (!force && !dirty) return;
    for (const { pts, marker, outline } of movers) {
      let left = distance;
      for (let i = 1; i < pts.length; i++) {
        const len = pts[i].distanceTo(pts[i - 1]);
        if (left <= len || i === pts.length - 1) {
          marker.position
            .copy(pts[i - 1])
            .lerp(pts[i], Math.min(1, left / len));
          outline.position.copy(marker.position);
          break;
        }
        left -= len;
      }
    }
    if (dirty) {
      camera.updateMatrixWorld();
      const visible = [];
      for (const [el] of pins) el.hidden = false;
      const widths = new Map(pins.map(([el]) => [el, el.offsetWidth]));
      for (const [el, p] of [...pins].reverse()) {
        const q = p.clone().project(camera),
          at = ((1 + q.x) * root.clientWidth) / 2,
          low = ((1 - q.y) * root.clientHeight) / 2 - 12,
          half = widths.get(el) / 2 + 4,
          // Near the side the label moves in and its line stays on the place.
          x = Math.min(Math.max(at, half), root.clientWidth - half);
        const meets = (y) =>
          visible.some(
            ([u, w, other]) =>
              Math.abs(x - u) < half + other && Math.abs(y - w) < 34,
          );
        // A label that would cover another one stands higher on a longer line.
        const lift = meets(low) ? 36 : 0,
          y = low - lift;
        const hide =
          q.z > 1 ||
          q.z < 0 ||
          Math.abs(at - x) > half - 12 ||
          y < 40 ||
          // The slider between two sets of buildings lies over the lower edge.
          y > root.clientHeight - (wipe === null ? 55 : 95) ||
          meets(y);
        el.hidden = hide;
        if (!hide) {
          visible.push([x, y, half]);
          el.style.left = x + "px";
          el.style.setProperty("--line", at - x + "px");
          el.style.setProperty("--tall", 12 + lift + "px");
          el.style.top = y + "px";
        }
      }
    }
    const w = root.clientWidth,
      h = root.clientHeight;
    if (split) {
      renderer.setScissorTest(true);
      const vertical=stack&&h>=w;
      const width=vertical?w:w*(1-separation/2);
      const height=vertical?h/2:h;
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
      for (let i = 0; i < 2; i++) {
        for (const o of group.children)
          o.visible = !!(o.userData.mask & (1 << i));
        const world=mirror?0:i;
        if(alternative)layer.geometry=world && separation>0?alternative:baseline;
        if (follow) follow(world,camera,mat.uniforms.cutaway.value);
        const bottom=vertical?(1-i)*height:0;
        renderer.setViewport(i*(w-width),bottom,width,height);
        renderer.setScissor(vertical?0:i*w/2,bottom,vertical?w:w/2,height);
        renderer.render(scene, camera);
      }
      renderer.setScissorTest(false);
      for (const o of group.children) o.visible = true;
    } else {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setViewport(0, 0, w, h);
      if (wipe === null) renderer.render(scene, camera);
      else {
        const current = layer.geometry;
        const cut = Math.round(w * wipe);
        renderer.setScissorTest(true);
        layer.geometry = baseline;
        layer.material = mat;
        renderer.setScissor(0, 0, cut, h);
        renderer.render(scene, camera);
        layer.geometry = current;
        layer.material = layerMaterial;
        renderer.setScissor(cut, 0, w-cut, h);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      }
    }
    dirty = false;
  }
  function fly(s) {
    const u = Math.min(1, s / 6),
      e = u * u * (3 - 2 * u);
    camera.position.set(
      720 + 1100 * Math.sin(s * 0.27),
      550 + e * 1510,
      2370 + e * 980,
    );
    control.target.set(60 - 890 * e, 225 * (1 - e), 1300 - 1080 * e);
    control.update();
    dirty = true;
  }
  return {
    /** Write the labels again in the language of the page. */
    words() {
      for (const [el, , name] of pins) el.textContent = name();
      dirty = true;
    },
    curtain(fraction) {
      wipe = fraction;
      dirty = true;
    },
    jamsil(rows, visible, highlight, local) {
      if (rows) {
        const next = geometry(rows);
        if (layer.geometry !== baseline) layer.geometry.dispose();
        layer.geometry = next;
      }
      layer.visible = visible;
      layerMaterial.uniforms.highlight.value = Number(highlight);
      landmark = !local && visible;
      pins[0][0].textContent = pins[0][2]();
      pins[0][1].y = landmark ? 568 : 20;
      dirty = true;
    },
    trafficContext() {
      return { scene, group, camera, control, renderer, mat };
    },
    draw,
    route,
    cameraAt,
    fly,
    alternative(rows) {
      const next=geometry(rows);
      alternative?.dispose();
      alternative=next;
      dirty=true;
    },
    follow(fn) {
      follow=fn;
      if(!fn)mat.uniforms.cutaway.value.set(0,0,0);
      dirty=true;
    },
    compare(flag, amount = 1, stacked=false, identical=false) {
      mirror=identical;
      stack=stacked;
      separation = amount;
      split = flag;
      dirty = true;
    },
    theme(dark) {
      night.value = +dark;
      scene.background = new T.Color(dark ? "#09142e" : "#b8dbf7");
      dirty = true;
    },
  };
}
