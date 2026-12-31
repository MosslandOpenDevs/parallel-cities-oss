import {
  $,
  t,
  lang,
  pressed,
  put,
  announce,
  args,
  address,
  chrome,
  saveFile,
  motion,
  icon,
} from "./world-ui.js";
import { stations } from "./transfer-cities.js";
import {
  ids,
  periods,
  chapters,
  interpolate,
  clock,
  simulate,
} from "./transfer-model.js";
import {
  dates,
  licenses,
  riders,
  duration,
  phaseLine,
} from "./transfer-copy.js";
import {
  scenario,
  purchase,
  preview,
  csv,
  reportRows,
} from "./transfer-desk-model.js";
import {
  options,
  brief,
  supplied,
  statusText,
  waitText,
  impact,
  tell,
  lesson,
  notes,
} from "./transfer-desk-copy.js";
import { parseMoc, formatMoc } from "./sdk/moc-spend/index.js";
import { viewer } from "./transfer-view.js";

const query = new URLSearchParams(location.search),
  kit = document.body.hasAttribute("data-moc-kit");
let config = scenario(Object.fromEntries(query)),
  receipt = null,
  generation = 0;
const el = (tag, txt = "", cls = "") => {
  const element = document.createElement(tag);
  element.textContent = txt;
  if (cls) element.className = cls;
  return element;
};
const tone = (node, n) => {
  node.dataset.tone = n < 0 ? "neg" : n > 0 ? "pos" : "zero";
  return node;
};
let playing = false,
  raf = 0,
  begin = 0,
  playhead = 0,
  points = [],
  flat = query.get("view") === "map";
const stage = viewer(stop, () => paint());

