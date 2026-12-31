import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { terrain, frame, sight, scaleFor } from "./festival-mesh.js";
import { beacons } from "./festival-beacons.js";
import { mid, width, clamp, has } from "./festival-surface.js";

const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rad = Math.PI / 180;
function clean(o) {
  o?.traverse((node) => {
    node.geometry?.dispose();
    node.material?.dispose();
  });
  o?.removeFromParent();
}
export function createViewer(canvas, cb) {
  const scene = new T.Scene();
  const web = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const camera = new T.PerspectiveCamera(41, 1, 0.02, 810);
  const orbit = new OrbitControls(camera, canvas);
  orbit.screenSpacePanning = false;
  orbit.enableDamping = false;
  orbit.enableZoom = false;
  orbit.rotateSpeed = 0.63;
  orbit.panSpeed = 0.81;
  orbit.minDistance = 8;
  orbit.maxDistance = 380;
  orbit.minPolarAngle = 0.018;
  orbit.maxPolarAngle = 1.41;
  const sun = new T.DirectionalLight(0xffefd8, 2.2);
  sun.position.set(-6, 11, -4);
  scene.add(sun, new T.HemisphereLight(0xf8ffff, 0x7b99c6, 1.8));
  let alive = true,
    raf = 0,
    t = 0,
    t0 = 0,
    animate = true,
    shown = true;
  let item = null,
    land = null,
    markers = null,
    points = null,
    through = false,
    tone = false,
    zoom = 1;
  let last = "",
    key = "",
    config = "",
    widthPx = 0,
    heightPx = 0,
    panoramic = false;
  const ray = new T.Raycaster();
  const request = () => {
    if (!raf && alive && shown && item && !document.hidden)
      raf = requestAnimationFrame(draw);
  };
  orbit.addEventListener("change", request);
  function release() {
    markers?.map.dispose();
    clean(markers?.group);
    clean(land?.model);
    markers = null;
    land = null;
  }
  function measure() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w === widthPx && h === heightPx) return true;
    widthPx = w;
    heightPx = h;
    web.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    web.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (points) reset(panoramic);
    return true;
  }
  function reset(whole = false) {
    if (!item || !points || !widthPx) return;
    panoramic = whole;
    if (through) {
      sight(camera, points.eye, points.points, camera.aspect, zoom);
      request();
      return;
    }
    camera.up.set(0, 1, 0);
    camera.fov = 41;
    camera.updateProjectionMatrix();
    const framePoints = whole
      ? [
          [0, 0],
          [0, width],
          [width, 0],
          [width, width],
        ].flatMap(([x, y]) =>
          [-1, land.dist(item.r.site.hi)].map((z) => vec(x - mid, z, y - mid)),
        )
      : [...points.points, ...points.origins];
    const cam = frame(framePoints, camera.aspect, 41, whole);
    orbit.target.copy(cam.target);
    camera.position.copy(cam.position);
    orbit.update();
    camera.updateMatrixWorld();
    request();
  }
  function position(p) {
    const at = p.clone().project(camera);
    return {
      x: ((1 + at.x) * widthPx) / 2,
      y: ((1 - at.y) * heightPx) / 2,
      inside:
        at.z < 1 && at.z >= -1 && Math.abs(at.x) < 1 && Math.abs(at.y) < 1,
    };
  }
  function draw(now) {
    raf = 0;
    if (!alive || !shown || !item || document.hidden || !measure()) return;
    if (animate && t0) t += Math.max(0, Math.min(75, now - t0)) / 1000;
    t0 = now;
    camera.updateMatrixWorld();
    markers.draw(animate ? t : 0.78, camera, heightPx);
    web.render(scene, camera);
    if (!canvas.hasAttribute("data-painted")) canvas.dataset.painted = "true";
    const signature = [
      camera.matrixWorld.elements.join(","),
      camera.aspect,
      camera.fov,
      widthPx,
      heightPx,
      config,
    ].join("/");
    if (signature !== last) {
      last = signature;
      const lamps = points.points.map((p, i) => ({
        ...position(p),
        on: has(item.masks[item.at], i),
      }));
      const seats = points.origins.map((p) =>
        position(p.clone().add(vec(0, 2.6, 0))),
      );
      cb.project?.({
        lamps,
        seats,
        where: item.hit ? position(points.end) : null,
        eye: through,
        width: widthPx,
        height: heightPx,
        all: panoramic,
      });
    }
    if (animate) request();
  }
  function show(s, opt = {}) {
    const { r, config: c } = s;
    const view = c.mode === "eye";
    const height = scaleFor(r.site, view ? "eye" : opt.scale);
    const night = !!opt.dark,
      lines = opt.lines !== false;
    const id = [r.city, night, view, height, lines].join("/");
    const rebuild = key !== id;
    const fit =
      through !== view ||
      item?.r.city !== r.city ||
      !points ||
      item?.config.x !== c.x ||
      item?.config.y !== c.y;
    if (fit) zoom = 1;
    through = view;
    item = s;
    tone = night;
    animate = !!opt.motion;
    orbit.enabled = !through;
    if (rebuild) {
      release();
      points = null;
      key = id;
      land = terrain(r.land, height, night, through, lines);
      markers = beacons(land, through, night);
      scene.add(land.model, markers.group);
      canvas.dataset.place = r.city;
      canvas.dataset.scale = String(height);
      canvas.dataset.mode = view ? "eye" : "terrain";
    }
    points = markers.sync(s);
    config = [id, c.camera, c.height, c.light, c.x, c.y].join("/");
    measure();
    if (fit || through || rebuild) reset(fit ? false : panoramic);
    request();
  }
  function control(type, n) {
    if (!points) return;
    if (type === "home" || type === "all") {
      zoom = 1;
      reset(type === "all" && !through);
      return;
    }
    const amount =
      type === "in"
        ? 0.81
        : type === "out"
          ? 1 / 0.81
          : type === "zoom"
            ? n
            : 0;
    if (amount) {
      if (through) {
        zoom = clamp(zoom / amount, 0.76, 2.35);
        reset();
        return;
      }
      const d = vec().subVectors(camera.position, orbit.target);
      camera.position.copy(orbit.target).addScaledVector(d, amount);
    } else if (!through) {
      const relative = new T.Spherical().setFromVector3(
        vec().subVectors(camera.position, orbit.target),
      );
      if (type === "up") relative.phi -= 0.126;
      if (type === "down") relative.phi += 0.126;
      if (type === "left") relative.theta += 0.156;
      if (type === "right") relative.theta -= 0.156;
      camera.position.copy(orbit.target).add(vec().setFromSpherical(relative));
    }
    if (!through) {
      panoramic = false;
      orbit.update();
      request();
    }
  }
  const fingers = new Map();
  let pinch = null,
    touchOnly = null;
  function pair() {
    const [a, b] = fingers.values();
    return a && b
      ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      : null;
  }
  function pointerDown(e) {
    if (!points) return;
    fingers.set(e.pointerId, e);
    touchOnly =
      e.button === 0 && fingers.size === 1 ? [e.clientX, e.clientY] : null;
    if (fingers.size === 2) pinch = pair();
    if (through) canvas.setPointerCapture(e.pointerId);
  }
  function pointerMove(e) {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, e);
    if (
      touchOnly &&
      Math.hypot(e.clientX - touchOnly[0], e.clientY - touchOnly[1]) > 5
    )
      touchOnly = null;
    if (pinch && fingers.size === 2) {
      const d = pair();
      if (d > 6 && pinch > 6) control("zoom", pinch / d);
      pinch = d;
    }
  }
  function end(e) {
    if (!fingers.delete(e.pointerId)) return;
    pinch = null;
    if (!touchOnly || fingers.size || !points) return;
    touchOnly = null;
    const b = canvas.getBoundingClientRect();
    const x = e.clientX - b.left,
      y = e.clientY - b.top;
    if (x < 0 || x > b.width || y < 0 || y > b.height) return;
    if (!through && cb.placing?.()) {
      ray.setFromCamera(
        new T.Vector2((x / b.width) * 2 - 1, 1 - (y / b.height) * 2),
        camera,
      );
      const hit = ray.intersectObject(land.ground, false)[0];
      if (hit)
        cb.move([Math.round(hit.point.x + mid), Math.round(hit.point.z + mid)]);
      return;
    }
    const near = points.points
      .flatMap((p, i) => {
        if (through && !has(item.masks[item.at], i)) return [];
        const r = position(p);
        return r.inside ? [{ i, d: Math.hypot(x - r.x, y - r.y) }] : [];
      })
      .sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 23) cb.light?.(near.i + 1);
  }
  function cancel(e) {
    fingers.delete(e.pointerId);
    pinch = touchOnly = null;
  }
  function scroll(e) {
    if (!points || !shown || e.ctrlKey) return;
    if (document.activeElement !== canvas && innerWidth < 740) return;
    e.preventDefault();
    const dy = e.deltaMode === 1 ? e.deltaY * 22 : e.deltaY;
    control("zoom", Math.exp(clamp(dy, -145, 145) * 0.0016));
  }
  const watch = () => {
    t0 = 0;
    request();
  };
  const resize = new ResizeObserver(request);
  resize.observe(canvas);
  document.addEventListener("visibilitychange", watch);
  const handlers = {
    pointerdown: pointerDown,
    pointermove: pointerMove,
    pointerup: end,
    pointercancel: cancel,
    lostpointercapture: cancel,
    wheel: scroll,
  };
  for (const [name, fn] of Object.entries(handlers))
    canvas.addEventListener(name, fn, { passive: false });
  return {
    show,
    control,
    active(on) {
      shown = on;
      t0 = 0;
      if (shown) {
        last = "";
        request();
      }
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      orbit.dispose();
      document.removeEventListener("visibilitychange", watch);
      for (const [name, fn] of Object.entries(handlers))
        canvas.removeEventListener(name, fn);
      release();
      web.dispose();
    },
  };
}
