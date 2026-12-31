import {
  $,
  put,
  t,
  lang,
  chrome,
  announce,
  pressed,
  dark,
  motion,
  address,
  args,
  saveFile,
} from "./world-ui.js";
import { diorama } from "./world-stage.js";
import { civicScene, groupColors } from "./budget-stage.js";
import {
  newYork,
  helsinki,
  progress,
  initial,
  serialize,
  cities,
  districts,
  caps,
  rounds,
  areas,
  years,
  scopes,
  themes,
  modes,
} from "./budget-model.js";
import {
  names,
  prompts,
  nyLabel,
  areaNames,
  helYear,
  progressNames,
  codes,
  scopeNames,
  topics,
  sources,
  odbl,
  notes,
} from "./budget-copy.js";

const q = new URLSearchParams(location.search);
const state = initial(q);
let focus = 0,
  records = [],
  dataset,
  stage,
  exportRows = [],
  previous = "",
  active = true;
const model = $("view"),
  flat = $("flat");
const node = (tag, cls = "", text = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
};
const formatted = (n, decimals = 0) =>
  n.toLocaleString(lang, { maximumFractionDigits: decimals });
const money = (n, euro = false) => (euro ? "€" : "$") + formatted(n, 2);
const eur = (n) => money(n, true);
const count = (n) =>
  t(
    formatted(n) + "건",
    formatted(n) + (n === 1 ? " project" : " projects"),
    formatted(n) + "件",
  );
const votes = (n) =>
  t(
    formatted(n) + "표",
    formatted(n) + (n === 1 ? " mark" : " marks"),
    formatted(n) + "票",
  );
const edition = (year) =>
  year
    ? t(year + "년", String(year), year + "年")
    : t("전체 연도", "All years", "全年度");
