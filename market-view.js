import * as T from "three";
import { stadium } from "./market-stadium.js";

const bowls = [stadium.baseball, stadium.olympic];
const pairs = (p) =>
  Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]);
// Actual ring and field boundaries. Heights, seat bands and colours are illustrative.
const venues = Object.fromEntries(
  Object.entries(stadium).map(([key, value]) => [
    key,
    {
      ...value,
      points: pairs(value.outer),
      height: key === "arena" ? 11 : key === "olympic" ? 32 : 24,
    },
  ]),
);

const colors = ["#5941BE", "#BD4C1B"];
const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
const center = [-1860, 1420];
const layer = "position:absolute;inset:0;width:100%;height:100%;display:block;";

// One north-up basemap shared by the perspective scene and the flat view.
function basemap(data) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 3072;
  const c = tile.getContext("2d");
  c.scale(0.5, 0.5);
  c.translate(3072 - center[0], 3072 - center[1]);
  c.fillStyle = "#e6e5dc";
  c.fillRect(center[0] - 3072, center[1] - 3072, 6144, 6144);
  function path(p) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  }
  function fill(rows, color) {
    c.fillStyle = color;
    for (const p of rows) {
      path(p);
      c.fill();
    }
  }
  fill(data.parks, "#a4d4ad");
  const river = c.createLinearGradient(0, 0, 0, 1600);
  river.addColorStop(0, "#529fc9");
  river.addColorStop(1, "#85d8dd");
  fill(data.water, river);
  fill(data.bridges, "#b4bdbc");
  c.lineJoin = c.lineCap = "round";
  for (const edge of [true, false])
    for (const [w, p] of data.roads) {
      path(p);
      c.lineWidth = w + (edge ? 3 : 0);
      c.strokeStyle = edge ? "#c0c9c6" : w >= 14 ? "#fff2cc" : "#fffdf5";
      c.stroke();
    }
  c.fillStyle = "#30445731";
  for (const [h, b, , p] of data.buildings) {
    if (b) continue;
    c.save();
    c.translate(h * 0.44, -h * 0.32);
    path(p);
    c.fill();
    c.restore();
  }
  fill(
    data.buildings.map((row) => row[3]),
    "#c4ced0",
  );
  for (const bowl of bowls) {
    const baseball = bowl === stadium.baseball;
    c.save();
    c.translate(baseball ? 11 : 14, baseball ? -8 : -10);
    fill([bowl.outer], "#30445731");
    c.restore();
    fill([bowl.outer], baseball ? "#476988" : "#53799a");
    fill([bowl.inner], baseball ? "#c88556" : "#c97961");
    bowl.pitches.forEach((pitch, i) =>
      fill([pitch], ["#4baf77", "#71be7c", "#428b60"][i]),
    );
    for (const ring of [bowl.outer, bowl.inner]) {
      path(ring);
      c.closePath();
      c.lineWidth = 5;
      c.strokeStyle = "#faf6e6";
      c.stroke();
    }
  }
  return tile;
}

