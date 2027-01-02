import {
  inspectReceipt,
  scenario,
  getStudy,
  variants,
  selectDay,
  matchMeter,
  meterState,
} from "./moc-model.js";
import {
  translator,
  pickLanguage,
  scenarioLabels,
  narrate,
  cards,
  names,
  signed,
} from "./moc-story.js";

const $ = (id) => document.getElementById(id);
const txt = (id, str) => {
  $(id).textContent = str;
};
const make = (tag, text) => {
  const o = document.createElement(tag);
  o.textContent = text;
  return o;
};
const label = (id, str) => {
  $(id).ariaLabel = str;
  $(id).title = str;
};
const pressed = (o, yes) => o.setAttribute("aria-pressed", String(yes));
const glyphs = {
  ai: "M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM12 7V3m-2 0h4M8.5 11v3m7-3v3m-5 3h3M1 11v5m22-5v5",
  dock: "M5 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M3 21h16M17 9h2a2 2 0 0 1 2 2v5h-4M12 7l-3 5h4l-3 5",
  rover:
    "M3 15V9h10v8H7m-4-2v2h1m9-5h4l3 3v2h-1m-4 0h-2M5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0m10 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 9V5h6v4",
  cal: "M5 4h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM7 2v4m10-4v4M3 9h18M7 13h1m4 0h1m4 0h.1M7 17h1m4 0h1",
  charge: "M14 2 4 14h7l-1 8 10-12h-7Z",
  purse:
    "M20 8V6H6a3 3 0 0 0-3 3v9a2 2 0 0 0 2 2h15v-4m0-6h-5a3 3 0 0 0 0 6h6v-6h-1Zm-4 3h.1M3 10V7a2 2 0 0 1 1-2l11-3v4",
  lock: "M5 10h14v11H5Zm3 0V7a4 4 0 1 1 8 0v3m-4 5v2",
  review:
    "M20 5c-3 0-6-1-8-3-2 2-6 3-8 3v7c.1 5 4 8 8 10 4-2 8-5 8-10ZM8 12l3 3 5-6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  replay: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  reset: "M3 11a9 9 0 1 1 2.21 7M3 4v7h7M10.5 12h3",
  in: "M4 12h16M12 4v16",
  out: "M4 12h16",
  x: "M6 6l12 12M6 18 18 6",
  play: "M6 4L20 12 6 20Z",
  pause: "M6 4h4v16H6Zm8 0h4v16h-4Z",
  next: "M5 12h14m-6-6 6 6-6 6",
  tick: "M4 12l5 5L20 6",
  alert: "M11 4c.4-.8 1.6-.8 2 0l9 15q.4 1-1 1H3q-1.4 0-1-1ZM12 9v5m0 3h.1",
};
function icon(key) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute(
    "fill",
    key === "play" || key === "pause" ? "currentColor" : "none",
  );
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-width", "1.87");
  path.setAttribute("d", glyphs[key]);
  svg.append(path);
  return svg;
}
const params = new URL(location.href).searchParams;
let lang = pickLanguage(
  params.get("lang"),
  navigator.languages || [navigator.language],
);
let t = translator(lang),
  dark = params.get("theme") === "dark";
let current,
  stage,
  plan,
  program = 0,
  playhead = 0,
  running = false,
  frame = 0,
  last = 0,
  motion = 0,
  stamp = 0;
let graphics = params.get("view") !== "2d",
  unavailable = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const speed = [3350, 4900, 4100, 3800];
