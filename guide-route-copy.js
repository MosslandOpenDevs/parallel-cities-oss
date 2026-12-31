import { lang, t } from "./world-ui.js";
import { fullDate } from "./guide-words.js";

export function subjects() {
  return {
    start: t("첫 여행", "First trip", "最初の旅"),
    rush: t("붐비는 시간", "Rush hour", "混雑の時間"),
    locker: t("동네의 지름길", "On foot", "街の近道"),
    shifts: t("하루 운영", "On shift", "一日の運営"),
    parcels: t("빗속의 배송", "Rainy shifts", "雨の日の配送"),
    sun: t("태양광 충전", "Solar charging", "太陽光充電"),
    tanks: t("빗물과 물탱크", "Rain tanks", "雨と貯水"),
    film: t("야외 상영회", "Open-air films", "屋外上映会"),
    remix: t("마지막 여행", "Final trip", "最後の旅"),
  };
}
const n = (x) => x.toLocaleString(lang, { maximumFractionDigits: 3 });

function countsClue(m, u) {
  const f = m.frames;
  const named = (k, v) => k + " · " + n(v);
  const sum = (rows, key) => rows.reduce((a, x) => a + x[key], 0);
  const both = (rows) => sum(rows, "x") + sum(rows, "y");
  switch (m.id) {
    case "paris":
      return {
        options: [
          t("두 곳 모두 8시", "Both at 08:00", "両方8時"),
          t("리볼리만 정오로", "Rivoli at noon", "リヴォリだけ正午"),
        ],
        hint: t(
          "두 길을 각각 두 시간씩 청소합니다. 작업 중인 길의 통행량을 시간별로 더한 뒤 가장 붐비는 한 시간을 비교하세요.",
          "Work lasts two hours per lane. Compare the busiest hour across the lanes being swept.",
          "1本の清掃は2時間。作業中の道を通った台数を時刻別に合計し、一番多い時間を比べます。",
        ),
        clues: [9, 12].map(
          (i) =>
            f[i].label +
            " · " +
            t("리볼리 ", "Rivoli ", "リヴォリ ") +
            n(f[i].y),
        ),
      };
    case "taipei": {
      const pm = f.filter((x) => x.hour >= 14);
      return {
        clues: [
          named(
            t("14시 이후 타이베이발", "Taipei from 14:00", "14時以降 台北発"),
            sum(pm, "x"),
          ),
          named(
            t("14시 이후 시먼발", "Ximen from 14:00", "14時以降 西門発"),
            sum(pm, "y"),
          ),
        ],
      };
    }
    case "buenosaires":
      return {
        options: [
          t("17시부터 1시간", "17:00–18:00", "17時から1時間"),
          t("15명 대기 시", "After 15 queue", "15人待ちから"),
        ],
        hint: t(
          "역마다 15분에 45명을 처리합니다. 추가 개찰구를 열면 75명까지, 네 번의 15분 구간만 쓸 수 있습니다.",
          "Each station handles 45 entries per quarter hour, or 75 with extra gates for up to four intervals.",
          "各駅の処理数は15分45人。増設で75人にできるのは最大4区間です。",
        ),
        clues: [16, 17].map((h) =>
          named(
            h + ":00–" + (h + 1) + ":00",
            both(f.filter((v) => v.hour === h)),
          ),
        ),
      };
    case "singapore":
      return { clues: [0, f.length - 1].map((i) => named(f[i].label, f[i].x)) };
    case "zurich": {
      const frame = f.reduce((x, z) => (z.actual > x.actual ? z : x));
      return {
        clues: [
          named(
            t("그 시간대 15분 평균", "Quarter-hour mean", "同時間帯の15分平均"),
            frame.smoothed,
          ),
          named(
            t("가장 붐빈 15분", "Busiest 15 min", "最多の15分") +
              " · " +
              frame.label,
            frame.actual,
          ),
        ],
      };
    }
    case "seattle": {
      const peak = f.reduce((a, b) => (a.x + a.y >= b.x + b.y ? a : b));
      const k = Math.max(1, peak.i);
      return {
        clues: [k - 1, k].map(
          (i) => f[i].label + " · NB " + n(f[i].x) + " / SB " + n(f[i].y),
        ),
      };
    }
    case "newyork":
      return {
        options: ["12:00–16:00", "16:00–20:00"],
        clues: [12, 16].map((h) =>
          named(h + ":00–" + (h + 4) + ":00", both(f.slice(h, h + 4))),
        ),
      };
    case "mexico":
      return {
        options: [u.a, t("정오에 30대로", "30 bikes at noon", "正午に30台へ")],
        clues: [
          named(
            t("정오 직전 자전거", "Bikes before noon", "正午直前の台数"),
            f[11].stockA.after,
          ),
          named(
            t(
              "오후 반납 − 대여",
              "Returns − rentals after noon",
              "午後の返却 − 貸出",
            ),
            sum(f.slice(12), "y") - sum(f.slice(12), "x"),
          ),
        ],
      };
    case "dublin":
      return {
        options: ["350 / 350", "245 / 455"],
        hint: t(
          "두 거리에서 11시부터 20시 전까지 통행 20건당 엽서 한 장을 나눠 줍니다. 수요에 맞게 나눠 보세요.",
          "Give out one postcard per 20 passes per hour from 11:00 to 19:59. Split 700 cards between two counters.",
          "11時から19時台まで、通行20件につき1枚を想定。2地点に700枚を配分します。",
        ),
        clues: [0, 1].map((i) =>
          named(
            ["A", "B"][i] +
              " · " +
              t("필요한 엽서", "cards requested", "必要枚数"),
            f.reduce((v, x) => v + x.wanted[i], 0),
          ),
        ),
      };
  }
  throw RangeError("counter");
}

