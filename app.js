import { explore } from "./explorer.js";
import { panorama, trace } from "./panorama.js";
let layer;
import { terrain } from "./scenery.js";
import { compare } from "./model.js";
let background, analysis;
import { vote, simulate } from "./model.js";
const $ = (id) => document.getElementById(id),
  person = $("person"),
  mode = $("mode"),
  bar = $("timeline");
const maps = [...document.querySelectorAll("main canvas")];
let base = await (await fetch("city.json")).json(),
  city,
  results,
  t = 0,
  running = true,
  end;
import { district, journey } from "./district.js";
const defaults = structuredClone(base);
let day = localStorage.getItem("pcTheme") !== "dark",
  camera,
  style = "iso",
  all = false,
  board;
function rebuild() {
  document.documentElement.dataset.theme = day ? "light" : "dark";
  $("theme").textContent = day ? "☾ 다크 모드" : "☀ 라이트 모드";
  for (const key of ["iso", "top", "sunset"])
    $(key).setAttribute("aria-pressed", style === key);
  $("crowd").setAttribute("aria-pressed", all);
  if (style !== "sunset") board = district(city, results, camera, day);
}
function selectView(key) {
  style = key;
  if (key === "sunset") all = false;
  camera = {
    angle: key === "top" ? 0 : -14,
    tilt: key === "top" ? 1 : 0.61,
    zoom: 1.05,
  };
  if (city) {
    rebuild();
    draw();
  }
}
selectView("iso");
for (const key of ["iso", "top", "sunset"])
  $(key).onclick = () => selectView(key);
$("home").onclick = () => selectView("iso");
$("crowd").onclick = () => {
  all = !all;
  if (style === "sunset") selectView("iso");
  else rebuild();
  draw();
};
$("theme").onclick = () => {
  day = !day;
  localStorage.setItem("pcTheme", day ? "light" : "dark");
  rebuild();
  draw();
};
for (const key of ["minus", "plus"])
  $(key).onclick = () => {
    if (style === "sunset") selectView("iso");
    camera.zoom = Math.max(
      0.7,
      Math.min(2.2, camera.zoom + (key === "plus" ? 0.15 : -0.15)),
    );
    rebuild();
    draw();
  };
const scene = $("scene");
$("full").hidden = !document.fullscreenEnabled;
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("stage").requestFullscreen();

