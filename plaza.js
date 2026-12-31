import {
  $,
  t,
  lang,
  put,
  pressed,
  address,
  args,
  chrome,
  motion,
  saveFile,
  announce,
} from "./world-ui.js";
import { comparison, questionFor } from "./plaza-study.js";
import { country } from "./discovery-search.js";
import {
  cities,
  dates,
  compare,
  table,
  perTurn,
  targets,
  turns,
  conditions,
  thresholds,
  options,
  examples,
  timelineCsv,
  outcomeAt,
} from "./plaza-model.js";
import {
  names,
  ruleText,
  weatherText,
  calendar,
  stalls,
  points,
  local,
  nameOf,
  formatSum,
  terms,
  resultSummary,
  moment,
  footnotes,
} from "./plaza-copy.js";
import { view } from "./plaza-view.js";

const query = new URLSearchParams(location.search);
const read = (key, max, fallback) => {
  const value = query.get(key);
  return value !== null && /^\d{1,2}$/.test(value) && Number(value) < max
    ? Number(value)
    : fallback;
};
let config = options(Object.fromEntries(query));
if (!dates.includes(query.get("date")))
  config.date = examples(config.city).rain.date;
let current = read("turn", turns, turns - 1),
  selected = read("stall", 11, 0) - 1,
  flat = query.get("view") === "plan";
let against = ["last", "equal", "effort"].includes(query.get("compare"))
  ? query.get("compare")
  : "";
let playing = false,
  part = 1,
  raf = 0,
  previous = 0,
  previousPart = "";
