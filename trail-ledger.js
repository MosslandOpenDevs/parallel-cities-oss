import {
  createBook,
  definePolicy,
  hashData,
  verify,
  inspectRefresh,
} from "./sdk/moc-spend/index.js";
import {
  bearing,
  metres,
  rate,
  plan,
  languages,
  funding,
} from "./trail-model.js";

const direction = {
  ko: ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"],
  en: [
    "north",
    "northeast",
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
  ],
  ja: ["北", "北東", "東", "南東", "南", "南西", "西", "北西"],
};
const locale = (l) => (languages.includes(l) ? l : "en");
const asset = { currency: "MOC", network: "simulation" };
// The reference card is tied to a landmark, not the preceding stop, so
// the same version can be used on departures with different itineraries.
export function guideCard(city, index, lang = "en") {
  const start = city.sites[0],
    to = city.sites[index],
    l = locale(lang);
  const metresAway = metres(start.xy, to.xy);
  const heading = direction[l][Math.round(bearing(start.xy, to.xy) / 45) % 8];
  const origin = start[l],
    name = to[l];
  const text = {
    ko: `${name} · 출발지에서 ${heading}으로 직선 ${metresAway}m`,
    en: `${name} · ${metresAway} m ${heading} of the start in a straight line`,
    ja: `${name} · 出発点から${heading}へ直線で${metresAway}m`,
  }[l];
  return {
    schema: "local-guide@1",
    city: city.q,
    language: l,
    origin,
    originId: start.q,
    site: to.q,
    text,
  };
}
export async function settle(input = {}, language = "en") {
  const {
    config,
    market: { city },
    chosen,
  } = plan(input);
  const lang = locale(language);
  const cards = city.sites.map((_, i) => guideCard(city, i, lang));
  const hashes = await Promise.all(
    cards.map((c) => hashData(JSON.stringify(c))),
  );
  const sequence = chosen.rows.flatMap((r, t) =>
    r.via.map((spot, j) => ({
      id: "tour-" + (t + 1) + "-" + (j + 1),
      spot,
      tour: t + 1,
      step: j + 1,
    })),
  );
  const policy = definePolicy({
    id: "trails-" + city.id + "-" + lang,
    start: 0,
    end: 120,
    budget: config.pool,
    jobs: sequence.map(({ id, spot }) => ({
      id,
      buyer: "visit-planner",
      seller: "card-studio",
      item: city.id + "-" + lang + "-" + spot,
      limit: rate,
      priceCeiling: rate,
      evidence: {
        kind: "data",
        digest: hashes[spot],
        validFrom: 0,
        validUntil: 90,
      },
    })),
    groups: [
      { id: "partners", parent: null, limit: config.pool, jobs: [] },
      ...[1, 2, 3].map((n) => ({
        id: "tour-" + n,
        parent: "partners",
        limit: "0.900",
        jobs: sequence.filter((r) => r.tour === n).map((r) => r.id),
      })),
    ],
  });
  const book = createBook(policy),
    ledger = [];
  const mismatch = config.issue === "mismatch";
  let tick = 0;
  for (const [i, x] of sequence.entries()) {
    const { id, spot } = x,
      job = policy.jobs[i];
    const action = inspectRefresh(policy, book.exportLog(), {
      job: id,
      at: tick + 1,
    });
    const row = { ...x, status: "", source: null, card: null, actions: [] };
    const act = (type, fields) => {
      const reply = book.submit({
        id: type + "-" + id,
        type,
        job: id,
        order: "buy-" + id,
        at: ++tick,
        seller: job.seller,
        ...fields,
      });
      row.actions.push(reply.code);
      return reply;
    };
    if (action.action === "reuse") {
      row.source = action.source;
      row.status = "reuse";
      row.card = ledger.find((r) => r.id === action.source)?.card;
      if (!row.card || row.card.site !== cards[spot].site)
        throw Error("reuse_reference");
    } else if (
      action.action === "review" &&
      action.reason === "pending_order"
    ) {
      row.status = "await";
    } else if (action.action === "request_quote") {
      const reserved = act("reserve", {
        ...asset,
        buyer: job.buyer,
        item: job.item,
        units: 1,
        unitPrice: rate,
        expiresAt: 70,
      });
      if (!reserved.accepted) throw Error("reservation_denied");
      const supplied = mismatch && i === 0 ? (spot % 5) + 1 : spot;
      const delivery = act("deliver", { digest: hashes[supplied] });
      if (!delivery.accepted) {
        if (delivery.code !== "content" || supplied === spot)
          throw Error("invalid_evidence");
        row.status = "mismatch";
        row.received = supplied;
      } else {
        const settled = act("confirm", {
          ...asset,
          amount: rate,
          transaction: "tx-" + id,
        });
        if (!settled.paymentRecorded) throw Error("unrecorded");
        row.status = "paid";
        row.card = cards[spot];
      }
    } else throw Error("refresh_unavailable");
    const { spent, held, available } = book.snapshot();
    ledger.push({ ...row, spent, held, available });
  }
  const journal = book.exportLog();
  const audit = verify(policy, journal);
  if (!audit.ok) throw Error("bad_replay");
  const { snapshot } = audit;
  const paid = ledger.filter((r) => r.status === "paid").length;
  const reused = ledger.filter((r) => r.status === "reuse").length;
  if (
    snapshot.spent !== funding(paid) ||
    snapshot.held !== funding(Number(mismatch)) ||
    paid !== chosen.count - Number(mismatch)
  )
    throw Error("unexpected_total");
  return { policy, journal, snapshot, ledger, paid, reused, lang };
}