let drag, frame;
scene.onpointerdown = (e) => {
  if (style === "sunset") return;
  scene.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, camera.angle, camera.tilt];
};
scene.onlostpointercapture = () => (drag = null);
scene.onpointermove = (e) => {
  if (!drag) return;
  camera.angle = drag[2] + (e.clientX - drag[0]) * 0.28;
  camera.tilt = Math.min(
    1,
    Math.max(0.35, drag[3] + (e.clientY - drag[1]) / 300),
  );
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = null;
      rebuild();
      draw();
    });
};
$("snapshot").onclick = () => {
  const a = document.createElement("a");
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = scene.width;
  exportCanvas.height = scene.height + 104;
  const g = exportCanvas.getContext("2d");
  g.drawImage(scene, 0, 0);
  g.fillStyle = "#112442";
  g.fillRect(0, 920, 2240, 104);
  g.fillStyle = "white";
  g.font = "bold 34px system-ui";
  g.fillText(
    "PARALLEL CITIES   /   합성 실험      " +
      $("story").textContent +
      "     ·     " +
      results
        .map(
          (r) =>
            r.election.winner +
            "  " +
            r.trips[person.selectedIndex].minutes +
            "분",
        )
        .join("     /     "),
    50,
    985,
  );
  a.href = exportCanvas.toDataURL();
  a.download = "parallel-cities.png";
  a.click();
};
$("pref").replaceChildren(
  ...["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"].map(
    (v) => new Option([...v].join(" › "), v),
  ),
);
const roads = ["north", "south", "cross"];
function refreshLab() {
  $("pref").value = city.residents[person.selectedIndex][0];
  $("budget").value = city.budget;
  $("demand").value = "";
  for (const key of roads) {
    const el = $(key);
    el.min = Math.min(1, city.roads[key]);
    el.max = Math.max(key === "cross" ? 15 : 10, city.roads[key]);
    el.step = Number.isInteger(city.roads[key]) ? "1" : "any";
    el.value = city.roads[key];
    el.oninput = () => {
      el.nextElementSibling.textContent =
        (+el.value).toFixed(1).replace(/\.0$/, "") + "분";
    };
    el.oninput();
  }
  $("choices").replaceChildren(
    ...[..."ABC"].map((winner) => {
      const b = document.createElement("button");
      b.disabled = city.cost[winner] > city.budget;
      const r = b.disabled
        ? null
        : simulate(city, { rule: "scenario", winner, rounds: [] });
      b.innerHTML =
        "<span>" +
        winner +
        "</span><span>" +
        city.cost[winner] +
        "</span><span>" +
        (r
          ? +(r.districts.N.saved + r.districts.S.saved).toFixed(1) + "분"
          : "예산 초과") +
        "</span>";
      b.setAttribute("aria-pressed", winner === results[1].election.winner);
      b.onclick = () => {
        $("right").value = winner;
        $("apply").click();
      };
      return b;
    }),
  );
}
$("update").onclick = () => {
  const c = structuredClone(city);
  for (const k of roads) c.roads[k] = Number($(k).value);
  c.budget = Number($("budget").value);
  c.residents[person.selectedIndex][0] = $("pref").value;
  if ($("demand").value)
    for (const row of c.residents)
      row[3] = ($("demand").value === "east" ? Math.max : Math.min)(...c.shops);
  try {
    setup(c, 0);
    // The outcome stays beside the button that asked for it.
    const names = { plurality: "최다 득표", runoff: "결선 투표" };
    $("notice").textContent =
      "재투표 완료 · " +
      results
        .map(({ election: { rule, winner } }) => names[rule] + " " + winner)
        .join(", ") +
      " 당선 · " +
      $("story").textContent;
  } catch {
    $("notice").textContent =
      "당선 후보의 건설비를 충당할 수 있는 예산을 입력하세요.";
  }
};
$("restore").onclick = () => {
  setup(defaults, 0);
  $("notice").textContent = "기본 조건을 복원했습니다.";
};
$("pin").onclick = () => {
  try {
    localStorage.setItem(
      "pcRun",
      JSON.stringify({
        city,
        votes: results.map((r) => r.election),
        resident: person.selectedIndex,
        time: t,
      }),
    );
    $("notice").textContent = "실험을 저장했습니다.";
  } catch {
    $("notice").textContent = "저장 공간을 확인하세요.";
  }
};
$("recall").onclick = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("pcRun"));
    setup(saved.city, 4, saved.votes);
    person.selectedIndex = saved.resident;
    restart();
    window.seek(saved.time);
    $("notice").textContent = "저장한 조건과 투표 결과를 복원했습니다.";
  } catch {
    $("notice").textContent = "복원할 실험이 없습니다.";
  }
};

