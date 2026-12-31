import { $, put, t, lang, pressed, saveFile } from "./world-ui.js";
import {
  amount,
  atlas,
  includes,
  clock,
  slotTitle,
  seriesCSV,
} from "./observatory-model.js";
import { receipts, conditions } from "./observatory-ledger.js";
import {
  letter,
  units,
  dayShort,
  hourCount,
  stageName,
  swatches,
} from "./observatory-copy.js";
import { make, letterTag } from "./observatory-view.js";
export const tabs = ["choose", "month", "cities", "payments", "sources"];
export const buttonId = (k) => "tab" + k[0].toUpperCase() + k.slice(1);
const money = (n) => units(n);
const interval = (i) => clock(i * 8) + "–" + clock((i + 1) * 8);
const pills = (name, value, cls) => {
  const cell = make("div", null, cls);
  cell.append(make("small", name), make("b", String(value)));
  return cell;
};
function matrix(m, pending, cb) {
  const { config: c, r } = m;
  const many = r.count === c.n;
  put(
    "chooseHint",
    pending >= 0
      ? slotTitle(pending) +
          " · " +
          t(
            "이 묶음과 바꿀 기존 선택을 눌러주세요. 다시 누르면 취소합니다.",
            "Select a current report to replace. Tap the new one again to cancel.",
            "入れ替える選択済みの時間帯を押します。もう一度押すと取り消せます。",
          )
      : many
        ? t(
            "다른 시간대를 고른 뒤 뺄 묶음을 눌러 바꾸세요. 숫자는 232시간 중 유효한 기록 수입니다.",
            "Tap a new shift, then one to remove. Each count is out of 232 hours.",
            "新しい時間帯、外す時間帯の順に選択。数値は232時間のうち有効な件数です。",
          )
        : t(
            "지점과 8시간대를 고르세요. 숫자는 29일 동안 232시간 중 유효한 기록 수입니다.",
            "Choose a point and an eight-hour shift. Counts show valid records out of 232 hours.",
            "地点と8時間帯を選択。数値は29日間の計232時間のうち有効な件数です。",
          ),
  );
  const nodes = [
    make("small", t("지점", "Point", "地点")),
    ...[0, 1, 2].map((i) => make("b", interval(i), "shiftHead")),
  ];
  m.source.forEach(({ point }, i) => {
    const head = make("div", null, "sideTag");
    head.append(letterTag(i), make("small", point));
    nodes.push(head);
    for (const v of m.cards.filter((v) => v.i === i)) {
      const b = make("button"),
        chosen = includes(r.mask, v.slot);
      b.dataset.slot = v.slot;
      b.disabled = !v.count;
      pressed(b, chosen);
      b.classList.toggle("pending", v.slot === pending);
      b.setAttribute(
        "aria-label",
        slotTitle(v.slot) + " · " + v.count + " / 232",
      );
      b.append(
        make("span", chosen ? "✓" : v.slot === pending ? "↔" : "＋"),
        make("b", v.count),
        make("small", " / 232"),
      );
      b.onclick = () => cb.toggle(v.slot);
      nodes.push(b);
    }
  });
  $("matrix").replaceChildren(...nodes);
  put(
    "chosen",
    r.count +
      " / " +
      c.n +
      " · " +
      money(r.cost) +
      " · " +
      hourCount(r.reach) +
      " / 696",
  );
  $("clear").disabled = !r.count;
  $("clear").onclick = cb.clear;
  $("recommended").onclick = cb.optimize;
  $("watch").onclick = cb.up;
}
function calendar(m, at, cb) {
  const { r, area, calendar, frames, full, missed, config: c } = m;
  put(
    "monthTitle",
    area[lang] +
      " · " +
      t(
        "시간마다 몇 지점을 확인했나요?",
        "How many points did we check each hour?",
        "各時間に何地点を確認？",
      ),
  );
  put(
    "monthHint",
    t(
      "왼쪽부터 0~23시입니다. 날짜를 누르면 그날 처음 비는 시각으로 이동합니다.",
      "Each row runs from 00:00 to 23:00. Pick a day to visit its first gap.",
      "左から0〜23時。日付を押すとその日の最初の空白に移動。",
    ),
  );
  const grid = $("calendarGrid");
  grid.replaceChildren(
    ...calendar.map((d) => {
      const section = make("button"),
        hours = frames.slice(24 * d.day, 24 * d.day + 24),
        bar = make("span", null, "hours");
      section.dataset.day = d.day;
      pressed(section, d.day === Math.floor(at / 24));
      section.setAttribute(
        "aria-label",
        dayShort(d.day) +
          " · " +
          hourCount(d.reach) +
          " · " +
          swatches().skip +
          " " +
          d.skipped +
          " · " +
          swatches().empty +
          " " +
          d.missing,
      );
      for (const f of hours) {
        const sq = make("span", null, stageName(f));
        sq.title = clock(f.hour) + " · " + swatches()[stageName(f)];
        bar.append(sq);
      }
      section.append(
        make("b", dayShort(d.day)),
        bar,
        make("strong", d.reach + "/24"),
      );
      section.onclick = () =>
        cb.seek((hours.find((f) => !f.covered) || hours[at % 24]).n);
      return section;
    }),
  );
  put(
    "gapInfo",
    swatches().skip +
      " " +
      hourCount(missed) +
      " · " +
      swatches().empty +
      " " +
      hourCount(full.gaps),
  );
  $("nextHidden").disabled = !missed;
  $("nextEmpty").disabled = !full.gaps;
  function jump(test) {
    const list = frames.filter(test);
    const chosen = list.find((f) => f.n > at) || list[0];
    if (chosen) cb.seek(chosen.n);
  }
  $("nextHidden").onclick = () => jump((f) => !f.covered && f.incoming);
  $("nextEmpty").onclick = () => jump((f) => !f.incoming);
  $("csv").onclick = () =>
    saveFile(
      ["observations", c.city, c.target, c.n, r.mask, "2024-02"].join("-") +
        ".csv",
      seriesCSV(c),
    );
}
let filter = false;
function cities(m, cb) {
  const options = atlas(3).sort(
    (a, b) =>
      b.gain - a.gain ||
      b.full.gaps - a.full.gaps ||
      a.area[lang].localeCompare(b.area[lang], lang),
  );
  const count = options.filter((t) => t.gain > 0).length;
  put(
    "groupHint",
    t(
      "모든 도시를 0.300 MOC로 맞췄습니다. 건수 우선에서 공백 최소로 바꿀 때 확인한 시간의 차이입니다.",
      "Every city uses 0.300 MOC. Compare hours covered when switching from most records to fewest gaps.",
      "全都市を0.300 MOCに固定。件数優先から空白を減らす選び方に変えたときの時間差です。",
    ),
  );
  put(
    "onlyChanged",
    filter
      ? t("30곳 모두", "All 30 cities", "全30都市")
      : t(
          count + "곳만 보기 · 시간 증가",
          "Hours gained · " + count + " cities",
          "時間が増える" + count + "都市",
        ),
  );
  pressed($("onlyChanged"), filter);
  $("onlyChanged").onclick = () => {
    filter = !filter;
    cities(m, cb);
  };
  $("groupRows").replaceChildren(
    ...options
      .filter((v) => !filter || v.gain)
      .map((v) => {
        const { area: a, gain, options: o } = v;
        const b = make("button");
        b.dataset.visit = a.id;
        const gauge = make("span", null, "gain");
        gauge.style.setProperty("--after", (100 * o.reach.reach) / 696 + "%");
        gauge.style.setProperty(
          "--before",
          (100 * o.records.reach) / 696 + "%",
        );
        const delta = make("b", gain ? "+" + gain : "=", "delta");
        b.append(
          make("small", a.code),
          make("b", a[lang]),
          make("span", o.records.reach + " → " + o.reach.reach),
          delta,
          gauge,
        );
        b.onclick = () => cb.city(a.id);
        if (m.config.city === a.id) b.setAttribute("aria-current", "true");
        return b;
      }),
  );
}
function sources(m) {
  const valid = m.full.records,
    total = 696 * m.source.length;
  put(
    "coverage",
    m.area[lang] +
      " · EEA “" +
      m.area.area +
      "” · " +
      valid +
      " / " +
      total +
      " · " +
      hourCount(m.full.reach) +
      " / 696",
  );
  $("identifiers").replaceChildren(
    ...m.source.map(({ point }, i) => {
      const item = make("div");
      item.append(
        letterTag(i),
        make("code", point),
        make(
          "b",
          m.cards.filter((x) => x.i === i).reduce((a, z) => a + z.count, 0) +
            " / 696",
        ),
      );
      return item;
    }),
  );
}
let serial = 0;
function permit(enabled) {
  for (const id of ["policy", "journal", "claims"]) {
    $(id).disabled = !enabled;
    if (!enabled) $(id).onclick = null;
  }
}
async function billing(m, s, cb, version) {
  const { condition, slot } = s,
    c = m.config,
    d = $("paymentDetails");
  const state = {
    reserved: t("보류", "Held", "保留"),
    verified: t("검수 일치", "Matched", "一致"),
    content: t("시간대 불일치", "Mismatch", "不一致"),
    paid: t("지급", "Paid", "支払済"),
  };
  put(
    "payTitle",
    t(
      "AI가 주문한 시간대와 일치하나요?",
      "Did the reviewer deliver the shift the AI ordered?",
      "AIが依頼した時間帯と合っている？",
    ),
  );
  put(
    "payNote",
    t(
      "한 묶음에 0.100 MOC를 맡깁니다. 무료 공개 자료와 대조해 검수표가 맞으면 지급합니다. 행을 누르면 오류를 시험할 주문을 바꿀 수 있어요.",
      "We reserve 0.100 MOC per report. The agent pays when the report matches the public source. Select an order to test a different delivery.",
      "1件ごとに0.100 MOCを保留。無料の公開記録と一致したら支払います。行を選ぶと検証する依頼を変更できます。",
    ),
  );
  d.setAttribute("aria-busy", "true");
  d.dataset.ready = "loading";
  $("accounts").replaceChildren();
  $("payments").replaceChildren();
  permit(false);
  for (const id of conditions) {
    $(id).disabled = !m.r.count;
    pressed($(id), id === condition);
    $(id).onclick = () => cb.pay(id, slot);
  }
  if (!m.r.count) {
    put(
      "audit",
      t(
        "내역을 보려면 내 조합에서 검수표를 골라주세요.",
        "Pick reports under Build to check the payments.",
        "選択画面から検収表を指定してください。",
      ),
    );
    d.dataset.ready = "blank";
    d.setAttribute("aria-busy", "false");
    return;
  }
  put("audit", t("검산 중…", "Checking…", "検算中…"));
  try {
    const r = await receipts(c, condition, slot);
    if (version !== serial) return;
    const n = r.snapshot;
    const lines = [
      pills(state.paid, money(n.spent), "spent"),
      pills(
        state.reserved,
        money(n.held),
        n.held === "0.000" ? "" : "retained",
      ),
      pills(t("남은 한도", "Available", "残額"), money(n.available)),
      pills(
        t("지급한 내역으로 확인", "Paid coverage", "支払分で確認"),
        hourCount(r.paid.reach),
      ),
    ];
    $("accounts").replaceChildren(...lines);
    $("payments").replaceChildren(
      ...r.rows.map((row) => {
        const b = make("button");
        b.dataset.order = row.slot;
        const tag = row.status === "content";
        const shift = slotTitle(row.slot);
        const label = make("b", shift);
        pressed(b, r.focus === row.slot);
        b.dataset.status = row.status;
        const chain = make("span", null, "chain");
        for (const v of row.states)
          chain.append(make("span", state[v.code], v.code));
        const got =
          row.received == null
            ? ""
            : t("수신 ", "Received ", "受取 ") + slotTitle(row.received);
        b.append(
          label,
          make("small", got),
          chain,
          make("strong", tag ? state.reserved : money("0.100")),
        );
        b.onclick = () => cb.pay("wrong", row.slot);
        return b;
      }),
    );
    const diff = m.r.reach - r.paid.reach;
    put(
      "audit",
      condition === "wrong"
        ? t(
            "시간대가 달라 0.100 MOC를 보류했습니다. 확인한 시간이 " +
              diff +
              "시간 줄었습니다. 다시 납품을 눌러보세요.",
            "The shift differs. Holding 0.100 MOC leaves " +
              hourCount(diff) +
              " uncovered. Try correcting the order.",
            "時間帯が違うため0.100 MOCを保留。" +
              diff +
              "時間が未収録。再提出を押してください。",
          )
        : condition === "restored"
          ? t(
              "다시 받은 검수표가 주문과 일치해 한 번만 지급했습니다.",
              "The corrected report matched. The order was paid once.",
              "再提出分が一致し、支払いは1回だけです。",
            )
          : t(
              "검수표와 예산을 대조했습니다. 모의 지급 내역을 내려받을 수 있습니다.",
              "Reports and budget checked. Download the simulated payments.",
              "検収表と予算を照合。模擬支払いの記録を保存できます。",
            ),
    );
    const filename = ["review", c.city, c.n, c.mask, condition, r.focus].join(
      "-",
    );
    const output = (id, body) => {
      $(id).onclick = () =>
        saveFile(
          filename + "-" + id + ".json",
          typeof body === "string" ? body : JSON.stringify(body, null, 2),
          "application/json",
        );
    };
    output("policy", r.policy);
    output("journal", r.journal);
    output("claims", r.proofs);
    permit(true);
    d.dataset.ready = condition;
    d.dataset.focus = r.focus;
  } catch (e) {
    if (version !== serial) return;
    d.dataset.ready = "failed";
    put(
      "audit",
      t(
        "검산을 완료할 수 없습니다. 기록을 내보내지 않았습니다.",
        "Verification could not finish. Exports are disabled.",
        "検証できないため保存を停止しました。",
      ),
    );
    console.warn(e);
  } finally {
    if (version === serial) d.setAttribute("aria-busy", "false");
  }
}
export function panels(m, s, cb) {
  ++serial;
  for (const id of tabs) {
    const btn = $(buttonId(id));
    pressed(btn, id === s.tab);
    $(id + "Pane").hidden = id !== s.tab;
    btn.onclick = () => cb.tab(id);
  }
  switch (s.tab) {
    case "choose":
      matrix(m, s.pending, cb);
      break;
    case "month":
      calendar(m, s.at, cb);
      break;
    case "cities":
      cities(m, cb);
      break;
    case "payments":
      billing(m, s, cb, serial);
      break;
    case "sources":
      sources(m);
      break;
  }
}
