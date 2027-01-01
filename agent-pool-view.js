import { tr } from "./site.js";
import { showRestart } from "./agent-restart-view.js";
import { poolReplay, initialPool, verifyPool, outcomes } from "./agent-pool.js";
const $ = (id) => document.getElementById(id);
const messages = {
  calendar: ["행사 일정", "Event listings", "予定表"],
  assay: ["로봇 검증", "Robot check", "ロボット検証"],
  ok: ["정상 응답", "Confirmed", "正常"],
  retry: ["같은 요청 재시도", "Repeated request", "再試行"],
  timeout: ["응답 없음", "No reply", "返答なし"],
  late: ["늦게 도착한 승인", "Late confirmation", "遅延した確定"],
  void: ["거절 후 재심사", "Decline, then retry", "拒否後に再審査"],
  mismatch: ["금액 불일치", "Amount mismatch", "金額の不一致"],
  reroute: ["수취인 변경", "Changed payee", "受取人の変更"],
  conflict: ["승인 후 상반된 응답", "Conflicting confirmation", "矛盾した返答"],
  held: ["금액 확보", "Reserved", "確保"],
  cap: ["예산 부족", "Over limit", "予算不足"],
  pending: ["응답 대기", "Pending", "保留"],
  released: ["보류 해제", "Released", "解除"],
  settled: ["차감", "Charged", "差引"],
  duplicate: ["중복 무시", "Duplicate ignored", "重複を無視"],
  quote: ["견적 거부", "Quote rejected", "見積を拒否"],
};
const word = (k) => tr(...messages[k]);
const pts = (n) => tr(n + "점", n + " pts", n + "点");
export const poolTitle = () =>
  tr(
    "두 AI가 예산을 같이 쓰면?",
    "What if two agents share a budget?",
    "2つのAIで予算を共有すると？",
  );
