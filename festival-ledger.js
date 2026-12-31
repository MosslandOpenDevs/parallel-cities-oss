import {
  current,
  seats,
  prices,
  moc,
  count,
  digits,
} from "./festival-model.js";
import {
  createBook,
  definePolicy,
  hashData,
  verify,
  readRecord,
} from "./sdk/moc-spend/index.js";

const asset = { network: "simulation", currency: "MOC" };
const buyer = "festival-album";
function details(s) {
  const { city, height, x, y, limit, choice } = s.config;
  return {
    city,
    terrain: s.r.site.digest,
    height,
    x,
    y,
    limit,
    choice,
    lamps: s.r.show.lamps,
    positions: s.cameras.map((c) => c.position),
    masks: s.masks,
  };
}
const name = (i) => "lens-" + seats[i];
function record(s, i, incomplete = false) {
  const lights = digits(s.masks[i]).map((k) => k + 1);
  if (incomplete) lights.pop();
  return {
    format: "parallel-cities/festival-frames@1",
    stage: s.r.city,
    height: s.config.height,
    terrain: s.r.site.digest,
    camera: seats[i],
    position: s.cameras[i].position,
    lights,
  };
}
const hash = (body) => hashData(JSON.stringify(body));
export async function album(input = {}) {
  const s = current(input);
  const task = details(s);
  const { bid, config: c } = s;
  if (!bid.allowed || c.phase === "none")
    return {
      ok: false,
      reason: !bid.within
        ? "limit"
        : bid.keys.length && !bid.useful
          ? "overlap"
          : "idle",
      recorded: 0,
    };
  const key =
    task.city +
    "-" +
    task.height +
    "-" +
    task.x +
    "-" +
    task.y +
    "-" +
    task.limit +
    "-" +
    task.choice;
  const jobs = await Promise.all(
    bid.keys.map(async (i) => ({
      id: name(i),
      seller: "seller-" + name(i),
      buyer,
      item: "frames",
      priceCeiling: moc(prices[i]),
      limit: moc(prices[i]),
      evidence: {
        kind: "data",
        digest: await hash(record(s, i)),
        validFrom: 0,
        validUntil: 180,
      },
    })),
  );
  const policy = definePolicy({
    id: key,
    start: 0,
    end: 300,
    budget: moc(c.limit),
    jobs,
  });
  const book = createBook(policy),
    events = [],
    files = [];
  let paidMask = s.masks[0];
  function send(i, type, body, code) {
    const response = book.submit({
      job: name(i),
      id: "action-" + (events.length + 1),
      seller: "seller-" + name(i),
      order: "album-" + name(i),
      at: events.length + 1,
      type,
      ...body,
    });
    if (response.code !== code) throw Error("album_" + response.code);
    if (code === "paid") paidMask |= s.masks[i];
    events.push({
      code,
      camera: i,
      held: response.held,
      spent: response.spent,
      available: response.available,
      accepted: count(paidMask),
    });
  }
  for (const i of bid.keys)
    send(
      i,
      "reserve",
      {
        buyer,
        item: "frames",
        ...asset,
        units: 1,
        unitPrice: moc(prices[i]),
        expiresAt: 180,
      },
      "reserved",
    );
  if (c.phase !== "hold") {
    for (const i of bid.keys) {
      const error =
        i === bid.keys.at(-1) &&
        ["missing", "replace", "repeat"].includes(c.phase);
      const money = {
        ...asset,
        transaction: "sim-" + name(i),
        amount: moc(prices[i]),
      };
      async function submit(partial) {
        const proof = record(s, i, partial);
        files.push(proof);
        send(
          i,
          "deliver",
          { digest: await hash(proof) },
          partial ? "content" : "verified",
        );
        send(i, "confirm", money, partial ? "unverified" : "paid");
      }
      if (error) await submit(true);
      if (error && c.phase === "missing") continue;
      await submit(false);
      if (c.phase === "retry" || c.phase === "repeat")
        send(i, "confirm", money, "duplicate");
    }
  }
  const journal = book.exportLog(),
    v = verify(policy, journal);
  if (!v.ok) throw Error("verify");
  const { snapshot } = v;
  const expectedHeld =
    c.phase === "hold"
      ? bid.fee
      : c.phase === "missing"
        ? prices[bid.keys.at(-1)]
        : 0;
  if (
    snapshot.held !== moc(expectedHeld) ||
    snapshot.spent !== moc(bid.fee - expectedHeld) ||
    snapshot.available !== moc(c.limit - bid.fee)
  )
    throw Error("ledger_total");
  return {
    ok: true,
    paidMask,
    snapshot,
    events,
    files,
    recorded: events.filter((e) => e.code === "paid").length,
    proof: {
      format: "parallel-cities/festival-album@1",
      phase: c.phase,
      task,
      policy,
      journal: JSON.parse(journal),
      files,
      paidMask,
    },
  };
}
export async function compare(input, file) {
  if (typeof file !== "string" || file.length > 300000) return false;
  try {
    const reference = await album(input);
    if (!reference.ok) return false;
    const obj = readRecord(file);
    return (
      verify(reference.proof.policy, JSON.stringify(obj.journal)).ok &&
      JSON.stringify(obj) === JSON.stringify(reference.proof)
    );
  } catch {
    return false;
  }
}
