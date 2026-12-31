import {
  $,
  put,
  t,
  lang,
  chrome,
  args,
  dark,
  motion,
  pressed,
  announce,
  saveFile,
  address,
  dialog,
  icon,
} from "./world-ui.js";
import {
  current,
  planChange,
  nextCity,
  names,
  seats,
  has,
  count,
  canMove,
  lights,
  low,
  high,
  profileCSV,
  rangeCSV,
} from "./festival-model.js";
import { scaleFor } from "./festival-mesh.js";
import { places } from "./festival-places.js";
import { createViewer } from "./festival-3d.js";
import {
  setup,
  labelLed,
  asMeter,
  cityName,
  focusDist,
} from "./festival-copy.js";
import { tasks, chapters } from "./festival-stories.js";
import { planView, chart, markers, mapPoint } from "./festival-view.js";
import { printAlbum, exportImage } from "./festival-prints.js";
import { shop } from "./festival-shop.js";

const initial = Object.fromEntries(new URLSearchParams(location.search));
let s = current(initial),
  scale = initial.scale === "true" ? "true" : "relief",
  lines = initial.lines !== "0";
let section = Math.floor(s.r.n / 5);
let viewer = null,
  unsupported = false,
  watch = true,
  placing = false,
  busy = false;
let last = "",
  prevScreen = "",
  timer = 0,
  afterRange = 0,
  toast = 0;
const drawing = $("landscape"),
  flat = $("flatMap"),
  profile = $("sideView"),
  stage = $("stage");
function focus(id, recenter = false) {
  const node = $(id),
    rect = node.getBoundingClientRect();
  if (!recenter && rect.top > 0 && rect.bottom < innerHeight - 6) return;
  node.scrollIntoView({
    block: recenter ? "start" : "nearest",
    behavior: motion ? "smooth" : "instant",
  });
}
function moveScene(place = false) {
  if (place) {
    placing = true;
    paintView();
  }
  focus("scene", true);
}
function visit(city) {
  if (!names.includes(city)) return;
  section = Math.floor(names.indexOf(city) / 5);
  placing = false;
  pause();
  clear();
  s = current({ city, mode: unsupported ? "plan" : "terrain" });
  chromePage();
  const top = $("caseHead").getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * 0.38) focus("caseHead", true);
}
function note(msg) {
  clearTimeout(toast);
  put("message", msg);
  $("message").hidden = false;
  toast = setTimeout(clear, 4100);
}
function clear() {
  clearTimeout(toast);
  $("message").hidden = true;
  put("message", "");
}
function pause() {
  if (timer) clearInterval(timer);
  timer = 0;
}
function move(point) {
  if (!canMove(s.r, point)) {
    note(
      t(
        "다른 지점을 골라 주세요. 경사가 완만하고 조명과 카메라에서 650 m 이상 떨어진 곳이 좋습니다.",
        "Try gentler terrain at least 650 m from the lights and other cameras.",
        "緩やかな斜面で、光や他のカメラから650 m以上離れた地点を選んでください。",
      ),
    );
    return;
  }
  placing = false;
  const before = count(s.masks[0]);
  change({ x: point[0], y: point[1], camera: "A" });
  note(
    t("A에서 보이는 불빛 ", "Visible from A ", "Aから見える光 ") +
      before +
      " → " +
      count(s.masks[0]) +
      " / 7",
  );
}
function fallback() {
  unsupported = true;
  if (viewer) {
    try {
      viewer.dispose();
    } catch {}
    viewer = null;
  }
  s = current({ ...s.config, mode: "plan" });
  paintView();
  note(
    t(
      "이 환경에서는 평면도와 단면도로 체험할 수 있습니다.",
      "Use map and side view on this device.",
      "この端末では地図と断面をご利用ください。",
    ),
  );
  remember();
}
function build() {
  if (viewer || unsupported) return;
  try {
    if (
      !window.WebGL2RenderingContext ||
      !drawing.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      })
    )
      throw Error("WebGL 2 unavailable");
    viewer = createViewer(drawing, {
      project: (o) => markers($("labels"), o, s),
      placing: () => placing,
      move,
      light: (light) => change({ light }),
    });
  } catch {
    fallback();
  }
}
const visible = () =>
  watch && !busy && ["eye", "terrain"].includes(s.config.mode);
