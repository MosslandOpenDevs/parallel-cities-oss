import { clocks, orders } from "./clock-zones.js";
export { clocks, orders };
export const ids = Object.keys(orders);
export const states = ["quote", "sent", "wrong", "fixed", "twice", "retry"];
export const examples = [
  "harbour",
  "ticket",
  "robot",
  "stage",
  "garden",
  "rail",
  "market",
];
export const radius = 4320;
// All times in this model are integer minutes. A wall label can map
// to zero, one or two UTC instants. There is no implicit default offset.
const epoch = (v) => Date.parse(v + "Z") / 60000;
export function label(v) {
  if (!Number.isSafeInteger(v)) throw Error("minutes");
  return new Date(v * 60000).toISOString().slice(0, 16);
}
export function utcOffset(n) {
  if (!Number.isInteger(n) || Math.abs(n) > 840) throw Error("offset");
  return (
    "UTC" +
    (n < 0 ? "−" : "+") +
    String(Math.floor(Math.abs(n) / 60)).padStart(2, "0") +
    ":" +
    String(Math.abs(n) % 60).padStart(2, "0")
  );
}
export const plain = (v) => v.slice(0, 10) + " " + v.slice(11);
export const time = (v) => v.slice(11);
export const short = (v) => v.slice(5, 10).replace("-", "/") + " " + time(v);
function locality(clock, t, offset) {
  const wall = label(t + offset);
  return {
    id: clock.id,
    zone: clock.zone,
    wall,
    offset,
    utc: utcOffset(offset),
    hhmm: time(wall),
    hour: Number(wall.slice(11, 13)),
    min: Number(wall.slice(14)),
  };
}
const memo = new Map();
export function route(key) {
  if (!Object.hasOwn(orders, key)) throw Error("city");
  if (memo.has(key)) return memo.get(key);
  const { city, other, stamp, periods, view } = orders[key];
  const n = ids.indexOf(city);
  const origin = epoch(stamp),
    a = clocks[city],
    b = clocks[other];
  const segments = periods.map(([lo, one, two], i) => ({
    lo,
    hi: periods[i + 1]?.[0] ?? radius + 1,
    one,
    two,
  }));
  function at(x) {
    if (!Number.isInteger(x) || Math.abs(x) > radius) throw Error("time_range");
    const { one, two } = segments.find((s) => s.lo <= x && x < s.hi);
    const minute = origin + x;
    const left = locality(a, minute, one),
      right = locality(b, minute, two);
    const dateDelta =
      (epoch(right.wall.slice(0, 10) + "T00:00") -
        epoch(left.wall.slice(0, 10) + "T00:00")) /
      1440;
    return {
      x,
      minute,
      stamp: label(minute),
      left,
      right,
      dateDelta,
      span: two - one,
    };
  }
  function identify(wall) {
    const local = epoch(wall) - origin;
    if (!Number.isSafeInteger(local) || label(origin + local) !== wall)
      return [];
    return segments.flatMap(({ lo, hi, one }) => {
      const x = local - one;
      return x >= lo && x < hi ? [at(x)] : [];
    });
  }
  const options = identify(stamp);
  if (options.length !== orders[key].count) throw Error("wall_clock");
  const kind = ["gap", "one", "fold"][options.length];
  const jumps = segments.slice(1).map((q, i) => ({
    x: q.lo,
    da: q.one - segments[i].one,
    db: q.two - segments[i].two,
    before: at(q.lo - 1),
    after: at(q.lo),
  }));
  const jump =
    kind === "one"
      ? jumps.find((v) => v.db !== 0 && Math.abs(v.x - options[0].x) <= 120)
      : jumps.find((v) => v.da !== 0);
  if (kind !== "one" && !jump) throw Error("jump_required");
  const replacements =
    kind === "gap"
      ? [
          { id: "after", event: jump.after },
          { id: "tomorrow", event: identify(label(origin + 1440))[0] },
        ]
      : [];
  const slots =
    kind === "gap"
      ? replacements
      : options.map((event, i) => ({
          id: kind === "one" ? "only" : i ? "second" : "first",
          event,
        }));
  if (
    slots.some((s) => !s.event) ||
    new Set(slots.map((s) => s.event.x)).size !== slots.length
  )
    throw Error("replacement");
  const initial = jump ? jump.x - 1 : options[0].x;
  const mid = jump ? jump.x : options[0].x;
  const price = ["0.200", "0.150", "0.300", "0.250", "0.100", "0.200", "0.150"][
    examples.indexOf(view)
  ];
  const r = {
    city,
    id: city,
    a,
    b,
    other,
    view,
    stamp,
    origin,
    n,
    chapter: Math.floor(n / 5),
    periods,
    at,
    identify,
    options,
    kind,
    jump,
    slots,
    initial,
    mid,
    price,
  };
  memo.set(key, r);
  return r;
}
export function quiz(r) {
  if (r.kind !== "one")
    return { type: "count", values: [0, 1, 2], correct: r.options.length };
  const [event] = r.options,
    right = event.right.wall;
  const x = epoch(right),
    y = epoch(r.stamp);
  const wrong = [
    x + (event.dateDelta > 0 ? -1440 : 1440),
    y,
    x + (event.span % 60 !== 0 ? -(event.span % 60) : 60),
    x - 60,
    x + 60,
    x + 30,
  ];
  // Place two local clock or date mistakes beside the actual conversion.
  const distractors = event.dateDelta
    ? [wrong[0], y, ...wrong]
    : [y, wrong[2], x - 60, ...wrong];
  const unique = [...new Set(distractors)].filter((v) => v !== x).slice(0, 2);
  if (unique.length !== 2) throw Error("alternatives");
  const correct = (r.n + Math.floor(Math.abs(event.span) / 30)) % 3;
  const values = unique.map(label);
  values.splice(correct, 0, right);
  return { type: "buyer", values, correct };
}
function integer(v, min, max, d) {
  if (!/^-?(?:0|[1-9][0-9]{0,3})$/.test(String(v))) return d;
  const x = Number(v);
  return x >= min && x <= max ? x : d;
}
export function current(input = {}) {
  const item = route(ids.includes(input.city) ? input.city : "apia");
  const guess = integer(input.guess, 0, 2, -1),
    q = quiz(item);
  const solved = guess === q.correct;
  const booking = solved
    ? (item.slots.find((s) => s.id === input.pick) ?? null)
    : null;
  const pick = booking?.id ?? "";
  const bill = booking && states.includes(input.bill) ? input.bill : "quote";
  const remote = booking && Math.abs(item.mid - booking.event.x) > 120;
  const center = remote && input.range === "new" ? booking.event.x : item.mid;
  const range = center === item.mid ? "original" : "new";
  const first = center - 120,
    last = center + 120;
  const cursor = integer(
    input.cursor,
    first,
    last,
    range === "new" ? center : item.initial,
  );
  const target =
    booking?.event ?? (item.kind === "one" ? item.options[0] : null);
  const show =
    solved && input.show === "receipt" && booking ? "receipt" : "story";
  return {
    item,
    q,
    solved,
    booking,
    target,
    remote: !!remote,
    first,
    last,
    center,
    frame: item.at(cursor),
    config: { city: item.city, guess, pick, bill, range, cursor, show },
  };
}
export function timeline(s) {
  return Array.from({ length: 241 }, (_, i) => s.item.at(s.first + i));
}
export function nextCase(key, delta = 1) {
  return ids[(ids.indexOf(key) + delta + ids.length) % ids.length];
}
const cols = [
  "utc",
  "source_local",
  "source_offset_minutes",
  "buyer_local",
  "buyer_offset_minutes",
  "source_requested",
  "selected_instant",
];
export function calendarCSV(input = {}) {
  const s = current(input);
  return (
    [
      cols,
      ...timeline(s).map((f) => [
        f.stamp + "Z",
        f.left.wall,
        f.left.offset,
        f.right.wall,
        f.right.offset,
        Number(f.left.wall === s.item.stamp),
        Number(f.x === s.booking?.event.x),
      ]),
    ]
      .map((row) => row.join(","))
      .join("\r\n") + "\r\n"
  );
}
export function collectionCSV() {
  const rows = ids.flatMap((city) => {
    const r = route(city);
    return r.slots.map(({ id, event }) => [
      city,
      r.a.zone,
      r.b.id,
      r.b.zone,
      r.stamp,
      r.options.length,
      id,
      event.stamp + "Z",
      event.left.wall,
      event.left.offset,
      event.right.wall,
      event.right.offset,
      r.price,
    ]);
  });
  return (
    [
      [
        "city",
        "source_zone",
        "buyer",
        "buyer_zone",
        "original_label",
        "original_instants",
        "choice",
        "utc",
        "source_local",
        "source_offset_minutes",
        "buyer_local",
        "buyer_offset_minutes",
        "fee_moc_sim",
      ],
      ...rows,
    ]
      .map((r) => r.join(","))
      .join("\r\n") + "\r\n"
  );
}
