import {
  cityCodes,
  parse,
  dayLabel,
  dates,
  shifts,
  stations,
  stationNames,
  padHour,
  shiftHours,
  orderings,
  directions,
  capacities,
  trucks,
  contrast,
  month,
  trained,
  csvRows,
} from "./bike-model.js";
import {
  sources,
  cityName,
  question,
  shortDay,
  moveName,
  effect,
  signed,
  methods,
} from "./bike-copy.js";
import { colors } from "./bike-stage.js";
import { bikeViewer } from "./bike-viewer.js";
import {
  $,
  put,
  t,
  lang,
  chrome,
  args,
  pressed,
  announce,
  saveFile,
  dialog,
  address,
  motion,
  icon,
} from "./world-ui.js";

const q = new URLSearchParams(location.search),
  state = parse(q);
let flat = q.get("map") === "plan",
  moving = q.get("base") !== "1",
  cycle = 0;
let result,
  period,
  hint,
  timer = 0;
const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const two = (h) => String(h).padStart(2, "0");
const select = (id, values, label, chosen) => {
  const el = $(id);
  el.replaceChildren(...values.map((v) => new Option(label(v), v)));
  el.value = String(chosen);
};
const css = (e, s) =>
  e.style.setProperty("--tone", "#" + colors[s].toString(16).padStart(6, "0"));
const tone = (n) => (n < 0 ? "negative" : n === 0 ? "same" : "positive");
const limit = (v, min, max) => Math.max(min, Math.min(v, max));
const vehicles = (x) =>
  t(x + "대", String(x) + (x === 1 ? " bike" : " bikes"), x + "台");