const district = (n) => t(n + "선거구", "District " + n, "第" + n + "選挙区");
const pct = (n) => (n === null ? "—" : formatted(n, 1) + "%");
const yes = (value) => (value ? 1 : 0);
const colour = (i) => "#" + groupColors[i].toString(16).padStart(6, "0");
const pad = (n) => String(n).padStart(2, "0");
const link = (caption, href) => {
  const a = node("a", "", caption + " ↗");
  a.href = href;
  a.rel = "noopener noreferrer";
  a.target = "_blank";
  return a;
};
function select(id, items, value, label, apply) {
  const el = $(id);
  el.replaceChildren(...items.map((i) => new Option(label(i), i)));
  el.value = String(value);
  el.onchange = () => {
    apply(Number(el.value));
    focus = 0;
    render();
  };
}
function switcher(options, selection, apply) {
  const box = $("switcher");
  box.replaceChildren(
    ...options.map(([id, label]) => {
      const b = node("button", "", label);
      b.id = "option-" + id;
      pressed(b, id === selection);
      b.onclick = () => {
        apply(id);
        render();
      };
      return b;
    }),
  );
}
function meter(label, data, value, scale, highlight, extra = 0) {
  const bar = node("div", "meter" + (highlight ? "" : " secondary"));
  const top = node("div");
  top.append(node("span", "", label), node("b", "", data));
  const line = node("div", "meterLine");
  line.setAttribute("aria-hidden", "true");
  for (const [key, number] of [
    [false, value],
    [true, extra],
  ]) {
    if (!number) continue;
    const f = node("i", key ? "extra" : "");
    f.style.width = pctWidth(number, scale);
    line.append(f);
  }
  bar.append(top, line);
  $("compareList").append(bar);
}
function pctWidth(n, d) {
  return (d ? Math.min(100, (100 * n) / d) : 0) + "%";
}
function outcome(lead, info, title, explanation, alert = false) {
  put("lead", lead);
  put("explain", info);
  put("noteTitle", title);
  put("consequence", explanation);
  $("lead").classList.toggle("over", alert);
}
function cityHeading() {
  const city = state.city;
  chrome("navBudget", render);
  put(
    "motion",
    motion
      ? t("Ⅱ 일시정지", "Ⅱ Pause", "Ⅱ 停止")
      : t("▶ 움직임", "▶ Motion", "▶ 再生"),
  );
  announce(
    "motion",
    motion
      ? t("모형 움직임 끄기", "Pause the street activity", "街の動きを止める")
      : t("모형 움직임 켜기", "Start the street activity", "街を動かす"),
  );
  put("fold", t("접기", "Hide", "閉じる"));
  const title = names()[city],
    topic = t("주민참여예산", "Civic budgets", "参加型予算");
  document.title = prompts()[city] + " · " + title + " · Parallel Cities";
  put("prompt", prompts()[city]);
  put(
    "record",
    topic +
      " · " +
      (city === "ny"
        ? 2017
        : city === "hel"
          ? helYear(state.round)
          : edition(state.year)),
  );
  put("navBudget", t("예산", "Budget", "予算"));
  put("stories", t("← 해외 사례", "← City stories", "← 海外の事例"));
  put("return", t("← 다른 도시 보기", "← More stories", "← 他の都市を見る"));
  let back = "guide.html" + args();
  if (
    q.get("from") === "guide" &&
    /^[a-z]+-[a-z]+$/.test(q.get("story") || "")
  ) {
    const kept = new URLSearchParams();
    for (const [k, pattern] of Object.entries({
      story: /^[a-z]{2,12}-[a-z]{2,26}$/,
      side: /^[01]$/,
      at: /^\d{1,3}$/,
      trip: /^[a-z]{3,12}$/,
      picks: /^[abc-]{6}$/,
      details: /^1$/,
    })) {
      if (pattern.test(q.get(k) || "")) kept.set(k, q.get(k));
    }
    back += "&" + kept + "#explore";
  }
  $("navGuide").href = back;
  if (q.get("from") === "discover") {
    const place = { ny: "newyork", hel: "helsinki", paris: "paris" }[city];
    back =
      "discover.html" + args() + "&city=" + place + "&study=budget-" + place;
    put("stories", t("← 도시 지도", "← City map", "← 都市マップ"));
  }
  for (const id of ["stories", "return"]) $(id).href = back;
  announce("chapters", t("도시 선택", "Choose a city", "都市を選ぶ"));
  for (const id of cities) {
    $(id).querySelector("span").textContent = names()[id];
    pressed($(id), city === id);
  }
  const other = cities[(cities.indexOf(city) + 1) % 3];
  put(
    "advance",
    names()[other] +
      " · " +
      {
        ny: t("사업 고르기", "Allocate funds", "事業を選ぶ"),
        hel: t("비용 인상 실험", "Test rising costs", "費用増を試算"),
        paris: t("사업 진행 확인", "Track progress", "進捗を確認"),
      }[other] +
      " →",
  );
  $("advance").onclick = () => switchCity(other, true);
  $("top").dataset.city = city;
  $("which").hidden = city !== "paris";
  $("costTest").hidden = city !== "hel";
  $("switcher").hidden = city === "hel";
  $("ownControls").hidden = city !== "ny" || state.mode !== "own";
  $("take").hidden = city !== "ny";
  put("default", t("처음 조건", "Reset", "初期設定"));
  put("download", t("CSV 받기", "Save CSV", "CSV保存"));
  put("up", t("위로 ↑", "Top ↑", "上へ ↑"));
  put("show", t("세부 내역 보기 ↓", "View records ↓", "明細を見る ↓"));
  put(
    "why",
    t("자료를 어떻게 읽나요?", "How to read these records", "データの見方"),
  );
  $("detail").replaceChildren(...notes()[city].map((r) => node("p", "", r)));
  const [name, source, ref] = sources[city];
  put("sourceLabel", t("원자료", "Source", "出典"));
  put("link", name + (city === "ny" ? "" : " · ODbL 1.0") + " ↗");
  $("link").href = source;
  $("refs").replaceChildren(
    link(t("자료 설명", "Source notes", "資料の説明"), ref),
  );
  if (city !== "ny") $("refs").append(link("ODbL 1.0", odbl));
  for (const [id, label] of Object.entries({
    in: t("확대", "Zoom in", "拡大"),
    out: t("축소", "Zoom out", "縮小"),
    reset: t("시점 초기화", "Reset camera", "視点を戻す"),
    back: t("이전 항목", "Previous item", "前の項目"),
    forward: t("다음 항목", "Next item", "次の項目"),
    mapKeys: t("3D 보기", "3D view", "3D表示"),
  }))
    announce(id, label);
}

