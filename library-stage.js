import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ownership, side, total } from "./library-model.js";

const palette = {
  light: {
    base: 0xc7dce1,
    edge: 0x52717e,
    out: [0xb7cfd6, 0x547689],
    first: [0x69d6bf, 0x047164],
    new: [0xffce76, 0xe05c12],
    both: [0xb9a3fd, 0x6954ae],
  },
  dark: {
    base: 0x1f3847,
    edge: 0x8cacbd,
    out: [0x3d6378, 0x78a8be],
    first: [0x116c7d, 0x56ebba],
    new: [0xbb571a, 0xffd25d],
    both: [0x7861ba, 0xc2b2fa],
  },
};
const radians = Math.PI / 180;
const yOf = (i) => Math.floor(i / side),
  xOf = (i) => i % side;
function cellColor(p, status, r) {
  return new T.Color(p[status][0]).lerp(new T.Color(p[status][1]), r);
}
const find = (root, selector) => root.querySelector(selector);
function mousePoint(el, e) {
  const box = el.getBoundingClientRect();
  return [
    (e.clientX - box.left) / box.width,
    (e.clientY - box.top) / box.height,
  ];
}
function makeStop(color, owner, group) {
  const pole = new T.Group(),
    model = new T.Group();
  const boxes = new Map();
  function paint(hex) {
    if (!boxes.has(hex))
      boxes.set(
        hex,
        new T.MeshStandardMaterial({ color: hex, roughness: 0.74 }),
      );
    return boxes.get(hex);
  }
  const cube = new T.BoxGeometry();
  function shape(parent, x, y, z, w, h, d, hex) {
    const block = new T.Mesh(cube, paint(hex));
    block.position.set(x, y, z);
    block.scale.set(w, h, d);
    block.castShadow = true;
    block.receiveShadow = true;
    parent.add(block);
    return block;
  }
  const night = 0x153145,
    cream = 0xfff9ec;
  shape(model, 0, 0.31, 0, 0.96, 0.34, 0.52, color);
  shape(model, -0.159, 0.64, 0, 0.66, 0.36, 0.52, cream);
  shape(model, -0.159, 0.85, 0, 0.7, 0.08, 0.6, color);
  shape(model, 0.305, 0.59, 0, 0.29, 0.24, 0.495, night);
  shape(model, 0.305, 0.73, 0, 0.32, 0.057, 0.552, cream);
  shape(model, 0.45, 0.34, 0, 0.092, 0.09, 0.48, cream);
  const wheel = new T.CylinderGeometry(0.135, 0.135, 0.65, 16);
  for (const x of [-0.3, 0.3]) {
    const m = new T.Mesh(wheel, paint(night));
    m.position.set(x, 0.151, 0);
    m.rotation.x = Math.PI / 2;
    m.castShadow = true;
    model.add(m);
    for (const z of [-0.33, 0.33])
      shape(model, x, 0.15, z, 0.105, 0.106, 0.03, cream);
  }
  for (const z of [-0.268, 0.268]) {
    shape(model, -0.167, 0.62, z, 0.54, 0.25, 0.02, night);
    for (let i = 0; i < 5; i++)
      shape(
        model,
        -0.378 + 0.101 * i,
        0.603,
        z * 1.064,
        0.06,
        0.137 + (i % 3) * 0.022,
        0.02,
        i % 2 ? color : cream,
      );
  }
  model.scale.setScalar(1.08);
  const mast = shape(pole, 0, 0.9, 0, 0.047, 1.8, 0.047, color);
  const dot = new T.Mesh(new T.SphereGeometry(0.108, 12, 8), paint(color));
  pole.add(dot);
  pole.add(model);
  group.add(pole);
  function set(point, top) {
    pole.visible = !!point;
    if (!point) return;
    pole.position.copy(point);
    const h = top - point.y;
    mast.position.y = h * 0.5;
    mast.scale.y = h;
    dot.position.y = h;
  }
  return { set, pole, owner, model };
}

