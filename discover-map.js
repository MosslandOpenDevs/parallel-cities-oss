import { globe } from "./globe.js";
import { globe as outline } from "./world-areas.js";
import { citiesWithStories, frame, wrap } from "./discover-model.js";
import { $, put, lang, t, dark, motion, icon, announce } from "./world-ui.js";

import { groupPins, hit } from "./discover-groups.js";
import { chooser } from "./discover-chooser.js";
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const route = Object.fromEntries(citiesWithStories.map((c) => [c.id, c.xy]));
export function planet(select, rings, mode) {
  const root = $("viewPort"),
    label = $("flag");
  let allowed = null,
    projected = [],
    width = 0,
    height = 0,
    chosen = null;
  const pick = chooser(select);
  const showGroup = $("showGroup");
  showGroup.onclick = () => {
    if (chosen) pick(chosen.members, active.id, showGroup);
  };
  let view = null,
    flat = mode === "plan",
    active,
    flight = 0,
    pose,
    visible = [],
    failed = false;
  const touches = new Map(),
    pins = new Map();
  for (const city of citiesWithStories) {
    const dot = document.createElement("i");
    dot.dataset.city = city.id;
    pins.set(city.id, dot);
    $("dots").append(dot);
  }
  $("land").setAttribute("d", outline);
  $("center").innerHTML = icon(
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  );
  function project(id, x, y, front) {
    if (
      (allowed !== null && !allowed.has(id)) ||
      !front ||
      x < 6 ||
      x > width - 6 ||
      y < 6 ||
      y > height - 6
    )
      return;
    projected.push({ id, x, y });
  }
  function placePins() {
    const groups = groupPins(
      projected,
      active.id,
      matchMedia("(max-width:739px)").matches ? 21 : 25,
    );
    const byId = new Map(groups.map((p) => [p.id, p]));
    for (const [id, el] of pins) {
      const p = byId.get(id);
      if (!p) {
        if (!el.hidden) el.hidden = true;
        continue;
      }
      if (el.hidden) el.hidden = false;
      el.style.left = p.x + "px";
      el.style.top = p.y + "px";
      el.classList.toggle("on", id === active.id);
      el.classList.toggle("cluster", p.members.length > 1);
      const members = p.members.join(" ");
      if (el.dataset.members !== members) {
        el.dataset.members = members;
        el.dataset.count = p.members.length;
        el.textContent = p.members.length > 1 ? String(p.members.length) : "";
      }
    }
    chosen = byId.get(active.id);
    const n = chosen?.members.length || 0;
    showGroup.hidden = n < 2;
    if (n >= 2) {
      const text = t(n + "곳 보기", n + " cities", n + "都市") + " ›";
      if (showGroup.textContent !== text) showGroup.textContent = text;
      const note = t(
        "같은 지점에 묶인 도시 " + n + "곳 보기",
        "Choose from " + n + " cities sharing this marker",
        "この場所にまとめた" + n + "都市を見る",
      );
      if (showGroup.title !== note) announce("showGroup", note);
    }
    root.dataset.points = projected.length;
    root.dataset.markers = groups.length;
    visible = groups;
  }
  function flag(point) {
    if (!point) {
      label.hidden = true;
      return;
    }
    const title =
      point.members.length > 1 && point.id !== active.id
        ? t(
            "도시 " + point.members.length + "곳",
            point.members.length + " cities",
            point.members.length + "都市",
          )
        : citiesWithStories.find((c) => c.id === point.id).place[lang];
    if (label.textContent !== title) label.textContent = title;
    label.hidden = false;
    const width = label.offsetWidth / 2 + 4;
    const height = label.offsetHeight;
    const maxX = root.clientWidth,
      maxY = root.clientHeight;
    const obstacles = [document.querySelector(".mapBar"), $("move")].filter(
      (el) => !el.hidden,
    );
    const positions = [
      [0, -14 - height],
      [0, 14],
      [-width - 12, -height / 2],
      [width + 12, -height / 2],
      [-width, -14 - height],
      [width, -14 - height],
      [-width, 14],
      [width, 14],
    ];
    const options = positions.map(([dx, dy], rank) => {
      const x = clamp(point.x + dx, width, maxX - width);
      const y = point.y + dy;
      let loss = rank;
      if (y < 1 || y + height > maxY) loss += 10000;
      for (const el of obstacles) {
        if (
          x + width > el.offsetLeft &&
          x - width < el.offsetLeft + el.offsetWidth &&
          y + height > el.offsetTop &&
          y < el.offsetTop + el.offsetHeight
        )
          loss += 500;
      }
      for (const p of visible) {
        if (
          Math.abs(x - p.x) < width + (p.members.length > 1 ? 12 : 4) &&
          Math.abs(y + height / 2 - p.y) <
            height / 2 + (p.members.length > 1 ? 12 : 6)
        )
          loss += p === point ? 1000 : 20;
      }
      return { x, y, loss };
    });
    const { x, y } = options.sort((a, b) => a.loss - b.loss)[0];
    label.style.left = x + "px";
    label.style.top = y + "px";
  }
  function draw() {
    if (!active || !root.clientWidth || !root.clientHeight) return;
    projected = [];
    width = root.clientWidth;
    height = root.clientHeight;
    if (flat) {
      const w = root.clientWidth,
        h = root.clientHeight,
        unit = Math.min((w - 20) / 360, (h - 28) / 180);
      for (const [id, [lon, lat]] of Object.entries(route))
        project(id, w / 2 + lon * unit, h / 2 - lat * unit, true);
    } else if (view) view(...pose, !dark);
    placePins();
    flag(chosen);
    $("minus").disabled = pose[2] >= 3.25;
    $("plus").disabled = pose[2] <= 0.38;
    root.dataset.ready = flat ? "plan" : view ? "globe" : "pending";
  }
  function cancel() {
    cancelAnimationFrame(flight);
    flight = 0;
  }
  function center(animate = true) {
    cancel();
    const [x, y] = active.xy,
      target = [x, y, 2.57];
    if (!animate || !motion || !pose || flat || !view) {
      pose = target;
      draw();
      return;
    }
    const start = performance.now(),
      from = pose;
    function fly(now) {
      const v = clamp((now - start) / 495, 0, 1);
      pose = frame(from, target, v);
      draw();
      if (v < 1) flight = requestAnimationFrame(fly);
      else {
        flight = 0;
        pose = target;
      }
    }
    flight = requestAnimationFrame(fly);
  }
  function update(city, focus = false) {
    active = city;
    if (!motion) cancel();
    if (focus || !pose) center();
    else draw();
    announce("plus", t("확대", "Zoom in", "拡大"));
    announce("minus", t("축소", "Zoom out", "縮小"));
    announce(
      "center",
      t(
        "선택한 도시로 돌아가기",
        "Return to selected city",
        "選択した都市に戻る",
      ),
    );
    announce(
      "viewPort",
      t("세계 도시 지도", "World city map", "世界の都市マップ"),
    );
    put(
      "toggleView",
      flat
        ? t("3D 지구본", "3D globe", "3D地球儀")
        : t("2D 지도", "2D map", "2D地図"),
    );
    put(
      "motion",
      motion
        ? t("모션 끄기", "Motion off", "動きを止める")
        : t("모션 켜기", "Motion on", "動かす"),
    );
    put(
      "mapLabel",
      flat
        ? t("세계 지도", "World map", "世界地図")
        : t("3D 지구본", "3D globe", "3D地球儀"),
    );
    put(
      "mapHelp",
      flat
        ? t(
            "숫자를 눌러 도시 선택",
            "Tap a number to choose a city",
            "数字を押して都市を選択",
          )
        : t(
            "끌어서 회전 · 숫자는 도시 수",
            "Drag to turn · Numbers count cities",
            "ドラッグで回転 · 数字は都市数",
          ),
    );
  }
  function layout() {
    root.classList.toggle("flat", flat);
    $("plan").toggleAttribute("hidden", !flat);
    const canvas = root.querySelector("canvas");
    if (canvas) canvas.hidden = flat;
    $("toggleView").hidden = failed || !view;
    $("move").hidden = flat;
    if (view) {
      const url = new URL(location.href);
      if (flat) url.searchParams.set("map", "plan");
      else url.searchParams.delete("map");
      if (url.href !== location.href)
        try {
          history.replaceState(null, "", url);
        } catch {}
    }
    $("motion").hidden = flat;
    update(active);
  }
  function switchMode() {
    cancel();
    flat = !flat;
    center(false);
    layout();
  }
  function fallback() {
    cancel();
    flat = true;
    failed = true;
    view?.dispose();
    view = null;
    layout();
  }
  function change(dx, dy, factor = 1) {
    cancel();
    const sensitivity =
      (pose[2] * 22) / Math.min(root.clientWidth, root.clientHeight);
    pose = [
      wrap(
        pose[0] -
          (dx * sensitivity) /
            Math.max(0.39, Math.cos((pose[1] * Math.PI) / 180)),
      ),
      clamp(pose[1] + dy * sensitivity, -80, 80),
      clamp(pose[2] * factor, 0.38, 3.25),
    ];
    draw();
  }
  function near(e) {
    const box = root.getBoundingClientRect();
    const x = e.clientX - box.left,
      y = e.clientY - box.top;
    return hit(visible, x, y, e.pointerType === "touch");
  }
  $("toggleView").onclick = switchMode;
  $("plus").onclick = () => change(0, 0, 0.71);
  $("minus").onclick = () => change(0, 0, 1 / 0.71);
  $("center").onclick = () => center();
  root.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && chosen) {
      e.preventDefault();
      pick(chosen.members, active.id, root);
      return;
    }
    const actions = {
      ArrowLeft: () => change(-42, 0),
      ArrowRight: () => change(42, 0),
      ArrowUp: () => change(0, -42),
      ArrowDown: () => change(0, 42),
      "+": () => change(0, 0, 0.71),
      "=": () => change(0, 0, 0.71),
      "-": () => change(0, 0, 1 / 0.71),
      Home: () => center(),
    };
    if (flat || e.altKey || e.ctrlKey || !Object.hasOwn(actions, e.key)) return;
    e.preventDefault();
    actions[e.key]();
  });
  root.addEventListener(
    "wheel",
    (e) => {
      if (flat || document.activeElement !== root || e.ctrlKey) return;
      e.preventDefault();
      change(0, 0, Math.exp(clamp(e.deltaY, -130, 130) * 0.002));
    },
    { passive: false },
  );
  let dragged = false,
    pendingPin = null;
  function distance() {
    const [a, b] = touches.values();
    return a && b
      ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      : 0;
  }
  root.onpointerdown = (e) => {
    pendingPin = null;
    if (e.button !== 0 || touches.size === 2) return;
    cancel();
    root.setPointerCapture(e.pointerId);
    dragged = !!touches.size;
    touches.set(e.pointerId, e);
  };
  root.onpointermove = (e) => {
    const old = touches.get(e.pointerId);
    if (!old) {
      if (e.pointerType === "mouse") {
        const dot = near(e);
        root.classList.toggle("near", !!dot);
        if (!flight) flag(dot || visible.find((p) => p.id === active.id));
      }
      return;
    }
    const dx = e.clientX - old.clientX,
      dy = e.clientY - old.clientY;
    if (!dragged && Math.hypot(dx, dy) < 4) return;
    dragged = true;
    const d = distance();
    touches.set(e.pointerId, e);
    if (flat) return;
    if (touches.size === 2) {
      const next = distance();
      if (next > 6 && d > 6) change(0, 0, d / next);
    } else change(dx, dy);
  };
  root.onpointerleave = () => {
    flag(visible.find((p) => p.id === active.id));
    root.classList.remove("near");
  };
  root.onpointerup = (e) => {
    if (!touches.delete(e.pointerId) || dragged || touches.size) return;
    pendingPin = near(e);
  };
  // Touch browsers dispatch a compatibility click after pointerup. Opening
  // the chooser there would send that click to a row or the backdrop.
  root.onclick = () => {
    const p = pendingPin;
    pendingPin = null;
    if (p && !dragged) pick(p.members, active.id, root);
  };
  root.onpointercancel = root.onlostpointercapture = (e) =>
    touches.delete(e.pointerId);
  const observer = new ResizeObserver(draw);
  observer.observe(root);
  async function load() {
    try {
      if (
        !window.WebGL2RenderingContext ||
        !document.createElement("canvas").getContext("webgl2")
      )
        throw new Error("no_webgl");
      view = await globe(root, { points: route, rings, project });
      root
        .querySelector("canvas")
        .addEventListener("webglcontextlost", fallback, { once: true });
      layout();
    } catch {
      fallback();
    }
  }
  return {
    load,
    update,
    filter(ids) {
      allowed = ids ? new Set(ids) : null;
      draw();
    },
  };
}