function caseText(id) {
  const cases = {
    paris: t(
      "자전거가 몰리는 시간을 피해 청소하려면?",
      "Which work schedule has fewer bike passes in its busiest hour?",
      "清掃と重なる自転車がピーク時に少ない案は？",
    ),
    taipei: t(
      "안내판이 가리키지 않는 방향으로 이동한 건수를 줄이려면?",
      "Which sign schedule leaves fewer trips without directions?",
      "案内板が示さない方向の移動を減らすには？",
    ),
    buenosaires: t(
      "어떻게 개찰구를 열어야 가장 긴 줄을 줄일까요?",
      "Which gate rule keeps the peak queue shorter?",
      "改札前の最大待ち人数が少ないのは？",
    ),
    singapore: t(
      "앱에 표시된 빈 택시 수와 기록의 평균 차이가 작은 쪽은?",
      "Which update rule keeps the displayed taxi count closer on average?",
      "空車数の表示と記録の平均誤差が小さいのは？",
    ),
    zurich: t(
      "15분마다 70건을 넘는 통행을 더 많이 잡아내는 방법은?",
      "Which method counts more passes beyond 70 per quarter hour?",
      "15分70件を超える通行をより多く捉えるのは？",
    ),
    mexico: t(
      "자전거나 빈 거치대가 부족한 횟수를 줄이려면?",
      "Which plan has fewer shortages of bikes or empty docks?",
      "自転車と空きラックの不足が少ないのは？",
    ),
    dublin: t(
      "어떻게 나눠야 엽서를 못 받는 사람이 줄까요?",
      "How should 700 postcards be split to leave fewer requests unmet?",
      "はがき700枚をどう配れば不足が少ない？",
    ),
    newyork: t(
      "입장객이 몰리는 시간에 맞춰 역무원을 더 배치하려면?",
      "Which shift leaves fewer subway entries over the model limit?",
      "想定した対応人数を超える地下鉄の入場を減らすには？",
    ),
    seattle: t(
      "다리 위 두 계수 지점에 시간당 240건을 배정합니다. 초과분을 줄이려면?",
      "How would you split 240 hourly slots to reduce excess counts?",
      "毎時240件の枠をどう分ければ超過が少ない？",
    ),
  };
  return cases[id];
}

