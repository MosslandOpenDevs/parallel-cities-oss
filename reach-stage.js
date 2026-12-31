import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { routes } from "./reach-model.js";
const { PI, max, min, sqrt, abs, hypot, cos, sin } = Math;
const radius = 600;
const color = (c) => new T.Color(c);
const v = (p, h) => new T.Vector3(p[0], h, p[1]);
const slate = "#193a51",
  green = "#008574",
  orange = "#f57c35";
function palette(dark) {
  return dark
    ? {
        land: "#2a424f",
        edge: "#203749",
        roads: "#7290a0",
        block: "#446374",
        roof: "#7493a5",
        small: "#668694",
        water: "#113958",
        park: "#255e56",
        muted: "#587887",
        on: "#33dfba",
        off: "#a6b8c3",
        lost: "#ff9c4e",
        start: "#93a4ff",
        line: "#42f4c7",
        before: "#ffba73",
        label: "#edf6ff",
      }
    : {
        land: "#d4dddf",
        edge: "#89a7b2",
        roads: "#fefef9",
        block: "#a3bac2",
        roof: "#f9f7ee",
        small: "#d6e6e7",
        water: "#87cbe8",
        park: "#97cead",
        muted: "#edf1f2",
        on: green,
        off: "#6b8294",
        lost: "#e4752d",
        start: "#395ba6",
        line: "#007e67",
        before: "#d86224",
        label: slate,
      };
}
// Bake the neighbourhood into a single coloured mesh. Heights are a graphic
// encoding of footprint area. They are intentionally not inferred storeys.
function meshBuilder() {
  const points = [],
    colors = [];
  function tri(a, b, c, tint) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function quad(a, b, c, d, tint) {
    tri(a, b, c, tint);
    tri(c, d, a, tint);
  }
  function street(a, b, width, y, ink) {
    const x = b[0] - a[0],
      z = b[1] - a[1],
      d = hypot(x, z);
    if (d < 0.001) return;
    const wx = (z * width * 0.5) / d,
      wz = (-x * width * 0.5) / d;
    quad(
      [a[0] - wx, y, a[1] - wz],
      [a[0] + wx, y, a[1] + wz],
      [b[0] + wx, y, b[1] + wz],
      [b[0] - wx, y, b[1] - wz],
      ink,
    );
  }
  function polygon(coords, y, fill, wall) {
    if (coords.length < 6) return;
    const ring = [];
    for (let i = 0; i < coords.length; i += 2)
      ring.push(new T.Vector2(coords[i], coords[i + 1]));
    const faces = T.ShapeUtils.triangulateShape(ring, []);
    const at = (i, h) => [ring[i].x, h, ring[i].y];
    for (const [a, b, c] of faces) tri(at(a, y), at(c, y), at(b, y), fill);
    if (!wall) return;
    const winding = T.ShapeUtils.isClockWise(ring) ? 1 : -1;
    for (let k = 0; k < ring.length; k++) {
      const j = (k + 1) % ring.length;
      const a = ring[k],
        b = ring[j],
        d = hypot(a.x - b.x, a.y - b.y);
      if (!d) continue;
      const sun = (winding * ((a.x - b.x) * 0.52 + (a.y - b.y) * 0.74)) / d;
      quad(
        at(k, 0.2),
        at(j, 0.2),
        at(j, y),
        at(k, y),
        wall.clone().multiplyScalar(0.85 + sun * 0.25),
      );
    }
  }
  function mesh(overlay = false, order = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        depthTest: !overlay,
        depthWrite: !overlay,
      }),
    );
    m.renderOrder = order;
    return m;
  }
  return { tri, quad, street, polygon, mesh };
}
function neighbourhood(net, p) {
  const geo = meshBuilder(),
    edge = color(p.edge),
    ground = color(p.land),
    park = color(p.park),
    water = color(p.water),
    road = color(p.roads),
    muted = color(p.muted);
  geo.polygon(
    [-600, -600, 600, -600, 600, 600, -600, 600],
    0,
    ground,
    undefined,
  );
  const borders = [
    [-600, -600],
    [600, -600],
    [600, 600],
    [-600, 600],
  ];
  for (let i = 0; i < 4; i++) {
    const a = borders[i],
      b = borders[(i + 1) % 4];
    geo.quad(
      [a[0], 0, a[1]],
      [b[0], 0, b[1]],
      [b[0], -14, b[1]],
      [a[0], -14, a[1]],
      edge,
    );
  }
  for (const shape of net.green) geo.polygon(shape, 0.28, park);
  for (const shape of net.water) geo.polygon(shape, 0.4, water);
  for (const seg of net.other)
    geo.street(seg.slice(0, 2), seg.slice(-2), 3.8, 0.61, muted);
  for (const { a, b } of net.segments)
    geo.street(net.xy[a], net.xy[b], 7.1, 0.72, road);
  const wall = color(p.block),
    roof = color(p.roof),
    small = color(p.small);
  for (const coords of net.blocks) {
    let sum = 0;
    for (let i = 0, j = coords.length - 2; i < coords.length; j = i, i += 2)
      sum += coords[i] * coords[j + 1] - coords[i + 1] * coords[j];
    const scale = sqrt(abs(sum) * 0.5),
      h = min(41, max(6, scale * 0.6));
    const mul = 0.91 + 0.035 * (abs(coords[0] + coords[1]) % 4);
    geo.polygon(
      coords,
      h,
      (scale > 15 ? roof : small).clone().multiplyScalar(mul),
      wall,
    );
  }
  return geo.mesh();
}
function positionAt(coords, metres) {
  let remaining = max(0, metres);
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1],
      b = coords[i],
      d = hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= d && d > 0)
      return [
        a[0] + ((b[0] - a[0]) * remaining) / d,
        a[1] + ((b[1] - a[1]) * remaining) / d,
      ];
    remaining -= d;
  }
  return coords.at(-1);
}
function pathMesh(coords, tint, width, dash, order, y = 5) {
  const lines = meshBuilder(),
    ink = color(tint);
  let skip = 0;
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1],
      b = coords[i],
      length = hypot(b[0] - a[0], b[1] - a[1]);
    if (!dash) {
      lines.street(a, b, width, y, ink);
      continue;
    }
    if (length < 0.0001) continue;
    let pos = 0;
    while (pos < length - 0.00001) {
      const step = min(length - pos, dash - (skip % dash));
      if (skip < dash) {
        const pointAt = (s) => [
          a[0] + ((b[0] - a[0]) * s) / length,
          a[1] + ((b[1] - a[1]) * s) / length,
        ];
        lines.street(pointAt(pos), pointAt(pos + step), width, y, ink);
      }
      skip = (skip + step) % (dash * 2);
      if (skip > 2 * dash - 1e-5) skip = 0;
      pos += step;
    }
  }
  return lines.mesh(true, order);
}
function zero(group) {
  const geometries = new Set(),
    mats = new Set();
  group.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) mats.add(o.material);
  });
  for (const item of geometries) item.dispose();
  for (const item of mats) item.dispose();
  group.clear();
}
function baseDot(group, point, scale, tint, order, y = 6) {
  const dot = new T.Mesh(
    new T.CircleGeometry(scale, 24),
    new T.MeshBasicMaterial({
      color: tint,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
    }),
  );
  dot.rotation.x = -PI / 2;
  dot.position.copy(v(point, y));
  dot.renderOrder = order;
  group.add(dot);
  return dot;
}
function ball(group, tint, order, size = 13) {
  const obj = new T.Mesh(
    new T.SphereGeometry(size, 16, 10),
    new T.MeshBasicMaterial({
      color: tint,
      depthTest: false,
      depthWrite: false,
    }),
  );
  obj.renderOrder = order;
  group.add(obj);
  return obj;
}
function highlight(study, i, group, p) {
  const { net, mode, rows, limit, alt, current } = study;
  const legs = routes(study, i);
  if (mode === "radius") {
    const centre = net.xy[current.site];
    const curve = [];
    const ring = meshBuilder();
    for (let j = 0; j <= 260; j++) {
      const phi = (j * PI) / 130;
      const pt = [centre[0] + limit * cos(phi), centre[1] + limit * sin(phi)];
      if (
        curve.length &&
        pt.every((v) => abs(v) < radius) &&
        curve.at(-1).every((v) => abs(v) < radius)
      )
        ring.street(curve.at(-1), pt, 4.8, 3, color(p.before));
      curve.push(pt);
    }
    group.add(ring.mesh(true, 1));
  }
  for (const r of rows) {
    const at = net.xy[r.node];
    const tint = r.first !== r.last ? p.lost : r.last ? p.on : p.off;
    baseDot(group, at, r.i === i ? 24 : 13.7, "#f7fcfd", 2);
    baseDot(group, at, r.i === i ? 17 : 10.2, r.i === i ? p.start : tint, 3);
  }
  if (study.mode === "closed") {
    const seg = net.segments[study.alt.skip];
    const [x, y] = seg.centre;
    group.add(pathMesh([net.xy[seg.a], net.xy[seg.b]], "#d94e32", 16, 0, 10));
    for (const sign of [-1, 1])
      group.add(
        pathMesh(
          [
            [x - 16, y + 16 * sign],
            [x + 16, y - 16 * sign],
          ],
          "#dd4028",
          10,
          0,
          11,
        ),
      );
  }
  // These lines are overlays, intentionally readable over opaque rooftops.
  group.add(
    pathMesh(legs.a, p.before, 12.3, 17, 4),
    pathMesh(legs.b, "#f6fff7", 13, 0, 5),
    pathMesh(legs.b, p.line, 9.3, 0, 6),
  );
  const ends = new Set([current.site, alt.site]);
  for (const index of ends) {
    baseDot(group, net.xy[index], 22, "#fbfffe", 7);
    baseDot(group, net.xy[index], 15.3, p.line, 8);
  }
  const movers = [
    ["a", p.before],
    ["b", p.line],
  ].map(([letter, tint], j) => {
    const outside = ball(group, "#fff", 12 + j * 2, 14.5),
      inside = ball(group, tint, 13 + j * 2, 10.3);
    return { letter, outside, inside };
  });
  const maxDistance = Math.max(rows[i].a, rows[i].b);
  return (progress) => {
    for (const item of movers) {
      const xy = positionAt(legs[item.letter], maxDistance * progress);
      for (const obj of [item.outside, item.inside]) {
        obj.position.copy(v(xy, 10));
        obj.visible = progress > 0.001 && progress < 0.999;
      }
    }
  };
}

