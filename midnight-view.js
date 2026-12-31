import { globe } from "./globe.js";
import { atlas, clamp, byId, qualifies, stamp } from "./midnight-model.js";

const select = (id) => document.getElementById(id);
const points = Object.fromEntries(atlas.map((c) => [c.id, [c.lon, c.lat]]));
const tau = 2 * Math.PI;
const short = (d) => ((((d + 540) % 360) + 360) % 360) - 180;
export async function sky(land, flat, choose) {
  const panel = select("planetPanel"),
    sky = select("earthLayer"),
    overlay = select("skyMap");
  const ctx = overlay.getContext("2d");
  let w = 0,
    h = 0,
    scale = 1,
    view = null,
    s = null,
    visible = [],
    x = 178,
    y = -12,
    dist = 2.62,
    targetX = x,
    targetY = y;
  let lastX = 0,
    lastY = 0,
    lastRange = 0,
    dirty = true,
    manual = false,
    frame = 0,
    playing = false;
  let hop = null,
    night = true;
  const geography = new Path2D();
  for (const ring of land) {
    for (const [i, [a, b]] of ring.entries())
      if (i === 0) geography.moveTo(a + 180, 90 - b);
      else geography.lineTo(a + 180, 90 - b);
    geography.closePath();
  }
  function project(id, x, y, on) {
    if (!on || x < -1 || x > w + 1 || y < 0 || y > h) return;
    visible.push({ id, x, y, c: byId(id) });
  }
  try {
    if (
      !window.WebGL2RenderingContext ||
      !document.createElement("canvas").getContext("webgl2")
    )
      throw new Error("no webgl");
    view = await globe(sky, { rings: land, points, project });
    sky.querySelector("canvas").addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      view = null;
      change(true);
    });
  } catch {
    flat = true;
  }
  function change(next) {
    flat = next || !view;
    sky.hidden = flat;
    panel.dataset.mode = flat ? "flat" : "globe";
    select("globe3").disabled = !view;
    select("globe3").setAttribute("aria-pressed", String(!flat));
    select("globe2").setAttribute("aria-pressed", String(flat));
    for (const id of ["closer", "farther", "reframe"])
      select(id).disabled = flat;
    dirty = true;
    render();
  }
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2),
      b = panel.getBoundingClientRect();
    if (w === Math.round(b.width) && h === Math.round(b.height) && scale === d)
      return;
    w = Math.max(1, Math.round(b.width));
    h = Math.max(1, Math.round(b.height));
    scale = d;
    overlay.width = Math.round(w * d);
    overlay.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    dirty = true;
  }
  const disc = (a, b, r, fill, border, l = 1) => {
    ctx.beginPath();
    ctx.arc(a, b, r, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (border) {
      ctx.lineWidth = l;
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  };
  function plane() {
    const k = Math.min((w - 20) / 360, (h - 8) / 152);
    const l = (w - 360 * k) / 2,
      t = (h - 152 * k) / 2 - 12 * k;
    ctx.save();
    ctx.translate(l, t);
    ctx.scale(k, k);
    ctx.fillStyle = night ? "#193e58" : "#bcd9d8";
    ctx.fill(geography);
    ctx.strokeStyle = night ? "#5293a3" : "#8bb3ba";
    ctx.lineWidth = 0.57 / k;
    ctx.stroke(geography);
    ctx.restore();
    visible = [];
    for (const c of atlas)
      project(c.id, l + k * (c.lon + 180), t + k * (90 - c.lat), true);
  }
  function label(v, sign, col) {
    if (h < 194 || w < 241) return;
    const st = stamp(s.time, v.c.offset[s.month], s.month);
    const name = v.c[s.lang] + "  " + st.day + "  " + st.time;
    ctx.font = "670 " + (w < 450 ? 11 : 13) + "px system-ui,sans-serif";
    const a = Math.min(ctx.measureText(name).width + 17, w * 0.57),
      b = 26;

    const bottom = sign > 0;
    const px = clamp(v.x + (bottom ? 17 : -17 - a), 7, w - a - (flat ? 7 : 53));
    const py = clamp(
      v.y + (bottom ? 17 : -44),
      bottom ? h * 0.5 : 56,
      bottom ? h - b - 41 : h * 0.5 - b - 4,
    );

    ctx.beginPath();
    ctx.moveTo(v.x, v.y);
    ctx.lineTo(px + a * 0.5, py + 13);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = night ? "#0a2238" : "#ffffff";
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(px, py, a, b, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = night ? "#f5fcff" : "#163641";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, px + a / 2, py + 13, a - 13);
  }
  function glow(v, p, angle) {
    const r = 1 - p;
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.globalAlpha = r * r;
    disc(0, 0, 9 + p * 24, null, night ? "#f9c35c" : "#ba4300", 1.5);
    for (let i = 0; i < 17; i++) {
      const a = (tau * i) / 17 + angle,
        b = p * (29 + ((i * 13) % 19)) + 4;
      disc(
        Math.cos(a) * b,
        Math.sin(a) * b + 8 * p * p,
        1.25,
        night ? (i % 2 ? "#ffe782" : "#75ffe1") : "#b74600",
      );
    }
    ctx.restore();
  }
  function render(now = performance.now()) {
    if (!s) return;
    size();
    ctx.clearRect(0, 0, w, h);
    if (hop) {
      const u = clamp((now - hop.when) / 515, 0, 1),
        f = u * u * (3 - 2 * u);
      x = hop.x + f * short(targetX - hop.x);
      y = hop.y + f * (targetY - hop.y);
      if (u === 1) hop = null;
    }
    if (flat) plane();
    else if (
      dirty ||
      Math.abs(lastX - x) > 0.0001 ||
      Math.abs(lastY - y) > 0.0001 ||
      lastRange !== dist
    ) {
      visible = [];
      lastX = x;
      lastY = y;
      lastRange = dist;
      try {
        view(x, y, dist, night ? 0 : 1);
      } catch {
        view = null;
        change(true);
        return;
      }
      dirty = false;
    }
    const pin = (v, front) => {
      const o = v.c.offset[s.month],
        state = s.event
          ? qualifies(v.c, s.time, s.month, s.kind)
          : s.time + o >= 0;
      if (front !== state) return;
      const age = s.time + o;
      const hot = !s.event && age >= 0 && age < 45;
      const shade = state
        ? night
          ? "#ffcd62"
          : "#bb4313"
        : night
          ? "#98dcf5"
          : "#2b768c";
      const r = (hot ? 4.6 : state ? 3.65 : 2.5) * (w < 410 ? 0.82 : 1);
      if (hot)
        disc(v.x, v.y, r + 3, night ? "#ffd85f51" : "#d96b1446", shade, 0.75);
      disc(
        v.x,
        v.y,
        r,
        state ? shade : night ? "#0f283d" : "#eefaff",
        state ? (night ? "#745e26" : "#fff8ed") : shade,
        1.15,
      );
      if (playing && hot && s.motion && age < 26 && !flat)
        glow(v, age / 26, (v.c.lon + 180) / 360);
    };
    for (const v of visible) pin(v, false);
    for (const v of visible) pin(v, true);
    if (!playing && (!s.event || s.highlight)) {
      for (const [i, c] of [s.selected, s.compare].entries()) {
        const v = visible.find((p) => p.id === c.id);
        if (v) {
          const fg = night
            ? i
              ? "#8bcbff"
              : "#fff3bd"
            : i
              ? "#1b75ab"
              : "#ab4c10";
          disc(v.x, v.y, 7, null, fg, 1.5);
          label(v, i ? 1 : -1, fg);
        }
      }
    }
    if (hop && !frame)
      frame = requestAnimationFrame((time) => {
        frame = 0;
        render(time);
      });
  }
  function center(c, animate) {
    targetX = c.lon;
    targetY = clamp(c.lat, -60, 66);
    if (animate && s?.motion && !flat) hop = { x, y, when: performance.now() };
    else {
      x = targetX;
      y = targetY;
      hop = null;
    }
  }
  function redraw(reset = false) {
    if (reset) {
      dist = 2.62;
      manual = false;
      center(s.selected, false);
    }
    dirty = true;
    render();
  }
  function zoom(factor) {
    manual = true;
    hop = null;
    dist = clamp(dist * factor, 0.035, 3.85);
    render();
  }
  const fingers = new Map();
  let click = null,
    pinch = 0;
  const span = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const pos = (e) => {
    const r = overlay.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const drag = (dx, dy) => {
    manual = true;
    hop = null;
    const a = Math.max(0.03, (92 * dist) / Math.max(180, Math.min(w, h)));
    x = short(x - dx * a);
    y = clamp(y + dy * a, -83, 83);
    render();
  };
  overlay.onpointerdown = (e) => {
    if (e.button !== 0) return;
    overlay.setPointerCapture(e.pointerId);
    const p = pos(e);
    fingers.set(e.pointerId, p);
    click = fingers.size === 1 ? p : null;
    if (fingers.size === 2) pinch = span();
  };
  overlay.onpointermove = (e) => {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    const a = pos(e);
    fingers.set(e.pointerId, a);
    if (click && Math.hypot(click[0] - a[0], click[1] - a[1]) < 5) return;
    click = null;
    if (flat) return;
    if (fingers.size === 2) {
      const v = span();
      if (v > 0 && pinch > 0) zoom(pinch / v);
      pinch = v;
    } else if (fingers.size === 1) drag(a[0] - p[0], a[1] - p[1]);
  };
  overlay.onpointerup = (e) => {
    if (fingers.delete(e.pointerId) && click) {
      const [a, b] = pos(e);
      const hit = visible
        .map((v) => ({ v, d: Math.hypot(v.x - a, v.y - b) }))
        .sort((p, q) => p.d - q.d)[0];
      if (hit && hit.d < 18) choose(hit.v.id);
    }
    click = null;
  };
  overlay.onpointercancel = overlay.onlostpointercapture = (e) => {
    fingers.delete(e.pointerId);
    click = null;
  };
  overlay.addEventListener(
    "wheel",
    (e) => {
      if (flat) return;
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY * 0.002, -0.24, 0.24)));
    },
    { passive: false },
  );
  overlay.onkeydown = (e) => {
    if (flat) return;
    const fn = {
      ArrowLeft: () => drag(-25, 0),
      ArrowRight: () => drag(25, 0),
      ArrowUp: () => drag(0, -23),
      ArrowDown: () => drag(0, 23),
      "+": () => zoom(0.8),
      "-": () => zoom(1.25),
      0: () => redraw(true),
    }[e.key];
    if (fn) {
      fn();
      e.preventDefault();
    }
  };
  select("closer").onclick = () => zoom(0.75);
  select("farther").onclick = () => zoom(4 / 3);
  select("reframe").onclick = () => redraw(true);
  select("globe3").onclick = () => change(false);
  select("globe2").onclick = () => change(true);
  change(flat);
  new ResizeObserver(() => redraw()).observe(panel);
  return function update(state, live = false, focus = null, follow = false) {
    if (night !== state.dark) dirty = true;
    night = state.dark;
    if (
      !s ||
      s.selected !== state.selected ||
      s.month !== state.month ||
      focus
    ) {
      if (!follow) manual = false;
      if (!manual) {
        dist = 2.62;
        center(focus || state.selected, !!s);
      }
    }
    s = { ...state };
    playing = live;
    render();
  };
}