function drawNY() {
  const { district: d, cap, mode } = state;
  const r = (dataset = newYork(d, cap, state.selection));
  state.selection = r.selection;
  put("caseLabel", t("선거구", "Council district", "選挙区"));
  put("scopeLabel", t("가상 예산", "Test budget", "仮の予算"));
  select("edition", districts, d, district, (v) => {
    state.district = v;
    state.selection = [];
    state.mode = "votes";
  });
  select(
    "section",
    caps,
    cap,
    (n) => money(n),
    (v) => {
      state.cap = v;
    },
  );
  put(
    "action",
    t(
      "예산을 어떻게 나눌까요?",
      "Which projects would you fund?",
      "どの事業に予算を使う？",
    ),
  );
  const labels = [
    t("득표순", "Vote order", "得票順"),
    t("득표 합계 최대", "Max marks", "得票合計を最大に"),
    t("직접 선택", "Choose", "自分で選ぶ"),
  ];
  switcher(
    modes.map((k, i) => [k, labels[i]]),
    mode,
    (k) => {
      if (k === "own" && state.selection.length === 0)
        state.selection = r[mode].ids.slice();
      state.mode = k;
      if (k === "own") disclose(true);
    },
  );
  put("clone", t("득표순으로 채우기", "Copy vote order", "得票順に選ぶ"));
  put("empty", t("모두 비우기", "Clear all", "すべて外す"));
  const plan = r[mode],
    delta = r.sum.votes - r.votes.votes;
  const label = t(
    "선정 사업 득표 합계",
    "Marks on funded proposals",
    "採択事業の得票合計",
  );
  const remaining = cap - plan.cost;
  put("cityTitle", names().ny + " · " + district(d));
  const gain =
    mode === "own"
      ? t(
          "아래 목록에서 사업을 골라 3D 모형에 추가하세요. 먼저 고른 사업부터 예산을 배정합니다.",
          "Select a proposal below and add it to the model. Your choices use the budget in selection order.",
          "下の一覧で事業を選んで模型に追加します。選んだ順に予算を配分します。",
        )
      : !delta
        ? t(
            "지금 예산에서는 두 방식의 득표 합계가 같습니다. 예산을 바꾸고 다시 비교해 보세요.",
            "Both rules earn the same total at this cap. Change the budget to compare again.",
            "この予算では得票合計が同じです。予算を変えて比べてみましょう。",
          )
        : t(
            `득표순으로는 ${count(r.votes.count)}, 합계를 최대화하면 ${count(r.sum.count)}을 고릅니다. 득표 합계는 ${votes(delta)} 늘지만 같은 사람이 여러 사업에 투표했을 수 있습니다.`,
            `Vote order funds ${count(r.votes.count)}. Max marks funds ${count(r.sum.count)} and adds ${votes(delta)}. One person can support several projects.`,
            `得票順では${count(r.votes.count)}、合計を最大にすると${count(r.sum.count)}を採択します。合計は${votes(delta)}増えますが、同じ人が複数の事業に投票できます。`,
          );
  outcome(
    count(plan.count) + " · " + votes(plan.votes),
    t(
      `배정 ${money(plan.cost)}  ·  남은 예산 ${money(remaining)}`,
      `${money(plan.cost)} allocated · ${money(remaining)} left`,
      `配分額 ${money(plan.cost)}  ·  残額 ${money(remaining)}`,
    ),
    mode === "own"
      ? t("내가 고른 사업 바꾸기", "Edit your selection", "選択を変更")
      : label,
    gain,
  );
  const visible = mode === "own" ? modes : modes.slice(0, 2);
  for (const k of visible)
    meter(
      labels[modes.indexOf(k)],
      count(r[k].count) + " · " + votes(r[k].votes),
      r[k].votes,
      r.sum.votes,
      k === mode,
    );
  records = r.rows.map((p) => {
    const on = plan.ids.includes(p.id);
    const label = nyLabel(d, p),
      code = "#" + p.id;
    return {
      key: code,
      name: label,
      description:
        money(p.cost) +
        " · " +
        votes(p.votes) +
        " · " +
        (on
          ? t("배정", "Funded", "採択")
          : t("미배정", "Not funded", "未採択")),
      on,
      height: on ? 1.025 : 0.119,
      amount: p.votes,
      scale: r.rows[0].votes,
      cost: [money(p.cost), ""],
      a: [votes(p.votes), ""],
      b: [
        on ? t("배정", "In", "選択") : t("미배정", "Out", "対象外"),
        p.flag
          ? t("실제 선정", "Won", "実際は採択")
          : t("실제 미선정", "Didn’t win", "実際は不採択"),
        on ? "hot" : "",
      ],
    };
  });
  put(
    "encoding",
    t(
      "제안 1건이 건물 하나입니다. 청록색은 배정, 회색은 미배정입니다. 건물을 눌러 사업을 확인하세요. 위치는 예시입니다.",
      "One plot per proposal. Teal means funded, grey means unfunded. Select a plot to inspect it. Locations are illustrative.",
      "1区画が1事業です。青緑は採択、灰色は未採択。区画を押すと詳細を確認できます。配置は模式図です。",
    ),
  );
  put(
    "rowsTitle",
    t(
      "실제 선정 결과와 비교",
      "Compare with the historical vote",
      "実際の採択結果と比較",
    ),
  );
  put(
    "tableHelp",
    t(
      "사업을 누르면 모형에서 위치를 확인할 수 있습니다. 막대 길이는 득표수입니다.",
      "Select a project to locate it in the model. Bars show proposal votes.",
      "事業を押して模型で確認できます。棒の長さは得票数です。",
    ),
  );
  put(
    "tail",
    t(
      `실제 선정 ${count(r.archive.count)} · 사업비 합계 ${money(r.archive.cost)}. 당시 예산은 이 실험의 가상 예산과 다를 수 있습니다.`,
      `Recorded results · ${count(r.archive.count)}, ${money(r.archive.cost)} in project costs. Actual funding can differ from the test cap.`,
      `実際の採択は${count(r.archive.count)}、費用の合計は${money(r.archive.cost)}です。当時の予算は今回の仮の予算と異なる場合があります。`,
    ),
  );
  exportRows = [
    [
      "edition",
      "council_district",
      "cap_usd",
      "proposal_number",
      "cost_usd",
      "vote_marks",
      "winner_recorded",
      "by_vote_order",
      "by_max_marks",
      "rule",
      "selected",
    ],
    ...r.rows.map((p) => [
      2017,
      d,
      cap,
      p.id,
      p.cost,
      p.votes,
      p.flag,
      yes(r.votes.ids.includes(p.id)),
      yes(r.sum.ids.includes(p.id)),
      mode,
      yes(plan.ids.includes(p.id)),
    ]),
  ];
}