export function streets3D(canvas, onLabel, onPick) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    base = new T.Group(),
    overlay = new T.Group();
  scene.add(base, overlay);
  const camera = new T.PerspectiveCamera(37, 1, 3, 17000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableRotate = true;
  controls.rotateSpeed = 0.66;
  controls.zoomSpeed = 0.94;
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.minPolarAngle = 0.076;
  controls.maxPolarAngle = 1.24;
  controls.enableDamping = false;
  const home = new T.Vector3(0.177, 0.934, 0.67).normalize();
  let width = 0,
    height = 0,
    distance = 1800,
    stageKey = null,
    current = null,
    selected = null,
    progress = 1,
    move = () => {},
    active = true,
    raf = 0,
    disposed = false,
    hitPoints = [],
    down = null;
  function project(pt) {
    const u = v(pt, 7).project(camera);
    return [((u.x + 1) * width) / 2, ((1 - u.y) * height) / 2];
  }
  let initialFrame = true;
  function showFrame() {
    renderer.render(scene, camera);
    if (!initialFrame) return;
    initialFrame = false;
    requestAnimationFrame(() => {
      if (!disposed) canvas.dataset.painted = "true";
    });
  }
  function draw() {
    raf = 0;
    if (disposed || !active || !current || !width || document.hidden) return;
    move(progress);
    showFrame();
    const { net, current: anchor, alt } = current;
    const origin = project(net.xy[current.rows[selected].node]);
    const first = project(net.xy[anchor.site]);
    const second = anchor.site === alt.site ? null : project(net.xy[alt.site]);
    onLabel(origin, first, second, width, height);
    hitPoints = current.rows.map((r) => project(net.xy[r.node]));
  }
  function queue() {
    if (!raf && !disposed && active && !document.hidden)
      raf = requestAnimationFrame(draw);
  }
  function center() {
    controls.target.set(0, 0, 62);
    camera.position.copy(home).multiplyScalar(distance).add(controls.target);
    controls.update();
    queue();
  }
  function measure() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const initial = width === 0;
    const previous = initial
      ? 1
      : camera.position.distanceTo(controls.target) / distance;
    const ray = initial
      ? home.clone()
      : camera.position.clone().sub(controls.target).normalize();
    width = w;
    height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const tan = Math.tan((camera.fov * PI) / 360);
    const right = new T.Vector3().crossVectors(camera.up, home).normalize(),
      up = new T.Vector3().crossVectors(home, right);
    distance = 0;
    for (const x of [-600, 600])
      for (const z of [-600, 600])
        for (const y of [0, 35]) {
          const corner = new T.Vector3(x, y, z);
          distance = max(
            distance,
            corner.dot(home) +
              max(
                abs(corner.dot(up)) / tan,
                abs(corner.dot(right)) / (tan * camera.aspect),
              ),
          );
        }
    distance *= 0.985;
    controls.minDistance = distance * 0.224;
    controls.maxDistance = distance * 1.37;
    camera.position
      .copy(controls.target)
      .addScaledVector(ray, distance * previous);
    controls.update();
    queue();
  }
  function changed() {
    const offset = controls.target.clone();
    controls.target.x = max(-570, min(570, controls.target.x));
    controls.target.z = max(-570, min(570, controls.target.z));
    controls.target.y = 0;
    camera.position.add(controls.target.clone().sub(offset));
    queue();
  }
  function control(command) {
    if (command === "reset") {
      center();
      return;
    }
    const diff = camera.position.clone().sub(controls.target);
    const spherical = new T.Spherical().setFromVector3(diff);
    if (command === "in" || command === "out")
      spherical.radius *= command === "in" ? 0.782 : 1.279;
    if (command === "left" || command === "right")
      spherical.theta += command === "left" ? 0.183 : -0.183;
    if (command === "up" || command === "down")
      spherical.phi += command === "up" ? 0.112 : -0.112;
    if (command === "above") spherical.set(distance * 0.83, 0.09, 0);
    camera.position
      .copy(controls.target)
      .add(new T.Vector3().setFromSpherical(spherical));
    controls.update();
    queue();
  }
  function set(study, i, dark) {
    const paletteInfo = palette(dark),
      key = study.id + String(dark);
    if (stageKey !== key) {
      zero(base);
      base.add(neighbourhood(study.net, paletteInfo));
      if (!current || study.id !== current.id) center();
      stageKey = key;
    }
    current = study;
    selected = i;
    zero(overlay);
    move = highlight(study, i, overlay, paletteInfo);
    queue();
  }
  function begin(e) {
    if (!e.isPrimary || e.button !== 0) {
      down = null;
      return;
    }
    down = [e.clientX, e.clientY];
  }
  function cancel() {
    down = null;
  }
  function end(e) {
    if (!down || hypot(down[0] - e.clientX, down[1] - e.clientY) > 5) {
      down = null;
      return;
    }
    down = null;
    const box = canvas.getBoundingClientRect(),
      x = e.clientX - box.left,
      y = e.clientY - box.top;
    let nearest = e.pointerType === "touch" ? 22 : 14,
      index = -1;
    hitPoints.forEach(([u, w], i) => {
      const d = hypot(u - x, w - y);
      if (d < nearest) {
        nearest = d;
        index = i;
      }
    });
    if (index >= 0) onPick(index);
  }
  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  controls.addEventListener("change", changed);
  canvas.addEventListener("pointerdown", begin);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerup", end);
  measure();
  center();
  return {
    set,
    control,
    active: (on) => {
      active = on;
      if (active) {
        measure();
        queue();
      }
    },
    at: (t) => {
      progress = t;
      queue();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.removeEventListener("change", changed);
      controls.dispose();
      canvas.removeEventListener("pointerdown", begin);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerup", end);
      zero(base);
      zero(overlay);
      renderer.dispose();
    },
  };
}