const scenes = Object.keys(variants);
const bank = [...getStudy(2024).days, ...getStudy(2025).days];
const steps = Array.from({ length: 5 }, (_, n) => {
  const item = make("button", "");
  item.onclick = () => go(n);
  $("steps").append(item);
  return item;
});
function theme() {
  document.documentElement.classList.toggle("dark", dark);
  $("theme").replaceChildren(icon(dark ? "sun" : "moon"));
  label(
    "theme",
    dark
      ? t("밝은 화면", "Light mode", "ライトモード")
      : t("어두운 화면", "Dark mode", "ダークモード"),
  );
  pressed($("theme"), dark);
}
function route() {
  if (!plan) return;
  const u = new URL(location.href);
  u.search = "";
  for (const [key, val] of Object.entries({
    scene: plan.scene,
    case: plan.choice,
    lang,
    date: plan.scene === "robot" ? null : plan.day.date,
    theme: dark ? "dark" : null,
    view: graphics || unavailable ? null : "2d",
    step: Math.floor(playhead) || null,
  }))
    if (val !== null) u.searchParams.set(key, String(val));
  try {
    history.replaceState(null, "", u);
  } catch {}
}
function labelButton(id, key, text) {
  $(id).replaceChildren(icon(key));
  label(id, text);
}
function tag(node, url, str) {
  const link = make("a", str);
  link.href = url;
  node.append(link);
}
function textBlock() {
  document.documentElement.lang = lang;
  $("home").href = "earth.html?lang=" + lang;
  document.title =
    t(
      "AI와 로봇의 모의 결제",
      "AI and robot payments",
      "AIとロボットの模擬決済",
    ) + " · Mossland";
  $("language").value = lang;
  theme();
  txt("tag", t("모스코인 결제 실험", "MossCoin lab", "MossCoin決済実験"));
  txt(
    "safe",
    t(
      "모의 MOC · 실제 송금 없음",
      "Simulated MOC · No transfers",
      "模擬MOC・送金なし",
    ),
  );
  txt("how", t("SDK 안내", "SDK guide", "SDKガイド"));
  txt("dateTitle", t("잠실 · 토요일", "Jamsil · Saturday", "蚕室・土曜日"));
  label("date", t("비교할 토요일", "Choose a Saturday", "土曜日を選択"));
  label("scenes", t("결제 상황", "Scenarios", "シナリオ"));
  label("steps", t("단계별로 보기", "Jump to a step", "段階を選ぶ"));
  label("choices", t("실험 조건", "Test cases", "実験条件"));
  labelButton("close", "x", t("닫기", "Close", "閉じる"));
  labelButton("in", "in", t("확대", "Zoom in", "拡大"));
  labelButton("out", "out", t("축소", "Zoom out", "縮小"));
  labelButton(
    "reset",
    "reset",
    t("처음 시점으로", "Reset camera", "視点を戻す"),
  );
  labelButton("next", "next", t("다음 단계", "Next step", "次の段階"));
  txt("spentCaption", t("지금까지 낸 금액", "Net paid", "支払い合計"));
  txt("labelHold", t("확보 중", "Held", "確保中"));
  txt("labelLeft", t("더 쓸 수 있는 금액", "Available", "利用可能額"));
  txt("try", t("조건을 바꿔 보세요", "Try another case", "条件を変えてみる"));
  txt("end", t("결과 바로 보기 →", "Skip to result →", "結果を見る →"));
  txt(
    "auditTitle",
    t("결제 기록과 SDK 검증", "Event log and SDK checks", "取引記録とSDK検証"),
  );
  txt("saveLog", t("전체 기록 저장", "Save full log", "全記録を保存"));
  txt("savePolicy", t("검증 기준 저장", "Save policy", "検証条件を保存"));
  $("receiptLabel").firstElementChild.textContent = t(
    "기록 파일 검증",
    "Check a log",
    "記録を検証",
  );
  $("meterLabel").firstElementChild.textContent = t(
    "충전소 기록 불러오기",
    "Import dock record",
    "充電記録を読込",
  );
  txt(
    "note",
    t(
      "파일은 이 기기에서만 읽습니다. 전체 기록을 저장한 뒤 다시 불러와 같은 기준으로 결과가 재현되는지 확인할 수 있습니다. 실제 송금이나 발신자 신원은 증명하지 않습니다.",
      "Files stay on this device. Save the complete replay, then load it here to compare against the current policy. This does not prove a transfer or authenticate a sender.",
      "ファイルはこの端末内だけで処理します。全記録を保存して読み込み、現在の条件で再現できるか確認できます。送金や送信元の身元は証明しません。",
    ),
  );
  txt(
    "footerNote",
    t(
      "교육용 모의 결제입니다. 실제 코인이나 지갑을 사용하지 않습니다.",
      "Educational simulation. No real tokens or wallets are used.",
      "学習用シミュレーションです。実際のコインやウォレットは使いません。",
    ),
  );
  txt("help", t("기준과 한계", "How it works", "仕組みと限界"));
  txt(
    "dTitle",
    t("무엇을 확인하나요?", "What does the SDK check?", "何を確認する？"),
  );
  const parts = [
    [
      t(
        "사람이 정하고, AI가 범위 안에서 선택해요",
        "You set limits, the agent chooses",
        "人が条件を決め、AIが選びます",
      ),
      t(
        "누구에게 어떤 항목으로 얼마까지 낼지 미리 정합니다. 이 예시의 AI는 과거 기록을 비교하는 고정된 규칙을 씁니다. 외부 AI나 실제 코인 네트워크에 연결하지 않습니다.",
        "Set payees, items and caps in advance. The AI here uses fixed decision rules over historical records. It calls neither an external AI nor a token network.",
        "支払先、品目、上限を事前に決めます。このAIは過去のデータを比較する固定ルールで動作し、外部のAIや実際の決済網に接続しません。",
      ),
    ],
    [
      t("받은 증빙을 대조합니다", "Match the evidence", "証拠を照合します"),
      t(
        "일정 파일은 사전에 지정한 SHA-256 값과 유효시간을 확인합니다. 충전은 누적 계량값, 경과 시간, 최대 출력, 종료 기록과 청구량을 비교합니다. 0.300과 0.004 MOC는 가상의 단가입니다.",
        "A file must match its pre-agreed SHA-256 digest and validity window. Charging checks cumulative readings, elapsed time, power limits, finality and the bill. Prices of 0.300 and 0.004 MOC are fictional.",
        "ファイルは事前指定のSHA-256値と有効時間を確認。充電では累積値、経過時間、出力上限、終了記録、請求量を照合します。0.300と0.004 MOCは架空の単価です。",
      ),
    ],
    [
      t(
        "다시 계산해 볼 수 있습니다",
        "Reproduce the result",
        "結果を再計算できます",
      ),
      t(
        "SDK는 같은 거래를 반복해도 금액을 한 번만 반영합니다. 증빙의 출처, 실제 기기의 정확도, 정보의 효용은 별도로 확인해야 합니다. 저장한 파일과 별개로 신뢰하는 기준이 필요합니다.",
        "Repeating a transaction cannot apply the same charge twice. The host must independently trust its policy, evidence source and clock. Physical accuracy and data utility are outside the check.",
        "同じ取引の二重計上を防ぎます。条件、記録の出所、時刻は独立に信頼できる必要があります。実機の精度や情報の有用性は別の評価です。",
      ),
    ],
  ];
  const about = $("about");
  about.replaceChildren();
  for (const [h, p] of parts) about.append(make("h3", h), make("p", p));
  about.append(
    make(
      "pre",
      "import { verify } from '@mossland-lab/moc-spend';\nconst result = verify(trustedPolicy, savedLog);",
    ),
  );
  about.append(
    make(
      "p",
      t(
        "데모 SDK 0.1.0 · 로컬 실행 전용",
        "Demo SDK 0.1.0 · Local only",
        "デモSDK 0.1.0・ローカル実行専用",
      ),
    ),
  );
}
function actorNames(s) {
  const labels = [
    t("AI 데이터 거래", "AI data", "AIの情報取引"),
    t("로봇 충전", "Robot charging", "ロボット充電"),
    t("공동 예산", "Shared budget", "共通の予算"),
  ];
  $("scenes").replaceChildren(
    ...scenes.map((key, i) => {
      const el = make("button", labels[i]);
      el.prepend(icon(["ai", "charge", "purse"][i]));
      el.dataset.scene = key;
      pressed(el, key === s);
      el.onclick = () => {
        if (plan.scene !== key)
          prepare(key, variants[key][0], plan.day.date, 0);
      };
      return el;
    }),
  );
}
function populate() {
  const { scene: s, choice: c, day } = plan;
  const data = s === "data",
    robot = s === "robot";
  current = scenarioLabels(t, s);
  txt("title", current.title);
  txt("intro", current.intro);
  txt("buyer", current.actors[0]);
  txt("seller", current.actors[1]);
  actorNames(s);
  $("dates").hidden = !data;
  $("date").value = day.date;
  label(
    "map",
    current.actors.join(" · ") +
      t(
        " 3D 장면. 방향키로 회전, 더하기와 빼기로 확대와 축소, 0으로 초기화.",
        " 3D scene. Arrow keys rotate. Plus and minus zoom. Zero resets.",
        " 3Dシーン。矢印キーで回転、プラスとマイナスで拡縮、0で初期化。",
      ),
  );
  $("party1").replaceChildren(icon(robot ? "rover" : "ai"));
  $("party2").replaceChildren(icon(robot ? "dock" : data ? "ai" : "rover"));
  $("proof").replaceChildren(icon(robot ? "charge" : data ? "cal" : "purse"));
  for (const [i, e] of steps.entries()) e.textContent = current.steps[i];
  $("choices").replaceChildren(
    ...variants[s].map((key) => {
      const item = make("button", current.choices[key][0]);
      item.dataset.case = key;
      if (key === c) item.prepend(icon("tick"));
      pressed(item, key === c);
      item.onclick = () => prepare(s, key, day.date, 0, true);
      return item;
    }),
  );
  label("quick", t("실험 조건 바꾸기", "Change case", "条件の変更"));
  $("quick").replaceChildren(
    ...variants[s].map((k) => new Option(current.choices[k][0], k)),
  );
  $("quick").value = c;
  $("quick").onchange = () => prepare(s, $("quick").value, day.date, 0, true);
  txt("choiceNote", current.choices[c][1]);
  $("meterUpload").hidden = !robot;
  txt("meterInfo", "");
  txt("receiptInfo", "");
  $("ofTotal").textContent = t(
    "총 " + plan.policy.budget,
    "of " + plan.policy.budget,
    "総額 " + plan.policy.budget,
  );
  setView();
  source();
}