function project() {
  const { mode } = s.config;
  if (mode === "profile") chart(profile, s);
  if (mode === "plan") markers($("labels"), planView(flat, s, lines), s);
}
function drag(k) {
  if (!viewer || !visible()) return;
  viewer.control(k);
}
function showLight() {
  const { config: c, test, hit, at } = s;
  const current = test.visible;
  const n = count(s.masks[at]);
  $("indicator").dataset.seen = String(current);
  put(
    "focus",
    c.camera +
      " · " +
      labelLed(c.light) +
      "  " +
      (current
        ? t("보임", "Visible", "見える")
        : t("가려짐", "Hidden", "見えない")),
  );
  const distance = focusDist(test.ray.distance),
    d = hit ? focusDist(hit.t * test.ray.distance) : "";
  const why = hit
    ? t(
        "카메라에서 " + d + " 앞 지형에 가려집니다.",
        "Blocked " + d + " from the camera.",
        "カメラから" + d + "先で遮られます。",
      )
    : t(
        "카메라에서 " + distance + " 떨어져 있습니다.",
        "Clear for " + distance + ".",
        "カメラから" + distance + "です。",
      );
  put("reason", why);
  for (const [i, b] of Array.from($("lens").children).entries()) {
    const qty = count(s.masks[i]);
    pressed(b, c.camera === seats[i]);
    b.querySelector("span").textContent = qty + "/7";
    b.setAttribute(
      "aria-label",
      t("카메라 ", "Camera ", "カメラ") + seats[i] + " · " + qty + " / 7",
    );
  }
  for (const [i, btn] of Array.from($("beams").children).entries()) {
    const shown = has(s.masks[at], i);
    pressed(btn, i === c.light - 1);
    btn.className = shown ? "visible" : "blocked";
    const title =
      labelLed(i + 1) +
      " · " +
      (shown
        ? t("보임", "Visible", "見える")
        : t("가려짐", "Hidden", "見えない"));
    btn.title = title;
    btn.setAttribute("aria-label", title);
  }
  const label = timer
    ? t("멈춤", "Pause", "停止")
    : t("하나씩", "Scan", "順に見る");
  $("playBeam").innerHTML = (timer ? "Ⅱ " : "▶ ") + label;
  pressed($("playBeam"), !!timer);
  $("elevation").value = String(c.height);
  put("heightValue", asMeter(c.height));
  const all = s.shot.minimum <= high && s.shot.minimum > c.height;
  const aim = Math.max(low, all ? s.shot.minimum : test.ray.minimum);
  const target = aim > high ? low : aim;
  $("levelStrip").style.setProperty(
    "--fill",
    (100 * (c.height - low)) / (high - low) + "%",
  );
  $("levelStrip").style.setProperty(
    "--goal",
    (100 * (Math.min(high, aim) - low)) / (high - low) + "%",
  );
  $("levelStrip").querySelector("i").hidden = aim > high;
  const reset = aim > high || aim === c.height || (current && !all);
  const to = reset ? s.r.show.start : target;
  $("levelStrip").querySelector("i").hidden = reset;
  $("raise").dataset.height = String(to);
  $("raise").disabled = to === c.height;
  put(
    "raise",
    reset
      ? t("원래 높이", "Initial", "初期値")
      : all
        ? t(
            "모두 " + target + " m",
            "All " + target + " m",
            "全て " + target + " m",
          )
        : t(
            c.light + "번 " + target + " m",
            "#" + c.light + " · " + target + " m",
            c.light + "番 " + target + " m",
          ),
  );
  announce(
    "raise",
    reset
      ? t("처음 높이로 돌아가기", "Reset height", "最初の高さに戻す")
      : all
        ? t(
            "이 위치에서 모두 보이는 최저 높이",
            "Minimum height for all from here",
            "ここから全て見える最低の高さ",
          )
        : t(
            "선택한 조명이 보이는 최저 높이",
            "Minimum height for this light",
            "この光が見える最低の高さ",
          ),
  );
}
function paintView() {
  const { mode, camera, light } = s.config;
  const eye = mode === "eye",
    plan = mode === "plan",
    side = mode === "profile";
  if (!plan && !side && !viewer) {
    build();
    if (unsupported) return;
  }
  stage.dataset.view = mode;
  stage.dataset.city = s.r.city;
  stage.dataset.placing = String(placing);
  for (const button of $("switch").children) {
    const m = button.dataset.mode;
    pressed(button, mode === m);
    button.disabled = unsupported && ["terrain", "eye"].includes(m);
  }
  $("trueScale").hidden = mode !== "terrain";
  $("stageTools").hidden = plan || side;
  $("overview").hidden = eye;
  $("placeA").hidden = eye || side;
  $("tryShape").hidden = !unsupported || side;
  $("stageData").hidden = side;
  $("labels").hidden = side;
  drawing.hidden = plan || side;
  flat.hidden = !plan;
  profile.hidden = !side;
  put(
    "scaleLabel",
    plan
      ? "9.6 × 9.6 km"
      : eye
        ? t("지상 4 m", "Lens 4 m", "地上4 m")
        : t("높이 ×", "Height ×", "標高 ×") +
          scaleFor(s.r.site, scale).toFixed(1),
  );
  put("perspective", camera + " · " + count(s.masks[s.at]) + " / 7");
  put(
    "placeA",
    placing
      ? t("이동 취소", "Cancel move", "移動を中止")
      : t("A 옮기기", "Move A", "Aを移動"),
  );
  pressed($("placeA"), placing);
  put(
    "trueScale",
    scale === "relief"
      ? t("실제 비율", "True scale", "実寸比")
      : t("높이 강조", "Relief", "高さを強調"),
  );
  put(
    "contours",
    lines
      ? t("등고선 숨기기", "Hide contours", "等高線を隠す")
      : t("등고선 표시", "Show contours", "等高線を表示"),
  );
  $("restoreA").disabled = !s.custom;
  pressed($("motion"), motion);
  const helper = placing
    ? t(
        "옮길 지점을 누르세요. 방향키로 100 m씩 이동할 수도 있습니다.",
        "Tap a point or use arrow keys to move A by 100 m.",
        "行き先をタップ。矢印キーで100 mずつ移動できます。",
      )
    : side
      ? t(
          "실선은 시야, 점선은 가려진 구간입니다. 높이를 바꿔 보세요.",
          "Dashes mark the part behind terrain. Try raising the lights.",
          "実線が視線、点線が隠れた区間です。高さを変えましょう。",
        )
      : eye
        ? t(
            "지형 너머의 불빛은 보이지 않습니다. A, B, C를 바꿔 보세요.",
            "Only visible lights appear. Switch cameras to compare.",
            "地形の裏側の光は映りません。カメラを変えてみましょう。",
          )
        : plan
          ? t(
              "위쪽이 북쪽입니다. 번호를 누르면 가려진 위치를 볼 수 있습니다.",
              "North is up. Pick a number to trace its line of sight.",
              "上が北。番号を選ぶと視線を追えます。",
            )
          : t(
              "돌려 보거나 번호를 고르세요. 빨간 고리에서 시야가 막힙니다.",
              "Drag to rotate. Pick a light. A red ring marks the obstruction.",
              "ドラッグで回転。番号を選ぶと遮られる位置に赤い輪が出ます。",
            );
  put("hint", helper);
  showLight();
  viewer?.active(visible());
  if (!side && !plan) {
    try {
      viewer.show(s, { motion, dark, scale, lines });
    } catch {
      fallback();
      return;
    }
  } else project();
}
function remember() {
  clearTimeout(afterRange);
  address({ ...s.config, scale, lines: lines ? 1 : 0 });
}
function change(fields, scan = false, slider = false) {
  clear();
  if (!scan) pause();
  if (fields.mode && ["eye", "profile"].includes(fields.mode)) placing = false;
  if (fields.camera && fields.camera !== "A") placing = false;
  s = current(planChange(s.config, fields));
  paintView();
  const key = shopKey();
  if (key !== last) {
    counter.refresh(s);
    last = key;
  }
  if (slider) {
    clearTimeout(afterRange);
    afterRange = setTimeout(remember, 150);
  } else remember();
}
function shopKey() {
  const { city, height, x, y, limit, choice, phase, camera } = s.config;
  return [lang, city, height, x, y, limit, choice, phase, camera].join("/");
}
function pick(camera) {
  change({ camera });
  if (
    $("scene").getBoundingClientRect().bottom <
    $("counter").getBoundingClientRect().top + 1
  )
    focus("scene", true);
}
function pauseBackground(on) {
  busy = on;
  if (on) {
    pause();
    showLight();
  }
  viewer?.active(visible());
}
const openManual = dialog("manual", "exitHelp", "controls", pauseBackground);
const openLedger = dialog("ledger", "exitBill", "proof", pauseBackground);
const openAlbum = dialog("prints", "exitPrint", "photo", pauseBackground);
function inspect() {
  const n = printAlbum($("postcard"), s, counter.receipt);
  put(
    "printText",
    n +
      " / 7 · " +
      t(
        "무료 사진과 지급된 촬영분만 담았습니다. 공개 지형으로 그린 가상 풍경입니다.",
        "Own shots and paid sets only. The illustrations use public terrain data.",
        "手持ちと支払済みの分だけを、公開地形データから描いています。",
      ),
  );
  openAlbum();
}
function selectRegion(id) {
  section = id;
  put(
    "chapterHint",
    section + 1 + " / " + chapters.length + " · " + t(...chapters[section]),
  );
  const boxes = $("regionsList").children;
  for (let i = 0; i < boxes.length; i++) pressed(boxes[i], i === section);
  const frag = document.createDocumentFragment();
  for (const city of names.slice(id * 5, id * 5 + 5)) {
    const el = document.createElement("button");
    el.dataset.city = city;
    el.innerHTML = `<img loading="lazy" src="assets/festival-${city}.jpg" width="640" height="332" alt=""><b>${cityName(city)} · ${places[city].code}</b><span>${t(...tasks[city])}</span>`;
    el.onclick = () => visit(city);
    pressed(el, s.r.city === city);
    frag.append(el);
  }
  $("lineup").replaceChildren(frag);
}
function chromePage() {
  chrome("navFest", chromePage);
  setup(s);
  $("ticket").dataset.ready = s.config.city;
  $("regionsList").innerHTML = chapters
    .map((c) => `<button>${t(...c)}</button>`)
    .join("");
  for (const [i, node] of Array.from($("regionsList").children).entries())
    node.onclick = () => selectRegion(i);
  selectRegion(section);
  paintView();
  last = shopKey();
  counter.refresh(s);
  remember();
}
const counter = shop({ change, pick, moveScene, focus, inspect });
$("motion").addEventListener("pointerdown", pause);
$("photo").onclick = inspect;
$("printSave").onclick = () => exportImage($("postcard"), s.config.city);
$("controls").onclick = openManual;
$("proof").onclick = () => {
  counter.viewLog();
  openLedger();
};
$("exportRange").onclick = () =>
  saveFile("festival-" + s.config.city + "-heights.csv", rangeCSV(s));
