import { midnightRows } from "./midnight-cities.js";
export const atlas = midnightRows.map(
  ([id, ko, en, ja, code, lon, lat, zone, winter, summer]) => ({
    id,
    ko,
    en,
    ja,
    code,
    lon,
    lat,
    zone,
    offset: [winter, summer],
  }),
);
const lookup = new Map(atlas.map((city) => [city.id, city]));
export const byId = (id) => lookup.get(id);
export const seasons = [Date.UTC(2027, 0, 1), Date.UTC(2027, 6, 1)];
export const windows = [
  [540, 1080],
  [1080, 1320],
  [480, 1200],
];
export const minTime = -840,
  maxTime = 2160,
  step = 15,
  length = 30;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const two = (n) => String(n).padStart(2, "0");
export const hhmm = (v) => two(Math.floor(v / 60)) + ":" + two(v % 60);
export const utcLabel = (n) => "UTC" + (n < 0 ? "−" : "+") + hhmm(Math.abs(n));
export function stamp(t, offset = 0, month = 0) {
  const d = new Date(seasons[month] + (Math.floor(t) + offset) * 60000);
  const y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 1,
    k = d.getUTCDate(),
    minute = d.getUTCHours() * 60 + d.getUTCMinutes();
  return {
    day: two(m) + "/" + two(k),
    full: y + "-" + two(m) + "-" + two(k),
    time: hhmm(minute),
    minute,
  };
}
export function distance(a, b) {
  const r = Math.PI / 180;
  const d =
    Math.sin((b.lat - a.lat) * r * 0.5) ** 2 +
    Math.cos(a.lat * r) *
      Math.cos(b.lat * r) *
      Math.sin((b.lon - a.lon) * r * 0.5) ** 2;
  return 12742.0176 * Math.asin(Math.sqrt(clamp(d, 0, 1)));
}
export function slots(month = 0) {
  const groups = new Map();
  for (const city of atlas) {
    const start = -city.offset[month];
    if (!groups.has(start)) groups.set(start, []);
    groups.get(start).push(city);
  }
  return Array.from(groups, ([time, list]) => ({ time, list })).sort(
    (a, b) => a.time - b.time,
  );
}
export function qualifies(city, t, month = 0, kind = 0) {
  const [first, last] = windows[kind];
  const wall = t + city.offset[month];
  return wall >= first && wall + length <= last;
}
export function when(t, month = 0, kind = 0) {
  let reached = 0,
    inside = 0,
    open = 0;
  for (const city of atlas) {
    const v = t + city.offset[month];
    if (v >= 0) reached++;
    if (v >= 0 && v < 1440) inside++;
    if (qualifies(city, t, month, kind)) open++;
  }
  return { reached, inside, open };
}
const memo = new Map();
export function plan(month = 0, kind = 0) {
  const key = month * 10 + kind;
  if (memo.has(key)) return memo.get(key);
  const rows = [];
  for (let start = minTime; start <= maxTime; start += step) {
    const count = when(start, month, kind).open;
    if (count) rows.push({ time: start, n: count });
  }
  const best = rows.reduce((a, b) => (b.n > a.n ? b : a));
  let both = null;
  for (const a of rows)
    for (const b of rows) {
      if (b.time - a.time < length) continue;
      let common = 0;
      for (const c of atlas)
        if (
          qualifies(c, a.time, month, kind) &&
          qualifies(c, b.time, month, kind)
        )
          common++;
      const n = a.n + b.n - common;
      if (!both || both.n < n || (n === both.n && common < both.common)) {
        both = {
          left: a.time,
          right: b.time,
          n,
          common,
          first: a.n,
          second: b.n,
        };
      }
    }
  const full = [];
  // Each city has a closed interval of eligible start times. At the
  // earliest finish, a session covers every remaining interval which
  // could share an earlier session with that first-ending interval.
  const last = windows[kind][1] - length;
  for (const { time, list } of slots(month)) {
    const end = last + time;
    if (!full.length || !qualifies(list[0], full.at(-1), month, kind))
      full.push(end);
  }
  const assignments = full.map(() => []);
  const missed = [];
  for (const city of atlas) {
    const j = full.findIndex((v) => qualifies(city, v, month, kind));
    if (j === -1) throw new Error("Unscheduled city");
    assignments[j].push(city.id);
    if (
      !qualifies(city, both.left, month, kind) &&
      !qualifies(city, both.right, month, kind)
    )
      missed.push(city.id);
  }
  const out = { best, both, rows, full, assignments, missed };
  memo.set(key, out);
  return out;
}
export function parse(input) {
  const month = input.month === "7" || input.month === 7 ? 1 : 0;
  const event = input.mode === "event";
  const selected = byId(input.city) || byId("apia");
  const compare = byId(input.other) || byId("pagopago");
  const kind = ["work", "evening", "day"].indexOf(input.kind);
  const k = kind < 0 ? 0 : kind;
  const explicit = /^-?\d{1,4}$/.test(input.minute ?? "");
  const upper = event ? maxTime : 660;
  const time = explicit
    ? clamp(Number(input.minute), minTime, upper)
    : event
      ? plan(month, k).best.time
      : -selected.offset[month];
  return {
    month,
    event,
    selected,
    compare:
      compare === selected
        ? byId(selected.id === "tokyo" ? "paris" : "tokyo")
        : compare,
    kind: k,
    time,
  };
}
export function listCSV(t, month, kind) {
  const { best, both, full } = plan(month, kind);
  const rows = [
    [
      "city",
      "place",
      "area",
      "zone",
      "UTC_offset_min",
      "UTC_date",
      "UTC_time",
      "local_date",
      "local_time",
      "reached_midnight",
      "fits_now",
      "fits_single",
      "fits_left",
      "fits_right",
      "local_window_start",
      "local_window_end",
      "single_UTC",
      "left_UTC",
      "right_UTC",
      "assigned_session",
      "assigned_UTC",
      "assigned_local",
    ],
  ];
  const utc = stamp(t, 0, month);
  const at = (t) => {
    const y = stamp(t, 0, month);
    return y.full + "T" + y.time + "Z";
  };
  for (const c of atlas) {
    const o = c.offset[month],
      w = stamp(t, o, month);
    const j = full.findIndex((v) => qualifies(c, v, month, kind)),
      local = stamp(full[j], o, month);
    rows.push([
      c.id,
      c.en,
      c.code,
      c.zone,
      o,
      utc.full,
      utc.time,
      w.full,
      w.time,
      +(t + o >= 0),
      ...[t, best.time, both.left, both.right].map(
        (x) => +qualifies(c, x, month, kind),
      ),
      ...windows[kind].map(hhmm),
      at(best.time),
      at(both.left),
      at(both.right),
      j + 1,
      at(full[j]),
      local.full + "T" + local.time,
    ]);
  }
  return (
    rows
      .map((row) =>
        row.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
