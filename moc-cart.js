import { cartSuffix, tripSuffix } from "./guide-trace.js";
import { records } from "./melbourne-data.js";
import {
  $,
  put,
  lang,
  t,
  pressed,
  announce,
  chrome,
  dark,
  motion,
  args,
  address,
  saveFile,
  dialog,
} from "./world-ui.js";
import { diorama } from "./world-stage.js";
import { cartScene } from "./moc-cart-stage.js";
import {
  audit,
  amount,
  budget,
  clock,
  days,
  fees,
  initial,
  modes,
  replay,
  selection,
  exportMonth,
} from "./moc-cart-model.js";
import {
  copy,
  variants,
  events,
  phrase,
  strategies,
  stepNames,
} from "./moc-cart-copy.js";
import { maxLogBytes, verify } from "./sdk/moc-spend/index.js";
const q = new URLSearchParams(location.search);
let c = selection(q),
  receipt = null,
  total = null,
  rev = 0,
  stage,
  broken = false,
  diagram = q.get("view") === "still",
  folded = true;
const pages = ["one", "month", "log"];
let view = pages.includes(q.get("page")) ? q.get("page") : "one",
  step = [1, 2, 3, 4].find((x) => q.get("step") === String(x)) || 0;
const pad = (n) => String(n).padStart(2, "0");
const num = (n) => n.toLocaleString(lang);
const dayText = (date) =>
  t(
    "2월 " + Number(date.slice(-2)) + "일",
    "Feb " + Number(date.slice(-2)),
    "2月" + Number(date.slice(-2)) + "日",
  );
const sum = () => total.check;
const url = () =>
  address({
    ...c,
    step,
    page: view,
    view: diagram ? "still" : "scene",
    ...(view === "month"
      ? { inspect: days[14 + Number($("point").value)], inspectSlot }
      : {}),
  });
const showDialog = dialog("about", "dismiss", "rules", () => visibility());
const active = () => view === "one" && !diagram && !broken;
let seen = true;
function visibility() {
  stage?.active(active() && seen && !$("about").open && !document.hidden);
}
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
  visibility();
}).observe($("street"));
document.addEventListener("visibilitychange", visibility);
function updateStage(pair) {
  const canvas = $("model");
  if (active() && !stage) {
    try {
      if (
        !canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        throw Error();
      stage = diorama(canvas, cartScene);
    } catch {
      broken = true;
    }
  }
  const show = active();
  canvas.hidden = $("toolbar").hidden = $("smallGuide").hidden = !show;
  $("diagram").hidden = show;
  $("view").disabled = broken;
  put(
    "view",
    broken
      ? t("3D 미지원", "3D off", "3D非対応")
      : show
        ? t("그림 보기", "Still", "静止画")
        : "3D",
  );
  visibility();
  if (!show) return;
  stage.animate(motion);
  const { site, advice, price } = receipt.decision;
  const f = {
    x: pair?.[0] ?? 0,
    y: pair?.[1] ?? 0,
    hour: 8 + c.slot + (step === 4 ? c.lag : 0),
    selected: step >= 3 ? site : null,
    step: step === 2 && advice === null ? 0 : step,
    paid: price !== "0.000",
  };
  stage.set(
    {
      id: "melbourne",
      topic: "counts",
      value: c.rate,
      frames: [f],
      date: c.date,
    },
    0,
    dark,
  );
}
$("model").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  stage?.active(false);
  broken = true;
  if (receipt) main();
});
$("model").addEventListener("webglcontextrestored", () => {
  stage?.dispose();
  stage = null;
  broken = false;
  if (receipt) main();
});
$("view").onclick = () => {
  diagram = !diagram;
  main();
  url();
};
for (const type of ["in", "out", "reset"])
  $(type).onclick = () => stage?.control(type);