$("exportProfile").onclick = () =>
  saveFile("festival-" + s.config.city + "-sight.csv", profileCSV(s));
$("again").onclick = () => visit(s.r.city);
$("next").onclick = $("nextTown").onclick = () => visit(nextCity(s.r.city));
$("prev").onclick = () => visit(nextCity(s.r.city, -1));
$("route").onchange = () => visit($("route").value);
for (const button of $("switch").children)
  button.onclick = () => change({ mode: button.dataset.mode });
for (const button of $("lens").children)
  button.onclick = () => change({ camera: button.dataset.seat });
for (let i = 1; i <= lights; i++) {
  const btn = document.createElement("button");
  btn.textContent = i;
  btn.dataset.light = i;
  btn.onclick = () => change({ light: i });
  $("beams").append(btn);
}
$("playBeam").onclick = () => {
  if (timer) pause();
  else {
    const advance = () =>
      change({ light: (s.config.light % lights) + 1 }, true);
    advance();
    timer = setInterval(advance, 2100);
  }
  showLight();
};
$("elevation").oninput = (e) =>
  change({ height: Number(e.target.value) }, false, true);
$("elevation").onchange = remember;
$("raise").onclick = () =>
  change({ height: Number($("raise").dataset.height) });
$("trueScale").onclick = () => {
  scale = scale === "relief" ? "true" : "relief";
  change({});
};
$("contours").onclick = () => {
  lines = !lines;
  change({});
  $("manual").close();
};
$("restoreA").onclick = () => {
  const [x, y] = s.r.show.cameras[0];
  placing = false;
  change({ x, y, camera: "A" });
  $("manual").close();
};
$("placeA").onclick = () => {
  placing = !placing;
  change({ camera: "A" });
  if (placing) (flat.hidden ? drawing : flat).focus({ preventScroll: true });
};
$("tryShape").onclick = () => {
  unsupported = false;
  change({ mode: "terrain" });
};
$("zoomIn").onclick = () => drag("in");
$("zoomOut").onclick = () => drag("out");
$("homeView").onclick = () => drag("home");
$("overview").onclick = () => drag("all");
const pointer = (e) => {
  if (placing) {
    move(mapPoint(flat, e));
    return;
  }
  const [x, y] = mapPoint(flat, e);
  const d = ([a, b]) => Math.hypot(x - a, y - b);
  const choices = [
    ...s.r.show.lamps.map((a, j) => [d(a), { light: j + 1 }]),
    ...s.cameras.map((p) => [d(p.position), { camera: p.name }]),
  ].sort(([a], [b]) => a - b);
  if (choices[0][0] <= 4) change(choices[0][1]);
};
flat.addEventListener("click", pointer);
function keys(e) {
  const u = {
    ArrowUp: [0, -1, "up"],
    ArrowDown: [0, 1, "down"],
    ArrowLeft: [-1, 0, "left"],
    ArrowRight: [1, 0, "right"],
  };
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "Escape" && placing) {
    placing = false;
    change({});
    return;
  }
  if (e.key in u) {
    const [dx, dy, act] = u[e.key];
    e.preventDefault();
    if (placing) {
      move([s.config.x + dx, s.config.y + dy]);
      placing = true;
      paintView();
    } else if (s.config.mode === "plan")
      change({ light: ((s.config.light + dx + dy + 6) % 7) + 1 });
    else drag(act);
    return;
  }
  if (e.key === "Enter" && placing) {
    placing = false;
    change({});
    return;
  }
  if (/^[1-7]$/.test(e.key)) {
    change({ light: Number(e.key) });
    return;
  }
  if (["+", "=", "-", "0"].includes(e.key)) {
    e.preventDefault();
    drag(e.key === "0" ? "home" : e.key === "-" ? "out" : "in");
  }
}
flat.onkeydown = keys;
drawing.onkeydown = keys;
drawing.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fallback();
});
const observer = new ResizeObserver(project);
observer.observe(stage);
const inter = new IntersectionObserver(([item]) => {
  watch = item.isIntersecting;
  if (!watch && timer) {
    pause();
    showLight();
  }
  viewer?.active(visible());
});
inter.observe(stage);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && timer) {
    pause();
    showLight();
  }
});
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) {
    pause();
    viewer?.dispose();
    observer.disconnect();
    inter.disconnect();
  }
});
chromePage();