export function prompt(story, models, words, r) {
  const { scope, before, higher } = r;
  const { id, kind } = story;
  const a = models[0],
    b = models[1],
    u = words[before];
  const date = a.date && a.date === b.date ? fullDate(a.date) : null;
  const out = {
    unit: u.unit,
    options: [u.a, u.b],
    hint: u.prompt,
    name: u.label,
  };
  if (kind === "counts")
    return { ...out, title: caseText(id), ...countsClue(models[before], u) };
  if (kind === "cart") {
    const v = a.frames[a.point];
    out.clues = [u.a + " · " + n(v.x), u.b + " · " + n(v.y)];
    return {
      ...out,
      title: t(
        "오후 2시, 어디서 아이스크림이 더 많이 팔릴까요?",
        "Where would you sell more ice creams at 2 pm?",
        "午後2時、アイスがもっと売れるのは？",
      ),
      hint: t(
        `오후 1시부터 한 시간 동안의 통행 기록입니다. 다음 한 시간 통행의 2%를 판매량으로 봅니다.`,
        `These are the 1 pm counts. Model sales are 2% of passes in the following hour.`,
        `13時台の通行数です。次の1時間の通行の2％を販売数とします。`,
      ),
    };
  }
  if (kind === "streets") {
    if (scope === "geometry")
      out.clues = [
        u.a + " · 06 / " + n(Math.round(a.frames[5].a)) + " m",
        u.b + " · 06 / " + n(Math.round(a.frames[5].b)) + " m",
      ];
    if (scope === "geometry")
      return {
        ...out,
        title: t(
          "수령함이 550m 안에 있다고 보는 출발점이 더 많은 쪽은?",
          "Which measure puts more origins within 550 m?",
          "550m圏内に入る出発点が多いのは？",
        ),
        hint: t(
          "같은 수령함과 출발점 48곳을 씁니다. 06번에서 골목을 따라가면 한 번 돌아가야 합니다.",
          "The same locker and 48 origins. Look at the bend on the route from origin 06.",
          "ロッカーと出発点48か所は同じ。06からの道は直進できません。",
        ),
      };
    const key = (m) =>
      m.mode === "closed"
        ? String(m.choice + 1).padStart(2, "0")
        : "ABCDE"[m.study.other];
    const hint =
      a.mode === "second"
        ? t(
            "A는 그대로 둡니다. 수령함을 하나 더 놓으면 각 출발점에서는 길이 짧은 쪽을 선택합니다.",
            "Keep A. With one new locker, each origin takes the shorter road route.",
            "Aを残し、ロッカーを一つ追加。各出発点から近い方を選びます。",
          )
        : a.mode === "closed"
          ? t(
              "수령함은 그대로 두고 도로 한 구간씩을 막아 봅니다. 출발점은 48곳입니다.",
              "Try closing one street segment at a time. Keep the same locker and 48 origins.",
              "ロッカーを動かさず道を1区間ずつ閉じ、同じ48地点から比べます。",
            )
          : t(
              "두 후보지에 각각 수령함 하나만 둡니다. 원 안에 들어도 길을 따라가면 더 멀 수 있습니다.",
              "Try one locker per site. A short radius can hide a long route.",
              "各候補に1台ずつ置いて比較。円内でも道のりは長いかもしれません。",
            );
    return {
      ...out,
      name: t("48곳 · 550m", "48 origins · 550 m", "48地点・550m"),
      options: words.map((w) => w.label),
      clues: models.map((m) => {
        const affected = m.frames.filter((k) => Math.abs(k.a - k.b) > 0.000001);
        const keyLabel = key(m);
        if (m.mode === "radius")
          return (
            keyLabel +
            " · " +
            t("원 안 ", "Inside circle ", "円内 ") +
            m.a +
            t("곳", " sites", "地点")
          );
        if (m.mode === "closed")
          return (
            keyLabel +
            " · " +
            t("우회 ", "Detours ", "迂回 ") +
            affected.length +
            t("곳", " sites", "地点")
          );
        const far = Math.max(...m.frames.map((f) => Math.round(f.a - f.b)));
        return (
          keyLabel +
          " · " +
          t("최대 단축 ", "Largest cut ", "最大短縮 ") +
          n(far) +
          " m"
        );
      }),
      hint,
      title:
        scope === "shorter"
          ? t(
              `${key(a)}와 ${key(b)} 중 어디에 추가해야 더 많은 곳에서 거리가 줄까요?`,
              `Which addition shortens more routes, ${key(a)} or ${key(b)}?`,
              `${key(a)}と${key(b)}、より多くの道のりが短くなる追加先は？`,
            )
          : t(
              "길을 따라 550m 안에 갈 수 있는 출발점이 더 많은 쪽은?",
              "Which scenario puts more origins within 550 m by road?",
              "道のり550m以内の出発点が多いのは？",
            ),
    };
  }
  if (kind === "cinema") {
    const m = models[before];
    const hint = [16, 20].map((h) => {
      const f = m.frames[h];
      return f.label + " · " + n(f.sun) + " Wh/m², " + n(f.rain) + " mm";
    });
    return {
      ...out,
      name: fullDate(m.date),
      title: t(
        "네 시간 중 상영 가능한 시간이 더 긴 쪽은?",
        "Which four-hour slot has more usable screening hours?",
        "4時間の枠で上映できる時間が長いのは？",
      ),
      options: [m.frames[16].label, m.frames[m.row.value].label],
      hint: t(
        "세 시간은 겹칩니다. 나머지 한 시간의 일사량이 150 Wh/m² 이하이고 강수량이 0.2 mm 미만인지 보세요.",
        "Three hours overlap. Check the two ends for sun ≤ 150 Wh/m² and rain < 0.2 mm.",
        "3時間は共通。入れ替わる1時間で、日射150 Wh/m²以下、雨0.2 mm未満を確認。",
      ),
      clues: hint,
    };
  }
  const opts = words.map((w, i) =>
    date ? w.label.split(" · ").at(-1) : fullDate(models[i].date),
  );
  const shared = {
    ...out,
    options: opts,
    name: date || words[0].label.split(" · ").at(-1),
  };
  if (kind === "solar") {
    return {
      ...shared,
      title:
        scope === "shortage"
          ? t(
              "외부 전력이 필요한 시간이 더 짧은 쪽은?",
              "Which array needs the grid for fewer hours?",
              "外部電力が必要な時間が短いのは？",
            )
          : higher
            ? t(
                "전력망에서 더 많이 사 와야 하는 날은?",
                "Which day needs more grid energy?",
                "系統電力を多く使う日は？",
              )
            : t(
                "외부 전력을 더 적게 쓰는 날은?",
                "Which day needs less grid energy?",
                "系統電力の使用量が少ない日は？",
              ),
      unit: scope === "shortage" ? t("시간", "h", "時間") : "kWh",
      hint: t(
        "매일 오전 8시부터 11시간 동안 시간당 0.6 kWh를 충전합니다. 남은 태양광 전력은 나중에 쓸 수 없습니다.",
        "The chargers need 0.6 kWh each hour for 11 hours from 08:00. There is no storage.",
        "8時から11時間、毎時0.6 kWhずつ充電。余った電力はためられません。",
      ),
      clues: models.map(
        (m, i) =>
          opts[i] +
          " · " +
          n(m.frames.reduce((v, f) => v + f.generated, 0) / 1000) +
          " kWh " +
          t("하루 발전량", "generated", "発電"),
      ),
    };
  }
  if (kind === "water") {
    return {
      ...shared,
      title: t(
        "오늘 수돗물이 더 적게 필요한 탱크는?",
        "Which tank needs less mains water today?",
        "今日の水道使用量が少ないタンクは？",
      ),
      hint: t(
        "아침과 저녁에 120 L씩 씁니다. 비가 오기 전부터 남아 있던 물도 쓸 수 있습니다.",
        "Draw 120 L each morning and evening. Yesterday’s water can carry over.",
        "朝と夕方に120 Lずつ使います。前日からの貯水も利用できます。",
      ),
      clues: models.map(
        (m, i) =>
          opts[i] +
          " · " +
          t("자정에 ", "At midnight ", "0時に ") +
          n(m.frames[0].opening / 10) +
          " L",
      ),
    };
  }
  const remaining = scope === "remaining";
  if (id === "bangkok")
    shared.name = t("기본 배송", "Regular shift", "通常配送");
  const title = remaining
    ? higher
      ? t(
          "기본 배송만 하면 마감 때 더 많이 남는 날은?",
          "Under normal staffing, which day ends with more parcels?",
          "通常体制で閉店時の残りが多い日は？",
        )
      : t(
          "마감 때 미배송 건수가 더 적은 쪽은?",
          "Which plan leaves fewer parcels at closing?",
          "閉店時の未配達が少ない方は？",
        )
    : higher
      ? t(
          "밀린 택배가 가장 많은 순간을 비교하면 어느 날이 더 많을까요?",
          "Which day has the larger peak queue?",
          "最大待ち件数が多い日は？",
        )
      : t(
          "가장 붐빈 시간의 미배송 건수가 더 적은 쪽은?",
          "Which has the smaller peak backlog?",
          "最大待ち件数が少ないのは？",
        );
  const hint =
    remaining && id === "bangkok"
      ? t(
          "비가 시간당 0.5mm 이상 내리면 1건, 아니면 5건씩 보냅니다. 주문은 17시대에 끝나고 배송은 21시대까지 합니다.",
          "Send 1 parcel per hour with ≥ 0.5 mm of rain, otherwise 5. Orders end at 17:59, shifts at 21:59.",
          "雨が0.5 mm以上なら毎時1件、それ以外は5件。受付は17時台まで、発送は21時台まで。",
        )
      : t(
          "8시부터 10시간 동안 시간당 4건씩 들어옵니다. 0.5mm 이상 내린 시간에만 기본 1건에 인력을 더해 처리합니다.",
          "Four orders arrive hourly for ten hours from 08:00. Extra capacity applies above the one parcel per hour base when rain reaches 0.5 mm.",
          "8時から10時間、毎時4件受注。雨が0.5mm以上の時間だけ、通常の1件に処理枠を加えます。",
        );
  return {
    ...shared,
    title,
    hint,
    clues: models.map((m, i) => {
      const wet = m.frames.filter((f) => f.wet && f.h >= 8 && f.h <= 21).length;
      const rain = n(
        m.frames.reduce((v, f) => v + Math.round(f.rain * 100), 0) / 100,
      );
      return (
        opts[i] +
        " · " +
        rain +
        " mm / " +
        t("우천 ", "Wet ", "雨 ") +
        wet +
        t("시간", " h", "時間")
      );
    }),
  };
}
