import { tr, number, write } from "./site.js";
import {
  amount,
  lead,
  days,
  letters,
  stations,
  quote,
  people,
  dateText,
} from "./market-words.js";
import { portrait, icon } from "./market-graphics.js";
import { threshold, whatIf } from "./market-model.js";

const $ = (id) => document.getElementById(id);
export function badge(index, tone = false) {
  if (index === null) return "<span>" + tr("동률", "Tie", "同数") + "</span>";
  const color = tone ? (index === 0 ? " a" : " b") : "";
  return (
    '<span class="badge' +
    color +
    '"><i>' +
    letters[index] +
    "</i>" +
    stations()[index] +
    "</span>"
  );
}

export function plan({ before, year, limit }, jump) {
  const same = before.recommendations[0] === before.recommendations[1];
  $("phase").textContent = tr(
    year - 1 + "년 기록 · 가상 주민 2명",
    "Two fictional locals · " + (year - 1) + " data",
    year - 1 + "年の記録 · 架空の住民2人",
  );
  $("opinions").textContent = same
    ? tr(
        "같은 역을 고른 다른 이유",
        "One pick, two reasons",
        "同じ駅を選ぶ、別の理由",
      )
    : tr(
        "같은 기록, 서로 다른 추천",
        "Same data, different picks",
        "同じ記録から別の提案",
      );
  $("people").replaceChildren(
    ...people().map(({ name, job, tag }, k) => {
      const p = document.createElement("button");
      p.type = "button";
      p.className = "person";
      p.innerHTML =
        '<span class="personTop"><span class="personTitle">' +
        portrait(k) +
        "<span>" +
        name +
        "<small>" +
        job +
        "</small></span></span>" +
        badge(before.recommendations[k], true) +
        '</span><span class="statement"></span><span class="secondary">' +
        tag +
        icon("right") +
        "</span>";
      write(p.querySelector(".statement"), quote(before, k));
      const short = document.createElement("span");
      short.className = "brief";
      const win = before.recommendations[k];
      const leadBy = number(Math.abs(before.total[0] - before.total[1]));
      short.textContent =
        win === null
          ? tr("동률", "Tie", "同数")
          : k === 0
            ? tr(
                "52일 중 " + before.wins[win] + "일 우세",
                "Busier on " + before.wins[win] + " of 52 days",
                "52日中" + before.wins[win] + "日で優位",
              )
            : tr(
                "합계 " + leadBy + "명 우세",
                "Total lead of " + leadBy,
                "合計" + leadBy + "人差",
              );
      p.append(short);
      p.setAttribute(
        "aria-label",
        name +
          " · " +
          job +
          " · " +
          quote(before, k).replaceAll("**", "") +
          " · " +
          tag,
      );

      p.onclick = () => jump(k);
      return p;
    }),
  );
  $("decision").textContent = tr(
    year + "년, 하루 " + limit + "장이라면?",
    year + " · " + limit + " a day. Your pick?",
    year + "年、1日" + limit + "枚なら？",
  );
  for (const [i, key] of letters.entries())
    $("site" + key).innerHTML = badge(i);
}

function totalsTable(before, after, year) {
  const t = document.createElement("table");
  t.className = "annual";
  const header = t.createTHead().insertRow();
  for (const description of [
    tr("연간 배부량", "Annual cards", "年間配布数"),
    year - 1,
    year,
  ]) {
    const th = document.createElement("th");
    th.textContent = description;
    th.scope = "col";
    header.append(th);
  }
  const max = Math.max(...before.given, ...after.given);
  const rows = t.createTBody();
  for (const [i, title] of stations().entries()) {
    const row = rows.insertRow();
    row.className = i ? "b" : "a";
    const h = document.createElement("th");
    h.scope = "row";
    h.innerHTML = badge(i);
    row.append(h);
    for (const report of [before, after]) {
      const v = report.given[i],
        cell = row.insertCell();
      const meter = document.createElement("div");
      meter.className = "meter";
      meter.setAttribute("aria-hidden", "true");
      const bar = document.createElement("div");
      bar.style.width = (100 * v) / max + "%";
      meter.append(bar);
      cell.append(number(v), meter);
    }
  }
  const totals = t.createTFoot().insertRow();
  const label = document.createElement("th");
  label.textContent = tr("두 역의 차이", "Gap", "差");
  label.scope = "row";
  totals.append(label);
  for (const report of [before, after])
    totals.insertCell().textContent = lead(report.gap);
  return t;
}