$("model").onkeydown = (e) => {
  const command = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    "+": "in",
    "=": "in",
    "-": "out",
    0: "reset",
  }[e.key];
  if (!command) return;
  e.preventDefault();
  stage?.control(command);
};
function select(id, pairs) {
  const s = $(id);
  s.replaceChildren(...pairs.map(([value, name]) => new Option(name, value)));
  s.value = String(c[id]);
  s.onchange = () => {
    c[id] = ["slot", "base", "rate", "lag"].includes(id)
      ? Number(s.value)
      : s.value;
    c.slot = Math.min(c.slot, 13 - c.lag);
    if (id === "date" || id === "slot") view = "one";
    step = 0;
    update();
  };
}
function group(id, labels, on, current, numbered = false) {
  const g = $(id);
  if (g.children.length !== labels.length)
    g.replaceChildren(...labels.map(() => document.createElement("button")));
  for (const [i, name] of labels.entries()) {
    const el = g.children[i];
    el.type = "button";
    el.onclick = () => on(i);
    if (numbered)
      el.innerHTML = `<span class="stepDot">${i + 1}</span><span>${name}</span>`;
    else el.textContent = name;
    pressed(el, i === current);
  }
}
function timeOptions() {
  const month = view === "month";
  const config = $("settings").parentElement;
  config.dataset.month = String(month);
  $("rangeNote").hidden = !month;
  if (month)
    put(
      "rangeNote",
      t(
        "2월 15~28일 · 시간대별 비교",
        "Feb 15–28 · Hourly tests",
        "2月15〜28日・時間別に比較",
      ),
    );
  put(
    "lagLabel",
    month ? t("몇 시간 뒤", "Start offset", "時刻の差") : copy().lagLabel,
  );
  select(
    "lag",
    [1, 2, 3].map((i) => [
      i,
      !month && c.slot + i <= 13
        ? clock(c.slot + i)
        : t("+" + i + "시간", "+" + i + " h", "+" + i + "時間"),
    ]),
  );
  for (const option of $("lag").options)
    option.disabled = !month && c.slot + Number(option.value) > 13;
}
function controls() {
  $("settings").parentElement.dataset.folded = String(folded);
  $("adjust").setAttribute("aria-expanded", String(!folded));
  put(
    "adjust",
    folded ? t("조건 ＋", "Edit +", "条件 ＋") : t("접기", "Close", "閉じる"),
  );
  const def =
    c.slot === 5 &&
    c.base === 0 &&
    c.lag === 1 &&
    c.rate === 2 &&
    c.fee === "0.300" &&
    c.mode === "buy";
  for (const [i, k] of ["demoOne", "demoTwo"].entries()) {
    const date = days[i * 8];
    pressed($(k), c.date === date && def);
    $(k).onclick = () => {
      c = { ...initial, date };
      view = "one";
      step = 0;
      update();
    };
    announce(
      k,
      dayText(date) +
        t(
          " 예시 · 기본 설정으로 복원",
          " example · restore defaults",
          "の例 · 初期設定に戻す",
        ),
    );
  }
  select(
    "date",
    days.map((d) => [d, dayText(d)]),
  );
  select(
    "slot",
    Array.from({ length: 14 - c.lag }, (_, i) => [i, clock(i)]),
  );
  select(
    "rate",
    [1, 2, 3].map((i) => [i, i + "%"]),
  );
  select(
    "fee",
    fees.map((a) => [a, a + " MOC"]),
  );
  select("base", [
    [0, "A"],
    [1, "B"],
  ]);
  for (const [i, tab] of pages.entries()) {
    pressed($(tab), tab === view);
    $(tab).onclick = () => {
      view = tab;
      paint();
    };
  }
  group(
    "variants",
    variants(c.fee),
    (i) => {
      c.mode = modes[i];
      step = 0;
      update();
      if (innerWidth <= 740) seeStreet();
    },
    modes.indexOf(c.mode),
  );
}
function seeStreet() {
  const rect = $("street").getBoundingClientRect();
  if (rect.top < 0 || rect.top > innerHeight * 0.32)
    $("street").scrollIntoView({ behavior: "instant", block: "start" });
}
function go(to) {
  step = to;
  view = "one";
  paint();
  if (innerWidth <= 740) seeStreet();
}
function main() {
  const { score, decision: d } = receipt,
    valid = d.advice !== null,
    showOutcome = step === 4;
  const pair = showOutcome
    ? score.actual
    : step >= 2 && valid
      ? records[c.date][c.slot]
      : null;
  const msg = phrase(c, receipt, step),
    at = clock(c.slot + (showOutcome ? c.lag : 0));
  put("clock", at);
  put(
    "stampDate",
    dayText(c.date) +
      "\n" +
      (showOutcome
        ? t("판매 시간", "Selling hour", "販売時間")
        : t("집계 시작", "Hour start", "集計開始")),
  );
  const people = t("통행", "passes", "通行");
  for (const [i, key] of ["A", "B"].entries()) {
    const selected = step >= 3 && d.site === i;
    $("loc" + key).classList.toggle("selected", selected);
    put(
      "label" + key,
      i
        ? t("프린시스 브리지", "Princes Bridge", "プリンセス橋")
        : t("버크 스트리트 몰", "Bourke St Mall", "バーク通り"),
    );
    put(
      "badge" + key,
      selected
        ? t("선택", "Chosen", "選択")
        : step < 3 && c.base === i
          ? t("기본", "Default", "基本")
          : "",
    );
    put("figure" + key, pair ? num(pair[i]) : "—");
    put(
      "quantity" + key,
      showOutcome
        ? t(
            `통행 · ${score.units[i]}개 예상`,
            `passes · ${score.units[i]} est.`,
            `通過・${score.units[i]}個の見込`,
          )
        : pair
          ? people
          : t("결정 전", "Pending", "未決定"),
    );
    $("bar" + key).style.width =
      (pair ? (pair[i] / Math.max(1, ...pair)) * 100 : 0) + "%";
  }
  put("traded", msg.banner);
  put("metric", msg.metric);
  put("tag", msg.tag);
  put("net", msg.value);
  put("stepTitle", msg.heading);
  put("stepIntro", msg.body);
  put("advance", msg.action);
  put("scopeNote", msg.note);
  $("net").closest(".hero").dataset.polarity = !showOutcome
    ? ""
    : BigInt(score.net) > 0n
      ? "gain"
      : BigInt(score.net) < 0n
        ? "loss"
        : "";
  const lastStep =
    step >= 3
      ? d.steps.at(-1)
      : step === 2
        ? (d.steps[1] ?? d.steps[0])
        : step === 1
          ? d.steps[0]
          : null;
  put("spent", lastStep?.spent ?? "0.000");
  put("held", lastStep?.held ?? "0.000");
  put("available", lastStep?.available ?? budget);
  group("steps", stepNames(), go, step, true);
  $("advance").onclick = () => go((step + 1) % 5);
  put(
    "runAll",
    showOutcome
      ? t("영수증 확인", "Inspect receipt", "明細を確認")
      : copy().runAll,
  );
  $("runAll").onclick = () => {
    if (showOutcome) navigate("log");
    else go(4);
  };
  $("compare").onclick = () => navigate("month");
  updateStage(pair);
}
function navigate(next) {
  view = next;
  paint();
  if ($("studyNav").getBoundingClientRect().top < 0)
    $("studyNav").scrollIntoView({ block: "start", behavior: "instant" });
}

