import { cities, firstDays } from "./world-weather.js";

export { cities, firstDays };
export const topics = Object.freeze({
  solar: [600, 1200, 2400],
  water: [120, 360, 720],
  courier: [1, 2, 4],
  cinema: [13, 17, 19],
});
export const types = Object.keys(topics);
export const dates = firstDays.flatMap((date) =>
  Array.from({ length: 14 }, (_, i) =>
    new Date(Date.parse(date) + i * 86400000).toISOString().slice(0, 10),
  ),
);
const cityById = new Map(cities.map((c) => [c.id, c]));
export function cityOf(id) {
  const c = cityById.get(id);
  if (!c) throw RangeError("unknown_city");
  return c;
}
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const positive = (n) => Math.max(n, 0);
export function timeLabel(city, d, h) {
  if (!integer(d, 55) || !integer(h, 23)) throw RangeError("hour");
  const shift = city.offsets[Math.floor(d / 14)];
  return (
    String(h).padStart(2, "0") +
    ":" +
    String(((shift % 60) + 60) % 60).padStart(2, "0")
  );
}
export function weather(city, d, h) {
  if (!integer(d, 55) || !integer(h, 23)) throw RangeError("hour");
  const data = city.samples[d],
    i = h * 4;
  return {
    temp: data[i] / 10,
    rain: data[i + 1] / 100,
    sun: data[i + 2],
    wind: data[i + 3] / 10,
  };
}
// A frame is the state after processing one labelled hour. Rain collection
// comes before a draw. One centi-millimetre yields 8 decilitres from 100 m²
// with a hypothetical yield of 80 percent. Carry storage within a block.
export function frame(topic, value, w, h, prev = {}) {
  const row = { ...w, h, a: 0, b: 0, flowA: 0, flowB: 0 };
  if (topic === "solar") {
    row.need = h >= 8 && h <= 18 ? 600 : 0;
    row.generated = Math.round((w.sun * value * 0.8) / 1000);
    row.used = Math.min(row.need, row.generated);
    row.unused = row.generated - row.used;
    row.a = row.need;
    row.b = row.need - row.used;
    row.flowA = row.a;
    row.flowB = row.b;
  } else if (topic === "water") {
    row.opening = prev.tank ?? 0;
    row.inflow = Math.round(w.rain * 100) * 8;
    row.capacity = value * 10;
    row.overflow = positive(row.opening + row.inflow - row.capacity);
    const collected = Math.min(row.capacity, row.opening + row.inflow);
    row.need = h === 8 || h === 18 ? 1200 : 0;
    row.draw = Math.min(row.need, collected);
    row.tank = collected - row.draw;
    row.a = row.need;
    row.b = row.need - row.draw;
    row.flowA = row.overflow;
    row.flowB = row.tank;
  } else if (topic === "courier") {
    row.arrivals = h >= 8 && h <= 17 ? 4 : 0;
    row.wet = w.rain >= 0.5;
    const open = h >= 8 && h <= 21;
    row.capacityA = open ? (row.wet ? 1 : 5) : 0;
    row.capacityB = row.capacityA + (open && row.wet ? value : 0);
    const beforeA = (prev.a || 0) + row.arrivals,
      beforeB = (prev.b || 0) + row.arrivals;
    row.dispatchedA = Math.min(beforeA, row.capacityA);
    row.dispatchedB = Math.min(beforeB, row.capacityB);
    row.a = beforeA - row.dispatchedA;
    row.b = beforeB - row.dispatchedB;
    row.flowA = row.a;
    row.flowB = row.b;
  } else if (topic === "cinema") {
    // Synthetic programming preferences, not an operational safety rule.
    row.suitable = w.sun <= 150 && w.rain < 0.2;
    row.slotA = h >= 16 && h < 20;
    row.slotB = h >= value && h < value + 4;
    row.a = Number(row.suitable && row.slotA);
    row.b = Number(row.suitable && row.slotB);
    row.flowA = row.slotA ? 1 : 0;
    row.flowB = row.slotB ? 1 : 0;
  } else throw RangeError("unknown_topic");
  return row;
}
export function summarize(topic, frames) {
  const sum = (k) => frames.reduce((n, r) => n + r[k], 0);
  const [a, b] = ["a", "b"].map((k) =>
    topic === "courier" ? Math.max(...frames.map((f) => f[k])) : sum(k),
  );
  const delta = topic === "cinema" ? b - a : a - b;
  return { a, b, delta };
}
const analyses = new Map();
export function series(id, topic, choice = 1) {
  if (!integer(choice, 2) || !types.includes(topic))
    throw RangeError("invalid_option");
  const key = [id, topic, choice].join("/");
  if (analyses.has(key)) return analyses.get(key);
  const city = cityOf(id),
    value = topics[topic][choice];
  let prev;
  const rows = dates.map((date, d) => {
    if (topic !== "water" || d % 14 === 0) prev = undefined;
    const frames = Array.from({ length: 24 }, (_, h) => {
      const out = frame(topic, value, weather(city, d, h), h, prev);
      prev = out;
      return out;
    });
    const stats = summarize(topic, frames);
    return { ...stats, frames, date, d, id, topic, choice, value };
  });
  const high = rows.reduce((best, x) => (x.delta > best.delta ? x : best)),
    low = rows.reduce((best, x) => (x.delta < best.delta ? x : best));
  const middle = rows
    .slice()
    .sort((a, b) => a.delta - b.delta || a.d - b.d)[27];
  const up = rows.filter((x) => x.delta > 0).length,
    down = rows.filter((x) => x.delta < 0).length;
  const summary = {
    rows,
    high,
    low,
    middle,
    up,
    down,
    tie: rows.length - up - down,
  };
  if (analyses.size >= 16) analyses.delete(analyses.keys().next().value);
  analyses.set(key, summary);
  return summary;
}
// Pick a point of interest for the replay. The day and outcome remain visible
// on both sides. This is retrospective, never a forecast for a future shift.
export function focusHour(row) {
  const score = (x) =>
    row.topic === "water"
      ? x.inflow
      : row.topic === "cinema"
        ? Number(x.a !== x.b) * 100 +
          (x.slotA || x.slotB ? 10 : 0) -
          Math.abs(19 - x.h) / 30
        : row.topic === "solar"
          ? x.used * 10 + x.sun
          : x.a * 100 + (x.a - x.b);
  const best = row.frames.reduce((a, x) => (score(x) > score(a) ? x : a));
  return score(best) > 0 ? best.h : 12;
}
export function parseSelection(search) {
  const q = new URLSearchParams(search);
  const id = cityById.has(q.get("city")) ? q.get("city") : "singapore";
  const topic = types.includes(q.get("topic")) ? q.get("topic") : "courier";
  const choice = ["0", "1", "2"].includes(q.get("plan"))
    ? Number(q.get("plan"))
    : 1;
  const stats = series(id, topic, choice);
  const d = dates.includes(q.get("date"))
    ? dates.indexOf(q.get("date"))
    : stats.high.d;
  const h = /^(?:[0-9]|1[0-9]|2[0-3])$/.test(q.get("hour") || "")
    ? Number(q.get("hour"))
    : focusHour(stats.rows[d]);
  const view = q.get("view") === "map" ? "map" : "scene";
  return { id, topic, choice, d, h, view };
}