function geom() {
  const n = Math.floor(playhead),
    p = reduced.matches ? n : playhead,
    meter = meterState(plan, p);
  if (graphics && stage)
    stage.draw(plan, p, reduced.matches ? 0 : motion, meter);
  else {
    const { scene: s, choice: c } = plan;
    const stop = ["tamper", "stale", "offline", "mismatch", "limit"].includes(
      c,
    );
    const begin = s === "pool" || c === "corrected" ? 3 : 2;
    const f = (a) => Math.min(1, Math.max(0, p - a));
    const dx = s === "pool" && (c === "dataFirst" || c === "cancel") ? -1 : 1;
    const x =
      (s === "pool" ? 50 : c === "limit" ? 7 : 7 + 43 * f(0)) +
      (stop ? 0 : 43 * dx * f(begin)) -
      (c === "refund" ? 86 * f(3) : 0);
    $("token").style.left = x + "%";
    $("token").hidden = c === "limit" && p >= 1;
    $("proof").hidden = c === "limit" && p >= 1;
    $("extra").hidden = c !== "both" || p <= 3;
    $("extra").style.left = 100 - x + "%";
    $("proof").style.left =
      (s === "pool"
        ? 50
        : 93 -
          (c === "limit"
            ? 0
            : (c === "tamper" || c === "stale" ? 43 : 86) * f(1))) + "%";
  }
  if (plan.scene === "robot") {
    const time =
      String(Math.floor(meter.seconds / 60)).padStart(2, "0") +
      ":" +
      String(meter.seconds % 60).padStart(2, "0");
    const fields = [time, meter.percent + "%", meter.wh + " Wh"];
    for (const [i, x] of fields.entries())
      if ($("v" + (i + 1)).textContent !== x) txt("v" + (i + 1), x);
    $("meterFill").style.setProperty("--charge", meter.percent + "%");
  }
}
function instruments(n) {
  const { scene: s, day, choice: c } = plan;
  const b = plan.history[n].balance;
  const data = s === "data",
    robot = s === "robot",
    p = day.picks;
  const fetched = b.jobs.find((x) => x.id === "plan-01")?.charged !== "0.000";
  const local = names(t),
    impact = p[1].change;
  $("meterFill").hidden = !robot;
  $("instrument").dataset.mood =
    data && n === 4 && fetched
      ? impact < 0
        ? "warn"
        : impact > 0
          ? "ok"
          : ""
      : "";
  const pairs = data
    ? [
        [t("무료 기록만", "Free records", "無料の記録"), local[p[0].site]],
        [
          t("일정 반영 효과", "Extra cards", "配布数の差"),
          n === 4 && fetched ? cards(t, signed(impact)) : "—",
        ],
        [
          t("AI의 선택", "AI’s choice", "AIの選択"),
          n < 3 ? "—" : local[p[fetched ? 1 : 0].site],
        ],
      ]
    : robot
      ? [
          [t("충전 시간 · 분:초", "Time · min:sec", "経過 · 分:秒")],
          [t("배터리 잔량", "Battery", "バッテリー")],
          [t("누적 공급량", "Delivered", "供給量")],
        ]
      : [
          [t("AI · 차감액", "AI · Paid", "AIの支払い"), b.jobs[0].net],
          [t("가용 예산", "Available", "利用可能額"), b.available],
          [
            t("로봇 · 차감액", "Robot · Paid", "ロボットの支払い"),
            b.jobs[1].net,
          ],
        ];
  for (const [i, [a, z]] of pairs.entries()) {
    txt("m" + (i + 1), a);
    if (!robot) txt("v" + (i + 1), z);
  }
}
function source() {
  const { scene: s, choice: c, day } = plan;
  const studyIndex = s === "data" ? "label" : s === "robot" ? "grid" : "route";
  const studies = $("moreStudies");
  studies.replaceChildren();
  const titles = {
    grid: t(
      "충전 시간을 바꾸면 배출량이 줄까요?",
      "When should the robot charge?",
      "充電するなら何時がいい？",
    ),
    label: t(
      "무료 명화와 유료 해설",
      "Free art, paid guide",
      "無料の作品と有料の解説",
    ),
    route: t(
      "승강기 제보 확인",
      "Verify lift reports",
      "エレベーターの報告を確認",
    ),
  };
  for (const k of [
    studyIndex,
    ...Object.keys(titles).filter((v) => v !== studyIndex),
  ]) {
    const link = make("a", titles[k] + " →");
    link.href =
      "moc-explore.html?study=" +
      k +
      "&lang=" +
      lang +
      "&theme=" +
      (dark ? "dark" : "light");
    studies.append(link);
  }
  const priceLink = make(
    "a",
    t(
      "같은 일정에 두 번 낼까요? →",
      "Pay for the same schedule twice? →",
      "同じ予定に二度払う？ →",
    ),
  );
  priceLink.href =
    "moc-refresh.html?lang=" +
    lang +
    "&theme=" +
    (dark ? "dark" : "light") +
    "&date=" +
    day.date;
  studies.append(priceLink);
  const cartLink = make(
    "a",
    t(
      "멜버른 · 매대 AI의 정보료 →",
      "Melbourne · Paying for footfall →",
      "メルボルン · 屋台AIの情報料 →",
    ),
  );
  cartLink.href =
    "moc-cart.html?lang=" + lang + "&theme=" + (dark ? "dark" : "light");
  studies.append(cartLink);
  const origin = $("origin"),
    dest = $("twin"),
    alt = $("alt");
  origin.replaceChildren();
  alt.replaceChildren();
  function alternate(caption, fn, yes) {
    const a = make("button", caption);
    a.onclick = fn;
    pressed(a, yes);
    alt.append(a);
  }
  function jump(sc, key, d) {
    prepare(sc, key, d, 4, false, true);
  }
  dest.hidden = false;
  if (s === "data") {
    txt(
      "eTitle",
      t(
        "무료 기록과 유료 정보, 결과 비교",
        "Did the paid lookup help?",
        "無料と有料で結果を比較",
      ),
    );
    txt(
      "eDesc",
      t(
        "서울 잠실의 두 역에서 토요일 13~14시 하차 인원 20명당 엽서 한 장, 최대 250장을 나눠 준다고 가정합니다.",
        "At two stations in Jamsil, Seoul, assume one postcard per 20 Saturday exits from 13:00 to 14:00 KST, capped at 250.",
        "ソウル蚕室の2駅で、土曜13〜14時の降車人数20人につき1枚、最大250枚配ると仮定します。",
      ),
    );
    dest.textContent = t(
      "104일 비교하기 →",
      "Compare 104 days →",
      "104日を比較 →",
    );
    dest.href = "signal.html?lang=" + lang + "&date=" + day.date;
    for (const [iso, title] of [
      ["2025-11-22", t("더 나눠 준 날", "A gain", "配布増")],
      ["2025-04-12", t("덜 나눠 준 날", "A loss", "配布減")],
      [
        bank.find((x) => !x.picks[1].change && x.date.startsWith("2025")).date,
        t("차이 없는 날", "A tie", "変化なし"),
      ],
    ]) {
      alternate(
        title + " · " + iso.slice(5).replace("-", "/"),
        () => jump("data", "complete", iso),
        day.date === iso && c === "complete",
      );
    }
    origin.append(
      t(
        "서울 열린데이터광장 · ",
        "Seoul Open Data · ",
        "ソウル市オープンデータ · ",
      ),
    );
    tag(
      origin,
      "https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do",
      t(
        "서울교통공사 하차 인원",
        "Seoul Metro exits",
        "ソウル交通公社の降車人数",
      ),
    );
    origin.append(" · ");
    tag(
      origin,
      "https://data.seoul.go.kr/dataList/OA-15497/A/1/datasetView.do",
      t(
        "서울시 체육시설 행사 일정",
        "Seoul venue calendar",
        "ソウル市体育施設の日程",
      ),
    );
    origin.append(
      t(
        " · 2024~2025년 기록을 재구성했습니다. 해당 토요일 이전에 등록·수정된 일정만 참고합니다. AI의 판단과 배포량은 시뮬레이션입니다.",
        " · Retrospective 2024–25 replay. Only listings registered or updated before the chosen Saturday are used. Decisions and handouts are simulated.",
        " · 2024〜2025年の記録を再構成。当日より前に登録・更新された予定だけを使います。選択と配布数はシミュレーションです。",
      ),
    );
  } else if (s === "robot") {
    txt(
      "eTitle",
      t(
        "충전소의 청구량이 맞을까요?",
        "Does the bill match the meter?",
        "請求と計量値は一致する？",
      ),
    );
    txt(
      "eDesc",
      t(
        "공급량을 기준으로 요금을 정합니다. 배터리에 저장된 양과 충전 손실을 구분해 보세요.",
        "The bill is based on energy supplied. Compare it with what reached the battery and what was lost.",
        "供給量を基準に精算します。蓄電量と充電時の損失を確認しましょう。",
      ),
    );
    const key = c === "corrected" ? "mismatch" : c === "retry" ? "complete" : c;
    dest.textContent = t(
      "충전소 계량기 열기 →",
      "Open dock meter →",
      "充電器の計量記録 →",
    );
    dest.href =
      "charge/index.html?case=" +
      key +
      "&lang=" +
      lang +
      "&theme=" +
      (dark ? "dark" : "light");
    dest.hidden = !document.body.hasAttribute("data-companions");
    for (const name of ["partial", "mismatch", "corrected"])
      alternate(
        current.choices[name][0],
        () => jump("robot", name, day.date),
        name === c,
      );
    origin.textContent = t(
      "가상 충전기 07 · 배터리 1 kWh, 시작 180 Wh, 일정 출력 600 W, 효율 90%. 6분 간격 기록 사이의 수치는 보간했습니다. 별도 계량기 실험의 네 가지 예시 파일만 인식합니다.",
      "Simulated dock 07 · 1 kWh battery, 180 Wh initial energy, steady 600 W, 90% efficiency. Values between six-minute readings are interpolated. Only the four companion meter examples are recognized.",
      "模擬充電器07 · 容量1 kWh、初期180 Wh、一定出力600 W、効率90%。6分間隔の記録の間を補間。連携する計量実験の4種類のファイルだけに対応します。",
    );
  } else {
    txt(
      "eTitle",
      t(
        "같은 지갑에서 무엇을 결제했나요?",
        "Which orders were paid?",
        "どの依頼に支払った？",
      ),
    );
    txt(
      "eDesc",
      t(
        "요청 순서를 바꿔도 이미 확보한 예산은 다시 쓰지 못합니다. 막대는 전체 예산 중 각 주문에 실제로 차감한 비율을 보여줍니다.",
        "The bars show the fraction of the budget paid per order. Previously held funds stay unavailable to the next order.",
        "棒は予算から各注文に支払った割合です。確保中の金額を別の注文には使えません。",
      ),
    );
    dest.hidden = true;
    for (const name of variants.pool)
      alternate(
        current.choices[name][0],
        () => jump("pool", name, day.date),
        name === c,
      );
    origin.textContent = t(
      "하나의 모의 장부에서 두 주문을 차례로 처리합니다. 안건별 우선순위나 긴급성은 고려하지 않습니다.",
      "One simulated ledger processes two orders sequentially, with no urgency weighting.",
      "一つの模擬台帳で2件を順番に処理します。緊急度は加味しません。",
    );
  }
}
function compare(n) {
  const { scene: s, day, choice: c } = plan;
  const host = $("compare"),
    b = plan.history[n].balance;
  host.replaceChildren();
  const line = (title, k, value, max, pretty) => {
    const el = make("div", "");
    el.className = "line";
    const bar = make("i", "");
    bar.style.setProperty("--width", Math.min(1, value / max) * 100 + "%");
    bar.ariaHidden = true;
    el.append(make("small", title), make("strong", k), bar, make("b", pretty));
    host.append(el);
  };
  const outcome = (text, bad = false) => {
    const p = make("p", text);
    p.id = "outcome";
    p.dataset.mood = bad ? "warn" : "ok";
    host.append(p);
  };
  if (s === "data") {
    const a = day.picks[0],
      bought = day.picks[1],
      done = n === 4,
      used = b.jobs[0].charged !== "0.000";
    const list = names(t);
    line(
      t("무료 기록만", "Free only", "無料のみ"),
      list[a.site],
      done ? a.cards : 0,
      250,
      done ? cards(t, a.cards) : "—",
    );
    line(
      t("행사 일정 포함", "With calendar", "日程を加味"),
      n >= 3 && used ? list[bought.site] : "—",
      done && used ? bought.cards : 0,
      250,
      done && used ? cards(t, bought.cards) : "—",
    );
    if (done) {
      const exits = day.counts
        .map(
          (num, i) =>
            list[i] + " " + num.toLocaleString(lang) + t("명", " exits", "人"),
        )
        .join(" · ");
      outcome(
        exits +
          " · " +
          (used
            ? cards(t, signed(bought.change))
            : t("구매 미완료", "No purchase", "購入なし")),
        used && bought.change < 0,
      );
    } else
      outcome(
        t(
          "결과 단계에서 당시 하차 인원과 배포량을 공개합니다.",
          "The last step reveals the recorded exits and simulated handouts.",
          "最後の段階で当時の降車人数と配布数が表示されます。",
        ),
      );
  } else if (s === "robot") {
    const meter = meterState(plan, n),
      end = n >= 2,
      r = end ? meter.reading : null;
    for (const [title, k, v] of [
      [
        t("계량기", "Meter", "計量値"),
        t("공급량", "Delivered", "供給量"),
        end ? meter.wh : null,
      ],
      [t("충전소", "Dock", "充電器"), t("청구량", "Billed", "請求量"), r],
      [
        t("배터리", "Battery", "バッテリー"),
        t("추가 저장량", "Stored gain", "蓄電増"),
        end ? meter.stored - 180 : null,
      ],
    ])
      line(title, k, v ?? 0, 300, v === null ? "—" : v + " Wh");
    const bad = end && r !== meter.wh;
    outcome(
      !end
        ? t(
            "계량값을 받은 뒤 청구량과 비교합니다.",
            "Waiting for the final meter check.",
            "最終照合を待っています。",
          )
        : r === null
          ? t(
              "마지막 수신 120 Wh · 종료 여부와 청구량 미확인",
              "Last update 120 Wh · Final state and bill unknown",
              "最終受信120 Wh · 終了と請求量は不明",
            )
          : bad
            ? t(
                "과다 청구 180 Wh · 지급 보류 1.200 MOC",
                "180 Wh excess · Hold remains 1.200 MOC",
                "180 Wh過大請求 · 1.200 MOCを確保中",
              )
            : t(
                `${meter.wh} Wh 공급 = ${meter.stored - 180} Wh 저장 + ${meter.loss} Wh 손실`,
                `${meter.wh} Wh supplied = ${meter.stored - 180} Wh stored + ${meter.loss} Wh lost`,
                `供給 ${meter.wh} Wh = 蓄電 ${meter.stored - 180} Wh＋損失 ${meter.loss} Wh`,
              ),
      bad,
    );
  } else {
    for (const [i, j] of b.jobs.entries())
      line(
        current.actors[i],
        i ? t("충전", "Charging", "充電") : t("일정", "Calendar", "日程"),
        Number(j.net),
        Number(b.budget),
        j.net + " MOC",
      );
    outcome(
      t(
        "순지출 + 확보 중 + 사용 가능",
        "Net paid + held + available",
        "純支出 + 確保中 + 利用可能額",
      ) +
        " · " +
        b.spent +
        " + " +
        b.held +
        " + " +
        b.available +
        " = " +
        b.budget +
        " MOC",
    );
  }
}