const actual = () => (moving ? result.plan : result.base);
const safeDay = (d) => dayLabel(d).slice(5).replace("-", ".");
function cityLabels() {
  const name = cityName(state.city);
  document.title =
    t(
      name + " 공유자전거 재배치",
      name + " bike share",
      name + "の自転車再配置",
    ) + " · Parallel Cities";
  const back =
    "discover.html" +
    args() +
    "&city=" +
    state.city +
    "&study=bike-" +
    state.city;
  $("navDiscover").href = $("backMap").href = back;
  const trip = ["buenosaires", "taipei"].includes(state.city);
  if (trip)
    $("navCounts").href = "counters.html" + args() + "&city=" + state.city;
  const [provider, license, licenseUrl, url] = sources[state.city];
  put(
    "source",
    t(
      "2025년 8월 · 시간대별 대여·반납 기록을 집계한 모의실험",
      "August 2025 · Replay using hourly checkouts and returns",
      "2025年8月 · 貸出・返却の時間別集計を使った模擬実験",
    ),
  );
  $("citySource").href = url;
  $("licence").href = licenseUrl;
  put("citySource", provider + " ↗");
  put("licence", license + " ↗");
  put(
    "chapter",
    t(
      "공유자전거 운영 · 2025년 8월",
      "Shared bikes · August 2025",
      "シェアサイクル運営 · 2025年8月",
    ),
  );
  put("ask", question(state.city));
  select("town", cityCodes, cityName, state.city);
  select("aug", dates, shortDay, state.day);
}
function words() {
  chrome("navBike", render);
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  put("navGuide", t("선택 비교", "Stories", "選択比較"));
  put("navBike", t("자전거", "Bike share", "自転車"));
  put("methodOpen", t("실험 안내", "How it works", "使い方"));
  put(
    "methodTitle",
    t(
      "대여소가 비거나 가득 차는 이유",
      "When stations run empty or full",
      "空車と満車の理由",
    ),
  );
  announce("close", t("닫기", "Close", "閉じる"));
  announce("town", t("도시", "City", "都市"));
  announce("aug", t("실험 날짜", "Replay date", "実験日"));
  announce("commute", t("비교 시간대", "Shift", "時間帯"));
  announce(
    "view",
    t(
      "가상 대여소 세 곳. 드래그로 회전하고 대여소를 눌러 보세요.",
      "Three model stations. Drag to rotate. Tap a station.",
      "3地点の模型。ドラッグで回転、地点を押して選択。",
    ),
  );
  announce("moment", t("현지 시각", "Local time", "現地時刻"));
  announce("rackList", t("대여소 선택", "Select a station", "地点を選択"));
  put("am", t("아침", "Morning", "朝") + " " + shiftHours(6));
  put("pm", t("저녁", "Evening", "夕方") + " " + shiftHours(16));
  put("clockTitle", t("현지 시각", "Local time", "現地時刻"));
  put(
    "routeHead",
    t("트럭 한 대로 옮기기", "Send one truck", "トラック1台で移動"),
  );
  put("tripTitle", t("이동 방향", "Route", "移動方向"));
  put("cargoTitle", t("적재 한도", "Truck limit", "積載上限"));
  put("dockTitle", t("지점당 거치대", "Docks per site", "各地点の枠"));
  put("orderTitle", t("한 시간 안의 순서", "Within the hour", "1時間内の順序"));
  put("export", t("시간별 CSV ↓", "Hourly CSV ↓", "時間別CSV ↓"));
  put(
    "monthTitle",
    t(
      "다른 날에도 효과가 있었을까요?",
      "Would it help on other days?",
      "ほかの日でも役立つ？",
    ),
  );
  put(
    "key",
    t(
      "＋ 미처리 감소   − 미처리 증가 · 날짜를 눌러 재생",
      "＋ fewer gaps   − more gaps · Choose a day to replay",
      "＋ 未対応減   − 未対応増 · 日付で再生",
    ),
  );
  put("backMap", t("← 도시 지도", "← City map", "← 都市マップ"));
  put(
    "motion",
    motion
      ? t("모션 끄기", "Motion off", "動きオフ")
      : t("모션 켜기", "Motion on", "動きオン"),
  );
  put("reverse", t("방향 바꾸기 ⇄", "Reverse ⇄", "逆向き ⇄"));
  put("unitTag", t("누적 미처리", "Cumulative gaps", "累積未対応"));
  announce("in", t("확대", "Zoom in", "拡大"));
  announce("out", t("축소", "Zoom out", "縮小"));
  announce("reset", t("처음 시점", "Reset view", "視点を戻す"));
  $("reset").innerHTML = icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 2v6h6"/>');
  const info = methods();
  if (state.city === "toronto")
    info.push([
      t("토론토의 대여소 번호", "Toronto station IDs", "トロントの地点番号"),
      t(
        "도착지 이름에 출발지 이름이 반복되는 기록이 있어 대여와 반납을 각각 대여소 번호로 집계했습니다. 표시는 첫 주의 출발지 이름을 따릅니다.",
        "The destination label repeats the start station in this file. The two station ID fields drive the counts. Labels use names from the first week of departures.",
        "返却名に貸出名が繰り返されるため、貸出と返却の各地点番号で集計し、初週の貸出名を表示しています。",
      ),
    ]);
  $("principles").replaceChildren(
    ...info.flatMap(([title, line]) => [node("h3", title), node("p", line)]),
  );
  cityLabels();
}
function settings() {
  select("trip", directions, moveName, state.direction);
  select("cargo", trucks, vehicles, state.load);
  select(
    "capacity",
    capacities,
    (n) => t(n + "칸", n + " docks", n + "枠"),
    state.cap,
  );
  const orders = [
    t("대여·반납 상계", "Net totals", "差し引き"),
    t("대여 먼저", "Checkouts first", "貸出が先"),
    t("반납 먼저", "Returns first", "返却が先"),
  ];
  select("rule", orderings, (k) => orders[orderings.indexOf(k)], state.order);
  $("aug").value = state.day;
  pressed($("am"), state.shift === 6);
  pressed($("pm"), state.shift === 16);
}
function report() {
  put(
    "tradeLink",
    t(
      "배차 AI가 정보를 산다면?",
      "What if an AI buys data?",
      "AIがデータを買ったら？",
    ) + " →",
  );
  $("tradeLink").href =
    "bike-trade.html" +
    args() +
    "&city=" +
    state.city +
    "&shift=" +
    state.shift +
    "&day=" +
    Math.max(18, state.day);

  const { base, plan, avoided } = result;
  const road = moveName(state.direction),
    when =
      state.shift === 6
        ? t("저녁", "evening", "夕方")
        : t("아침", "morning", "朝");
  const opposite = contrast({ ...state, shift: state.shift === 6 ? 16 : 6 });
  put(
    "scoreTitle",
    t("6시간 미처리 · 모의값", "6 h gaps · model", "6時間の未対応 · 試算"),
  );
  put("saving", effect(avoided));
  $("saving").parentElement.className = "score " + tone(avoided);
  const beforeAfter = (label, a, b) =>
    node("span", label + " " + a + " → " + b);
  $("verdict").replaceChildren(
    beforeAfter(t("대여 불가", "No bike", "貸出不可"), base.low, plan.low),
    beforeAfter(t("반납 불가", "No dock", "返却不可"), base.high, plan.high),
  );
  if (state.city === "oslo")
    put(
      "ask",
      t(
        "아침에 옮긴 자전거 " + plan.qty + "대, 저녁에도 도움이 될까요?",
        "Move " + vehicles(plan.qty) + ". Will it help in the evening too?",
        "朝に移した" + plan.qty + "台、夕方も役立つ？",
      ),
    );
  const oppositeNumber = effect(opposite.avoided);
  put(
    "hook",
    t(
      road +
        " · " +
        plan.qty +
        "대 이동. " +
        when +
        "에도 같은 방향으로 옮기면 미처리 " +
        oppositeNumber +
        ".",
      road +
        " with " +
        vehicles(plan.qty) +
        ". " +
        (opposite.avoided ? oppositeNumber + " gaps" : "Same gap count") +
        " on the " +
        when +
        " shift.",
      road +
        "へ" +
        plan.qty +
        "台。" +
        when +
        "に同じ移動をすると、未対応は" +
        oppositeNumber +
        "。",
    ),
  );
  const prefix =
    hint.days.length === 5
      ? t("첫 주 평일", "Week 1 · weekdays", "初週平日")
      : t("첫 주 주말", "Week 1 · weekend", "初週末");
  put(
    "suggestion",
    prefix +
      " · " +
      (hint.suggest
        ? t("추천 ", "Try ", "推奨 ") + moveName(hint.suggest)
        : t("그대로 두기", "Keep in place", "移動不要")),
  );
  const on = hint.suggest
    ? hint.suggest === state.direction && moving
    : !moving;
  put(
    "apply",
    on
      ? t("적용 중", "Applied", "選択中")
      : hint.suggest
        ? t("추천 적용", "Use route", "適用")
        : t("그대로 보기", "View baseline", "移動なし"),
  );
  $("apply").disabled = on;
  if (plan.qty < state.load)
    put(
      "suggestion",
      t(
        "출발 재고는 " + plan.qty + "대뿐입니다.",
        "Only " + vehicles(plan.qty) + " at pickup.",
        "出発地点の在庫は" + plan.qty + "台です。",
      ),
    );
  else if (!hint.suggest)
    put(
      "suggestion",
      prefix + " · " + t("그대로 두기", "Keep in place", "移動不要"),
    );
  const different = orderings.map((order) =>
    signed(contrast({ ...state, order }).avoided),
  );
  put(
    "whatIf",
    t(
      "미처리 감소분 · 상계 " +
        different[0] +
        " · 대여 먼저 " +
        different[1] +
        " · 반납 먼저 " +
        different[2] +
        ". 시작 재고는 거치대의 절반입니다.",
      "Gaps avoided · Net " +
        different[0] +
        " · Checkouts first " +
        different[1] +
        " · Returns first " +
        different[2] +
        ". Each site starts half full.",
      "未対応の減少数 · 差引 " +
        different[0] +
        " · 貸出先 " +
        different[1] +
        " · 返却先 " +
        different[2] +
        "。開始時の在庫は各地点とも半分です。",
    ),
  );
}