const series = ["always", "free", "adaptive"];
const colors = ["var(--cut)", "var(--sea)", "var(--moc)"];
function chart() {
  const names = strategies(),
    period = total.dates.slice(-14),
    i = Number($("point").value),
    selected = period[i];
  const lines = series.map((k) =>
    period.map((day) => Number(day.cumulative[k]) / 1e6),
  );
  const domain = lines.flat();
  const start = Math.min(0, ...domain),
    end = Math.max(0, ...domain);
  const pow = 10 ** Math.floor(Math.log10(Math.max(0.001, end - start) / 4));
  const interval =
    [1, 2, 2.5, 5, 10].find((x) => x * pow >= (end - start) / 4) * pow;
  const lo = Math.floor(start / interval),
    hi = Math.max(lo + 1, Math.ceil(end / interval));
  const X = (j) => 55 + (536 * j) / 13,
    Y = (n) => 219 - (203 * (n / interval - lo)) / (hi - lo);
  const marks = [];
  const edge = innerWidth < 555 ? 20 : 15;
  for (let j = lo; j <= hi; j++) {
    const y = Y(j * interval);
    marks.push(
      `<path d="M55 ${y} H591" fill="none" stroke="${j === 0 ? "var(--lift)" : "var(--border)"}" stroke-dasharray="${j === 0 ? 0 : 4}"/><text x="44" y="${y + 4}" text-anchor="end" font-size="${edge}" fill="var(--sub)">${num(Math.round(j * interval * 1000) / 1000)}</text>`,
    );
  }
  marks.push(
    `<path d="M${X(i)} 8 V228" stroke="var(--lift)" stroke-width="1.4"/>`,
  );
  lines.forEach((values, j) => {
    marks.push(
      `<path d="M${values.map((v, k) => [X(k), Y(v)].join(" ")).join("L")}" fill="none" stroke="${colors[j]}" stroke-linejoin="round" stroke-width="${j === 2 ? 3.3 : 2.6}" stroke-dasharray="${j === 1 ? 8 : 0}" vector-effect="non-scaling-stroke"/>`,
    );
    marks.push(
      `<circle cx="${X(i)}" cy="${Y(values[i])}" r="6" fill="${colors[j]}" stroke="var(--paper)" stroke-width="2"/>`,
    );
  });
  $("chart").innerHTML = marks.join("");
  $("keys").innerHTML = names
    .map((n, j) => `<span><i style="background:${colors[j]}"></i>${n}</span>`)
    .join("");
  const day = dayText(selected.date);
  $("point").setAttribute(
    "aria-valuetext",
    day +
      " · " +
      series
        .map((k, j) => names[j] + " " + amount(selected.cumulative[k]))
        .join(", "),
  );
  $("axis").innerHTML = [0, 3, 6, 9, 13]
    .map((j) => `<span>${j + 15}</span>`)
    .join("");
  $("summary").innerHTML =
    `<b>${day} · ${t("누적 순효과", "Cumulative net change", "累積差額")} (MOC)</b><div>${series.map((k, j) => `<div><span>${names[j]}</span><strong style="color:${colors[j]}">${amount(selected.cumulative[k])}</strong></div>`).join("")}</div>`;
  const s = selected.score;
  put(
    "reading",
    t(
      `${day}에는 ${s.bought}번 샀습니다. 그날 선택 구매와 무료 기록의 차이는 ${amount(BigInt(s.adaptive) - BigInt(s.free))} MOC입니다.`,
      `${s.bought} purchases on ${day}. Selective buying vs free history for that day: ${amount(BigInt(s.adaptive) - BigInt(s.free))} MOC.`,
      `${day}の購入は${s.bought}回。当日の選別購入と無料記録の差は${amount(BigInt(s.adaptive) - BigInt(s.free))} MOCです。`,
    ),
  );
  inspect(selected);
}
let inspectSlot =
  Array.from({ length: 14 - c.lag }, (_, i) => i).find(
    (n) => String(n) === q.get("inspectSlot"),
  ) ?? c.slot;
