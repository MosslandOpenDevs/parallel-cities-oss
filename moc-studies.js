import {
  createBook,
  definePolicy,
  hashData,
  verify,
} from "./sdk/moc-spend/index.js";
import { intervals, works } from "./moc-records.js";
import { scenario } from "./moc-model.js";

export const dates = Object.freeze(Object.keys(intervals));
export const themes = {
  grid: ["evening", "morning", "night", "manual"],
  label: ["browse", "correct", "wrong", "language", "duplicate"],
  route: ["source", "single", "up", "down", "conflict", "repeat"],
};
function requireValue(value) {
  if (!value) throw RangeError("bad_study_value");
}
export function clock(n) {
  requireValue(Number.isSafeInteger(n) && n >= 0 && n <= 48);
  return String(Math.floor(n / 2)).padStart(2, "0") + (n % 2 ? ":30" : ":00");
}
export function chooseSlot(forecasts, start, end) {
  requireValue(
    Array.isArray(forecasts) &&
      forecasts.length === 48 &&
      forecasts.every((x) => Number.isInteger(x) && x >= 0),
  );
  requireValue(
    Number.isInteger(start) &&
      Number.isInteger(end) &&
      0 <= start &&
      start < end &&
      end <= 48,
  );
  let best = start;
  // Keep the first tie. Read only forecasts when choosing an interval.
  for (let i = start + 1; i < end; i++)
    if (forecasts[i] < forecasts[best]) best = i;
  return best;
}
export function session(date, start, end) {
  requireValue(dates.includes(date));
  const rows = intervals[date],
    fc = rows.map((a) => a[0]),
    approx = rows.map((a) => a[1]);
  const selected = chooseSlot(fc, start, end);
  const hindsight = chooseSlot(approx, start, end);
  // Output is in tenths of a gram. One 300 Wh session draws 0.300 kWh.
  return {
    date,
    start,
    end,
    selected,
    hindsight,
    fc,
    approx,
    immediate: 3 * approx[start],
    forecast: 3 * fc[selected],
    actual: 3 * approx[selected],
    best: 3 * approx[hindsight],
    avoided: 3 * (approx[start] - approx[selected]),
  };
}
export function seasonal(start, end) {
  const days = dates.map((d) => session(d, start, end));
  const count = (predicate) => days.filter(predicate).length;
  return {
    days,
    lower: count((r) => r.avoided > 0),
    higher: count((r) => r.avoided < 0),
    ties: count((r) => !r.avoided),
    best: count((r) => r.actual === r.best),
    avoided: days.reduce((s, d) => s + d.avoided, 0),
  };
}
export async function electricity(date, start, end) {
  const study = session(date, start, end);
  const replay = await scenario("robot", "complete");
  return {
    ...study,
    summary: seasonal(start, end),
    charge: replay.history[4].balance,
    receipt: replay.log,
    policy: replay.policy,
  };
}

// These are examples of two narrowly specified data orders. The host supplies
// a trusted reference independently of the returned package. The SDK can
// check a match, never the physical condition or quality of a translation.
async function commission({
  task,
  price,
  creator,
  item,
  canonical,
  received,
  active,
  retry,
}) {
  const job = task + "-order",
    identity = { job, order: task + "-request", seller: creator },
    asset = { network: "simulation", currency: "MOC" };
  const policy = definePolicy({
    id: task,
    budget: "0.500",
    start: 0,
    end: 60,
    jobs: [
      {
        id: job,
        buyer: "visitor-ai",
        seller: creator,
        item,
        priceCeiling: price,
        limit: price,
        evidence: {
          kind: "data",
          digest: await hashData(JSON.stringify(canonical)),
          validFrom: 0,
          validUntil: 45,
        },
      },
    ],
  });
  const book = createBook(policy);
  const stages = [];
  function send(event) {
    const decision = book.submit({ ...identity, ...event });
    stages.push(decision);
    return decision;
  }
  if (active) {
    send({
      ...asset,
      type: "reserve",
      id: "q",
      at: 0,
      buyer: "visitor-ai",
      item,
      units: 1,
      unitPrice: price,
      expiresAt: 50,
    });
    if (received) {
      const checked = send({
        type: "deliver",
        id: "r",
        at: 10,
        digest: await hashData(JSON.stringify(received)),
      });
      if (checked.code === "verified") {
        const payment = {
          ...asset,
          type: "confirm",
          at: 11,
          amount: price,
          transaction: "receipt-" + task,
        };
        send({ ...payment, id: "first" });
        if (retry) send({ ...payment, id: "again", at: 12 });
      }
    }
  }
  const receipt = book.exportLog(),
    charge = book.snapshot();
  requireValue(verify(policy, receipt).ok);
  return {
    receipt,
    charge,
    policy,
    stages,
    paid: stages.some((x) => x.paymentRecorded),
  };
}

