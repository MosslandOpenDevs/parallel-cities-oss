import { $, lang, t, put, saveFile, pressed } from "./world-ui.js";
import {
  compareDays,
  compareRows,
  days,
  fees,
  methods,
  money,
  textTable,
  price,
} from "./moc-depot-model.js";
import { orders } from "./moc-depot-ledger.js";
import { units, label, rule, explain, faulty } from "./moc-depot-copy.js";
export const panels = ["energy", "charges", "history", "cities"];
export const tab = (id) => "tab" + id[0].toUpperCase() + id.slice(1);
export function node(kind, text, cls) {
  const element = document.createElement(kind);
  if (text != null) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
const add = (a) => a[0] + a[1];
function valueSeries(m, key) {
  const v = m.selected;
  return v.steps.map((s, i) =>
    key === "paid"
      ? add(s.paid)
      : key === "reference"
        ? Math.max(
            0,
            m.estimate[i] -
              (m.config.method === "report" ? m.config.margin : 0),
          )
        : m.actual.wh[i],
  );
}

function energy(m, cb) {
  const has = m.config.method === "report";
  const r = m.selected,
    ruleName = rule()[m.config.method];
  const first = m.actual.wh,
    allocated = r.used,
    unused = first.reduce((a, b) => a + b, 0) - allocated;
  put(
    "energyTitle",
    t(
      "태양광 " + allocated + " Wh 사용 · " + r.grid + " Wh 구매",
      allocated + " Wh solar used · " + r.grid + " Wh bought",
      "太陽光 " + allocated + " Wh使用 · " + r.grid + " Wh購入",
    ),
  );
  put("energyStory", ruleName + " · " + explain()[m.config.method]);
  const data = [
    ["reference", t("참고값", "Reference", "参考値")],
    ["sunlight", t("발전량", "Solar output", "発電量")],
    ["paid", t("구매량", "Purchased", "購入量")],
  ].map(([id, name]) => ({ id, name, values: valueSeries(m, id) }));
  const max = Math.max(...data.flatMap((r) => r.values), 1);
  $("legend").replaceChildren(...data.map((s) => node("span", s.name, s.id)));
  $("steps").replaceChildren(
    ...r.steps.map((s, i) => {
      const b = node("button");
      b.dataset.block = i;
      const head = node("div", null, "stephead");
      head.append(
        node("b", m.stamps[i] + " – " + m.stamps[i + 1]),
        node(
          "small",
          i === 0
            ? t("준비", "Set-up", "準備")
            : label(i - 1) +
                (r.departed[i - 1]
                  ? t(" 출발", " left", "出発")
                  : t(" 미출발", " missed", "未出発")),
        ),
      );
      b.append(head);
      for (const item of data) {
        const val = item.values[i];
        const row = node("div", null, "flux " + item.id);
        const rail = node("span", null, "rail");
        const fill = node("span");
        fill.style.width = (100 * val) / max + "%";
        rail.append(fill);
        row.append(node("small", item.name), rail, node("b", val + " Wh"));
        b.append(row);
      }
      b.append(
        node(
          "small",
          t("구매액 ", "Grid cost ", "購入額 ") + units(s.charge),
          "cost",
        ),
      );
      b.onclick = () => cb.inspect((i + 1) * 60);
      return b;
    }),
  );
  const hindsight = m.lower.possible
    ? t(
        "기록을 모두 알고 있었다면, 두 대 출발에 드는 전력비는 최저 " +
          units(m.lower.cost) +
          "입니다.",
        "Knowing all three hours in advance, both could leave for a minimum grid cost of " +
          units(m.lower.cost) +
          ".",
        "3時間分を事前に知っていた場合、2台に必要な電力費は最低" +
          units(m.lower.cost) +
          "です。",
      )
    : t(
        "예산을 늘려도 구입 한도 때문에 두 대 모두 출발하기는 어렵습니다.",
        "Even an unlimited budget cannot overcome the hourly grid cap.",
        "予算を増やしても購入上限があり2台の出発には足りません。",
      );
  put(
    "energyFoot",
    t(
      "남은 태양광 " + unused + " Wh는 저장하지 않습니다. ",
      "Unused solar power of " + unused + " Wh is not stored. ",
      "余った太陽光 " + unused + " Whは蓄えません。",
    ) +
      hindsight +
      " " +
      t("자료비는 별도입니다.", "Report fee excluded.", "資料代は別です。"),
  );
  const raw = $("sourceTable");
  const make = (caption, items, cls = "") => {
    const line = node("div", null, "inputLine " + cls);
    line.append(
      node("b", caption),
      ...items.map((v) => node("span", String(v))),
    );
    return line;
  };
  raw.replaceChildren(
    make(
      t("일사량 · Wh/m²", "Solar · Wh/m²", "日射量 · Wh/m²"),
      m.stamps.slice(0, 3),
      "tableTop",
    ),
    ...m.history.map((row) => make(row.date, row.sunlight)),
    make(m.config.date, m.actual.sunlight, "tableNow"),
    make(t("기준 · Wh", "Median · Wh", "中央値 · Wh"), m.estimate),
    ...(has
      ? [
          make(
            t("여유 적용 · Wh", "Adjusted · Wh", "余裕適用 · Wh"),
            data[0].values,
          ),
        ]
      : []),
    make(t("당일 · Wh", "Output · Wh", "当日 · Wh"), first, "tableNow"),
  );
}
let onlyBoth = false;
function review(m, cb) {
  const c = m.config,
    r = compareDays(c),
    n = r.counts;
  put(
    "historyTitle",
    t(
      "두 대가 모두 출발한 날 " +
        r.both +
        "일 중 " +
        n.lower +
        "일은 비용 감소",
      "Lower cost on " +
        n.lower +
        " of " +
        r.both +
        " days when both strategies got both robots out",
      "両方式で2台出発できた" +
        r.both +
        "日中、費用が減ったのは" +
        n.lower +
        "日",
    ),
  );
  put(
    "historyStory",
    t(
      "AI 자료를 쓸 때와 이후 발전량을 0으로 볼 때를 비교합니다. 두 방식 모두 두 대가 출발한 날만 비용을 따집니다. 날짜를 눌러 보세요.",
      "Compare the report to planning for no more sun. Only count savings when both robots leave under both rules. Pick a day to replay.",
      "AI資料を使う方法と日照ゼロに備える方法を比較。両方で2台が出発した日だけ節約を数えます。日付を選ぶと再現できます。",
    ),
  );
  if (!r.both) {
    onlyBoth = false;
    put(
      "historyTitle",
      t(
        "두 방식 모두 두 대가 출발한 날은 없습니다",
        "No date had both departures under both rules",
        "両方式とも2台出発できた日はありません",
      ),
    );
  }
  put(
    "onlyBoth",
    onlyBoth
      ? t("전체 44일 보기", "Show all 44 days", "全44日に戻る")
      : t("두 대 출발한 날만", "Both departures only", "2台出発の日のみ"),
  );
  $("onlyBoth").disabled = r.both === 0;
  pressed($("onlyBoth"), onlyBoth);
  $("onlyBoth").onclick = () => {
    onlyBoth = !onlyBoth;
    review(m, cb);
  };
  const names = {
    lower: t("비용 감소", "Lower cost", "費用減"),
    equal: t("같은 비용", "Same cost", "同額"),
    higher: t("비용 증가", "Higher cost", "費用増"),
    miss: t("출발 대수 감소", "Fewer departures", "出発減"),
    another: t("출발 대수 증가", "More departures", "出発増"),
    swap: t("출발 로봇 변경", "Different robot", "出発交代"),
    partial: t("둘 다 미완료", "Neither completed both", "両方とも未達"),
  };
  const icons = {
    lower: "↓",
    higher: "↑",
    equal: "=",
    miss: "−",
    another: "+",
    swap: "↔",
    partial: "·",
  };
  const tests = [];
  for (let month = 0; month < 4; month++) {
    const group = node("div", null, "daysRow");
    const sample = r.days.slice(month * 11, month * 11 + 11);
    group.append(
      node(
        "b",
        new Intl.DateTimeFormat(lang, {
          month: "short",
          timeZone: "UTC",
        }).format(new Date(sample[0].date)),
      ),
    );
    for (const day of sample) {
      const btn = node("button", null, "day " + day.status);
      btn.dataset.date = day.date;
      btn.hidden = onlyBoth && (day.guard < 2 || day.report < 2);
      const meta = [
        day.date,
        names[day.status],
        rule().guard + " " + day.guard + "/2",
        rule().report + " " + day.report + "/2",
      ].join(" · ");
      btn.setAttribute("aria-label", meta);
      btn.title = meta;
      if (day.date === c.date) btn.setAttribute("aria-current", "date");
      btn.append(
        node("span", day.date.slice(-2)),
        node("b", icons[day.status]),
      );
      btn.onclick = () =>
        cb.case({ date: day.date, method: "report", bill: "ok" });
      group.append(btn);
    }
    group.hidden = !group.querySelector("button:not([hidden])");
    tests.push(group);
  }
  $("dates").replaceChildren(...tests);
  $("dateLegend").replaceChildren(
    ...Object.keys(names)
      .filter(
        (k) => n[k] && (!onlyBoth || ["higher", "equal", "lower"].includes(k)),
      )
      .map((key) =>
        node("span", icons[key] + " " + names[key] + " " + n[key], key),
      ),
  );
  put(
    "dateFoot",
    t(
      "직전 3일을 참고했습니다. 44일 공통 조건",
      "Each day uses just its three preceding days. Settings for all 44 comparisons",
      "各日は直前の3日間だけを参照。44日間の共通条件",
    ) +
      " · " +
      m.city[lang] +
      " · " +
      m.stamps[0] +
      " · " +
      c.budget +
      " MOC · " +
      c.margin +
      " Wh · " +
      t("자료비 ", "Report fee ", "資料代 ") +
      c.fee +
      " MOC",
  );
  $("clearMargin").disabled = c.margin === 0;
  $("clearMargin").onclick = () => cb.replace({ margin: 0, method: "report" });
}
function cities(m, cb) {
  const rows = compareRows(m.config);
  const count = rows.filter((v) => v.selected.complete === 2).length;
  put(
    "citiesStory",
    m.config.date +
      " · " +
      rule()[m.config.method] +
      " · " +
      t(
        "현지 시각으로 비교하면 " +
          count +
          "곳에서 두 대가 모두 출발합니다. 도시를 눌러 조건을 살펴보세요.",
        "Both robots leave on time in " +
          count +
          " cities. Blocks use local time. Pick a city for details.",
        "現地時刻で比べると" +
          count +
          "都市で2台が出発。都市を選ぶと状況が分かります。",
      ),
  );
  const list = rows
    .sort((a, b) => a.city[lang].localeCompare(b.city[lang], lang))
    .map((v) => {
      const s = v.selected;
      const b = node("button", null, "cityItem");
      b.dataset.pick = v.city.id;
      pressed(b, v.city.id === m.city.id);
      b.append(
        node("b", v.city[lang]),
        node("span", money(s.committed) + " MOC"),
        node("strong", s.complete + " / 2", "ready" + s.complete),
      );
      b.onclick = () => cb.case({ city: v.city.id });
      return b;
    });
  $("cityRows").replaceChildren(...list);
  $("saveMatrix").onclick = () =>
    saveFile(
      "depot-" + m.city.id + "-" + m.config.date + ".csv",
      "\ufeff" + textTable(m.config),
    );
}

const alerts = ["ok", "over", "fixed"];
const states = ["billOk", "billOver", "billFixed"];
let ticket = 0;
async function transactions(m, cb) {
  const { config: c, selected: s } = m;
  const seq = ticket,
    problem = faulty(s);
  const active = !!s.grid,
    over = problem && c.bill === "over";
  const fee = s.cost;
  const rate = units(price);
  put(
    "ticketTitle",
    !active
      ? t("전력 구매가 없는 날", "No grid purchase", "電力購入なし")
      : problem
        ? over
          ? t(
              "계량값을 초과한 청구는 보류",
              "The meter does not match. Payment held.",
              "検針値を超えたため保留",
            )
          : t(
              "정정한 청구서로 한 번만 지급",
              "One payment after correction",
              "修正した金額だけを一度支払い",
            )
        : t(
            "받은 전력만큼만 결제했나요?",
            "Did the robots pay only for what they received?",
            "受け取った分だけ支払った？",
          ),
  );
  put(
    "ticketStory",
    !active
      ? t(
          "구매량이 0 Wh여서 초과 청구 실험은 생략합니다. 충전 방식 또는 도시를 바꿔 보세요.",
          "There is no meter bill to change. Select another charging rule or city.",
          "電力購入がなく請求の比較はできません。充電方法や都市を変えてください。",
        )
      : problem
        ? label(problem.i) +
          " · " +
          m.stamps[problem.index] +
          " · " +
          t("계량 ", "Metered ", "実測 ") +
          problem.n +
          " Wh · " +
          t("최초 청구 ", "Billed ", "初回請求 ") +
          (problem.n + 10) +
          " Wh · " +
          (over
            ? t(
                "정정 전까지 " + problem.amount + " 지급을 보류합니다.",
                "Withholding " + problem.amount + " pending correction.",
                "訂正まで" + problem.amount + "を保留。",
              )
            : t(
                "처음 주문한 " + problem.n + " Wh만 지급했습니다.",
                "Paid for just " + problem.n + " Wh as ordered.",
                "元の注文分" + problem.n + " Whだけ支払いました。",
              ))
        : t(
            "첫 전력 청구서에 10 Wh를 더해 보세요. 계량값과 다르면 해당 주문만 보류됩니다.",
            "Add 10 Wh to the first bill. A discrepancy freezes only that order.",
            "最初の請求に10 Whを足してみましょう。検針値と違えば、その注文だけが保留になります。",
          ),
  );
  put(
    "meterFoot",
    t(
      "충전은 1 Wh당 " +
        rate +
        "입니다. 시간당 두 대 합산 150 Wh와 총예산을 동시에 확인합니다. 거래를 눌러 잔액 변화를 확인하세요.",
      "Grid rate " +
        rate +
        " per Wh. Both a combined 150 Wh hourly cap and the shared budget apply. Open an order to review balances.",
      "充電は1 Whあたり" +
        rate +
        "。2台で毎時150 Whの上限と共通予算を同時に確認。明細を開くと残高が分かります。",
    ),
  );
  states.forEach((key, i) => {
    const b = $(key);
    pressed(b, alerts[i] === c.bill && active);
    b.disabled = !active;
    b.onclick = () => cb.replace({ bill: alerts[i] });
  });
  const ledger = $("ledger");
  ledger.setAttribute("aria-busy", "true");
  ledger.removeAttribute("data-replay");
  for (const key of ["items", "sums"]) $(key).replaceChildren();
  for (const key of ["saveLog", "savePolicy"]) $(key).disabled = true;
  put("audit", t("기록 대조 중…", "Checking orders…", "記録を確認中…"));
  try {
    const result = await orders(c);
    if (seq !== ticket) return;
    const { policy, journal, rows, snapshot } = result;
    const titles = {
      spent: t("지급", "Paid", "支払"),
      held: t("보류", "Held", "保留"),
      available: t("남은 예산", "Available", "残高"),
    };
    const names = { ...titles, budget: t("공동 예산", "Budget", "共通予算") };
    $("sums").replaceChildren(
      ...["budget", "spent", "held", "available"].map((k) => {
        const div = node("div", null, k === "held" && over ? "alert" : "");
        div.append(
          node("small", names[k]),
          node("b", (k === "budget" ? c.budget : snapshot[k]) + " MOC"),
        );
        return div;
      }),
    );
    const events = {
      reserved: t("예약", "Reserved", "確保"),
      verified: t("확인", "Verified", "確認済み"),
      bill_mismatch: t("청구 불일치", "Mismatch", "請求不一致"),
      paid: t("지급", "Paid", "支払済み"),
    };
    const line = (key, ...cells) => {
      const row = node(
        "div",
        null,
        "logLine" + (key === "bill_mismatch" ? " alert" : ""),
      );
      row.append(
        node("b", events[key] || key),
        ...cells.map((v) => node("span", v)),
      );
      return row;
    };
    const orderNodes = rows.map((row) => {
      const data = row.id === "sun-card";
      const d = node("details", null, "ticket");
      d.dataset.order = row.id;
      const top = node("summary");
      const hold = row.status === "bill_mismatch";
      const item = data
        ? t(
            "배차 AI → 기상 분석 AI",
            "Dispatch AI → Weather AI",
            "配車AI → 気象AI",
          )
        : m.stamps[row.t] + " · " + label(row.which);
      const desc = data
        ? t("직전 3일 요약", "3-day report", "3日間の要約")
        : row.claim !== row.units
          ? row.claim + " → " + row.units + " Wh"
          : row.units + " Wh";
      top.append(
        node("b", item),
        node("span", desc),
        node("strong", units(row.due)),
        node(
          "em",
          hold ? titles.held : titles.spent,
          hold ? "alert" : "settled",
        ),
      );
      d.append(
        top,
        line("MOC", ...Object.values(titles)),
        ...row.events.map((r) => line(r.code, r.spent, r.held, r.available)),
      );
      if (data)
        d.append(
          node(
            "p",
            t(
              "자료의 내용과 사용 기한을 확인했습니다. 예측이 맞을지는 별도로 검증합니다.",
              "The report content and validity period matched the order. Accuracy needs a separate test.",
              "資料の内容と期限を照合。予測の精度は別に検証します。",
            ),
          ),
        );
      else if (row.claim !== row.units)
        d.append(
          node(
            "p",
            t("모의 계량값 ", "Simulated meter ", "模擬検針値 ") +
              row.units +
              " Wh · " +
              t("첫 청구 ", "First bill ", "初回請求 ") +
              row.claim +
              " Wh",
          ),
        );
      return d;
    });
    if (!orderNodes.length)
      orderNodes.push(
        node(
          "p",
          t(
            "모의 지출이 없습니다.",
            "No simulated spending.",
            "模擬支出なし。",
          ),
        ),
      );
    $("items").replaceChildren(...orderNodes);
    put(
      "audit",
      "✓ " +
        t(
          "주문 " + rows.length + "건과 잔액 일치",
          rows.length + " orders · replay matches",
          "注文" + rows.length + "件と残高が一致",
        ),
    );
    ledger.dataset.replay = "ok";
    for (const [id, name, value] of [
      ["savePolicy", "policy", JSON.stringify(policy, null, 2)],
      ["saveLog", "journal", journal],
    ]) {
      $(id).disabled = false;
      $(id).onclick = () =>
        saveFile(
          policy.id + "-" + name + ".json",
          value,
          "application/json;charset=utf-8",
        );
    }
  } catch (e) {
    if (seq !== ticket) return;
    ledger.dataset.replay = "failed";
    put(
      "audit",
      t(
        "검산에 실패했습니다. 이 결과는 사용하지 마세요.",
        "Could not verify orders. Discard this result.",
        "照合に失敗。結果を使用しないでください。",
      ),
    );
    console.error(e);
  } finally {
    if (seq === ticket) ledger.setAttribute("aria-busy", "false");
  }
}
export function detail(m, which, cb) {
  ticket++;
  panels.forEach((id) => {
    const current = which === id;
    $(id + "Panel").hidden = !current;
    pressed($(tab(id)), current);
  });
  ({ energy, charges: transactions, history: review, cities })[which](m, cb);
}
