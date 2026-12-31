import { localCompare, contrastCSV } from "./transfer-contrast.js";
import {
  $,
  t,
  put,
  lang,
  announce,
  pressed,
  args,
  address,
  chrome,
  saveFile,
  dialog,
  motion,
} from "./world-ui.js";
import { country } from "./discovery-search.js";
import { stations } from "./transfer-cities.js";
import {
  periods,
  ids,
  simulate,
  response,
  spreadsheet,
  clock,
  chapters,
  interpolate,
  phase,
  bound,
} from "./transfer-model.js";
import {
  question,
  tip,
  dates,
  phaseLine,
  reasoning,
  methods,
  licenses,
  duration,
  riders,
} from "./transfer-copy.js";
import { viewer } from "./transfer-view.js";

const q = new URLSearchParams(location.search);
let s = simulate(Object.fromEntries(q)),
  mode = ["map", "scene"].includes(q.get("view")) ? q.get("view") : "auto";
let time = bound(q.get("at"), s.start, s.end, s.focus);
let points = chapters(s),
  active = false,
  tick = 0,
  epoch = 0,
  last = 0;
const renderView = viewer(stop, () => paint());
const el = (tag, value) => {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
};
const open = dialog("method", "close", "methodOpen");
const nextCity = (d) =>
  ids[(ids.indexOf(s.config.city) + d + ids.length) % ids.length];
