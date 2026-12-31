import { country } from "./discovery-search.js";
import { tasks } from "./festival-stories.js";
import { prompts } from "./clock-stories.js";
import { $, t, lang, args, pressed } from "./world-ui.js";
import {
  parts,
  has,
  goal,
  prices,
  count,
  digits,
  money,
} from "./moc-fair-model.js";
import {
  badge,
  tags,
  stations,
  stateText,
  bill,
  splitDate,
  issues,
} from "./moc-fair-words.js";
const series = (parent, n) =>
  Array.from({ length: n }, (_, i) => parent(i)).join("");
function lanes(mask, free, large = false, missing = 0) {
  return `<span class="lamps${large ? " large" : ""}">${series((i) => `<span class="${i + 1 === missing ? "missing" : !has(mask, i) ? "" : has(free, i) ? "own" : "bought"}">${i + 1}</span>`, 7)}</span>`;
}
function battery(wh, fromSun) {
  const width = (n) => (n * 100) / goal + "%";
  return `<span class="battery"><i style="width:${width(fromSun)}"></i><i style="width:${width(wh - fromSun)}"></i></span>`;
}
const full = (x) => x.wall.replace("T", "  ") + " " + x.utc;
const stamp = (x) => x.replace("T", " ") + "Z";
function cardHeadings(s) {
  const { f, sun } = s;
  const ref = sun.view.estimate[0];
  const delta = Math.abs(ref - sun.source);
  const text =
    delta === 0
      ? t(
          "어제까지의 기록으로 충전량을 맞혔을까요?",
          "Could three earlier days predict the charge?",
          "直前の3日で充電量を予測できた？",
        )
      : ref > sun.source
        ? t(
            `예상보다 ${delta} Wh 적게 발전하면?`,
            `What if solar falls ${delta} Wh short of the estimate?`,
            `発電量が予想より${delta} Wh少なければ？`,
          )
        : t(
            `예상보다 ${delta} Wh 더 발전하면?`,
            `What if solar beats the estimate by ${delta} Wh?`,
            `発電量が予想より${delta} Wh多ければ？`,
          );
  return [t(...tasks[f.city]), t(...prompts[f.record]), text];
}
export function flat(model, root = $("plan")) {
  const { s, states: state, mask, badClock, wh } = model;
  const { sun, f, config: c } = s;
  const e = badClock ? f.other : f.request.booking.event;
  const labels = stations(s);
  const current = c.focus;
  const clock = `<span class="twoTimes"><span>${e.left.hhmm}<small>${e.left.utc}</small></span><i>⇄</i><span>${e.right.hhmm}<small>${e.right.utc}</small></span></span>`;
  const lines = [
    [
      lanes(mask, f.terrain.masks[0], true, model.missingLight),
      t(
        `불빛 ${count(mask)}개 · 목표 ${f.aim}개`,
        `${count(mask)} lights · need ${f.aim}`,
        `光${count(mask)}個 · 目標${f.aim}個`,
      ),
    ],
    [clock, stamp(e.stamp)],
    model.badPower
      ? [
          `<span class="disputed">${model.meter} ≠ ${model.billed} Wh</span>`,
          t("청구량 확인", "Check bill", "請求を確認"),
        ]
      : [battery(wh, sun.free), `${sun.free} + ${wh - sun.free} = ${wh} Wh`],
  ];
  root.innerHTML = lines
    .map(
      ([viz, note], i) =>
        `<button class="flatTile" data-focus="${parts[i]}" aria-pressed="${current === parts[i]}"><span class="tileHeading">${badge(parts[i])}<b>${labels[i]}${i === 1 ? " ⇄ " + f.request.item.b[lang] : ""}</b></span><span class="diagram">${viz}</span><span class="tileFoot"><b>${note}</b><small data-state="${state[i]}">${stateText(state[i], !model.order)}</small></span></button>`,
    )
    .join("");
}
export function cards(model) {
  const { s, mask, wh, badClock, order, states } = model;
  const { f, bid: b, config: c } = s;
  const list = stations(s),
    head = tags();
  const event = badClock ? f.other : f.request.booking.event;
  const values = [
    t(
      `${count(mask)}개 · 목표 ${f.aim}개`,
      `${count(mask)} · need ${f.aim}`,
      `${count(mask)}個 · 目標${f.aim}個`,
    ),
    event.left.hhmm + " ⇄ " + event.right.hhmm,
    model.badPower
      ? model.meter + " ≠ " + model.billed + " Wh"
      : wh + " / 300 Wh",
  ];
  const condition = states.map((v) => stateText(v, !order));
  const lines = list.map((label, i) => {
    const fee = b.reserved[i] ? bill(b.reserved[i]) : t("무료", "Free", "無料");
    const info = order ? condition[i] : fee;
    return `<span>${badge(parts[i])}<small>${head[i]}</small></span><b>${label}</b><strong>${values[i]}</strong><small data-state="${states[i]}">${info}</small>`;
  });
  const names = [];
  Array.from($("cityTiles").children).forEach((node, i) => {
    node.innerHTML = lines[i];
    pressed(node, parts[i] === c.focus);
    names.push([list[i], head[i], values[i], condition[i]].join(" · "));
    node.setAttribute("aria-label", names[i]);
  });
  $("showcase").setAttribute("aria-label", names.join(". "));
}
export function facts(s) {
  const { f, sun, config: c, bid: b } = s;
  const { masks } = f.terrain;
  const r = f.request.item,
    e = f.request.booking.event;
  const h = stations(s),
    location = [f.terrain.r.site, r.a, sun.view.city],
    titles = cardHeadings(s);
  const photo = `<div class="cameraList">${masks.map((m, i) => `<div data-picked="${i === 0 || c.set.includes("ABC"[i])}"><b>${"ABC"[i]}</b>${lanes(m, masks[0])}<span>${i === 0 ? t("무료", "Free", "無料") : money(prices[i])}</span></div>`).join("")}</div>`;
  const request = {
    gap: t(
      "현지 달력에서 사라진 시각입니다. 다음 날 같은 시각으로 요청자가 변경을 허용했습니다.",
      "The local time was skipped. The buyer explicitly accepts that time on the following day.",
      "現地に存在しない時刻です。依頼者は翌日の同時刻を許可しています。",
    ),
    fold: t(
      "같은 시각이 두 번 있어요. 전시팀은 두 번째를 요청했습니다.",
      "This time occurred twice. The curator requested the second occurrence.",
      "同じ時刻が2回あります。依頼は2回目です。",
    ),
    one: t(
      "이 시각은 한 번만 있어요. 다른 지역의 날짜와 시각까지 대조합니다.",
      "This local time occurs once. Check the date and time on the other side, too.",
      "該当する瞬間は1つです。相手側の日付と時刻も確認します。",
    ),
  }[r.kind];
  const tags0 = [
    t("요청", "Request", "依頼") + " · " + splitDate(r.stamp),
    r.a[lang] + "  " + full(e.left),
    r.b[lang] + "  " + full(e.right),
    stamp(e.stamp),
  ];
  const clock = `<div class="infoLines">${tags0.map((x) => `<span>${x}</span>`).join("")}</div>`;
  const energy = `<div class="infoLines"><span>${c.date} · ${sun.view.stamps[0]}–${sun.view.stamps[1]}</span><span>${sun.view.actual.sunlight[0]} Wh/m² × 0.48 ≈ ${sun.source} Wh</span>${battery(sun.free + b.received, sun.free)}<span>${t("태양광", "Solar", "太陽光")} ${sun.free} Wh + ${t("충전기", "Port", "充電器")} ${b.received} Wh</span></div>`;
  const detail = [
    t(
      `A에서 ${count(masks[0])}개가 보입니다. 같은 번호는 한 번만 세요. 지금 선택하면 총 ${b.photo.size}개입니다.`,
      `A sees ${count(masks[0])} lights. Count each number once. Your selection covers ${b.photo.size}.`,
      `Aで${count(masks[0])}個が見えます。同じ番号は1回だけ数え、今の選択で計${b.photo.size}個です。`,
    ),
    request,
    t(
      `직전 3일 같은 시간대 발전량의 중앙값은 ${sun.view.estimate[0]} Wh입니다. 주문 상한은 150 Wh, 단가는 0.004 MOC/Wh입니다.`,
      `Median output for this hour over the three prior days was ${sun.view.estimate[0]} Wh. Buy up to 150 Wh at 0.004 MOC/Wh.`,
      `直前3日の同時間帯の発電量の中央値は${sun.view.estimate[0]} Wh。上限は150 Wh、単価は0.004 MOC/Whです。`,
    ),
  ];
  const links = [
    "festival.html" + args() + "&city=" + c.city + "&limit=300&choice=" + c.set,
    "clocks.html" +
      args() +
      "&city=" +
      f.record +
      "&guess=" +
      f.request.config.guess +
      "&pick=" +
      f.request.config.pick,
    "moc-depot.html" +
      args() +
      "&city=" +
      f.host +
      "&date=" +
      c.date +
      "&start=" +
      c.start,
  ];
  const calls = [
    t("3D 지형에서 확인", "Check the 3D terrain", "3D地形で確認"),
    t("현지 시각 대조", "Explore local time", "現地時刻を比較"),
    t("로봇 두 대 비교", "Compare two robots", "ロボット2台を比較"),
  ];
  $("postcards").innerHTML = [photo, clock, energy]
    .map(
      (x, i) =>
        `<article><div>${badge(parts[i])}<small>${country(location[i].code, lang)} · ${h[i]}</small></div><h3>${titles[i]}</h3>${x}<p>${detail[i]}</p><a href="${links[i]}" data-source-link="${parts[i]}">${calls[i]} →</a></article>`,
    )
    .join("");
}
export function audit(s, o) {
  const { bid: b, config: c, f } = s;
  const todo = o?.blocked || [];
  if (!o) return;
  const price = bill;
  function row(job, i, desc, correct, wrong, fee) {
    const problem = todo.includes(job),
      paid = o.paid.includes(job);
    const label = problem
      ? issues()[parts[i]]
      : paid
        ? t("지급", "Paid", "支払済")
        : t("예약", "Held", "確保");
    const txt = problem ? wrong + " → " + correct : correct;
    return `<div class="matchLine" data-alert="${problem}"><div><b>${desc}</b> · ${price(fee)}<small>${txt}</small></div>${problem ? `<button type="button" data-correct="${i}">${t("수정 확인", "Recheck", "訂正確認")}</button>` : `<span>${label}</span>`}</div>`;
  }
  const lines = b.photo.keys.map((n) => {
    const name = "ABC"[n];
    const digits0 = digits(f.terrain.masks[n]).map((v) => v + 1);
    return row(
      "print-" + name,
      0,
      t("사진", "Photos", "写真") + " " + name,
      t("불빛 ", "Lights ", "光 ") + digits0.join(", "),
      t(
        `${digits0.at(-1)}번 누락`,
        `No. ${digits0.at(-1)} missing`,
        `${digits0.at(-1)}番の欠落`,
      ),
      prices[n],
    );
  });
  if (c.card)
    lines.push(
      row(
        "record",
        1,
        t("시각 기록", "Time record", "時刻の記録"),
        stamp(f.request.booking.event.stamp),
        stamp(f.other.stamp),
        f.timePrice,
      ),
    );
  if (c.wh)
    lines.push(
      row(
        "charge",
        2,
        t("충전", "Charge", "充電"),
        b.received + " Wh",
        b.received + 10 + " Wh",
        o.paid.includes("charge") ? b.due[2] : b.reserved[2],
      ),
    );
  $("evidence").innerHTML = lines.join("");
}
