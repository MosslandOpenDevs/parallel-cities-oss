import { $, t, lang, put, announce, icon } from "./world-ui.js";
import { money, names } from "./moc-fair-model.js";
export const tags = () => [
  t("불빛 사진", "Photos", "光の写真"),
  t("시각 기록", "Time record", "時刻の記録"),
  t("로봇 충전", "Charging", "ロボット充電"),
];
export const stations = (s) => [
  s.f.terrain.r.site[lang],
  s.f.request.item.a[lang],
  s.sun.view.city[lang],
];
export const two = (n) => String(n).padStart(2, "0");
export const bill = (n) => money(n) + " MOC";
export const cap = (n) => Number(money(n)) + " MOC";
export const splitDate = (k) => k.replace("T", " · ");
export const setName = (set) =>
  set === "A" ? t("무료 A", "Free A", "無料 A") : set === "BC" ? "B + C" : set;
export const strategy = (s) =>
  ({
    single: t("사진 수가 많은 한 곳", "One large photo set", "写真の多い1か所"),
    capacity: t("충전 한도 전부 예약", "Full charging slot", "上限まで充電"),
    median: t(
      "직전 3일로 충전량 추정",
      "Previous three days",
      "直前3日から推定",
    ),
    complete: t(
      "보이는 불빛을 최대한 수집",
      "Maximum coverage",
      "見える光をすべて集める",
    ),
  })[s.strategy];
export function badge(id) {
  return icon(
    {
      photo:
        '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2"/><circle cx="12" cy="13" r="4"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
      power:
        '<path d="M12 3v3M4 13H2m20 0h-2M7 6h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z"/><path d="M9 11v2m6-2v2m-4 3h2"/>',
      record:
        '<path d="M4 6a2 2 0 0 1 2-2h12v4M4 6v12a2 2 0 0 0 2 2h15V8H6a2 2 0 0 1-2-2Z"/><path d="M21 13h-5v3h5"/>',
      wide: '<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
    }[id],
  );
}
export const stateText = (state, draft = false) =>
  ({
    ready: draft
      ? t("충족", "Met", "達成見込")
      : t("준비 완료", "Ready", "準備完了"),
    partial: t("부족", "Short", "不足"),
    held: t("대기", "Pending", "待機中"),
    off: t("미주문", "Skipped", "未注文"),
    mismatch: t("보류", "On hold", "保留"),
  })[state];