function setup(
  input = base,
  idx = mode.selectedIndex,
  external,
  preview = false,
) {
  const c = structuredClone(input);
  if (idx === 6) c.residents.find((x) => x[0] === "CBA")[0] = "CAB";
  if (idx === 1) {
    const b = c.residents.find((x) => x[0] === "BCA");
    if (!b) throw Error();
    b[0] = "ABC";
  }
  const votes = external || [
    vote(c, idx === 3 ? "runoff" : "plurality"),
    vote(c, idx === 2 ? "plurality" : "runoff"),
  ];
  const next = votes.map((e) => simulate(c, e));
  base = input;
  city = c;
  results = next;
  background = terrain(c);
  layer = panorama(c, next);
  rebuild();
  analysis = compare(next);
  for (const k of ["left", "right"]) {
    const sel = $(k);
    sel.replaceChildren(
      ...[..."ABC"].map((x) => {
        const option = new Option(x + " 다리 · " + c.cost[x], x);
        option.disabled = c.cost[x] > c.budget;
        return option;
      }),
    );
    sel.value = next[k === "left" ? 0 : 1].election.winner;
  }
  mode.selectedIndex = idx;
  const old = person.selectedIndex;
  person.replaceChildren(
    ...c.residents.map(
      (_, i) => new Option("주민 #" + String(i + 1).padStart(2, "0")),
    ),
  );
  person.selectedIndex = old >= 0 && old < c.residents.length ? old : 0;
  if (!preview)
    explore(c, (d, a, b, index = person.selectedIndex) => {
      const original = base;
      person.selectedIndex = index;
      setup(
        d.input,
        5,
        [a, b].map((winner) => ({ winner, rule: "scenario", rounds: [] })),
        true,
      );
      base = original;
      $("why").textContent =
        "수요 분석 · " +
        (d.offset
          ? (d.offset < 0 ? "서쪽 " : "동쪽 ") + Math.abs(d.offset) + "칸"
          : "현재 위치") +
        " · " +
        a +
        " → " +
        b +
        " 다리 비교";
      $("story").scrollIntoView();
    });
  restart();
}
function restart() {
  refreshLab();
  end = Math.max(...results.map((a) => a.trips[person.selectedIndex].minutes));
  bar.max = end;
  report();
  const idx = mode.selectedIndex;
  const [l, r] = results.map((a) => a.trips[person.selectedIndex]);
  const diff = +(l.minutes - r.minutes).toFixed(2);
  const standard =
    base.residents.map((x) => x[0]).join() ===
      "ABC,ABC,ABC,ABC,BCA,BCA,BCA,CBA,CBA" &&
    base.cost.A <= base.budget &&
    base.cost.B <= base.budget &&
    [0, 6].includes(idx);
  $("flip").hidden = !standard;
  $("flip").textContent =
    idx === 6 ? "↶ 원래 투표로 돌아가기" : "주민 8의 2순위를 A로 바꿔보기 ↗";
  $("story").textContent =
    diff === 0
      ? "두 도시의 출근시간이 같아졌습니다"
      : "주민 " + l.id + "의 출근길, " + Math.abs(diff) + "분 차이";
  $("why").textContent = standard
    ? idx === 6
      ? "C 지지자 두 명이 A와 B에 한 표씩. 결선도 A가 5표로 승리합니다."
      : "A 4표 · B 3표 · C 2표. 결선에서 C의 두 표가 B로 옮겨가면 B가 이깁니다."
    : "같은 주민이 같은 시각에 출발합니다. 두 도시의 경로를 한 지도에 겹쳤습니다.";
  document.querySelectorAll("#race div").forEach((el, i) => {
    const { rule, winner } = results[i].election;
    const name =
      { plurality: "최다 득표", runoff: "결선 투표", scenario: "직접 배치" }[
        rule
      ] || "외부 결과";
    const u = [l, r][i];
    el.innerHTML =
      name +
      " · " +
      (u.via ? winner + " 다리" : "기존 다리") +
      "<span></span><progress max='" +
      end +
      "' aria-label='" +
      name +
      "'></progress>";
  });
  t = 0;
  running = true;
  draw();
}
const ink = "#101e32",
  white = "#f4f8ff",
  gray = "#adc1db";
