import { days, amount, replayVersions, summary } from "./moc-versions.js";
const $ = (id) => document.getElementById(id),
  put = (id, txt) => ($(id).textContent = txt);
const q = new URL(location.href).searchParams;
const preferred = String(q.get("lang") || navigator.language)
  .toLowerCase()
  .split("-")[0];
let lang = ["ko", "en", "ja"].includes(preferred) ? preferred : "en",
  dark = q.has("theme")
    ? q.get("theme") === "dark"
    : matchMedia("(prefers-color-scheme:dark)").matches,
  entry =
    days.find((d) => d.date === q.get("date")) ||
    days.find((d) => d.date === "2025-11-22"),
  mode = q.get("case") === "each" ? "each" : "changes",
  step = Number(q.get("step")) - 1,
  clock = null,
  data = null,
  serial = 0;
if (![0, 1, 2, 3].includes(step)) step = 3;
const t = (ko, en, ja) => ({ ko, en, ja })[lang];
const node = (tag, txt, cl = "") => {
  const n = document.createElement(tag);
  n.textContent = txt;
  n.className = cl;
  return n;
};
const mark = (n, yes) => n.setAttribute("aria-pressed", String(yes));
const lead = (n) => t(n + "일 전", n + "d before", n + "日前");
function stop() {
  clearTimeout(clock);
  clock = null;
}
function choose(n, show) {
  stop();
  step = n;
  void render(show);
}
const icons = [
  '<circle cx="12" cy="12" r="10"/><path d="M5 5Q14 12 5 19M19 5Q10 12 19 19"/>',
  '<path d="M2 10Q12 -2 22 10L21 18Q12 23 3 18ZM2 10Q12 15 22 10M7 12V19M12 13V21M17 12V19"/>',
];
function labels() {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle("dark", dark);
  $("language").value = lang;
  put(
    "theme",
    dark ? t("밝게", "Light", "ライト") : t("어둡게", "Dark", "ダーク"),
  );
  put("tag", t("잠실 · 행사 일정", "Jamsil · Events", "蚕室・イベント"));
  put("safe", t("모스코인 모의 결제", "Simulated MOC", "MOC 模擬決済"));
  put(
    "title",
    t(
      "일정이 그대로인데 또 결제할까요?",
      "Same schedule. Pay again?",
      "同じ予定にもう一度払う？",
    ),
  );
  document.title = "Mossland · " + $("title").textContent;
  put(
    "intro",
    t(
      "매대 위치를 정하는 AI가 두 경기장의 토요일 일정을 네 번 확인합니다. 요금제를 바꿔 같은 답에 얼마를 내는지 보세요.",
      "A stall-planning AI checks two venues four times before Saturday. Switch the pricing rule and compare the bills.",
      "売り場を決めるAIが土曜の予定を2会場分、計4回確認します。料金プランを切り替えて請求額を比べましょう。",
    ),
  );
  put("back", t("← AI 거래 보기", "← AI purchase", "← AIの取引"));
  $("back").href =
    "moc.html?scene=data&date=" +
    entry.date +
    "&lang=" +
    lang +
    "&theme=" +
    (dark ? "dark" : "light");
  $("home").href = "earth.html?lang=" + lang;
  put("venue", t("토요일 일정", "Saturday events", "土曜の予定"));
  put(
    "question",
    t(
      "어느 날에 새 일정이 등록됐을까요?",
      "When did a listing first appear?",
      "どの日に新しい予定が見つかった？",
    ),
  );
  $("rfDate").setAttribute("aria-label", $("venue").textContent);
  $("rfDate").value = entry.date;
  put(
    "agreement",
    t("일정 알림 요금제", "Pricing the alerts", "お知らせの料金"),
  );
  put("changes", t("바뀔 때만", "Changes only", "更新時のみ"));
  put("each", t("조회할 때마다", "Every check", "毎回"));
  put("paid", t("누적 결제액", "Paid so far", "ここまでの支払い"));
  put(
    "guide",
    t(
      "날짜를 눌러 되짚어 보세요",
      "Select a check to rewind",
      "日付を押して戻る",
    ),
  );
  put(
    "term",
    t(
      "첫 답변은 0.300 MOC입니다. 두 곳 중 한 곳이라도 행사 유무가 바뀌면 새 답변으로 봅니다.",
      "The first answer costs 0.300 MOC. A change in either venue’s yes/no status counts as a new answer.",
      "初回は0.300 MOC。片方でもイベントの有無が変われば、新しい回答として扱います。",
    ),
  );
  put(
    "season",
    t(
      "토요일 104일을 모두 비교하면",
      "Across 104 Saturdays",
      "土曜104日分を比較",
    ),
  );
  put(
    "pattern",
    t(
      "67일은 처음부터 끝까지 답이 같았습니다. 35일은 한 번, 2일은 두 번 바뀌었습니다.",
      "On 67 dates, the answer never changed. It changed once on 35 and twice on two.",
      "67日は初回から同じ回答でした。35日は1回、2日は2回変わりました。",
    ),
  );
  put(
    "lesson",
    t(
      "조회는 두 방식 모두 416번입니다. 모의 요금만 81.900 MOC 차이 납니다. 실제 API 호출이나 통신량이 줄었다는 뜻은 아닙니다.",
      "Both plans make 416 checks. Only the simulated bill differs, by 81.900 MOC. This comparison does not measure network traffic.",
      "問い合わせはどちらも416回。模擬料金の差は81.900 MOCです。通信量の削減を示すものではありません。",
    ),
  );
  put(
    "more",
    t(
      "자료가 만들어진 과정과 결제 기록",
      "Sources and payment records",
      "資料と決済記録",
    ),
  );
  put(
    "method",
    t(
      "서울시 체육시설관리사업소의 2024~2025년 일정 등록일과 행사 기간을 사용했습니다. 토요일 14일·7일·3일·1일 전까지 등록된 야구장과 실내체육관 행사만 셉니다. 빈칸은 등록 기록이 없다는 뜻입니다. 취소·수정이나 실제 관람객 수는 알 수 없습니다.",
      "We reconstruct 2024–25 listings for the baseball stadium and indoor arena from Seoul’s registration dates and event periods. Each check includes registrations through that day, 14, 7, 3 or 1 day before Saturday. No listing does not imply an empty venue. Edits, cancellations and attendance are unknown.",
      "ソウル市の2024〜25年の登録日と開催期間を使います。土曜の14、7、3、1日前の当日までに登録された野球場と体育館の予定を判定。未登録でも開催されることがあり、変更、取り消し、来場数は確認できません。",
    ),
  );
  put(
    "limit",
    t(
      "공개 일정은 무료입니다. AI가 두 곳의 행사 유무를 확인해 알려주는 가상 서비스에만 가격을 붙였습니다. 새로고침 시각과 요청 번호는 답변에서 뺍니다. 결제 기록에는 실제로 요청한 주문만, 조회 내역에는 재사용까지 남습니다.",
      "Public data is free. Prices apply to an imagined two-venue alert service. Request IDs and check times are excluded from the answer. Payment records contain submitted orders only. The check history also includes reuse.",
      "公開情報は無料です。2会場の有無を知らせる架空のサービスだけに値段を付けます。照会時刻やIDは回答に含めません。決済記録は注文分、照会履歴は再利用分も含みます。",
    ),
  );
  put(
    "source",
    t("서울시 원자료 ↗", "Seoul open data ↗", "ソウル市の資料 ↗"),
  );
  put("history", t("조회 내역", "Checks", "照会履歴"));
  put("logSave", t("결제 기록", "Payment log", "決済記録"));
  put("policySave", t("결제 조건", "Policy", "支払い条件"));
}
function charts() {
  $("bars").replaceChildren();
  for (const [name, units] of [
    ["each", summary.queries],
    ["changes", summary.versions],
  ]) {
    const row = node("div", ""),
      top = node("div", "", "spread"),
      bar = node("div", "", "billBar"),
      fill = node("div", "");
    top.append(
      node(
        "span",
        $(name).textContent +
          " · " +
          t(units + "회", units + " bills", units + "回"),
      ),
      node("b", amount(units) + " MOC"),
    );
    fill.style.width = (units / summary.queries) * 100 + "%";
    bar.append(fill);
    row.append(top, bar);
    $("bars").append(row);
  }
}
const codes = ["2025-12-27", "2025-11-22", "2025-09-06"];
function ribbon() {
  const status = [
    t("미등록", "No listing", "未登録"),
    t("행사 등록", "Listed", "登録済み"),
    t("새로 등록", "New", "新規"),
  ];
  const venues = [
    t("야구장", "Stadium", "野球場"),
    t("체육관", "Arena", "体育館"),
  ];
  $("key").replaceChildren();
  for (const [i, cl] of ["", "yes", "fresh"].entries()) {
    const pill = node("span", status[i], cl);
    pill.prepend(node("i", ""));
    $("key").append(pill);
  }
  for (const [i, n] of [...$("rfDates").children].entries()) {
    n.textContent = [
      t("그대로", "No change", "変更なし"),
      t("한 번 변경", "One change", "変更1回"),
      t("두 번 변경", "Two changes", "変更2回"),
    ][i];
    mark(n, codes[i] === entry.date);
  }
  for (const [i, row] of entry.checks.entries()) {
    const block = $("ribbon").children[i];
    block.replaceChildren();
    block.className = i > step ? "later" : "";
    block.setAttribute("aria-current", String(i === step));
    const caption = lead(row.lead),
      desc = [caption, row.cutoff];
    block.append(
      node("b", caption),
      node("small", row.cutoff.slice(5).replace("-", "/")),
    );
    for (const [j, flag] of row.flags.entries()) {
      const fresh = flag && i !== 0 && !entry.checks[i - 1].flags[j];
      const item = node(
        "span",
        venues[j],
        "flag" + (flag ? " yes" : "") + (fresh ? " fresh" : ""),
      );
      item.insertAdjacentHTML(
        "afterbegin",
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
          icons[j] +
          "</svg>",
      );
      const hint = venues[j] + " · " + status[fresh ? 2 : Number(flag)];
      desc.push(hint);
      item.title = hint;
      block.append(item);
    }
    const charge = mode === "each" || row.changed;
    const display =
      i > step ? "···" : charge ? "0.300" : t("재사용", "Reuse", "再利用");
    block.append(node("time", display));
    block.setAttribute("aria-label", desc.concat(display).join(", "));
  }
  $("track").style.setProperty("--at", (step / 3) * 100 + "%");
  put(
    "rfPlay",
    clock !== null
      ? "Ⅱ " + t("일시 정지", "Pause", "停止")
      : "▶ " +
          (step === 3
            ? t("다시 보기", "Replay", "もう一度")
            : t("재생", "Play", "再生")),
  );
  put(
    "rfNext",
    step === 3
      ? t("처음으로", "Restart", "最初へ")
      : t("다음 →", "Next →", "次へ →"),
  );
  mark($("changes"), mode === "changes");
  mark($("each"), mode === "each");
}
function bill() {
  const rows = data.rows,
    last = rows.at(-1);
  const count = rows.filter((x) => !x.reuse).length,
    savings = rows.length - count;
  put(
    "calls",
    t(
      count + "회 결제",
      count + (count === 1 ? " payment" : " payments"),
      count + "回決済",
    ),
  );
  put("balance", data.snapshot.spent);
  put("compactTotal", data.snapshot.spent + " MOC");
  $("progress").style.width = (count / 4) * 100 + "%";
  put(
    "saved",
    t("매번 낼 때와 차이 ", "Saved vs. per check ", "毎回との差 ") +
      amount(savings) +
      " MOC",
  );
  const empty = t("조회 전", "Later", "照会前"),
    first = t("첫 답변", "First answer", "初回"),
    different = t("일정 변경", "New listing", "変更あり"),
    unchanged = t("같은 답변", "No change", "変更なし"),
    reused = t("이전 답변 사용", "Reused", "再利用");
  $("ledger").replaceChildren();
  for (const [i, row] of entry.checks.entries()) {
    const line = node(
      "div",
      "",
      i === step
        ? "active"
        : i > step
          ? "muted"
          : rows[i].reuse
            ? "reused"
            : "",
    );
    const state =
      i > step
        ? empty
        : i === 0
          ? first
          : row.changed
            ? different
            : rows[i].reuse
              ? reused
              : unchanged;
    line.append(
      node("span", lead(row.lead)),
      node("span", state),
      node("b", i > step ? "—" : rows[i].reuse ? "0.000" : "0.300"),
    );
    $("ledger").append(line);
  }
  const firstAnswer = t(
    "두 곳을 처음 확인했습니다.",
    "First check of both venues.",
    "2会場の初回確認です。",
  );
  const changed = t(
    "새 일정이 등록됐습니다.",
    "A new listing appeared.",
    "新しい予定が見つかりました。",
  );
  const saved = t(
    "답이 같아 다시 결제하지 않았습니다.",
    "Same answer, no second payment.",
    "同じ回答なので支払いはありません。",
  );
  const again = t(
    "같은 답에도 0.300 MOC를 냈습니다.",
    "The same answer cost another 0.300 MOC.",
    "同じ回答にもう一度0.300 MOCを払いました。",
  );
  put(
    "rfHeadline",
    step === 0
      ? firstAnswer
      : last.changed
        ? changed
        : last.reuse
          ? saved
          : again,
  );
  const observed = last.flags
    .map((v, i) =>
      v
        ? [t("야구장", "stadium", "野球場"), t("체육관", "arena", "体育館")][i]
        : null,
    )
    .filter(Boolean);
  const event = observed.length
    ? t("행사 등록 · ", "Listed · ", "登録あり · ") + observed.join(" + ")
    : t(
        "두 곳 모두 등록된 행사가 없습니다.",
        "Neither venue has a listing.",
        "両会場とも未登録です。",
      );
  const tip = last.reuse
    ? t(
        "이전에 받은 답을 다시 확인했습니다.",
        "The saved copy matched.",
        "保存した回答と一致しました。",
      )
    : t(
        "두 곳의 일정 확인 비용은 한 번에 0.300 MOC입니다.",
        "One check covers both venues for 0.300 MOC.",
        "2会場分で1回0.300 MOCです。",
      );
  put("reason", last.cutoff + "  ·  " + event + "   " + tip);
}
async function render(full = false) {
  const token = ++serial;
  data = null;
  $("error").hidden = true;
  for (const id of ["logSave", "policySave", "history"]) $(id).disabled = true;
  if (full) {
    labels();
    charts();
  }
  ribbon();
  const url = new URL(location.href);
  for (const [k, v] of Object.entries({
    lang,
    theme: dark ? "dark" : "light",
    date: entry.date,
    case: mode,
    step: step + 1,
  }))
    url.searchParams.set(k, v);
  try {
    history.replaceState(null, "", url);
  } catch {}
  try {
    const result = await replayVersions(entry.date, mode, step + 1);
    if (token !== serial) return;
    data = result;
    bill();
    for (const id of ["logSave", "policySave", "history"])
      $(id).disabled = false;
  } catch {
    if (token !== serial) return;
    stop();
    $("error").hidden = false;
    put(
      "error",
      t(
        "기록 검증을 마치지 못했습니다. 브라우저에서 다시 열어 주세요.",
        "Unable to verify. Reopen in a browser.",
        "記録を検証できません。ブラウザで開いてください。",
      ),
    );
  }
}
function pick(d) {
  entry = days.find((row) => row.date === d);
  choose(3, true);
}
const narrow = matchMedia("(max-width:810px)");
function layout() {
  const box = $("tariffs");
  if (narrow.matches) $("compactChoice").append(box);
  else $("agreement").after(box);
}
layout();
narrow.addEventListener("change", layout);
for (const day of days) $("rfDate").add(new Option(day.date, day.date));
for (const code of codes) {
  const b = node("button", "");
  b.onclick = () => pick(code);
  $("rfDates").append(b);
}
for (const i of [0, 1, 2, 3]) {
  const b = node("button", "");
  b.onclick = () => choose(i);
  $("ribbon").append(b);
}
$("rfDate").onchange = (e) => pick(e.target.value);
$("theme").onclick = () => {
  dark = !dark;
  render(true);
};
$("language").onchange = (e) => {
  lang = e.target.value;
  render(true);
};
for (const name of ["each", "changes"])
  $(name).onclick = () => {
    mode = name;
    choose(step);
  };
$("rfNext").onclick = () => choose((step + 1) % 4);
function tick() {
  step = (step + 1) % 4;
  clock = step === 3 ? null : setTimeout(tick, 2450);
  void render();
}
$("rfPlay").onclick = () => {
  if (clock !== null) {
    stop();
    ribbon();
  } else if (step === 3) tick();
  else {
    clock = setTimeout(tick, 2450);
    ribbon();
  }
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stop();
    ribbon();
  }
});
for (const [btn, key] of [
  ["logSave", "log"],
  ["policySave", "policy"],
  ["history", "rows"],
]) {
  $(btn).onclick = () => {
    if (!data) return;
    const text = key === "log" ? data.log : JSON.stringify(data[key], null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    a.download = "moc-" + entry.date + "-" + mode + "-" + key + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2500);
  };
}
render(true);
