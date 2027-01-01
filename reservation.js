import {
  simulate,
  byResource,
  rewardLog,
  schedule,
  restore,
} from "./reservation-model.js";
import { languageMenu, lang, tr } from "./site.js";
const $ = (id) => document.getElementById(id);
const delivery =
  new URLSearchParams(location.search).get("case") === "delivery";
const defaults = {
  a: 100,
  b: 100,
  tie: "A",
  delay: delivery ? 1100 : 450,
  notice: delivery ? "duplicate" : "ok",
  retry: true,
  separate: false,
};
// Carry the race into the payment scenario without changing its notice preset.
const params = new URLSearchParams(location.search);
const race = { a: 100, b: 100, tie: "A", retry: true, separate: false };
for (const k of ["a", "b"]) {
  const s = params.get(k);
  if (/^\d{1,3}$/.test(s) && +s <= 600 && +s % 10 === 0) race[k] = +s;
}
if (params.get("tie") === "B") race.tie = "B";
if (params.get("retry") === "0") race.retry = false;
if (params.get("separate") === "1") race.separate = true;
let config = { ...defaults, ...race },
  logs,
  steps,
  index,
  timer;
const names = {
  mismatch: ["충전소 불일치", "Wrong station", "充電所が不一致"],
  request: ["예약 요청", "Request", "予約要求"],
  retry: ["02번 재시도", "Retry at 02", "02で再試行"],
  busy: ["자리 없음", "Busy", "満席"],
  hold: ["임시 보류", "Held", "仮押さえ"],
  verified: ["충전소 확인", "Station verified", "充電所が確認"],
  issued: ["발권 완료", "Ticket issued", "発券済み"],
  expired: ["보류 만료", "Hold expired", "期限切れ"],
  late: ["늦은 통지 거절", "Late notice rejected", "遅延通知を拒否"],
  ignored: ["중복 무시", "Duplicate ignored", "重複を無視"],
  extra: ["중복 차감", "Extra debit", "二重引き落とし"],
  refund: ["1점 환불", "1 credit refunded", "1点返金"],
  failed: ["결제 실패", "Payment failed", "決済失敗"],
};
const say = (k) => tr(...names[k]);
const titles = () => [
  tr("선결제", "Pay first", "先払い"),
  tr("자리 먼저 확보", "Hold first", "先に確保"),
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.toggle(
  "dark",
  params.get("theme") === "dark" ||
    (params.get("theme") !== "light" &&
      matchMedia("(prefers-color-scheme: dark)").matches),
);
function routeTheme() {
  const scheme = document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
  const parent = new URLSearchParams({ lang, theme: scheme });
  $("cost").href = "agent.html?" + parent;
  $("trust").href = "agent.html?" + parent + "&view=trust";
  for (const k of ["conflict", "delivery"]) {
    const q = new URLSearchParams({ lang, theme: scheme, case: k });
    if ((k === "delivery") !== delivery) {
      for (const field of Object.keys(race)) {
        if (config[field] !== defaults[field])
          q.set(
            field,
            field === "retry"
              ? "0"
              : field === "separate"
                ? "1"
                : config[field],
          );
      }
    }
    $(k).href = "?" + q;
  }
}
function theme() {
  routeTheme();
  $("theme").textContent = document.documentElement.classList.contains("dark")
    ? tr("☀ 낮", "☀ Light", "☀ 昼")
    : tr("☾ 밤", "☾ Dark", "☾ 夜");
}
$("theme").onclick = () => {
  document.documentElement.classList.toggle("dark");
  theme();
};
function page() {
  theme();
  $("cost").textContent = tr("지출 검증", "Spending", "支出の検証");
  $("trust").textContent = tr("평판 비교", "Track records", "実績の比較");
  $("conflict").textContent = tr("예약 경쟁", "Booking", "予約競合");
  $("delivery").textContent = tr("결제 지연", "Settlement", "通知遅延");
  $("home").href = "earth.html?lang=" + lang;
  $(delivery ? "delivery" : "conflict").setAttribute("aria-current", "page");
  const text = {
    title: delivery
      ? tr(
          "결제는 됐는데, 이용권은 왜 없을까?",
          "Paid, but no ticket?",
          "支払ったのに利用券がない？",
        )
      : tr(
          "마지막 충전 자리, 누가 먼저 쓸까?",
          "Who gets the last charging slot?",
          "最後の充電枠は誰のもの？",
        ),
    settings: tr(
      "모의실험 조건",
      "Simulation controls",
      "シミュレーション条件",
    ),
    reset: tr("처음 조건으로", "Reset inputs", "初期条件に戻す"),
    result: tr(
      "최종 정산 · 가상 포인트",
      "Final balance · test credits",
      "最終精算・仮想ポイント",
    ),
    open: tr("기록 열기", "Open JSON", "記録を開く"),
    auditTitle: delivery
      ? tr("결제와 발권 기록", "Payment and ticket log", "決済と発券の記録")
      : tr("자리별 처리 시간표", "Slot schedule", "予約枠別の処理時間"),
    export: tr("기록 저장 JSON", "Export JSON", "記録を保存 JSON"),
    again: tr("다시 재생", "Replay", "再生し直す"),
    method: tr(
      "어떤 규칙으로 비교하나요?",
      "How the comparison works",
      "比較の仕組み",
    ),
    rules: tr(
      "두 방식 모두 마지막 배정은 한 번만 합니다. 선결제는 빈자리를 확인하고 120ms 뒤에 차감과 보류를 시도합니다. 그동안 다른 요청이 들어오면 결제 후 자리를 놓칠 수 있습니다. 보호 방식은 확인과 보류를 한 번에 처리하고 중복 통지를 무시합니다. 보류 후 1,000ms에 만료가 통지보다 우선합니다. 보호 방식은 만료 때, 선결제는 늦은 통지 때 환불을 요청합니다. 환불은 80ms 뒤에 끝납니다. 만석일 때만 200ms 뒤에 02번으로 한 번 재시도합니다. 중복 통지는 50ms 뒤에 옵니다.",
      "Both modes enforce one assignment per slot. Pay first waits 120 ms between checking availability and attempting debit and hold. A rival can intervene. Hold first reserves atomically and ignores duplicate notices. Expiry wins at exactly 1,000 ms after a hold. Refunds start at expiry with protection, or on late notice without it, and take 80 ms. Only a busy slot triggers one retry at 02 after 200 ms. Duplicate notices follow after 50 ms.",
      "どちらも各枠の割り当ては一度だけです。先払いでは空き確認から引き落としと確保まで120msあり、競合が起こり得ます。先に確保すると空き確認と確保を同時に行い、重複通知を無視します。確保から1,000msちょうどでは失効を優先します。返金は保護ありなら失効時、先払いなら遅延通知時に開始し、80ms後に完了します。満席時のみ200ms後に02で一度再試行します。重複通知は50ms後です。",
    ),
    limit: tr(
      "가상 충전소와 합성 기록입니다. 1회에 1점을 가정하며 실제 결제·발권이나 블록체인 성능 측정은 하지 않습니다.",
      "Synthetic charging sites and events. One credit per booking. No real payments, tickets or blockchain benchmarks.",
      "仮想の充電所と合成データです。1回1点とし、実際の決済・発券やブロックチェーンの性能測定は行いません。",
    ),
  };
  text.rules +=
    " " +
    tr(
      "시간표의 대기는 요청부터 발권·거절·만료까지입니다. 재시도 전 200ms와 환불 대기는 제외합니다. 전체 사건을 시간순으로 처리한 결과와 각 자리의 점유 시간만 따로 계산한 결과를 대조합니다. 두 요청과 한 번의 재시도에 한정한 실험입니다.",
      "Each wait runs from request to ticket, rejection or expiry. It excludes the 200 ms retry gap and refund time. We compare the global event queue with independent slot calendars for two requests and one possible retry.",
      "待ち時間は要求から発券・拒否・失効までです。再試行前の200msと返金待ちは含みません。全イベントの順次処理と枠別の占有期間から求めた結果を照合します。要求2件、再試行は1回までです。",
    );
  for (const [id, s] of Object.entries(text)) $(id).textContent = s;
  document.title = text.title + " · Parallel Cities";
  for (const [id, label] of Object.entries({
    prev: tr("이전 사건", "Previous event", "前のイベント"),
    next: tr("다음 사건", "Next event", "次のイベント"),
    seek: tr("사건 순서", "Event sequence", "イベント順"),
  }))
    $(id).setAttribute("aria-label", label);
  const fields = {
    b: [tr("B 도착", "B arrival", "B 到着"), 600],
    a: [tr("A 도착", "A arrival", "A 到着"), 600],
    tie: [
      tr("동시 도착 시 우선", "Tie priority", "同時到着時の優先"),
      { A: "A", B: "B" },
    ],
    retry: [tr("만석이면 02번 시도", "Retry at 02 if busy", "満席なら02へ")],
    delay: [tr("통지 지연", "Notice delay", "通知の遅れ"), 2000],
    notice: [
      tr("결제 결과 통지", "Payment notice", "決済通知"),
      {
        ok: tr("한 번", "Once", "1回"),
        duplicate: tr("중복", "Duplicate", "重複"),
        failed: tr("결제 실패", "Failed", "決済失敗"),
        mismatch: tr("다른 충전소", "Wrong station", "別の充電所"),
      },
    ],
  };
  $("fields").replaceChildren();
  for (const key of delivery
    ? ["delay", "notice", "b", "a", "tie", "retry"]
    : Object.keys(fields)) {
    const [caption, spec] = fields[key],
      label = document.createElement("label");
    const input = document.createElement(
      typeof spec === "object" ? "select" : "input",
    );
    input.id = key;
    input.setAttribute("aria-label", caption);
    const out = document.createElement("output");
    label.append(caption, out, input);
    if (!spec) {
      input.type = "checkbox";
      input.checked = config[key];
      label.prepend(input);
    } else if (typeof spec === "number") {
      input.type = "range";
      input.max = spec;
      input.step = 10;
      input.value = config[key];
    } else
      for (const [id, s] of Object.entries(spec))
        input.add(new Option(s, id, false, id === config[key]));
    function show() {
      if (input.type === "range") {
        out.value = input.value + " ms";
        input.setAttribute("aria-valuetext", out.value);
      }
    }
    show();
    input.oninput = () => {
      config[key] = !spec
        ? input.checked
        : input.type === "range"
          ? +input.value
          : input.value;
      show();
      compute();
    };
    $("fields").append(label);
  }
  quickChoices();
  compute();
}
function scene(i) {
  const slots = [0, 1]
    .map((k) => {
      const x = 112 + k * 170;
      return `<g transform="translate(${x} 97)">
      <path d="M-70 12 0 -25 70 12 0 50Z" fill="#283f63" stroke="#7289a8" stroke-width="2"/>
      <path d="M-54 12 0 -16 54 12 0 41Z" id="bay${i}${k}" stroke="#91adcf" stroke-width="2"/>
      <g transform="translate(-12 -35)"><path d="M0 0h23v46H0z" fill="#daeaff"/><path d="M23 0l7 4v45l-7-3" fill="#7894be"/>
      <path d="M4 6h15v20H4z" fill="#112948"/><path d="M13 8l-6 9h5l-2 7 7-10h-5Z" fill="#82ffdb"/>
      <path d="M30 12q12 5 9 24t-10 0" stroke="#c7e3ff" stroke-width="3" fill="none"/></g>
      <text y="-47" fill="#ddecff" font-size="20">0${k + 1}</text><text y="33" id="owner${i}${k}" font-size="19" fill="white"></text></g>`;
    })
    .join("");
  return `<article><h2>${titles()[i]}</h2><svg viewBox="0 0 400 260" role="img" aria-label="${titles()[i]}">
    <defs><pattern id="grid${i}" width="60" height="32" patternUnits="userSpaceOnUse"><path d="M0 16 30 0 60 16 30 32Z" fill="none" stroke="#33496b"/></pattern>
    <linearGradient id="sky${i}" x2="0" y2="1"><stop stop-color="#19375b"/><stop offset="1" stop-color="#0a1730"/></linearGradient></defs>
    <rect width="400" height="260" fill="url(#sky${i})"/><rect width="400" height="260" fill="url(#grid${i})"/>
    <g text-anchor="middle" font-weight="800">${slots}
    <text id="signal${i}" y="165" font-size="29" fill="#ffe38b"></text>
    ${["A", "B"]
      .map(
        (
          id,
          j,
        ) => `<path id="route${i}${id}" fill="none" stroke="${j ? "#ffb663" : "#6cffe1"}" stroke-width="4" class="route" stroke-dasharray="7 5"/>
    <g transform="translate(${90 + j * 220} 204)">
    <ellipse cy="11" rx="45" ry="17" fill="#050e20"/>
    <path d="M-38 4v-12l18-9 18-15h21l19 21v17l-21 10h-32Z" fill="${j ? "#ffb663" : "#6cffe1"}"/>
    <path d="M-16-16 0-29h17l12 15-22 6Z" fill="#243956"/><path d="M-37-6l25 10v12l-25-11" fill="#fff" opacity=".6"/>
    <circle cx="22" cy="10" r="8" fill="#101d38"/><circle cx="-5" cy="14" r="8" fill="#101d38"/>
    <text y="44" fill="white" font-size="24">${id}</text></g>`,
      )
      .join("")}</g></svg><p id="state${i}"></p></article>`;
}
document.body.classList.toggle("delivery", delivery);
$("worlds").innerHTML = delivery
  ? channel(0) + channel(1)
  : scene(0) + scene(1);
function compute() {
  pause();
  $("fileStatus").textContent = "";
  for (const button of $("quick").children) {
    const chosen = Object.entries(JSON.parse(button.dataset.values)).every(
      ([key, value]) => config[key] === value,
    );
    button.setAttribute("aria-pressed", String(chosen));
  }
  $("intro").textContent = delivery
    ? tr(
        "보류 후 1초가 되면 발권이 거절됩니다. 통지 시점을 바꿔 보세요.",
        "Holds expire at 1 second. Try a notice on either side of the cutoff.",
        "確保の期限は1秒です。通知時刻を変えて比較しましょう。",
      )
    : tr(
        "두 요청이 같은 자리를 놓고 경쟁할 때와 아닐 때를 비교하세요.",
        "Compare competing requests with independent bookings.",
        "同じ枠と別の枠で予約を比較します。",
      );
  routeTheme();
  $("intro").prepend(tr("모의실험 · ", "Simulation · ", "模擬実験 · "));
  logs = [false, true].map((guarded) => simulate(config, guarded));
  const times = [
    ...new Set(logs.flatMap((log) => log.map((e) => e.time))),
  ].sort((a, b) => a - b);
  const pos = [-1, -1];
  steps = [];
  for (const time of times) {
    while (logs.some((log, i) => log[pos[i] + 1]?.time === time)) {
      const changed = logs.map((log, i) =>
        log[pos[i] + 1]?.time === time ? log[++pos[i]] : null,
      );
      steps.push({ time, changed, points: logs.map((log, i) => log[pos[i]]) });
    }
  }
  $("seek").max = steps.length - 1;
  $("marks").innerHTML = steps
    .map((s, k) => `<i style="left:${(100 * k) / (steps.length - 1)}%"></i>`)
    .join("");
  $("end").textContent = tr("종료 ", "End ", "終了 ") + times.at(-1) + " ms";
  $("summary").replaceChildren();
  logs.forEach((log, i) => {
    const box = document.createElement("div"),
      title = document.createElement("b");
    title.textContent = titles()[i];
    box.append(title);
    const agents = log.at(-1).agents;
    for (const [id, s] of Object.entries(agents)) {
      const row = document.createElement("div");
      row.textContent =
        id +
        " · " +
        (s.ticket === null
          ? tr("미발권", "No ticket", "未発券")
          : "✓ 0" + (s.ticket + 1));
      box.append(row);
    }
    const sum = (k) => agents.A[k] + agents.B[k];
    box.append(
      tr("차감 ", "Debits ", "引落 ") +
        sum("paid") +
        " · " +
        tr("환불 ", "Refunds ", "返金 ") +
        sum("refunded"),
    );
    const balance = document.createElement("b");
    balance.textContent =
      tr("최종 차감 ", "Net debit ", "差引 ") +
      (sum("paid") - sum("refunded")) +
      tr("점", " cr", "点");
    box.append(balance);
    $("summary").append(box);
    $("worlds").querySelectorAll("h2")[i].textContent = titles()[i];
    $("worlds")
      .querySelectorAll("svg")
      [i].setAttribute("aria-label", titles()[i]);
  });
  audit();
  const gift = rewardLog(config);
  const issued = gift[0] === "issue";
  $("rewardTitle").textContent = issued
    ? tr(
        "A 발권 완료 · 행사 체험권 사용 가능",
        "A has a ticket · event pass available",
        "Aは発券済み・体験チケットを利用可能",
      )
    : tr(
        "A 미발권 · 체험권 없음",
        "No ticket for A · no event pass",
        "Aは未発券・体験チケットなし",
      );
  $("rewardNote").textContent = tr(
    "자리부터 확보한 경우의 최종 결과입니다. 행사 A에서 체험권을 제시하고 두 번 써 보세요. 발급·제시 동작만 전달하며, 결제나 신원 정보는 담지 않습니다.",
    "Use the final hold-first result. Present the sample pass at event A and try redeeming twice. Only the issue and presentation steps can be shared. No identity or payment details.",
    "先に場所を確保した場合の最終結果です。会場Aで体験チケットを提示し、2回使ってみましょう。発行・提示の操作のみを渡し、本人や決済の情報は含めません。",
  );
  $("rewardLink").textContent = tr(
    "체험권 확인 →",
    "Try the pass →",
    "体験券を確認 →",
  );
  $("rewardLink").href =
    "https://mosslandopendevs.github.io/voting-lab/evidence.html?case=pass&ticket=" +
    (issued ? "issued" : "missing") +
    "#" +
    lang;
  $("rewardSave").textContent = tr(
    "전달용 JSON",
    "Save pass JSON",
    "連携用JSON",
  );
  $("rewardSave").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(gift)], { type: "application/json" }),
    );
    link.download = "pass.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const refunds = logs.map(
    (log) => log.filter((e) => e.state === "refund").length,
  );
  const avoided = refunds[0] - refunds[1];
  const winner = logs[1].find((e) => e.state === "hold").id;
  $("insight").textContent =
    (delivery
      ? config.notice === "failed"
        ? tr(
            "결제 실패로 발권되지 않습니다.",
            "Failed payments cannot issue a ticket.",
            "決済失敗のため発券されません。",
          )
        : config.delay >= 1000
          ? tr(
              "통지보다 보류가 먼저 만료됩니다.",
              "The hold expires before confirmation.",
              "通知の前に仮押さえが失効します。",
            )
          : config.notice === "mismatch"
            ? tr(
                "충전소 번호가 달라 발권하지 않습니다.",
                "Station mismatch blocks issuance.",
                "充電所番号が違うため発券しません。",
              )
            : tr(
                "기한 안에 통지가 도착합니다.",
                "Confirmation arrives in time.",
                "期限内に通知が届きます。",
              )
      : config.separate
        ? tr(
            "다른 자리라 충돌이 없습니다.",
            "Different slots, no conflict.",
            "別々の枠なので競合しません。",
          )
        : tr(
            winner + "의 요청이 01번을 먼저 확보합니다.",
            winner + " holds 01 first.",
            winner + "が01を先に確保。",
          )) +
    " " +
    (avoided > 0
      ? tr(
          "보호 규칙으로 환불 " + avoided + "건을 피합니다.",
          avoided + " fewer refunds with safeguards.",
          "保護により返金が" + avoided + "件減ります。",
        )
      : tr(
          "두 방식의 환불 건수는 같습니다.",
          "Both have the same refund count.",
          "返金件数は同じです。",
        ));
  const focus = delivery
    ? config.notice === "failed"
      ? "failed"
      : config.notice === "duplicate"
        ? "extra"
        : config.delay >= 1000
          ? "late"
          : config.notice === "mismatch"
            ? "mismatch"
            : "issued"
    : "busy";
  const target = steps.findIndex((s) => s.changed[0]?.state === focus);
  const jumps = $("jumps");
  jumps.replaceChildren();
  for (const [label, states] of [
    [tr("충돌", "Conflict", "競合"), ["busy"]],
    [tr("통지", "Notice", "通知"), ["verified", "late", "failed", "mismatch"]],
    [tr("만료", "Expiry", "失効"), ["expired"]],
    [tr("환불", "Refund", "返金"), ["refund"]],
    [tr("발권", "Ticket", "発券"), ["issued"]],
  ]) {
    const step =
      states[0] === "busy"
        ? steps.findIndex((s) => s.changed[0]?.state === "busy")
        : steps.findIndex((s) =>
            s.changed.some((e) => states.includes(e?.state)),
          );
    const button = document.createElement("button");
    button.textContent = label;
    button.disabled = step < 0;
    button.onclick = () => {
      pause();
      draw(step);
    };
    jumps.append(button);
  }
  draw(target < 0 ? steps.length - 1 : target);
}
function draw(k, focusId) {
  index = Math.min(steps.length - 1, Math.max(0, k));
  const { time, points, changed } = steps[index];
  $("clock").textContent = time + " ms";
  $("position").textContent =
    tr("사건 ", "Event ", "イベント ") + (index + 1) + " / " + steps.length;
  Array.from($("marks").children).forEach((el, i) =>
    el.classList.toggle("past", i <= index),
  );
  $("seek").value = index;
  const events = [];
  const focus = focusId ?? changed.find(Boolean).id;
  points.forEach((e, i) => {
    if (delivery) {
      const until = logs[i].indexOf(e);
      e = logs[i].slice(0, until + 1).findLast((r) => r.id === focus);
      if (changed[i]?.id !== focus)
        changed[i] &&
          events.push(
            titles()[i] + " · " + changed[i].id + " · " + say(changed[i].state),
          );
    }
    const desc = e
      ? e.id +
        " → 0" +
        (e.port + 1) +
        (e.state === "mismatch" ? " ≠ 0" + (e.destination + 1) : "") +
        " · " +
        say(e.state)
      : "—";
    if (changed[i] === e) events.push(titles()[i] + " · " + desc);
    if (delivery) {
      drawChannel(i, e, desc, focus);
      return;
    }
    for (const port of [0, 1]) {
      const id = e?.ports[port],
        ticket = id && e.agents[id].ticket === port;
      $("bay" + i + port).setAttribute(
        "fill",
        id ? (ticket ? "#117362" : "#805321") : "#1a304c",
      );
      $("owner" + i + port).textContent = id
        ? id + (ticket ? " ✓" : " …")
        : "—";
    }
    const details = [];
    for (const [j, id] of ["A", "B"].entries()) {
      const s = e?.agents[id];
      const port = s?.ticket ?? s?.hold;
      $("route" + i + id).setAttribute(
        "d",
        port == null ? "" : `M${90 + 220 * j} 171 L${112 + 170 * port} 147`,
      );
      details.push(id + " " + (s ? s.paid - s.refunded : 0));
    }
    const state = $("state" + i);
    state.replaceChildren(
      desc,
      document.createElement("br"),
      tr("순차감 ", "Net ", "差引 ") + details.join(" / "),
    );
    const svg = state.previousElementSibling;
    svg.setAttribute(
      "aria-label",
      titles()[i] +
        " · " +
        desc +
        " · " +
        [0, 1]
          .map((k) => "0" + (k + 1) + " " + $("owner" + i + k).textContent)
          .join(" · "),
    );
    const sign = $("signal" + i);
    sign.textContent = e
      ? ({
          busy: "×",
          extra: "−1",
          refund: "+1",
          expired: "×",
          failed: "×",
          mismatch: "×",
          ignored: "=",
          issued: "✓",
          late: "×",
        }[e.state] ?? "")
      : "";
    sign.setAttribute("x", e?.id === "A" ? 41 : 361);
  });
  document
    .querySelectorAll("#auditContent button")
    .forEach((b) =>
      b.setAttribute("aria-current", String(+b.dataset.step === index)),
    );
  $("action").textContent = events.join("  |  ");
  if (
    changed[0]?.state === "busy" &&
    changed[0].type === "commit" &&
    config.notice !== "failed"
  )
    $("action").textContent = tr(
      "선결제에서 " +
        changed[0].id +
        "의 1점이 빠졌지만 자리를 얻지 못했습니다. 80ms 후 환불됩니다.",
      changed[0].id + " paid 1 credit but lost the slot. Refund in 80 ms.",
      "先払いでは" +
        changed[0].id +
        "が1点を支払っても確保できず、80ms後に返金されます。",
    );
  $("seek").setAttribute(
    "aria-valuetext",
    time + " ms · " + $("action").textContent,
  );
  $("prev").disabled = index === 0;
  $("next").disabled = index === steps.length - 1;
}
function pause() {
  clearInterval(timer);
  timer = null;
  document.body.classList.remove("playing");
  $("play").textContent = tr("▶ 재생", "▶ Play", "▶ 再生");
}
function play() {
  if (timer) {
    pause();
    return;
  }
  if (index === steps.length - 1) draw(0);
  document.body.classList.add("playing");
  $("play").textContent = tr("Ⅱ 정지", "Ⅱ Pause", "Ⅱ 停止");
  timer = setInterval(
    () => {
      draw(index + 1);
      if (index === steps.length - 1) pause();
    },
    reduced.matches ? 1300 : 850,
  );
}
$("seek").oninput = (e) => {
  pause();
  draw(+e.target.value);
};
$("prev").onclick = () => {
  pause();
  draw(index - 1);
};
$("next").onclick = () => {
  pause();
  draw(index + 1);
};
$("again").onclick = () => {
  pause();
  draw(0);
  play();
  $("worlds").scrollIntoView({ block: "start" });
  $("play").focus({ preventScroll: true });
};
$("play").onclick = play;
$("reset").onclick = () => {
  config = { ...defaults };
  page();
  $("reset").focus();
};
$("export").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            simulation: true,
            unit: "ms",
            config,
            payFirst: logs[0],
            holdFirst: logs[1],
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  link.download = "reservation.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$("open").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  pause();
  try {
    if (file.size > 131072) throw Error("Size");
    const restored = restore(await file.text());
    config = restored;
    page();
    draw(0);
    $("fileStatus").textContent = tr(
      "기록을 다시 계산했습니다. 재생을 누르세요.",
      "Recalculated. Press Replay.",
      "再計算しました。再生してください。",
    );
  } catch {
    $("fileStatus").textContent = tr(
      "형식이나 계산 결과가 다릅니다. 기존 실험을 유지합니다.",
      "Invalid or inconsistent record. Inputs unchanged.",
      "形式または計算結果が異なるため、設定は変更しません。",
    );
  }
};
languageMenu($("language"), page);
page();