function webScene(host, canvas, ask) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(0, 0);
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 320);
  const scene = new T.Scene();
  const area = new T.Group();
  scene.add(area);
  const hemi = new T.HemisphereLight(0xf7ffff, 0xbed3de, 1.9);
  scene.add(hemi);
  const key = new T.DirectionalLight(0xfff4dc, 2.15);
  key.position.set(-15, 28, 11);
  scene.add(key);
  const rim = new T.DirectionalLight(0xaddfff, 0.69);
  rim.position.set(4, 8, -21);
  scene.add(rim);
  const rich = matchMedia("(min-width:700px)").matches;
  if (rich) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -19,
      right: 19,
      top: 19,
      bottom: -19,
      near: 2,
      far: 70,
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.00032;
    key.shadow.normalBias = 0.019;
  }
  const geom = new T.BoxGeometry(1, 1, 1);
  const base = new T.Mesh(geom, new T.MeshStandardMaterial({ roughness: 0.9 }));
  base.receiveShadow = true;
  area.add(base);
  function instances() {
    const m = new T.InstancedMesh(
      geom,
      new T.MeshStandardMaterial({ roughness: 0.83 }),
      total,
    );
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    area.add(m);
    return m;
  }
  const blocks = instances(),
    tiles = instances();
  const markerA = makeStop(0x008974, "A", area),
    markerB = makeStop(0xfa8427, "B", area);
  const marks = [markerA, markerB];
  const rings = marks.map((m, i) => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.986, 1, 160),
      new T.MeshBasicMaterial({
        color: i ? 0xd86814 : 0x00665b,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.87,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    area.add(ring);
    return ring;
  });
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.maxPolarAngle = 75 * radians;
  controls.minPolarAngle = 12 * radians;
  controls.zoomSpeed = 0.87;
  controls.rotateSpeed = 0.69;
  controls.mouseButtons.RIGHT = null;
  controls.touches.TWO = T.TOUCH.DOLLY_PAN;
  controls.target.set(0, 0.18, 0);
  const hit = new T.Raycaster(),
    pin = new T.Vector3(),
    pointer = new T.Vector2();
  const node = new T.Object3D();
  const from = new Float32Array(total),
    heights = new Float32Array(total),
    target = new Float32Array(total);
  const positions = [];
  const tagA = find(host, ".pinA"),
    tagB = find(host, ".pinB");
  let info = null,
    busy = false,
    time0 = 0,
    visible = true,
    paused = false,
    disposed = false,
    scaleX = 1,
    raf = 0,
    distance = 0;
  // Fit a single camera to the full historical range. The framing stays
  // constant while years or stop choices change.
  const direction = new T.Vector3(0.46, 1.04, 1.03).normalize();
  const right = new T.Vector3().crossVectors(camera.up, direction).normalize();
  const up = new T.Vector3().crossVectors(direction, right).normalize();
  function fit(ratio, h) {
    if (!info) return 50;
    const f = Math.tan((camera.fov * radians) / 2);
    const point = new T.Vector3();
    let best = 29;
    function edge(x, y, z, marker = false) {
      point.set(x, y, z).sub(controls.target);
      const vertical = point.dot(up);
      const pad = marker && vertical > 0 ? Math.max(0.59, 0.94 - 58 / h) : 0.92;
      best = Math.max(
        best,
        point.dot(direction) +
          Math.max(
            Math.abs(vertical) / (pad * f),
            Math.abs(point.dot(right)) / (ratio * 0.89 * f),
          ),
      );
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) edge(x * 10.63 * scaleX, -0.4, z * 10.63);
    const g = info.g;
    for (const k of g.valid) {
      const q = positions[k],
        peak = Math.max(...g.frames.map((v) => v.weights[k]));
      edge(q.x, 0.15 + 4.85 * Math.sqrt(peak / g.peak), q.z);
      if (peak > 0)
        edge(q.x, 1.65 + 4.85 * Math.sqrt(peak / g.peak), q.z, true);
    }
    return best;
  }
  function layCamera(reset = false) {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const ratio = w / h,
      oldDist = distance,
      offset = camera.position.clone().sub(controls.target);
    distance = fit(ratio, h);
    camera.aspect = ratio;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, rich ? 1.85 : 2.15));
    renderer.setSize(w, h, false);
    controls.minDistance = 15;
    controls.maxDistance = Math.max(75, distance * 1.6);
    if (reset || !oldDist) offset.copy(direction).multiplyScalar(distance);
    else offset.multiplyScalar(distance / oldDist);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  function setMatrices() {
    const { g, v } = info;
    for (const [j, k] of g.valid.entries()) {
      const { x, z } = positions[k];
      const height = heights[k];
      node.scale.set(0.843 * scaleX, height, 0.843);
      node.position.set(x, height / 2 + 0.07, z);
      node.updateMatrix();
      blocks.setMatrixAt(j, node.matrix);
    }
    blocks.instanceMatrix.needsUpdate = true;
    blocks.boundingSphere = null;
    for (const [i, k] of [v.a, v.b].entries()) {
      let tip = null;
      if (k !== null) tip = positions[k].clone().setY(heights[k] + 0.075);
      marks[i].set(tip, k === null ? 0 : tip.y + 1.92);
    }
    if (rich) renderer.shadowMap.needsUpdate = true;
  }
  function label(el, k, offset) {
    el.hidden = k === null;
    if (el.hidden) return;
    pin
      .copy(positions[k])
      .setY(heights[k] + 2.06)
      .project(camera);
    const x = ((pin.x + 1) * host.clientWidth) / 2,
      y = ((1 - pin.y) * host.clientHeight) / 2;
    el.hidden =
      pin.z > 1 ||
      x < 0 ||
      x > host.clientWidth ||
      y > host.clientHeight ||
      y < -22;
    if (el.hidden) return;
    el.style.left =
      Math.max(17, Math.min(host.clientWidth - 17, x + offset)) + "px";
    el.style.top = Math.max(28, y) + "px";
  }
  function draw(t) {
    raf = 0;
    if (!info || disposed || !visible || paused) return;
    if (busy) {
      const q = Math.min(1, Math.max(0, (t - time0) / 480)),
        z = q * q * (3 - 2 * q);
      for (const i of info.g.valid)
        heights[i] = from[i] + (target[i] - from[i]) * z;
      setMatrices();
      busy = q < 1;
    }
    renderer.render(scene, camera);
    canvas.dataset.drawn = "1";
    canvas.dataset.city = info.g.id;
    label(tagA, info.v.a, 0);
    label(tagB, info.v.b, 0);
    if (!tagA.hidden && !tagB.hidden) {
      const a = tagA.getBoundingClientRect(),
        b = tagB.getBoundingClientRect();
      if (Math.abs(a.left - b.left) < 28 && Math.abs(a.top - b.top) < 29) {
        label(tagA, info.v.a, -15);
        label(tagB, info.v.b, 15);
      }
    }
    if (busy) schedule();
  }
  function schedule() {
    if (!raf && !disposed && visible && !paused)
      raf = requestAnimationFrame(draw);
  }
  controls.addEventListener("change", schedule);
  const resize = new ResizeObserver(() => {
    if (visible) {
      layCamera();
      schedule();
    }
  });
  resize.observe(host);
  function render(g, v, dark, animate) {
    const same = info?.g === g;
    const switching = same && info?.v.index !== v.index;
    const p = dark ? palette.dark : palette.light;
    info = { g, v };
    scaleX = g.stepX / g.stepY;
    base.material.color.setHex(p.base);
    base.scale.set((side + 0.18) * scaleX, 0.33, side + 0.18);
    base.position.y = -0.19;
    hemi.intensity = dark ? 1.2 : 1.82;
    key.intensity = dark ? 1.55 : 1.94;
    tiles.count = blocks.count = g.valid.length;
    const w = g.frames[v.index].weights;
    for (const [j, k] of g.valid.entries()) {
      const x = (xOf(k) - 10) * scaleX,
        z = yOf(k) - 10;
      positions[k] = new T.Vector3(x, 0, z);
      const fraction = Math.sqrt(w[k] / g.peak);
      const state = ownership(g, k, v),
        color = cellColor(p, state, fraction);
      blocks.setColorAt(j, color);
      tiles.setColorAt(j, color.clone().lerp(base.material.color, 0.45));
      node.scale.set(0.98 * scaleX, 0.086, 0.98);
      node.position.set(x, 0.026, z);
      node.updateMatrix();
      tiles.setMatrixAt(j, node.matrix);
      from[k] = heights[k];
      target[k] = 0.041 + 4.85 * fraction;
    }
    tiles.boundingSphere = null;
    tiles.instanceMatrix.needsUpdate = true;
    blocks.instanceColor.needsUpdate = tiles.instanceColor.needsUpdate = true;
    for (const [i, k] of [v.a, v.b].entries()) {
      const ring = rings[i];
      ring.visible = k !== null;
      if (k === null) continue;
      ring.position.copy(positions[k]).setY(0.099);
      ring.scale.setScalar(v.radius / g.stepY);
    }
    if (!same) layCamera(true);
    busy = switching && animate && !paused;
    if (!busy) heights.set(target);
    time0 = performance.now();
    setMatrices();
    schedule();
  }
  const pointers = new Set();
  let down = null;
  canvas.addEventListener("pointerdown", (e) => {
    pointers.add(e.pointerId);
    down = pointers.size === 1 && e.button === 0 ? e : null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      down &&
      Math.hypot(down.clientX - e.clientX, down.clientY - e.clientY) > 5
    )
      down = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    down = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    pointers.delete(e.pointerId);
    if (
      !info ||
      !down ||
      down.pointerId !== e.pointerId ||
      disposed ||
      Math.hypot(down.clientX - e.clientX, down.clientY - e.clientY) > 5
    )
      return;
    down = null;
    const [u, v] = mousePoint(canvas, e);
    pointer.set(2 * u - 1, 1 - 2 * v);
    hit.setFromCamera(pointer, camera);
    const match = hit.intersectObjects([blocks, tiles], false)[0];
    if (match?.instanceId !== undefined) ask(info.g.valid[match.instanceId]);
  });
  function adjust(key) {
    if (key === "reset") {
      layCamera(true);
      schedule();
      return;
    }
    const v = new T.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    if (key === "in" || key === "out") v.radius *= key === "in" ? 0.8 : 1.25;
    if (key === "left" || key === "right")
      v.theta += key === "left" ? 0.24 : -0.24;
    if (key === "up" || key === "down") v.phi += key === "down" ? 0.2 : -0.2;
    camera.position.setFromSpherical(v).add(controls.target);
    controls.update();
    schedule();
  }
  function active(value) {
    visible = value;
    controls.enabled = value;
    if (!value) {
      tagA.hidden = tagB.hidden = true;
    } else {
      layCamera();
      schedule();
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    controls.dispose();
    const all = new Set();
    area.traverse((obj) => {
      if (obj.isInstancedMesh) all.add(obj);
      if (obj.geometry) all.add(obj.geometry);
      if (obj.material) all.add(obj.material);
    });
    all.forEach((x) => x.dispose());
    key.shadow.dispose();
    renderer.dispose();
  }
  return {
    render,
    active,
    adjust,
    dispose,
    suspend: (n) => {
      paused = n;
      if (!paused) schedule();
    },
  };
}