function inspect(selected) {
  const slots = selected.cells;
  inspectSlot = Math.min(inspectSlot, slots.length - 1);
  const x = slots[inspectSlot],
    h = clock(x.slot),
    target = clock(x.slot + c.lag);
  const labels = slots.map(
    (a) => new Option(clock(a.slot) + " → " + clock(a.slot + c.lag), a.slot),
  );
  const pick = $("inspectHour");
  if (pick.dataset.lag !== String(c.lag)) {
    pick.replaceChildren(...labels);
    pick.dataset.lag = String(c.lag);
  }
  pick.value = String(x.slot);
  pick.onchange = () => {
    inspectSlot = Number(pick.value);
    inspect(selected);
    url();
  };
  put(
    "inspectLabel",
    dayText(selected.date) +
      t(" · 집계 시작 → 판매", " · Counts → sale", "・集計開始 → 販売"),
  );
  const site = "AB"[x.ask ? x.site : x.freeSite],
    free = "AB"[x.freeSite];
  const action = x.ask
    ? t("요약 구매", "Buy report", "購入")
    : t("무료 기록", "Use history", "無料記録");
  put("choice", action + " → " + site + " · " + target);
  const a = x.priorNetAdvantage === null ? null : amount(x.priorNetAdvantage);
  put(
    "evidence",
    a === null
      ? t(
          "한도를 넘는 가격이라 무료 기록을 씁니다.",
          "Above the price cap. Use the free record.",
          "上限を超えるため無料記録を使用。",
        )
      : t(
          `지난 7일 같은 시간대의 누적 차이(구매 − 무료)는 ${a} MOC였습니다.`,
          `Buying at ${h} over the previous seven days netted ${a} MOC vs free history.`,
          `直近7日間の同時刻に購入した場合、無料記録との差額は計${a} MOCでした。`,
        ),
  );
  const result = amount(x.adaptive);
  put(
    "observed",
    t(
      `무료 기록으로는 ${free}를 고릅니다. 이후 통행량을 대입한 결과는 기본 위치 대비 ${result} MOC입니다.`,
      `Free history picked ${free}. The selected rule returned ${result} MOC vs default using later counts.`,
      `無料記録では${free}。その後の通行数で試算すると基本の場所より${result} MOCです。`,
    ),
  );
  $("sample").onclick = () => {
    c.date = selected.date;
    c.slot = x.slot;
    c.mode = "buy";
    step = 0;
    view = "one";
    folded = true;
    update().then(() => {
      if (view === "one" && receipt) seeStreet();
    });
  };
}
const selectedDay = days.slice(14).indexOf(q.get("inspect"));
$("point").value = String(selectedDay < 0 ? 13 : selectedDay);
$("point").oninput = () => {
  chart();
  url();
};
window.addEventListener("resize", () => {
  if (total && view === "month") chart();
});
function breakdown() {
  const paid = total.cases
    .filter((x) => x.ask)
    .map((x) => ({ ...x, relative: BigInt(x.net) - BigInt(x.free) }));
  $("breakdown").hidden = !paid.length;
  if (!paid.length) return;
  const a = paid.filter((x) => x.relative > 0n).length;
  const b = paid.filter((x) => x.relative < 0n).length;
  const counts = [a, paid.length - a - b, b];
  put(
    "distLabel",
    t(
      `구매 ${paid.length}건 · 무료 기록과 비교`,
      `${paid.length} purchases vs free history`,
      `購入${paid.length}回・無料記録との比較`,
    ),
  );
  $("parts").replaceChildren(
    ...counts.map((count, i) => {
      const label = document.createElement("span");
      label.textContent = t(
        ["이득", "같음", "손해"][i] + " " + count + "건",
        count + " " + ["better", "equal", "worse"][i],
        ["得", "同額", "損"][i] + count + "回",
      );
      $("track").children[i].style.flex = String(count);
      return label;
    }),
  );
  for (const id of ["largest", "smallest"]) {
    const best = id === "largest";
    const entry = paid.reduce((x, z) =>
      (best ? z.relative > x.relative : z.relative < x.relative) ? z : x,
    );
    const btn = $(id);
    btn.hidden = best ? !a : !b;
    const first = best
      ? t("최대 이득", "Best", "最大の得")
      : t("최대 손해", "Worst", "最大の損");
    const v = amount(entry.relative);
    btn.innerHTML = `<span>${first}</span><b>${v} ↗</b>`;
    announce(
      id,
      first +
        " " +
        v +
        " MOC · " +
        dayText(entry.date) +
        " " +
        clock(entry.slot),
    );
    btn.onclick = () => {
      $("point").value = days.indexOf(entry.date) - 14;
      inspectSlot = entry.slot;
      chart();
      url();
      const box = $("inspector").getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight)
        $("inspector").scrollIntoView({ block: "center", behavior: "instant" });
      $("inspectHour").focus({ preventScroll: true });
    };
  }
}
function month() {
  const n = sum(),
    names = strategies(),
    policy = ["always", "free", "adaptive"];
  $("point").setAttribute(
    "aria-label",
    t("집계 날짜", "Comparison date", "集計日"),
  );
  put(
    "compNote",
    t(
      `무료 기록은 지난 7일간 같은 판매 시각에 더 붐빈 곳을 고릅니다. 선택 구매는 최근 7일간 요약료를 내고도 이득이었을 때만 삽니다.`,
      `Free history picks the higher seven-day average at the selling hour. Selective buying pays only when the paid rule beat that baseline over the last seven days.`,
      `販売時刻の過去7日平均は無料。直近7日間で有料情報が無料記録より有利だったときだけ買う方法と比べます。`,
    ),
  );
  const nums = policy.map((k) => Number(n[k])),
    highest = Math.max(...nums);
  const counts = [n.total * Number(total.payable), 0, n.bought];
  $("ranking").innerHTML = names
    .map(
      (word, j) =>
        `<div class="candidate ${nums[j] === highest ? "best" : ""}"><div><strong>${word}</strong><span>${t(`${n.total}번 중 ${counts[j]}번 구매`, `${counts[j]} of ${n.total} paid`, `${n.total}回中${counts[j]}回購入`)}</span></div><b>${amount(n[policy[j]])}</b></div>`,
    )
    .join("");
  const diff = amount(BigInt(n.adaptive) - BigInt(n.free));
  put(
    "winner",
    t(
      `선택 구매와 무료 기록의 차이 · ${diff} MOC`,
      `Selective vs free · ${diff} MOC`,
      `選別購入と無料記録の差 · ${diff} MOC`,
    ),
  );
  breakdown();
  const base = "AB"[c.base];
  put(
    "calendarNote",
    (!total.payable
      ? t(
          "요청액이 한도를 넘어 매번 거절됩니다. ",
          "All quotes exceed the cap. ",
          "料金が上限を超えるため毎回拒否されます。",
        )
      : "") +
      t(
        `${base}에 계속 머무는 경우와 비교한 값입니다. 1~14일은 준비 기간입니다. 서로 다른 시간대의 주문은 각각 독립된 모의 실험입니다.`,
        `Compared with always using ${base}. Feb 1–14 seed the rules. Each hour is a separate simulated purchase.`,
        `${base}固定との差額です。1〜14日は準備期間で、各時間を独立した取引として試算します。`,
      ),
  );
  $("csv").onclick = () => saveFile("melbourne-strategies.csv", exportMonth(c));
  chart();
}
function ledger() {
  const { decision: d } = receipt,
    labels = events();
  put(
    "flowNote",
    t(
      `${dayText(c.date)} ${clock(c.slot)} · 주문부터 경과한 시간 · 모의 MOC`,
      `${dayText(c.date)} ${clock(c.slot)} · Seconds from quote · Simulated MOC`,
      `${dayText(c.date)} ${clock(c.slot)} · 依頼からの秒数 · 模擬MOC`,
    ),
  );
  $("events").innerHTML =
    d.steps
      .map(
        (x) =>
          `<section class="event"><div><b>${labels[x.code]}</b><small>+${x.at} s</small></div><p>${t("보류", "Held", "保留")} ${x.held} · ${t("지급", "Paid", "支払い")} ${x.spent} · ${t("잔여", "Available", "残り")} ${x.available}</p></section>`,
      )
      .join("") || `<p>${labels.skip}</p>`;
  put("proof", d.envelope.jobs[0].evidence.digest);
  put(
    "report",
    d.received
      ? JSON.stringify(JSON.parse(d.received), null, 2)
      : t("수신 내역 없음", "No delivery", "受信なし"),
  );
  const id = "cart-" + d.date + "-" + pad(c.slot + 8);
  $("receipt").onclick = () =>
    saveFile(id + ".json", d.journal, "application/json");
  $("rule").onclick = () =>
    saveFile(
      id + "-policy.json",
      JSON.stringify(d.envelope, null, 2),
      "application/json",
    );
  $("again").onclick = () => go(0);
  put("feedback", "");
  $("readReceipt").value = "";
  $("readReceipt").onchange = async () => {
    const f = $("readReceipt").files?.[0];
    if (!f) return;
    let same = false,
      valid = false;
    try {
      if (f.size <= maxLogBytes) {
        const raw = await f.text();
        if (!raw.trim()) return;
        valid = verify(d.envelope, raw).ok;
        same = valid && JSON.stringify(JSON.parse(raw)) === d.journal;
      }
    } catch {}
    if (receipt.decision !== d || f !== $("readReceipt").files?.[0]) return;
    put(
      "feedback",
      same
        ? t(
            "현재 예시와 모든 단계가 일치합니다.",
            "Every step matches this example.",
            "この例の全段階と一致。",
          )
        : valid
          ? t(
              "구매 규칙에는 맞지만 현재 예시와 다른 거래입니다.",
              "Valid under this policy, but different from this example.",
              "条件に合いますが、この例とは異なる取引です。",
            )
          : t(
              "현재 구매 규칙으로 재현할 수 없습니다.",
              "This record did not replay under the current policy.",
              "現在の購入条件では再現できません。",
            ),
    );
  };
}

