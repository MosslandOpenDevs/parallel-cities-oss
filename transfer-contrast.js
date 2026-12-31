import { $, put, t, lang } from "./world-ui.js";
import { ids, simulate } from "./transfer-model.js";
import { stations } from "./transfer-cities.js";

const make = (tag, name, value) => {
  const el = document.createElement(tag);
  el.className = name;
  if (value != null) el.textContent = value;
  return el;
};
export function localCompare(s, apply) {
  const c = s.config;
  // This panel always compares a short hold with no hold. If the main
  // journey uses no hold, the labelled trial defaults to two minutes.
  const trial = c.limit || 2;
  const all = ids
    .map((city) => simulate({ ...c, limit: trial, city }))
    .sort((a, b) => b.balance - a.balance);
  const count = all.filter((r) => r.balance > 0).length;
  const lose = all.filter((r) => r.balance < 0).length;
  const tie = all.filter((r) => !r.balance && r.held).length;
  const none = all.length - count - lose - tie;
  const max = Math.max(1, ...all.map((r) => Math.abs(r.balance)));
  const when = $(c.slot).textContent;
  put(
    "citiesHead",
    t(
      "같은 조건, 다른 도시",
      "One policy in 16 cities",
      "同じ条件で16都市を比較",
    ),
  );
  put(
    "citiesNote",
    t(
      `${when} · 첫 버스 ${c.late}분 지연 · 환승객 ${c.change}명 · 이미 탄 승객 ${c.riders}명`,
      `${when} · First bus ${c.late} min late · ${c.change} transferring · ${c.riders} on board`,
      `${when} · 最初のバス${c.late}分遅れ · 乗り換え${c.change}人 · 乗車中${c.riders}人`,
    ),
  );
  put(
    "citiesRule",
    t(
      `정시 출발과 최대 ${trial}분 대기를 비교합니다. 도시를 고르면 같은 조건으로 환승을 재생할 수 있습니다.`,
      `Compare on-time departure with a hold of up to ${trial} min. Select a city to try those settings.`,
      `定刻発と最大${trial}分の接続待ちを比較します。都市を選べば同じ条件で乗り継ぎを再生できます。`,
    ),
  );
  const metrics = [
    ["good", count, t("시간 절약", "Saved time", "短縮")],
    ["bad", lose, t("시간 손실", "Lost time", "増加")],
    ["tie", tie, t("같음", "Tie", "変化なし")],
    ["none", none, t("대기 안 함", "No hold", "待機なし")],
  ];
  $("citiesTally").replaceChildren(
    ...metrics.map(([kind, n, label]) => {
      const row = make("div", kind);
      row.append(
        make("small", "", label),
        make("b", "", t(n + "곳", String(n), n + "都市")),
      );
      return row;
    }),
  );
  put(
    "citiesMetric",
    t(
      "전체 승객의 시간을 합친 값입니다. 도시마다 고른 한 구간의 결과이며 도시 전체를 대표하지 않습니다.",
      "The bars sum minutes across riders on one selected trip per city. Each result applies to that trip only.",
      "各都市から選んだ1つの乗り継ぎで、全員の時間を合計しました。都市全体を代表する値ではありません。",
    ),
  );
  put(
    "citiesQuestion",
    t("다른 도시와 비교 ↓", "Compare cities ↓", "他都市と比較 ↓"),
  );
  put("citiesExport", t("16곳 CSV ↓", "16-city CSV ↓", "16都市 CSV ↓"));
  $("citiesList").replaceChildren(
    ...all.map((item) => {
      const id = item.config.city;
      const k =
        item.balance > 0
          ? "good"
          : item.balance < 0
            ? "bad"
            : item.held
              ? "tie"
              : "none";
      const city = stations[id][lang];
      const button = make("button", k);
      button.dataset.city = id;
      button.dataset.balance = String(item.balance);
      if (c.city === id) button.setAttribute("aria-current", "true");
      const who = make("span", "place");
      who.append(
        make("strong", "", city),
        make("small", "", item.one.name + " → " + item.two.name),
      );
      const bar = make("span", "extent");
      const fill = make("i", "");
      fill.style.width = (49 * Math.abs(item.balance)) / max + "%";
      bar.append(fill);
      const m = Math.abs(item.balance);
      const result =
        k === "good"
          ? t(m + "분 절약", m + " min saved", m + "分短縮")
          : k === "bad"
            ? t(m + "분 손실", m + " min lost", m + "分増加")
            : k === "tie"
              ? metrics[2][2]
              : metrics[3][2];
      button.append(
        who,
        bar,
        make("b", "", result),
        make("span", "arrow", "→"),
      );
      button.onclick = () => apply(item.config);
      button.title = city + " · " + item.names[1] + " · " + result;
      return button;
    }),
  );
  return all;
}
export function contrastCSV(rows) {
  const grid = [
    [
      "city",
      "date",
      "period",
      "first_trip",
      "target_trip",
      "change_passengers",
      "existing_passengers",
      "delay_min",
      "limit_min",
      "hold_min",
      "arrival_no_hold_sec",
      "arrival_with_policy_sec",
      "saved_min",
      "lost_min",
      "net_rider_min",
    ],
  ];
  for (const r of rows) {
    const c = r.config;
    grid.push([
      c.city,
      r.date,
      c.slot,
      r.one.id,
      r.two.id,
      c.change,
      c.riders,
      c.late,
      c.limit,
      r.held,
      r.sameDelay,
      r.end,
      r.saved,
      r.onboard,
      r.balance,
    ]);
  }
  return grid.map((a) => a.join(",")).join("\r\n") + "\r\n";
}
