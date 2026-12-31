import { lang, t } from "./world-ui.js";
import { cellName, compare, options } from "./library-model.js";

export const digits = (n) => n.toLocaleString(lang);
export const people = (n) =>
  t(
    digits(n) + "명",
    digits(n) + (n === 1 ? " resident" : " residents"),
    digits(n) + "人",
  );
export const pct = (n) => (100 * n).toFixed(1) + "%";
export const dist = (n) => n.toFixed(2) + " km";
export const atYear = (y) => t(y + "년", "" + y, y + "年");
export const captions = () => ({
  base: t("A만 운영", "A only", "Aのみ"),
  past: t("옛 위치", "2000 plan", "旧案"),
  cover: t("인원 우선", "More people", "人数優先"),
  distance: t("거리 우선", "Less travel", "距離優先"),
  manual: t("직접 선택", "Your stop", "手動"),
});
export const description = (mode, radius) => {
  const d = radius / 1000;
  return {
    base: t(
      "2000년 인구를 기준으로 반경 3km 안에 가장 많은 주민이 들어오는 곳에 A를 두었습니다. 지도에서 B를 추가해 보세요.",
      "A covered the most residents within 3 km in 2000. Pick a cell to add stop B.",
      "2000年に半径3kmの人口が最も多かった場所がAです。地図を選び、Bを追加してみましょう。",
    ),
    past: t(
      "2000년 자료만 보고 B를 골랐습니다. 연도를 바꾸며 이 위치가 얼마나 유용한지 비교하세요.",
      "B maximizes extra reach using the 2000 grid. Change years to see how well this location held up.",
      "Bは2000年の集計だけで利用圏を最大にした位置です。年を変えて比べてください。",
    ),
    cover: t(
      "2020년 기준, " +
        d +
        "km 안에 드는 주민이 가장 많이 늘어나는 곳이 B입니다. 지도에서 다른 위치를 골라 보세요.",
      "B brings the most additional people within " +
        d +
        " km on the 2020 grid. Pick another site on the map.",
      "Bは2020年に半径" +
        d +
        "km内の人口が最も増える場所です。別のマスも選べます。",
    ),
    distance: t(
      "2020년 기준, 모든 주민이 가까운 정류장까지 가는 평균 직선거리가 가장 짧아지는 곳에 B를 두었습니다.",
      "B minimizes the mean straight-line distance to the nearer stop across the 2020 grid.",
      "2020年に全住民から近いほうの停車場所までの平均直線距離が最も短くなる場所がBです。",
    ),
    manual: t(
      "직접 고른 B를 고정했습니다. 연도나 반경을 바꿔 효과를 확인하세요.",
      "Your stop stays put. Change the year or radius to test it.",
      "選んだBを固定しました。年や半径を変えて効果を比べましょう。",
    ),
  }[mode];
};
export const unavailable = () =>
  t(
    "A와 다른 곳에서 2020년 추정 인구가 있는 칸을 골라 주세요.",
    "Pick a cell away from A with a positive population estimate in 2020.",
    "A以外で、2020年の推計人口があるマスを選んでください。",
  );
