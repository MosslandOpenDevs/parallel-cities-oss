import { $, t, lang, put, pressed, saveFile } from "./world-ui.js";
import { metresText as metres } from "./trail-copy.js";
import { variations, variationTable, radii } from "./trail-sensitivity.js";

const blocks = (tag, content, cls) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (content) n.textContent = content;
  return n;
};
const span = (a, b) => (a === b ? metres(a) : metres(a) + " – " + metres(b));
const signed = (n) =>
  n === 0
    ? t("동일", "Same", "同じ")
    : (n > 0 ? "+" : "−") + metres(Math.abs(n));
const names = () => [
  t("북쪽", "North", "北"),
  t("동쪽", "East", "東"),
  t("남쪽", "South", "南"),
  t("서쪽", "West", "西"),
];
let current = null,
  radius = 50,
  selected = -1,
  key = "",
  version = "";
export function entrances(city) {
  const changed = city !== current;
  if (changed) {
    selected = -1;
    current = city;
  }
  const next = city.id + "-" + lang + "-" + radius;
  if (key === next) return;
  key = next;
  const v = variations(city.id, radius);
  if (selected < 0) selected = v.alternative?.site ?? v.strongest;
  const m = metres(radius);
  const label = (i) => city.sites[i][lang];
  put(
    "testQuestion",
    t(
      "입구가 지도 표시에서 " + m + " 떨어져 있다면?",
      "What if the entrance is " + m + " from the map pin?",
      "入口が地図の印から" + m + "先なら？",
    ),
  );
  put(
    "testSummary",
    t(
      "다섯 곳에 필요한 추가 거리",
      "Extra distance for five shops",
      "5店に必要な追加距離",
    ) +
      " · " +
      span(v.lo, v.hi),
  );
  put(
    "testIntro",
    t(
      "명소 한 곳을 골라 기준점을 동서남북으로 한 번에 한 방향씩 옮깁니다. 세 팀의 코스를 처음부터 다시 짜면, 다섯 가게를 모두 소개하는 데 필요한 팀별 추가 거리는 어떻게 달라질까요?",
      "Move one landmark in one direction at a time. Replan all three trips from scratch. How much extra distance must each team be allowed to feature all five shops?",
      "一つの名所の位置を東西南北に一方向ずつ動かし、3組のコースを一から組み直します。5店すべてを紹介するには、1組あたりどれだけの追加距離が必要でしょうか。",
    ),
  );
  put("stepName", t("기준점 이동", "Shift one point", "位置をずらす"));
  put(
    "testBasis",
    t("원래 좌표", "Original points", "元の座標") + " · " + metres(v.baseline),
  );
  put(
    "testCaveat",
    t(
      "안내문 다섯 건을 쓰는 별도 모의실험입니다. 점은 계산에 쓰는 위치이며 실제 출입구와 다를 수 있습니다. 24가지 가정의 범위로, 위에서 고른 코스와 지출 기록은 그대로입니다.",
      "This separate test allows five guide cards. The range covers 24 hypothetical shifts. Reference points may differ from entrances. The selected itinerary and ledger above stay unchanged.",
      "案内文5件分を使った別の試算です。表示範囲は24通りの仮定によるものです。基準点と実際の入口は異なる場合があります。上のコースや支払い履歴は変わりません。",
    ),
  );
  put(
    "rangeLegend",
    t(
      "세로선은 기존 한도, 막대는 네 방향의 최솟값과 최댓값입니다. 장소를 골라 비교하세요.",
      "A tick marks the original limit. Each bar spans the four directions. Pick a place to compare.",
      "縦線は元の上限、棒は4方向の最小値から最大値まで。場所を選んで比較できます。",
    ),
  );
  const grid = $("shiftRows");
  const extent = Math.max(v.hi - v.baseline, v.baseline - v.lo, 1);
  const percent = (n) => 50 + (47 * (n - v.baseline)) / extent;
  const update = (i) => {
    selected = i;
    [...grid.children].forEach((e, j) => pressed(e, i === j));
    const samples = v.rows[i].shifts;
    const heading =
      (i ? i + " · " : t("출발 · ", "Start · ", "出発 · ")) + label(i);
    put("testLocation", heading);
    $("testDirections").replaceChildren(
      ...samples.map((row, j) => {
        const tile = blocks("div");
        const delta = blocks("span", signed(row.delta));
        delta.dataset.delta = Math.sign(row.delta);
        tile.append(
          blocks("small", names()[j]),
          blocks("b", metres(row.reach)),
          delta,
        );
        return tile;
      }),
    );
    const harder = samples.filter((v) => v.delta > 0).length;
    put(
      "testResult",
      t(
        "기존 한도 " +
          metres(v.baseline) +
          "로는 네 방향 중 " +
          (4 - harder) +
          "가지 경우에 다섯 곳을 모두 소개할 수 있습니다.",
        "At the original limit of " +
          metres(v.baseline) +
          ", all five shops fit in " +
          (4 - harder) +
          " of the four directions.",
        "元の上限" +
          metres(v.baseline) +
          "で、4方向のうち" +
          (4 - harder) +
          "方向で5店すべてを紹介できます。",
      ),
    );
  };
  v.rows.forEach((row, i) => {
    let b = grid.children[i];
    if (!b) {
      b = blocks("button");
      b.append(blocks("b"), blocks("span", "", "uncertainty"), blocks("small"));
      b.children[1].append(blocks("i"));
      grid.append(b);
    }
    b.onclick = () => update(i);
    const text = (i || "◆") + " · " + label(i);
    b.children[0].textContent = text;
    const strip = b.children[1].firstChild;
    strip.style.left = percent(row.lo) + "%";
    strip.style.width = percent(row.hi) - percent(row.lo) + "%";
    b.lastChild.textContent = span(row.lo, row.hi);
    b.title = text + " · " + span(row.lo, row.hi);
  });
  update(selected);
  radii.forEach((value, j) => {
    const b = $("testRadius").children[j];
    b.textContent = metres(value);
    pressed(b, value === radius);
    b.onclick = () => {
      radius = value;
      entrances(current);
    };
  });
  $("testTable").onclick = () =>
    saveFile(
      "trail-" + city.id + "-" + radius + "m.csv",
      variationTable(city.id, radius),
    );
  const note = $("alternate");
  const alt = v.alternative;
  note.hidden = !alt;
  if (alt) {
    const msg = label(alt.site);
    const effect = metres(v.baseline) + " → " + metres(alt.reach);
    const link = blocks("a", msg + " ↗");
    link.href =
      "https://www.wikidata.org/wiki/" + city.sites[alt.site].q + "#P625";
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    note.replaceChildren(
      link,
      blocks("b", effect),
      blocks(
        "p",
        t(
          "이 명소에는 공개 좌표가 두 개 있습니다. " +
            metres(alt.step) +
            " 떨어진 다른 좌표를 쓰면 필요한 추가 거리가 " +
            metres(alt.delta) +
            " 늘어납니다. 위 가정과 별도로 계산했습니다.",
          "This landmark has two published coordinates. The other one, " +
            metres(alt.step) +
            " away, adds " +
            metres(alt.delta) +
            " to the required allowance. This is separate from the hypothetical shifts.",
          "公開座標は2件あります。もう一つの座標は" +
            metres(alt.step) +
            "離れており、必要な追加距離は" +
            metres(alt.delta) +
            "増えます。上の仮定とは別に計算しました。",
        ),
      ),
    );
  }
  const details = $("entrances");
  if (!version && location.hash === "#entrances") {
    details.open = true;
    requestAnimationFrame(() =>
      details.scrollIntoView({ behavior: "instant", block: "start" }),
    );
  }
  version = city.id;
}