// Bake daylight into a single mesh. Facades use the measured footprint edges.
function blocks(rows) {
  const positions = [],
    shades = [];
  function tri(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) shades.push(color.r, color.g, color.b);
  }
  const roof = new T.Color("#fffdf3");
  for (const [h, base, , p] of rows) {
    if (
      h <= base ||
      p.length < 6 ||
      Math.abs(p[0] - center[0]) > 3072 ||
      Math.abs(p[1] - center[1]) > 3072
    )
      continue;
    const points = [];
    for (let k = 0; k < p.length; k += 2)
      points.push(new T.Vector2(p[k], p[k + 1]));
    const faces = T.ShapeUtils.triangulateShape(points, []);
    const top = points.map((v) => [v.x, h, v.y]);
    for (const [a, b, c] of faces) tri(top[a], top[b], top[c], roof);
    const sign = T.ShapeUtils.isClockWise(points) ? -1 : 1;
    points.forEach((v, i) => {
      const j = (i + 1) % points.length,
        u = points[j];
      const dx = u.x - v.x,
        dz = u.y - v.y;
      const sun = (sign * (-dz * 0.81 - dx * 0.58)) / (Math.hypot(dx, dz) || 1);
      const tint = new T.Color(h > 70 ? "#aeced9" : "#e6e8e6").multiplyScalar(
        0.63 + 0.31 * sun,
      );
      const a = [v.x, base, v.y],
        b = [u.x, base, u.y];
      tri(a, b, top[j], tint);
      tri(a, top[j], top[i], tint);
    });
  }
  for (const { outer, inner, height } of [venues.baseball, venues.olympic]) {
    const outerRing = pairs(outer).map((p) => new T.Vector2(...p));
    const innerRing = pairs(inner).map((p) => new T.Vector2(...p));
    const faces = T.ShapeUtils.triangulateShape(outerRing, [innerRing]);
    const all = [...outerRing, ...innerRing];
    const point = (v, y) => [v.x, y, v.y];
    const stone = new T.Color("#c5d6dd");
    for (const [ring, y] of [
      [outerRing, height],
      [innerRing, 4],
    ]) {
      ring.forEach((v, i) => {
        const u = ring[(i + 1) % ring.length];
        const shade = stone
          .clone()
          .multiplyScalar(
            0.64 + 0.24 * Math.sin(Math.atan2(u.y - v.y, u.x - v.x)),
          );
        tri(point(v, 0), point(u, 0), point(u, y), shade);
        tri(point(v, 0), point(u, y), point(v, y), shade);
      });
    }
    // Slice each sloping triangle into aligned tiers without filling the field.
    const tiers = [
      "#365a73",
      "#608fb1",
      "#e3e8df",
      "#437698",
      "#598aae",
      "#f9fbf8",
    ];
    for (const face of faces) {
      const outside = face.filter((i) => i < outerRing.length);
      const inside = face.filter((i) => i >= outerRing.length);
      if (!outside.length || !inside.length) {
        tri(
          ...face.map((i) => point(all[i], outside.length ? height : 4)),
          roof,
        );
        continue;
      }
      const edge = (j, t) =>
        point(
          all[inside[j % inside.length]]
            .clone()
            .lerp(all[outside[j % outside.length]], t),
          4 + (height - 4) * t,
        );
      tiers.forEach((color, i) => {
        const a = i / tiers.length,
          b = (i + 1) / tiers.length,
          tint = new T.Color(color);
        tri(edge(0, a), edge(1, a), edge(1, b), tint);
        tri(edge(0, a), edge(1, b), edge(0, b), tint);
      });
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  mesh.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  return mesh;
}

export function createMarketView(root, geometry, { onSelect, onMode } = {}) {
  const tile = basemap(geometry);
  const surface = document.createElement("canvas");
  const ink = document.createElement("canvas");
  surface.style.cssText = layer + "touch-action:pan-y;cursor:grab";
  ink.style.cssText = layer + "pointer-events:none";
  const c = ink.getContext("2d");

  ink.setAttribute("aria-hidden", "true");
  root.append(surface, ink);
  const events = new AbortController();
  const listen = (el, type, fn) =>
    el.addEventListener(type, fn, { signal: events.signal });
  const labels = colors.map((color, i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.style.cssText = `position:absolute;top:0;left:0;display:grid;place-content:center;gap:2px;height:49px;min-width:0;padding:0 2px;border:2px solid ${color};border-radius:13px;background:#fffffff5;color:${color};box-shadow:0 4px 12px #1c304433;cursor:pointer;font:700 12px/1.2 system-ui;white-space:nowrap;touch-action:manipulation`;
    const name = document.createElement("span"),
      value = document.createElement("b");
    value.style.font = "800 16px/1.1 system-ui";
    el.append(name, value);
    root.append(el);
    listen(el, "click", () => onSelect?.(i));
    return { el, name, value };
  });
  let renderer,
    scene,
    camera,
    mode,
    dead = false,
    failed = false;
  let w,
    h,
    scale,
    flatScale,
    yaw,
    pitch,
    drag,
    pinch,
    frame = {},
    pins = [],
    raf = 0;
  const levels = [0, 0],
    targets = [0, 0];
  function setup() {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", { antialias: true });
    if (!context) throw Error("WebGL2");
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
    canvas.style.cssText = layer + "pointer-events:none";
    canvas.setAttribute("aria-hidden", "true");
    root.insertBefore(canvas, ink);
    listen(canvas, "webglcontextlost", () => {
      failed = true;
      setMode("2d");
    });
    camera = new T.PerspectiveCamera(24, 1, 5, 30000);
    scene = new T.Scene();
    scene.background = new T.Color("#e6e5dc");
    const map = new T.CanvasTexture(tile);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const ground = new T.Mesh(
      new T.PlaneGeometry(6144, 6144),
      new T.MeshBasicMaterial({ map }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(center[0], 0, center[1]);
    scene.add(
      ground,
      new T.Mesh(
        blocks(geometry.buildings),
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      ),
    );
  }
  // Keep both station anchors inside the viewport, with room for the labels
  // above them. Solve the perspective divide for minimum camera distance.
  const defaults = [
    [-1310.2, 1590.2],
    [-2410.2, 1664.1],
  ];
  let anchors = defaults;
  const focal = () => Math.max(w * 1.18, h * 2.2);
  function horizon() {
    return venue === "arena"
      ? Math.max(h * 0.56, Math.min(h * 0.66, h * 0.56 + 18))
      : h * 0.56;
  }
  function pixelsPerMeter() {
    const flat = mode === "2d";
    const f = flat ? Infinity : focal();
    let px = Math.min(w / 2230, h / 1180) * (flat ? flatScale : scale);
    const fit = venue ? [...anchors, ...venues[venue].points] : anchors;
    for (const [x, z] of fit) {
      const dx = x - center[0],
        dz = z - center[1];
      const side = flat ? dx : dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const front = flat ? dz : dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const down = flat ? front : front * Math.sin(pitch);
      const near = flat ? 0 : (front * Math.cos(pitch)) / f;
      const station = anchors.some((point) => point[0] === x && point[1] === z);
      const vertical =
        down >= 0 ? h - horizon() - 22 : horizon() - (station ? 72 : 24);
      const limit =
        Math.max(
          Math.abs(side) / Math.max(1, w / 2 - 23),
          Math.abs(down) / Math.max(1, vertical),
        ) + near;
      if (limit > 0) px = Math.min(px, 1 / limit);
    }
    return px;
  }
  function drawMap() {
    if (dead || !w || !h) return;
    const px = pixelsPerMeter();
    const cy = horizon();
    if (mode === "3d") {
      const [x, z] = center,
        distance = focal() / px;
      const radius = distance * Math.cos(pitch);
      camera.position.set(
        x + radius * Math.sin(yaw),
        distance * Math.sin(pitch),
        z + radius * Math.cos(yaw),
      );
      camera.lookAt(x, 0, z);
      camera.aspect = w / h;
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * focal())));
      camera.setViewOffset(w, h, 0, h / 2 - cy, w, h);
      renderer.render(scene, camera);
    } else {
      const ctx = surface.getContext("2d");
      ctx.setTransform(surface.width / w, 0, 0, surface.height / h, 0, 0);
      ctx.fillStyle = "#e6e5dc";
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, cy);
      ctx.scale(px, px);

      ctx.drawImage(tile, -3072, -3072, 6144, 6144);
    }
    mapScale = px;
    outlines = Object.entries(venues).map(([key, site]) => {
      const polygon = site.points.map(([x, z]) => project(x, z, site.height));
      const xs = polygon.map((p) => p[0]),
        ys = polygon.map((p) => p[1]);
      return {
        key,
        polygon,
        x: Math.min(...xs),
        right: Math.max(...xs),
        y: Math.min(...ys),
        bottom: Math.max(...ys),
      };
    });
    drawPins();
  }
  let venue = null,
    outlines = [],
    mapScale;
  const projection = new T.Vector3();
  function project(x, z, height = 0) {
    if (mode === "3d") {
      projection.set(x, height, z).project(camera);
      return [(w * (1 + projection.x)) / 2, (h * (1 - projection.y)) / 2];
    }
    return [
      w / 2 + mapScale * (x - center[0]),
      horizon() + mapScale * (z - center[1]),
    ];
  }
  function setVenue(key) {
    const next = key === "baseball" || key === "arena" ? key : null;
    if (next === venue) return;
    venue = next;
    drawMap();
  }
  function drawPins() {
    if (dead || !w || !h) return;
    c.setTransform(ink.width / w, 0, 0, ink.height / h, 0, 0);
    c.clearRect(0, 0, w, h);
    const width = Math.min(162, Math.floor((w - 20) / 2));
    const selected = outlines.find((r) => r.key === venue);
    if (selected) {
      c.beginPath();
      for (const [x, y] of selected.polygon) c.lineTo(x, y);
      c.closePath();
      c.lineJoin = "round";
      c.lineWidth = 5;
      c.strokeStyle = "#fff";
      c.stroke();
      c.lineWidth = 2.5;
      c.strokeStyle = "#123f53";
      c.stroke();
    }
    pins = labels.map(({ el }, i) => {
      const point = frame.stations?.[i]?.xz;
      el.hidden =
        !Array.isArray(point) ||
        !Number.isFinite(point[0]) ||
        !Number.isFinite(point[1]);
      el.style.display = el.hidden ? "none" : "grid";
      if (el.hidden) return null;
      const [x, y] = project(...point);
      const left = i
        ? clamp(x - width / 2, 6, w / 2 - width - 4)
        : clamp(x - width / 2, w / 2 + 4, w - width - 6);
      const ideal = clamp(
        y - 92 - Math.min(52, h * 0.13) * levels[i],
        7,
        h - 56,
      );
      let top = ideal;
      if (i) {
        const loss = (t) =>
          outlines.reduce(
            (sum, r) => {
              const dx = Math.max(
                0,
                Math.min(left + width, r.right + 4) - Math.max(left, r.x - 4),
              );
              const dy = Math.max(
                0,
                Math.min(t + 49, r.bottom + 4) - Math.max(t, r.y - 4),
              );
              return sum + dx * dy * (r.key === venue ? 20 : 1);
            },
            Math.abs(t - ideal) * 0.25,
          );
        for (const t of [
          7,
          y + 24,
          ...outlines.flatMap((r) => [r.y - 54, r.bottom + 6]),
        ]) {
          if (t < y + 23 && t + 49 > y - 19) continue;
          if (t >= 7 && t <= h - 56 && loss(t) < loss(top)) top = t;
        }
      }
      el.style.width = width + "px";
      el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
      const color = colors[i],
        active = frame.selected === i;
      function dot(r, fill) {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
      }
      dot(active ? 21 : 15, color + "40");
      const olympic = outlines[1];
      const leader =
        i && top + 49 < olympic.y && x < olympic.right + 4
          ? clamp(olympic.right + 10, left + 14, left + width - 14)
          : left + width / 2;
      c.beginPath();
      c.moveTo(leader, top > y ? top + 4 : top + 44);
      if (leader !== left + width / 2)
        c.lineTo(leader, Math.min(y - 10, olympic.bottom + 5));
      c.lineTo(x, y);
      c.lineWidth = 5;
      c.strokeStyle = "white";
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = color;
      c.stroke();
      const meter = clamp(h * 0.1, 16, 45);
      const anchor = y - meter - 10;
      if (anchor >= top + 49) {
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(x, y - 10);
        c.lineTo(x, anchor);
        c.strokeStyle = "#ffffff";
        c.lineWidth = 9;
        c.stroke();
        c.strokeStyle = color + "30";
        c.lineWidth = 6;
        c.stroke();
        c.lineCap = "butt";
        c.beginPath();
        c.moveTo(x, y - 10);
        c.lineTo(x, y - 10 - meter * levels[i]);
        c.lineWidth = 6;
        c.strokeStyle = color;
        c.stroke();
      }
      dot(active ? 11 : 8, "white");
      dot(active ? 8 : 6, color);
      dot(2.5, "white");
      return { x, y };
    });
  }
  function resize() {
    w = root.clientWidth;
    h = root.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    for (const el of [surface, ink]) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
    }
    if (renderer && !failed) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    }
    drawMap();
  }
  function setMode(next) {
    if (dead) return;
    if (next === "3d" && !renderer && !failed) {
      try {
        setup();
      } catch {
        failed = true;
      }
    }
    const actual = next === "3d" && !failed ? "3d" : "2d";
    if (actual === mode) {
      if (next === "3d" && failed) onMode?.("2d", { fallback: true });
      return;
    }
    drag = pinch = null;
    mode = actual;
    if (renderer)
      renderer.domElement.style.display = mode === "3d" ? "block" : "none";
    resize();
    if (failed && mode === "2d") onMode?.(mode, { fallback: true });
    else onMode?.(mode);
  }
  function reset() {
    scale = flatScale = 1;
    yaw = -0.12;
    pitch = 0.69;
    drag = pinch = null;
    drawMap();
  }
  function zoom(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    const current = mode === "2d" ? flatScale : scale;
    const effective =
      w && h ? pixelsPerMeter() / Math.min(w / 2230, h / 1180) : current;
    const next = clamp(Math.min(current, effective) * factor, 0.91, 2.25);
    if (mode === "2d") flatScale = next;
    else scale = next;
    drawMap();
  }
  surface.tabIndex = -1;

  listen(surface, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    surface.focus({ preventScroll: true });
    surface.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  });
  listen(surface, "pointermove", (e) => {
    if (mode !== "3d" || drag?.id !== e.pointerId || pinch) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
    drag.moved = true;
    yaw = clamp(drag.yaw - (1.4 * dx) / w, -0.54, 0.54);
    if (e.pointerType !== "touch")
      pitch = clamp(drag.pitch + dy / h, 0.55, 1.16);
    drawMap();
  });
  listen(surface, "pointercancel", () => {
    drag = null;
  });
  listen(surface, "pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const tap =
      !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7;
    drag = null;
    if (tap)
      pins.forEach((p, i) => {
        if (p && Math.hypot(p.x - e.offsetX, p.y - e.offsetY) < 23)
          onSelect?.(i);
      });
  });
  root.addEventListener(
    "wheel",
    (e) => {
      if (!root.contains(document.activeElement) || e.ctrlKey || !e.deltaY)
        return;
      e.preventDefault();
      zoom(
        Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -200, 200) * 0.002),
      );
    },
    { signal: events.signal, passive: false },
  );
  function gesture(e) {
    if (e.touches.length !== 2) {
      pinch = null;
      return;
    }
    if (e.cancelable) e.preventDefault();
    drag = null;
    const [a, b] = e.touches;
    const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (pinch && distance) zoom(distance / pinch);
    pinch = distance;
  }
  for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"])
    root.addEventListener(type, gesture, {
      signal: events.signal,
      passive: false,
    });
  function update(next) {
    if (dead) return;
    frame = next ?? {};
    const points = defaults.map((p, i) => {
      const q = frame.stations?.[i]?.xz;
      return Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1])
        ? q
        : p;
    });
    const changed = points.some(
      ([x, z], i) => anchors[i][0] !== x || anchors[i][1] !== z,
    );
    if (changed) {
      anchors = points.map(([x, z]) => [x, z]);
      drawMap();
    }
    const format = new Intl.NumberFormat(
      ["en", "ko", "ja"].includes(frame.lang) ? frame.lang : undefined,
    );
    const before = targets.slice();
    labels.forEach(({ el, name, value }, i) => {
      const s = frame.stations?.[i],
        v = s?.value;
      const valid = Number.isFinite(v) && v >= 0;
      const active = frame.selected === i;
      name.textContent = (i ? "B" : "A") + " · " + (s?.name ?? "");
      value.textContent = valid
        ? format.format(v) + " " + (frame.unit ?? "")
        : "—";
      el.setAttribute("aria-pressed", String(active));
      el.style.boxShadow = active
        ? "0 0 0 2px white,0 0 0 4px " + colors[i] + ",0 6px 14px #20355055"
        : "0 4px 12px #1c304433";
      el.style.background = active ? colors[i] : "#fffffff5";
      el.style.color = active ? "white" : colors[i];
      targets[i] = valid && frame.max > 0 ? Math.min(v / frame.max, 1) : 0;
    });
    if (
      raf &&
      !frame.reducedMotion &&
      before.every((v, i) => v === targets[i])
    ) {
      drawPins();
      return;
    }
    cancelAnimationFrame(raf);
    const from = levels.slice(),
      start = performance.now();
    const immediate =
      frame.reducedMotion || targets.every((v, i) => v === from[i]);
    function tick(now) {
      const t = immediate ? 1 : clamp((now - start) / 220, 0, 1);
      targets.forEach((v, i) => (levels[i] = v + (from[i] - v) * (1 - t) ** 3));
      drawPins();
      raf = t < 1 ? requestAnimationFrame(tick) : 0;
    }
    tick(start);
  }
  const observer = new ResizeObserver(resize);
  reset();
  setMode("3d");
  observer.observe(root);
  function destroy() {
    if (dead) return;
    dead = true;
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(raf);
    surface.remove();
    ink.remove();
    labels.forEach(({ el }) => el.remove());
    scene?.children.forEach((m) => {
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    });
    renderer?.domElement.remove();
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
  return { update, setMode, setVenue, reset, zoom, destroy };
}