export function lesson(g, radius, topic) {
  const { now, then, short, initial, gain, exchange, travel, move } = compare(
    g,
    radius,
  );
  const rules = options(g, radius),
    codes = {
      before: cellName(rules.past),
      after: cellName(rules.cover),
      short: cellName(rules.distance),
    };
  const distM = (n) => digits(Math.round(n)) + " m";
  const a = pct(initial.only),
    b = pct(now.only);
  const changed = rules.past !== rules.cover;
  const [cover, near, old] = [
    captions().cover,
    captions().distance,
    captions().past,
  ];
  if (topic === "time") {
    const headline = t(
      "A의 위치는 그대로인데, 반경 안의 비율은?",
      "How did A's share change?",
      "Aの位置を固定すると利用圏の割合は？",
    );
    const result = t(
      "이 구역의 추정 인구는 " +
        people(initial.population) +
        "에서 " +
        people(now.population) +
        "이 됐습니다. A 반경 안에 사는 주민 비율은 " +
        a +
        "에서 " +
        b +
        "입니다.",
      "The population estimate in the window went from " +
        digits(initial.population) +
        " to " +
        digits(now.population) +
        ". A’s share went from " +
        a +
        " to " +
        b +
        ".",
      "範囲内の推計人口は" +
        people(initial.population) +
        "から" +
        people(now.population) +
        "へ、Aの利用圏の割合は" +
        a +
        "から" +
        b +
        "へ変化しました。",
    );
    const text = changed
      ? t(
          "B를 다시 고르면 " +
            codes.before +
            "에서 " +
            codes.after +
            "로 " +
            distM(move) +
            " 이동합니다. 2020년에 옛 위치를 유지할 때보다 " +
            people(gain) +
            " 더 반경 안에 들어옵니다.",
          "Replanning B moves it " +
            distM(move) +
            " from " +
            codes.before +
            " to " +
            codes.after +
            ", bringing " +
            people(gain) +
            " more into reach in 2020.",
          "Bを見直すと" +
            codes.before +
            "から" +
            codes.after +
            "へ" +
            distM(move) +
            "移動。2020年の利用圏に入る人口は旧案より" +
            people(gain) +
            "増えます。",
        )
      : t(
          "이 반경에서는 두 시점 모두 B가 " +
            codes.after +
            "입니다. 반경을 바꿔 보세요.",
          "Both years choose " +
            codes.after +
            " for B. Does that change at another radius?",
          "この半径ではどちらの年もBは" +
            codes.after +
            "です。半径を変えて比べてください。",
        );
    return {
      headline,
      result,
      text,
      pairs: [
        [old, then, "past"],
        [cover, now, "cover"],
      ],
    };
  }
  const headline = t(
    "많은 주민에게 닿는 곳과 평균 거리가 짧은 곳",
    "More people nearby or shorter trips overall?",
    "人数と平均距離、どちらを優先する？",
  );
  const same = rules.cover === rules.distance;
  const result = same
    ? t(
        "두 목표 모두 " +
          codes.after +
          "를 고릅니다. 반경을 바꾸면 결과가 다를 수 있습니다.",
        "Both objectives select " +
          codes.after +
          ". A different service radius may make the choices diverge.",
        "どちらの目的でも" +
          codes.after +
          "を選びます。半径を変えると結果が異なる場合があります。",
      )
    : t(
        "인원 우선은 " +
          codes.after +
          ", 거리 우선은 " +
          codes.short +
          "입니다. 거리 우선으로 바꾸면 평균 직선거리는 " +
          distM(travel * 1000) +
          " 짧아지고, 반경 안에 드는 주민 수는 " +
          people(exchange) +
          " 줄어듭니다.",
        "Reach picks " +
          codes.after +
          ". Distance picks " +
          codes.short +
          ". The latter shortens the average by " +
          distM(travel * 1000) +
          " but puts " +
          digits(exchange) +
          " fewer residents within the radius.",
        "人数優先は" +
          codes.after +
          "、距離優先は" +
          codes.short +
          "です。距離優先では平均が" +
          distM(travel * 1000) +
          "短くなり、利用圏内の人口は" +
          people(exchange) +
          "減ります。",
      );
  return {
    headline,
    result,
    text: t(
      "2020년 추정치로 비교했습니다. 평균 거리는 반경 밖 주민도 포함합니다.",
      "Compared on the 2020 grid. The mean includes residents outside the radius.",
      "2020年の推計値で比較。平均距離には利用圏外の住民も含みます。",
    ),
    pairs: [
      [cover, now, "cover"],
      [near, short, "distance"],
    ],
  };
}