function drawHEL() {
  const { round, area, shock } = state;
  const r = (dataset = helsinki(round, area, shock)),
    label = areaNames(round)[area];
  put("caseLabel", t("공모 연도", "Round", "募集年度"));
  put("scopeLabel", t("예산 권역", "Area", "予算の地域"));
  select("edition", rounds, round, helYear, (v) => {
    state.round = v;
    if (!areas(v).includes(area)) state.area = 1;
  });
  select(
    "section",
    areas(round),
    area,
    (v) => areaNames(round)[v],
    (v) => (state.area = v),
  );
  put("cityTitle", names().hel + " · " + label);
  put(
    "action",
    t(
      "선정된 사업의 비용을 올려보세요",
      "Raise the cost of all selected projects",
      "採択事業の費用を上げてみる",
    ),
  );
  put("rateLabel", t("가정한 인상률", "Assumed increase", "仮の上昇率"));
  put("rateValue", (shock ? "+" : "") + shock + "%");
  $("extra").value = shock;
  $("extra").setAttribute("aria-valuetext", $("rateValue").textContent);
  const gap = eur(Math.abs(r.balance) / 100);
  const headline =
    r.balance < 0
      ? t(gap + " 부족", gap + " short", gap + " 不足")
      : t(gap + " 남음", gap + " left", gap + " 残り");
  const delta = eur(r.delta / 100);
  const step = r.threshold;
  outcome(
    headline,
    t(
      `선정 ${count(r.chosen.length)}  ·  추가 비용 ${delta}`,
      `${count(r.chosen.length)} selected · ${delta} extra`,
      `採択${count(r.chosen.length)} · 追加費用 ${delta}`,
    ),
    t(
      "예산을 처음 넘는 지점",
      "First step over the limit",
      "予算を初めて超えるのは",
    ),
    step === null
      ? t(
          "선정 사업비가 15% 올라도 예산 안에 듭니다. 실제 집행액은 별도로 확인해야 합니다.",
          "Even a 15% rise fits in the budget. Actual spending is a separate measure.",
          "15%増でも予算内に収まります。実際の支出は別途確認が必要です。",
        )
      : t(
          `1%씩 올려보면 ${step}%부터 한도를 넘습니다. 주황색은 가정한 추가 비용으로 실제 지출과는 다릅니다.`,
          `In 1% steps, the total first exceeds the limit at +${step}%. Orange shows hypothetical extra costs, not an actual overrun.`,
          `1%ずつ上げると、+${step}%で初めて予算を超えます。オレンジは仮の追加費用で、実際の超過額ではありません。`,
        ),
    r.balance < 0,
  );
  const scale = Math.max(r.limit, r.base + r.delta);
  meter(
    t("예산 한도", "Budget limit", "予算上限"),
    eur(r.cap),
    r.limit,
    scale,
    false,
  );
  meter(
    t("선정 사업비", "Selected cost", "採択額"),
    eur(r.cost),
    r.base,
    scale,
    true,
  );
  meter(
    t("인상 후 가정", "After increase", "引き上げ後"),
    eur((r.base + r.delta) / 100),
    r.base,
    scale,
    true,
    r.delta,
  );
  const max = r.chosen[0].price;
  records = r.chosen.map((p, i) => {
    const price = p.price + p.extra / 100;
    return {
      key: "#" + p.id,
      name: t("선정 사업", "Approved project", "採択事業") + " #" + p.id,
      description: eur(p.price) + " → " + eur(price),
      on: true,
      height: (1.475 * price) / max,
      amount: p.price,
      scale: max,
      cost: [eur(p.price), ""],
      a: [
        "+" + eur(p.extra / 100),
        t("추가", "Extra", "追加"),
        shock ? "bad" : "",
      ],
      b: [eur(price), t("가정", "Test", "試算"), "hot"],
    };
  });
  put(
    "encoding",
    t(
      "선정 사업 1건이 건물 하나입니다. 높이는 가정한 총비용에 비례합니다. 건물을 누르면 금액을 비교할 수 있습니다. 위치는 예시입니다.",
      "One building per selected project. Height tracks modelled total cost. Select one to compare amounts. Locations are illustrative.",
      "建物1棟が採択事業1件を表し、高さは試算額に比例します。建物を押して金額を比べられます。配置は模式図です。",
    ),
  );
  put(
    "rowsTitle",
    t("사업별 추가 비용", "Extra cost by project", "事業別の追加費用"),
  );
  put(
    "tableHelp",
    t(
      `제안 ${count(r.submitted)} 중 선정 ${count(r.chosen.length)} · 막대는 인상 전 공개 금액입니다.`,
      `${r.chosen.length} of ${r.submitted} proposals selected. Bars compare the published amounts before the increase.`,
      `提案${count(r.submitted)}のうち採択${count(r.chosen.length)}。棒は上昇前の公開額です。`,
    ),
  );
  put(
    "tail",
    t(
      "모든 사업의 금액에 같은 비율을 적용했습니다. 예산 권역은 합치지 않았습니다.",
      "The same rate applies to every project. Budgets remain separate by area.",
      "全事業に同じ上昇率を適用し、地域ごとの予算は合算していません。",
    ),
  );
  exportRows = [
    [
      "omastadi_round",
      "budget_id",
      "cap_eur",
      "project_id",
      "selected_price_eur",
      "increase_pct",
      "extra_euro_cents",
      "total_euro_cents",
    ],
    ...r.chosen.map((p) => [
      "osbu-" + round,
      r.id,
      r.cap,
      p.id,
      p.price,
      shock,
      p.extra,
      p.price * 100 + p.extra,
    ]),
  ];
}