export const descriptions = [
  {
    ko: [
      "사이프러스가 있는 밀밭",
      "빈센트 반 고흐",
      "둥글게 이어지는 구름과 수직으로 솟은 나무를 번갈아 보세요. 같은 바람을 서로 다른 선으로 느낄 수 있습니다.",
    ],
    en: [
      "Wheat Field with Cypresses",
      "Vincent van Gogh",
      "Follow the curves of the clouds, then the trees rising straight up. Two shapes suggest the same wind.",
    ],
    ja: [
      "糸杉のある麦畑",
      "フィンセント・ファン・ゴッホ",
      "雲の曲線と上へ伸びる糸杉を交互に見てください。違う線から同じ風が伝わります。",
    ],
  },
  {
    ko: [
      "가나가와 해변의 높은 파도",
      "가쓰시카 호쿠사이",
      "파도 아래의 작은 배들을 먼저 찾아보세요. 멀리 보이는 후지산과 비교하면 파도의 크기가 다르게 느껴집니다.",
    ],
    en: [
      "The Great Wave",
      "Katsushika Hokusai",
      "Find the boats beneath the crest. Compare them with Mount Fuji in the distance to feel the scale of the wave.",
    ],
    ja: [
      "神奈川沖浪裏",
      "葛飾北斎",
      "まず波の下の舟を探しましょう。遠くの富士山と見比べると、波の大きさが際立ちます。",
    ],
  },
  {
    ko: [
      "살루테 성당에서 바라본 베네치아",
      "조지프 말러드 윌리엄 터너",
      "가까운 건물과 먼 수평선의 경계를 따라가 보세요. 물과 하늘이 만나는 곳에서는 윤곽이 희미해집니다.",
    ],
    en: [
      "Venice from the Porch of Madonna della Salute",
      "J. M. W. Turner",
      "Trace the edge of a nearby building. Now follow the distant horizon and see the outlines dissolve where water meets sky.",
    ],
    ja: [
      "サルーテ聖堂の柱廊から見たヴェネツィア",
      "J・M・W・ターナー",
      "手前の建物の縁から遠くの水平線へ。水と空が接する場所では輪郭がかすみます。",
    ],
  },
];
export async function labelOrder(index, lang, choice) {
  requireValue(
    Number.isInteger(index) &&
      index >= 0 &&
      index < works.length &&
      ["ko", "en", "ja"].includes(lang) &&
      themes.label.includes(choice),
  );
  const sentIndex = choice === "wrong" ? (index + 1) % works.length : index;
  const sentLang = choice === "language" ? (lang === "en" ? "ja" : "en") : lang;
  const caption = (i, l) => ({
    id: works[i].id,
    language: l,
    script: descriptions[i][l][2],
  });
  const output = await commission({
    task: "museum-" + works[index].id + "-" + lang,
    price: "0.120",
    creator: "guide-ai",
    item: "approved-label",
    canonical: caption(index, lang),
    received: caption(sentIndex, sentLang),
    active: choice !== "browse",
    retry: choice === "duplicate",
  });
  return {
    ...output,
    work: works[index],
    expected: descriptions[index][lang],
    packet: choice === "browse" ? null : caption(sentIndex, sentLang),
  };
}

// Six links in the GTFS documentation example. The two elevator doors are
// in stops.txt. A seventh edge is added only in the fictional reviews below.
// Pairs use GTFS pathway_mode and is_bidirectional from the printed rows.
export const paths = Object.freeze([
  [90, 95, 2, 1],
  [96, 91, 4, 0],
  [99, 96, 1, 1],
  [96, 95, 1, 1],
  [95, 97, 1, 1],
  [97, 98, 1, 1],
]);
export function connect(
  stepFree = false,
  doorOpen = false,
  from = 92,
  to = 98,
) {
  const edges = doorOpen ? [...paths, [92, 99, 5, 1]] : paths;
  const at = [[from]],
    seen = new Set([from]);
  while (at.length) {
    const here = at.shift(),
      node = here.at(-1);
    if (node === to) return here;
    for (const [a, b, mode, both] of edges) {
      if (stepFree && (mode === 2 || mode === 4)) continue;
      const next = a === node ? b : both && b === node ? a : null;
      if (next !== null && !seen.has(next)) {
        seen.add(next);
        at.push([...here, next]);
      }
    }
  }
  return null;
}
export async function routeCheck(choice) {
  requireValue(themes.route.includes(choice));
  const one = choice === "down" ? "closed" : "open",
    two = choice === "conflict" ? "closed" : one;
  const reports =
    choice === "source" ? [] : [{ author: "observer-a", value: one }];
  if (reports.length && choice !== "single")
    reports.push({
      author: choice === "repeat" ? "observer-a" : "observer-b",
      value: two,
    });
  const independent = new Set(reports.map((r) => r.author)).size === 2;
  const agreement = independent && reports[0].value === reports[1].value;
  const stamp = (value) => ({
    from: 92,
    to: 99,
    observed: value,
    interval: "slot-01",
  });
  const data = await commission({
    task: "review-" + two,
    price: "0.050",
    creator: "observer-a",
    item: "elevator-report",
    canonical: stamp(two),
    received: independent ? stamp(one) : null,
    active: choice !== "source",
    retry: false,
  });
  const open = agreement && one === "open" && data.paid;
  return {
    ...data,
    reports,
    agreement,
    open,
    trace: connect(true, open),
    other: connect(false, false, 90, 98),
  };
}