export function notes(g) {
  const w = dist((g.stepX * 21) / 1000),
    h = dist((g.stepY * 21) / 1000);
  const dims = w + " × " + h;
  return [
    [
      t("누가 어디에 살까", "Who is represented", "人口の推計"),
      t(
        "WorldPop의 2000~2020년 인구 추정 격자에서 5년 간격으로 5개 시점을 뽑았습니다. 국가별 총인구를 유엔 추정치에 맞춘 자료입니다. 실시간 위치나 실제 대출 기록을 수집하지 않습니다.",
        "Five WorldPop snapshots at five-year intervals from 2000 to 2020. National totals are adjusted to UN estimates. There are no live locations or library records.",
        "WorldPopの2000〜2020年の推計人口から5年ごとに5時点を取り出しました。国別総数は国連推計に合わせた値です。位置情報や貸出記録の収集は行いません。",
      ),
    ],
    [
      t("어디까지 볼까", "A fixed window", "表示範囲"),
      t(
        "Natural Earth의 도시 기준점 주변 21×21칸입니다. 중심부 기준 약 " +
          dims +
          "이며 행정구역과 다릅니다. 경도·위도 30초 단위라 북쪽과 남쪽으로 갈수록 동서 폭이 좁아집니다. 국가 파일에서 값이 없는 칸은 제외합니다.",
        "A 21 × 21 window around a Natural Earth city reference point, roughly " +
          dims +
          " at its centre. The extent is independent of administrative boundaries. Cells span 30 arc-seconds, so widths vary with latitude. No-data cells in the country raster are excluded.",
        "Natural Earthの都市基準点周辺の21×21マスです。中心付近で約" +
          dims +
          "、行政区域とは異なります。緯度・経度30秒ごとのマスは高緯度ほど東西が狭くなります。国別データの欠損は除外します。",
      ),
    ],
    [
      t("색과 높이", "Colour and height", "色と高さ"),
      t(
        "각 칸의 인구를 정수로 반올림합니다. 3D 높이는 인구의 제곱근에 비례하고 도시별로 5개 연도에 같은 눈금을 씁니다. 실제 건물 높이와 도로는 표시하지 않습니다. 청록은 A, 주황은 B만 닿는 곳이고 보라는 겹치는 곳입니다. 빈 바닥은 자료가 없는 칸입니다.",
        "Counts are rounded per cell. Heights scale with the square root of estimated population, using a fixed range over time within a city. The model has no building heights or roads. Teal and amber cells have only A or B in range. Purple cells have both. Blank areas lack data.",
        "各マスの人数は四捨五入。高さは推計人口の平方根に比例し、同じ都市の5時点で共通の尺度を使います。実際の建物や道路は表示しません。青緑はAのみ、オレンジはBのみ、紫は両方の利用圏です。空白はデータがない場所です。",
      ),
    ],
    [
      t("정류장을 고르는 기준", "How stops are chosen", "停車場所の選び方"),
      t(
        "A는 2000년의 반경 3km 인구가 가장 많았던 칸에 고정합니다. B는 A를 제외하고 기준 연도에 인구가 있는 칸에서 고릅니다. 인원 우선은 두 반경에 한 번이라도 들어가는 인구를 최대화합니다. 거리 우선은 가까운 정류장까지의 인구 가중 평균 거리를 최소화합니다. 동점이면 다른 기준, 이어서 위에서 아래로 각 행의 왼쪽부터 고릅니다.",
        "A stays at the site with most residents within 3 km in 2000. For B, try each other populated cell of the planning year. Maximize the union within range or minimize the population-weighted mean distance to the nearer stop. Resolve ties by the other objective and then by row and column from the northwest.",
        "Aは2000年に半径3km内の人口が最大のマスに固定。Bは計画年に人口がある他のマスから選びます。人数は利用圏の重なりを一度だけ計上し、距離は近いほうまでの人口加重平均です。同点ならもう一方の基準を使い、それでも同じなら北から順に各行の西を優先します。",
      ),
    ],
    [
      t("이 수치로 알 수 있는 것", "Limits", "結果の限界"),
      t(
        "과거 자료로 두 계획을 비교하는 가상 실험입니다. 연도를 바꿔도 위치는 고정됩니다. 칸 중심 간 대권거리를 미터 단위로 반올림합니다. 실제 보행 경로, 물길, 국경, 수요, 운영비를 반영하지 않습니다. 인구 분포의 변화에는 추정 방식의 영향도 있을 수 있습니다.",
        "A retrospective planning exercise. Changing the display year keeps both stops fixed. Distances use cell-centre great-circle lengths rounded to metres. Walking routes, water crossings, borders, demand and costs are outside the model. Changes may partly reflect estimation methods.",
        "過去の推計値を使った仮想実験です。表示年を変えても停車場所は固定。マス中央間の大圏距離をメートル単位で丸めます。道路、河川、国境、需要、運営費は考慮しません。変化には推計方法の影響が含まれる可能性があります。",
      ),
    ],
  ];
}
