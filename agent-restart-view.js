import { lang, tr } from "./site.js";
import {
  restartLimit,
  readJob,
  restartTrace,
  checkRestart,
  restartCases,
} from "./agent-restart.js";
const $ = (id) => document.getElementById(id);
const points = (n) => tr(n + "점", n + (n === 1 ? " pt" : " pts"), n + "点");
const words = {
  pending: ["판정 보류", "On hold", "判定保留"],
  pass: ["검증 통과", "Verified", "検証合格"],
  decline: ["거절 확인", "Declined", "拒否を確認"],
  held: ["금액 확보", "Reserved", "確保"],
  cap: ["잔액 부족", "Over limit", "残高不足"],
  duplicate: ["중복 무시", "Duplicate ignored", "重複を無視"],
  settled: ["차감", "Charged", "精算"],
  released: ["보류 해제", "Released", "確保を解除"],
  skipped: ["정산 대상 없음", "No charge due", "対象なし"],
  reserve: ["로봇 검증 요청", "Request robot check", "ロボット検証を申請"],
  retry: ["로봇 검증 재시도", "Retry robot check", "ロボット検証を再申請"],
  calendar: ["행사 일정 요청", "Request event listing", "イベント情報を申請"],
  answer: ["검증료 응답", "Check fee response", "検証料の応答"],
  again: ["일정 재요청", "Retry event listing", "イベント情報を再申請"],
  pay: ["일정 조회료", "Listing charge", "情報料の精算"],
  repeat: ["검증료 재확인", "Recheck fee", "検証料を再確認"],
  clean: ["두 실험 일치", "Both runs match", "両方の実験が一致"],
  load: ["864ms의 하중 불일치", "Load differs at 864 ms", "864 msの荷重に差"],
  outcome: ["낙상 기록 불일치", "Fall time differs", "転倒記録に差"],
  phase: ["충격 시점 불일치", "Timing differs", "衝撃時刻に差"],
  unit: ["단위 불일치", "Units differ", "単位が不一致"],
  version: ["엔진 불일치", "Engine differs", "エンジンが不一致"],
  missing: ["측정값 누락", "Missing sample", "測定値が欠落"],
};
const w = (key) => tr(...words[key]);
export const restartTitle = () =>
  tr(
    "재시작해도 예산이 지켜질까요?",
    "Can a restart reset the budget?",
    "再起動しても予算を守れる？",
  );