export function review({ before, after, year, limit }, pick, goTo) {
  const choice = letters.indexOf(pick),
    winner = after.winner;
  const outcome =
    winner === null
      ? tr("두 역의 배부량이 같아요", "Both stations tie", "配布枚数は同じです")
      : tr(
          stations()[winner] +
            "역에서 " +
            amount(Math.abs(after.gap)) +
            " 더 배부",
          lead(after.gap, true),
          stations()[winner] +
            "駅で" +
            amount(Math.abs(after.gap)) +
            "多く配布",
        );
  $("resultTag").textContent = tr(
    year + "년 모의 결과 · 하루 " + limit + "장",
    year + " replay · " + limit + " per day",
    year + "年の試算 · 1日" + limit + "枚",
  );
  $("outcome").textContent = outcome;
  $("glance").textContent = year + " · " + outcome;
  const fragile = after.unstable[0];
  $("whyClose").hidden = !fragile;
  if (fragile) {
    const missing = fragile.amount[0] - fragile.amount[1];
    $("whyClose").textContent =
      tr(
        fragile.date + " 하루를 빼면 ",
        "Without " + fragile.date + " · ",
        fragile.date + " を除くと ",
      ) + lead(after.gap - missing);
  }

  const mine =
    choice < 0
      ? tr("선택을 보류했습니다.", "You held off.", "選択を保留しました。")
      : tr(
          "내가 고른 " +
            stations()[choice] +
            "역에서는 총 " +
            amount(after.given[choice]) +
            "을 나눠 줬어요.",
          "Your pick, " +
            stations()[choice] +
            ", gave out " +
            amount(after.given[choice]) +
            ".",
          "選んだ" +
            stations()[choice] +
            "駅で計" +
            amount(after.given[choice]) +
            "配れました。",
        );
  const full = after.weeks.filter((w) => w.amount[1] === limit).length;
  $("feedback").textContent =
    mine +
    " " +
    tr(
      "종합운동장역에서 준비한 엽서를 모두 나눠 준 날은 " + full + "일입니다.",
      "At B, stock ran out on " + days(full) + ".",
      "Bでは" + days(full) + "間、在庫がなくなりました。",
    );
  $("yearCompare").replaceChildren(totalsTable(before, after, year));
  const u = after.unstable.length;
  $("sensitivity").classList.toggle("risk", !!u);
  $("stableLabel").textContent = u
    ? tr("결정은 잠시 보류하세요", "Too close to call", "判断は慎重に")
    : tr(
        "하루를 빼도 순위는 그대로",
        "Same lead with any one day out",
        "1日を除いても順位は同じ",
      );
  $("stableDetail").textContent = u
    ? tr(
        "하루씩 빼고 52번 계산했더니 " +
          u +
          "번은 순위가 바뀌거나 동률이 됐습니다.",
        "Omitting one Saturday leads to a tie or reversal in " +
          u +
          " of 52 checks.",
        "1日ずつ外して計算すると、52回中" + u + "回は逆転か同数になりました。",
      )
    : tr(
        "52일 중 어느 하루가 빠져도 앞선 역이 같습니다. 다른 해의 결과는 달라질 수 있습니다.",
        "All 52 checks agree this year. A different year can still give a different result.",
        "52回すべて同じ結論です。年が違えば結果は変わり得ます。",
      );
  const from = before.effects[1],
    to = after.effects[1];
  $("shift").textContent = tr(
    "B에 몰린 날 " + days(from.size) + " → " + days(to.size),
    "Surges at B " + from.size + " → " + days(to.size),
    "Bの集中日 " + days(from.size) + " → " + days(to.size),
  );
  $("story").textContent = tr(
    "그 " +
      days(to.size) +
      " 동안 B가 " +
      amount(Math.abs(to.cardGap)) +
      " 앞섰고, 나머지 " +
      days(after.effects[0].size) +
      " 동안은 A가 " +
      amount(after.effects[0].cardGap) +
      " 앞섰어요.",
    "B gained " +
      amount(Math.abs(to.cardGap)) +
      " on surge days. A gained " +
      amount(after.effects[0].cardGap) +
      " across the other " +
      days(after.effects[0].size) +
      ".",
    "集中日はBが計" +
      amount(Math.abs(to.cardGap)) +
      "、残りの" +
      days(after.effects[0].size) +
      "はAが計" +
      amount(after.effects[0].cardGap) +
      "多く配れました。",
  );
  const jump = u ? after.unstable[0].i : after.pivot;
  const date = dateText(after.weeks[jump].date, false);
  const label = u
    ? tr("결과를 바꾼 하루", "Decisive day", "分かれ目")
    : after.leadChange >= 0
      ? tr("역전한 날", "Lead changed", "逆転の日")
      : tr("인원 차가 가장 큰 날", "Biggest gap", "最大の差");
  $("switchDay").innerHTML = label + " · " + date + icon("right");
  $("switchDay").onclick = () => goTo(jump);
}

