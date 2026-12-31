// A self-contained replay of the default date on a route. It never mutates
// the visitor's quote. All amounts on screen are computed by the same book.
import {
  fair,
  jobList,
  settingsFor,
  money,
  parts,
  count,
} from "./moc-fair-model.js";
import { runBook } from "./moc-fair-ledger.js";

export const beats = [0, 4000, 8000, 12000, 16000, 19000, 24000, 28000, 32000];
export const duration = beats.at(-1);
export function sceneNumber(ms) {
  const edge = beats.findIndex((t) => t > ms);
  return edge < 0 ? beats.length - 2 : Math.max(0, edge - 1);
}
const fee = (n) => money(n) + " MOC";
const day = (t) => t.replace("T", " ");
const camera = (k) => (k === "BC" ? "B + C" : k);
const more = (arr) => arr.join(" · ");
export async function sequence(city) {
  const initial = fair({ city }),
    { f, best } = initial;
  const fault = parts[f.slot % parts.length];
  const plan = { city: f.city, ...settingsFor(best), fault };
  const [held, review, fixed, replay] = await Promise.all(
    ["held", "inspect", "fixed", "replay"].map((step) =>
      runBook({ ...plan, step }),
    ),
  );
  if (
    ![held, review, fixed, replay].every((y) => y.ok) ||
    !best.allowed ||
    best.score !== 3 ||
    review.blocked.length !== 1 ||
    fixed.pay !== best.total ||
    replay.pay !== fixed.pay ||
    held.hold !== fixed.pay ||
    replay.hold !== 0
  )
    throw new Error("invalid exhibition sequence");
  const selection = fair(plan);
  const error = jobList(selection).find((x) => x.id === review.blocked[0]);
  const scenes = [
    [initial.plan, "wide", "draft", null],
    [plan, "photo", "draft", null],
    [plan, "clock", "draft", null],
    [plan, "power", "draft", null],
    [plan, "wide", "held", held],
    [plan, fault, "inspect", review],
    [plan, "record", "fixed", fixed],
    [plan, "wide", "replay", replay],
  ].map(([config, focus, step, order], idx) => ({
    s: fair({ ...config, focus, step }),
    order,
    from: beats[idx],
    to: beats[idx + 1],
  }));
  return { initial, selection, fault, error, scenes };
}