function quickChoices() {
  const choices = delivery
    ? [
        ["990 ms", { delay: 990, notice: "ok" }],
        ["1,000 ms", { delay: 1000, notice: "ok" }],
        [tr("지연", "Late", "遅延"), { delay: 1300, notice: "ok" }],
        [
          tr("수신처 오류", "Mismatch", "宛先違い"),
          { delay: 450, notice: "mismatch" },
        ],
        [tr("중복", "Duplicate", "重複"), { delay: 450, notice: "duplicate" }],
        [tr("실패", "Failure", "失敗"), { delay: 450, notice: "failed" }],
      ]
    : [
        [
          tr("같은 자리 · 01 + 01", "Same · 01 + 01", "同じ枠 · 01 + 01"),
          { separate: false },
        ],
        [
          tr("다른 자리 · 01 + 02", "Separate · 01 + 02", "別の枠 · 01 + 02"),
          { separate: true },
        ],
      ];
  $("quick").replaceChildren();
  for (const [label, values] of choices) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.values = JSON.stringify(values);
    button.onclick = () => {
      Object.assign(config, values);
      for (const [key, value] of Object.entries(values)) {
        if ($(key)) {
          $(key).value = value;
          if (key === "delay") {
            $(key).previousElementSibling.value = value + " ms";
            $(key).setAttribute("aria-valuetext", value + " ms");
          }
        }
      }
      compute();
    };
    $("quick").append(button);
  }
}
function channel(i) {
  return `<article><h2></h2><svg viewBox="0 0 420 92" role="img">
    <defs><linearGradient id="wire${i}" gradientUnits="userSpaceOnUse" x1="42" x2="370"><stop stop-color="#66e4d1"/><stop offset="1" stop-color="#a5c7ff"/></linearGradient></defs>
    <path d="M42 37H370" stroke="#3e587b" stroke-width="4"/>
    <path id="progress${i}" d="M42 37H370" stroke="url(#wire${i})" stroke-width="4" pathLength="330"/>
    <g text-anchor="middle" fill="#f2f7ff" font-weight="700">
    ${[42, 150, 258, 370]
      .map(
        (x, k) => `<g transform="translate(${x} 37)">
      <circle r="21" fill="#18345a" stroke="#6c859e" stroke-width="2"/>
      <text id="symbol${i}${k}" y="7" font-size="22"></text><text id="stage${i}${k}" y="44" font-size="15"></text>
      </g>`,
      )
      .join("")}</g>
    <g id="packet${i}" fill="#ffdb85"><circle r="5"/><circle r="10" opacity=".24"/></g>
    <path id="beacon${i}" fill="#ffda83" d="M-6 3H6L0 12Z"/>
  </svg><p id="state${i}"></p></article>`;
}
function drawChannel(i, e, desc, focus) {
  const labels = [
    tr("출발지 결제", "Debit", "出発地決済"),
    tr("통지 전송", "Notice", "通知送信"),
    tr("목적지 발권", "Ticket", "現地発券"),
    tr("환불", "Refund", "返金"),
  ];
  $("worlds").querySelectorAll("h2")[i].textContent =
    titles()[i] + " · " + focus;
  const id = e?.id,
    s = e?.agents[id],
    net = s ? s.paid - s.refunded : 0;
  const live = s?.hold != null,
    issued = s?.ticket != null;
  const owing = net > Number(live || issued);
  const history = e
    ? logs[i]
        .slice(0, logs[i].indexOf(e) + 1)
        .filter((r) => r.id === id && r.port === e.port)
    : [];
  const has = (k) => history.some((r) => r.state === k);
  const blocked = ["expired", "failed", "busy", "mismatch"].some(has);
  const received = history.some((r) => ["notice", "repeat"].includes(r.type));
  const stage =
    has("refund") || owing
      ? 3
      : blocked || issued || has("verified")
        ? 2
        : live
          ? 1
          : 0;
  const refundCount = history.filter((r) => r.state === "refund").length;
  const charges = net + refundCount;
  const symbols = [
    has("hold") && config.notice === "failed"
      ? "×"
      : charges
        ? "−" + charges
        : blocked
          ? "—"
          : "…",
    received ? "✓" : live ? "➜" : "·",
    issued ? "✓" : blocked ? "×" : live ? "…" : "·",
    owing ? "…" : refundCount ? "+" + refundCount : "·",
  ];
  labels.forEach((label, k) => {
    $("stage" + i + k).textContent = label;
    const node = $("symbol" + i + k);
    node.textContent = symbols[k];
    node.setAttribute(
      "fill",
      symbols[k] === "×" ? "#ff9e87" : stage === k ? "#ffda83" : "#bcffed",
    );
  });
  const packet = $("packet" + i);
  packet.style.opacity = s ? 1 : 0;
  packet.style.transform =
    "translate(" + [42, 150, 258, 370][stage] + "px,14px)";
  if (
    !reduced.matches &&
    !timer &&
    e &&
    (packet.dataset.state !== e.state || packet.dataset.step !== String(index))
  ) {
    packet.getAnimations().forEach((a) => a.cancel());
    packet.animate(
      [
        { transform: "translate(42px,14px)" },
        { transform: packet.style.transform },
      ],
      { duration: 600, easing: "ease-out" },
    );
  }
  packet.dataset.state = e?.state ?? "";
  packet.dataset.step = String(index);
  $("progress" + i).setAttribute("stroke-dasharray", stage * 110 + " 330");
  $("beacon" + i).style.transform =
    "translateX(" + [42, 150, 258, 370][stage] + "px)";
  const action = !s
    ? tr("요청 전", "Not started", "開始前")
    : owing
      ? tr(
          "환불 대기 · 재결제 금지",
          "Refund pending · do not pay again",
          "返金待ち・再決済不要",
        )
      : issued
        ? tr("이용권 보유", "Ticket valid", "発券済み")
        : live
          ? tr(
              "확인 대기 · 재요청 불필요",
              "Awaiting confirmation",
              "確認待ち・再要求不要",
            )
          : blocked
            ? config.retry && has("busy") && e.port === 0
              ? tr("02번 재시도 예정", "Retry at 02 queued", "02で再試行予定")
              : tr("새 요청 가능", "May request again", "再申込可能")
            : tr("응답 대기", "Awaiting reply", "応答待ち");
  const status = $("state" + i);
  status.replaceChildren(
    desc + " · " + tr("순차감 ", "Net ", "差引 ") + net,
    document.createElement("br"),
    action,
  );
  status.previousElementSibling.setAttribute(
    "aria-label",
    labels[stage] + " · " + action,
  );
}

