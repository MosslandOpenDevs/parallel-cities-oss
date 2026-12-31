import { cities, cityOf, dates, weather, timeLabel } from "./world-model.js";
export { cities, cityOf, dates, timeLabel };

export const policies = ["last", "equal", "effort"];
export const workers = ["supply", "build", "service"];
export const roles = {
  supply: { weight: 1, crew: 0 },
  build: { weight: 2, crew: 1 },
  inspect: { weight: 1, crew: 2 },
  cover: { weight: 3, crew: 2 },
};
export const conditions = ["always", "flat", "trade", "field"];
export const targets = {
  always: [0, 0, 0],
  flat: [16, 16, 16],
  trade: [15, 30, 15],
  field: [12, 20, 24],
};
export const perTurn = 60,
  count = 10,
  turns = 12,
  cap = turns * perTurn;
export const starts = 8;
const weatherRule = { dry: null, normal: 0.5, sensitive: 0.2, heavy: 1.0 };
export const thresholds = Object.keys(weatherRule);
const allowed = (items, key, fallback) =>
  items.includes(key) ? key : fallback;
export function options(input = {}) {
  return {
    city: allowed(
      cities.map((x) => x.id),
      input.city,
      "singapore",
    ),
    date: allowed(dates, input.date, "2025-05-05"),
    policy: allowed(policies, input.policy, "equal"),
    rule: allowed(conditions, input.rule, "flat"),
    weather: allowed(thresholds, input.weather, "normal"),
  };
}

