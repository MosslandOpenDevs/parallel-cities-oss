import {
  cities,
  cityOf,
  types,
  series,
  dates,
  timeLabel,
  summarize,
} from "./world-model.js";

// The same local-hour rule applied to two distinct cities. The featured
// pairings cover the entire weather collection without repeating a city.
export const journeys = [
  ["solar", "dubai", "dublin"],
  ["solar", "tokyo", "sydney"],
  ["solar", "nairobi", "berlin"],
  ["solar", "cairo", "hongkong"],
  ["solar", "london", "capetown"],
  ["water", "newyork", "vancouver"],
  ["water", "amsterdam", "bangkok"],
  ["water", "lagos", "singapore"],
  ["water", "toronto", "mexico"],
  ["water", "rome", "santiago"],
  ["courier", "paris", "mumbai"],
  ["courier", "zurich", "taipei"],
  ["courier", "osaka", "rio"],
  ["courier", "seattle", "bogota"],
  ["cinema", "melbourne", "buenosaires"],
  ["cinema", "lima", "jakarta"],
  ["cinema", "istanbul", "auckland"],
  ["cinema", "losangeles", "saopaulo"],
].map(([topic, left, right]) => ({
  topic,
  left,
  right,
  choice: topic === "cinema" ? 2 : 1,
}));
const ids = cities.map((x) => x.id);
export function compare(left, right, topic, choice) {
  if (left === right) throw new RangeError("Pick two distinct cities");
  const a = series(left, topic, choice).rows,
    b = series(right, topic, choice).rows;
  const days = a.map((x, d) => ({
    d,
    left: x,
    right: b[d],
    margin: x.delta - b[d].delta,
  }));
  const plus = days.reduce((p, r) => (p.margin >= r.margin ? p : r));
  const minus = days.reduce((p, r) => (p.margin <= r.margin ? p : r));
  const far = days.reduce((p, r) =>
    Math.abs(p.margin) >= Math.abs(r.margin) ? p : r,
  );
  const near = days.reduce((p, r) =>
    Math.abs(p.margin) <= Math.abs(r.margin) ? p : r,
  );
  const ahead = days.filter((x) => x.margin > 0).length,
    behind = days.filter((x) => x.margin < 0).length;
  return {
    days,
    plus,
    minus,
    far,
    near,
    ahead,
    behind,
    ties: days.length - ahead - behind,
  };
}
// Pick a representative hour for the *difference* in local resource flows.
// Peak queue reduction uses two maxima for the day, not this single frame.
export function focal(day) {
  const { left, right } = day;
  const score = (a, b) => {
    switch (left.topic) {
      case "solar":
        return Math.abs(a.used - b.used);
      case "water":
        return Math.abs(a.draw - b.draw);
      case "courier":
        return Math.abs(a.a - a.b - (b.a - b.b));
      case "cinema":
        return Math.abs(a.b - a.a - (b.b - b.a));
    }
  };
  let best = 12,
    high = 0;
  for (let h = 0; h < 24; h++) {
    const x = score(left.frames[h], right.frames[h]);
    if (x > high) {
      best = h;
      high = x;
    }
  }
  return best;
}
export function timeline(r) {
  return r.frames.map((f, h) => {
    const step = summarize(r.topic, r.frames.slice(0, h + 1));
    return { ...step, h, clock: timeLabel(cityOf(r.id), r.d, h) };
  });
}
export const matchRoute = (s) =>
  journeys.findIndex(
    (x) => x.left === s.left && x.right === s.right && x.topic === s.topic,
  );
export function config(params) {
  const id = Number(params.get("route"));
  const defaultRoute =
    journeys[
      Number.isInteger(id) && id >= 1 && id <= journeys.length ? id - 1 : 0
    ];
  const left = ids.includes(params.get("left"))
    ? params.get("left")
    : defaultRoute.left;
  const right =
    ids.includes(params.get("right")) && params.get("right") !== left
      ? params.get("right")
      : left !== defaultRoute.right
        ? defaultRoute.right
        : defaultRoute.left;
  const topic = types.includes(params.get("topic"))
    ? params.get("topic")
    : defaultRoute.topic;
  const choice = /^[012]$/.test(params.get("plan") || "")
    ? Number(params.get("plan"))
    : topic === "cinema"
      ? 2
      : 1;
  const run = compare(left, right, topic, choice);
  const d = dates.includes(params.get("date"))
    ? dates.indexOf(params.get("date"))
    : run.far.d;
  const h = /^([0-9]|1[0-9]|2[0-3])$/.test(params.get("hour") || "")
    ? Number(params.get("hour"))
    : focal(run.days[d]);
  const view = params.get("view") === "map" ? "map" : "scene";
  const scenario = params.get("scenario") === "a" ? "a" : "b";
  return { left, right, topic, choice, d, h, view, scenario };
}
export function fields(s) {
  return {
    left: s.left,
    right: s.right,
    topic: s.topic,
    plan: s.choice,
    date: dates[s.d],
    hour: s.h,
    view: s.view,
    scenario: s.scenario,
    route: matchRoute(s) + 1,
  };
}
export function exportDay(s) {
  const run = compare(s.left, s.right, s.topic, s.choice),
    day = run.days[s.d];
  const header = [
    "city",
    "local_date",
    "local_hour",
    "topic",
    "plan_value",
    "rain_mm",
    "solar_Wh_m2",
    "unit",
    "base_after_hour",
    "plan_after_hour",
    "base_so_far",
    "plan_so_far",
    "change_so_far",
  ];
  const rows = [header];
  for (const team of [day.left, day.right]) {
    const stats = timeline(team);
    const unit = {
      solar: "Wh",
      water: "dL",
      courier: "parcels",
      cinema: "hours",
    }[s.topic];
    for (const [h, f] of team.frames.entries()) {
      const a = stats[h];
      rows.push([
        team.id,
        team.date,
        a.clock,
        team.topic,
        team.value,
        f.rain,
        f.sun,
        unit,
        f.a,
        f.b,
        a.a,
        a.b,
        a.delta,
      ]);
    }
  }
  return rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
}
