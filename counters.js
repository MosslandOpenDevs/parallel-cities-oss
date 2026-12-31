import {
  $,
  put,
  lang,
  t,
  chrome,
  dark,
  motion,
  address,
  args,
  icon,
  group,
  pressed,
  announce,
  dialog,
  saveFile,
  jumpTop,
  guideLink,
} from "./world-ui.js";
import {
  initial,
  run,
  summary,
  ids,
  sampleDays,
  tableRows,
} from "./counters-model.js";
import { cities, name, copy, chartNumber as n } from "./counters-copy.js";
import { diorama } from "./world-stage.js";
import { streets } from "./counters-stage.js";
const s = initial(location.search);
let data,
  row,
  ui,
  timer = null,
  gl,
  failed = false;
const q = (value) => n(value) + (lang === "en" ? " " : "") + ui.unit;
const dateString = (date, full = false) =>
  new Date(date + "T12:00Z").toLocaleDateString(lang, {
    day: "numeric",
    month: "short",
    ...(full ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
const sign = (d) => (d > 0 ? "good" : d < 0 ? "bad" : "");
const current = () => row.frames[s.point];
const watch = () =>
  gl?.active(s.view === "scene" && !$("notes").open && !document.hidden);
const openNotes = dialog("notes", "closeNotes", "method", watch);
const mobile = matchMedia("(max-width:739px)");
function locate() {
  const controls = document.querySelector(".controls");
  if (mobile.matches)
    $("stage").insertBefore(controls, document.querySelector(".timeline"));
  else $("decision").insertBefore(controls, $("why"));
}
mobile.addEventListener("change", locate);
locate();
function save() {
  $("navGuide").href = guideLink("counts", s.id, s.point);
  address({
    city: s.id,
    plan: s.index,
    date: s.date,
    step: s.point,
    show: s.plan,
    view: s.view,
  });
}
function clickCity(id) {
  stop();
  if (id === s.id) return;
  const d = s.date;
  s.id = id;
  s.index = 1;
  s.date = sampleDays(id).includes(d) ? d : summary(id).high.date;
  s.point = run(s.id, s.date, s.index).point;
  s.plan = "b";
  render();
}
function directions() {
  document.title = name(s.id) + " · " + ui.case + " · Parallel Cities";
  put("country", cities[s.id][0] + " · " + name(s.id));
  put("street", ui.case);
  put("hint", ui.hint);
  put("question", ui.question);
  announce("cities", t("도시 통행 실험", "City experiments", "都市の通行実験"));
  group(
    "cities",
    ids.map((id) => `<span class="code">${cities[id][0]}</span>${name(id)}`),
    ids.indexOf(s.id),
    (i) => {
      clickCity(ids[i]);
      $("cities").children[i].focus({ preventScroll: true });
    },
    "data-place",
  );
  $("random").innerHTML =
    t("다음 도시", "Next city", "次の都市") +
    icon('<path d="M4 12h16m-6-6 6 6-6 6"/>');
  put("dateLabel", t("날짜", "Date", "日付"));
  const step = ["zurich", "buenosaires"].includes(s.id)
    ? "15 min"
    : ["singapore", "taipei"].includes(s.id)
      ? t("한 칸", "1", "1枠")
      : "1 h";
  put("backHour", "−" + step);
  put("forward", "+" + step);
  const titles = {
    date: t("기록 날짜", "Observation date", "記録日"),
    speed: t("재생 속도", "Playback speed", "再生速度"),
    hour: t("기록 시각", "Observation time", "記録時刻"),
    backHour: t("직전 기록", "Previous reading", "前の記録"),
    forward: t("다음 기록", "Next reading", "次の記録"),
    scene: t("3D 모형", "3D scene", "3D模型"),
    flat: t("수치 비교", "2D chart", "2D比較"),
    model: t(
      "방향키로 회전, +와 −로 확대·축소, 0으로 초기화",
      "Arrow keys rotate. + and − zoom. 0 resets.",
      "矢印で回転、+と−で拡大縮小、0でリセット",
    ),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("시점 초기화", "Reset view", "視点を戻す"),
    closeNotes: t("닫기", "Close", "閉じる"),
  };
  for (const [id, title] of Object.entries(titles)) announce(id, title);
  put(
    "observed",
    s.id === "singapore"
      ? t("공개 집계 / 모의 표시", "Record / simulation", "記録／模擬表示")
      : t("공개 기록", "Public record", "公開記録"),
  );
  put("readLabel", ui.reading);
  $("date").replaceChildren(
    ...sampleDays(s.id).map(
      (date) => new Option(dateString(date), date, false, date === s.date),
    ),
  );
  put("method", t("계산 근거", "How it works", "計算方法"));
  put("chartName", ui.chart);
  put("chartKey", t("회색 A · 초록 B", "Grey A · Green B", "灰 A · 緑 B"));
  put(
    "sourceText",
    t(
      "2025년 8월 현지 기록 · 운영 조건과 효과는 가정입니다.",
      "August 2025, local time · Operations and effects are hypothetical.",
      "2025年8月の現地記録 · 運用条件と結果は仮定です。",
    ),
  );
  put("scope", ui.case + " · " + t("자료의 한계", "Scope", "データの範囲"));
  put("sourcesTitle", ui.source);
  put("caution", ui.caution);
  put(
    "howTitle",
    t("두 조건을 비교하는 방법", "How the two runs work", "比較の仕組み"),
  );
  put("methodText", ui.method);
  $("citations").innerHTML = credits();
  put("exportDay", t("하루 계산표", "Day CSV", "1日のCSV") + " ↓");
  put(
    "exportSample",
    t("표본 전체 비교", "All days CSV", "全日比較CSV") + " ↓",
  );
  put(
    "rowsName",
    t(
      "시간별 원본 수치와 계산 결과",
      "See the readings and results",
      "時間別の記録と計算結果",
    ),
  );
  put(
    "otherTitle",
    t("다른 도시에서 해보기", "Explore more cities", "別の都市で試す"),
  );
  put(
    "localWeather",
    name(s.id) +
      " · " +
      t("날씨 실험", "Weather experiments", "天気の実験") +
      " →",
  );
  $("localWeather").href = $("navHome").href =
    "world.html" + args() + "&city=" + s.id;
  $("navReach").href =
    "reach.html" +
    args() +
    (["newyork", "paris"].includes(s.id) ? "&city=" + s.id : "");
  $("backWorld").href = "world.html" + args();
  $("backCart").href = "melbourne.html" + args();
  put("backWorld", $("navHome").textContent);
  put("backCart", $("navMel").textContent);
  $("deck").innerHTML = ids
    .filter((id) => id !== s.id)
    .map((id) => {
      const u = copy(id);
      return `<button data-city="${id}"><small>${name(id)} · ${u.case}</small><b>${u.question}</b></button>`;
    })
    .join("");
}
function credits() {
  const original = t("원자료", "Source", "元データ");
  return (
    `<a href="${ui.url}" target="_blank" rel="noopener">${original} ↗</a><a href="${ui.terms}" target="_blank" rel="noopener">${ui.rights} ↗</a>` +
    (s.id === "singapore"
      ? `<a href="https://www.mom.gov.sg/newsroom/press-releases/2024/0805-public-holidays-for-2025" target="_blank" rel="noopener">${t("싱가포르 공휴일", "Public holidays", "シンガポールの祝日")} ↗</a>`
      : "") +
    (s.id === "paris"
      ? `<a href="world-paris.js" download>${t("파리 추출 자료", "Derived database", "抽出データ")} ↓</a>`
      : "")
  );
}
function notes() {
  stop();
  put("notesTitle", name(s.id) + " · " + ui.case);
  const first = t(
    "처음에는 차이가 큰 날을 제시합니다. 도시 이름을 누르면 같은 날짜로 바뀌며, 해당 일자가 없을 때만 다른 날을 엽니다. 시계는 현지 시각입니다.",
    "The opening day highlights a large difference. Changing city keeps the date when available. Times are local.",
    "最初は差の大きい日を表示します。都市を変えても同じ日があれば維持します。時刻は現地時間です。",
  );
  const role = t(
    "3D는 두 항목을 비교하는 모형입니다. 움직이는 물체는 기록량이 많을수록 늘어나며 실제 위치나 방향, 대수를 재현하지 않습니다. 화면 앞의 두 막대는 왼쪽부터 아래와 같은 순서입니다.",
    "The scene compares two channels. More symbols suggest larger counts. Positions, directions and individual movements are illustrative. The two front bars follow the order below.",
    "3Dは2項目を比較する模型です。記録が多いほど記号が増えます。位置、方向、実際の台数は再現していません。手前の棒は左から以下の順です。",
  );
  const encoding =
    {
      buenosaires: t(
        "처리 한도 대비 통과 건수",
        "Passages relative to capacity",
        "処理枠に対する通過数",
      ),
      seattle: t("한도 대비 사용률", "Capacity used", "処理枠の利用率"),
      newyork: t(
        "안내 기준 대비 승차 건수",
        "Entries relative to allowance",
        "案内枠に対する乗車数",
      ),
      dublin: t(
        "전체 700장 중 남은 비율",
        "Remaining stock out of 700",
        "700枚のうち残りの割合",
      ),
      mexico: t(
        "자전거와 빈자리의 비율",
        "Bikes and spaces as fractions of 60",
        "自転車と空きの割合",
      ),
    }[s.id] ?? t("표시값의 상대적 크기", "Relative volume", "表示値の大きさ");
  const more = t(
    "시작 날짜와 강조 시각은 기록을 모두 살펴본 뒤 골랐습니다. 실제 운영 성과나 미래 예측을 나타내지 않습니다.",
    "Highlights are chosen after inspecting the sample. These are not forecasts or actual operating results.",
    "注目の日時は記録を見た後で選んでおり、実績や予測ではありません。",
  );
  $("details").innerHTML =
    `<p>${first}</p><h3>A · ${ui.a} / B · ${ui.b}</h3><p>${ui.method}</p><p>${more}</p>
 <h3>${t("3D 읽는 법", "Reading the scene", "模型の見方")}</h3><p>${role}</p><p>${ui.labels.join(" / ")} · ${encoding}</p>
 <h3>${ui.source}</h3><p>${ui.caution}</p>${credits()}`;
  openNotes();
}
$("method").onclick = notes;
$("deck").onclick = (e) => {
  const id = e.target.closest("button")?.dataset.city;
  if (id) {
    clickCity(id);
    jumpTop();
  }
};
$("random").onclick = () => {
  const id = ids[(ids.indexOf(s.id) + 1) % ids.length];
  clickCity(id);
  changeDay(data.high.date);
};

function applyView() {
  if (!gl && !failed && s.view === "scene") {
    try {
      if (
        !$("model").getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw Error("no WebGL2");
      gl = diorama($("model"), streets);
    } catch {
      failed = true;
    }
  }
  if (failed) s.view = "flat";
  const flat = s.view === "flat";
  $("diagram").hidden = !flat;
  $("model").hidden = $("toolbar").hidden = flat;
  $("scene").disabled = failed;
  pressed($("flat"), flat);
  pressed($("scene"), !flat);
  put(
    "sceneType",
    flat
      ? failed
        ? t("3D 미지원 · 2D", "3D unavailable · 2D", "3D非対応 · 2D")
        : ""
      : t(
          "예시 모형 · 드래그로 회전",
          "Illustration · Drag to rotate",
          "模型 · ドラッグで回転",
        ),
  );
  gl?.animate(motion);
  watch();
}
for (const id of ["flat", "scene"])
  $(id).onclick = () => {
    s.view = id;
    applyView();
    update();
  };
for (const id of ["in", "out", "reset"]) $(id).onclick = () => gl?.control(id);
$("model").addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  failed = true;
  applyView();
  update();
});
$("model").addEventListener("webglcontextrestored", () => {
  gl?.dispose();
  gl = null;
  failed = false;
  s.view = "scene";
  applyView();
  update();
});
$("model").onkeydown = (e) => {
  const command = new Map([
    ["ArrowUp", "up"],
    ["ArrowDown", "down"],
    ["ArrowLeft", "left"],
    ["ArrowRight", "right"],
    ["+", "in"],
    ["=", "in"],
    ["-", "out"],
    ["Home", "reset"],
    ["0", "reset"],
  ]).get(e.key);
  if (command) {
    e.preventDefault();
    gl?.control(command);
  }
};
function aOrB() {
  group(
    "switch",
    [t("기존 A", "Base A", "基本 A"), t("변경 B", "Test B", "変更 B")],
    s.plan === "a" ? 0 : 1,
    (i) => {
      s.plan = i ? "b" : "a";
      aOrB();
      if ($("values").open) recordTable();
      update();
      $("switch").children[i].focus({ preventScroll: true });
    },
  );
}
function rawPair(f) {
  return [f.x, s.id === "singapore" ? f["show" + s.plan.toUpperCase()] : f.y];
}
function flat(f) {
  const limits = f["cap" + s.plan.toUpperCase()];
  const values = rawPair(f);
  const max = Math.max(1, ...row.frames.flatMap(rawPair), ...(limits || []));
  $("diagram").innerHTML = values
    .map(
      (
        v,
        i,
      ) => `<div class="flatrow"><div class="topline"><span>${ui.labels[i]}</span><b>${n(v)}${limits ? " / " + n(limits[i]) : ""}</b></div>
 <div class="track ${i === 1 ? "second" : ""}"><i style="--scale:${(100 * v) / max}%"></i><em></em>${limits ? `<strong style="--marker:${Math.min(99.6, (100 * limits[i]) / max)}%"></strong>` : ""}</div></div>`,
    )
    .join("");
}
function update() {
  const f = current(),
    label = s.plan.toUpperCase(),
    per = f[s.plan];
  const selected = ui.live(f, label);
  put("time", f.label);
  put(
    "local",
    dateString(s.date) + "\n" + t("현지 시각", "Local time", "現地時刻"),
  );
  put("banner", selected);
  $("sky").dataset.sky =
    s.view === "flat"
      ? "flat"
      : f.hour >= 19 || f.hour < 6
        ? "night"
        : f.hour >= 17 || f.hour < 8
          ? "dusk"
          : "day";
  if (s.view === "scene") gl?.set(row, s.point, dark, s.plan);
  else flat(f);
  $("readings").innerHTML = rawPair(f)
    .map((v, i) => `<div>${ui.labels[i]} <b>${n(v)}</b></div>`)
    .join("");
  put("impact", label + " · " + ui.chart + "  " + q(per));
  $("why").innerHTML =
    `<strong>${f.label} · A ${n(f.a)} → B ${n(f.b)}</strong>${ui.reason(row, f)}`;
  $("hour").value = s.id === "taipei" ? f.hour : s.point;
  $("hour").setAttribute(
    "aria-valuetext",
    f.label + " · " + selected + " · " + ui.chart + " " + q(per),
  );
  $("cursor").setAttribute(
    "transform",
    "translate(" +
      (s.id === "taipei"
        ? f.hour * 40
        : (s.point * 920) / (row.frames.length - 1)) +
      ",0)",
  );
  $("backHour").disabled = s.point === 0;
  $("forward").disabled = s.point >= row.frames.length - 1;
  if (timer && s.point === row.frames.length - 1) stop();
  if ($("values").open) {
    const current = $("rows").querySelector("tr.active");
    if (current) current.classList.remove("active");
    $("rows").children[s.point]?.classList.add("active");
  }
  save();
}
function recordTable() {
  $("fields").innerHTML =
    `<tr><th>${t("시각", "Time", "時刻")}</th><th>${ui.labels[0]}</th><th>${s.id === "singapore" ? ui.labels[1] + " " + s.plan.toUpperCase() : ui.labels[1]}</th><th>A · ${ui.chart}</th><th>B · ${ui.chart}</th></tr>`;
  $("rows").innerHTML = row.frames
    .map(
      (f) =>
        `<tr class="${f.i === s.point ? "active" : ""}"><td><button data-point="${f.i}">${f.label}</button></td>${rawPair(
          f,
        )
          .map((v) => `<td>${n(v)}</td>`)
          .join("")}<td>${n(f.a)}</td><td>${n(f.b)}</td></tr>`,
    )
    .join("");
}
$("rows").onclick = (e) => {
  if (e.target.dataset.point === undefined) return;
  stop();
  s.point = Number(e.target.dataset.point);
  update();
  jumpTop();
};
$("values").ontoggle = () => {
  if ($("values").open) recordTable();
};
function makeGraph() {
  const gap = s.id === "taipei",
    count = gap ? 24 : row.frames.length,
    last = count - 1,
    width = 920 / last;
  const max = Math.max(...row.frames.flatMap((f) => [f.a, f.b]), 1);
  $("hour").max = last;
  $("graph").setAttribute("viewBox", "0 0 920 68");
  const offset = Math.min(16, width * 0.43);
  $("graph").innerHTML =
    `<path d="M-12 60H932M-12 35H932M-12 10H932" stroke="var(--border)" stroke-width="1" fill="none"/>` +
    (gap
      ? '<defs><pattern id="emptyHours" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0V13" stroke="var(--border)" stroke-width="6"/></pattern></defs><rect x="60" width="120" y="7" height="52" fill="url(#emptyHours)"/>'
      : "") +
    row.frames
      .map(({ a, b, i }) => {
        const x = (gap ? row.frames[i].hour : i) * width;
        return `<rect x="${x - offset}" y="${60 - (52 * a) / max}" height="${(52 * a) / max}" width="${offset}" rx="1" fill="var(--muted)"/><rect x="${x}" y="${60 - (52 * b) / max}" height="${(52 * b) / max}" width="${offset}" rx="1" fill="var(--value)"/>`;
      })
      .join("") +
    `<g id="cursor"><rect x="${-offset - 2}" y="3" width="${offset * 2 + 4}" height="60" rx="4" fill="var(--accent)" opacity=".1"/><path d="M0 7V63" stroke="var(--ink)" stroke-width="1.4" vector-effect="non-scaling-stroke"/><path d="M-8 2H8L0 10Z" fill="var(--ink)"/></g>`;
  const indices = Array.from({ length: 5 }, (_, i) =>
    Math.min(last, Math.round((i * count) / 4)),
  );
  $("tickers").innerHTML = indices
    .map(
      (i) =>
        `<span style="left:${(100 * i) / last}%">${gap ? String(i).padStart(2, "0") + ":00" : row.frames[i].label.slice(0, 5)}</span>`,
    )
    .join("");
}
function stop() {
  clearInterval(timer);
  timer = null;
  put("play", t("▶ 재생", "▶ Play", "▶ 再生"));
  pressed($("play"), false);
}
function play() {
  stop();
  if (s.point >= row.frames.length - 1) {
    s.point = 0;
    update();
  }
  timer = setInterval(
    () => {
      s.point = Math.min(row.frames.length - 1, s.point + 1);
      update();
    },
    (s.id === "zurich" ? 720 : 1250) / Number($("speed").value),
  );
  put("play", t("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止"));
  pressed($("play"), true);
}
$("play").onclick = () => (timer ? stop() : play());
$("speed").onchange = () => {
  if (timer) play();
};
$("hour").oninput = () => {
  stop();
  const selected = Number($("hour").value);
  s.point =
    s.id === "taipei"
      ? selected < 2
        ? selected
        : selected >= 5
          ? selected - 3
          : current().hour <= 1
            ? 2
            : 1
      : selected;
  update();
};
$("backHour").onclick = () => {
  stop();
  s.point = Math.max(0, s.point - 1);
  update();
};
$("forward").onclick = () => {
  stop();
  s.point = Math.min(row.frames.length - 1, s.point + 1);
  update();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  watch();
});
window.addEventListener("pagehide", (e) => {
  stop();
  if (!e.persisted) gl?.dispose();
});

function caption() {
  const z = s.id === "zurich",
    diff = row.delta;
  const a =
    diff === 0
      ? t("변화 없음", "No change", "変化なし")
      : z
        ? q(diff)
        : diff > 0
          ? t(q(diff) + " 감소", n(diff) + " fewer", q(diff) + "減")
          : t(q(-diff) + " 증가", n(-diff) + " more", q(-diff) + "増");
  $("result").className = sign(diff);
  $("result").innerHTML = `<b>${a}</b><span>${ui.lead}</span>`;
  const peak = Math.max(1, row.a, row.b);
  $("bars").innerHTML = [row.a, row.b]
    .map(
      (amt, i) =>
        `<div class="topline"><span>${i ? "B · " + ui.b : "A · " + ui.a}</span><b>${q(amt)}</b></div><div class="rail"><i class="${i ? (diff < 0 ? "neg" : "option") : ""}" style="width:${(100 * amt) / peak}%"></i></div>`,
    )
    .join("");
  put("knob", ui.knob);
  put("quick", t("하루", "Day", "1日") + " · " + n(row.a) + " → " + n(row.b));
  group("plans", ui.options, s.index, (i) => {
    if (i === s.index) return;
    stop();
    s.index = i;
    s.plan = "b";
    refresh();
    $("plans").children[i].focus({ preventScroll: true });
  });
  const len = data.rows.length;
  put(
    "status",
    dateString(s.date, true) +
      " · " +
      t("하루 비교", "Day result", "1日の比較"),
  );
  put("spanTitle", t("8월 기록", "August 2025", "8月の記録"));
  put(
    "win",
    z
      ? t(
          `${data.up}일 차이 발견`,
          `Difference on ${data.up} days`,
          `${data.up}日で差を検出`,
        )
      : t(
          `${len}일 중 ${data.up}일 개선`,
          `${data.up} / ${len} days better`,
          `${len}日中${data.up}日改善`,
        ),
  );
  $("calendar").classList.toggle("short", len <= 2);
  $("calendar").innerHTML = data.rows
    .map((r, i) => {
      const a = shortLabel(r, z);
      return `<button data-idx="${i}" class="${sign(r.delta)}" aria-label="${dateString(r.date)} · ${a} · ${n(Math.abs(r.delta))}" aria-pressed="${r.date === s.date}" title="${dateString(r.date)} · ${n(r.a)} → ${n(r.b)}">${len <= 2 ? dateString(r.date) + (i === 1 ? t(" · 국경일", " · National Day", " · 建国記念日") : "") : Number(r.date.slice(-2))}</button>`;
    })
    .join("");
  const labels = [
    [
      z ? t("차이", "Gap", "差あり") : t("개선", "Better", "改善"),
      data.up,
      "good",
    ],
    [t("동일", "Same", "同じ"), data.tie, ""],
    [t("악화", "Worse", "悪化"), data.down, "bad"],
  ];
  $("keyline").innerHTML = labels
    .slice(0, z ? 2 : 3)
    .map(
      ([label, total, color]) =>
        `<span><i class="dot ${color}"></i>${label} ${total}</span>`,
    )
    .join("");
  $("jump").hidden = len <= 2;
  const presets = [data.high, data.mid, data.low];
  const highest = z
    ? t("가장 큰 차이", "Largest gap", "最大の差")
    : t("가장 큰 효과", "Best day", "最大の効果");
  const lowest = z
    ? t("가장 작은 차이", "Smallest gap", "最小の差")
    : data.down
      ? t("반대 결과", "Backfire", "逆効果")
      : t("최소 효과", "Least gain", "最小の効果");
  group(
    "jump",
    [highest, t("중간 사례", "Midpoint", "中間の例"), lowest],
    presets.findIndex((r) => r.date === s.date),
    (i) => {
      changeDay(presets[i].date);
      $("jump").children[i].focus({ preventScroll: true });
    },
  );
}
function shortLabel(r, z) {
  return !r.delta
    ? t("동일", "Same", "同じ")
    : z
      ? t("차이", "Gap", "差あり")
      : r.delta > 0
        ? t("개선", "Better", "改善")
        : t("악화", "Worse", "悪化");
}
$("calendar").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const i = Number(b.dataset.idx);
  changeDay(data.rows[i].date);
  $("calendar").children[i].focus({ preventScroll: true });
};
function changeDay(date) {
  stop();
  s.date = date;
  s.point = run(s.id, s.date, s.index).point;
  refresh();
}
$("date").onchange = () => changeDay($("date").value);
function download(day) {
  const r = day
    ? tableRows(row)
    : [
        ["city", "date", "scenario_parameter", "A", "B", "difference"],
        ...data.rows.map((d) => [s.id, d.date, row.value, d.a, d.b, d.delta]),
      ];
  const lines = r.map((v, i) =>
    [
      ...v,
      i ? "Parallel Cities simulation" : "type",
      i ? ui.source : "source",
      i ? ui.url : "data_url",
      i ? ui.terms : "reference",
    ]
      .map((val) => '"' + String(val ?? "").replaceAll('"', '""') + '"')
      .join(","),
  );
  saveFile(
    `parallel-${s.id}-${day ? s.date : "august"}-${row.value}.csv`,
    lines.join("\r\n") + "\r\n",
  );
}
$("exportDay").onclick = () => download(true);
$("exportSample").onclick = () => download(false);
function refresh() {
  data = summary(s.id, s.index);
  row = run(s.id, s.date, s.index);
  $("date").value = s.date;
  s.point = Math.min(s.point, row.frames.length - 1);
  aOrB();
  caption();
  makeGraph();
  recordTable();
  update();
}
function render() {
  stop();
  chrome("navCounts", render);
  ui = copy(s.id);
  directions();
  applyView();
  refresh();
}
render();