function historyState() {
  address({ ...s.config, view: mode, at: Math.floor(time) });
}
function runLabel() {
  put(
    "run",
    active
      ? t("Ⅱ 일시정지", "Ⅱ Pause", "Ⅱ 一時停止")
      : time >= s.end
        ? t("↻ 다시 보기", "↻ Replay", "↻ もう一度")
        : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
}
function paint() {
  if (!renderView) return;
  const follow = time < s.arrival - 210 || time >= s.board + 82;
  const full = renderView(
    s,
    time,
    mode === "map" || (mode === "auto" && follow),
  );
  for (const [key, button] of [
    ["auto", "toAuto"],
    ["scene", "toScene"],
    ["map", "toMap"],
  ])
    pressed($(button), key === mode);
  put(
    "stamp",
    dates(s.date) +
      " · " +
      (full
        ? t("정류장 모형", "Model stop", "停留所模型")
        : t("정류장 좌표", "Stop coordinates", "停留所座標")),
  );
  const at = clock(time, true);
  put("now", at);
  put("phase", phaseLine(s, time));
  $("phase").dataset.phase = phase(s, time);
  $("cursor").value = String(Math.floor(time));
  $("cursor").setAttribute("aria-valuetext", at);
  announce(
    full ? "busModel" : "routeMap",
    full
      ? t(
          "환승 정류장 모형. 드래그해서 회전하세요.",
          "Illustrated transfer stop. Drag to rotate.",
          "乗換停留所の模型。ドラッグで回転。",
        )
      : t(
          "정류장 좌표를 이은 노선도",
          "Route diagram joining the published stops",
          "停留所の座標を結んだ路線図",
        ),
  );
  for (const [i, k] of ["origin", "hub", "changeHere", "dest"].entries()) {
    const v = [s.start, s.arrival, s.board, s.end][i],
      next = [s.arrival, s.board, s.end, Infinity][i];
    pressed($(k), time >= v && time < next);
  }
}
function stop(sync = true) {
  active = false;
  cancelAnimationFrame(tick);
  tick = 0;
  last = 0;
  runLabel();
  if (sync) historyState();
}
function animate(stamp) {
  if (!active) return;
  if (last) epoch += Math.max(0, Math.min(170, stamp - last));
  last = stamp;
  time = interpolate(points, "ms", epoch);
  paint();
  if (time >= s.end) {
    stop();
    return;
  }
  tick = requestAnimationFrame(animate);
}
function play() {
  if (active) {
    stop();
    return;
  }
  if (time >= s.end - 0.1) time = s.start;
  epoch = interpolate(points, "t", time);
  last = 0;
  active = true;
  runLabel();
  tick = requestAnimationFrame(animate);
}
function seek(v) {
  time = Math.max(s.start, Math.min(s.end, v));
  stop();
  paint();
}
function select(o, { keep = false, reset = false } = {}) {
  stop(false);
  const prev = s;
  s = simulate(reset ? o : { ...s.config, ...o });
  points = chapters(s);
  time = keep ? Math.max(s.start, Math.min(time, s.end)) : s.focus;
  render();
}
function changeCity(city, slot = s.config.slot) {
  select({ city, slot }, { reset: true });
}
function title() {
  const { city, slot } = s.config,
    c = stations[city];
  const label = t("버스 환승", "Bus connections", "バスの乗り継ぎ");
  put("navBus", label);
  put(
    "dispatcher",
    t(
      "AI 배차실로 가기 · 같은 정류장에서 정보 구매 실험 →",
      "Visit the AI desk · Try buying reports at this stop →",
      "AI配車室へ · 同じ停留所で情報を購入してみる →",
    ),
  );
  $("dispatcher").href =
    "transfer-desk.html" +
    args() +
    "&" +
    new URLSearchParams({ ...s.config, limit: s.config.limit || 2 });
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  const href =
    "discover.html" + args() + "&city=" + city + "&study=transfer-" + city;
  $("mapLink").href = $("navDiscover").href = href;
  put("mapLink", t("← 도시 지도", "← City map", "← 都市マップ"));
  put(
    "topic",
    country(c.code, lang) +
      " · " +
      c[lang] +
      "  /  " +
      t("환승 실험", "Transfer study", "乗り継ぎ実験"),
  );
  put("question", question(s));
  document.title = c[lang] + " · " + label + " · Parallel Cities";
  const select = $("city");
  if (select.dataset.lang !== lang) {
    select.replaceChildren(
      ...ids.map((id) => new Option(stations[id][lang], id)),
    );
    select.dataset.lang = lang;
  }
  select.value = city;
  for (const [k, txt] of Object.entries({
    city: t("도시", "City", "都市"),
    prev: t("이전 도시", "Previous city", "前の都市"),
    next: t("다음 도시", "Next city", "次の都市"),
    periods: t("시간대별 노선", "Journey by time of day", "時間帯別の経路"),
    cursor: t("현지 시각", "Local time", "現地時刻"),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("처음 시점", "Reset camera", "視点を戻す"),
    close: t("닫기", "Close", "閉じる"),
  }))
    announce(k, txt);
  for (const [i, key] of periods.entries()) {
    put(
      key,
      [t("아침", "AM", "朝"), t("낮", "Day", "昼"), t("저녁", "PM", "夕方")][i],
    );
    pressed($(key), slot === key);
  }
  put("stamp", dates(s.date) + " · " + t("시간표 기준", "Timetable", "時刻表"));
  put("station", s.names[1]);
  put("toAuto", t("자동", "Auto", "自動"));
  announce(
    "toAuto",
    t(
      "환승 때는 정류장, 이동 중에는 노선도 보기",
      "Show the stop for the transfer and the map along the route",
      "乗換時は停留所、移動中は路線図を表示",
    ),
  );
  put("toScene", "3D");
  put("toMap", t("노선도", "Route map", "路線図"));
  put("clockText", t("현지 시각", "Local time", "現地時刻"));
  put(
    "motion",
    motion
      ? t("동작 효과 끄기", "Motion off", "動きを停止")
      : t("동작 효과 켜기", "Motion on", "動きを再生"),
  );
  $("cursor").min = s.start;
  $("cursor").max = s.end;
  const slots = [s.start, s.arrival, s.board, s.end];
  const keys = ["origin", "hub", "changeHere", "dest"];
  const words = [
    t("출발", "Start", "出発"),
    t("환승지 도착", "At stop", "乗換地点"),
    t("갈아타기", "Board", "乗り換え"),
    t("최종 도착", "Finish", "目的地"),
  ];
  keys.forEach((k, i) => {
    $(k).replaceChildren(el("small", words[i]), el("strong", clock(slots[i])));
    $(k).onclick = () => seek(slots[i]);
  });
  put(
    "other",
    t("다음 도시", "Next city", "次の都市") +
      " · " +
      stations[nextCity(1)][lang] +
      " →",
  );
}
function headline() {
  const { config: c } = s;
  put(
    "dispatch",
    t(
      "연결 버스는 기다릴까요?",
      "Should the next bus wait?",
      "次のバスは待つ？",
    ),
  );
  put("restore", t("초기화", "Reset", "リセット"));
  put(
    "lateLabel",
    t(
      `${s.one.name}번 도착 지연`,
      `Delay on route ${s.one.name}`,
      `${s.one.name}系統の遅れ`,
    ),
  );
  put("lateText", duration(c.late));
  $("late").value = c.late;
  $("late").setAttribute("aria-valuetext", duration(c.late));
  put(
    "capLabel",
    t(
      `${s.two.name}번 최대 대기 시간`,
      `Max hold for ${s.two.name}`,
      `${s.two.name}系統の待機上限`,
    ),
  );
  put(
    "need",
    s.required
      ? t(
          `${s.required}분 필요`,
          `Needs ${s.required} min`,
          `${s.required}分必要`,
        )
      : t("정시 가능", "On time", "定刻発可"),
  );
  for (let k = 0; k < 4; k++) {
    put("cap" + k, k ? duration(k) : t("바로 출발", "No hold", "定刻発"));
    pressed($("cap" + k), k === c.limit);
  }
  $("outcome").dataset.issue = s.missed ? "yes" : "no";
  put("arriveTitle", t("목적지 도착", "Arrival", "目的地到着"));
  put(
    "flag",
    s.missed
      ? t("다음 차 탑승", "Next service", "次の便")
      : s.held
        ? t("환승 성공", "Connected", "乗り継ぎ成功")
        : t("예정대로 환승", "As planned", "予定通り"),
  );
  put("reach", clock(s.end));
  put(
    "difference",
    s.penalty
      ? t(
          `${s.penalty}분 늦게 도착`,
          `${s.penalty} min late`,
          `${s.penalty}分遅れ`,
        )
      : t("정시 도착", "On time", "定刻着"),
  );
  put("explain", reasoning(s));
  [
    t("원래 예정", "Scheduled", "当初の予定"),
    t("바로 출발", "No hold", "定刻発"),
    t("선택한 조건", "Your choice", "選択した条件"),
  ].forEach((v, j) => {
    put("arrival" + j, v);
    put("when" + j, clock([s.plan, s.sameDelay, s.end][j]));
  });
  put("try", tip(s) + " →");
  put("also", t("승객별 시간 비교 ↓", "Rider impact ↓", "乗客ごとの時間 ↓"));
}

function ridersPanel() {
  const c = s.config;
  put(
    "tradeTitle",
    t("기다리는 게 더 나을까요?", "Is the hold worth it?", "待つほうがいい？"),
  );
  put("assumed", t("가상 인원", "Assumed counts", "人数は仮定"));
  put(
    "tradePrompt",
    t(
      "두 그룹의 인원수를 바꿔 보세요. 바로 출발했을 때와 모든 승객의 시간을 비교합니다.",
      "Set each group size. Compare their total time with a bus that leaves on schedule.",
      "人数を変えて、待たずに発車した場合と全員の合計時間を比べます。",
    ),
  );
  put("transferLabel", t("환승객", "Changing", "乗り換え"));
  put("ridersLabel", t("이미 탄 승객", "On board", "乗車中"));
  for (const [k, n, id] of [
    ["change", c.change, "count1"],
    ["riders", c.riders, "count2"],
  ]) {
    $(k).value = n;
    $(k).setAttribute("aria-valuetext", riders(n));
    put(id, riders(n));
  }
  const max = Math.max(1, s.saved, s.onboard);
  for (const [sel, n] of [
    ["positive", s.saved],
    ["negative", s.onboard],
  ])
    document.querySelector("." + sel + " i").style.width =
      (n / max) * 100 + "%";
  put(
    "benefit",
    t(
      `${c.change}명 × ${s.recovered}분 절약`,
      `${c.change} × ${s.recovered} min saved`,
      `${c.change}人 × ${s.recovered}分短縮`,
    ),
  );
  put(
    "cost",
    t(
      `${c.riders}명 × ${s.held}분 지연`,
      `${c.riders} × ${s.held} min lost`,
      `${c.riders}人 × ${s.held}分遅れ`,
    ),
  );
  $("bottomLine").dataset.sign =
    s.balance > 0 ? "better" : s.balance < 0 ? "worse" : "even";
  const b = Math.abs(s.balance);
  put(
    "balance",
    s.balance > 0
      ? t(
          `모두 합쳐 ${b}분 절약`,
          `${b} rider-minutes saved`,
          `合計で${b}分短縮`,
        )
      : s.balance < 0
        ? t(
            `모두 합쳐 ${b}분 지연`,
            `${b} rider-minutes lost`,
            `合計で${b}分の遅れ`,
          )
        : s.held
          ? t(
              "이득과 손해가 같습니다",
              "A tie in total time",
              "短縮と遅れが同じです",
            )
          : t("추가 대기 없음", "No hold applied", "追加の待機なし"),
  );
  put(
    "threshold",
    s.avoidable
      ? t(
          `${s.required}분을 기다릴 때 환승객이 ${s.threshold}명 이상이면 전체 이동 시간이 줄어듭니다.`,
          `A ${s.required}-minute hold saves time overall with at least ${s.threshold} transferring.`,
          `${s.required}分待つ場合、乗り換えが${s.threshold}人以上なら合計時間を短縮できます。`,
        )
      : s.missed
        ? t(
            "3분을 기다려도 환승이 어렵습니다.",
            "Even three minutes would not cover the change.",
            "3分待っても乗り継げません。",
          )
        : t(
            "정시에 갈아탈 수 있습니다.",
            "Riders can change on time.",
            "定刻に乗り継げます。",
          ),
  );
  put("switch", tip(s));
}
function graph() {
  put(
    "sensitivity",
    t(
      "어느 순간부터 늦어질까요?",
      "When does the delay jump?",
      "何分で差が出る？",
    ),
  );
  put(
    "chartPrompt",
    t(
      "막대를 고르면 그만큼 첫 버스가 늦어집니다. 숫자는 목적지에 늦게 도착한 시간입니다.",
      "Choose a bar to delay the first bus. The number above it shows minutes late at the destination.",
      "棒を選ぶと最初のバスの遅れが変わります。棒の上は目的地への到着の遅れです。",
    ),
  );
  put(
    "xLabel",
    t(
      "가로 · 첫 버스 지연(분)",
      "X · First bus late (min)",
      "横 · 最初の遅れ（分）",
    ),
  );
  put(
    "yLabel",
    t(
      "세로 · 도착 지연(분)",
      "Y · Arrival delay (min)",
      "縦 · 到着の遅れ（分）",
    ),
  );
  const different = response(s.config);
  if (!$("matrix").children.length) {
    for (let k = 0; k < 13; k++) {
      const button = el("button");
      button.id = "compare" + k;
      button.append(el("b"), el("i"), el("span", k));
      button.onclick = () => select({ late: k });
      $("matrix").append(button);
    }
  }
  announce(
    "matrix",
    t(
      "첫 버스 지연에 따른 도착 시각 변화",
      "Arrival delay for each first bus delay",
      "最初のバスの遅れと到着の遅れ",
    ),
  );
  for (const [i, r] of different.entries()) {
    const button = $("matrix").children[i];
    button.firstElementChild.textContent = r.penalty;
    button.querySelector("i").style.height =
      2 + Math.round((83 * r.penalty) / s.gap) + "px";
    pressed(button, i === s.config.late);
    button.dataset.miss = r.missed ? "yes" : "no";
    announce(
      button.id,
      t(
        `첫 버스 ${i}분 지연, 도착 ${r.penalty}분 지연`,
        `First bus ${i} min late, arrival ${r.penalty} min late`,
        `最初のバス${i}分遅れ、到着${r.penalty}分遅れ`,
      ),
    );
  }
  const first = different.find((v) => v.missed);
  if (first) {
    const n = first.config.late;
    put(
      "chartRead",
      t(
        `첫 버스가 ${n - 1}분 늦으면 ${clock(different[n - 1].end)} 도착. 1분만 더 늦으면 환승을 놓쳐 ${clock(first.end)}에 도착합니다.`,
        `A ${n - 1}-minute delay gets you there at ${clock(different[n - 1].end)}. One more minute costs the connection. Arrival moves to ${clock(first.end)}.`,
        `${n - 1}分の遅れなら${clock(different[n - 1].end)}着。あと1分遅れると乗り継げず、到着は${clock(first.end)}になります。`,
      ),
    );
  }
  announce(
    "csv",
    t(
      "지연 시간 13개 비교표 저장",
      "Save all 13 delays as CSV",
      "遅れ13通りをCSVで保存",
    ),
  );
}
function evidence() {
  const place = stations[s.config.city];
  put(
    "routeName",
    t("당시 노선과 시간표", "Archived schedule", "当時の時刻表"),
  );
  const names = [
    t("출발", "Start", "出発"),
    t("환승", "Transfer", "乗換"),
    t("도착", "End", "到着"),
  ];
  const leg1 = clock(s.start) + " · " + s.one.name;
  const leg2 =
    clock(s.scheduled) + " → " + clock(s.connection) + " · " + s.two.name;
  const leg3 =
    clock(s.plan) +
    " / " +
    t("다음 차", "next", "次の便") +
    " " +
    clock(s.alternative);
  $("journey").replaceChildren(
    ...s.names.map((name, i) => {
      const box = el("div");
      box.append(
        el("small", names[i]),
        el("b", name),
        el("span", [leg1, leg2, leg3][i]),
      );
      return box;
    }),
  );
  put(
    "archive",
    t(
      "선정한 하루의 운행 시간표를 재생합니다. 버스 지연, 승객 수, 3D 정류장은 가상이며 노선도는 정류장을 직선으로 이었습니다.",
      "One historical service day. Delays, rider counts and the 3D setting are hypothetical. Straight lines connect the stop coordinates.",
      "選んだ1日の時刻表を再生します。遅れ、人数、3Dの停留所は仮定です。路線図は停留所を直線で結んでいます。",
    ),
  );
  put(
    "attribution",
    place.provider +
      " · " +
      t(
        "시간표 일부 가공",
        "Timetable excerpts adapted",
        "時刻表の一部を加工",
      ) +
      " · R. Kujala, C. Weckström, R. Darst",
  );
  const [name, href] = licenses[place.terms];
  $("licence").href = href;
  put("licence", name + " ↗");
  put("source", t("원자료 ↗", "Source data ↗", "元データ ↗"));
  put("paper", t("연구 논문 ↗", "Study ↗", "論文 ↗"));
  put("methodOpen", t("계산 방법", "Method", "計算方法"));
  put(
    "dialogTitle",
    t(
      "환승 실험 읽는 법",
      "Reading the transfer study",
      "乗り継ぎ実験の読み方",
    ),
  );
  $("methodText").replaceChildren(
    ...methods().map(([h, c]) => {
      const p = el("p");
      p.append(el("b", h), c);
      return p;
    }),
  );
}
function render() {
  chrome("navBus", render);
  title();
  headline();
  ridersPanel();
  graph();
  evidence();
  const comparisons = localCompare(s, (config) => {
    select(config);
    window.scrollTo({ top: 0, behavior: "instant" });
    $("city").focus({ preventScroll: true });
  });
  $("citiesExport").onclick = () =>
    saveFile(
      "transfer-cities-" + s.config.slot + ".csv",
      contrastCSV(comparisons),
    );
  paint();
  runLabel();
  historyState();
}
$("prev").onclick = () => changeCity(nextCity(-1));
$("next").onclick = () => changeCity(nextCity(1));
$("other").onclick = () => {
  changeCity(nextCity(1));
  window.scrollTo({ top: 0, behavior: "instant" });
};
$("city").onchange = () => changeCity($("city").value);
for (const k of periods) $(k).onclick = () => changeCity(s.config.city, k);
$("restore").onclick = () => changeCity(s.config.city);
$("toAuto").onclick = () => {
  mode = "auto";
  paint();
  historyState();
};
$("toMap").onclick = () => {
  mode = "map";
  paint();
  historyState();
};
$("toScene").onclick = () => {
  mode = "scene";
  paint();
  historyState();
};
$("late").oninput = () => select({ late: Number($("late").value) });
for (let n = 0; n < 4; n++) $("cap" + n).onclick = () => select({ limit: n });
for (const key of ["riders", "change"])
  $(key).oninput = () =>
    select({ [key]: Number($(key).value) }, { keep: true });
$("run").onclick = play;
$("cursor").oninput = () => seek(Number($("cursor").value));
$("methodOpen").onclick = () => {
  stop();
  open();
  $("methodText").scrollTop = 0;
};
$("csv").onclick = () =>
  saveFile(
    `connections-${s.config.city}-${s.date}-${s.config.slot}-${s.config.limit}.csv`,
    spreadsheet(s.config),
  );
$("try").onclick = $("switch").onclick = (event) => {
  if (s.held) select({ limit: 0 });
  else if (s.avoidable) select({ limit: s.required });
  else if (!s.missed) select({ late: s.margin + 1, limit: 0 });
  else select({ late: s.margin + 2, limit: 2 });
  if (event.currentTarget.id === "try") {
    const display = $("scene").getBoundingClientRect();
    if (display.top < 0 || display.bottom > innerHeight - 70)
      $("exhibit").scrollIntoView({ block: "start", behavior: "instant" });
    if (motion) play();
  }
};
render();
