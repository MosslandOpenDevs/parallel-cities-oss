import { routes } from "./moc-fair-routes.js";
import {
  current as lightShow,
  plans,
  prices,
  count,
  digits,
  has,
} from "./festival-model.js";
import { current as timeShow } from "./clock-model.js";
import { requestInfo, conflict } from "./clock-ledger.js";
import {
  days,
  shifts,
  goal,
  gridLimit,
  price,
  money,
  samples,
} from "./moc-depot-model.js";
export {
  routes,
  plans,
  prices,
  days,
  shifts,
  goal,
  gridLimit,
  price,
  money,
  digits,
  has,
  count,
};
export const names = routes.map((r) => r[0]);
export const parts = ["photo", "clock", "power"];
export const views = ["studio", "flat"];
export const stages = ["draft", "held", "inspect", "fixed", "replay"];
export const limits = [600, 800, 1000, 1200, 1500];
export const checks = ["none", "photo", "clock", "power", "all"];
export const topics = ["wide", ...parts, "record"];
const cache = new Map();
const value = (x, all, otherwise) => (all.includes(x) ? x : otherwise);
const integer = (x, max, fallback) =>
  /^(?:0|[1-9][0-9]{0,3})$/.test(String(x)) && Number(x) <= max
    ? Number(x)
    : fallback;
export function room(id) {
  if (!names.includes(id)) throw new RangeError("unknown exhibition");
  if (cache.has(id)) return cache.get(id);
  const slot = names.indexOf(id);
  const [city, record, host, date, start, aim] = routes[slot];
  const terrain = lightShow({ city, limit: 300 });
  const clock = timeShow({ city: record });
  // The curator always specifies the later occurrence in a repeated hour
  // and authorises the following day's same time in a skipped interval.
  const which = clock.item.slots.at(-1);
  const request = timeShow({
    city: record,
    guess: clock.q.correct,
    pick: which.id,
  });
  const selected = requestInfo(request);
  const other = conflict(request);
  if (!selected.selected || !other || other.stamp === which.event.stamp)
    throw Error("clock request");
  const earlier = {
    ...selected.selected,
    utc: other.stamp + "Z",
    source: {
      zone: other.left.zone,
      local: other.left.wall,
      offset: other.left.offset,
    },
    buyer: {
      zone: other.right.zone,
      local: other.right.wall,
      offset: other.right.offset,
    },
  };
  const timePrice = Number(clock.item.price.replace(".", ""));
  const feature = {
    slot,
    city,
    record,
    host,
    date,
    start,
    aim,
    terrain,
    request,
    selected,
    other,
    earlier,
    timePrice,
  };
  cache.set(id, feature);
  return feature;
}
export function sunlight(feature, date, start) {
  const view = samples({ city: feature.host, date, start });
  const source = view.actual.wh[0],
    free = Math.min(goal, source);
  const need = goal - free,
    ask = Math.min(gridLimit, need);
  const median = Math.min(gridLimit, Math.max(0, goal - view.estimate[0]));
  return { view, source, free, need, ask, median, possible: need <= gridLimit };
}
const bool = (v, d) =>
  v === "1" || v === true || v === 1
    ? 1
    : v === "0" || v === false || v === 0
      ? 0
      : d;
