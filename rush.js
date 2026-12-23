import { traffic } from "./rush-view.js";
import { prepare, simulateRush, peak } from "./rush-model.js";
import { crossings } from "./portal-model.js";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const data = await (await fetch("seoul.json")).json();
const drivers = prepare(data.nodes);
let view;
try {
  view = traffic($("world"), data);
} catch (e) {
  $("load").textContent = "WebGL 2와 Three.js 설치 상태를 확인하세요.";
  throw e;
}
let t = 350,
  playing = !reducedMotion,
  day = false,
  end,
  pair,
  closed,
  busiest;
const min = (s) => (s / 60).toFixed(1) + "분";
const clock = (s) =>
  [Math.floor(s / 60), Math.floor(s % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
$("close").replaceChildren(
  ...crossings.map((k, i) => new Option(k + " 차단", i)),
  new Option("모두 개방", -1),
);
function chart() {
  const el = $("graph"),
    w = (el.width = el.clientWidth * 2),
    h = (el.height = el.clientHeight * 2),
    g = el.getContext("2d");
  const max = Math.max(...pair.map((r) => Math.max(...r.series)), 1);
  g.font = "22px system-ui";
  g.fillStyle = day ? "#394d61" : "#b3cce2";
  for (let x = 0; x < end; x += w < 1100 ? 600 : 300)
    g.fillText(x / 60 + "분", (x / end) * w, h - 4);
  for (let i = 1; i >= 0; i--) {
    const color = getComputedStyle(document.body)
      .getPropertyValue(i ? "--b" : "--a")
      .trim();
    const s = pair[i].series;
    g.beginPath();
    for (let j = 0; j <= end; j++)
      g.lineTo((j / end) * w, h - 38 - ((s[j] || 0) / max) * (h - 50));
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.stroke();
    g.lineTo(w, h - 38);
    g.lineTo(0, h - 38);
    g.closePath();
    g.fillStyle = color + "28";
    g.fill();
  }
  g.fillRect(0, 0, 0, 0);
  g.fillStyle = day ? "#192038" : "#fff";
  g.fillRect((t / end) * w, 0, 3, h - 30);
}
function paint(force = true, instant = false) {
  const frame = view.render(pair, t, closed, force, instant);
  if (!frame) return;
  $("clock").textContent = clock(t);
  $("time").value = t;
  $("play").textContent = playing
    ? "Ⅱ 정지"
    : t >= end
      ? "다시 재생"
      : "▶ 재생";
  frame.forEach(({ queued, arrived, moving }, i) => {
    document.querySelectorAll("#cards strong")[i].textContent =
      queued + "대 대기";
    document.querySelectorAll("#cards span")[i].textContent =
      "주행 " + moving.length + " · 도착 " + arrived;
  });
  chart();
}
function overview() {
  $("hint").textContent = "빨강은 진입 대기 차량 · 드래그로 동시 회전";
  view.wide();
  $("auto").setAttribute("aria-pressed", false);
  paint();
}
function track() {
  $("hint").textContent = "평행 도시에서 가장 긴 대기열 추적 · 단위 대";
  view.track();
  $("auto").setAttribute("aria-pressed", true);
  paint(true, true);
}
function run() {
  closed = +$("close").value;
  pair = [-1, closed].map((k) =>
    simulateRush(drivers, k, +$("cap").value, $("route").value === "on"),
  );
  const [a, b] = pair;
  end = Math.max(a.duration, b.duration);
  t = Math.min(t, end);
  $("time").max = end;
  busiest = peak(b);
  $("name").textContent = $("close").selectedOptions[0].text;
  const effects = b.runs.map((r, i) => r.seconds - a.runs[i].seconds);
  const better = effects.filter((d) => d < -0.05).length,
    worse = effects.filter((d) => d > 0.05).length;
  const max = effects.indexOf(Math.max(...effects));
  $("driver").onclick = () => {
    const r = b.runs[max];
    view.follow(max);
    t = r.p.depart;
    playing = !reducedMotion;
    $("auto").setAttribute("aria-pressed", false);
    $("hint").textContent =
      "#" +
      (max + 1) +
      " · 기존 " +
      min(a.runs[max].seconds) +
      " / 평행 " +
      min(r.seconds);
    paint();
  };
  $("facts").innerHTML = [
    ["평균 통행시간 · 기존 → 평행", min(a.mean) + " → " + min(b.mean)],
    ["평균 진입 대기 · 기존 → 평행", min(a.wait) + " → " + min(b.wait)],
    ["가장 오래 늘어난 통행 · #" + (max + 1), "+" + min(effects[max])],
    [
      "시간 단축 / 동일 / 증가 (명)",
      better + " / " + (drivers.length - better - worse) + " / " + worse,
    ],
    ["평행 도시 최장 대기열 · " + clock(busiest.time), busiest.count + "대"],
    ["출발 시 혼잡을 피해 경로 변경", a.reroutes + " → " + b.reroutes + "대"],
  ]
    .map(([title, value]) => `<div>${title}<strong>${value}</strong></div>`)
    .join("");
  $("ways").innerHTML = crossings
    .map((name, k) => {
      const [l, r] = pair.map(
        (result) => result.runs.filter((run) => run.path.k === k).length,
      );
      return `<div>${name}<p>${l} → ${r}대</p><i style="width:${l / 20.4}%"></i><i style="width:${r / 20.4}%"></i></div>`;
    })
    .join("");
  $("lineA").textContent = "기존 최대 " + Math.max(...a.series) + "대";
  $("lineB").textContent = "평행 최대 " + Math.max(...b.series) + "대";
  overview();
}
$("peak").onclick = () => {
  t = busiest.time;
  playing = false;
  track();
};
$("auto").onclick = track;
$("wide").onclick = overview;
$("theme").onclick = () => {
  day = !day;
  document.body.classList.toggle("day", day);
  $("theme").textContent = day ? "☾ 야경" : "☀ 주간";
  view.theme(day);
  paint();
};
$("play").onclick = () => {
  if (t >= end) t = 0;
  playing = !playing;
  paint();
};
$("time").oninput = () => {
  t = +$("time").value;
  playing = false;
  paint();
};
$("graph").onclick = (e) => {
  t = (e.offsetX / $("graph").clientWidth) * end;
  playing = false;
  paint();
};
$("reset").onclick = () => {
  t = 0;
  playing = !reducedMotion;
  overview();
};
for (const key of ["close", "cap", "route"]) $(key).onchange = run;
$("csv").onclick = () => {
  const a = document.createElement("a");
  const lines = [
    "synthetic,closed,capacity_factor,adaptive,id,depart_s,original_gate,scenario_gate,original_s,scenario_s,original_wait_s,scenario_wait_s",
  ];
  pair[0].runs.forEach((r, i) => {
    const s = pair[1].runs[i];
    lines.push(
      [
        true,
        closed,
        $("cap").value,
        $("route").value,
        r.p.id,
        r.p.depart,
        r.path.k,
        s.path.k,
        r.seconds,
        s.seconds,
        r.wait,
        s.wait,
      ].join(","),
    );
  });
  a.href = URL.createObjectURL(new Blob([lines.join("\n")]));
  a.download = "rush.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
view.theme(false);
run();
$("load").hidden = true;
let last = performance.now();
function tick(now) {
  if (playing && now - last >= 40) {
    t = Math.min(
      end,
      t + (Math.min(now - last, 500) * parseInt($("speed").value)) / 1000,
    );
    if (t === end) playing = false;
    paint();
    last = now;
  } else if (!playing) {
    last = now;
    paint(false);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (location.search === "?render")
  window.seekRush = (s) => {
    playing = false;
    t = s;
    paint();
  };
const preset = new URLSearchParams(location.search).get("view");
if (preset === "peak") $("peak").click();
if (preset === "driver") $("driver").click();