function calendar() {
  const { n, same, loss, worst, best, sum } = period;
  const low = result.avoided >= 0;
  const alt = low ? worst : best;
  put(
    "opposite",
    low
      ? t("가장 불리한 날", "Worst day", "最も不利な日")
      : t("가장 유리한 날", "Best day", "最も有利な日"),
  );
  $("opposite").onclick = () => goDay(alt.day);
  $("opposite").hidden = best.avoided === worst.avoided;
  put(
    "recap",
    t(
      "8월 11~31일 · 개선 " +
        n +
        "일, 동일 " +
        same +
        "일, 악화 " +
        loss +
        "일. 21일간 미처리 " +
        effect(sum) +
        ".",
      "Aug 11–31 · " +
        n +
        " better, " +
        same +
        " unchanged, " +
        loss +
        " worse. " +
        (sum ? effect(sum) + " gaps in total." : "No net change over 21 days."),
      "8月11〜31日 · 改善" +
        n +
        "日、同じ" +
        same +
        "日、悪化" +
        loss +
        "日。未対応は合計で" +
        effect(sum) +
        "。",
    ),
  );
  $("days").replaceChildren(
    ...period.rows.map((r) => {
      const b = node("button", null, tone(r.avoided));
      b.dataset.day = r.day;
      pressed(b, r.day === state.day);
      b.append(node("small", two(r.day)), node("b", signed(r.avoided)));
      const desc =
        shortDay(r.day) +
        " · " +
        effect(r.avoided) +
        " (" +
        r.base +
        " → " +
        r.plan +
        ")";
      b.title = desc;
      b.setAttribute("aria-label", desc);
      b.onclick = () => goDay(r.day);
      return b;
    }),
  );
}
function goDay(day) {
  state.day = day;
  update();
  $("lab").scrollIntoView({
    block: "nearest",
    behavior: motion ? "smooth" : "instant",
  });
}
function chart() {
  const { base, plan } = result;
  const peak = Math.max(base.gap, plan.gap, 1);
  const x = (i) => i * 60,
    y = (n) => 94 - (n / peak) * 86;
  const points = (s) => s.frames.map((r, i) => x(i) + "," + y(r.gap)).join(" ");
  const poly = (s, stroke, attrs = "") =>
    '<polyline fill="none" stroke-linejoin="round" stroke-width="2.6" stroke="' +
    stroke +
    '" points="' +
    points(s) +
    '" vector-effect="non-scaling-stroke" ' +
    attrs +
    "/>";
  const selected = (i) =>
    '<line x1="' +
    x(i) +
    '" y1="0" x2="' +
    x(i) +
    '" y2="102" stroke="var(--sub)" stroke-width="1" stroke-dasharray="3 4"/>';
  const dot = (s, fill) =>
    '<circle cx="' +
    x(state.at) +
    '" cy="' +
    y(s.frames[state.at].gap) +
    '" r="4.4" stroke="var(--paper)" stroke-width="1.7" fill="' +
    fill +
    '"/>';
  $("trend").querySelector("svg").innerHTML =
    [0, 1, 2]
      .map(
        (i) =>
          '<path d="M0 ' +
          (8 + 43 * i) +
          ' h360" stroke="var(--border)" vector-effect="non-scaling-stroke"/>',
      )
      .join("") +
    '<polygon fill="var(--soft)" points="0,94 ' +
    points(plan) +
    ' 360,94"/>' +
    poly(plan, "var(--accent)") +
    poly(base, "var(--muted)", 'stroke-dasharray="5 5"') +
    selected(state.at) +
    dot(base, "var(--muted)") +
    dot(plan, "var(--accent)");
  const stamp = (v) => padHour(v.hour);
  const totals = stamp(plan.frames[state.at]);
  put(
    "baseTag",
    t("이동 없음 ", "Stay ", "移動なし ") + base.frames[state.at].gap,
  );
  put(
    "newTag",
    t("이동 시 ", "Move ", "移動あり ") + plan.frames[state.at].gap,
  );
  put("unitTag", totals + " · " + t("누적 미처리", "gaps", "累積未対応"));

  for (const id of ["ticks", "axis"])
    $(id).replaceChildren(
      ...plan.frames.map((f, i) =>
        node(i === state.at ? "b" : "span", two(f.hour)),
      ),
    );
  const buttons = $("targets");
  if (!buttons.children.length)
    for (const [i] of plan.frames.entries()) {
      const b = node("button");
      b.onclick = () => position(i);
      buttons.append(b);
    }
  for (const [i, b] of Array.from(buttons.children).entries()) {
    const label =
      stamp(plan.frames[i]) +
      " · " +
      t("이동 전후 누적", "Gaps, stay vs move", "累積未対応") +
      " " +
      base.frames[i].gap +
      " → " +
      plan.frames[i].gap;
    b.title = label;
    b.setAttribute("aria-label", label);
    pressed(b, i === state.at);
    const left = (100 * i) / 6;
    b.style.left = left + "%";
  }
}
function populate() {
  if ($("rackList").children.length) return;
  for (const [i, letter] of stations.entries()) {
    const b = node("button"),
      top = node("span", null, "inventory");
    top.append(node("b", letter), node("strong"), node("small"));
    const bar = node("span", null, "fillBar");
    bar.append(node("i"));
    b.append(top, bar, node("span", null, "status"));
    const plan = node("button");
    plan.append(node("b"), node("span", null, "slots"));
    for (const el of [b, plan]) {
      css(el, i);
      el.onclick = () => focusStation(i);
    }
    $("rackList").append(b);
    $("plan").append(plan);
  }
}
function focusStation(i) {
  state.focus = i;
  tick();
}
function notes() {
  const frame = actual().frames[state.at],
    names = stationNames(state.city);
  for (const [i, n] of frame.values.entries()) {
    const b = $("rackList").children[i],
      p = $("plan").children[i];
    const name = stations[i] + " · " + names[i];
    b.querySelector("strong").textContent = n.stock + " / " + state.cap;
    b.querySelector("small").textContent = t("대", "bikes", "台");
    b.querySelector("i").style.width = (100 * n.stock) / state.cap + "%";
    const msg = n.low
      ? t("대여 불가 " + n.low, "No bike · " + n.low, "貸出不可 " + n.low)
      : n.high
        ? t("반납 불가 " + n.high, "No dock · " + n.high, "返却不可 " + n.high)
        : t(
            "빈자리 " + (state.cap - n.stock) + "칸",
            state.cap - n.stock + " free docks",
            "空き " + (state.cap - n.stock) + "枠",
          );
    b.querySelector(".status").textContent = msg;
    b.classList.toggle("issue", n.gap > 0);
    p.querySelector("b").textContent = stations[i] + " · " + n.stock;
    const dots = p.querySelector(".slots");
    if (dots.children.length !== state.cap)
      dots.replaceChildren(
        ...Array.from({ length: state.cap }, () => node("i")),
      );
    for (const [j, dot] of Array.from(dots.children).entries())
      dot.classList.toggle("filled", j < n.stock);
    for (const el of [b, p]) {
      pressed(el, state.focus === i);
      el.title = name;
      el.setAttribute(
        "aria-label",
        name + " · " + n.stock + " / " + state.cap + " · " + msg,
      );
    }
  }
  const r = frame.values[state.focus],
    label = stations[state.focus] + " · " + names[state.focus];
  put("station", label);
  const span = two(frame.hour - 1) + "–" + two(frame.hour);
  const reason = $("stationDelta");
  const delta = result.byStation[state.focus];
  reason.className = tone(delta);
  reason.textContent =
    stations[state.focus] +
    t("의 6시간 미처리 ", " · 6 h gaps · ", "の6時間の未対応 ") +
    effect(delta);
  put(
    "recorded",
    state.at
      ? span +
          " · " +
          t(
            "대여 " + r.rent + " · 반납 " + r.back,
            r.rent + " out · " + r.back + " in",
            "貸出 " + r.rent + " · 返却 " + r.back,
          )
      : t("시작 재고 ", "Starting stock ", "開始時の在庫 ") + vehicles(r.stock),
  );
  put(
    "modelTitle",
    moving
      ? t("옮긴 경우", "After transfer", "移動あり")
      : t("그대로 둔 경우", "No transfer", "移動なし"),
  );
  put(
    "baseline",
    moving
      ? t("그대로 보기", "No transfer", "移動なし")
      : t("옮겨 보기", "With transfer", "移動あり"),
  );
  put(
    "modelBadge",
    t("모의 배치", "Model layout", "模式図") +
      " · " +
      (moving
        ? moveName(state.direction) + " " + vehicles(result.plan.qty)
        : t("이동 없음", "No move", "移動なし")),
  );
  put("clockNow", padHour(frame.hour));
  $("moment").value = state.at;
  $("moment").setAttribute("aria-valuetext", padHour(frame.hour));
  runLabel();
}
function scene() {
  const track = actual(),
    sample = track.frames[state.at];
  display(
    {
      id: state.city + "-" + state.cap,
      topic: "counts",
      date: dayLabel(state.day),
      value: [
        moving,
        state.focus,
        state.direction,
        state.load,
        state.order,
      ].join("/"),
      frames: [
        {
          ...sample,
          focus: state.focus,
          index: state.at,
          from: track.from,
          to: track.to,
          move: moving,
          cycle,
          movement: state.direction,
        },
      ],
    },
    flat,
  );
}
function tick() {
  address({ ...state, map: flat ? "plan" : "scene", base: moving ? 0 : 1 });
  notes();
  chart();
  scene();
}
function update() {
  stop();
  result = contrast(state);
  period = month(state);
  hint = trained(state);
  settings();
  report();
  calendar();
  tick();
}
function render() {
  words();
  populate();
  update();
}
function runLabel() {
  put(
    "run",
    timer
      ? t("Ⅱ 멈춤", "Ⅱ Pause", "Ⅱ 停止")
      : state.at === 6
        ? t("↻ 다시", "↻ Replay", "↻ もう一度")
        : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
}
function stop() {
  clearInterval(timer);
  timer = 0;
  runLabel();
}
function position(i) {
  stop();
  state.at = i;
  if (!i) cycle++;
  tick();
}
function play() {
  if (timer) {
    stop();
    return;
  }
  if (state.at === 6) {
    state.at = 0;
    cycle++;
  }
  timer = setInterval(() => {
    state.at++;
    if (state.at >= 6) stop();
    tick();
  }, 1850);
  tick();
}

for (const [id, key] of Object.entries({
  town: "city",
  aug: "day",
  rule: "order",
  trip: "direction",
  capacity: "cap",
  cargo: "load",
}))
  $(id).onchange = () => {
    state[key] =
      typeof state[key] === "number" ? Number($(id).value) : $(id).value;
    if (id === "town") {
      state.focus = 0;
      words();
    }
    if (id === "trip" || id === "cargo") {
      moving = true;
      cycle++;
    }
    update();
  };
$("am").onclick = () => {
  state.shift = 6;
  update();
};
$("pm").onclick = () => {
  state.shift = 16;
  update();
};
$("moment").oninput = () => position(Number($("moment").value));
$("run").onclick = play;
$("variant").onclick = () => {
  flat = !flat;
  tick();
};
$("baseline").onclick = () => {
  moving = !moving;
  cycle++;
  report();
  tick();
};
$("apply").onclick = () => {
  moving = !!hint.suggest;
  if (moving) state.direction = hint.suggest;
  cycle++;
  update();
};
$("reverse").onclick = () => {
  state.direction = state.direction[1] + state.direction[0];
  moving = true;
  cycle++;
  update();
};
$("export").onclick = () =>
  saveFile(
    "bikes-" +
      state.city +
      "-" +
      dayLabel(state.day) +
      "-" +
      state.shift +
      ".csv",
    "\uFEFF" + csvRows(state),
  );
const more = dialog("method", "close", "methodOpen");
$("methodOpen").onclick = () => {
  stop();
  more();
};
const display = bikeViewer(focusStation, stop);
render();