export const issues = () => ({
  photo: t("사진 누락", "Missing photo", "写真の不足"),
  clock: t("시각 불일치", "Wrong instant", "時刻違い"),
  power: t("10 Wh 과다 청구", "Extra 10 Wh", "10 Wh 過大請求"),
  none: t("모두 정상", "All correct", "すべて正常"),
  all: t("종류별로 한 건씩 오류", "All error types", "各種類に誤り"),
});
export const actions = () => ({
  draft: t("견적", "Quote", "見積もり"),
  held: t("예약", "Reserve", "予算確保"),
  inspect: t("검수", "Check", "検収"),
  fixed: t("정산", "Settle", "精算"),
  replay: t("재청구 확인", "Replay", "二重請求の確認"),
});
export function headers(s) {
  const c = s.config;
  const title = t(
    `${cap(c.limit)}로 세계 전시 열기`,
    `A world exhibition for ${cap(c.limit)}`,
    `${cap(c.limit)}で世界展を開こう`,
  );
  document.title = title + " · Parallel Cities";
  const n = s.f.aim;
  const strings = {
    fairTitle: title,
    brief: t(
      `전시 AI는 불빛 ${n}개를 담은 사진과 정확한 시각 기록을 사고, 안내 로봇은 300 Wh를 채워야 해요.`,
      `An AI curator needs photos of ${n} lights and a verified time record. The guide robot needs 300 Wh.`,
      `AIに光${n}個分の写真と正しい時刻の記録をそろえてもらい、案内ロボットを300 Whまで充電します。`,
    ),
    navDiscover: t("세계 지도", "World map", "世界地図"),
    navExhibits: t("세 도시의 자료", "Sources", "3都市の資料"),
    navFair: t("세계 전시", "Exhibition", "世界展"),
    roomList:
      two(s.f.slot + 1) +
      " / " +
      names.length +
      "  ·  " +
      t("도시 조합", "City sets", "都市を選択") +
      "  ▾",
    maxLabel: t("예산", "Budget", "予算"),
    quoteTitle:
      c.step === "draft"
        ? t("주문 견적", "Order quote", "注文の見積もり")
        : t("모의 결제", "Test payments", "模擬決済"),
    photoLabel: t("사진 추가", "Add photos", "追加写真"),
    clockLabel: t("시각 기록", "Time record", "時刻の記録"),
    powerLabel: t("충전 주문", "Buy power", "充電注文"),
    tuneTitle:
      c.step === "draft"
        ? t("직접 조정", "Edit the order", "注文を調整")
        : t("거래별 확인", "By order", "注文ごとの確認"),
    startAgain: t("첫 견적", "Original quote", "初期見積もり"),
    errorTitle: t("검수 조건", "Test delivery", "検収条件"),
    receipt: t("거래 내역", "Receipt", "取引明細") + " ↗",
    simulationNote: t(
      "서로 다른 시기의 공개 자료를 활용한 가상 전시입니다. 모스코인(MOC) 송금이나 실제 충전은 일어나지 않습니다.",
      "Simulated exhibition using public data from different dates. No Moss Coin (MOC) transfer or physical charging.",
      "異なる時期の公開資料を組み合わせた仮想展示です。モスコイン（MOC）の送金や実際の充電は行いません。",
    ),
    method: t("계산 기준과 출처", "Rules and sources", "計算方法と出典"),
    sourceHead: t(
      "세 도시의 전시 자료",
      "Behind the exhibits",
      "3都市の展示を読み解く",
    ),
    moreDates: t("다른 날과 비교", "Compare 44 days", "44日間を比較") + " ↗",
  };
  for (const [id, label] of Object.entries(strings)) put(id, label);
  for (const [id, label] of Object.entries({
    prevRoom: t("이전 조합", "Previous set", "前の組み合わせ"),
    nextRoom: t("다음 조합", "Next set", "次の組み合わせ"),
    near: t("확대", "Zoom in", "拡大"),
    far: t("축소", "Zoom out", "縮小"),
    homeView: t("시점 초기화", "Reset camera", "視点を戻す"),
    modeTabs: t("표시 방식", "View mode", "表示方法"),
    lenses: t("가까이 보기", "Focus on a station", "拡大対象"),
    mode3: t("3D 전시", "3D exhibit", "3D展示"),
    mode2: t("2D 자료 비교", "2D comparison", "2D比較"),
    lensPlans: strings.photoLabel,
    clockChoice: strings.clockLabel,
    powerPicks: strings.powerLabel,
  }))
    announce(id, label);
  $("roomList").setAttribute("aria-label", strings.roomList);
  $("roomList").innerHTML =
    two(s.f.slot + 1) +
    " / " +
    names.length +
    "<span> · " +
    t("도시 조합", "City sets", "都市を選択") +
    "</span> ▾";
  for (const close of ["exitFind", "exitHistory", "exitMethod", "exitBook"])
    announce(close, t("닫기", "Close", "閉じる"));
}
export function difference(s) {
  const { bid: b, best: q } = s;
  const changes = [];
  if (b.set !== q.set)
    changes.push(
      t("사진", "Photos", "写真") +
        " " +
        setName(b.set) +
        " → " +
        setName(q.set),
    );
  if (b.card !== q.card)
    changes.push(
      q.card
        ? t("시각 기록 추가", "Include the record", "時刻の記録を追加")
        : t("기록 제외", "Skip the record", "記録は見送り"),
    );
  if (b.wh !== q.wh)
    changes.push(
      t("충전", "Charge", "充電") + " " + b.wh + " → " + q.wh + " Wh",
    );
  return changes.join("  ·  ");
}
export function guidance(s, order) {
  const { config: c, bid: b, sun, best: q, minimum: m, raw } = s;
  const isFirst = b.set === raw.set && b.card === raw.card && b.wh === raw.wh;
  const plan = b.allowed && b.total === q.total && b.score === q.score;
  const better = !plan && q.allowed;
  const cost = bill(q.total);
  const short = !sun.possible
    ? t(
        `충전 한도가 150 Wh라 ${sun.need - 150} Wh가 모자랍니다. 날짜나 시간을 바꿔 보세요.`,
        `The 150 Wh port still leaves a ${sun.need - 150} Wh gap. Try a different date or hour.`,
        `充電上限は150 Wh。あと${sun.need - 150} Wh足りません。日時を変えてみましょう。`,
      )
    : m > c.limit
      ? t(
          `세 목표에 최소 ${bill(m)}가 필요해요. 예산을 늘리거나 시간을 바꿔 보세요.`,
          `All three need at least ${bill(m)}. Try more budget or another hour.`,
          `全目標には最低${bill(m)}が必要です。予算か時間を変えてみましょう。`,
        )
      : "";
  const repair = t(
    "수정본 모두 확인",
    "Check all corrections",
    "すべての訂正を確認",
  );
  const reserve = t("금액 예약", "Reserve funds", "予算を確保");
  const fit = t("추천안 적용", "Use suggested plan", "提案を適用");
  const next = t("다음 전시", "Next set", "次の展示") + " →";
  const edit = t("견적 수정", "Edit quote", "見積もりを編集");
  const compare = t("날짜 변경", "Change date", "日時を変更");
  const task = t("검수 시작", "Check deliveries", "納品を確認");
  const check = t("중복 청구 시험", "Test a duplicate", "二重請求を試す");
  if (c.step === "draft") {
    const incomplete = !s.solved && b.score < 3;
    const warning = {
      over: t(
        `예산을 ${bill(b.shortage)} 초과해요`,
        `${bill(b.shortage)} over budget`,
        `予算を${bill(b.shortage)}超過`,
      ),
      overlap: t(
        "새 불빛이 없는 유료 사진이 있어요",
        "One paid set adds no lights",
        "新しい光が増えない有料写真があります",
      ),
      full: t(
        "태양광으로 이미 충전이 끝나요",
        "Solar covers the full charge",
        "太陽光だけで充電できます",
      ),
      empty: t("주문이 비어 있어요", "No paid orders", "注文がありません"),
    }[b.issue];
    let title =
      warning ||
      (incomplete
        ? !b.match[0]
          ? t(
              `불빛 ${s.f.aim - b.photo.size}개가 더 필요해요`,
              `${s.f.aim - b.photo.size} more lights needed`,
              `光があと${s.f.aim - b.photo.size}個必要です`,
            )
          : !b.card
            ? t(
                "시각 기록이 빠졌어요",
                "Time record missing",
                "時刻の記録がありません",
              )
            : t(
                `충전량이 ${sun.need - b.received} Wh 부족해요`,
                `${sun.need - b.received} Wh short`,
                `あと${sun.need - b.received} Wh必要です`,
              )
        : plan
          ? t(
              "세 가지를 가장 저렴하게 준비할 수 있어요",
              "Lowest cost for all three",
              "3つをそろえる最安の注文です",
            )
          : t(
              `예약 금액을 ${bill(b.total - q.total)} 줄일 수 있어요`,
              `Reserve ${bill(b.total - q.total)} less`,
              `確保額を${bill(b.total - q.total)}減らせます`,
            ));
    let tip = better
      ? difference(s) + "  ·  " + cost
      : s.solved
        ? t(
            "예산을 먼저 확보한 뒤 사진, 시각, 계량값이 맞는 거래만 지급해요.",
            "Reserve the funds, then pay only for verified photos, times and readings.",
            "予算を確保し、写真・時刻・電力量が一致した注文だけに支払います。",
          )
        : short;
    if (better && !short) {
      if (
        b.set !== q.set &&
        b.wh === q.wh &&
        b.card === q.card &&
        q.set !== "A"
      ) {
        const selection = setName(q.set),
          n = q.photo.size;
        tip = t(
          `무료 사진 A와 ${selection} 조합으로 불빛 ${n}개를 담을 수 있어요. 총 ${cost}입니다.`,
          `Add ${selection} to free set A for ${n} lights. Total ${cost}.`,
          `無料のAに${selection}を加えると光が${n}個そろいます。合計${cost}です。`,
        );
      } else if (b.set === q.set && b.wh !== q.wh && b.card === q.card) {
        tip = t(
          `태양광으로 ${sun.free} Wh를 얻습니다. ${q.wh} Wh만 주문하면 총 ${cost}입니다.`,
          `Solar adds ${sun.free} Wh. Order just ${q.wh} Wh for a total of ${cost}.`,
          `太陽光は${sun.free} Wh。${q.wh} Whだけ注文すれば合計${cost}です。`,
        );
      }
    }
    if (short && better)
      tip =
        short +
        " · " +
        t(
          `추천안 ${q.score}/3`,
          `Best feasible ${q.score}/3`,
          `提案 ${q.score}/3`,
        );
    else if (s.solved && !isFirst)
      tip = t(
        `첫 견적 ${bill(raw.total)} → 현재 ${bill(b.total)}. 금액을 예약하고 납품을 확인하세요.`,
        `First quote ${bill(raw.total)} → now ${bill(b.total)}. Reserve funds, then check delivery.`,
        `初期見積もり${bill(raw.total)} → 現在${bill(b.total)}。予算を確保し、納品を確認します。`,
      );
    const primary = better
      ? [fit, "fit"]
      : b.allowed
        ? [reserve, "hold"]
        : [compare, "day"];
    const other =
      better && b.allowed
        ? [reserve, "hold"]
        : short && primary[1] !== "day"
          ? [compare, "day"]
          : null;
    return {
      title,
      tip,
      primary,
      other,
      warn: !!warning || incomplete,
      reset: isFirst
        ? null
        : [t("첫 견적", "Initial quote", "初期見積もり"), "raw"],
    };
  }
  const amount = bill(order.pay),
    held = bill(order.hold);
  if (c.step === "held")
    return {
      title: t(
        "예약한 금액은 아직 지급되지 않았어요",
        "Reserved, nothing paid yet",
        "確保した予算はまだ未払いです",
      ),
      tip: t(
        `${held}를 확보했어요. 검수 조건은 ‘${issues()[c.fault]}’입니다.`,
        `${held} reserved. Check each delivery. Test case · ${issues()[c.fault]}.`,
        `${held}を確保しました。検収条件は「${issues()[c.fault]}」です。`,
      ),
      primary: [task, "inspect"],
      reset: [edit, "edit"],
    };
  if (c.step === "inspect") {
    const n = order.blocked.length;
    return {
      title: t(
        `${n}건 보류 · ${held}`,
        `${n} on hold · ${held}`,
        `${n}件保留 · ${held}`,
      ),
      tip: !order.pay
        ? t(
            "아직 지급한 금액은 없어요. 아래에서 한 건씩 수정본을 확인하세요.",
            "No payments yet. Review corrected deliveries individually or together.",
            "支払いはまだありません。下で訂正分を1件ずつ確認できます。",
          )
        : t(
            `일치한 주문에만 ${amount} 지급. 아래에서 한 건씩 수정본을 확인할 수 있어요.`,
            `Paid ${amount} for matches. Check corrected deliveries individually or together.`,
            `一致した分に${amount}を支払いました。訂正分は1件ずつ確認できます。`,
          ),
      primary: [repair, "fixed"],
      reset: [edit, "edit"],
      warn: true,
    };
  }
  const back = b.total - order.pay;
  const complete = order.score === 3;
  const replay = c.step === "replay";
  return {
    title: replay
      ? t(
          "같은 청구를 다시 보내도 추가 지급은 0",
          "Repeat charge · nothing extra paid",
          "再請求しても追加の支払いはゼロ",
        )
      : complete
        ? t("전시 준비가 끝났어요", "Ready to open", "展示の準備ができました")
        : t(
            `준비된 전시 ${order.score}/3`,
            `${order.score}/3 stations ready`,
            `${order.score}/3か所の準備完了`,
          ),
    tip:
      t(
        `${amount} 지급 · 잔액 ${bill(c.limit - order.pay)}`,
        `Paid ${amount} · ${bill(c.limit - order.pay)} left`,
        `支払い${amount} · 残り${bill(c.limit - order.pay)}`,
      ) +
      (back
        ? t(
            ` · 미사용분 ${bill(back)} 해제`,
            ` · ${bill(back)} unused released`,
            ` · 未使用分${bill(back)}を解放`,
          )
        : "") +
      (complete
        ? ""
        : " · " +
          (short ||
            t(
              "남은 목표를 확인하세요.",
              "Review the missing goal.",
              "残りの目標を確認しましょう。",
            ))),
    primary: replay ? [next, "next"] : [check, "replay"],
    other: replay ? [t("거래 내역", "Receipt", "取引明細"), "book"] : null,
    reset: [edit, "edit"],
    warn: !complete,
  };
}