function audit() {
  const root = $("auditContent");
  root.replaceChildren();
  for (const [i, log] of logs.entries()) {
    const lane = document.createElement("div"),
      title = document.createElement("b");
    const rows = schedule(log);
    const parallel = byResource(config, !!i);
    const final = log.at(-1).agents;
    const same = ["A", "B"].every((id) => parallel[id] === final[id].ticket);
    title.textContent =
      titles()[i] +
      " · " +
      (delivery
        ? tr("환불 ", "Refunds ", "返金 ") +
          rows.reduce((n, r) => n + r.refunds, 0)
        : tr("시도 ", "Attempts ", "試行 ") +
          rows.length +
          " · " +
          tr("충돌 ", "Conflicts ", "競合 ") +
          rows.filter((r) => r.state === "busy").length);
    lane.append(title);
    const events = delivery
      ? log.filter((e) => !["request", "retry"].includes(e.state))
      : rows;
    for (const item of events) {
      const button = document.createElement("button");
      const step = steps.findIndex((s) =>
        delivery
          ? s.changed[i] === item
          : s.changed[i]?.id === item.id &&
            s.changed[i].port === item.port &&
            s.changed[i].state === item.state,
      );
      const left = document.createElement("b"),
        right = document.createElement("span");
      left.textContent =
        item.id + " → 0" + (item.port + 1) + " · " + say(item.state);
      right.textContent = delivery
        ? item.time + " ms"
        : item.start +
          "–" +
          item.end +
          " ms · " +
          tr("대기 ", "Wait ", "待ち ") +
          (item.end - item.start) +
          " ms · " +
          tr("환불 ", "Refunds ", "返金 ") +
          item.refunds;
      if (!delivery) {
        const bar = document.createElement("i");
        bar.style.left = (100 * item.start) / steps.at(-1).time + "%";
        bar.style.width =
          (100 * (item.end - item.start)) / steps.at(-1).time + "%";
        bar.className = item.state;
        button.append(bar);
      }
      button.append(left, right);
      button.dataset.step = step;
      button.onclick = () => {
        pause();
        draw(step, item.id);
        $("worlds").scrollIntoView({ block: "start" });
        $("seek").focus({ preventScroll: true });
      };
      lane.append(button);
    }
    const compare = document.createElement("div");
    compare.textContent =
      (same
        ? tr(
            "✓ 순차·자리별 배정 일치",
            "✓ Serial and per-slot results agree",
            "✓ 順次・枠別の割当が一致",
          )
        : tr("× 배정 불일치", "× Assignment mismatch", "× 割当不一致")) +
      " · " +
      ["A", "B"]
        .map(
          (id) =>
            id + " " + (parallel[id] === null ? "—" : "0" + (parallel[id] + 1)),
        )
        .join(" / ");
    lane.append(compare);
    root.append(lane);
  }
}