function drawPAR() {
  const { year, scope, theme, measure } = state;
  const r = (dataset = progress(year, scope, theme)),
    mode = measure === "count";
  put("caseLabel", t("선정 연도", "Edition", "採択年"));
  put("scopeLabel", t("사업 범위", "Scope", "事業範囲"));
  put("fieldLabel", t("분야", "Theme", "分野"));
  select("edition", [0, ...years], year, edition, (v) => (state.year = v));
  select(
    "section",
    scopes,
    scope,
    (v) => scopeNames()[v],
    (v) => (state.scope = v),
  );
  select(
    "field",
    themes,
    theme,
    (v) => (v === -1 ? t("전체 분야", "All themes", "全分野") : topics()[v]),
    (v) => (state.theme = v),
  );
  put("cityTitle", names().paris + " · 2026.12.25");
  put(
    "action",
    t(
      "완료 비율을 두 기준으로 비교하세요",
      "Compare two ways to measure progress",
      "2つの基準で完了割合を比較",
    ),
  );
  const byCount = t("사업 건수", "Project count", "事業件数"),
    byCost = t("선정 예산", "Approved budget", "採択時予算");
  switcher(
    [
      ["count", byCount],
      ["cost", byCost],
    ],
    measure,
    (k) => (state.measure = k),
  );
  const { countPct: ct, costPct: cs } = r;
  const gap = Math.abs(ct - cs);
  if (!r.count)
    outcome(
      t("해당 사업 없음", "No matching projects", "該当する事業なし"),
      t(
        "선정 연도나 분야를 바꿔 보세요.",
        "Try a different edition or theme.",
        "採択年か分野を変えてください。",
      ),
      t("자료가 없는 조합", "No records", "データなし"),
      t(
        "사업이 없어 비율을 계산할 수 없습니다. ‘처음 조건’을 누르면 예시로 돌아갑니다.",
        "No share can be calculated. Reset the filters to see the example.",
        "割合を計算できません。「初期設定」で例に戻れます。",
      ),
    );
  else {
    const num = mode ? count : eur;
    const share = num(r.done[measure]) + " / " + num(r[measure]);
    const amount = pct(mode ? ct : cs);
    outcome(
      t("완료 " + amount, "Finished · " + amount, "完了 " + amount),
      share,
      t("완료는 FIN만 포함", "Only FIN is finished", "完了はFINのみ"),
      t(
        `두 기준의 차이는 ${formatted(gap, 1)}%p입니다. ‘인도 단계’는 따로 셌습니다. 예산 비율은 사업비 중 실제로 쓴 금액을 뜻하지 않습니다.`,
        `The measures differ by ${formatted(gap, 1)} percentage points. Delivery stays separate. The budget share does not measure expenditure.`,
        `2つの割合の差は${formatted(gap, 1)}ポイントです。引き渡しは別に集計しています。予算の割合は執行率ではありません。`,
      ),
    );
  }
  meter(byCount, pct(ct), ct, 100, mode);
  meter(byCost, pct(cs), cs, 100, !mode);
  const max = Math.max(1, ...r.bins.map((b) => b[measure]));
  records = r.bins.map((b, i) => ({
    key: pad(i + 1),
    name: progressNames()[i],
    description:
      count(b.count) +
      " · " +
      eur(b.cost) +
      " · " +
      pct(r[measure] ? (100 * b[measure]) / r[measure] : null),
    height: (1.947 * b[measure]) / max,
    on: !!b.count,
    amount: b[measure],
    scale: max,
    cost: [eur(b.cost), ""],
    a: [count(b.count), ""],
    b: [
      pct(r[measure] ? (100 * b[measure]) / r[measure] : null),
      mode ? byCount : byCost,
      "hot",
    ],
    color: colour(i),
  }));
  put(
    "encoding",
    t(
      "진행 단계별 막대입니다. 가장 큰 값을 기준으로 높이를 맞춥니다. 항목을 누르면 건수와 예산을 함께 볼 수 있습니다.",
      "One column per stage. Heights scale to the largest value. Select a stage to see counts and approved budgets.",
      "進捗段階ごとの棒です。最大値に合わせて高さを調整します。棒を押すと件数と予算を一緒に確認できます。",
    ),
  );
  put(
    "rowsTitle",
    t("선정 이후 일곱 단계", "Seven project statuses", "採択後の7つの状況"),
  );
  put(
    "tableHelp",
    t(
      "자료 갱신일 기준의 상태입니다. 막대 길이는 위에서 고른 기준에 따라 바뀝니다.",
      "Status at the snapshot date. Bar length follows your selected measure.",
      "更新時点の状況です。選んだ基準に応じて棒の長さが変わります。",
    ),
  );
  put(
    "tail",
    t(
      "최근에 선정된 사업은 추진 기간이 짧아 연도별 단순 비교에 주의가 필요합니다.",
      "Recent projects have had less time to progress. Compare editions with care.",
      "新しい回ほど経過期間が短いため、採択年ごとの単純比較には注意が必要です。",
    ),
  );
  exportRows = [
    [
      "edition",
      "scope",
      "theme_id",
      "progress",
      "projects",
      "approved_eur",
      "source",
      "license",
    ],
    ...r.bins.map((b) => [
      year || "all",
      scopeNamesKey(scope),
      theme,
      codes[b.id],
      b.count,
      b.cost,
      "Ville de Paris bp_projets_gagnants",
      "ODbL 1.0",
    ]),
  ];
}
function scopeNamesKey(scope) {
  return scope === -1 ? "all" : scope === 0 ? "citywide" : "local";
}