let runs = compare(config),
  run = chosen(),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const scene = view({
  pause: stop,
  redraw: () => {
    stageUpdate();
  },
  select: selectStall,
});
const el = (name, caption = "", cls = "") => {
  const node = document.createElement(name);
  node.className = cls;
  node.textContent = caption;
  return node;
};
const cards = [
  [
    "saopaulo",
    "2025-05-10",
    "flat",
    [
      "일한 만큼 받을 때보다 나눠 받는 편이 나을까요?",
      "Is an equal split better than paying by effort?",
      "作業量より均等配分がいい？",
    ],
  ],
  [
    "singapore",
    "2025-05-18",
    "flat",
    [
      "모두 일해도 왜 다섯 곳만 열릴까요?",
      "Why only five stalls even if nobody rests?",
      "全員参加でも5店しか開けない理由は？",
    ],
  ],
  [
    "dubai",
    "2025-05-18",
    "trade",
    [
      "같은 날, 조립 담당자가 30점을 원한다면?",
      "Same day, but what if the builder needs 30?",
      "同じ日、組み立て担当が30点を求めたら？",
    ],
  ],
  [
    "london",
    "2025-11-14",
    "field",
    [
      "점검 담당자의 휴식이 늘면 누가 기다릴까요?",
      "Who waits when the inspector rests?",
      "点検担当が休むと誰が待つ？",
    ],
  ],
];
function chosen() {
  return runs.find((r) => r.config.policy === config.policy);
}
function bookmark() {
  address({
    ...config,
    compare: $("otherPolicy").value,
    turn: current,
    stall: selected + 1,
    view: flat ? "plan" : "3d",
  });
}
function optionsFor(key, choices, value) {
  const node = $(key);
  if (node.dataset.lang !== lang) {
    node.replaceChildren(...choices.map(([id, txt]) => new Option(txt, id)));
    node.dataset.lang = lang;
  }
  node.value = value;
}
function choose(params, link = false) {
  stop();
  if (params.city || params.date || params.rule || params.weather) against = "";
  else if (params.policy === against) against = config.policy;
  config = options({ ...config, ...params });
  if (params.city && !params.date)
    config.date = examples(config.city).rain.date;
  runs = compare(config);
  run = chosen();
  if ((params.city || params.date) && link) {
    selected = -1;
    current = turns - 1;
  }
  part = 1;
  render();
  if (link) {
    $("city").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}
function intro() {
  const c = run.city,
    sample = examples(c.id);
  const name = t("광장 만들기", "Market square", "広場づくり");
  put("navPlaza", name);
  put("navDiscover", t("도시 지도", "City map", "都市マップ"));
  put("globe", "← " + $("navDiscover").textContent);
  document.title = c[lang] + " · " + name + " · Parallel Cities";
  $("navDiscover").href = $("globe").href =
    "discover.html" + args() + "&city=" + c.id + "&study=plaza-" + c.id;
  $("weatherLink").href = $("navHome").href =
    "world.html" +
    args() +
    "&city=" +
    c.id +
    "&date=" +
    config.date +
    "&topic=water";
  put(
    "district",
    [...new Set([country(c.code, lang), c[lang]])].join(" · ") +
      "  /  " +
      t("협력 게임 · 12차례", "Co-op game · 12 rounds", "協力ゲーム · 全12回"),
  );
  put(
    "question",
    config.rule === "flat" && config.weather === "normal"
      ? t(...questionFor(runs))
      : t(
          "점수를 어떻게 나눠야 더 오래 영업할까요?",
          "Which split keeps stalls open longest?",
          "最も長く営業できる配分は？",
        ),
  );
  optionsFor(
    "city",
    cities
      .map((row) => [row.id, row[lang]])
      .sort((a, b) => a[1].localeCompare(b[1], lang)),
    c.id,
  );
  optionsFor(
    "date",
    dates.map((d) => [d, calendar(d)]),
    config.date,
  );
  optionsFor(
    "rule",
    conditions.map((id) => [id, ruleText()[id]]),
    config.rule,
  );
  optionsFor(
    "threshold",
    thresholds.map((id) => [id, weatherText()[id]]),
    config.weather,
  );
  const alt = sample.rain.date === config.date ? sample.dry : sample.rain;
  put(
    "pair",
    alt === sample.dry
      ? t("비가 적은 날", "Drier day", "雨の少ない日")
      : sample.rain.closures
        ? t("수리 많은 날", "Repair day", "修理の多い日")
        : t("첫 비교일", "First date", "最初の日"),
  );
  $("pair").onclick = () => choose({ date: alt.date });
  for (const [id, value] of Object.entries({
    city: t("도시", "City", "都市"),
    date: t("현지 날짜", "Local date", "現地の日付"),
    cursor: t("작업 시간", "Work hour", "作業時間"),
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("시점 복원", "Reset view", "視点を戻す"),
    market: t(
      "가판대 선택 · 드래그 또는 방향키로 회전",
      "Select a stall · drag or use arrows to orbit",
      "屋台を選択 · ドラッグまたは矢印で回転",
    ),
    download: t(
      "전체 점수 기록 저장",
      "Download all score records",
      "配点記録を保存",
    ),
    chartDownload: t("36개 도시 저장", "Download 36 cities", "36都市を保存"),
  }))
    announce(id, value);
  for (const [id, value] of Object.entries({
    chartTitle: t(
      names()[config.policy] + " · 영업 중",
      names()[config.policy] + " · Open",
      names()[config.policy] + " · 営業",
    ),
    plan: t("배치도", "Plan", "平面図"),
    previous: t("← 이전", "← Back", "← 前へ"),
    next: t("다음 →", "Next →", "次へ →"),
    policies: t(
      "점수 배분을 바꿔 보세요",
      "Try a different split",
      "点の配分を変える",
    ),
    unit: t("누적 영업 횟수", "Daily slots", "1日の営業枠"),
    ruleTitle: t("쉬는 기준", "Rest threshold", "休憩の基準"),
    wetTitle: t("휴업 강수 기준", "Rain trigger", "雨の基準"),
    explore: t("가판대 추적", "Follow a stall", "屋台を追う"),
    focusHint: t("번호 선택", "Select a number", "番号を選択"),
    onMap: t("다른 도시에서는?", "Try another market", "ほかの都市では？"),
    credits: t(
      "날씨 기록과 게임 규칙",
      "Weather and rules",
      "気象記録とルール",
    ),
    how: t(
      "집계 방식과 비교일 보기",
      "How points and dates work",
      "集計と比較日の選び方",
    ),
    clear: t("처음부터", "Reset", "初期設定"),
    weatherLink: t(
      "같은 날 빗물 저장 실험 →",
      "Try a rain tank that day →",
      "同じ日の雨水利用 →",
    ),
    other: t("다음 도시 →", "Next city →", "次の都市 →"),
  }))
    put(id, value);
}
function decisions() {
  const split = $("payout");
  if (!split.childElementCount)
    for (const row of runs) {
      const button = el("button"),
        ribbon = el("span", "", "ribbon");
      ribbon.append(el("i"));
      button.dataset.policy = row.config.policy;
      button.append(el("b"), el("small"), el("strong"), ribbon);
      button.onclick = () => choose({ policy: button.dataset.policy });
      split.append(button);
    }
  runs.forEach((v, i) => {
    const button = split.children[i],
      f = v.final;
    const small = t(
      "마감 " + stalls(f.open) + " · 휴식 " + f.rests + "회",
      f.open + " open · " + f.rests + (f.rests === 1 ? " rest" : " rests"),
      "終了時" + stalls(f.open) + " · 休憩" + f.rests + "回",
    );
    button.firstChild.textContent = names()[v.config.policy];
    button.querySelector("small").textContent = small;
    button.querySelector("strong").textContent = formatSum(f.provided);
    button.querySelector("i").style.width = (f.provided / 55) * 100 + "%";
    pressed(button, config.policy === v.config.policy);
  });
  put(
    "payoutLabel",
    t(
      "매시간 영업 중인 가판대 수를 더합니다.",
      "Add the stall counts at the end of each round.",
      "各回の営業中の店数を合計します。",
    ),
  );
  put("terms", terms(config.policy));
  const [head, explain] = resultSummary(run, runs);
  put("conclusion", head);
  put("reason", explain);
  const rest = config.rule === "always";
  put(
    "compareDay",
    rest
      ? t("16점 미만이면 쉬기", "Rest below 16 points", "16点未満で休む")
      : t(
          "쉬지 않을 때와 비교",
          "Compare without breaks",
          "休まない場合と比較",
        ),
  );
}
// Compare parallel runs at identical local hours. The work assignment may
// diverge several rounds before the stall count does.
function explainSplit() {
  const { a, b, work, payment, crossing, at } = comparison(
    runs,
    config.policy,
    against,
  );
  const labels = names(),
    left = labels[a.config.policy],
    right = labels[b.config.policy];
  put("fixed", left);
  const other = $("otherPolicy");
  other.replaceChildren(
    ...runs
      .filter((row) => row !== a)
      .map((row) => new Option(labels[row.config.policy], row.config.policy)),
  );
  other.value = b.config.policy;
  announce(
    "otherPolicy",
    t("비교할 배분 방식", "Compare with", "比較する配分"),
  );
  other.onchange = () => {
    against = other.value;
    explainSplit();
    markHour();
    bookmark();
  };
  $("switchRow").onclick = () => {
    against = a.config.policy;
    choose({ policy: b.config.policy });
  };
  announce(
    "switchRow",
    t("두 방식의 순서 바꾸기", "Swap rows", "上下を入れ替え"),
  );
  const time = (i) => local(a, i),
    visible = work >= 0;
  put(
    "forkTitle",
    crossing >= 0
      ? t(
          time(crossing) + "부터 영업 중인 가판대 수가 달라집니다",
          "First difference in open stalls at " + time(crossing),
          time(crossing) + "に営業中の店数に差が出ます",
        )
      : visible
        ? t(
            "작업은 달라도 영업 횟수는 같아요",
            "Different work, same opening times",
            "作業は違っても営業枠は同じ",
          )
        : t(
            "점수가 달라도 작업은 같습니다",
            "Same work, different points",
            "配分が違っても作業は同じ",
          ),
  );
  const focus = [a, b].map((r) => r.frames[at]);
  let cause;
  if (work >= 0) {
    const x = a.frames[work],
      y = b.frames[work];
    cause = [a, b]
      .map((rests, k) => {
        const sources = k ? [y, x] : [x, y];
        const workers = ["supply", "build", "service"].flatMap((key, i) =>
          !sources[0].ready[i] && sources[1].ready[i]
            ? [
                labels[key] +
                  " (" +
                  points(rests.frames[work - 1].awards[i]) +
                  ")",
              ]
            : [],
        );
        if (!workers.length) return "";
        const how = labels[rests.config.policy];
        const roles = workers.join(", ");
        return t(
          how +
            " 방식에서 " +
            roles +
            " 담당자가 " +
            time(work) +
            "에 쉽니다. ",
          "Under “" +
            how +
            "”, " +
            roles +
            " " +
            (workers.length === 1 ? "sits" : "sit") +
            " out at " +
            time(work) +
            ". ",
          "「" +
            how +
            "」では" +
            roles +
            "の担当が" +
            time(work) +
            "に休みます。",
        );
      })
      .join("");
  } else
    cause = t(
      "같은 시간에 같은 일을 합니다. ",
      "Both teams complete the same tasks at the same times. ",
      "各時刻の作業は同じです。",
    );
  if (crossing >= 0) {
    cause += t(
      time(at) +
        " 기준 영업 중인 가판대는 " +
        left +
        " " +
        stalls(focus[0].open) +
        ", " +
        right +
        " " +
        stalls(focus[1].open) +
        "입니다.",
      "At " +
        time(at) +
        " the counts are " +
        focus[0].open +
        " and " +
        focus[1].open +
        ", respectively.",
      time(at) +
        "の営業店数は「" +
        left +
        "」が" +
        stalls(focus[0].open) +
        "、「" +
        right +
        "」が" +
        stalls(focus[1].open) +
        "です。",
    );
  } else if (
    a.final.repairs &&
    a.final.repairs === b.final.repairs &&
    a.final.repairs + a.final.open === 10 &&
    b.final.repairs + b.final.open === 10
  ) {
    cause += t(
      "두 팀 모두 점검·수리 10차례 중 " +
        a.final.repairs +
        "차례를 비가림에 써서, 새로 연 곳은 " +
        stalls(a.final.open) +
        "뿐입니다.",
      "Each crew spends " +
        a.final.repairs +
        " of its 10 service turns on rain covers, leaving " +
        a.final.open +
        " for new stalls.",
      "どちらも点検・修理10回のうち" +
        a.final.repairs +
        "回は雨よけで、新規開店は" +
        stalls(a.final.open) +
        "だけです。",
    );
  } else
    cause += t(
      "두 방식 모두 하루 동안 " + formatSum(a.final.provided) + " 영업합니다.",
      "Both deliver " + formatSum(a.final.provided) + " today.",
      "いずれも1日" + formatSum(a.final.provided) + "です。",
    );
  put("cause", cause);
  const wet = a.wet,
    stopped = a.final.stopped,
    waiting = a.final.closures;
  const unaffected = wet - stopped;
  const reason =
    wet > 0
      ? t(
          "기준에 닿은 " +
            wet +
            "차례 중 " +
            stopped +
            "차례에 문을 닫았습니다. " +
            (unaffected
              ? "나머지 " +
                unaffected +
                "차례에는 영업 중인 가판대가 없거나 모두 비가림이 있었습니다. "
              : "") +
            (waiting ? "마감 때 " + waiting + "곳이 수리를 기다렸습니다." : ""),
          wet +
            " rain triggers, " +
            stopped +
            " closures. " +
            (unaffected
              ? "In " +
                unaffected +
                " of those rounds no open stall needed cover. "
              : "") +
            (waiting ? waiting + " still closed at the end." : ""),
          "基準に達した" +
            wet +
            "回のうち休業は" +
            stopped +
            "回。" +
            (unaffected
              ? "残り" +
                unaffected +
                "回は営業中の屋台がないか、すべて雨よけ付きでした。"
              : "") +
            (waiting ? "終了時に" + waiting + "店が修理待ちでした。" : ""),
        )
      : t(
          config.weather === "dry"
            ? "비로 인한 휴업을 제외했습니다."
            : "이날은 비 때문에 문을 닫은 곳이 없습니다.",
          config.weather === "dry"
            ? "Rain closures are disabled."
            : "No rain closures on this date.",
          config.weather === "dry"
            ? "雨による休業は無効です。"
            : "この日は雨による休業がありません。",
        );
  put("rainNote", reason.trim());
  const jump = (id, when, action) => {
    const e = $(id);
    e.hidden = when < 0;
    if (!e.hidden) {
      put(id, time(when) + " · " + action + " →");
      e.onclick = () => {
        selected = -1;
        seek(when);
        showDay();
      };
    }
  };
  jump(
    "startWork",
    work >= 0 ? work : payment,
    work >= 0
      ? t("작업 비교", "Jobs", "作業")
      : t("배분 비교", "Shares", "配分"),
  );
  jump(
    "startGap",
    crossing !== work ? crossing : -1,
    t("영업 비교", "Open stalls", "営業"),
  );
  const root = $("race");
  root.replaceChildren(
    ...a.frames.map((v, i) => {
      const w = b.frames[i],
        button = el("button");
      button.append(
        el("small", time(i).slice(0, 2)),
        el("b", v.open),
        el("b", w.open),
      );
      button.dataset.diff = String(v.open !== w.open);
      button.title =
        time(i) +
        " · " +
        left +
        " " +
        stalls(v.open) +
        " / " +
        right +
        " " +
        stalls(w.open);
      button.setAttribute("aria-label", button.title);
      button.onclick = () => {
        selected = -1;
        seek(i);
        showDay();
      };
      return button;
    }),
  );
  put(
    "compareTip",
    t(
      "위는 " +
        left +
        ", 아래는 " +
        right +
        "입니다. 시각을 누르면 그때의 광장이 보입니다.",
      "Top row · " +
        left +
        ". Bottom row · " +
        right +
        ". Select an hour to see the square.",
      "上段は「" +
        left +
        "」、下段は「" +
        right +
        "」。時刻を押すとその時の広場に戻ります。",
    ),
  );
}
function markHour() {
  [...$("race").children].forEach((e, i) =>
    e.setAttribute("aria-current", String(current === i)),
  );
}
function paintChart() {
  const root = $("spark");
  const base = t(
    "파란 선은 강수 기준 이상",
    "Blue line · rain trigger",
    "青線 · 雨の基準以上",
  );
  put(
    "cloudKey",
    config.weather === "dry"
      ? t("비 영향 끔", "Rain off", "雨の影響なし")
      : base,
  );
  run.frames.forEach((v, i) => {
    let b = root.children[i];
    if (!b) {
      b = el("button");
      b.append(el("span"), el("div", "", "trace"));
      b.lastChild.append(el("i"));
      b.onclick = () => seek(i);
      root.append(b);
    }
    b.dataset.wet = String(v.wet);
    b.firstChild.textContent = String(v.hour).padStart(2, "0");
    b.querySelector("i").style.height = v.open * 10 + "%";
    b.setAttribute(
      "aria-label",
      (b.title =
        local(run, i) +
        " · " +
        stalls(v.open) +
        " · " +
        v.rain.toFixed(2) +
        " mm"),
    );
  });
}

function glyph(status) {
  const box =
    '<rect x="5" y="9" width="34" height="23" rx="3"/><path d="M5 15h34M18 9v23m8-23v23"/>';
  let tent = '<path d="M5 31h34M8 31V13h28v18M8 23h28"/>';
  if (["open", "covered", "closed"].includes(status))
    tent += '<path d="M2 14 9 5h26l7 9H2Zm12-1 2-8m14 8-2-8M22 5v9"/>';
  if (status === "closed")
    tent += '<path d="m16 17 12 10m-12 0 12-10" stroke-width="3"/>';
  if (status === "covered") tent += '<path d="M3 11h38M3 7h38M11 2h22"/>';
  if (status === "open") tent += '<path d="M13 20h5m2 0h5m2 0h5"/>';
  const body =
    status === "empty"
      ? '<rect x="6" y="10" width="32" height="20" rx="2" stroke-dasharray="4 4"/>'
      : status === "crate"
        ? box
        : tent;
  return (
    '<svg viewBox="0 0 44 37" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    body +
    "</svg>"
  );
}
function cells(grid, states) {
  const root = $(grid);
  states.forEach((state, i) => {
    let b = root.children[i];
    if (!b) {
      b = el("button", "", "tile");
      b.onclick = () => selectStall(i);
      root.append(b);
    }
    if (b.dataset.tile !== state || b.lang !== lang) {
      b.dataset.tile = state;
      b.lang = lang;
      b.innerHTML = glyph(state);
      const label = names()[state];
      b.prepend(el("small", String(i + 1)));
      b.append(el("span", label));
      b.setAttribute("aria-label", nameOf(i) + " · " + label);
    }
    pressed(b, i === selected);
  });
}
function selectStall(i) {
  if (playing) stop();
  selected = i;
  part = 1;
  refresh(true);
}
function stageUpdate() {
  scene({ run, turn: current, part, selected, playing, flat });
}
function stallStory(frame, states) {
  const slot =
    selected < 0
      ? frame.soaked >= 0
        ? frame.soaked
        : (frame.actions.at(-1)?.slot ?? 0)
      : selected;
  const changes = run.frames.flatMap((item, i) => {
    const did = item.actions.find((a) => a.slot === slot);
    const list = [];
    if (item.soaked === slot) list.push({ i, text: names().closed });
    if (did) list.push({ i, text: names()[did.task] });
    return list;
  });
  const stamp = nameOf(slot) + " · " + names()[states[slot]];
  const note = changes.length
    ? changes.map((x) => local(run, x.i) + " " + x.text).join(" → ")
    : t(
        "오늘은 이곳에 자재가 도착하지 않았습니다.",
        "No deliveries here today.",
        "今日はまだ資材が届いていません。",
      );
  $("detail").replaceChildren(
    el("b", stamp),
    el(
      "p",
      changes.length
        ? t("하루 이력 · ", "Day history · ", "1日の履歴 · ") + note
        : note,
    ),
  );
  const change = changes.find((x) => x.i > current) ?? changes[0];
  $("jump").hidden = !change;
  if (change) {
    put("jump", local(run, change.i) + " · " + change.text + " →");
    $("jump").onclick = () => {
      selected = slot;
      seek(change.i);
      showDay();
    };
  }
}
function record() {
  const f = run.frames[current],
    labels = names();
  put(
    "ledgerTitle",
    local(run, current) +
      " · " +
      t("차례별 결과", "End of round", "この回の結果"),
  );
  const rows = ["supply", "build", "service"].map((key, i) => {
    const action = f.actions.find((a) => a.crew === i);
    const line = el("div", "", "worker");
    line.dataset.id = i;
    let status = action
      ? nameOf(action.slot) + " · " + labels[action.task]
      : !f.ready[i]
        ? t("이번 차례 휴식", "Resting", "今回は休憩")
        : t("일감 대기", "Waiting for work", "作業待ち");
    const next = f.next[i]
      ? t(" · 다음은 휴식", " · Rest next", " · 次は休憩")
      : "";
    const entry = el("span", status + next);
    if (f.next[i] || !f.ready[i]) entry.dataset.rest = "yes";
    line.append(
      el("b", labels[key]),
      el("strong", "+" + points(f.awards[i])),
      entry,
      el("small", t("합계 ", "Total ", "計 ") + points(f.points[i])),
    );
    return line;
  });
  $("ledger").replaceChildren(...rows);
  const total = f.points.reduce((a, b) => a + b);
  put(
    "totals",
    t(
      "지금까지 " +
        total +
        "점 배분 · 미배분 " +
        f.unallocated +
        "점 · 하루 한도 720점",
      total +
        " distributed · " +
        f.unallocated +
        " unused so far · 720 daily cap",
      "配分済み" +
        total +
        "点 · 現在未配分" +
        f.unallocated +
        "点 · 1日720点まで",
    ),
  );
}
function refreshOther() {
  const f = run.frames[current];
  record();
  stallStory(f, outcomeAt(run, current, part));
  markHour();
  const visit = [...$("spark").children];
  visit.forEach((n, i) =>
    n.setAttribute("aria-current", String(current === i)),
  );
  $("cursor").value = current;
  $("cursor").setAttribute("aria-valuetext", local(run, current));
  $("previous").disabled = current === 0;
  $("next").disabled = current === turns - 1;
  $("weather").dataset.wet = $("scene").dataset.wet = String(f.wet);
  put(
    "weather",
    t("강수 ", "Rain ", "降水 ") +
      f.rain.toFixed(2) +
      " mm" +
      (f.wet ? " · " + t("작업 영향", "Wet round", "影響あり") : ""),
  );
  const events = run.frames.filter(
    (frame) =>
      frame.soaked >= 0 || frame.actions.some((a) => a.task === "cover"),
  );
  const goal = events.find((v) => v.index > current) ?? events[0];
  const label = goal
    ? t("다음 수리 상황", "Next repair", "次の修理")
    : t("첫 영업 시점", "First opening", "初開店");
  put("event", label);
  $("event").onclick = () =>
    seek(goal?.index ?? run.frames.find((x) => x.open)?.index ?? 0);
  put(
    "turnLabel",
    t("모의 시각", "Local round", "現地時刻") + " · " + (current + 1) + "/12",
  );
}
function refresh(save = false) {
  const f = run.frames[current];
  const states = outcomeAt(run, current, part);
  $("scene").dataset.light =
    f.sun > 80 ? "day" : f.hour >= 17 ? "evening" : "shade";
  const open = states.filter((s) => s === "open" || s === "covered").length;
  put(
    "score",
    t(
      "영업 " + open + " / 10곳",
      "Open " + open + " / 10",
      "営業 " + open + " / 10店",
    ),
  );
  const auto = selected < 0;
  put(
    "timeHere",
    auto
      ? t("가판대 선택", "Select a stall", "屋台を選択")
      : nameOf(selected) + " · " + names()[states[selected]],
  );
  cells("lotGrid", states);
  cells("board", states);
  put("now", local(run, current));
  const nowDoing =
    playing && motion
      ? f.actions.find((a) => part < [0.2, 0.5, 0.83][a.crew])
      : null;
  put(
    "caption",
    nowDoing
      ? nameOf(nowDoing.slot) +
          " · " +
          names()[nowDoing.task] +
          t(" 중", " in progress", "中")
      : moment(run, f),
  );
  refreshOther();
  stageUpdate();
  put(
    "run",
    playing
      ? t("Ⅱ 일시정지", "Ⅱ Pause", "Ⅱ 一時停止")
      : current === turns - 1
        ? t("▶ 하루 재생", "▶ Play day", "▶ 1日を再生")
        : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
  if (save) bookmark();
}
function showDay() {
  const rect = $("day").getBoundingClientRect();
  if (rect.top < -4 || rect.bottom > innerHeight)
    $("day").scrollIntoView({ behavior: "instant", block: "start" });
}
function seek(turn) {
  stop();
  current = Math.max(0, Math.min(turns - 1, turn));
  part = 1;
  refresh(true);
}
function stop() {
  if (!playing) return;
  playing = false;
  cancelAnimationFrame(raf);
  part = 1;
  refresh(true);
}
function advance(ms) {
  if (!playing) return;
  if (!previous) previous = ms;
  const f = (ms - previous) / 1850;
  if (f >= 1) {
    if (current === turns - 1) {
      stop();
      return;
    }
    previous = ms;
    current++;
    part = motion ? 0 : 1;
    refresh();
    previousPart = "";
  } else part = motion ? f : 1;
  const key = [current, part >= 0.2, part >= 0.5, part >= 0.83].join();
  if (key !== previousPart) {
    previousPart = key;
    refresh();
  } else if (motion) stageUpdate();
  raf = requestAnimationFrame(advance);
}
$("run").onclick = () => {
  if (playing) {
    stop();
    return;
  }
  if (current === turns - 1) current = 0;
  selected = -1;
  playing = true;
  previous = 0;
  previousPart = "";
  part = motion ? 0 : 1;
  refresh();
  raf = requestAnimationFrame(advance);
};
$("cursor").oninput = () => seek(Number($("cursor").value));
$("previous").onclick = () => seek(current - 1);
$("next").onclick = () => seek(current + 1);
$("three").onclick = () => {
  flat = false;
  refresh(true);
};
$("plan").onclick = () => {
  flat = true;
  refresh(true);
};

let cached = "";
function report() {
  const cachekey = [
    config.date,
    config.rule,
    config.weather,
    config.city,
    lang,
  ].join("|");
  if (cachekey === cached) return;
  cached = cachekey;
  const rows = table(config),
    fields = names();
  const picks = cards.map(([id, date, rule, text]) => {
    const button = el("button");
    const city = cities.find((c) => c.id === id);
    button.dataset.city = id;
    button.append(
      el("b", city[lang] + " ↗"),
      el("small", calendar(date) + " · " + ruleText()[rule]),
      el("span", t(...text)),
    );
    button.onclick = () =>
      choose(
        { city: id, date, rule, policy: "equal", weather: "normal" },
        true,
      );
    return button;
  });
  $("stories").replaceChildren(...picks);
  put(
    "tableHelp",
    t(
      "도시를 누르면 해당 사례의 날짜와 참여 조건을 불러옵니다. 매시간 한 번씩 영업 중인 가판대 수를 더합니다.",
      "Choose a case to load the date and participation settings. Each stall open at the end of a round counts as one slot.",
      "都市を選ぶと日付と参加条件が変わります。各回の終了時に営業中の1店を1枠と数えます。",
    ),
  );
  put(
    "allHead",
    t(
      "지금 조건으로 36개 도시 비교",
      "Compare all 36 with these settings",
      "現在の条件で36都市を比較",
    ) +
      " · " +
      calendar(config.date),
  );
  const list = rows.map((r, i) => {
    const b = el("button");
    b.dataset.city = r.id;
    if (r.id === config.city) b.setAttribute("aria-current", "true");
    const title = cities[i][lang];
    b.append(
      el("b", title),
      el(
        "small",
        t("강수 적용 " + r.wet + "회", r.wet + " wet", "雨" + r.wet + "回"),
      ),
      el("span", r.values.join("  /  ")),
    );
    b.title =
      title +
      " · " +
      runs
        .map((x, j) => fields[x.config.policy] + " " + formatSum(r.values[j]))
        .join(" · ");
    b.setAttribute("aria-label", b.title);
    b.onclick = () => choose({ city: r.id, date: config.date }, true);
    return b;
  });
  const key = el(
    "p",
    runs.map((x) => fields[x.config.policy]).join("  /  ") +
      " · " +
      t(
        "순서대로 누적 영업 횟수",
        "service slots, in order",
        "左から営業枠の合計",
      ),
  );
  key.style.gridColumn = "1 / -1";
  $("library").replaceChildren(key, ...list);
  $("chartDownload").onclick = () => {
    const lines = [
      "city,date,rule,weather,wet_turns,last_slots,equal_slots,effort_slots",
    ];
    for (const r of rows)
      lines.push(
        [
          r.id,
          config.date,
          config.rule,
          config.weather,
          r.wet,
          ...r.values,
        ].join(","),
      );
    saveFile("plaza-" + config.date + ".csv", lines.join("\r\n") + "\r\n");
  };
  put(
    "evidence",
    t(
      "기상 격자 추정치로 광장을 재구성했습니다. 가판대, 휴업 강수 기준, 작업자와 점수는 게임 설정입니다. 실제 운영 성과나 참여자의 동기를 나타내지 않습니다.",
      "Weather comes from historical grid estimates. The square, rain rules, workers and points are fictional. The game does not estimate actual markets or motivation.",
      "過去の格子気象データを利用しています。広場や開店条件、作業者、得点はゲームの設定です。実際の市場や人の動機を推定するものではありません。",
    ) +
      " " +
      run.city.tz +
      " · " +
      run.city.xy.slice().reverse().join(", ") +
      " · NASA POWER",
  );
  $("limits").replaceChildren(...footnotes().map((txt) => el("p", txt)));
}
function render() {
  chrome("navPlaza", () => {
    stop();
    render();
  });
  intro();
  decisions();
  explainSplit();
  paintChart();
  refresh(true);
  report();
  document.body.dataset.ready = "true";
}
$("city").onchange = () => choose({ city: $("city").value });
$("date").onchange = () => choose({ date: $("date").value });
$("rule").onchange = () => choose({ rule: $("rule").value });
$("threshold").onchange = () => choose({ weather: $("threshold").value });
$("compareDay").onclick = () =>
  choose({ rule: config.rule === "always" ? "flat" : "always" });
$("download").onclick = () =>
  saveFile(
    "plaza-" + config.city + "-" + config.date + ".csv",
    timelineCsv(config),
  );
$("clear").onclick = () =>
  choose(
    { city: config.city, rule: "flat", policy: "equal", weather: "normal" },
    true,
  );
$("other").onclick = () =>
  choose(
    {
      city: cities[(cities.indexOf(run.city) + 1) % cities.length].id,
      date: config.date,
    },
    true,
  );
render();
