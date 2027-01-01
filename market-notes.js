import { tr } from "./site.js";
import { amount, days, letters } from "./market-words.js";
import { schedule } from "./market-observations.js";

const $ = (id) => document.getElementById(id);
export function ledger(day, limit) {
  $("dayHeading").textContent = tr(
    "이날 나눠 줄 수량",
    "Cards on this day",
    "この日の配布数",
  );
  $("storeRule").textContent = tr(
    "한 곳에 최대 " + amount(limit),
    "Up to " + amount(limit),
    "上限 " + amount(limit),
  );
  $("allocation").replaceChildren(
    ...day.amount.map((value, i) => {
      const extra = Math.floor(day.counts[i] / 20) - value;
      const qty =
        extra > 0
          ? tr(
              amount(extra) + " 부족",
              amount(extra) + " short",
              amount(extra) + "不足",
            )
          : tr(
              amount(limit - value) + " 남음",
              amount(limit - value) + " left",
              "残り" + amount(limit - value),
            );
      const row = document.createElement("div");
      row.className = i ? "b" : "a";
      row.innerHTML =
        "<b>" +
        letters[i] +
        " · " +
        amount(value) +
        "</b><span>" +
        qty +
        "</span>";
      return row;
    }),
  );
}

export function calendarPanel(data, year, goto) {
  const peak = data.effects[1],
    hits = peak.venueDays,
    both = data.onCalendar,
    num = data.weeks.length;
  $("listKicker").textContent = tr(
    year + "년 잠실야구장 일정",
    year + " · Ballpark calendar",
    year + "年 · 蚕室野球場の日程",
  );
  $("listQ").textContent = tr(
    "야구장에 일정이 있으면 B가 더 붐빌까요?",
    "Does a ballpark listing mean a surge at B?",
    "野球場に予定があるとBに人が集まる？",
  );
  const target = data.weeks.find(
    (w) => schedule[w.date]?.[0].length && !w.group,
  );
  $("listInspect").hidden = !target;
  $("listInspect").textContent = tr(
    "몰리지 않은 날 보기",
    "See a day without a surge",
    "集中しなかった日を見る",
  );
  if (target) $("listInspect").onclick = () => goto(target.i);
  const groups = [
    [both, hits],
    [num - both, peak.size - hits],
  ];
  $("periodBars").replaceChildren(
    ...groups.map(([total, overlap], i) => {
      const label = i
        ? tr("일정 없음", "No listing", "登録なし")
        : tr("일정 있음", "Listed", "登録あり");
      const row = document.createElement("div");
      row.className = "period";
      const scale = document.createElement("div");
      for (let k = 0; k < total; k++) {
        const tick = document.createElement("i");
        tick.className = k < overlap ? "overlap" : "";
        scale.append(tick);
      }
      scale.setAttribute("aria-hidden", "true");
      const l = document.createElement("span");
      l.textContent = label;
      const val = document.createElement("b");
      val.textContent = overlap + " / " + total;
      row.append(l, scale, val);
      return row;
    }),
  );
  $("coincidence").textContent = tr(
    "야구장 일정과 겹친 토요일 " +
      days(both) +
      " 중 " +
      days(hits) +
      "만 B에 사람이 유독 몰렸습니다. 색칠한 칸이 그날의 수입니다.",
    "B saw a surge on " +
      hits +
      " of " +
      both +
      " Saturdays with a ballpark listing. The striped blocks count surge days in each group.",
    "野球場の登録期間に当たる土曜" +
      days(both) +
      "のうち、Bに人が集中したのは" +
      days(hits) +
      "でした。斜線は集中日の数です。",
  );
  $("listCaution").textContent = tr(
    "등록된 기간만 비교했습니다. 실제 개최 여부와 인파의 원인은 알 수 없습니다.",
    "The calendar gives date ranges. It cannot confirm an event or explain the crowd.",
    "登録期間だけを比較しています。実際の開催や混雑の理由はわかりません。",
  );
}