function control() {
  put(
    "run",
    playing
      ? t("Ⅱ 일시정지", "Ⅱ Pause", "Ⅱ 一時停止")
      : playhead >= 1
        ? t("↻ 다시 보기", "↻ Replay", "↻ 再生")
        : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
}
function paint() {
  if (!receipt || !points.length) return;
  const s = receipt.actual;
  const now = interpolate(points, "ms", playhead * points.at(-1).ms);
  const full = stage(s, now, flat);
  pressed($("toScene"), full);
  pressed($("toMap"), !full);
  put(
    "stamp",
    dates(s.date) +
      " · " +
      (full
        ? t("정류장 모형", "Model stop", "停留所模型")
        : t("정류장 좌표", "Stop coordinates", "停留所座標")),
  );
  put("phase", phaseLine(s, now));
  put("now", clock(now, true));
  $("scrub").value = Math.round(playhead * 1000);
  $("scrub").setAttribute("aria-valuetext", clock(now, true));
  control();
}
function stop() {
  playing = false;
  cancelAnimationFrame(raf);
  control();
}
function tick(ms) {
  if (!playing) return;
  playhead = Math.min(1, Math.max(0, (ms - begin) / points.at(-1).ms));
  if (playhead >= 1) stop();
  paint();
  if (playing) raf = requestAnimationFrame(tick);
}
$("run").onclick = () => {
  if (!receipt) return;
  if (playing) {
    stop();
    return;
  }
  if (playhead >= 1) playhead = 0;
  playing = true;
  begin = performance.now() - playhead * points.at(-1).ms;
  control();
  raf = requestAnimationFrame(tick);
};
$("scrub").oninput = () => {
  stop();
  playhead = Number($("scrub").value) / 1000;
  paint();
};
for (const k of ["toScene", "toMap"])
  $(k).onclick = () => {
    flat = k === "toMap";
    paint();
    syncUrl();
  };
function syncUrl() {
  address({ ...config, view: flat ? "map" : "scene" });
}
function hero() {
  const place = stations[config.city];
  const share =
    "transfer.html" +
    args() +
    "&" +
    new URLSearchParams({
      city: config.city,
      slot: config.slot,
      change: config.change,
      riders: config.riders,
      late: config.late,
      limit: receipt?.advice.hold ?? config.limit,
    });
  const globe =
    "discover.html" +
    args() +
    "&city=" +
    config.city +
    "&study=transfer-" +
    config.city;
  const home = "index.html" + args();
  const name = t("AI 배차실", "AI dispatcher", "AI配車室");
  document.title = place[lang] + " · " + name + " · Parallel Cities";
  put("navDesk", name);
  put(
    "navDiscover",
    kit
      ? t("모의 거래", "Simulations", "取引デモ")
      : t("도시 지도", "City map", "都市マップ"),
  );
  $("navDiscover").href = $("mapLink").href = kit ? home : globe;
  put("mapLink", "← " + $("navDiscover").textContent);
  put(
    "navBus",
    kit
      ? t("자전거 배차", "Bike share", "自転車")
      : t("버스 환승", "Bus transfers", "バス乗り継ぎ"),
  );
  $("navBus").href = kit ? "bike-trade.html" + args() : share;
  $("other").href = $("detailLink").href = kit ? home : share;
  put(
    "other",
    kit
      ? t("다른 실험 →", "More simulations →", "ほかの実験 →")
      : t(
          "이 조건으로 환승 실험 →",
          "Explore this connection →",
          "この条件で乗り継ぎを試す →",
        ),
  );
  put(
    "detailLink",
    kit
      ? t("다른 거래 →", "More trades →", "ほかの取引 →")
      : t("시간표 자세히 →", "Full timetable →", "時刻表へ →"),
  );
  if (kit)
    for (const key of [
      "navHome",
      "navReach",
      "navCounts",
      "navGuide",
      "navMel",
      "home",
    ])
      $(key).href = home;
  put(
    "topic",
    place[lang] +
      "  /  " +
      t(
        "환승 판단 실험 · 16개 도시",
        "Connection desk · 16 cities",
        "乗り継ぎ判断 · 16都市",
      ),
  );
  put(
    "question",
    t(
      "환승객 " + config.change + "명을 위해 출발을 늦출까요?",
      "Hold the bus for " +
        config.change +
        " transferring " +
        (config.change === 1 ? "rider?" : "riders?"),
      "乗り継ぐ" + config.change + "人のために出発を遅らせる？",
    ),
  );
  const selector = $("city");
  if (selector.dataset.lang !== lang) {
    selector.replaceChildren(
      ...ids.map((k) => new Option(stations[k][lang], k)),
    );
    selector.dataset.lang = lang;
  }
  selector.value = config.city;
  const titles = [
    t("아침", "AM", "朝"),
    t("낮", "Noon", "昼"),
    t("저녁", "PM", "夕"),
  ];
  periods.forEach((k, i) => {
    put(k, titles[i]);
    pressed($(k), config.slot === k);
  });
  for (const [key, label] of Object.entries({
    city: t("도시", "City", "都市"),
    prev: t("이전 도시", "Previous city", "前の都市"),
    next: t("다음 도시", "Next city", "次の都市"),
    periods: t("시간대", "Time of day", "時間帯"),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("시점 초기화", "Reset view", "視点を戻す"),
    busModel: t(
      "정류장 모형 · 드래그 또는 방향키로 회전",
      "Stop model · drag or use arrow keys to rotate",
      "停留所模型 · ドラッグまたは矢印キーで回転",
    ),
    routeMap: t("노선도", "Route map", "路線図"),
    scrub: t("모의 시각", "Simulated time", "模擬時刻"),
    cityFile: t(
      "16개 도시 비교표 저장",
      "Download 16-city comparison",
      "16都市の比較表を保存",
    ),
  }))
    announce(key, label);
  const [nameTag, url] = licenses[place.terms];
  put("attribution", "Kujala et al. · " + place.provider);
  $("licence").href = url;
  put("licence", nameTag);
  put("source", t("시간표 자료", "Timetables", "時刻表データ"));
  put("paper", t("논문", "Study", "論文"));
}
function inputs() {
  for (const [k, label] of Object.entries({
    poolName: t(
      "두 AI의 공동 한도",
      "Shared spending cap",
      "2つのAIの共通上限",
    ),
    simTag: t("모의 거래", "Simulated MOC", "模擬取引"),
    narrow: "1.200 MOC",
    both: "1.300 MOC",
    orderName: t("구매 순서", "Order strategy", "購入順"),
    replyName: t("첫 판매자의 응답", "First seller", "最初の売り手"),
    toScene: "3D",
    toMap: t("노선도", "Map", "路線図"),
    clockText: t("모의 시각", "Simulated time", "模擬時刻"),
    afterHead: t(
      "어떤 정보가 결정을 바꿀까요?",
      "Which report changes the decision?",
      "判断を変えるのはどの情報？",
    ),
    resetCase: t("처음부터", "Reset", "初期設定"),
    lateLabel: t("첫 버스 지연", "Incoming delay", "最初の便の遅れ"),
    loadLabel: t("버스 안 승객", "On board", "車内の人数"),
    peopleLabel: t("환승할 승객", "Transferring", "乗り継ぐ人数"),
    limitLabel: t("최대 대기", "Max hold", "待機上限"),
    acrossTitle: t(
      "16개 도시에서 같은 실험을 하면",
      "Try all 16 cities",
      "16都市で同じ条件を試す",
    ),
    auditTitle: t("모의 거래 기록", "Simulated receipts", "模擬取引の記録"),
    downloadPolicy: t("지출 규칙 ↓", "Policy ↓", "支出ルール ↓"),
    downloadLog: t("거래 기록 ↓", "Journal ↓", "取引記録 ↓"),
    methodTitle: t(
      "자료 출처와 판단 기준",
      "Sources and assumptions",
      "出典と判断基準",
    ),
  }))
    put(k, label);
  for (const [k, opts] of Object.entries(options())) {
    for (const option of $(k).options) option.textContent = opts[option.value];
    $(k).value = config[k];
  }
  pressed($("narrow"), config.pool === "1.200");
  pressed($("both"), config.pool === "1.300");
  for (const k of ["late", "riders", "change", "limit"]) {
    $(k).value = config[k];
    const value =
      k === "riders" || k === "change"
        ? riders(config[k])
        : duration(config[k]);
    put(k + "Value", value);
    $(k).setAttribute("aria-valuetext", value);
  }
}

const icons = {
  arrival: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  load: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-1a7 7 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m1 2a6 6 0 0 1 5 6"/>',
};
function allocation(r) {
  const group = r.snapshot.groups[0],
    cap = Number(group.limit);
  [r.spent, r.held, group.available].forEach(
    (v, i) =>
      ($("funding").children[i].style.width = (Number(v) * 100) / cap + "%"),
  );
  put("spending", t("지급 ", "Paid ", "支払 ") + r.spent);
  put("reserved", t("대기 ", "Held ", "保留 ") + r.held);
  $("reserved").toggleAttribute("data-nonzero", parseMoc(r.held) > 0n);
  put("remaining", t("남은 한도 ", "Left ", "残り ") + group.available);
  const rows = [],
    records = [];
  r.orders.forEach(({ id, status, value, price, after }, i) => {
    const paid = status === "paid",
      pending = status === "noReply" || status === "wrong";
    const row = el(
      "div",
      "",
      "signalRow " +
        (paid ? "ok" : pending || status === "group_limit" ? "wait" : ""),
    );
    const glyph = el("span", "", "glyph");
    glyph.innerHTML = icon(icons[id]);
    glyph.append(el("small", String(i + 1)));
    const main = el("div");
    main.append(el("b", brief(id)), el("small", price + " MOC"));
    const last = el("b", paid ? supplied(id, value) : statusText()[status]);
    last.append(
      el(
        "small",
        paid
          ? statusText().paid
          : pending
            ? t("금액 보류", "Funds held", "保留中")
            : t("지급 없음", "No charge", "支払なし"),
      ),
    );
    row.dataset.report = id;
    row.dataset.status = status;
    row.append(glyph, main, last);
    rows.push(row);
    const event = [
      brief(id),
      statusText()[status],
      t("지급 누계 ", "Paid so far ", "支払累計 ") + after.spent,
      t("보류 ", "Held ", "保留 ") + after.held,
      t("남은 한도 ", "Left ", "残り ") + after.available + " MOC",
    ];
    records.push(el("li", event.join(" · ")));
  });
  $("requests").replaceChildren(...rows);
  $("record").replaceChildren(...records);
  put("replayState", t("재검증 통과", "Replay verified", "再検証済み"));
  put(
    "auditMeaning",
    t(
      "전체 1.500 MOC 중 두 AI가 함께 쓸 수 있는 금액은 " +
        group.limit +
        " MOC입니다. 지급액과 답변을 기다리는 금액을 모두 합쳐 한도를 확인합니다.",
      "These agents can use " +
        group.limit +
        " of the account’s 1.500 MOC. Both paid and outstanding orders count against their cap.",
      "全体の1.500 MOCのうち、2つのAIが使えるのは計" +
        group.limit +
        " MOCです。支払いと仮押さえの両方を上限に含めます。",
    ),
  );
  $("methodBody").replaceChildren(...notes().map((txt) => el("p", txt)));
}
function reasoning(r) {
  const { advice: a, actual: s, config: c, both } = r;
  put(
    "callName",
    s.one.name +
      " → " +
      s.two.name +
      " · " +
      t("배차 AI의 결정", "Dispatch decision", "配車AIの判断"),
  );
  put("directive", waitText(a.hold));
  const missing = t(" 가정", " assumed", "と仮定");
  put(
    "signals",
    "AI  ·  " +
      supplied("arrival", a.late) +
      (r.status.arrival === "paid" ? "" : missing) +
      "   /   " +
      riders(a.riders) +
      (r.status.load === "paid" ? "" : missing),
  );
  put("outcomeValue", impact(s.balance));
  tone($("outcomeValue"), s.balance);
  put("decision", tell(r));
  const hasIssue = c.incident !== "ok";
  const reportName =
    c.first === "load"
      ? t("지연 정보", "delay", "遅れ")
      : t("승객 수", "load", "乗客数");
  put(
    "challenge",
    hasIssue
      ? t("정상 응답과 비교", "Compare a valid reply", "正常な応答と比較")
      : r.status.load === "skip"
        ? t("항상 두 정보 구매", "Try buying both", "両方を購入して比較")
        : c.pool === "1.200"
          ? t(
              "한도 +0.100 MOC · " + reportName + " 확인",
              "Cap +0.100 MOC · check " + reportName,
              "上限 +0.100 MOC · " + reportName + "を確認",
            )
          : t(
              "한도를 0.100 MOC 줄여 보기",
              "Cut cap by 0.100 MOC",
              "上限を0.100 MOC減らす",
            ),
  );
  put("station", s.names[1] + " · " + s.one.name + " → " + s.two.name);
  put(
    "realInfo",
    t(
      "과거 시간표 · 지연과 인원은 가정",
      "Archived times · simulated delays and riders",
      "過去の時刻表 · 遅れと人数は仮定",
    ),
  );
  const parts = [
    [
      t("배차 AI가 쓴 값", "What the desk used", "AIが使った値"),
      a.late,
      a.riders,
      a.score,
    ],
    [
      t("시뮬레이션 설정값", "Scenario inputs", "設定した値"),
      c.late,
      c.riders,
      both.balance,
    ],
  ];
  parts.forEach(([name, late, count, score], i) => {
    const cell = $(i ? "revealed" : "probe");
    const strip = el("div", "", "score");
    strip.append(el("b", name), tone(el("b", impact(score)), score));
    const explanation = t(
      "지연 " +
        duration(late) +
        " · 기존 승객 " +
        riders(count) +
        " · 대기 허용 시",
      "Delay " +
        duration(late) +
        " · " +
        riders(count) +
        " on board · if holds allowed",
      "遅れ" +
        duration(late) +
        " · 車内" +
        riders(count) +
        " · 待機を許可した場合",
    );
    cell.replaceChildren(strip, el("small", explanation));
  });
  put("readout", lesson(r));
}
function runAll(r) {
  const c = r.config;
  put(
    "acrossHelp",
    t(
      "각 도시에서 한 번씩 주문합니다. 정시 출발과 비교해 승객 전체가 아낀 시간과 정보 구매 비용을 따로 표시합니다.",
      "One run per city. Compare passenger-minutes saved against on-time departure. Information fees are shown separately.",
      "各都市で1回ずつ実行します。定刻発と比べた全員の短縮時間と情報料を別々に表示します。",
    ),
  );
  const strategies = [
    [t("지연 먼저", "Delay first", "遅れ優先"), "arrival", "1.200"],
    [t("승객 수 먼저", "Load first", "人数優先"), "load", "1.200"],
    [t("두 정보 모두", "Buy both", "両方購入"), "arrival", "1.300"],
    [t("필요할 때만", "As needed", "必要なときだけ"), "selective", "1.300"],
  ];
  const cards = strategies.map(([label, first, pool]) => {
    const rows = reportRows({ ...c, first, pool, incident: "ok" });
    const minutes = rows.reduce((sum, row) => sum + row.actual.balance, 0);
    const total = rows.reduce((sum, row) => sum + parseMoc(row.spent), 0n);
    const b = el("button");
    b.append(
      el("small", label + " · " + pool),
      tone(el("b", impact(minutes)), minutes),
      el("span", formatMoc(total) + " MOC"),
    );
    pressed(b, c.incident === "ok" && pool === c.pool && first === c.first);
    b.onclick = () => change({ first, pool, incident: "ok" }, "bench", b);
    return b;
  });
  $("bench").replaceChildren(...cards);
  const rows = reportRows(c);
  const nSkipped = rows.filter((row) => row.status.load === "skip").length;
  const summary =
    options().first[c.first] +
    " · " +
    c.pool +
    " MOC · " +
    options().incident[c.incident];
  put(
    "cityHelp",
    t(
      "위 네 가지는 정상 응답 기준입니다. 현재 선택은 " +
        summary +
        ". " +
        (nSkipped ? nSkipped + "곳에서 승객 수 구매를 건너뜁니다. " : "") +
        "도시를 누르면 해당 정류장으로 이동합니다.",
      "Presets assume valid reports. Current run · " +
        summary +
        ". " +
        (nSkipped ? "Load skipped in " + nSkipped + " cities. " : "") +
        "Pick a city to visit the stop.",
      "上の4つは正常応答時の比較です。現在は" +
        summary +
        "。" +
        (nSkipped ? nSkipped + "都市で人数の購入を省きます。" : "") +
        "都市を選ぶと停留所に移動します。",
    ),
  );
  $("places").replaceChildren(
    ...rows.map((row) => {
      const id = row.config.city,
        b = el("button");
      b.dataset.city = id;
      b.append(
        el("b", stations[id][lang]),
        tone(el("span", impact(row.actual.balance, true)), row.actual.balance),
        el("small", waitText(row.advice.hold) + " · " + row.spent + " MOC"),
      );
      if (id === c.city) b.setAttribute("aria-current", "true");
      b.onclick = () => change({ city: id }, "top");
      return b;
    }),
  );
}

function render() {
  chrome("navDesk", render);
  hero();
  inputs();
  if (receipt) {
    allocation(receipt);
    reasoning(receipt);
    runAll(receipt);
    paint();
  }
  syncUrl();
}
let desired = config;
async function change(patch = {}, hint = "", target = null) {
  const ticket = ++generation;
  const card = hint === "bench" ? [...$("bench").children].indexOf(target) : -1;
  stop();
  const next = scenario({ ...desired, ...patch });
  desired = next;
  stateBusy(true);
  $("warning").hidden = true;
  try {
    const r = await purchase(next);
    if (ticket !== generation) return;
    config = next;
    for (const node of document.querySelectorAll(
      ".desk-main,#after,#comparisons,#audit",
    ))
      node.hidden = false;
    receipt = r;
    points = chapters(r.actual);
    playhead = interpolate(points, "t", r.actual.focus) / points.at(-1).ms;
    render();
    if (hint === "top") {
      window.scrollTo({ top: 0, behavior: "instant" });
      $("city").focus({ preventScroll: true });
    }
    if (card >= 0) $("bench").children[card]?.focus({ preventScroll: true });
    document.body.dataset.verified = "true";
  } catch (err) {
    if (ticket !== generation) return;
    document.body.dataset.verified = "false";
    for (const node of document.querySelectorAll(
      ".desk-main,#after,#comparisons,#audit",
    ))
      node.hidden = true;
    $("warning").hidden = false;
    put(
      "warning",
      t(
        "거래 기록을 확인하지 못했습니다. 최신 브라우저에서 다시 열어 주세요.",
        "The receipt could not be checked. Retry in a recent browser.",
        "取引記録を確認できませんでした。最新のブラウザで開き直してください。",
      ),
    );
    console.error(err);
  } finally {
    if (ticket === generation) stateBusy(false);
  }
}
function stateBusy(value) {
  document.querySelector("main").setAttribute("aria-busy", String(value));
  for (const k of ["downloadPolicy", "downloadLog", "cityFile"])
    $(k).disabled = value;
}
$("challenge").onclick = () =>
  change(
    config.incident !== "ok"
      ? { incident: "ok" }
      : receipt?.status.load === "skip"
        ? { first: "arrival", pool: "1.300" }
        : { pool: config.pool === "1.200" ? "1.300" : "1.200" },
  );
$("narrow").onclick = () => change({ pool: "1.200" });
$("both").onclick = () => change({ pool: "1.300" });
$("resetCase").onclick = () =>
  change(scenario({ city: config.city, slot: config.slot }));
for (const k of periods) $(k).onclick = () => change({ slot: k });
$("city").onchange = () => change({ city: $("city").value });
for (const [k, dir] of [
  ["prev", -1],
  ["next", 1],
])
  $(k).onclick = () =>
    change({
      city: ids[(ids.indexOf(config.city) + ids.length + dir) % ids.length],
    });
for (const k of ["first", "incident"])
  $(k).onchange = () => change({ [k]: $(k).value });
for (const k of ["late", "riders", "change", "limit"])
  $(k).oninput = () => change({ [k]: Number($(k).value) });
for (const [id, key] of [
  ["downloadPolicy", "policy"],
  ["downloadLog", "journal"],
])
  $(id).onclick = () => {
    if (!receipt) return;
    saveFile(
      "transfer-" + config.city + "-" + config.slot + "-" + key + ".json",
      key === "policy" ? JSON.stringify(receipt.policy) : receipt.journal,
      "application/json",
    );
  };
$("cityFile").onclick = () =>
  saveFile("transfer-agents-" + config.slot + ".csv", csv(config));
render();
change();