export function quote(f, sun, limit, set, card, wh) {
  const photo = f.terrain.rows[plans.indexOf(set)];
  const reserved = [photo.fee, card ? f.timePrice : 0, wh * price];
  const received = Math.min(sun.need, wh),
    unused = wh - received;
  const total = reserved[0] + reserved[1] + reserved[2];
  const expected = total - unused * price;
  const due = [reserved[0], reserved[1], received * price];
  const match = [photo.size >= f.aim, !!card, sun.free + received >= goal];
  const paid = photo.useful;
  const issue = !paid
    ? "overlap"
    : total > limit
      ? "over"
      : wh > 0 && sun.need === 0
        ? "full"
        : total === 0
          ? "empty"
          : "";
  return {
    set,
    card,
    wh,
    photo,
    reserved,
    received,
    unused,
    total,
    expected,
    due,
    match,
    score: match.filter(Boolean).length,
    issue,
    allowed: issue === "",
    within: total <= limit,
    shortage: Math.max(0, total - limit),
    remainder: limit - total,
  };
}
function options(f, sun, limit) {
  const list = [];
  // In this objective extra photos or a partial charge cannot improve
  // the number of complete stations. Only 0 and the shortfall can win.
  for (const set of plans)
    for (const clock of [1, 0])
      for (const wh of new Set([0, sun.ask])) {
        const row = quote(f, sun, limit, set, clock, wh);
        if (!row.issue || row.issue === "empty") list.push(row);
      }
  // After equal cost, keep the time card, then prefer the camera exhibit.
  return list.sort(
    (p, q) =>
      q.score - p.score ||
      p.total - q.total ||
      q.card - p.card ||
      q.match[0] - p.match[0] ||
      plans.indexOf(p.set) - plans.indexOf(q.set),
  );
}
export function fair(input = {}) {
  const city = value(input.city, names, names[0]);
  const f = room(city);
  const date = value(input.date, days, f.date);
  const start = value(integer(input.start, 23, f.start), shifts, f.start);
  const sun = sunlight(f, date, start);
  const limit = value(integer(input.limit, 1500, 1000), limits, 1000);
  const habit = f.terrain.r.show.lesson;
  const largest = f.terrain.rows
    .filter((r) => r.keys.length === 1 && r.allowed)
    .sort((a, b) => b.shots - a.shots || a.fee - b.fee)[0];
  const strategy = {
    team: "single",
    cheap: "single",
    rise: "capacity",
    dark: "median",
    swap: "complete",
  }[habit];
  const raw = quote(
    f,
    sun,
    limit,
    strategy === "single" ? largest.id : f.terrain.best.id,
    1,
    strategy === "capacity" && sun.need
      ? gridLimit
      : strategy === "median"
        ? sun.median
        : sun.ask,
  );
  const candidates = options(f, sun, limit);
  const best = candidates[0];
  const minCard = f.terrain.rows
    .filter((r) => r.useful && r.size >= f.aim)
    .sort((a, b) => a.fee - b.fee)[0];
  const minimum = sun.possible
    ? minCard.fee + f.timePrice + sun.need * price
    : null;
  const set = value(input.set, plans, raw.set);
  const card = bool(input.card, 1);
  const wh = integer(input.wh, gridLimit, raw.wh);
  const bid = quote(f, sun, limit, set, card, wh);
  const focus = value(input.focus, topics, "wide");
  const view = value(input.view, views, "studio");
  let step = bid.allowed ? value(input.step, stages, "draft") : "draft";
  const active = parts.filter((_, i) => bid.due[i] > 0);
  const fault = value(input.fault, ["none", ...active, "all"], "all");
  const review = active.filter((id) => fault === "all" || fault === id);
  const plan = { city, date, start, limit, set, card, wh };
  const remaining = review.reduce((n, id) => n | (1 << parts.indexOf(id)), 0);
  const bits = integer(input.fixed, 7, 0) & remaining;
  const fixed =
    step === "inspect"
      ? bits
      : ["fixed", "replay"].includes(step)
        ? remaining
        : 0;
  if (step === "inspect" && fixed === remaining) step = "fixed";
  const config = { ...plan, focus, view, step, fault, fixed };
  const solved =
    best.score === 3 &&
    bid.score === 3 &&
    bid.total === best.total &&
    bid.allowed;
  return {
    f,
    sun,
    config,
    plan,
    bid,
    raw,
    strategy,
    best,
    candidates,
    active,
    review,
    minimum,
    solved,
  };
}
export const settingsFor = (r) => ({ set: r.set, wh: r.wh, card: r.card });
export function next(s, field) {
  const c = { ...s.config, ...field };
  if (Object.hasOwn(field, "city"))
    return fair({ city: field.city, view: c.view });
  if (Object.hasOwn(field, "start") || Object.hasOwn(field, "date"))
    delete c.wh;
  if (
    Object.keys(field).some(
      (k) => !["focus", "step", "view", "fixed"].includes(k),
    )
  )
    c.step = "draft";
  return fair(c);
}
export function jobList(s) {
  const tasks = [];
  const { f, bid } = s;
  const { city, site } = f.terrain.r;
  for (const n of bid.photo.keys) {
    const lens = f.terrain.cameras[n];
    const file = {
      format: "parallel-cities/festival-frames@1",
      stage: city,
      height: f.terrain.config.height,
      terrain: site.digest,
      camera: lens.name,
      position: lens.position,
      lights: digits(f.terrain.masks[n]).map((k) => k + 1),
    };
    // Show a missing light unique to this order, so another camera's
    // accepted manifest cannot make the same number look verified.
    const other = bid.photo.keys.reduce(
      (m, k) => (k === n ? m : m | f.terrain.masks[k]),
      f.terrain.masks[0],
    );
    const missing =
      file.lights.find((x) => !has(other, x - 1)) ?? file.lights.at(-1);
    tasks.push({
      id: "print-" + lens.name,
      part: "photo",
      buyer: "curator-ai",
      seller: "camera-" + lens.name,
      item: "frames",
      units: 1,
      rate: prices[n],
      file,
      wrong: { ...file, lights: file.lights.filter((x) => x !== missing) },
    });
  }
  if (bid.card)
    tasks.push({
      id: "record",
      part: "clock",
      buyer: "curator-ai",
      seller: "archive-ai",
      item: f.request.item.view,
      units: 1,
      rate: f.timePrice,
      file: f.selected.selected,
      wrong: f.earlier,
    });
  if (bid.wh) {
    const record = {
      format: "mossland/charge-meter@1",
      job: "charge",
      station: "power-bay",
      closed: true,
      samples: [
        [0, 0],
        [3600, bid.received],
      ],
      claimedWh: bid.received,
    };
    tasks.push({
      id: "charge",
      part: "power",
      buyer: "exhibit-robot",
      seller: "power-bay",
      item: "grid-wh",
      units: bid.wh,
      rate: price,
      file: record,
      wrong: { ...record, claimedWh: bid.received + 10 },
    });
  }
  return tasks;
}
export function exposure(s) {
  const { config: c } = s;
  const all = names.map((id) => {
    const f = room(id);
    const t = fair({ city: id, limit: c.limit });
    return [
      id,
      f.record,
      f.host,
      f.date,
      f.start,
      f.aim,
      t.sun.source,
      t.sun.need,
      t.raw.total,
      t.best.set,
      t.best.card,
      t.best.wh,
      t.best.total,
      t.best.score,
      t.minimum,
    ];
  });
  return (
    [
      [
        "lights",
        "archive",
        "robot",
        "day",
        "local_hour",
        "goal_lights",
        "source_wh",
        "shortfall_wh",
        "initial_quote_milli_moc",
        "set",
        "time_order",
        "reserve_wh",
        "required_milli_moc",
        "stations",
        "minimum_for_three_milli_moc",
      ],
      ...all,
    ]
      .map((row) => row.join(","))
      .join("\r\n") + "\r\n"
  );
}
export function daily(s) {
  const { f, config: c } = s;
  const target = (t) => [
    t.config.date,
    t.sun.view.stamps[0],
    t.sun.view.actual.sunlight[0],
    t.sun.source,
    t.sun.view.estimate[0],
    t.sun.need,
    t.minimum ?? "",
    t.best.total,
    t.best.score,
  ];
  return days.map((date) =>
    target(fair({ city: f.city, date, start: c.start, limit: c.limit })),
  );
}