export function storyText(seq, locale) {
  const k = ["ko", "en", "ja"].indexOf(locale);
  const t = (...options) => options[k < 0 ? 1 : k];
  const { initial: s, scenes, fault, error } = seq;
  const { f, raw, best: q, sun } = s;
  const faces = [f.terrain.r.site, f.request.item.a, sun.view.city].map(
    (p) => p[locale] || p.en,
  );
  const { item, booking } = f.request;
  const e = booking.event;
  const studio = t("전시 기획 AI", "Curator AI", "展示AI");
  const robot = t("안내 로봇", "Guide robot", "案内ロボット");
  const wallet = t("공동 예산", "Shared budget", "共通予算");
  const b = raw.total;
  const cover = count(f.terrain.masks[0]),
    goal = f.aim;
  const ask = raw.shortage
    ? t(
        `예산보다 ${fee(raw.shortage)} 비싸요`,
        `${fee(raw.shortage)} over budget`,
        `予算を${fee(raw.shortage)}超過`,
      )
    : raw.photo.size < goal
      ? t(
          `불빛이 ${goal - raw.photo.size}개 모자라요`,
          `Missing ${goal - raw.photo.size} of ${goal} lights`,
          `光があと${goal - raw.photo.size}個足りません`,
        )
      : raw.received < sun.need
        ? t(
            `출발까지 ${sun.need - raw.received} Wh가 부족해요`,
            `${sun.need - raw.received} Wh short of departure`,
            `出発まであと${sun.need - raw.received} Wh`,
          )
        : b > q.total
          ? t(
              `${fee(b - q.total)} 아낄 수 있어요`,
              `Reserve ${fee(b - q.total)} less`,
              `確保額を${fee(b - q.total)}減らせます`,
            )
          : t(
              "견적이 맞으면 바로 지급해도 될까요?",
              "The price fits. Is it safe to pay?",
              "見積もりが合えばすぐ払える？",
            );
  const intro = t(
    `불빛 ${goal}개가 담긴 사진, 시각 기록, 로봇 충전을 1 MOC로 준비할까요?`,
    `Can 1 MOC buy photos of ${goal} lights, a timestamp and a full charge?`,
    `光${goal}個と正しい時刻の記録、満充電を1 MOCでそろえます。`,
  );
  const lens = camera(q.set);
  const pick =
    raw.set === "BC" && q.set === "C"
      ? t(
          "B를 빼도 필요한 불빛이 다 보여요",
          "Drop B and still meet the target",
          "Bを外しても必要な光はそろう",
        )
      : q.set === "BC"
        ? t(
            "B와 C를 합쳐야 불빛이 다 보여요",
            "Two camera sets fill different gaps",
            "異なる2か所の写真が必要です",
          )
        : q.set !== raw.set
          ? t(
              "더 저렴한 B로도 충분해요",
              "The cheaper set B works too",
              "安いBでも目標を達成",
            )
          : t(
              "무료 사진에 없는 불빛만 더해요",
              "Fill the gaps in the free set",
              "無料の写真にない光を補います",
            );
  const photos = t(
    `무료 사진 A에 ${cover}개가 보여요. ${lens}에서 ${q.photo.add}개를 더 찾으면 총 ${q.photo.size}개예요.`,
    `Free set A has ${cover}. ${lens} adds ${q.photo.add} distinct lights for a total of ${q.photo.size}.`,
    `無料のAに${cover}個。${lens}の写真でさらに${q.photo.add}個、計${q.photo.size}個です。`,
  );
  const clock = {
    fold: t(
      `${e.left.hhmm}, 같은 시각이 두 번이에요`,
      `${e.left.hhmm} happened twice`,
      `${e.left.hhmm}が2回ありました`,
    ),
    gap: t(
      `${day(item.stamp).slice(5).replace("-", "/")}, 건너뛴 시각이에요`,
      `${day(item.stamp).slice(5)} was skipped`,
      `${day(item.stamp).slice(5)}は存在しない時刻です`,
    ),
    one: t(
      `${item.b[locale]}에서는 몇 시일까요?`,
      `What time is it in ${item.b[locale]}?`,
      `${item.b[locale]}では何時？`,
    ),
  }[item.kind];
  const answer = {
    fold: t(
      `주문한 건 두 번째예요. ${item.b[locale]} 현지 시각은 ${day(e.right.wall)}입니다.`,
      `The order specifies the second one, ${day(e.right.wall)} in ${item.b[locale]}.`,
      `依頼は2回目。${item.b[locale]}では${day(e.right.wall)}です。`,
    ),
    gap: t(
      `주문자가 동의해 다음 날 같은 시각(${day(e.left.wall)})을 골랐어요.`,
      `The buyer accepts the next day, ${day(e.left.wall)}.`,
      `依頼者の許可で、翌日の${day(e.left.wall)}を選びます。`,
    ),
    one: t(
      `여기서 ${day(e.left.wall)}일 때 ${item.b[locale]} 현지 시각은 ${day(e.right.wall)}입니다.`,
      `${day(e.left.wall)} here is ${day(e.right.wall)} there.`,
      `現地の${day(e.left.wall)}は、${item.b[locale]}の${day(e.right.wall)}です。`,
    ),
  }[item.kind];
  const cost = q.reserved.map(money).join(" + ") + " = " + fee(q.total);
  const issueId = error.id.slice(-1);
  const missing =
    fault === "photo"
      ? error.file.lights.find((x) => !error.wrong.lights.includes(x))
      : 0;
  const correction = {
    photo: [
      t(
        `사진 ${issueId}에서 ${missing}번 불빛이 빠졌어요`,
        `Camera ${issueId} missed light ${missing}`,
        `写真${issueId}に${missing}番の光がありません`,
      ),
      t(
        "약속한 불빛 목록과 달라 이 묶음만 보류합니다.",
        "This set is incomplete. Hold its fee.",
        "依頼した光の一覧と違うため、このセットだけ支払いを保留します。",
      ),
    ],
    clock: [
      t(
        "주문한 시각과 기록이 달라요",
        "The timestamp is wrong",
        "違う瞬間の記録が届きました",
      ),
      t(
        `주문은 ${day(e.stamp).slice(5)} UTC, 받은 기록은 ${day(f.other.stamp).slice(5)} UTC입니다. 이 건만 보류해요.`,
        `Expected ${day(e.stamp).slice(5)} UTC. Received ${day(f.other.stamp).slice(5)} UTC. Hold this fee.`,
        `依頼は${day(e.stamp).slice(5)} UTC、納品は${day(f.other.stamp).slice(5)} UTC。記録代だけを保留します。`,
      ),
    ],
    power: [
      t(
        "청구서에 10 Wh가 더 찍혔어요",
        "The bill adds 10 Wh",
        "請求書が10 Wh多すぎます",
      ),
      t(
        `계량값은 ${q.received} Wh, 청구는 ${q.received + 10} Wh입니다. 충전비만 보류해요.`,
        `The meter reads ${q.received} Wh. The bill claims ${q.received + 10} Wh. Hold only the charge fee.`,
        `メーターは${q.received} Wh、請求は${q.received + 10} Wh。充電代だけを保留します。`,
      ),
    ],
  }[fault];
  const before = scenes[5].order,
    after = scenes[6].order;
  const end = t(
    `불빛 ${q.photo.size}개와 시각 기록을 모으고, 로봇도 300 Wh까지 채웠어요.`,
    `${q.photo.size} lights, a verified time and 300 Wh. The exhibition can open.`,
    `光${q.photo.size}個、正しい時刻と300 Wh。展示の準備ができました。`,
  );
  return [
    [
      t("첫 견적", "First quote", "初期見積もり"),
      ask,
      intro,
      fee(b) + " / 1 MOC",
    ],
    [
      more([faces[0], studio]),
      pick,
      photos,
      "A + " + lens + "  ·  " + fee(q.reserved[0]),
    ],
    [
      more([faces[1], studio]),
      clock,
      answer,
      day(e.stamp).slice(5) + " UTC  ·  " + fee(q.reserved[1]),
    ],
    [
      more([faces[2], robot]),
      t(
        `충전기로 ${q.wh} Wh만 채워요`,
        `Buy just ${q.wh} Wh`,
        `充電器からは${q.wh} Whだけ`,
      ),
      t(
        `${s.config.date} ${sun.view.stamps[0]} 일사량으로 계산한 태양광 발전량은 ${sun.free} Wh예요.`,
        `Modelled solar output at ${sun.view.stamps[0]} on ${s.config.date} covers ${sun.free} Wh.`,
        `${s.config.date} ${sun.view.stamps[0]}の日射量で${sun.free} Whを発電する想定です。`,
      ),
      `${sun.free} + ${q.wh} = 300 Wh  ·  ${fee(q.reserved[2])}`,
    ],
    [
      wallet,
      t(
        "지급할 금액을 따로 잡아 뒀어요",
        "Funds reserved, nothing paid",
        "まず予算を確保します",
      ),
      t(
        "사진, 시각 기록, 전력량을 확인한 다음에 지급합니다.",
        "Verify the photos, time and meter reading before paying.",
        "写真と時刻、電力量の検収後に支払います。",
      ),
      cost,
    ],
    [
      more([faces[parts.indexOf(fault)], t("검수", "Verification", "検収")]),
      ...correction,
      t(
        `지급 ${fee(before.pay)} · 보류 ${fee(before.hold)}`,
        `Paid ${fee(before.pay)} · held ${fee(before.hold)}`,
        `支払済 ${fee(before.pay)} · 保留 ${fee(before.hold)}`,
      ),
    ],
    [
      wallet,
      t(
        "수정본을 확인했어요",
        "The correction matches",
        "訂正内容が一致しました",
      ),
      t(
        "보류한 주문을 다시 대조하고 남은 금액만 지급했어요.",
        "Recheck the held order. Only the outstanding amount is paid.",
        "保留した注文を再確認し、残りの金額だけを支払います。",
      ),
      t(
        `총 지급 ${fee(after.pay)} · 잔액 ${fee(1000 - after.pay)}`,
        `Paid ${fee(after.pay)} · left ${fee(1000 - after.pay)}`,
        `合計 ${fee(after.pay)} · 残り ${fee(1000 - after.pay)}`,
      ),
    ],
    [
      t("전시 준비 완료", "Opening", "開場"),
      t(
        "중복 청구를 막았어요",
        "The duplicate was ignored",
        "二重請求を防ぎました",
      ),
      end,
      t(
        "추가 지급 0.000 MOC",
        "Extra paid 0.000 MOC",
        "追加の支払い 0.000 MOC",
      ),
    ],
  ];
}