export function estimate(before, count) {
  const value = whatIf(before, count);
  $("currentDays").textContent = days(count) + " / 52";
  $("count").value = count;
  $("count").setAttribute("aria-valuetext", days(count));
  if (value === null) {
    $("projection").textContent = "—";
    return;
  }
  const rounded = Math.round(Math.abs(value));
  const line =
    value && rounded === 0
      ? tr("차이 1장 미만", "Less than one card apart", "差は1枚未満")
      : lead(Math.sign(value) * rounded);
  $("projection").textContent =
    tr("연간 예상 차이 · ", "Estimated annual gap · ", "年間の差の試算 · ") +
    line;
  $("undo").disabled = count === before.effects[1].size;
}

export function patterns({ before, year }, count, setCount) {
  const [a, b] = before.effects;
  $("patternNote").textContent = tr(
    year -
      1 +
      "년의 토요일 52일을 두 역의 하차 인원 차이로 나눴습니다. 두 그룹의 하루 평균 배부량은 그대로 두고, B에 사람이 유독 몰린 날의 수만 바꿔 보세요.",
    "We grouped the 52 Saturdays of " +
      (year - 1) +
      " by the gap in exits. Keep each group's average giveaway fixed and change how often B sees a surge.",
    year -
      1 +
      "年の土曜52日を降車人数の差で分類しました。各群の平均配布枚数を固定し、Bに人が集中した日数を変えてみましょう。",
  );
  $("clusters").replaceChildren(
    ...before.weeks.map((w) => {
      const bar = document.createElement("i");
      if (w.group) bar.className = "spike";
      bar.title = dateText(w.date) + " · " + lead(w.amount[0] - w.amount[1]);
      return bar;
    }),
  );
  $("clusters").setAttribute("aria-hidden", "true");
  $("clusterLegend").innerHTML =
    "<span>" +
    tr("그 외 ", "Other days ", "その他 ") +
    a.size +
    "</span><span>" +
    tr("B에 몰린 날 ", "Surges at B ", "Bの集中日 ") +
    b.size +
    "</span>";
  const cross = threshold(before);
  $("cross").hidden = cross === null;
  if (cross !== null) {
    $("cross").textContent = tr(
      days(cross) + "로 바꾸면 역전",
      "Flip at " + days(cross),
      days(cross) + "に変えると逆転",
    );
    $("cross").onclick = () => setCount(cross);
  }
  $("undo").onclick = () => setCount(b.size);
  estimate(before, count);
}
