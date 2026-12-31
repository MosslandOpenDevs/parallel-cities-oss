import { timetables as table } from "./transfer-times.js";
import { stations } from "./transfer-cities.js";

// Times stored in seconds from each archive's service midnight.
export const ids = Object.keys(stations).filter((k) => Object.hasOwn(table, k));
export const periods = ["am", "day", "pm"];
export function bound(n, min, max, fallback) {
  const value = typeof n === "string" && /^\d{1,5}$/.test(n) ? Number(n) : n;
  return Number.isSafeInteger(value) && value >= min && value <= max
    ? value
    : fallback;
}
export function settings(input = {}) {
  const id = ids.includes(input.city) ? input.city : ids[0];
  const slot = periods.includes(input.slot) ? periods.indexOf(input.slot) : 0;
  const sample = table[id].samples[slot];
  const minutes = (sample[1].events[0][2] - sample[0].events.at(-1)[1]) / 60;
  return {
    city: id,
    slot: periods[slot],
    late: bound(input.late, 0, 12, minutes + [1, 2, 0][slot]),
    limit: bound(input.limit, 0, 3, 0),
    change: bound(input.change, 1, 16, [4, 8, 2][slot]),
    riders: bound(input.riders, 0, 65, [42, 17, 34][slot]),
  };
}
export function simulate(input = {}) {
  const config = settings(input);
  const { city, slot, late, limit, change, riders } = config;
  const { date, stops, samples } = table[city];
  const [one, two, next] = samples[periods.indexOf(slot)];
  const start = one.events[0][2],
    scheduled = one.events.at(-1)[1],
    connection = two.events[0][2],
    later = next.events[0][2];
  const plan = two.events.at(-1)[1],
    alternative = next.events.at(-1)[1];
  const arrival = scheduled + late * 60;
  const ready = arrival + 60;
  const required = Math.max(0, (ready - connection) / 60);
  // Exact arrival information. Do not hold if the passenger cannot make
  // the connection within the limit. Equal readiness and departure qualify.
  const held = required <= limit ? required : 0,
    missed = required > limit;
  const leave = connection + 60 * held;
  const board = missed ? later : leave;
  const end = missed ? alternative : plan + held * 60;
  const sameDelay = required > 0 ? alternative : plan;
  const recovered = (sameDelay - end) / 60;
  const onboard = held * riders,
    saved = change * recovered;
  const balance = saved - onboard;
  const capacity = Math.min(3, required);
  const avoidable = required > 0 && required <= 3;
  const potential = avoidable ? (alternative - plan) / 60 - required : 0;
  const threshold =
    potential > 0 ? Math.floor((required * riders) / potential) + 1 : null;
  const names = [one.events[0], two.events[0], two.events.at(-1)].map(
    ([idx]) => stops[idx][0],
  );
  return {
    config,
    date,
    stops,
    one,
    two,
    next,
    start,
    scheduled,
    connection,
    plan,
    later,
    alternative,
    arrival,
    ready,
    required,
    held,
    missed,
    leave,
    board,
    end,
    sameDelay,
    recovered,
    onboard,
    saved,
    balance,
    avoidable,
    potential,
    threshold,
    names,
    walk: 60,
    margin: (connection - scheduled) / 60 - 1,
    gap: (alternative - plan) / 60,
    penalty: (end - plan) / 60,
    wait: (board - ready) / 60,
    // Show both buses before the handoff, then slow playback at the hub.
    focus: Math.min(connection, arrival) - 24,
    trialLimit: avoidable ? required : capacity,
  };
}
export function clock(t, seconds = false) {
  const n = Math.floor(t);
  return [
    Math.floor(n / 3600) % 24,
    Math.floor(n / 60) % 60,
    ...(seconds ? [n % 60] : []),
  ]
    .map((s) => String(s).padStart(2, "0"))
    .join(":");
}
export function phase(s, t) {
  if (t < s.arrival) return t >= s.leave ? "departed" : "incoming";
  if (t < s.ready) return "crossing";
  if (t < s.board) return s.missed ? "waiting" : "boarding";
  if (t < s.end) return "outbound";
  return "arrived";
}
// The player compresses the long rides while preserving clock order.
// Each seek is a pure function of local time. An event is not counted twice.
export function chapters(s) {
  const time = [
    s.start,
    s.focus - 72,
    s.focus,
    s.arrival,
    s.leave,
    s.ready,
    s.board - 90,
    s.board,
    s.end,
  ]
    .sort((a, b) => a - b)
    .filter((t, i, a) => t >= s.start && t <= s.end && t !== a[i - 1]);
  let ms = 0;
  return time.map((t, i) => {
    if (i) {
      const prev = time[i - 1];
      const mid = (prev + t) / 2;
      const focus =
        (mid > s.focus - 72 && mid < s.ready + 65) ||
        (mid > s.board - 90 && mid < s.board + 40);
      ms += Math.min(
        focus ? 2400 : 2550,
        Math.max(focus ? 460 : 190, (t - prev) * (focus ? 23 : 5)),
      );
    }
    return { t, ms };
  });
}
export function interpolate(knots, key, value) {
  const out = key === "t" ? "ms" : "t";
  if (value <= knots[0][key]) return knots[0][out];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1],
      b = knots[i];
    if (value <= b[key])
      return (
        a[out] + ((value - a[key]) / (b[key] - a[key])) * (b[out] - a[out])
      );
  }
  return knots.at(-1)[out];
}
export function locate(events, t) {
  if (t < events[0][2]) return [events[0][0], events[0][0], 0];
  for (let i = 1; i < events.length; i++) {
    const a = events[i - 1],
      b = events[i];
    if (t < b[1]) return [a[0], b[0], Math.max(0, (t - a[2]) / (b[1] - a[2]))];
    if (t < b[2]) return [b[0], b[0], 0];
  }
  return [events.at(-1)[0], events.at(-1)[0], 0];
}
// The first bus accumulates the delay gradually after the boarding stop.
// The second bus carries its entire hold through to the destination.
export function rider(s, t, plan = false) {
  const stamp = plan ? s.scheduled : s.arrival;
  if (t < stamp) {
    const time =
      s.start + ((t - s.start) * (s.scheduled - s.start)) / (stamp - s.start);
    return locate(s.one.events, time);
  }
  if (t < (plan ? s.connection : s.board))
    return [s.two.events[0][0], s.two.events[0][0], 0];
  return plan
    ? locate(s.two.events, t)
    : locate((s.missed ? s.next : s.two).events, t - s.held * 60);
}
export function response(config) {
  return Array.from({ length: 13 }, (_, late) => simulate({ ...config, late }));
}
export function spreadsheet(config) {
  const x = simulate(config);
  const data = [
    [
      "city",
      "service_day",
      "period",
      "first_trip",
      "target_trip",
      "next_trip",
      "delay_min",
      "walk_s",
      "hold_limit_min",
      "actual_hold_min",
      "change_riders",
      "on_board",
      "arrival_at_stop",
      "ready_to_board",
      "board",
      "destination",
      "penalty_min",
      "saved_vs_no_hold_min",
      "net_rider_minutes_saved",
    ],
  ];
  for (const s of response(x.config))
    data.push([
      s.config.city,
      s.date,
      s.config.slot,
      s.one.id,
      s.two.id,
      s.next.id,
      s.config.late,
      s.walk,
      s.config.limit,
      s.held,
      s.config.change,
      s.config.riders,
      clock(s.arrival),
      clock(s.ready),
      clock(s.board),
      clock(s.end),
      s.penalty,
      s.recovered,
      s.balance,
    ]);
  return data.map((r) => r.join(",")).join("\r\n") + "\r\n";
}