// A work shift has a fixed upper bound. Each active round distributes the
// same 60 points exactly. Empty rounds leave the points unallocated.
export function split(actions, policy) {
  if (
    !policies.includes(policy) ||
    !Array.isArray(actions) ||
    actions.length > 3
  )
    throw TypeError("point_rule");
  const result = [0, 0, 0];
  if (!actions.length) return result;
  const effort = [0, 0, 0];
  let last = -1;
  for (const { task } of actions) {
    if (!Object.hasOwn(roles, task)) throw TypeError("task");
    const { crew, weight } = roles[task];
    if (crew <= last) throw TypeError("sequence");
    effort[crew] = weight;
    last = crew;
  }
  if (policy === "last") result[last] = perTurn;
  else {
    const total = effort.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 3; i++)
      if (effort[i])
        result[i] =
          policy === "equal"
            ? perTurn / actions.length
            : (perTurn * effort[i]) / total;
  }
  if (
    !result.every(Number.isInteger) ||
    result.reduce((a, b) => a + b, 0) !== perTurn
  )
    throw RangeError("points");
  return result;
}
export function shift(input = {}) {
  const config = options(input),
    city = cityOf(config.city),
    day = dates.indexOf(config.date);
  const hours = Array.from({ length: turns }, (_, i) => {
    const hour = starts + i,
      sample = weather(city, day, hour);
    const limit = weatherRule[config.weather];
    return {
      ...sample,
      hour,
      index: i,
      wet: limit !== null && sample.rain >= limit,
    };
  });
  return { city, day, config, hours };
}
const active = (n) => n === "open" || n === "covered";
const queue = (tiles, key) => tiles.indexOf(key);
const emptyPoints = () => [0, 0, 0];
const sum = (values) => values.reduce((a, b) => a + b, 0);
function newRound(previous, h, config) {
  const before = previous.tiles.slice(),
    ready = previous.next.map((x) => !x);
  // One unprotected stall closes per wet round, in opening order. The
  // service crew attends closures in order before inspecting a new stall.
  const soaked = h.wet ? queue(before, "open") : -1;
  if (soaked >= 0) before[soaked] = "closed";
  // Every task is determined from the same opening snapshot. Thus a
  // crate ordered this turn can only be used on the next turn.
  const closed = queue(before, "closed");
  const jobs = [
    [queue(before, "empty"), "supply", "crate"],
    [queue(before, "crate"), "build", "built"],
    closed >= 0
      ? [closed, "cover", "covered"]
      : [queue(before, "built"), "inspect", "open"],
  ];
  const tiles = before.slice(),
    actions = [];
  for (let crew = 0; crew < 3; crew++) {
    const [slot, task, to] = jobs[crew];
    if (ready[crew] && slot >= 0) {
      tiles[slot] = to;
      actions.push({ crew, task, slot, to });
    }
  }
  const awards = split(actions, config.policy);
  const next = [false, false, false];
  const jobsDone = previous.jobsDone.slice(),
    work = previous.work.slice(),
    loss = previous.loss.slice();
  for (const action of actions) {
    const { crew, task } = action;
    jobsDone[crew]++;
    work[crew] += roles[task].weight;
    // Only an agent that actually worked a turn can opt out. Record
    // rest on the next turn, never count a rest after closing time.
    next[crew] =
      awards[crew] < targets[config.rule][crew] && h.index + 1 < turns;
  }
  const points = previous.points.map((n, i) => n + awards[i]);
  for (let i = 0; i < 3; i++) if (!ready[i]) loss[i]++;
  const open = tiles.filter(active).length,
    closures = tiles.filter((t) => t === "closed").length;
  return {
    ...h,
    before,
    tiles,
    soaked,
    ready,
    actions,
    awards,
    points,
    work,
    jobsDone,
    next,
    loss,
    open,
    closures,
    rests: sum(loss),
    unallocated: perTurn * (h.index + 1) - sum(points),
    provided: previous.provided + open,
    repairs:
      previous.repairs + (actions.some((x) => x.task === "cover") ? 1 : 0),
    gaps: previous.gaps + closures,
    shared: previous.shared + (actions.length >= 2 ? 1 : 0),
    stopped: previous.stopped + (soaked >= 0 ? 1 : 0),
    full: previous.full ?? (open === count ? h.hour + 1 : null),
  };
}
function compute({ city, day, config, hours }, policy) {
  const setup = { ...config, policy };
  let before = {
    tiles: Array(count).fill("empty"),
    next: Array(3).fill(false),
    points: emptyPoints(),
    work: emptyPoints(),
    jobsDone: emptyPoints(),
    loss: emptyPoints(),
    provided: 0,
    repairs: 0,
    gaps: 0,
    shared: 0,
    stopped: 0,
    full: null,
  };
  const frames = hours.map((hour) => (before = newRound(before, hour, setup)));
  const final = frames.at(-1);
  return {
    config: setup,
    city,
    day,
    frames,
    final,
    range: Math.max(...final.points) - Math.min(...final.points),
    wet: hours.filter((x) => x.wet).length,
  };
}
export function compare(input = {}) {
  const period = shift(input);
  return policies.map((rule) => compute(period, rule));
}
export function table(input = {}) {
  return cities.map((item) => {
    const results = compare({ ...input, city: item.id });
    const values = results.map((r) => r.final.provided);
    const highest = Math.max(...values);
    return {
      id: item.id,
      wet: results[0].wet,
      values,
      highest,
      winners: policies.filter((_, i) => values[i] === highest),
    };
  });
}
export function timelineCsv(input = {}) {
  const rows = [
    [
      "city",
      "date",
      "turn_start_local",
      "policy",
      "rest_rule",
      "rain_rule",
      "precip_mm_grid",
      "turn_wet",
      "closed_stall",
      "tasks_by_stall",
      "open_after",
      "waiting_cover",
      "open_turns_cumulative",
      "held_back_points",
      "supply_award",
      "build_award",
      "service_award",
      "supply_total",
      "build_total",
      "service_total",
      "supply_rest",
      "build_rest",
      "service_rest",
      "stall_1",
      "stall_2",
      "stall_3",
      "stall_4",
      "stall_5",
      "stall_6",
      "stall_7",
      "stall_8",
      "stall_9",
      "stall_10",
    ],
  ];
  for (const run of compare(input)) {
    const { config, city, day } = run;
    for (const f of run.frames)
      rows.push([
        city.id,
        config.date,
        timeLabel(city, day, f.hour),
        config.policy,
        config.rule,
        config.weather,
        f.rain,
        Number(f.wet),
        f.soaked < 0 ? "" : f.soaked + 1,
        f.actions.map((a) => a.task + "." + (a.slot + 1)).join(" "),
        f.open,
        f.closures,
        f.provided,
        f.unallocated,
        ...f.awards,
        ...f.points,
        ...f.ready.map((x) => Number(!x)),
        ...f.tiles,
      ]);
  }
  return rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
}

// A city's highlighted date maximizes interruptions under uninterrupted
// staffing. Rainfall breaks ties. This is an illustration, not a random draw.
const highlights = new Map();
export function examples(id) {
  if (!highlights.has(id)) {
    const city = cityOf(id);
    const days = dates.map((date, day) => {
      const audit = compute(
        shift({ city: id, date, rule: "always", weather: "normal" }),
        "equal",
      );
      const centi = audit.frames.reduce(
        (s, f) => s + Math.round(100 * f.rain),
        0,
      );
      return {
        date,
        day,
        wet: audit.wet,
        closures: audit.final.stopped,
        centi,
      };
    });
    const rank = (a, b) =>
      b.closures - a.closures || b.centi - a.centi || a.day - b.day;
    const rain = days.slice().sort(rank)[0],
      dry = days
        .filter((d) => d !== rain)
        .sort((a, b) => a.centi - b.centi || a.day - b.day)[0];
    highlights.set(id, { rain, dry, locale: city.tz });
  }
  return highlights.get(id);
}

export function outcomeAt(run, turn, sub = 1) {
  const f = run.frames[turn];
  const result = f.before.slice();
  for (const a of f.actions) {
    if (sub >= [0.2, 0.5, 0.83][a.crew]) result[a.slot] = a.to;
  }
  return result;
}
