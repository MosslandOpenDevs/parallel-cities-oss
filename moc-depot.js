import {
  $,
  t,
  lang,
  motion,
  announce,
  pressed,
  address,
  args,
  put,
  chrome,
  dialog,
} from "./world-ui.js";
import {
  settings,
  cities,
  days,
  methods,
  budgets,
  fees,
  shifts,
  compare,
  smallestMargin,
  money,
  goal,
} from "./moc-depot-model.js";
import {
  text,
  attributes,
  rule,
  explain,
  presets,
  conclusion,
} from "./moc-depot-copy.js";
import { node, panels, tab, detail } from "./moc-depot-panels.js";
import { instant, viewer } from "./moc-depot-view.js";

const raw = Object.fromEntries(new URLSearchParams(location.search));
const standalone = false;
let c = settings(raw),
  m = compare(c),
  min = smallestMargin(c);
let which = panels.includes(raw.tab) ? raw.tab : "energy";
let at =
  /^\d{1,3}$/.test(raw.at) && Number(raw.at) <= 180 ? Number(raw.at) : 180;
let mode = raw.view !== "2d",
  playing = false,
  raf = 0;
const show = viewer((value) => {
  mode = value;
  paint();
  save();
});
function save() {
  address({
    ...c,
    at: Math.floor(at),
    view: mode && show.ready ? "3d" : "2d",
    tab: which,
  });
}
function scrollToEl(id, focus) {
  const target = $(id);
  if (focus) $(focus).focus({ preventScroll: true });
  target.scrollIntoView({
    block: "start",
    behavior: motion ? "smooth" : "instant",
  });
}
const controls = {
  replace: (patch) => change(patch),
  case(patch) {
    change(patch);
    scrollToEl("lab", "city");
  },
  inspect(tick) {
    seek(tick);
    scrollToEl("left", "minutes");
  },
};
function inspect(key, scroll = true) {
  which = key;
  if (scroll) pause();
  detail(m, which, controls);
  markStep(instant(m, at, false));
  save();
  if (scroll) scrollToEl("inspector", "inspectorName");
}
for (const id of panels) $(tab(id)).onclick = () => inspect(id, false);
$("toOrders").onclick = () => inspect("charges");
$("toDates").onclick = () => inspect("history");
const openSettings = dialog("setup", "cancel", "change");
function options(id, values, format = String, choice = c[id]) {
  const select = $(id);
  select.replaceChildren(
    ...values.map((v) => new Option(format(v), String(v))),
  );
  select.value = String(choice);
}
$("city").onchange = () => change({ city: $("city").value });
function modify() {
  pause();
  save();
  options("date", days);
  options("budget", budgets, (n) => n + " MOC");
  options(
    "start",
    shifts,
    (n) => String(n).padStart(2, "0") + m.stamps[0].slice(-3),
  );
  options("fee", fees, (n) => n + " MOC");
  openSettings();
}
$("change").onclick = modify;
$("params").onsubmit = (e) => {
  e.preventDefault();
  const next = Object.fromEntries(
    ["date", "start", "budget", "fee"].map((id) => [id, $(id).value]),
  );
  $("setup").close();
  change(next);
};
function advance(step) {
  switch (step) {
    case "margin":
      return change({ margin: min.margin, method: "report" });
    case "fix":
      return change({ bill: "fixed" });
    case "budget":
      return change({ method: "guard", budget: "1.800" });
    case "other":
      return change({ city: "auckland", bill: "ok" });
    case "report":
    case "guard":
      return change({ method: step });
    case "settings":
      return modify();
    default:
      return inspect(step);
  }
}
function change(patch, keepTime = false) {
  pause();
  if (!keepTime) at = 180;
  const old = c;
  c = settings({ ...old, ...patch });
  m = compare(c);
  if (!m.selected.grid && c.bill !== "ok") {
    c = { ...c, bill: "ok" };
    m = compare(c);
  }
  if (["city", "date", "budget", "fee", "start"].some((k) => old[k] !== c[k]))
    min = smallestMargin(c);
  render();
}
function updateMargin(n) {
  change({ margin: Math.max(0, Math.min(150, n)), method: "report" }, true);
}
$("margin").oninput = (e) => updateMargin(Number(e.target.value));
$("less").onclick = () => updateMargin(c.margin - 1);
$("more").onclick = () => updateMargin(c.margin + 1);
const buttons = methods.map((id) => {
  const b = node("button", null, "modeRow");
  b.dataset.method = id;
  b.append(node("b"), node("span"), node("strong"));
  b.onclick = () => change({ method: id });
  return b;
});
$("rules").append(...buttons);
const ticks = [0, 60, 120, 180].map((value) => {
  const button = node("button");
  button.dataset.minute = value;
  button.onclick = () => seek(value);
  return button;
});
$("tickLabels").append(...ticks);
function decision() {
  const sums = m.scenarios;
  const msg = conclusion(m, min);
  put("runTitle", t("3시간 후 결과", "Three-hour result", "3時間後の結果"));
  put("limit", t("예산 ", "Budget ", "予算 ") + c.budget + " MOC");
  put("reason", msg.headline);
  put("answer", msg.detail);
  put("tryNext", msg.action + " →");
  $("tryNext").dataset.task = msg.task;
  $("tryNext").onclick = () => advance(msg.task);
  buttons.forEach((b, i) => {
    const id = methods[i],
      s = sums[id];
    b.children[0].textContent = rule()[id];
    b.children[1].textContent = s.complete + " / 2";
    b.children[2].textContent = money(s.committed);
    b.dataset.ready = s.complete;
    b.title = explain()[id];
    pressed(b, c.method === id);
  });
  $("margin").value = String(c.margin);
  put("guideWh", c.margin + " Wh");
  $("margin").setAttribute("aria-valuetext", c.margin + " Wh");
  $("less").disabled = c.margin === 0;
  $("more").disabled = c.margin === 150;
  put(
    "marginHint",
    c.method === "report"
      ? t(
          "직전 3일의 같은 시간대 발전량을 참고해요. 낮게 잡을수록 미리 전기를 삽니다.",
          "Use the last three days as a guide. A lower estimate can bring purchases forward.",
          "過去3日の同じ時間帯が目安。予想を低くすると早めに買います。",
        )
      : t(
          "숫자를 조절하면 AI 자료를 활용해 충전합니다.",
          "Adjust to switch to the AI report.",
          "数値を調整するとAI資料を使います。",
        ),
  );
}
function markStep(frame) {
  if (which !== "energy") return;
  [...$("steps").children].forEach((el, i) => pressed(el, frame.t === i));
}
const add = (a) => a[0] + a[1];
let previous = "";
function paint() {
  const f = instant(m, at, playing && motion);
  show.set(m, f, mode);
  if (previous === f.time) return;
  previous = f.time;
  put("clock", f.time);
  $("minutes").value = String(Math.floor(at));
  $("minutes").setAttribute("aria-valuetext", f.time);
  $("minutes").style.setProperty("--done", at / 1.8 + "%");
  ticks.forEach((button, i) => {
    if (Math.floor(at) === i * 60) button.setAttribute("aria-current", "time");
    else button.removeAttribute("aria-current");
  });
  put(
    "sourceInfo",
    m.stamps[f.t] +
      "–" +
      m.stamps[f.t + 1] +
      " · " +
      t("배분", "Allocation", "配分"),
  );
  put("sunNow", t("태양광 ", "Solar ", "太陽光 ") + add(f.solar) + " Wh");
  put("gridNow", t("구매 ", "Grid ", "購入 ") + add(f.paid) + " Wh");
  for (const [i, id] of ["a", "b"].entries()) {
    const v = f.current[i],
      due = at >= (i + 2) * 60,
      full = v === goal;
    $(id + "Bar").style.width = (v / goal) * 100 + "%";
    $(id + "Bay").dataset.condition = due
      ? full
        ? "out"
        : "late"
      : full
        ? "ready"
        : "filling";
    put(id + "Charge", v + " / " + goal + " Wh");
    put(
      id + "Status",
      due
        ? full
          ? t("출발", "Left", "出発")
          : t("미출발", "Missed", "未出発")
        : full
          ? t("준비 완료", "Ready", "準備完了")
          : at === 0 || !(f.paid[i] + f.solar[i])
            ? t("대기", "Waiting", "待機")
            : t("충전 중", "Charging", "充電中"),
    );
  }
  markStep(f);
}
function playback() {
  const caption = playing
    ? t("일시정지", "Pause", "一時停止")
    : at >= 180
      ? t("다시 보기", "Replay", "再生")
      : t("재생", "Play", "再生");
  put("play", (playing ? "Ⅱ " : "▶ ") + caption);
  announce("play", caption);
  $("play").dataset.running = String(playing);
}
function pause() {
  if (!playing) return;
  cancelAnimationFrame(raf);
  playing = false;
  at = Math.floor(at);
  previous = "";
  paint();
  playback();
  save();
}
function seek(n) {
  pause();
  at = n;
  paint();
  playback();
  save();
}
$("minutes").oninput = (e) => seek(Number(e.target.value));
$("play").onclick = () => {
  if (playing) return pause();
  if (at >= 180) at = 0;
  playing = true;
  playback();
  let last = performance.now();
  function step(now) {
    if (!playing) return;
    const delta = now - last;
    if (delta >= (motion ? 28 : 240)) {
      at = Math.min(180, at + Math.min(delta, 550) * 0.012);
      last = now;
      paint();
      if (at === 180) return pause();
    }
    raf = requestAnimationFrame(step);
  }
  paint();
  raf = requestAnimationFrame(step);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("pagehide", pause);

let rendered = "";
function navigation() {
  chrome("navDepot", render);
  for (const [k, v] of Object.entries(text())) put(k, v);
  for (const [k, v] of Object.entries(attributes())) announce(k, v);
  document.title = $("title").textContent + " · Parallel Cities";
  put(
    "strap",
    t(
      "일사량 기록 · 모의 MOC 결제",
      "Solar history · Simulated MOC",
      "日射量の記録 · 模擬MOC決済",
    ),
  );
  announce("motion", $("motion").textContent);
  put(
    "motion",
    motion
      ? t("동작 끄기", "Motion off", "動きオフ")
      : t("동작 켜기", "Motion on", "動きオン"),
  );
  pressed($("motion"), motion);
  const ids = [...cities].sort((a, b) => a[lang].localeCompare(b[lang], lang));
  options(
    "city",
    ids.map((x) => x.id),
    (id) => ids.find((x) => x.id === id)[lang],
    c.city,
  );
  $("shortcuts").replaceChildren(
    ...presets().map(([caption, config]) => {
      const button = node("button", caption);
      button.dataset.example = config.city;
      button.onclick = () => {
        $("setup").close();
        change(settings(config));
      };
      return button;
    }),
  );
  if (standalone) {
    put("navHome", t("결제 실험", "Payment lab", "決済実験"));
    put("atlas", t("결제 실험으로", "Payment lab", "決済実験へ") + " →");
    $("navDiscover").hidden = true;
    $("navDiscover").href = "index.html" + args();
  }
  rendered = lang + "-" + args();
}
function render() {
  if (rendered !== lang + "-" + args()) navigation();
  const path = args() + "&city=" + c.city;
  $("city").value = c.city;
  $("source").href = m.city.source;
  $("atlas").href = standalone ? "index.html" + args() : "discover.html" + path;
  $("navDiscover").href = $("atlas").href;
  $("navHome").href = standalone
    ? "moc.html" + args() + "&scene=robot"
    : "world.html" + path + "&topic=solar&date=" + c.date + "&hour=" + c.start;
  put("dateChoice", c.date);
  ticks.forEach((el, i) => (el.textContent = m.stamps[i]));
  ["a", "b"].forEach((id, i) =>
    put(id + "Deadline", m.stamps[i + 2] + t(" 출발 예정", " due", "出発予定")),
  );
  decision();
  detail(m, which, controls);
  previous = "";
  paint();
  playback();
  save();
  $("lab").dataset.ready = "true";
}
render();
