import { bikeRecords } from "./bike-data.js";

export const stations = ["A", "B", "C"];
export const orderings = ["net", "rent", "return"];
export const capacities = [12, 24, 48];
export const trucks = [3, 6, 12];
export const shifts = [6, 16];
export const dates = Array.from({ length: 21 }, (_, i) => 11 + i);
export const directions = ["BA", "AB", "CA", "CB", "AC", "BC"];
export const cityCodes = [
  "oslo",
  "montreal",
  "taipei",
  "helsinki",
  "toronto",
  "buenosaires",
  "bergen",
  "trondheim",
].filter((id) => Object.hasOwn(bikeRecords, id));
export const dayLabel = (d) => "2025-08-" + String(d).padStart(2, "0");
export const weekend = (d) => (d - 4) % 7 >= 5;
export const stationNames = (id) => bikeRecords[id].stations.map((s) => s.name);
export const padHour = (n) => String(n).padStart(2, "0") + ":00";
export const shiftHours = (h) => padHour(h) + "–" + padHour(h + 6);

export function parse(q) {
  const known = (items, k, def) => (items.includes(q.get(k)) ? q.get(k) : def);
  const number = (items, k, def) =>
    items.find((v) => String(v) === q.get(k)) ?? def;
  return {
    city: known(cityCodes, "city", "oslo"),
    day: number(dates, "day", 11),
    shift: number(shifts, "shift", 6),
    cap: number(capacities, "cap", 24),
    order: known(orderings, "order", "net"),
    direction: known(directions, "direction", "BA"),
    load: number(trucks, "load", 6),
    at: number([0, 1, 2, 3, 4, 5, 6], "at", 3),
    focus: number([0, 1, 2], "focus", 0),
  };
}

export function schedule(city, day, shift) {
  if (
    !cityCodes.includes(city) ||
    !Number.isInteger(day) ||
    day < 4 ||
    day > 31 ||
    !shifts.includes(shift)
  )
    throw new RangeError("unknown_record");
  const k = shift === 6 ? 0 : 12;
  const table = bikeRecords[city].stations;
  return Array.from({ length: 6 }, (_, i) =>
    table.map((s) => {
      const b = s.blocks[day - 4],
        at = k + i * 2;
      return { rent: b[at], back: b[at + 1] };
    }),
  );
}

// The observed flows are held fixed in both worlds. The net model offsets
// same-hour returns and checkouts first. Two other orderings deliberately
// stress that assumption, without inventing intra-hour timestamps.
export function advance(before, capacity, rent, back, order) {
  if (
    ![before, capacity, rent, back].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e7,
    ) ||
    before > capacity ||
    capacity === 0 ||
    !orderings.includes(order)
  )
    throw new RangeError("invalid_flow");
  let low = 0,
    high = 0;
  if (order === "rent") {
    low = Math.max(0, rent - before);
    high = Math.max(0, before - rent + low + back - capacity);
  } else if (order === "return") {
    high = Math.max(0, before + back - capacity);
    low = Math.max(0, rent - (before + back - high));
  } else {
    const net = before + back - rent;
    low = Math.max(0, -net);
    high = Math.max(0, net - capacity);
  }
  const stock = before + back - rent + low - high;
  return { before, stock, rent, back, low, high, gap: low + high };
}

export function replay(input, moved = true) {
  const { city, day, shift, cap, order, direction, load } = input;
  if (
    !capacities.includes(cap) ||
    !orderings.includes(order) ||
    !directions.includes(direction) ||
    !trucks.includes(load)
  )
    throw new RangeError("invalid_setting");
  const qty = moved ? Math.min(cap / 2, load) : 0;
  const from = stations.indexOf(direction[0]),
    to = stations.indexOf(direction[1]);
  const rows = schedule(city, day, shift);
  let stock = stations.map(
    (_, i) => cap / 2 + (i === from ? -qty : i === to ? qty : 0),
  );
  const result = { low: 0, high: 0, rent: 0, back: 0, gap: 0 };
  const frames = [
    {
      hour: shift,
      values: stock.map((n) => advance(n, cap, 0, 0, order)),
      ...result,
    },
  ];
  for (const [i, row] of rows.entries()) {
    const values = row.map(({ rent, back }, j) =>
      advance(stock[j], cap, rent, back, order),
    );
    for (const key of Object.keys(result))
      for (const value of values) result[key] += value[key];
    stock = values.map((v) => v.stock);
    frames.push({ hour: shift + i + 1, values, ...result });
  }
  return { ...result, frames, qty, cap, direction, from, to };
}