let settings = { ...initialPool };
export function showPool(dialog, start = null) {
  if (start) {
    settings = { ...initialPool };
    if (Number.isInteger(start.cap) && start.cap >= 0 && start.cap <= 10)
      settings.cap = start.cap;
    if (["calendar", "assay"].includes(start.first))
      settings.first = start.first;
  }
  const names = ["calendar", "assay"],
    option = (key) => `<option value="${key}">${word(key)}</option>`;
  dialog(
    poolTitle(),
    `<div id="pool">
   <p>${tr("행사 일정 조회에 4점, 로봇 검증에 3점이 동시에 필요합니다. 각각 같은 잔액을 보고 두 요청을 승인해도 될까요?", "Two agents request 4 points for event listings and 3 for a robot check at once. Can both spend against the same balance?", "イベント情報の4点とロボット検証の3点を同時に申請。同じ残高を見て、両方とも承認してよいでしょうか。")}</p>
   <button type="button" class="text" id="poolRestart">${tr("재시작 후 보류액 확인하기", "Check a hold after restart", "再起動後の確保額を確認")} →</button>
   <div class="allowance"><label for="poolCap">${tr("공동 예산", "Shared budget", "共通予算")}</label><input id="poolCap" type="range" min="0" max="10" step="1"><output id="poolFigure" for="poolCap"></output></div>
   <div class="selectors">
   <label>${tr("먼저 심사할 요청", "First in line", "先に審査する申請")}<select id="poolFirst">${names.map(option).join("")}</select></label>
   <label>${tr("첫 요청의 결과", "First request", "最初の申請の結果")}<select id="poolOutcome">${outcomes.map(option).join("")}</select></label>
   </div>
   <div id="poolBars"></div><div id="poolSummary" role="status"></div>
   <div id="poolHistory"></div>
   <div class="poolTools"><button class="filled" id="poolSave">${tr("기록 저장", "Save log", "履歴を保存")}</button>
   <button id="poolLoad" class="outline">${tr("파일 검산", "Check file", "ファイルを照合")}</button>
   <button id="poolReset" class="text">${tr("초기화", "Reset", "リセット")}</button>
   <input type="file" accept=".json,application/json" hidden id="poolFile"></div>
   <p id="poolProof" role="status"></p>
   <small>${tr("위 연간 점수와 분리된 가상 점수 실험입니다. 두 요청을 한 곳에서 순서대로 심사합니다. 보류액은 잔액에서 빠지지만 확정 전에는 지출로 세지 않습니다.", "Separate from annual scoring. This local simulation serializes approvals. Reserved points reduce the available balance until settled or released.", "年間得点とは別の模擬実験です。申請を順次処理し、確保中は残高から除いて確定後にだけ支出に計上します。")}</small>
 </div>`,
  );
  $("poolRestart").onclick = () => showRestart(dialog, () => showPool(dialog));
  let result,
    revision = 0;
  const bar = (
    value,
    title,
    warning,
  ) => `<div class="poolLine"><div><span>${title}</span><b>${pts(value)}${warning ? " · +" + warning : ""}</b></div>
 <div class="poolMeter"><i style="width:${value * 10}%;background:var(--${warning ? "bad" : "good"})"></i>
 <em style="left:clamp(0px,${settings.cap * 10}%,100% - 2px)"></em></div></div>`;
  function update() {
    revision++;
    result = poolReplay(settings);
    $("poolProof").textContent = "";
    $("poolCap").value = settings.cap;
    $("poolFirst").value = settings.first;
    $("poolOutcome").value = settings.outcome;
    $("poolFigure").value = pts(settings.cap);
    $("poolCap").setAttribute("aria-valuetext", pts(settings.cap));
    const { summary: s, events } = result;
    $("poolBars").innerHTML =
      bar(
        s.separate,
        tr("개별 심사 시 승인액", "Independent checks", "個別審査の承認額"),
        s.overshoot,
      ) +
      bar(
        s.reserved,
        tr("공동 심사 시 확보액", "Reserved together", "一括審査で確保"),
        0,
      );
    const one = events[0].code === "held";
    let reason = s.overshoot
      ? tr(
          `따로 승인하면 한도보다 ${s.overshoot}점 많습니다.`,
          `Separate approvals exceed the budget by ${s.overshoot}.`,
          `個別承認では${s.overshoot}点超過します。`,
        )
      : tr(
          "두 방식 모두 한도 안입니다.",
          "Both stay within the limit.",
          "どちらも上限内です。",
        );
    if (one && s.held)
      reason = tr(
        "첫 요청은 미확정 상태입니다. 그 금액은 다시 쓸 수 없습니다.",
        "The first charge is unresolved. Its points remain reserved.",
        "最初の申請は未確定で、確保分はまだ使えません。",
      );
    if (one && settings.outcome === "void")
      reason = tr(
        "확인된 거절만 보류액을 돌려줍니다.",
        "A confirmed decline releases the first hold.",
        "拒否の確認後に確保を解除します。",
      );
    if (one && settings.outcome === "retry")
      reason = tr(
        "같은 요청의 두 번째 응답은 다시 차감하지 않습니다.",
        "The second reply cannot debit the same job twice.",
        "2回目の返答では再度差し引きません。",
      );
    if (settings.outcome === "reroute")
      reason = tr(
        "수취인이 바뀐 견적은 거절했습니다.",
        "The payee changed, so the quote was rejected.",
        "受取人が変わった見積を拒否しました。",
      );
    $("poolSummary").innerHTML =
      `<b>${reason}</b><div>${tr("차감", "Charged", "差引")} ${pts(s.charged)} · ${tr("보류", "Held", "保留")} ${pts(s.held)} · ${tr("잔액", "Available", "利用可能")} ${pts(s.available)}</div>`;
    $("poolHistory").innerHTML =
      `<div><span>${tr("처리 순서", "Order", "処理順")}</span><span>${tr("판정", "Decision", "判定")}</span><span>${tr("잔액", "Left", "残高")}</span></div>` +
      events
        .map(
          (e, i) =>
            `<div><span>${i + 1} · ${word(e.service)}</span><span>${word(e.code)}</span><span>${pts(e.available)}</span></div>`,
        )
        .join("");
  }
  $("poolCap").oninput = (e) => {
    settings.cap = +e.target.value;
    update();
  };
  $("poolFirst").onchange = (e) => {
    settings.first = e.target.value;
    update();
  };
  $("poolOutcome").onchange = (e) => {
    settings.outcome = e.target.value;
    update();
  };
  $("poolReset").onclick = () => {
    settings = { ...initialPool };
    update();
  };
  $("poolSave").onclick = () => {
    const a = document.createElement("a");
    const file = URL.createObjectURL(
      new Blob([JSON.stringify(result)], { type: "application/json" }),
    );
    a.download = "shared-points.json";
    a.href = file;
    a.click();
    setTimeout(() => URL.revokeObjectURL(file), 2000);
  };
  $("poolLoad").onclick = () => $("poolFile").click();
  $("poolFile").onchange = async (e) => {
    const input = e.currentTarget,
      file = input.files[0];
    input.value = "";
    if (!file) return;
    const id = ++revision;
    let record = null;
    try {
      if (file.size <= 16384) record = verifyPool(await file.text());
    } catch {}
    if (id !== revision || !input.isConnected) return;
    if (record) {
      settings = { ...record.policy };
      update();
    }
    $("poolProof").textContent = record
      ? tr(
          "요청 순서와 모든 잔액이 일치합니다.",
          "Every step and remaining balance matches.",
          "申請順と各時点の残高が一致しました。",
        )
      : tr(
          "기록이 일치하지 않아 기존 결과를 유지했습니다.",
          "Invalid log. Current results are unchanged.",
          "記録が一致しないため、現在の結果を保持しました。",
        );
    $("poolProof").dataset.match = String(!!record);
  };
  update();
}