function source() {
  const rows = [
    [
      t("관측한 것", "Observations", "観測値"),
      t(
        "멜버른시의 2025년 2월 보행자 집계를 사용합니다. 현지 시각 08~21시의 두 지점, 28일간 총 784개 수치입니다. 3D 모형은 두 장소를 나란히 놓은 그림입니다. 실제 거리와 사람의 동선은 재현하지 않습니다.",
        "City of Melbourne, February 2025. Two sites, 14 local hours from 08:00 through 21:00, 28 days, 784 counts. The sites are placed side by side. Actual distances and individual paths are unknown.",
        "メルボルン市の2025年2月の歩行者記録。2地点、現地8〜21時の14時間、28日分の784件です。2地点を並べた模式図で、実際の距離や個人の軌跡は再現しません。",
      ),
    ],
    [
      t("판단 시점", "Decision time", "判断の時点"),
      t(
        "13시 기록은 14시에 끝납니다. 집계 직후 요약을 사고 바로 영업할 수 있다고 가정합니다. 실제 데이터 게시 지연과 매대 이동 시간은 모릅니다. 통행 횟수가 같으면 A를 고릅니다.",
        "The 13:00 count finishes at 14:00. Instant publication and setup are assumptions. The real publication delay and setup time are unknown. Ties go to A.",
        "13時台の集計は14時に確定。すぐに取得して出店できると仮定します。実際の公開や移動にかかる時間は不明です。同数ならAです。",
      ),
    ],
    [
      t("계산과 비교", "Scoring", "計算"),
      t(
        "선택한 비율을 판매 시간 통행량에 곱하고 소수점 이하는 버립니다. 기본 위치와 판매량 차이에 0.100 MOC를 곱한 뒤 요약료를 뺍니다. 이익과 비용은 가정이며 토큰 시세와 무관합니다.",
        "Multiply the later count by the chosen sales rate and round down. Take the difference in sales vs the default site, multiply by 0.100 MOC and subtract the fee. No exchange rate or actual sales enter the model.",
        "販売時の通行数に販売率を掛けて端数を切り捨てます。基本の場所との販売数の差に0.100 MOCを掛け、料金を引きます。実際の売上や相場は使いません。",
      ),
    ],
    [
      t("전략 검증", "Strategy comparison", "作戦の検証"),
      t(
        "처음 7일로 평균을 구하고, 그다음 7일은 무료와 유료를 비교합니다. 15일부터 각 판매 시각에 앞선 7일만 보고 유료의 누적 순효과가 무료보다 클 때만 구매합니다. 과거 자료는 다음 날 무료로 볼 수 있다고 가정합니다. 장기 성과를 보장하지 않습니다.",
        "Seven days seed a rolling average, then seven days provide paired outcomes. From the 15th, compare paid vs free net value at the same hour using the prior seven days only. Assume all previous days are available for free. A short window cannot predict future gains.",
        "7日間の平均から始め、次の7日間で有料と無料を比較。15日以降は同じ時刻の直前7日間で有料の純効果が上回ったときだけ購入します。過去の記録は翌日無料と仮定。将来の利益は保証されません。",
      ),
    ],
    [
      t("거래 검산", "Receipt replay", "明細の検算"),
      t(
        "별도로 정한 주문 상한과 내용 요약값으로 영수증을 검산합니다. 일치하더라도 공급자의 신원이나 데이터의 진위를 증명하지는 않습니다. 모든 거래는 브라우저 안에서만 진행합니다.",
        "The SDK replays the policy and approved content digest locally. Matching entries cannot prove identity, source authenticity or a real payment. No wallet is connected.",
        "SDKは購入条件と事前に承認したダイジェストで照合します。一致しても本人確認や出典の真正性、実際の支払いは証明しません。処理は端末内のみです。",
      ),
    ],
  ];
  $("method").innerHTML = rows
    .map(([key, note]) => `<h3>${key}</h3><p>${note}</p>`)
    .join("");
}
function paint() {
  if (!receipt) return;
  for (const [i, k] of ["session", "comparison", "ledger"].entries())
    $(k).hidden = pages[i] !== view;
  for (const k of pages) pressed($(k), k === view);
  timeOptions();
  if (view === "one") main();
  if (view === "month") month();
  if (view === "log") ledger();
  if (!$("cart").hidden)
    $("cart").href =
      "melbourne.html" +
      args() +
      "&date=" +
      c.date +
      "&slot=" +
      c.slot +
      "&lag=" +
      c.lag +
      "&rate=" +
      c.rate +
      cartSuffix(q);
  if (cartSuffix(q) && !document.body.hasAttribute("data-moc-kit")) {
    $("navGuide").href =
      "guide.html" +
      args() +
      "&story=cart-melbourne&side=" +
      (q.get("side") === "1" ? 1 : 0) +
      "&at=" +
      c.slot +
      tripSuffix(q);
    if (tripSuffix(q)) put("navGuide", t("도시 미션", "Trip", "旅へ"));
  }
  if (!$("relatedMoc").hidden) $("relatedMoc").href = "moc-fair.html" + args();
  visibility();
  url();
}
function render() {
  chrome("navMel", render);
  if (document.body.hasAttribute("data-moc-kit")) {
    const local = {
      navGuide: ["index", "MOC"],
      navHome: ["moc", "AI"],
      navReach: ["moc-refresh", t("구독", "Repeat", "再購入")],
      navCounts: ["moc-explore", t("사례", "Examples", "事例")],
      navMel: ["moc-cart", t("멜버른", "Melbourne", "メルボルン")],
    };
    for (const [id, [name, title]] of Object.entries(local)) {
      put(id, title);
      $(id).href = name + ".html" + args();
    }
    $("navMel").href = "moc-cart.html" + args() + "&date=" + c.date;
  }
  for (const [key, value] of Object.entries(copy())) put(key, value);
  announce("date", copy().dateTitle);
  announce(
    "model",
    t(
      "두 매대 · 드래그나 방향키로 회전, 0으로 초기화",
      "Two sites · Drag or use arrows to rotate, 0 to reset",
      "屋台 · ドラッグまたは矢印で回転、0でリセット",
    ),
  );
  announce("in", t("확대", "Zoom in", "拡大"));
  announce("out", t("축소", "Zoom out", "縮小"));
  announce("reset", t("처음 각도로", "Reset view", "初期位置"));
  announce("studyNav", t("보기", "View", "表示"));
  announce("dismiss", t("닫기", "Close", "閉じる"));
  document.title = $("title").textContent + " · Parallel Cities";
  source();
  controls();
  paint();
}
async function update() {
  const version = ++rev,
    snapshot = { ...c };
  $("session").setAttribute("aria-busy", "true");
  put("notice", "");
  try {
    const result = await replay(snapshot);
    if (version !== rev) return;
    receipt = result;
    total = audit(snapshot);
    render();
  } catch (e) {
    if (version === rev) {
      for (const k of ["session", "comparison", "ledger"]) $(k).hidden = true;
      receipt = null;
      put(
        "notice",
        t(
          "거래를 재현하지 못했습니다. 로컬 서버나 최신 브라우저에서 다시 시도하세요.",
          "Could not replay the trade. Try a recent browser or a local server.",
          "明細を再現できません。新しいブラウザまたはローカルサーバーでお試しください。",
        ),
      );
      console.error(e);
    }
  } finally {
    if (version === rev) $("session").removeAttribute("aria-busy");
  }
}
$("rules").onclick = showDialog;
$("adjust").onclick = () => {
  folded = !folded;
  controls();
};
render();
update();
