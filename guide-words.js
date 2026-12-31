import { t, lang } from "./world-ui.js";
import { copy } from "./counters-copy.js";
import { labels, sourceLinks } from "./reach-text.js";
import { describe } from "./world-text.js";

export const fullDate = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString(lang, {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
const n = (x) => x.toLocaleString(lang, { maximumFractionDigits: 2 });
export function topics() {
  return {
    traffic: t("통행과 상권", "Streets & retail", "交通と商業"),
    streets: t("택배 수령함", "Parcel lockers", "宅配ロッカー"),
    solar: t("태양광 충전", "Solar charging", "太陽光充電"),
    water: t("빗물 저장", "Rain tanks", "雨水利用"),
    courier: t("우천 배송", "Rainy deliveries", "雨天の配送"),
    cinema: t("야외 상영", "Outdoor cinema", "屋外上映"),
  };
}
export function regions() {
  return [
    t("아시아", "Asia", "アジア"),
    t("유럽", "Europe", "欧州"),
    t("북미", "North America", "北米"),
    t("남미", "South America", "南米"),
    t("아프리카·걸프", "Africa & Gulf", "アフリカ・湾岸"),
    t("오세아니아", "Oceania", "オセアニア"),
  ];
}
const link = (url, txt) =>
  `<a href="${url}" target="_blank" rel="noopener">${txt} ↗</a>`;
export function words(story, model) {
  const { kind, id, date, row } = model;
  if (kind === "streets") {
    const x = model.study,
      u = labels(x);
    const key =
      x.mode === "closed"
        ? String(x.choice + 1).padStart(2, "0")
        : "ABCDE"[x.other];
    const text = t(
      "550m 안에 드는 출발점",
      "Origins within 550 m",
      "550m以内の出発点",
    );
    const method = t(
      "지도에서 서로 떨어진 출발점 48곳을 골라 직선거리와 도로망의 최단 거리를 계산합니다. 길은 양방향으로 놓고 구역 밖 경로와 실제 통행 제한은 반영하지 않습니다. 각 막대는 한 출발점의 거리입니다.",
      "Each bar is a distance for one of 48 synthetic origins. The local street graph is undirected. Paths beyond the square and real access restrictions are omitted. Do not use for navigation.",
      "棒は48の出発点からの距離です。区域内の道路を双方向として最短距離を計算。区域外の道や実際の通行制限は含みません。",
    );
    return {
      metric: text,
      chart: t("출발점별 거리", "Distance by origin", "地点ごとの距離"),
      unit: t("곳", "sites", "地点"),
      symbol: "m",
      a: u.a,
      b: u.b,
      label: u.title + " · " + key,
      prompt: t(
        "위치나 구간을 눌러 같은 48곳에서 다시 계산해 보세요.",
        "Select a test below. The same 48 origins stay in place.",
        "位置や区間を選んで比較します。48の出発点は固定です。",
      ),
      method,
      caution: t(
        "1.2km 사각 구역 한 곳 · 도로와 건물 윤곽은 지도 자료입니다. 수령함과 공사, 높이는 가상입니다.",
        "1.2 km square · Mapped streets and outlines. Simulated lockers, closures and heights.",
        "1.2km四方の地図。ロッカー・工事・建物の高さは仮の設定です。",
      ),
      credit: sourceLinks(id),
      source:
        "© OpenStreetMap contributors" +
        (id === "yaounde" ? " · © Microsoft" : ""),
      context: t("출발점", "Origin", "出発点"),
      stamp: () => t("구역 내 모의 경로", "Model routes", "区域内の模擬経路"),
    };
  }
  if (kind === "cart") {
    const method = t(
      "도심 보행 계수기 두 곳을 비교합니다. 다음 시간의 통행량에 2%를 곱하고 소수점 아래는 버립니다. 비교 표의 판매량은 13시대에 장소를 골랐을 때의 14시대 추정치입니다.",
      "The two counts are from different sites. Model sales use 2% of next hour’s passages, rounded down. The cards compare 14:00 estimates for a 13:00 site choice.",
      "別々の地点で計測。次の1時間の通行の2％を切り捨てで販売数に換算します。カードは13時台に選んだときの14時台の推定です。",
    );
    return {
      metric: t(
        "14시대 예상 판매량",
        "Model sales at 14:00",
        "14時台の推定販売数",
      ),
      chart: t("다음 시간 판매량", "Next hour sales", "次の時間の販売数"),
      unit: t("개", "cones", "個"),
      a: t("버크 거리", "Bourke St", "バーク通り"),
      b: t("프린시스 다리", "Princes Bridge", "プリンセス橋"),
      label: fullDate(date),
      prompt: t(
        "13시대의 두 장소를 보고 한 시간 뒤에 팔릴 개수를 비교합니다.",
        "Choose at 13:00. Compare estimated sales an hour later.",
        "13時台に場所を選び、1時間後の販売数を比べます。",
      ),
      method,
      caution: t(
        "2025년 2월 보행 기록 · 두 장소를 나란히 그렸습니다. 판매량은 가정입니다.",
        "February 2025 counts · Separate sites shown side by side. Sales are simulated.",
        "2025年2月の通行記録。別の2地点を並べて表示。販売数は仮定です。",
      ),
      credit:
        link(
          "https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/",
          "© City of Melbourne",
        ) +
        " " +
        link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"),
      source: "© City of Melbourne · CC BY 4.0",
      context: t("선택 시각", "Decision time", "選ぶ時刻"),
      stamp: (f) =>
        t("통행", "Passages", "通行") + " " + n(f.x) + " / " + n(f.y),
    };
  }
  if (kind === "counts") {
    const u = copy(id);
    const desc = {
      taipei: t(
        "타이베이역 출발만 안내하거나 14시에 방향을 바꿉니다.",
        "Always show Taipei Main departures, or switch at 14:00.",
        "台北発のままか、14時に向きを切り替えます。",
      ),
      seattle: t(
        "시간당 240건을 반반 또는 직전 통행 비율로 나눕니다.",
        "Split 240 slots equally or by the preceding hour.",
        "毎時240件を均等または前の時間の比率で配分。",
      ),
      paris: t(
        "두 곳 모두 8시 시작 또는 한 곳만 12시로 변경합니다.",
        "Start both at 08:00, or shift one to 12:00.",
        "両方8時、または一方だけ12時に変更します。",
      ),
      newyork: t(
        "지원 인력을 정오 또는 16시부터 네 시간 배치합니다.",
        "Run a four-hour boost from noon or 16:00.",
        "正午または16時から4時間増員します。",
      ),
      buenosaires: t(
        "17시부터 한 시간 또는 대기 15명부터 추가 개방합니다.",
        "Open extra gates at 17:00 or after a queue of 15.",
        "17時からか、15人の待ちが生じた後に増設。",
      ),
      mexico: t(
        "그대로 두거나 정오에 자전거를 30대로 맞춥니다.",
        "Leave the dock alone or reset to 30 bikes at noon.",
        "そのままか、正午に自転車を30台に戻します。",
      ),
      zurich: t(
        "시간 평균과 15분 기록을 같은 기준 70건으로 비교합니다.",
        "Compare uniform and recorded quarters against 70.",
        "均等配分と15分ごとの計測値を基準70件で比較。",
      ),
      dublin: t(
        "엽서 700장을 50 대 50 또는 35 대 65로 배분합니다.",
        "Split 700 postcards 50/50 or 35/65.",
        "はがき700枚を50対50か35対65で分けます。",
      ),
      singapore: t(
        "처음 집계로 고정하거나 세 번 관측할 때마다 갱신합니다.",
        "Freeze the first value or refresh every third observation.",
        "初回のままか、3回の観測ごとに更新します。",
      ),
    };
    const metric =
      id === "zurich"
        ? t(
            "15분 기준 초과 건수 합계",
            "Total excess over the 15-min limit",
            "15分の基準を超えた件数の合計",
          )
        : id === "paris"
          ? t(
              "작업과 겹친 최대 시간당 통행",
              "Peak hourly passes during work",
              "作業中の最大時間通行数",
            )
          : u.lead;
    return {
      metric,
      chart: u.chart,
      unit: u.unit,
      a: u.a,
      b: u.b,
      label: fullDate(date),
      prompt: desc[id],
      method: u.method + " " + u.caution,
      caution: t(
        "2025년 8월 공개 집계 · 장소와 이동은 모형이며 운영 효과는 모의실험입니다.",
        "August 2025 public counts · Locations and movement are illustrative. Outcomes are simulated.",
        "2025年8月の公開集計。場所や動きは模式図で、運用結果はシミュレーションです。",
      ),
      credit:
        link(u.url, u.source) +
        " " +
        link(u.terms, u.rights) +
        (id === "paris"
          ? ` <a href="world-paris.js" download>Paris Data · ODbL ↓</a>`
          : ""),
      source: u.case,
      context: fullDate(date),
      stamp: (f) => u.live(f, "B"),
    };
  }
  const u = describe(t)[kind];
  const [metric, prompt, stamp] = {
    solar: [
      t("하루 동안 외부에서 받은 전력량", "Daily grid energy", "1日の買電量"),
      t(
        "같은 충전 수요를 전력망만 쓸 때와 태양광부터 쓸 때로 비교합니다.",
        "Meet the same charging demand using grid power alone or solar first.",
        "同じ充電需要で電力網のみと太陽光優先を比較。",
      ),
      (f) =>
        t("일사량", "Solar exposure", "日射量") + " · " + n(f.sun) + " Wh/m²",
    ],
    water: [
      t("하루에 필요한 수돗물", "Daily mains water", "1日の水道使用量"),
      t(
        "매일 두 번, 120L씩 씁니다. 빗물로 얼마나 대체할 수 있을까요?",
        "Draw 120 L twice a day. How much tap water can rain replace?",
        "毎日2回、120Lずつ使います。雨水でどこまで補える？",
      ),
      (f) => t("남은 빗물", "Stored", "貯水") + " · " + n(f.tank / 10) + " L",
    ],
    courier: [
      t(
        "가장 많이 밀렸을 때의 배송 건수",
        "Peak parcel queue",
        "最大配達待ち件数",
      ),
      t(
        "한 시간에 0.5mm 이상 내릴 때만 처리 물량을 늘립니다.",
        "Add capacity only in hours with at least 0.5 mm of rain.",
        "毎時0.5mm以上の雨のときだけ処理枠を増やします。",
      ),
      (f) => t("강수량", "Precipitation", "降水量") + " · " + n(f.rain) + " mm",
    ],
    cinema: [
      t(
        "네 시간 중 조건이 맞는 시간",
        "Usable hours out of four",
        "4時間のうち条件に合う時間",
      ),
      t(
        "16시 시작과 17시 시작을 강수량과 밝기로 비교합니다.",
        "Compare 16:00 and 17:00 starts under rain and light filters.",
        "16時開始と17時開始を降水量と明るさで比較。",
      ),
      (f) => n(f.rain) + " mm · " + n(f.sun) + " Wh/m²",
    ],
  }[kind];
  return {
    metric,
    chart:
      kind === "solar"
        ? t("시간별 외부 전력량", "Grid energy", "時間ごとの買電量")
        : kind === "water"
          ? t("시간별 수돗물", "Mains draw", "時間別の水道")
          : u.chart,
    unit: u.unit,
    a: u.a,
    b: u.b,
    label: fullDate(date) + " · " + u.options[row.choice],
    prompt,
    method: u.details,
    caution: t(
      "2025년 NASA POWER의 지역별 기상 추정치 · 운영 결과와 3D 장면은 모의실험입니다.",
      "2025 NASA POWER gridded estimates · Operations and 3D scenes are simulated.",
      "2025年のNASA POWER格子推定値。運用結果と3Dはシミュレーションです。",
    ),
    credit:
      link(story.place.source, "NASA POWER · " + story.place[lang]) +
      " " +
      link(
        "https://power.larc.nasa.gov/docs/acknowledgements/",
        "NASA POWER Project",
      ) +
      " " +
      link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"),
    source: "NASA POWER · 2025",
    context: fullDate(date),
    stamp,
  };
}
