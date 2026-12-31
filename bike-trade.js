import {
  $,
  put,
  t,
  lang,
  chrome,
  args,
  announce,
  pressed,
  icon,
  dialog,
  address,
} from "./world-ui.js";
import {
  cityCodes,
  shifts,
  stations,
  padHour,
  dayLabel,
  stationNames,
} from "./bike-model.js";
import { colors } from "./bike-stage.js";
import { cityName, sources, shortDay } from "./bike-copy.js";
import {
  stateFrom,
  study,
  dates,
  prices,
  modes,
  wallet,
  limit,
  amount,
} from "./bike-trade-model.js";
import {
  routeName,
  tags,
  stages,
  nextStage,
  verdict,
  explain,
  how,
} from "./bike-trade-copy.js";
import { sweep, journal } from "./bike-trade-ledger.js";
import { bikeViewer } from "./bike-viewer.js";

const q = new URLSearchParams(location.search),
  s = stateFrom(q);
const kit = document.body.hasAttribute("data-moc-kit");
const steps = ["offer", "check", "route", "score"];
const initial = q.get("step");
let step = steps.includes(initial) ? steps.indexOf(initial) : 0;
let at = step === 3 ? 5 : 0,
  flat = q.get("view") === "2d",
  focus = 0,
  freeView = false,
  cycle = 0,
  ticket = 0,
  r = null;