export function contrast(input) {
  const base = replay(input, false),
    plan = replay(input, true);
  const trail = plan.frames.map((f, i) => base.frames[i].gap - f.gap);
  const changed = trail.findIndex((v) => v !== 0);
  const byStation = stations.map((station, j) =>
    plan.frames.reduce(
      (prev, f, i) => prev + base.frames[i].values[j].gap - f.values[j].gap,
      0,
    ),
  );
  return {
    base,
    plan,
    trail,
    changed,
    byStation,
    avoided: base.gap - plan.gap,
  };
}

// Estimate one route from just the previous Monday–Friday or weekend.
// Hold the capacity, truck size, shift and event ordering constant.
export function trained(input) {
  const days = Array.from({ length: 7 }, (_, i) => 4 + i).filter(
    (d) => weekend(d) === weekend(input.day),
  );
  const base = days.reduce(
    (n, day) => n + replay({ ...input, day }, false).gap,
    0,
  );
  const ranking = directions
    .map((direction) => {
      const total = days.reduce(
        (n, day) => n + replay({ ...input, day, direction }).gap,
        0,
      );
      return { direction, total, avoided: base - total };
    })
    .sort((a, b) => a.total - b.total);
  const best = ranking[0];
  return {
    base,
    days,
    best,
    ranking,
    suggest: best.avoided > 0 ? best.direction : null,
  };
}
export function month(input) {
  const rows = dates.map((day) => {
    const metric = contrast({ ...input, day });
    return {
      day,
      avoided: metric.avoided,
      base: metric.base.gap,
      plan: metric.plan.gap,
    };
  });
  const n = rows.filter((r) => r.avoided > 0).length;
  const loss = rows.filter((r) => r.avoided < 0).length;
  const sum = rows.reduce((a, r) => a + r.avoided, 0);
  const first = rows.find((r) => r.day === input.day);
  const worst = rows.reduce((a, r) => (r.avoided < a.avoided ? r : a));
  const best = rows.reduce((a, r) => (r.avoided > a.avoided ? r : a));
  return {
    rows,
    first,
    worst,
    best,
    n,
    loss,
    sum,
    same: rows.length - n - loss,
  };
}

export function csvRows(input) {
  const { base, plan } = contrast(input);
  const names = stationNames(input.city);
  const columns = [
    "city",
    "local_date",
    "shift_start",
    "capacity_per_station",
    "within_hour",
    "truck_limit",
    "moved_bikes",
    "from_site",
    "to_site",
    "endpoint",
    "station_name",
    "hour_start",
    "hour_end",
    "recorded_checkouts",
    "recorded_returns",
    "base_before",
    "base_after",
    "base_checkout_gap",
    "base_return_gap",
    "plan_before",
    "plan_after",
    "plan_checkout_gap",
    "plan_return_gap",
  ];
  const values = (r, i, j) => {
    const z = r.frames[i].values[j];
    return [z.before, z.stock, z.low, z.high];
  };
  const body = plan.frames
    .slice(1)
    .flatMap((f, k) =>
      f.values.map((v, j) => [
        input.city,
        dayLabel(input.day),
        padHour(input.shift),
        input.cap,
        input.order,
        input.load,
        plan.qty,
        stations[plan.from],
        stations[plan.to],
        stations[j],
        names[j],
        padHour(f.hour - 1),
        padHour(f.hour),
        v.rent,
        v.back,
        ...values(base, k + 1, j),
        ...values(plan, k + 1, j),
      ]),
    );
  return (
    [columns, ...body]
      .map((row) =>
        row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