function inclusion() {
  if (state.city !== "ny") return;
  const plan = dataset[state.mode],
    p = dataset.rows[focus],
    added = plan.ids.includes(p.id);
  const difference = plan.cost + p.cost - state.cap;
  return {
    added,
    closed: !added && difference > 0,
    text: added
      ? t("내 선택에서 빼기", "Remove from my plan", "自分の案から外す")
      : difference > 0
        ? t(
            money(difference) + " 부족 · 다른 사업을 먼저 빼세요",
            money(difference) + " short · Remove a project first",
            money(difference) + " 不足 · 他の事業を先に外してください",
          )
        : t("내 선택에 추가", "Add to my plan", "自分の案に追加"),
  };
}
function toggle() {
  const rule = inclusion();
  if (!rule || rule.closed) return;
  const current = dataset[state.mode].ids,
    p = dataset.rows[focus];
  const own = state.mode === "own" ? state.selection : current;
  state.selection = rule.added ? own.filter((i) => i !== p.id) : [...own, p.id];
  state.mode = "own";
  render();
}
function ledger() {
  const list = $("list");
  list.replaceChildren(
    ...records.map((item, i) => {
      const line = node("div", "line");
      const go = node("button", "row");
      go.id = "item" + i;
      go.append(node("span", "", item.key), document.createTextNode(item.name));
      go.onclick = () => {
        disclose(true);
        look(i);
        $("pavilion").scrollIntoView({ block: "center" });
        $("objectName").focus({ preventScroll: true });
      };
      const indicator = node("div", "meterLine");
      indicator.setAttribute("aria-hidden", "true");
      const part = node("i");
      part.style.width = pctWidth(item.amount, item.scale);
      part.style.background =
        item.color || (item.on ? "var(--value)" : "var(--muted)");
      indicator.append(part);
      line.append(go, indicator);
      for (const key of ["cost", "a", "b"]) {
        const [value, caption, color] = item[key];
        const c = node(
          "div",
          (key === "cost" ? "cost" : "cell") + " " + (color || ""),
        );
        c.append(node("small", "", caption), node("span", "", value));
        line.append(c);
      }
      return line;
    }),
  );
}
function look(i) {
  focus = (i + records.length) % records.length;
  const r = records[focus],
    ny = state.city === "ny";
  put(
    "focusCaption",
    pad(focus + 1) +
      " / " +
      pad(records.length) +
      "  ·  " +
      (ny
        ? t("제안 ", "Proposal ", "提案 ") + r.key
        : state.city === "hel"
          ? t("비용 비교", "Cost change", "費用変化")
          : codes[focus]),
  );
  put("objectName", r.name);
  put("objectData", r.description);
  put("currentItem", (ny ? r.key + "  " : "") + r.name);
  $("summaryStrip").textContent =
    $("lead").textContent + " · " + $("explain").textContent;
  $("currentItem").title = r.description;
  $("currentItem").setAttribute("aria-label", r.name + " · " + r.description);
  if (ny) {
    const { text, closed } = inclusion();
    put("take", text);
    $("take").disabled = closed;
  }
  for (const [j, line] of Array.from($("list").children).entries()) {
    line.classList.toggle("selected", j === focus);
    pressed(line.firstElementChild, j === focus);
  }
  announce(
    "view",
    $("cityTitle").textContent +
      ". " +
      $("encoding").textContent +
      " " +
      r.name +
      " · " +
      r.description,
  );
  scene();
}
let pending = false;
function plan() {
  flat.hidden = false;
  model.hidden = true;
  $("mapKeys").hidden = $("motion").hidden = true;
  flat.replaceChildren(
    ...records.map((r, i) => {
      const b = node("button", "", String(i + 1));
      b.style.height = Math.max(3, (r.height / 2) * 100) + "%";
      b.style.background = r.color || (r.on ? "#258d84" : "#b9c9d6");
      b.style.color = r.color || r.on ? "white" : "#263942";
      b.title = r.name + " · " + r.description;
      b.setAttribute("aria-label", b.title);
      pressed(b, i === focus);
      b.onclick = () => {
        disclose(true);
        look(i);
      };
      return b;
    }),
  );
}
function scene() {
  if (!stage) return plan();
  if (!active || pending) return;
  $("mapKeys").hidden = $("motion").hidden = false;
  flat.hidden = true;
  model.hidden = false;
  try {
    stage.set(
      {
        id: state.city + "-" + records.length,
        topic: "counts",
        date: state.city,
        value: state.shock,
        frames: [
          {
            focus,
            shock: state.shock,
            hour: 13,
            plots: records.map((r) => ({ on: r.on, height: r.height })),
          },
        ],
      },
      0,
      dark,
    );
    stage.animate(motion);
  } catch {
    stage?.dispose();
    stage = null;
    plan();
  }
}
function render() {
  const activeId = document.activeElement?.id;
  $("compareList").replaceChildren();
  cityHeading();
  const k = state.city;
  if (k === "ny") drawNY();
  else if (k === "hel") drawHEL();
  else drawPAR();
  if (previous !== k) {
    disclose(false);
    focus = 0;
    previous = k;
  }
  announce("switcher", $("action").textContent);
  ledger();
  look(focus);
  address(serialize(state));
  if (activeId && $(activeId) && $(activeId) !== document.activeElement)
    $(activeId).focus({ preventScroll: true });
}
function switchCity(k, jump = false) {
  state.city = k;
  focus = 0;
  $("limitations").open = false;
  render();
  if (jump) {
    $("top").scrollIntoView({ block: "start" });
    $("prompt").focus({ preventScroll: true });
  }
}
for (const k of cities) $(k).onclick = () => switchCity(k);
$("extra").oninput = (e) => {
  state.shock = Number(e.target.value);
  render();
};
$("default").onclick = () => {
  const next = initial(new URLSearchParams());
  const keys = {
    ny: ["district", "cap", "mode", "selection"],
    hel: ["round", "area", "shock"],
    paris: ["year", "scope", "theme", "measure"],
  };
  for (const k of keys[state.city]) state[k] = next[k];
  focus = 0;
  render();
};
$("take").onclick = toggle;
$("empty").onclick = () => {
  state.selection = [];
  render();
};
$("clone").onclick = () => {
  state.selection = dataset.votes.ids.slice();
  render();
};
$("back").onclick = () => look(focus - 1);
$("forward").onclick = () => look(focus + 1);
$("show").onclick = () =>
  $("rowsTitle").closest("section").scrollIntoView({ block: "start" });