const display = bikeViewer(
  (i) => {
    focus = i;
    frame();
  },
  () => {},
);
const open = dialog("method", "close", "methodOpen");
const stamp = (i) => padHour(s.shift + i);
const label = (x) => amount(x) + " MOC";
const freeLabel = () => t("무료 기록", "Free history", "無料履歴");
const planLabel = () => t("이번 결정", "This plan", "今回の判断");
function choices(id, list, value, title, format, change) {
  put(
    id === "town"
      ? "where"
      : id === "day"
        ? "when"
        : id === "shift"
          ? "span"
          : id === "fee"
            ? "charge"
            : "case",
    title,
  );
  const c = $(id);
  c.replaceChildren(...list.map((v, i) => new Option(format(v, i), String(v))));
  c.value = String(value);
  c.onchange = () => change(list[c.selectedIndex]);
}
function links() {
  put(
    "navDiscover",
    kit
      ? t("처음", "Home", "ホーム")
      : t("도시 지도", "City map", "都市マップ"),
  );
  put(
    "navBike",
    kit ? t("자전거", "Bikes", "自転車") : t("자전거", "Bike share", "自転車"),
  );
  const bike =
    "bike.html" +
    args() +
    "&city=" +
    s.city +
    "&day=" +
    s.day +
    "&shift=" +
    s.shift;
  $("navBike").href = kit ? "#top" : bike;
  $("navDiscover").href = kit
    ? "index.html" + args()
    : "discover.html" + args() + "&city=" + s.city + "&study=bike-" + s.city;
  if (kit) {
    for (const id of ["navReach", "navCounts", "navHome"]) {
      $(id).hidden = true;
      $(id).href = "index.html" + args();
    }
    $("navGuide").href = "moc-fair.html" + args();
    put("navGuide", t("거래 연습", "Payments", "取引"));
    $("navMel").href = "moc-cart.html" + args();
  }
  $("full").href = kit ? "moc-cart.html" + args() : bike;
  put(
    "full",
    (kit
      ? t("멜버른 매점 AI", "Melbourne cart", "メルボルンの売店")
      : t("6시간 직접 배차 실험", "Try a 6-hour shift", "6時間の配置実験")) +
      " →",
  );
  const [name, key, license, url] = sources[s.city];
  $("source").innerHTML =
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a> · <a href="${license}" target="_blank" rel="noopener noreferrer">${key}</a> · ${t("2025년 8월 · 시간별로 재집계", "Aug 2025 · Reaggregated by hour", "2025年8月 · 時間別に再集計")}${s.city === "toronto" ? "<br>Contains information licensed under the Open Government Licence – Toronto." : ""}`;
}
function render() {
  document.documentElement.lang = lang;
  chrome("navBike", render);
  links();
  put(
    "chapter",
    t(
      "공유 자전거 · 두 AI의 모의 MOC 거래",
      "Bike share · Simulated MOC between two agents",
      "シェアサイクル · 2つのAIの模擬MOC取引",
    ),
  );
  put(
    "ask",
    t(
      "배차 AI는 한 시간치 정보를 살까요?",
      "Should an AI buy the last hour of data?",
      "配車AIは直近1時間のデータを買うべき？",
    ),
  );
  document.title = "Parallel Cities · " + $("ask").textContent;
  const examples = [
    ["positive", "montreal", 28, 16, t("이득", "Gain", "プラス")],
    ["negative", "buenosaires", 21, 6, t("손실", "Loss", "マイナス")],
  ];
  for (const [id, city, day, shift, kind] of examples) {
    put(id, cityName(city) + " · " + kind);
    pressed(
      $(id),
      s.city === city &&
        s.day === day &&
        s.shift === shift &&
        s.mode === "buy" &&
        s.fee === "0.300",
    );
    $(id).onclick = () =>
      load({ city, day, shift, mode: "buy", fee: "0.300" }, 0);
  }
  put("methodOpen", t("계산 방법", "Method", "計算方法"));
  put(
    "methodTitle",
    t(
      "두 AI가 결정하는 순서",
      "How the two agents decide",
      "2つのAIの判断手順",
    ),
  );
  announce("close", t("닫기", "Close", "閉じる"));
  $("principles").innerHTML = how()
    .map(([title, copy]) => `<h3>${title}</h3><p>${copy}</p>`)
    .join("");
  choices(
    "town",
    cityCodes,
    s.city,
    t("도시", "City", "都市"),
    cityName,
    (city) => load({ city }, step),
  );
  choices(
    "day",
    dates,
    s.day,
    t("2025년 8월", "Aug 2025", "2025年8月"),
    shortDay,
    (day) => load({ day }, step),
  );
  choices(
    "shift",
    shifts,
    s.shift,
    t("요약 시간대", "Summary window", "集計時間"),
    (h) => padHour(h) + "–" + padHour(h + 1),
    (shift) => load({ shift }, step),
  );
  choices(
    "fee",
    prices,
    s.fee,
    t("가격 · MOC", "Price · MOC", "価格 · MOC"),
    (v) => v,
    (fee) => load({ fee }, step),
  );
  choices(
    "mode",
    modes,
    s.mode,
    t("주문 조건", "Test case", "注文の条件"),
    (_, i) => tags()[i],
    (mode) => load({ mode }, step),
  );
  announce(
    "steps",
    t("거래와 배차 단계", "Purchase and dispatch stages", "取引と配置の手順"),
  );
  for (const [i, id] of steps.entries())
    $(id).innerHTML = `<span>0${i + 1}</span> ${stages()[i]}`;
  announce("in", t("확대", "Zoom in", "拡大"));
  announce("out", t("축소", "Zoom out", "縮小"));
  announce("reset", t("처음 시점", "Reset view", "視点を戻す"));
  $("reset").innerHTML = icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 2v6h6"/>');
  put("back", "← " + t("이전", "Back", "戻る"));
  put(
    "boundary",
    t(
      "3개 대여소를 단순화한 모형입니다. 실시간 운영, 수익 예측, 실제 송금 기능은 없습니다.",
      "Three modeled stations. No live operations, revenue forecast or real payment.",
      "3か所を簡略化した模型です。実際の運用、収益予測、送金は行いません。",
    ),
  );
  sweep(s, (day, settings = {}) => {
    load({ day, ...settings, mode: "buy" }, 3);
    $("steps").scrollIntoView({ block: "start", behavior: "instant" });
    $("score").focus({ preventScroll: true });
  });
  if (r) draw();
}
function metric(name, value, cl = "") {
  return `<div class="metric ${cl}"><small>${name}</small><strong>${value}</strong></div>`;
}
const flow = (a, b) =>
  `<div class="flow">${a}<span aria-hidden="true">→</span>${b}</div>`;
function message() {
  let title,
    body,
    markup,
    stampTitle = cityName(s.city) + " · " + shortDay(s.day) + " · " + stamp(1);
  const selected = planLabel(),
    base = freeLabel(),
    before = routeName(r.free.direction),
    after = routeName(r.choice.direction);
  if (step === 0) {
    title = t(
      "자전거 6대를 어디로 옮길까요?",
      "Where should six bikes go?",
      "自転車6台をどこへ移す？",
    );
    body = t(
      "배차 AI는 지난 7일을 보고 결정합니다. 대여소 AI가 방금 끝난 한 시간의 대여·반납 건수를 팔겠다고 합니다.",
      "The dispatcher has seven days of free history. A station agent offers checkout and return counts for the past hour.",
      "配車AIは過去7日間の履歴で判断します。駐輪場AIが直近1時間の貸出・返却数の購入を提案します。",
    );
    markup =
      `<div class="handshake"><b>${t("대여소 AI", "Station AI", "駐輪場AI")}</b><span>${stamp(0)}–${stamp(1)}<i></i>${s.fee} MOC</span><b>${t("배차 AI", "Dispatch AI", "配車AI")}</b></div>` +
      flow(
        metric(t("무료 배차안", "Free plan", "無料の案"), before),
        metric(t("오늘의 구매 상한", "Order cap", "購入上限"), limit + " MOC"),
      );
  } else if (step === 1) {
    title = verdict(r.code);
    body = explain(r, s);
    markup = `<div class="sums">${metric(t("시작 잔액", "Start", "開始"), wallet)}${metric(t("지출", "Paid", "支出"), r.spent, "cost")}${metric(t("남은 MOC", "MOC left", "残高 MOC"), r.available)}</div>`;
    if (r.signal) {
      markup += `<div class="signal"><small>${t("대여 / 반납", "Out / In", "貸出 / 返却")}</small>${stations.map((letter, i) => `<b>${letter} <span>${r.signal[i].join(" / ")}</span></b>`).join("")}</div>`;
    } else
      markup += `<p class="remark">${t("직전 7일간 매일 샀다면", "Buying over the prior 7 days", "前7日間に毎日買った場合")} <b>${label(r.prior)}</b></p>`;
  } else if (step === 2) {
    title = r.choice.direction
      ? t("6대를 옮깁니다", "Move six bikes", "6台を移動") + " · " + after
      : t(
          "오늘은 옮기지 않습니다",
          "Leave the bikes in place",
          "今回は移動しません",
        );
    const days = r.choice.days.join(", ");
    body = r.signal
      ? t(
          "첫 시간의 이용 패턴이 가장 비슷한 8월 " +
            r.choice.days.map((d) => d + "일").join("·") +
            "을 골랐습니다. 이 사흘 동안 대여·반납이 가장 원활했던 배치입니다.",
          "The closest first hours were on Aug " +
            days +
            ". This plan minimized gaps across their later hours.",
          "最初の1時間が近いのは8月" +
            r.choice.days.map((d) => d + "日").join("・") +
            "。この3日間で未対応数が最小の配置を採用します。",
        )
      : t(
          "오늘의 요약 없이 직전 7일을 모두 비교해 미처리 건수가 가장 적은 방안을 골랐습니다.",
          "Without today’s summary, the dispatcher minimized gaps over all seven prior days.",
          "今日の集計は使わず、過去7日間すべてで未対応数が最小の案を選びました。",
        );
    markup =
      flow(metric(base, before), metric(selected, after, "chosen")) +
      `<p class="remark">${t("결정 시점까지의 기록만 사용했습니다.", "Only records available at decision time were used.", "判断時点までの記録だけを使っています。")}</p>`;
  } else {
    stampTitle =
      cityName(s.city) +
      " · " +
      shortDay(s.day) +
      " · " +
      stamp(1) +
      "–" +
      stamp(6);
    title = label(r.net);
    const n = Math.abs(r.avoided);
    body =
      r.avoided > 0
        ? t(
            "무료로 배차할 때보다 대여·반납을 못 한 경우가 " +
              n +
              "건 줄었습니다.",
            "There were " + n + " fewer modeled gaps than with free history.",
            "無料より未対応が" + n + "件減りました。",
          )
        : r.avoided < 0
          ? t(
              "무료로 배차할 때보다 대여·반납을 못 한 경우가 " +
                n +
                "건 늘었습니다.",
              "There were " + n + " more modeled gaps than with free history.",
              "無料より未対応が" + n + "件増えました。",
            )
          : t(
              "대여·반납을 못 한 건수가 같습니다.",
              "Both plans produced the same gap count.",
              "どちらも未対応件数は同じです。",
            );
    body +=
      " " +
      t(
        "1건을 0.100 MOC로 가정한 모의 손익입니다.",
        "Each gap is valued at a simulated 0.100 MOC.",
        "1件を0.100 MOCとした模擬損益です。",
      );
    const gap = (n) =>
      t(
        "미처리 " + n + "건",
        n + (n === 1 ? " gap" : " gaps"),
        "未対応 " + n + "件",
      );
    markup =
      flow(
        metric(base + " · " + before, gap(r.base.gap)),
        metric(selected + " · " + after, gap(r.plan.gap), "chosen"),
      ) +
      `<p class="remark">${t("개선 가치", "Benefit", "改善分")} <b>${amount(r.gross)}</b> − ${t("정보료", "fee", "料金")} <b>${r.spent}</b> MOC</p>`;
  }
  if (step >= 2 && (r.choice.tied.length > 1 || r.free.tied.length > 1)) {
    const a = r.free.tied.length,
      b = r.choice.tied.length;
    const many = t(
      "과거 성적이 가장 좋은 배차안 수",
      "Plans tied for best on past data",
      "過去の最良案の数",
    );
    const rule = t(
      "같으면 이동을 먼저 생략하고, 이후 정한 순서를 따릅니다.",
      "Ties use a fixed order, starting with no move.",
      "同点なら移動なしを優先し、既定順で選びます。",
    );
    const same =
      r.signal &&
      r.choice.direction !== r.free.direction &&
      r.choice.tied.includes(r.free.direction);
    const note = same
      ? t(
          "유료 정보로도 무료 배차안이 공동 1위입니다. 무료 배차안을 유지했다면 정보료만 지출합니다.",
          "The free route was also tied for best with paid data. Keeping it would cost only the fee.",
          "有料集計でも無料の案が同率1位です。それを維持すると料金だけがかかります。",
        )
      : rule;
    markup += `<div id="tie"><b>${many} · ${a} → ${b}</b><small>${note}</small></div>`;
  }
  put("moment", stampTitle);
  put("headline", title);
  put("meaning", body);
  $("headline").className =
    step === 3 ? (r.net > 0n ? "gain" : r.net < 0n ? "loss" : "same") : "";
  $("clues").innerHTML = markup;
}

function stationButtons() {
  for (const [i, letter] of stations.entries()) {
    for (const id of ["plan", "stock"]) {
      const el = document.createElement("button");
      el.style.setProperty(
        "--tone",
        "#" + colors[i].toString(16).padStart(6, "0"),
      );
      el.onclick = () => {
        focus = i;
        frame();
      };
      el.innerHTML =
        id === "plan"
          ? `<b></b><span class="slots">${"<i></i>".repeat(24)}</span>`
          : `<b>${letter}</b><strong></strong><small></small>`;
      $(id).append(el);
    }
  }
  for (let i = 0; i <= 5; i++) {
    const el = document.createElement("button");
    el.onclick = () => {
      at = i;
      cycle++;
      frame();
    };
    $("clockBtns").append(el);
  }
}
function frame() {
  if (!r) return;
  const review = step === 3,
    show = step >= 2,
    plan = freeView ? r.base : r.plan;
  const f = show
    ? plan.frames[at]
    : {
        values: stations.map(() => ({
          stock: 12,
          low: 0,
          high: 0,
          gap: 0,
          rent: 0,
          back: 0,
        })),
        gap: 0,
      };
  const route = show ? plan.route : null;
  const names = stationNames(s.city);
  const sceneName = show
    ? freeView
      ? freeLabel()
      : planLabel()
    : t("배차 전", "Before dispatch", "移動前");
  put("modelTitle", stamp(1 + at) + " · " + sceneName);
  put(
    "modelBadge",
    (show ? routeName(route) + " · " : "") +
      t("모의 배치", "Simulated layout", "配置の模型"),
  );
  for (const [i, v] of f.values.entries()) {
    const tag = stations[i] + " · " + names[i] + " · " + v.stock + "/24";
    const reason = v.low
      ? t("대여 불가 ", "No bike · ", "貸出不可 ")
      : t("반납 불가 ", "No dock · ", "返却不可 ");
    for (const id of ["plan", "stock"]) {
      const el = $(id).children[i];
      pressed(el, focus === i);
      el.title = tag;
      el.setAttribute(
        "aria-label",
        tag + (v.gap ? " · " + reason + v.gap : ""),
      );
      if (id === "stock") {
        el.querySelector("strong").textContent = v.stock + "/24";
        el.querySelector("small").textContent = v.gap
          ? reason + v.gap
          : t("잔여", "bikes", "残り");
        el.classList.toggle("issue", !!v.gap);
      } else {
        el.querySelector("b").textContent = stations[i] + " · " + v.stock;
        for (const [k, n] of [...el.querySelectorAll("i")].entries())
          n.classList.toggle("filled", k < v.stock);
      }
    }
  }
  const v = f.values[focus];
  $("unserved").hidden = !review;
  if (review) {
    const low = t("대여 불가", "No bike", "貸出不可"),
      high = t("반납 불가", "No dock", "返却不可");
    $("unserved").innerHTML =
      `<small>${t("누적", "Cumulative", "累計")}</small><span>${low} <b>${f.low}</b></span><span>${high} <b>${f.high}</b></span><strong>${t("합계", "Total", "合計")} ${f.gap}</strong>`;
  }
  put("station", stations[focus] + " · " + names[focus]);
  put(
    "activity",
    at > 0
      ? t(
          "한 시간 대여 " + v.rent + " · 반납 " + v.back,
          "Hour · " + v.rent + " out · " + v.back + " in",
          "1時間の貸出 " + v.rent + " · 返却 " + v.back,
        )
      : t(
          "빈자리 " + (24 - v.stock) + "칸",
          24 - v.stock + " free docks",
          "空き " + (24 - v.stock) + "枠",
        ),
  );
  $("review").hidden = !review;
  $("prelude").hidden = review;
  put(
    "prelude",
    show
      ? t(
          "초기 12대씩 · 이제 같은 5시간을 두 배치로 재생합니다.",
          "Start with 12 per station. Next, compare five hours under both plans.",
          "最初は各12台。同じ5時間を両方の案で比べます。",
        )
      : t(
          "대여소마다 24칸에 12대로 시작합니다. 대여소를 눌러 위치를 확인하세요.",
          "Each station starts with 12 bikes in 24 docks. Select a station to see its name.",
          "各24枠に12台ずつ。駐輪場を選ぶと名前を確認できます。",
        ),
  );
  $("branch").hidden = !show;
  put(
    "branch",
    freeView
      ? t("이번 결정 보기", "Show this plan", "今回の案へ")
      : t("무료 배차 보기", "Show free plan", "無料の案へ"),
  );
  for (const [i, n] of [...$("clockBtns").children].entries()) {
    const gaps = plan.frames[i].gap;
    n.innerHTML = `<span>${stamp(i + 1)}</span><span class="scale"><i style="width:${(100 * gaps) / Math.max(1, r.base.gap, r.plan.gap)}%"></i></span><b>${gaps}</b>`;
    pressed(n, i === at);
    n.setAttribute(
      "aria-label",
      stamp(i + 1) +
        " · " +
        t("누적 미처리", "Gaps so far", "累積未対応") +
        " " +
        plan.frames[i].gap,
    );
  }
  const controls = t(
    "드래그로 회전 · 화살표 키, +, −, Home",
    "Drag to rotate · Arrows, +, −, Home",
    "ドラッグで回転 · 矢印キー、+、−、Home",
  );
  announce("view", sceneName + " · " + controls);
  display(
    {
      id: s.city + "-24",
      topic: "counts",
      date: dayLabel(s.day),
      value: [at, focus, route].join("/"),
      frames: [
        {
          ...f,
          focus,
          hour: s.shift + 1 + at,
          index: at,
          from: plan.from,
          to: plan.to,
          move: !!route,
          cycle,
          movement: route,
        },
      ],
    },
    flat,
  );
  announce(
    "variant",
    $("variant").textContent + t("로 전환", " view", "へ切り替え"),
  );
}
function draw() {
  $("order").dataset.step = String(step + 1);
  for (const [i, id] of steps.entries()) {
    pressed($(id), step === i);
    $(id).disabled = false;
  }
  $("back").disabled = !step;
  $("proceed").disabled = false;
  put("proceed", nextStage()[step] + (step === 3 ? " ↺" : " →"));
  $("audit").hidden = step < 1;
  message();
  journal(s, r);
  frame();
  address({ ...s, step: steps[step], view: flat ? "2d" : "3d" });
}
function reset(i) {
  step = i;
  at = step === 3 ? 5 : 0;
  cycle++;
  freeView = false;
}
function worstStation(track) {
  const flow = track.frames.at(-1).values.map((v) => v.gap);
  return flow.indexOf(Math.max(...flow));
}
function selectStep(i) {
  if (!r) return;
  reset(i);
  if (i === 3) focus = worstStation(r.plan);
  draw();
  if (matchMedia("(max-width:739px)").matches && i >= 2) {
    const top = $("steps").getBoundingClientRect().top;
    const bottom = $("film").getBoundingClientRect().bottom;
    if (top < 0 || (top > 24 && bottom > innerHeight))
      $("steps").scrollIntoView({ block: "start", behavior: "instant" });
  }
}
async function load(changes, i) {
  const id = ++ticket;
  Object.assign(s, changes);
  r = null;
  reset(i);
  focus = 0;
  $("order").setAttribute("aria-busy", "true");
  for (const key of [...steps, "proceed", "back"]) $(key).disabled = true;
  $("audit").hidden = true;
  $("log").open = false;
  render();
  try {
    const order = await study(s);
    if (id !== ticket) return;
    r = order;
    $("film").hidden = false;
    if (i === 3) focus = worstStation(r.plan);
    draw();
  } catch (err) {
    if (id !== ticket) return;
    put("moment", t("실습 일시 중단", "Replay paused", "再生を中断"));
    put(
      "headline",
      t(
        "거래 기록을 검증할 수 없습니다",
        "Could not verify the order",
        "履歴を確認できません",
      ),
    );
    put(
      "meaning",
      t(
        "최신 브라우저에서 이 파일 또는 로컬 사이트를 열어 주세요.",
        "Open the local file or localhost in a current browser.",
        "最新のブラウザでローカルファイルまたはlocalhostを開いてください。",
      ),
    );
    $("clues").textContent = "";
    $("film").hidden = true;
    console.error(err);
  } finally {
    if (id === ticket) $("order").setAttribute("aria-busy", "false");
  }
}
for (const [i, id] of steps.entries()) $(id).onclick = () => selectStep(i);
$("proceed").onclick = () => selectStep((step + 1) % 4);
$("back").onclick = () => selectStep(Math.max(0, step - 1));
$("methodOpen").onclick = open;
$("variant").onclick = () => {
  flat = !flat;
  frame();
  address({ view: flat ? "2d" : "3d" });
};
$("branch").onclick = () => {
  freeView = !freeView;
  cycle++;
  frame();
};
stationButtons();
load({}, step);