export function showRestart(dialog, back, limit = 6) {
  const title = restartTitle();
  const steps = [
    tr("중단 직전", "Before", "中断前"),
    tr("재시작", "Restart", "再起動"),
    tr("최종 결과", "Result", "最終結果"),
  ];
  const terms = [
    tr("차감", "Charged", "支払済"),
    tr("보류", "Reserved", "確保中"),
    tr("남은 예산", "Available", "利用可能"),
  ];
  const robot =
    "https://mosslandopendevs.github.io/physical-sim-lab/robots/workspace/?lang=" +
    lang +
    "&review=job&via=budget";
  dialog(
    title,
    `<div id="restartView">
 <p>${tr("로봇 검증료 3점을 확보한 직후 프로그램이 꺼졌습니다. 다시 켜자 같은 요청과 4점짜리 행사 일정 조회가 함께 들어왔습니다.", "The app stopped after reserving 3 points for a robot check. A retry and a 4-point event lookup arrive together on restart.", "ロボット検証料3点を確保した直後に停止。再起動すると、同じ申請と4点のイベント情報の申請が同時に届きました。")}</p>
 <div class="rsPolicy"><b>${tr("공동 예산", "Shared limit", "共通予算")}</b><div role="group" aria-label="${tr("공동 예산", "Shared limit", "共通予算")}">${[6, 7].map((n) => `<button data-limit="${n}">${points(n)}</button>`).join("")}</div></div>
 <div id="rsTest" class="rsRow" role="group" aria-label="${tr("로봇 검증 시나리오", "Robot check scenario", "ロボット検証の条件")}">${restartCases.map((k) => `<button data-rs="${k}">${w(k)}</button>`).join("")}</div>
 <div id="rsPanel">
 <div id="rsStages" class="rsRow" role="group" aria-label="${tr("처리 순서", "Processing stage", "処理段階")}">${steps.map((s, i) => `<button data-stage="${i}"><i>${i + 1}</i>${s}</button>`).join("")}</div>
 <div class="rsNumbers">${terms.map((s, i) => `<div><span>${s}</span><b id="rsNum${i}"></b></div>`).join("")}</div>
 <div class="rsMeter" aria-hidden="true"><i></i><i></i><i></i></div>
 <p id="rsSummary" role="status"></p>
 </div>
 <div class="rsControls">
 <button class="filled" id="rsRead">${tr("결과 파일 검산", "Check a file", "ファイル照合")}</button>
 <a rel="noreferrer" id="rsRobot">${tr("G1 실험 열기", "Open G1 lab", "G1実験へ")} →</a>
 <input hidden type="file" accept=".json,application/json" id="rsFile"></div>
 <p id="rsNotice" role="status"></p>
 <details id="rsMore"><summary>${tr("처리 기록과 판정 기준", "Audit trail and rules", "処理履歴と判定基準")}</summary>
 <div id="rsRows"></div>
 <p>${tr("검증료 3점을 미리 확보하고, 제출한 결과가 기준과 일치하면 차감하는 모의 계약입니다. G1 실험비 100점은 별도입니다. 판정 보류 중에는 3점을 쓸 수 없습니다. ‘거절 확인’은 서비스가 거절을 알려 온 상황을 따로 시험합니다.", "In this example the 3-point fee settles only after a matching report. The G1 lab’s 100-point award is separate. A hold locks the fee. Declined simulates an explicit refusal from the provider.", "この例では、結果が基準と一致した場合のみ検証料3点を精算します。G1実験の報酬100点とは別です。保留中は3点を使えません。「拒否を確認」は提供側が明示的に拒否した場合です。")}</p>
 <small>${tr("화면은 규칙을 재생합니다. 로컬 SQLite에서 두 프로세스로 시험한 기록이나 G1 실험비 심사 JSON을 불러올 수 있습니다. 일치 여부는 이 버전의 예시로만 판단하며 제출자 신원은 확인하지 않습니다.", "This view replays the rules. Load a two-process SQLite test log or a G1 job JSON. A match identifies a known example, not its author.", "画面は規則の再現です。2プロセスでのSQLite実験の履歴とG1実験費審査のJSONを読み込めます。既知の例との一致を判定します。提出者の本人確認は行いません。")}</small>
 <button class="outline" id="rsSave">${tr("재현 기록 저장", "Save replay", "再現履歴を保存")}</button>
 </details>
 <button class="text" id="rsBack">← ${tr("공동 예산으로", "Shared budget", "共通予算に戻る")}</button>
 </div>`,
  );
  let cap = 6,
    verdict = "pending",
    stage = 2,
    order = false,
    request = 0;
  const hint = tr(
    "G1 실험비 심사 또는 재시작 실험의 JSON을 선택하세요. 파일은 기기 안에서만 읽습니다.",
    "Choose a G1 job or restart JSON. Files stay on this device.",
    "G1実験費審査または再起動実験のJSONを選択。ファイルは端末内でのみ読み取ります。",
  );
  const group = (attr) => [
    ...$("restartView").querySelectorAll("[data-" + attr + "]"),
  ];
  function notice(text, kind) {
    $("rsNotice").textContent = text;
    $("rsNotice").dataset.state = kind;
  }
  function draw() {
    const run = restartTrace(cap, verdict, order);
    $("rsRobot").href = robot + "&budgetLimit=" + cap;
    try {
      const url = new URL(location.href);
      url.searchParams.set("lab", "restart");
      url.searchParams.set("budgetLimit", String(cap));
      if (url.href !== location.href) history.replaceState(null, "", url);
    } catch {}
    const balance = run.events[[0, 2, 6][stage]];
    for (const [attr, value] of [
      ["limit", cap],
      ["rs", verdict],
      ["stage", stage],
    ])
      for (const b of group(attr))
        b.setAttribute(
          "aria-pressed",
          String(b.dataset[attr] === String(value)),
        );
    const blocks = [...$("rsPanel").querySelectorAll(".rsMeter i")];
    [balance.charged, balance.held, balance.available].forEach((n, i) => {
      $("rsNum" + i).textContent = points(n);
      blocks[i].style.width = (n / cap) * 100 + "%";
    });
    let summary;
    if (stage === 0)
      summary = tr(
        "중단 직전에 저장한 3점은 아직 확정 지출이 아닙니다.",
        "The last saved entry reserves 3 points. Nothing has been charged.",
        "停止直前の記録は3点の確保です。支払いは未確定です。",
      );
    else if (stage === 1)
      summary =
        cap === 6
          ? tr(
              "보류한 3점이 그대로 남았습니다. 중복 요청은 무시하고 4점짜리 일정 조회는 막았습니다.",
              "The 3-point hold survived. The retry is ignored and there is too little left for the 4-point lookup.",
              "確保した3点は残ります。重複を無視し、残高不足のため4点の申請を止めました。",
            )
          : tr(
              "중복은 무시했습니다. 남은 4점으로 일정 조회까지 확보했습니다.",
              "The retry is ignored. The remaining 4 points cover the event lookup.",
              "重複を無視し、残り4点でイベント情報の料金を確保しました。",
            );
    else if (verdict === "decline")
      summary = tr(
        "서비스가 거절을 확인해 3점을 돌려놨습니다. 일정 조회에만 4점을 썼습니다.",
        "An explicit decline releases the 3 points. Only the 4-point lookup is charged.",
        "拒否を確認して3点を解放しました。イベント情報の4点だけを精算しました。",
      );
    else if (verdict === "pass")
      summary =
        cap === 6
          ? tr(
              "검증료는 한 번만 차감했습니다. 남은 3점으로는 4점짜리 일정을 살 수 없습니다.",
              "The fee is charged once. The 3 points left cannot cover a 4-point lookup.",
              "検証料は一度だけ精算しました。残り3点では4点の情報を購入できません。",
            )
          : tr(
              "두 요청을 각각 한 번씩 정산했습니다. 다시 들어온 응답은 추가 차감하지 않습니다.",
              "Each request settles once. A repeated response costs nothing extra.",
              "両方を一度ずつ精算しました。再通知での追加支払いはありません。",
            );
    else
      summary =
        cap === 6
          ? tr(
              "3점이 보류돼 남은 예산은 3점입니다. 4점짜리 일정 조회는 승인하지 않았습니다.",
              "The 3 points stay reserved after restart. The lookup cannot spend them again.",
              "再起動後も3点は確保中です。イベント情報には使えません。",
            )
          : tr(
              "일정 조회에 4점을 쓰고 검증료 3점은 응답을 기다립니다.",
              "The lookup costs 4 points. The 3-point robot fee still awaits confirmation.",
              "情報料4点は精算し、検証料3点は確認待ちです。",
            );
    $("rsSummary").textContent = summary;
    $("rsRows").innerHTML = run.events
      .map(
        (e, i) =>
          `<div><span>${i + 1} · ${w(e.action)}</span><b>${w(e.code)}</b><span>${tr("잔액", "Left", "残り")} ${points(e.available)}</span></div>`,
      )
      .join("");
    return run;
  }
  function select(c, v) {
    request++;
    cap = c;
    verdict = v;
    order = false;
    stage = 2;
    notice(hint, "idle");
    draw();
  }
  for (const b of group("limit"))
    b.onclick = () => select(+b.dataset.limit, verdict);
  for (const b of group("rs")) b.onclick = () => select(cap, b.dataset.rs);
  for (const b of group("stage"))
    b.onclick = () => {
      stage = +b.dataset.stage;
      draw();
    };
  $("rsBack").onclick = back;
  $("rsSave").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(draw(), null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "restart.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  $("rsRead").onclick = () => $("rsFile").click();
  $("rsFile").onchange = async (e) => {
    const input = e.target,
      file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const id = ++request;
    let saved = null,
      job = null;
    verdict = "pending";
    stage = 2;
    order = false;
    notice(tr("검산 중…", "Checking…", "照合中…"), "idle");
    draw();
    try {
      if (file.size <= restartLimit) {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(
          await file.arrayBuffer(),
        );
        saved = checkRestart(text);
        if (!saved) job = await readJob(text);
      }
    } catch {}
    if (!input.isConnected || id !== request) return;
    stage = 2;
    if (saved) {
      cap = saved.cap;
      verdict = saved.verdict;
      order = saved.events[1].action === "calendar";
      notice(
        tr(
          "일곱 단계의 금액과 처리 순서가 일치합니다.",
          "All seven amounts and actions match the replay.",
          "7段階の金額と処理順が一致しました。",
        ),
        "match",
      );
    } else if (job) {
      verdict = job.verdict;
      notice(
        "G1 · " + w(job.scenario) + " · " + w(verdict),
        job.verdict === "pass" ? "match" : "hold",
      );
    } else
      notice(
        tr(
          "이 파일은 확인할 수 없어 검증료를 보류했습니다. G1 실험비 심사 또는 재시작 JSON을 선택하세요.",
          "Unrecognized file. The fee stays on hold. Select a G1 job or restart JSON.",
          "ファイルを確認できないため検証料を保留しました。G1実験費審査または再起動のJSONを選択してください。",
        ),
        "error",
      );
    draw();
  };
  select(limit === 7 ? 7 : 6, "pending");
}