$("download").onclick = () => {
  const team = state.city;
  const rows = exportRows.map((r) => [...r]);
  if (team === "hel") {
    rows[0].push("source", "license");
    for (const row of rows.slice(1))
      row.push("City of Helsinki OmaStadi", "ODbL 1.0");
  }
  for (const row of rows)
    row.push(row === rows[0] ? "source_url" : sources[team][1]);
  const csv =
    rows
      .map((row) =>
        row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n") + "\r\n";
  saveFile("city-budget-" + team + ".csv", "\uFEFF" + csv);
};

for (const control of ["in", "out", "reset"])
  $(control).onclick = () => stage?.control(control);
model.addEventListener("keydown", (event) => {
  const key = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    "+": "in",
    "=": "in",
    "-": "out",
    Home: "reset",
  }[event.key];
  if (key) {
    event.preventDefault();
    stage?.control(key);
  }
});
let down;
model.addEventListener("pointerdown", (e) => {
  down =
    e.isPrimary && e.button === 0 ? [e.clientX, e.clientY, e.pointerId] : null;
});
model.addEventListener("pointermove", (e) => {
  if (down && Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 6)
    down = null;
});
model.addEventListener("pointercancel", () => (down = null));
model.addEventListener("pointerup", (e) => {
  if (
    down &&
    e.pointerId === down[2] &&
    Math.hypot(down[0] - e.clientX, down[1] - e.clientY) <= 6
  ) {
    const at = stage?.pick(e.clientX, e.clientY);
    if (Number.isInteger(at)) {
      disclose(true);
      look(at);
    }
  }
  down = null;
});
function disclose(show) {
  $("selection").classList.toggle("expanded", show);
  $("currentItem").setAttribute("aria-expanded", String(show));
}
$("fold").onclick = () => {
  disclose(false);
  $("currentItem").focus({ preventScroll: true });
};
$("currentItem").onclick = () => {
  if (matchMedia("(max-width:760px)").matches) {
    disclose(!$("selection").classList.contains("expanded"));
  } else look(focus + 1);
};
function start() {
  const ctx = model.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!ctx) return;
  try {
    stage = diorama(model, civicScene);
  } catch {
    stage = null;
  }
}
model.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  pending = true;
  model.removeAttribute("data-painted");
  plan();
});
model.addEventListener("webglcontextrestored", () => {
  pending = false;
  model.dataset.painted = "true";
  scene();
});
new IntersectionObserver((entries) => {
  active = entries[0].isIntersecting;
  stage?.active(active);
  if (active) scene();
}).observe($("pavilion"));
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) stage?.dispose();
});
start();
render();