function card(canvas, a, i, time) {
  const g = canvas.getContext("2d"),
    color = day ? (i ? "#0051d8" : "#cb4007") : i ? "#61efd0" : "#ffb16e";
  g.setTransform(2, 0, 0, 2, 0, 0);
  function box(x, y, w, h, c, r = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function txt(s, x, y, n, c = white, b = 650) {
    g.fillStyle =
      day && (y < 110 || y > 360)
        ? c === white
          ? "#132944"
          : c === gray
            ? "#52667b"
            : c
        : c;
    g.font = b + " " + n + "px system-ui";
    g.fillText(s, x, y);
  }
  const { winner: w, rule, rounds } = a.election,
    u = a.trips[person.selectedIndex],
    X = (n) => 35 + n * 50;
  box(0, 0, 520, 450, day ? "#fff" : ink);
  txt(
    { plurality: "최다 득표", runoff: "결선 투표", scenario: "직접 선택" }[
      rule
    ] || rule,
    22,
    36,
    20,
  );
  txt("BRIDGE " + w, 22, 69, 24, color);
  g.textAlign = "right";
  txt(+u.minutes.toFixed(2) + "분", 498, 60, 38, color);
  g.textAlign = "left";
  txt(
    rule === "scenario"
      ? "가상 배치 · 투표 미적용"
      : rounds
          .map((r) =>
            Object.entries(r)
              .map(([k, v]) => k + " " + v)
              .join("   "),
          )
          .join("   →   ")
          .slice(0, 48),
    23,
    94,
    15,
    gray,
  );
  g.drawImage(background, 0, 110, 520, 250);
  for (const k of ["old", "A", "B", "C"]) {
    const x = X(k === "old" ? 0 : city.sites[k]);
    const active = k === w;
    if (active || k === "old") {
      box(x - 10, 168, 20, 133, "#081527aa");
      box(x - 8, 166, 16, 137, active ? color : gray);
      box(x - 6, 166, 12, 137, ink);
      for (let y of [191, 270]) {
        box(x - 12, y, 24, 5, white, 1);
        for (let j of [-1, 1]) box(x + j * 10 - 2, y - 9, 4, 14, gray, 1);
      }
    } else {
      for (let y = 200; y < 270; y += 8) box(x - 1, y, 2, 4, "#a4d6f9aa");
    }
    if (k !== "old") {
      const a = x + (active ? (x > 460 ? -34 : 34) : 0);
      box(a - 14, 220, 28, 28, active ? color : ink, 14);
      txt(k, a - 6, 240, 16, active ? (day ? white : ink) : gray);
    }
  }
  let y = u.bank === "N" ? 158 : 311,
    z = 469 - y;
  const pts = [
    [X(u.home), y],
    [X(u.via), y],
    [X(u.via), z],
    [X(u.work), z],
  ];
  const durations = [
    Math.abs(u.home - u.via) *
      (y === 158 ? city.roads.north : city.roads.south),
    city.roads.cross,
    Math.abs(u.work - u.via) *
      (z === 158 ? city.roads.north : city.roads.south),
  ];
  let pos = pts[0],
    left = time;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(...pos);
  durations.forEach((d, j) => {
    let p = pts[j],
      q = pts[j + 1];
    g.lineTo(...q);
    if (left >= 0)
      pos = q.map(
        (v, k) => p[k] + (v - p[k]) * (d ? Math.min(1, left / d) : 1),
      );
    left -= d;
  });
  for (let [width, c] of [
    [10, ink],
    [5, color],
  ]) {
    g.lineWidth = width;
    g.strokeStyle = c;
    g.stroke();
  }
  g.save();
  g.shadowColor = color;
  g.shadowBlur = 15;
  g.beginPath();
  g.moveTo(...pts[0]);
  let remaining = time;
  durations.forEach((d, j) => {
    if (remaining >= 0) g.lineTo(...(remaining >= d ? pts[j + 1] : pos));
    remaining -= d;
  });
  g.strokeStyle = white;
  g.lineWidth = 2;
  g.stroke();
  g.restore();
  box(0, 357, 520 * Math.min(1, time / u.minutes), 3, color);
  for (let [x, h, s] of [
    [...pts[0], "집"],
    [...pts[3], "상점"],
  ]) {
    box(x - 21, h === 158 ? 118 : 325, 42, 25, ink, 6);
    txt(s, x - s.length * 6, h === 158 ? 136 : 343, 13);
    box(x - 6, h - 6, 12, 12, color, 3);
  }
  box(pos[0] - 16, pos[1] - 16, 32, 32, color + "55", 16);
  box(pos[0] - 11, pos[1] - 11, 22, 22, ink, 11);
  box(pos[0] - 7, pos[1] - 7, 14, 14, white, 7);
  txt(time >= u.minutes ? "도착 완료" : "이동 중", 22, 395, 18, color);
  txt("건설비  " + a.spent + " / " + city.budget, 315, 395, 17);
  txt(
    "지역별 절약 시간     북부 " +
      a.districts.N.saved +
      "분    남부 " +
      a.districts.S.saved +
      "분",
    22,
    427,
    16,
    gray,
  );
}
function draw() {
  if (style === "sunset")
    trace(scene, layer, city, results, person.selectedIndex, t);
  else journey(scene, board, city, results, person.selectedIndex, t, day, all);
  document.querySelectorAll("#race div").forEach((el, i) => {
    const m = results[i].trips[person.selectedIndex].minutes;
    el.querySelector("span").textContent =
      +m.toFixed(2) +
      "분  ·  " +
      (t >= m ? "도착 ✓" : Math.ceil(m - t) + "분 남음");
    const progress = el.querySelector("progress");
    progress.max = m;
    progress.value = Math.min(m, t);
    progress.style.width = (100 * m) / end + "%";
  });

  maps.forEach((m, i) => card(m, results[i], i, t));
  bar.value = t;
  $("clock").value = t.toFixed(1) + " / " + end + "분";
  $("play").textContent = running
    ? "일시정지"
    : t >= end
      ? "다시 재생"
      : "재생";
}
function signed(n) {
  return (n > 0 ? "+" : "") + n;
}
function report() {
  const { rows, delta, average, faster, slower, unchanged, extraCost } =
    analysis;
  const trip = rows[person.selectedIndex];
  $("stats").innerHTML = [
    ["선택 주민", signed(trip.delta) + "분"],
    ["전체 통행시간", signed(delta) + "분"],
    ["1인 평균", signed(average) + "분"],
    ["건설비", signed(extraCost)],
  ]
    .map(([title, value]) => `<div>${title}<strong>${value}</strong></div>`)
    .join("");
  $("counts").textContent =
    `단축 ${faster}명  ·  동일 ${unchanged}명  ·  증가 ${slower}명`;
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.delta)));
  const filtered = rows.filter(
    (r) => !$("bank").value || r.bank === $("bank").value,
  );
  if ($("sort").value)
    filtered.sort((a, b) => (a.delta - b.delta) * Number($("sort").value));
  $("rows").replaceChildren(
    ...filtered.map((r) => {
      const button = document.createElement("button");
      button.setAttribute("aria-pressed", r.id === trip.id);
      button.innerHTML = `<span>#${String(r.id).padStart(2, "0")} · ${r.bank === "N" ? "북" : "남"}</span><span>${+r.left.toFixed(2)} → ${+r.right.toFixed(2)}</span><i><b style="width:${(49 * Math.abs(r.delta)) / max}%;${r.delta < 0 ? "right:50%;background:#61efd0" : "left:50%;background:#ffb16e"}"></b></i><span>${signed(r.delta)}분</span>`;
      button.onclick = () => {
        person.selectedIndex = r.id - 1;
        restart();
        $("story").scrollIntoView({ block: "start" });
      };
      return button;
    }),
  );
}
$("bank").onchange = $("sort").onchange = report;
$("apply").onclick = () => {
  const original = base;
  setup(
    city,
    5,
    ["left", "right"].map((k) => ({
      rule: "scenario",
      winner: $(k).value,
      rounds: [],
    })),
  );
  base = original;
};
$("csv").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([
      "id,bank,left_min,right_min,delta_min\n" +
        analysis.rows.map((r) => Object.values(r).join(",")).join("\n"),
    ]),
  );
  a.download = "trips.csv";
  a.click();
};
setup();
$("flip").onclick = () => setup(base, mode.selectedIndex === 6 ? 0 : 6);
$("focus").onclick = () =>
  window.seek(
    Math.min(...results.map((a) => a.trips[person.selectedIndex].minutes)),
  );
person.onchange = restart;
mode.onchange = () => {
  try {
    setup();
  } catch {
    alert("대조군 구성 불가");
    setup(base, 0);
  }
};
$("reset").onclick = restart;
$("play").onclick = () => {
  if (t >= end) t = 0;
  running = !running;
  draw();
};
bar.oninput = () => {
  running = false;
  t = +bar.value;
  draw();
};
document.querySelectorAll("[type=file]").forEach(
  (el, i) =>
    (el.onchange = async () => {
      try {
        const data = JSON.parse(await el.files[0].text());
        if (!i) setup(data, 0);
        else {
          const votes = results.map((a) => a.election);
          votes[i - 1] = data;
          const original = base;
          setup(city, 4, votes);
          base = original;
        }
      } catch {
        alert("JSON 또는 예산을 확인하세요");
      }
      el.value = "";
    }),
);
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ city, results, analysis }, null, 2)]),
  );
  a.download = "comparison.json";
  a.click();
};
let last = performance.now();
function tick(now) {
  if (running) {
    t = Math.min(end, t + ((now - last) * Number($("speed").value)) / 500);
    if (t >= end) running = false;
    draw();
  }
  last = now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.seek = (v) => {
  running = false;
  t = v;
  draw();
};
