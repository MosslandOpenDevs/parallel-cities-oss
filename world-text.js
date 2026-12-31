// The four decisions share measured units, but use different hypothetical rules.
export function describe(t) {
  return {
    solar: {
      title: t("태양광 충전", "Solar charging", "太陽光充電"),
      question: t(
        "옥상 태양광으로 로봇 충전 전력을 얼마나 줄일까요?",
        "How much grid power can a solar roof replace?",
        "屋上の太陽光で充電用の買電量はどれだけ減る？",
      ),
      hint: t(
        "패널 용량을 바꾸고 낮에 만든 전기를 충전 시간에 얼마나 쓰는지 보세요.",
        "Change the roof capacity. See when sunlight coincides with charging.",
        "パネル容量を変え、日中の発電を充電に使える時間を確認します。",
      ),
      knob: t("옥상 패널 용량", "Roof array size", "パネル容量"),
      options: ["0.6 kW", "1.2 kW", "2.4 kW"],
      a: t("전력망만 사용", "Grid only", "買電のみ"),
      b: t("태양광부터 사용", "Solar first", "太陽光を優先"),
      label: t(
        "하루 동안 줄인 구매 전력량",
        "Grid energy avoided today",
        "1日で減らせた買電量",
      ),
      unit: "kWh",
      factor: 1000,
      why: t(
        "매일 08~18시, 한 시간에 300 Wh씩 두 대를 충전합니다. 남는 태양광 전력은 저장하지 않습니다.",
        "Two 300 Wh charges per hour from 08 to 18 inclusive. Surplus solar energy is not stored.",
        "毎日8時台から18時台まで、1時間に2台を各300 Wh充電。余った電力は蓄えません。",
      ),
      chart: t("시간별 태양광 이용량", "Solar energy used", "太陽光の利用量"),
      key: t(
        "연한 막대는 발전량 · Wh",
        "Pale bars show generation · Wh",
        "薄い棒は発電量 · Wh",
      ),
      details: t(
        "수평면 일사량에 패널 정격 용량을 곱하고 손실을 20%로 가정합니다. 1,000 Wh/m²에서 1 kW 패널은 800 Wh를 만듭니다. 시간별 발전량을 Wh로 반올림해 충전 수요와 비교합니다. 그늘·경사·배터리 손실은 계산하지 않습니다.",
        "A 1 kW array produces 800 Wh under 1,000 Wh/m² of horizontal solar exposure in this model. We assume 20% losses, round each hour to Wh and use only the energy that meets charging demand. Tilt, shade and battery losses are outside this calculation.",
        "水平面日射量が1,000 Wh/m²なら1 kWのパネルで800 Whを発電する想定です。損失20%として1時間ごとにWh単位で四捨五入し、充電需要を上限に使います。傾き、日陰、蓄電池の損失は考慮しません。",
      ),
    },
    water: {
      title: t("빗물 저장", "Rain tanks", "雨水利用"),
      question: t(
        "빗물을 모아 두면 공원에 쓸 수돗물이 얼마나 줄까요?",
        "How much tap water can rain replace in a park?",
        "雨水をためると公園の水道使用量はどれだけ減る？",
      ),
      hint: t(
        "물탱크 크기를 바꾸고 비가 그친 날에도 쓸 물이 남는지 확인하세요.",
        "Resize the tank. Does water remain after the rain stops?",
        "タンク容量を変え、雨がやんだ後も水が残るかを確認します。",
      ),
      knob: t("빗물 탱크 용량", "Tank capacity", "雨水タンクの容量"),
      options: ["120 L", "360 L", "720 L"],
      a: t("수돗물만 사용", "Tap water only", "水道のみ"),
      b: t("빗물부터 사용", "Rain first", "雨水を優先"),
      label: t(
        "하루 동안 아낀 수돗물",
        "Tap water saved today",
        "1日で節約できた水道水",
      ),
      unit: "L",
      factor: 10,
      why: t(
        "아침과 저녁에 각각 120 L씩 물을 줍니다. 매달 선택한 두 주 동안에는 전날 모은 물을 이어 씁니다.",
        "The park uses 120 L in the morning and again in the evening. Water carries over within each two-week sample.",
        "朝と夕方に各120 Lを使います。各月の2週間は前日の水を持ち越します。",
      ),
      chart: t("시간별 남은 빗물", "Rainwater in storage", "タンクの残量"),
      key: t(
        "연한 막대는 넘친 물 · L",
        "Pale bars show overflow · L",
        "薄い棒はあふれた水 · L",
      ),
      details: t(
        "100 m² 지붕에서 내린 비의 80%를 모읍니다. 1 mm에 80 L입니다. 한 시간 동안 빗물을 받아 용량만큼 남긴 뒤 08시와 18시에 사용합니다. 물이 부족하면 수돗물을 보충합니다. 각 14일 구간은 빈 탱크로 시작합니다. 수질과 증발은 다루지 않습니다.",
        "A 100 m² roof captures 80% of precipitation, or 80 L per mm. Collect first, discard overflow, then draw at 08 and 18. Tap water covers the balance. Each 14-day block starts empty. Water quality and evaporation are not modelled.",
        "100 m²の屋根で降水の80%（1 mmあたり80 L）を回収。あふれた分を除き、8時台と18時台に使用、不足分を水道で補います。各14日間の初めは空です。水質や蒸発は対象外です。",
      ),
    },
    courier: {
      title: t("우천 배송", "Rainy deliveries", "雨の日の配送"),
      question: t(
        "비 오는 날, 밀리는 배송을 얼마나 줄일 수 있을까요?",
        "How many parcels pile up on a wet day?",
        "雨の日の配送待ちはどこまで減らせる？",
      ),
      hint: t(
        "비가 올 때 더 처리할 수 있는 물량을 바꾸고 대기 상자가 가장 많았던 때를 찾아보세요.",
        "Add rainy-hour capacity. Find the busiest hour and compare both queues.",
        "雨天時の追加処理数を変え、荷物が最もたまる時間を比べます。",
      ),
      knob: t(
        "비가 올 때 한 시간에 더 보낼 물량",
        "Extra capacity per rainy hour",
        "雨の時間帯の追加配送数",
      ),
      options: [1, 2, 4].map((n) =>
        t("+" + n + "건", "+" + n, "＋" + n + "件"),
      ),
      a: t("기본 배송", "Regular capacity", "通常配送"),
      b: t("우천 대응 추가", "With backup", "応援あり"),
      label: t(
        "하루 최대 대기 건수 감소",
        "Reduction in peak backlog",
        "最大待ち件数の減少",
      ),
      unit: t("건", "parcels", "件"),
      factor: 1,
      why: t(
        "매일 08~17시에는 시간당 주문이 4건 들어옵니다. 비가 오면 처리량이 5건에서 1건으로 줄어드는 가정입니다.",
        "Four parcels arrive each hour from 08 to 17 inclusive. Rain reduces modelled capacity from five to one per hour.",
        "8時台から17時台は毎時4件の注文が入ります。雨の時間帯は配送能力が毎時5件から1件になる想定です。",
      ),
      chart: t("배송을 기다리는 상자", "Parcels waiting", "配送待ちの荷物"),
      key: t(
        "회색은 기본 · 초록은 추가 대응",
        "Grey · regular   Green · backup",
        "グレーは通常、緑は応援あり",
      ),
      details: t(
        "한 시간에 0.5 mm 이상 내린 경우를 우천으로 정한 모의실험입니다. 08~21시까지 먼저 들어온 물량을 처리하고 영업 종료 뒤 남은 물량은 따로 셉니다. 매일 빈 대기열로 시작합니다. 그래프는 각 시간 처리 뒤의 대기량입니다. 실제 배달 기록이나 운행 지침이 아닙니다.",
        "Hours with at least 0.5 mm of precipitation use the wet rule. Dispatch runs from 08 through 21. Each day starts empty. We count the queue after each hour and retain any final backlog for that day. This is a fictional dispatch exercise. No real delivery records or operating guidance are involved.",
        "1時間の降水量が0.5 mm以上なら雨天扱い。8時台から21時台に受付順に配送します。各日開始時は空で、毎時処理後の待ち数と終業時の残りを数えます。実際の配送記録や運行基準ではありません。",
      ),
    },
    cinema: {
      title: t("야외 상영", "Open-air cinema", "屋外上映"),
      question: t(
        "야외 상영을 늦추면 볼 수 있는 시간이 늘어날까요?",
        "Does a later outdoor screening buy more time?",
        "上映を遅らせると屋外で見られる時間は増える？",
      ),
      hint: t(
        "첫 상영 시각을 바꿔 보세요. 해가 져도 비가 오면 상영 시간이 줄어듭니다.",
        "Move the first screening. The sky can get darker and wetter at the same time.",
        "開始時刻を変更します。日が暮れても雨が降ると上映時間は減ります。",
      ),
      knob: t(
        "첫 상영 시각 · 이후 4시간",
        "Four-hour window starting at",
        "上映開始から4時間",
      ),
      options: ["13:00", "17:00", "19:00"],
      a: t("기본 상영", "Original show", "当初の上映"),
      b: t("변경한 상영", "New show", "変更後"),
      label: t(
        "상영 조건을 충족한 시간 차이",
        "Change in suitable hours",
        "条件に合う時間の差",
      ),
      unit: t("시간", "h", "時間"),
      factor: 1,
      why: t(
        "네 차례 상영 중 일사량이 150 Wh/m² 이하이고 비가 0.2 mm 미만인 시간을 셉니다.",
        "Count screening hours with at most 150 Wh/m² of solar exposure and less than 0.2 mm of rain.",
        "4回の上映で日射量が150 Wh/m²以下、降水量が0.2 mm未満の時間を数えます。",
      ),
      chart: t("상영 시간대 비교", "Screening windows", "上映時間を比較"),
      key: t(
        "채운 칸은 조건 충족",
        "Solid marks meet the criteria",
        "塗りつぶしは条件を満たす枠",
      ),
      details: t(
        "기본 일정은 16시부터 네 시간입니다. 회차마다 한 시간의 지역 격자값을 사용합니다. 기준값은 이 실험에서 정한 선호 조건이며 상영 장비의 사양이나 야외 행사 안전 기준이 아닙니다. 풍속과 현장 조건도 따로 검토해야 합니다.",
        "The original programme starts in the 16:00 hour and has four one-hour slots. Each uses a regional hourly estimate. The thresholds are illustrative preferences and do not determine venue safety, visibility, wind limits or equipment performance.",
        "基本は16時台から1時間ずつ4回上映します。地域の時間別推定値で比較します。条件は仮定であり、安全性、視認性、風の制限、機器性能を評価するものではありません。",
      ),
    },
  };
}