function flatScene(host, canvas, ask) {
  const ctx = canvas.getContext("2d");
  let state = null,
    w = 0,
    h = 0,
    cw = 0,
    ch = 0,
    ox = 0,
    oy = 0;
  function draw() {
    if (!state || canvas.hidden) return;
    const { g, v, dark } = state;
    w = host.clientWidth;
    h = host.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2.3);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const p = dark ? palette.dark : palette.light;
    const aspect = g.stepX / g.stepY;
    ch = Math.min((h - 28) / side, (w - 31) / (side * aspect));
    cw = ch * aspect;
    ox = (w - side * cw) / 2 + 4;
    oy = (h - side * ch) / 2 + 5;
    ctx.fillStyle = dark ? "#aac6d6" : "#436377";
    ctx.font = "600 " + Math.min(11, Math.max(8, cw * 0.77)) + "px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < side; i++) {
      if (cw < 10 && i % 2) continue;
      ctx.fillText(String.fromCharCode(65 + i), ox + (i + 0.5) * cw, oy - 8);
      ctx.fillText("" + (i + 1), ox - 10, oy + (i + 0.5) * ch);
    }
    const weights = g.frames[v.index].weights;
    for (const k of g.valid) {
      const fraction = Math.sqrt(weights[k] / g.peak);
      ctx.fillStyle =
        "#" + cellColor(p, ownership(g, k, v), fraction).getHexString();
      ctx.fillRect(
        ox + xOf(k) * cw + 0.34,
        oy + yOf(k) * ch + 0.34,
        cw - 0.68,
        ch - 0.68,
      );
    }
    for (const [i, k] of [v.a, v.b].entries()) {
      if (k === null) continue;
      const x = ox + (xOf(k) + 0.5) * cw,
        y = oy + (yOf(k) + 0.5) * ch;
      const color = i === 0 ? "#00584e" : "#a03708";
      ctx.beginPath();
      ctx.arc(x, y, (ch * v.radius) / g.stepY, 0, 2 * Math.PI);
      ctx.strokeStyle = "#ffffffc7";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    for (const [i, k] of [v.a, v.b].entries()) {
      if (k === null) continue;
      const x = ox + (xOf(k) + 0.5) * cw,
        y = oy + (yOf(k) + 0.5) * ch;
      ctx.beginPath();
      ctx.arc(x, y, Math.min(11, Math.max(6, cw * 0.54)), 0, 2 * Math.PI);
      ctx.fillStyle = i ? "#a03708" : "#00584e";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font =
        "bold " + Math.min(12, Math.max(8.5, cw * 0.7)) + "px system-ui";
      ctx.fillStyle = "#fff";
      ctx.fillText(i ? "B" : "A", x, y);
    }
    canvas.dataset.drawn = "1";
    canvas.dataset.city = state.g.id;
  }
  let down;
  canvas.addEventListener(
    "pointerdown",
    (e) => (down = e.button === 0 && e.isPrimary ? e : null),
  );
  canvas.addEventListener("pointercancel", () => (down = null));
  canvas.addEventListener("pointerup", (e) => {
    if (
      down?.pointerId !== e.pointerId ||
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6
    )
      return;
    down = null;
    const [u, v] = mousePoint(canvas, e);
    const x = Math.floor((u * w - ox) / cw),
      y = Math.floor((v * h - oy) / ch);
    if (x >= 0 && y >= 0 && x < side && y < side) ask(y * side + x);
  });
  const observer = new ResizeObserver(draw);
  observer.observe(host);
  return {
    render(g, v, dark) {
      state = { g, v, dark };
      draw();
    },
    dispose() {
      observer.disconnect();
    },
  };
}
export function libraryViewer(root, ask, unavailable) {
  const canvas = find(root, "#columns"),
    floor = find(root, "#topdown");
  const flat = flatScene(root, floor, ask);
  let stage = null,
    active = true,
    released = false;
  const init = () => {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        stage = webScene(root, canvas, ask);
    } catch {
      stage = null;
    }
  };
  function fallback() {
    stage?.dispose();
    stage = null;
    delete canvas.dataset.drawn;
    for (const marker of root.querySelectorAll(".pin")) marker.hidden = true;
    if (!released) unavailable();
  }
  init();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (!released) {
      init();
      stage?.suspend(!active);
      unavailable();
    }
  });
  const observer = new IntersectionObserver((es) => {
    active = es[0].isIntersecting;
    stage?.suspend(!active || document.hidden);
  });
  observer.observe(root);
  document.addEventListener("visibilitychange", () =>
    stage?.suspend(!active || document.hidden),
  );
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      released = true;
      observer.disconnect();
      stage?.dispose();
      flat.dispose();
    }
  });
  return {
    has3d: () => !!stage,
    adjust: (name) => stage?.adjust(name),
    draw(g, v, dark, animate, two) {
      const show = !!stage && !two;
      canvas.hidden = !show;
      floor.hidden = show;
      root.classList.toggle("planView", !show);
      stage?.active(show);
      if (!show) flat.render(g, v, dark);
      else
        try {
          stage.render(g, v, dark, animate);
        } catch {
          fallback();
        }
    },
  };
}
