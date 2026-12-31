import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { construct } from "./moc-fair-stage.js";
import { vec } from "./moc-fair-objects.js";
const rois = {
  wide: [0, 0.993, -0.16, 6.25, 1.919, 3.644, 0.185, 0.548],
  photo: [-4.17, 1.25, -0.19, 1.995, 1.425, 1.98, -0.307, 0.43],
  clock: [0, 1.47, -1.53, 2, 1.89, 1.44, 0.22, 0.255],
  power: [4.15, 1.731, -0.187, 2.04, 1.734, 1.77, 0.269, 0.39],
  record: [0.03, 1.02, 1.938, 2.32, 0.896, 1.303, 0.112, 0.554],
};
const { min, max, tan, sin, cos, PI } = Math;
function cameraFit(which, a, fov) {
  const [x, y, z, dx, dy, dz, angle, beta] = rois[which] || rois.wide;
  const forward = vec(
    sin(angle) * cos(beta),
    sin(beta),
    cos(angle) * cos(beta),
  );
  const target = vec(x, y, z);
  const right = vec(cos(angle), 0, -sin(angle));
  const up = vec().crossVectors(forward, right);
  const p = tan((fov * PI) / 360);
  let d = 0;
  for (const i of [dx, -dx])
    for (const j of [dy, -dy])
      for (const k of [dz, -dz]) {
        if (which === "wide" && j > 0 && k > 0) continue;
        const b = vec(i, j, k);
        const horizontal = Math.abs(b.dot(right)) / (p * a * 0.971);
        const height = Math.abs(b.dot(up)) / (p * 0.967);
        d = max(d, b.dot(forward) + max(horizontal, height));
      }
  if (which === "wide") {
    for (const [i, j, k] of [
      [-6.4, 3.0, -1.4],
      [6.12, 3.79, -1.61],
      [0, 3.4, -1.7],
      [4, 0.5, 2.4],
    ]) {
      const b = vec(i, j, k).sub(target);
      d = max(
        d,
        b.dot(forward) +
          max(
            Math.abs(b.dot(right)) / (p * a * 0.974),
            Math.abs(b.dot(up)) / (p * 0.957),
          ),
      );
    }
  }
  if (which === "wide" && a < 1.78) d *= 1.048;
  return { target, position: target.clone().addScaledVector(forward, d) };
}
export function createStudio(canvas, select) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.07, 128);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.rotateSpeed = 0.711;
  controls.zoomSpeed = 0.803;
  controls.panSpeed = 0.598;
  controls.minDistance = 3.25;
  controls.maxDistance = 59;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = PI * 0.472;
  const key = new T.DirectionalLight(0xfff2de, 2.27);
  key.position.set(-5.9, 11.4, 6.978);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -10,
    right: 10,
    bottom: -9,
    top: 9,
    near: 0.1,
    far: 34,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.016;
  key.shadow.bias = -0.00022;
  key.shadow.radius = 2.62;
  const fill = new T.HemisphereLight(0xfdffff, 0xb1c1d9, 1.978);
  const back = new T.DirectionalLight(0xa0d9ff, 1.017);
  back.position.set(3, 4, -7.56);
  scene.add(key, fill, back);
  const light = new T.PointLight(0x61efd1, 0, 9);
  light.position.set(0, 2, 1.2);
  scene.add(light);
  let alive = true,
    showing = true,
    t = 0,
    raf = 0,
    previous = 0,
    animated = false;
  let id = "",
    item = null,
    focus = "wide",
    width = 0,
    height = 0,
    first = true;
  let flight = null;
  function request() {
    if (!raf && showing && alive && !document.hidden)
      raf = requestAnimationFrame(paint);
  }
  function go(spec, instant) {
    const aim = cameraFit(spec, camera.aspect, camera.fov);
    if (
      instant ||
      !animated ||
      !showing ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      controls.target.copy(aim.target);
      camera.position.copy(aim.position);
      flight = null;
      controls.update();
    } else {
      flight = {
        from: camera.position.clone(),
        start: performance.now(),
        to: aim.position,
        a: controls.target.clone(),
        b: aim.target,
      };
    }
    request();
  }
  function refresh() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(min(1.85, devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      go(focus, true);
    }
    return true;
  }
  function paint(now) {
    raf = 0;
    if (!alive || !showing || !item || document.hidden || !refresh()) return;
    if (animated && previous) t += max(0, min(0.075, (now - previous) / 1000));
    previous = now;
    if (flight) {
      const d = min(1, max(0, (now - flight.start) / 540));
      const step = d * d * (3 - 2 * d);
      controls.target.lerpVectors(flight.a, flight.b, step);
      camera.position.lerpVectors(flight.from, flight.to, step);
      controls.update();
      if (d === 1) flight = null;
    }
    item.tick(t || 0.358);
    renderer.render(scene, camera);
    if (first) {
      canvas.dataset.painted = "true";
      first = false;
    }
    if (animated || flight) request();
  }
  function place(model, opt) {
    const s = model.s;
    const seq = [s.f.city, !!opt.dark].join("/");
    const reset = seq !== id;
    const same = focus === s.config.focus;
    focus = s.config.focus;
    if (reset) {
      item?.dispose();
      item = null;
      id = "";
      item = construct(scene, s, opt.dark);
      id = seq;
      first = true;
      canvas.dataset.city = s.f.city;
      key.intensity = opt.dark ? 1.67 : 2.095;
      fill.intensity = opt.dark ? 1.365 : 1.857;
      back.intensity = opt.dark ? 1.815 : 0.811;
      light.intensity = opt.dark ? 3 : 0;
      t = 0.358;
      previous = 0;
    }
    animated = opt.motion;
    item.set(model, opt.lang);
    renderer.shadowMap.needsUpdate = true;
    refresh();
    if (reset || !same || (!animated && flight)) go(focus, reset);
    canvas.dataset.focus = focus;
    request();
  }
  const halt = () => (flight = null);
  function control(v) {
    halt();
    if (v === "fit" || v === "reset") {
      go(v === "fit" ? "wide" : focus, true);
      return;
    }
    const a = new T.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    if (v === "left") a.theta += 0.18;
    if (v === "right") a.theta -= 0.18;
    if (v === "up") a.phi -= 0.14;
    if (v === "down") a.phi += 0.14;
    if (v === "in") a.radius *= 0.84;
    if (v === "out") a.radius /= 0.84;
    camera.position.copy(controls.target).add(vec().setFromSpherical(a));
    controls.update();
    request();
  }
  controls.addEventListener("start", halt);
  controls.addEventListener("change", request);
  let pointer = null;
  const fingers = new Set();
  const start = (e) => {
    fingers.add(e.pointerId);
    pointer =
      e.button === 0 && fingers.size === 1 ? [e.clientX, e.clientY] : null;
  };
  const drag = (e) => {
    if (
      pointer &&
      Math.hypot(pointer[0] - e.clientX, pointer[1] - e.clientY) > 4
    )
      pointer = null;
  };
  const cancel = (e) => {
    fingers.delete(e.pointerId);
    pointer = null;
  };
  const end = (e) => {
    const click = pointer;
    cancel(e);
    if (!click || !item || fingers.size || !showing) return;
    const b = canvas.getBoundingClientRect(),
      x = (2 * (e.clientX - b.left)) / b.width - 1,
      y = 1 - (2 * (e.clientY - b.top)) / b.height;
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const hit = ray
      .intersectObjects(item.root.children, true)
      .find((h) => h.object.visible && h.point.y > 0.025);
    if (!hit) return;
    const p = hit.point;
    const chosen =
      p.x < -2.07
        ? "photo"
        : p.x > 2.07
          ? "power"
          : p.z > 0.83
            ? "record"
            : "clock";
    select(chosen === focus ? "wide" : chosen);
  };
  const shortcuts = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const v = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      0: "reset",
      "+": "in",
      "=": "in",
      "-": "out",
    }[e.key];
    if (v) {
      e.preventDefault();
      control(v);
    }
  };
  const handlers = {
    pointerdown: start,
    pointermove: drag,
    pointerup: end,
    pointercancel: cancel,
    lostpointercapture: cancel,
    keydown: shortcuts,
  };
  for (const [name, fn] of Object.entries(handlers))
    canvas.addEventListener(name, fn);
  const resize = new ResizeObserver(request);
  resize.observe(canvas);
  const wake = () => {
    previous = 0;
    request();
  };
  document.addEventListener("visibilitychange", wake);
  return {
    place,
    control,
    active(on) {
      showing = !!on;
      previous = 0;
      controls.enabled = showing;
      if (on) request();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      controls.dispose();
      resize.disconnect();
      document.removeEventListener("visibilitychange", wake);
      for (const [name, fn] of Object.entries(handlers))
        canvas.removeEventListener(name, fn);
      item?.dispose();
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
