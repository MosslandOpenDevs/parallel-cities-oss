import { t, lang } from "./world-ui.js";
import { cityOf } from "./world-model.js";

export const title = (k) =>
  ({
    solar: t(
      "태양광으로 충전하면 전기를 얼마나 덜 살까요?",
      "How much grid energy can solar charging replace?",
      "太陽光で充電すると、買う電気はどれだけ減る？",
    ),
    water: t(
      "같은 빗물통을 두면 수돗물을 얼마나 아낄까요?",
      "How much tap water can one rain tank save?",
      "同じ雨水タンクで、水道水をどれだけ節約できる？",
    ),
    courier: t(
      "비 올 때 지원팀을 보내면 밀린 배송이 줄어들까요?",
      "Can a rain team cut the delivery backlog?",
      "雨の日に応援を増やすと、配達待ちは減る？",
    ),
    cinema: t(
      "야외 영화 시간을 바꾸면 상영하기 더 좋을까요?",
      "Will a new showtime help an outdoor cinema?",
      "屋外上映の時間を変えると、条件は良くなる？",
    ),
  })[k];
export const metric = (k) =>
  ({
    solar: t(
      "지금까지 줄인 구매 전력량",
      "Grid energy saved so far",
      "ここまでの買電削減量",
    ),
    water: t(
      "지금까지 아낀 수돗물",
      "Tap water saved so far",
      "ここまでの節水量",
    ),
    courier: t(
      "현재까지 최대 대기량 감소",
      "Peak queue reduction so far",
      "ここまでの最大待ち件数の減少",
    ),
    cinema: t(
      "상영 조건에 맞는 시간 증감",
      "Change in suitable hours",
      "条件に合う時間の増減",
    ),
  })[k];
export const consumption = (k) =>
  ({
    solar: t("구매 전력", "Grid draw", "買電量"),
    water: t("수돗물", "Tap water", "水道水"),
    courier: t("최대 대기", "Peak queue", "最大待ち"),
    cinema: t("조건 충족", "Suitable", "条件に合う時間"),
  })[k];
export const preference = (k) =>
  ({
    solar: t("같은 정격 용량", "Array rating", "パネル容量"),
    water: t("빗물통 크기", "Tank size", "タンク容量"),
    courier: t("우천 시 시간당", "Extra in rain / h", "雨天時の追加数／時"),
    cinema: t("상영 시작", "Showtime", "開始時刻"),
  })[k];
export function hours(k, f, row, mode) {
  const nt = (n, d = 2) => n.toLocaleString(lang, { maximumFractionDigits: d });
  const a = mode === "a";
  if (k === "solar") {
    const sun = nt(f.sun) + " Wh/m²",
      used = nt(a ? 0 : f.used) + " Wh";
    return t(
      "일사량 " + sun + " · 태양광 이용 " + used,
      "Sun " + sun + " · Solar used " + used,
      "日射 " + sun + " · 太陽光利用 " + used,
    );
  }
  if (k === "water") {
    const amount = nt(f.rain) + " mm",
      volume = nt(a ? 0 : f.tank / 10) + " L";
    return t(
      "강수 " + amount + " · 잔량 " + volume,
      "Rain " + amount + " · Stored " + volume,
      "雨 " + amount + " · 残量 " + volume,
    );
  }
  if (k === "courier") {
    const n = f[mode],
      rain = nt(f.rain) + " mm";
    return t(
      "강수 " + rain + " · 대기 " + n + "건",
      "Rain " + rain + " · Waiting " + n,
      "雨 " + rain + " · 待ち " + n + "件",
    );
  }
  const slot = a ? f.slotA : f.slotB;
  const label = slot
    ? f.suitable
      ? t("조건 충족", "Suitable", "条件を満たす")
      : t("조건 미달", "Outside limits", "条件に合わない")
    : t("상영 시간 전후", "Off schedule", "上映時間外");
  return nt(f.sun) + " Wh/m² · " + nt(f.rain) + " mm · " + label;
}
export function explain(day) {
  const k = day.left.topic;
  const total = (frames, field) => frames.reduce((n, r) => n + r[field], 0);
  const statistic = (r) => {
    const rain = total(r.frames, "rain").toLocaleString(lang, {
      maximumFractionDigits: 2,
    });
    const city = cityOf(r.id)[lang];
    if (k === "solar") {
      const made = total(r.frames, "generated") / 1000;
      const used = total(r.frames, "used") / 1000;
      return t(
        `${city} 발전 ${made} 중 ${used} kWh 사용`,
        `${city} used ${used} of ${made} kWh generated`,
        `${city}は発電した${made} kWhのうち${used} kWhを使用`,
      );
    }
    if (k === "water") {
      const start = r.frames[0].opening / 10;
      return t(
        `${city} 시작 잔량 ${start} L, 강수 ${rain} mm`,
        `${city} opened with ${start} L and had ${rain} mm of rain`,
        `${city}は開始時${start} L、降水量${rain} mm`,
      );
    }
    if (k === "courier") {
      const open = r.frames.filter(
        (f) => f.h >= 8 && f.h <= 21 && f.wet,
      ).length;
      return t(
        `${city} 지원 ${open}시간, 최대 대기 ${r.a}→${r.b}건`,
        `${city} called for backup for ${open} h, peak queue ${r.a} → ${r.b}`,
        `${city}は応援${open}時間、最大待ち${r.a}→${r.b}件`,
      );
    }
    return t(
      `${city} 조건 충족 ${r.a}→${r.b}시간`,
      `${city} met the rule for ${r.a} → ${r.b} h`,
      `${city}は条件に合う時間が${r.a}→${r.b}時間`,
    );
  };
  return [statistic(day.left), statistic(day.right)].join("  /  ");
}
export const scope = (k) =>
  ({
    solar: t(
      "충전 수요가 없을 때 만든 전기는 저장하지 않습니다. 시간대가 맞아야 구매량이 줄어듭니다.",
      "Solar output must overlap with charging demand. Surplus cannot be stored.",
      "需要のない時間の発電は蓄えられません。充電時間と重なる分だけ買電が減ります。",
    ),
    water: t(
      "비가 오지 않는 날도 전날 모은 물을 쓸 수 있습니다. 2주 표본이 시작될 때만 빗물통을 비웁니다.",
      "Even on dry days a previous fill can help. Storage resets only at the start of each two-week sample.",
      "雨のない日でも前日の水を使えます。各2週間の最初だけタンクを空にします。",
    ),
    courier: t(
      "비가 시간당 0.5 mm 이상일 때만 지원팀이 합류합니다. 하루 최대 대기 건수는 서로 다른 시각에 나타날 수 있습니다.",
      "Backup starts at 0.5 mm per hour. The two peak queues may occur at different hours.",
      "1時間の降水量が0.5 mm以上で応援を投入します。待ち件数のピーク時刻はプランごとに異なります。",
    ),
    cinema: t(
      "시간당 강수량 0.2 mm 미만, 일사량 150 Wh/m² 이하를 가정합니다. 실제 상영 안전 기준과는 다릅니다.",
      "Each hour needs less than 0.2 mm rain and at most 150 Wh/m². These are illustrative preferences, not safety criteria.",
      "雨量0.2 mm未満、日射150 Wh/m²以下を1時間ごとに判定します。実際の安全基準とは異なります。",
    ),
  })[k];