function audit(n) {
  const events = plan.history.slice(0, n + 1).flatMap((v) => v.events);
  txt(
    "eventCount",
    t(
      events.length + "건",
      events.length + (events.length === 1 ? " event" : " events"),
      events.length + "件",
    ),
  );
  const words = {
    reserve: t("금액 확보", "Hold", "確保"),
    deliver: t("파일 수신", "File", "ファイル受信"),
    confirm: t("결제 확인", "Confirm", "支払い確認"),
    refund: t("환불", "Refund", "返金"),
    meter: t("계량값", "Meter", "計量値"),
    decline: t("주문 취소", "Cancel", "取消"),
    reserved: t("금액 확보", "Reserved", "確保済み"),
    verified: t("검증 통과", "Matched", "照合済み"),
    paid: t("결제 완료", "Paid", "支払い済み"),
    refunded: t("환불 완료", "Refunded", "返金済み"),
    content: t("파일 불일치", "Different file", "内容不一致"),
    stale: t("기한 만료", "Too late", "期限切れ"),
    budget: t("예산 부족", "Over budget", "予算不足"),
    declined: t("확보액 해제", "Hold released", "確保を解除"),
    bill_mismatch: t("과다 청구", "Overbilled", "過大請求"),
    meter_pending: t("종료 미확인", "End missing", "終了不明"),
    duplicate: t("중복 무시", "Duplicate ignored", "重複を無視"),
  };
  const host = $("log");
  host.replaceChildren();
  if (!events.length)
    host.append(
      make(
        "p",
        t(
          "재생하거나 결과로 이동하면 기록이 표시됩니다.",
          "Play or skip to the result to see events.",
          "再生するか結果に進むと取引が表示されます。",
        ),
      ),
    );
  for (const { command: a, result: r } of events) {
    const e = make("div", "");
    e.className = "entry";
    const state = make("b", words[r.code] || r.code);
    state.dataset.mood = r.accepted ? "ok" : "warn";
    e.append(
      make("small", "+" + a.at + "s"),
      make("span", words[a.type] || a.type),
      state,
      make("code", r.spent + " MOC"),
    );
    host.append(e);
  }
  $("saveLog").disabled = n !== 4;
  $("saveLog").title =
    n === 4
      ? ""
      : t(
          "결과 단계에서 저장하세요.",
          "Finish the replay first.",
          "最後に保存できます。",
        );
}
function display() {
  const n = Math.floor(playhead),
    story = narrate(plan, n, t),
    b = plan.history[n].balance;
  const state = story.mood;
  txt("exchange", story.flow);
  txt("status", story.status);
  txt("miniPaid", t("순지출", "Paid", "支払い") + " " + b.spent + " MOC");
  txt("miniHeld", t("확보 중", "Held", "確保") + " " + b.held + " MOC");
  for (const id of ["exchange", "status", "badge"]) $(id).dataset.mood = state;
  $("badge").replaceChildren(
    icon(state === "warn" ? "alert" : state === "ok" ? "review" : "lock"),
  );
  txt("reason", story.rule);
  txt("counter", n + 1 + " / 5");
  txt("headline", story.title);
  txt("explain", story.body);
  for (const id of ["spent", "held", "available"]) {
    txt(id, b[id]);
    $("b" + id[0].toUpperCase() + id.slice(1)).style.width =
      (100 * Number(b[id])) / Number(b.budget) + "%";
  }
  $("next").disabled = n === 4;
  for (const [i, step] of steps.entries()) {
    step.setAttribute("aria-current", i === n ? "step" : "false");
    step.classList.toggle("past", i < n);
  }
  instruments(n);
  compare(n);
  audit(n);
  route();
  updatePlay();
}
function updatePlay() {
  if (running)
    labelButton("play", "pause", t("일시 정지", "Pause", "一時停止"));
  else if (playhead >= 4)
    labelButton("play", "replay", t("다시 보기", "Replay", "もう一度"));
  else
    labelButton(
      "play",
      "play",
      playhead === 0
        ? t("재생", "Play", "再生")
        : t("계속 재생", "Resume", "再開"),
    );
}
function paint() {
  $("steps").style.setProperty(
    "--done",
    (reduced.matches ? Math.floor(playhead) : playhead) / 4,
  );
  geom();
}
function go(k) {
  stop();
  playhead = Math.min(4, Math.max(0, k));
  motion = playhead * 3.818;
  display();
  paint();
}
function stop() {
  running = false;
  cancelAnimationFrame(frame);
  updatePlay();
}
function advance(now) {
  if (!running) return;
  if (last === 0) last = now;
  const elapsed = now - last;
  if (elapsed < 32) {
    frame = requestAnimationFrame(advance);
    return;
  }
  last = now;
  const delta = Math.min(200, elapsed);
  const n = Math.floor(playhead);
  playhead = Math.min(4, playhead + delta / speed[n]);
  motion += delta * 0.001;
  if (Math.floor(playhead) !== n) display();
  paint();
  if (playhead >= 4) stop();
  else frame = requestAnimationFrame(advance);
}
function start() {
  if (running || !plan) return;
  if (playhead >= 4) go(0);
  running = true;
  last = 0;
  updatePlay();
  frame = requestAnimationFrame(advance);
}
function setView() {
  const show = graphics && !unavailable;
  $("map").hidden = !show;
  $("flat").hidden = show;
  $("cameraGroup").hidden = !show;
  $("world").dataset.off = String(unavailable);
  txt(
    "drag",
    show
      ? t(
          "드래그로 회전 · 두 손가락으로 확대",
          "Drag to rotate · Pinch to zoom",
          "ドラッグで回転・ピンチで拡縮",
        )
      : t("흐름도", "Flow diagram", "流れ図"),
  );
  txt("viewMode", show ? "2D" : "3D");
  label(
    "viewMode",
    show
      ? t("흐름도 보기", "View diagram", "流れ図")
      : t("입체로 보기", "View in 3D", "3D表示"),
  );
}
function dropGraphics() {
  if (stage) stage.dispose();
  stage = null;
  graphics = false;
  unavailable = true;
  setView();
  paint();
}
async function upgrade() {
  if (stage || unavailable) return;
  try {
    if (
      !window.WebGL2RenderingContext ||
      !$("map").getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      })
    ) {
      dropGraphics();
      return;
    }
    const { mountStage } = await import("./moc-stage.js");
    if (!unavailable) {
      stage = mountStage($("map"));
      setView();
      paint();
    }
  } catch {
    dropGraphics();
  }
}
function message(id, str, bad = false) {
  txt(id, str);
  $(id).dataset.issue = bad ? "yes" : "no";
}
function focusStage() {
  const r = $("world").getBoundingClientRect();
  if (r.bottom < 110 || r.top < -100 || r.top > innerHeight * 0.44)
    $("world").scrollIntoView({
      block: "start",
      behavior: reduced.matches ? "instant" : "smooth",
    });
}
async function prepare(s, c, date, n = 0, autoplay = false, jump = false) {
  const version = ++program;
  stop();
  try {
    const scene = scenes.includes(s) ? s : "data";
    const fresh = await scenario(
      scene,
      variants[scene].includes(c) ? c : variants[scene][0],
      date,
    );
    if (version !== program) return;
    const prior = plan?.scene;
    const focus = document.activeElement?.dataset;
    plan = fresh;
    $("workspace").hidden = false;
    $("error").hidden = true;
    populate();
    if (stage && prior !== scene) stage.control("reset");
    go(n);
    if (focus?.scene)
      document
        .querySelector('[data-scene="' + scene + '"]')
        ?.focus({ preventScroll: true });
    if (focus?.case)
      document
        .querySelector('[data-case="' + plan.choice + '"]')
        ?.focus({ preventScroll: true });
    if (autoplay || jump) focusStage();
    if (autoplay && !reduced.matches) start();
    else if (autoplay) go(4);
    return true;
  } catch (e) {
    $("error").hidden = false;
    txt(
      "error",
      t(
        "시뮬레이션을 불러오지 못했습니다. 최신 브라우저의 HTTPS, 로컬 서버 또는 오프라인 파일을 이용해 주세요.",
        "Could not load the simulation. Use HTTPS, localhost or the offline copy with a current browser.",
        "読み込めません。新しいブラウザーのHTTPS、ローカルサーバー、またはオフライン版をお試しください。",
      ),
    );
    console.error(e);
    return false;
  }
}
function download(filename, content) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
async function ingest(kind) {
  const input = $(kind + "Import"),
    file = input.files[0];
  input.value = "";
  if (!file || !plan) return;
  const id = kind + "Info",
    version = program,
    tag = ++stamp;
  const meter = kind === "meter";
  stop();
  message(id, t("읽는 중…", "Reading…", "読込中…"));
  try {
    if (file.size > (meter ? 8192 : 2097152)) throw Error("size");
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    if (tag !== stamp || version !== program) return;
    if (meter) {
      const key = matchMeter(raw);
      if (!key) throw Error("unsupported");
      if (await prepare("robot", key, plan.day.date, 4)) {
        message(
          id,
          t(
            "계량 기록을 적용했습니다. ",
            "Meter record loaded. ",
            "計量記録を読み込みました。",
          ) + current.choices[key][0],
        );
      }
      return;
    }
    const verdict = inspectReceipt(plan, raw);
    if (verdict === "unknown") throw Error("invalid");
    message(
      id,
      verdict === "match"
        ? t(
            "전체 기록과 모든 계산 결과가 일치합니다.",
            "Every event and total matches this complete replay.",
            "全記録と再計算の結果が一致しました。",
          )
        : t(
            "같은 기준을 통과했지만 지금 선택한 시나리오와 기록이 다릅니다.",
            "The log replays under this policy, but differs from the selected run.",
            "同じ条件で再現できますが選択中の記録とは異なります。",
          ),
      verdict !== "match",
    );
  } catch {
    if (tag === stamp && version === program)
      message(
        id,
        meter
          ? t(
              "예시 계량 기록과 일치하지 않습니다. 기존 시나리오를 유지했습니다.",
              "Unknown meter record. The current scenario is unchanged.",
              "対応する計量記録ではありません。変更はありません。",
            )
          : t(
              "파일이 변경됐거나 검증 기준이 맞지 않습니다. 확인할 수 없습니다.",
              "The file or policy does not match. Unable to verify.",
              "ファイルまたは条件が一致せず検証できません。",
            ),
        true,
      );
  }
}
async function init() {
  textBlock();
  for (const row of bank) $("date").add(new Option(row.date, row.date));
  const n = Math.max(0, Math.min(4, parseInt(params.get("step"), 10) || 0));
  if (
    !(await prepare(
      params.get("scene"),
      params.get("case"),
      selectDay(params.get("date")).date,
      n,
    ))
  )
    return;
  $("theme").onclick = () => {
    dark = !dark;
    theme();
    source();
    route();
  };
  $("language").onchange = () => {
    lang = $("language").value;
    t = translator(lang);
    textBlock();
    populate();
    display();
    paint();
  };
  $("date").onchange = () =>
    prepare("data", plan.choice, $("date").value, playhead === 4 ? 4 : 0);
  $("play").onclick = () => (running ? stop() : start());
  $("next").onclick = () => go(Math.floor(playhead) + 1);
  $("end").onclick = () => {
    go(4);
    focusStage();
  };
  $("savePolicy").onclick = () =>
    download(plan.policy.id + "-policy", JSON.stringify(plan.policy));
  $("saveLog").onclick = () => {
    if (playhead === 4) download(plan.policy.id + "-" + plan.choice, plan.log);
  };
  for (const key of ["meter", "receipt"])
    $(key + "Import").onchange = () => ingest(key);
  for (const key of ["in", "out", "reset"])
    $(key).onclick = () => stage?.control(key);
  $("viewMode").onclick = () => {
    graphics = !graphics;
    setView();
    route();
    paint();
    if (graphics) {
      if (!stage) upgrade();
      else stage.resize();
    }
  };
  $("how").onclick = $("help").onclick = () => {
    stop();
    $("dialog").showModal();
  };
  $("close").onclick = () => $("dialog").close();
  $("map").addEventListener("webglcontextlost", dropGraphics, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", stop);
  if (graphics) await upgrade();
}
init();
