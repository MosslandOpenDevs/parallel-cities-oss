import { counts } from "./world-counts.js";
import { parisCounts } from "./world-paris.js";

// The data modules stay independent. The simulations below use only one city
// at a time. A counter reading is a passage, never a person identifier.
export const plans = Object.freeze({
  taipei: [11, 14, 17],
  seattle: [120, 240, 360],
  paris: [10, 12, 17],
  newyork: [8, 16, 19],
  buenosaires: [1, 15, 30],
  mexico: [7, 12, 17],
  zurich: [40, 70, 100],
  dublin: [20, 35, 65],
  singapore: [1, 3, 6],
});
export const ids = Object.keys(plans);
export function source(id) {
  if (!ids.includes(id)) throw RangeError("unknown_city");
  return id === "paris" ? parisCounts : counts[id];
}
export function sampleDays(id) {
  return Object.keys(source(id));
}
const scalar = (x) => Math.max(0, x);
const sum = (frames, k) => frames.reduce((v, f) => v + f[k], 0);
export const two = (n) => String(n).padStart(2, "0");
function stock(before, outs, ins, reset) {
  // Hourly net movement only. There is no within-hour trip ordering here.
  const start = reset ? 30 : before,
    net = start + ins - outs;
  const lost = scalar(-net),
    full = scalar(net - 60),
    after = net + lost - full;
  return {
    start,
    moved: start - before,
    lost,
    full,
    after,
    missed: lost + full,
  };
}
function calculate(id, value, raw, i, f, prev) {
  const x = f.x,
    y = f.y;
  if (id === "seattle") {
    const settled = prev && prev.x + prev.y > 0;
    const share = settled ? prev.x / (prev.x + prev.y) : 0.5;
    const slots = Math.round(share * value);
    f.capA = [value / 2, value / 2];
    f.capB = [slots, value - slots];
    f.a = scalar(x - f.capA[0]) + scalar(y - f.capA[1]);
    f.b = scalar(x - f.capB[0]) + scalar(y - f.capB[1]);
  } else if (id === "paris") {
    // Sum two directions at each site. Windows last two labelled hours.
    f.x = x + y;
    f.y = raw[i][2] + raw[i][3];
    const first = i === 8 || i === 9;
    f.workA = [first, first];
    f.workB = [first, i === value || i === value + 1];
    f.a = first ? f.x + f.y : 0;
    f.b = (first ? f.x : 0) + (f.workB[1] ? f.y : 0);
  } else if (id === "newyork") {
    // Same number of staff-hours, different reinforcement window.
    f.capA = [0, 0];
    f.capB = [0, 0];
    for (const [k, start] of [
      ["A", 12],
      ["B", value],
    ]) {
      const staffed = i >= start && i < start + 4;
      f["cap" + k] = [6000 + (staffed ? 2000 : 0), 6000 + (staffed ? 2000 : 0)];
      f[k.toLowerCase()] =
        scalar(x - f["cap" + k][0]) + scalar(y - f["cap" + k][1]);
    }
  } else if (id === "dublin") {
    const open = i >= 11 && i < 20;
    const wanted = open ? [Math.floor(x / 20), Math.floor(y / 20)] : [0, 0];
    f.wanted = wanted;
    for (const [k, pct] of [
      ["A", 50],
      ["B", value],
    ]) {
      const old = prev ? prev["left" + k] : [7 * pct, 700 - 7 * pct];
      const left = old.map((v, n) => scalar(v - wanted[n]));
      f["left" + k] = left;
      f[k.toLowerCase()] =
        wanted[0] + wanted[1] - (old[0] + old[1] - left[0] - left[1]);
    }
  } else if (id === "mexico") {
    f.stockA = stock(prev?.stockA.after ?? 30, x, y, false);
    f.stockB = stock(prev?.stockB.after ?? 30, x, y, i === value);
    f.a = f.stockA.missed;
    f.b = f.stockB.missed;
  } else if (id === "zurich") {
    const first = i - (i % 4);
    const hourVolume = raw
      .slice(first, first + 4)
      .reduce((sum, [inbound, outbound]) => sum + inbound + outbound, 0);
    f.actual = x + y;
    f.smoothed = hourVolume / 4;
    // Fractional passages are retained to preserve exact per-hour totals.
    f.a = scalar(f.smoothed - value);
    f.b = scalar(f.actual - value);
  } else if (id === "buenosaires") {
    for (const k of ["A", "B"]) {
      const old = prev ? prev["queue" + k] : [0, 0];
      const spent = prev ? prev["used" + k] : [0, 0];
      const add = old.map((q, j) =>
        k === "A" ? f.hour === 17 : q >= value && spent[j] < 4,
      );
      f["used" + k] = spent.map((n, j) => n + Number(add[j]));
      f["cap" + k] = add.map((on) => (on ? 75 : 45));
      f["queue" + k] = old.map((q, j) =>
        scalar(q + [x, y][j] - f["cap" + k][j]),
      );
      f[k.toLowerCase()] = f["queue" + k][0] + f["queue" + k][1];
    }
  } else if (id === "taipei") {
    // Only the published time bins are represented. 02–04 are absent, not zeros.
    [f.hour, f.x, f.y] = raw[i];
    f.label = two(f.hour) + ":00";
    f.showA = 0;
    f.showB = f.hour >= value ? 1 : 0;
    f.a = f.y;
    f.b = f.showB === 1 ? f.x : f.y;
  } else if (id === "singapore") {
    const latest = Math.floor(i / value) * value;
    f.stamp = raw[i][0];
    f.label = f.stamp.slice(11, 19);
    f.hour = Number(f.label.slice(0, 2));
    f.x = raw[i][1];
    f.y = null;
    f.lastA = 0;
    f.lastB = latest;
    f.firstLabel = raw[0][0].slice(11, 19);
    f.previousLabel = raw[latest][0].slice(11, 19);
    f.showA = raw[0][1];
    f.showB = raw[latest][1];
    f.a = Math.abs(f.x - f.showA);
    f.b = Math.abs(f.x - f.showB);
  }
  f.delta = id === "zurich" ? f.b - f.a : f.a - f.b;
  return f;
}
const memo = new Map();
export function run(id, date, index = 1) {
  if (!Number.isInteger(index) || index < 0 || index > 2)
    throw RangeError("unknown_plan");
  const src = source(id);
  if (typeof date !== "string" || !Object.hasOwn(src, date))
    throw RangeError("unknown_date");
  const key = `${id}/${date}/${index}`;
  if (memo.has(key)) return memo.get(key);
  const value = plans[id][index],
    raw = src[date],
    frames = [];
  for (let i = 0; i < raw.length; i++) {
    const minutes =
      id === "buenosaires" ? 15 * 60 + i * 15 : i * (id === "zurich" ? 15 : 60);
    const hour = Math.floor(minutes / 60);
    const f = {
      i,
      hour,
      label: two(hour) + ":" + two(minutes % 60),
      x: raw[i][0],
      y: raw[i][1],
    };
    frames.push(calculate(id, value, raw, i, f, frames[i - 1]));
  }
  const totalA = sum(frames, "a"),
    totalB = sum(frames, "b"),
    peak = (k) => Math.max(...frames.map((v) => v[k]));
  const score = (k, total) =>
    ["paris", "buenosaires"].includes(id)
      ? peak(k)
      : id === "singapore"
        ? total / frames.length
        : total;
  const a = score("a", totalA),
    b = score("b", totalB);
  const delta = id === "zurich" ? b - a : a - b;
  // Start at an explanatory point without implying a real-time prediction.
  const weight = (f) =>
    ["paris", "buenosaires"].includes(id)
      ? Math.max(f.a, f.b)
      : Math.abs(f.delta) * 10 + Math.max(f.a, f.b);
  const focus = frames.reduce((best, f) =>
    weight(f) > weight(best) ? f : best,
  );
  const point =
    weight(focus) > 0
      ? focus.i
      : frames.reduce((a, f) => (a.x + a.y >= f.x + f.y ? a : f)).i;
  const result = {
    id,
    topic: "counts",
    date,
    index,
    value,
    frames,
    point,
    totalA,
    totalB,
    a,
    b,
    delta,
  };
  memo.set(key, result);
  return result;
}
export function summary(id, index = 1) {
  const rows = sampleDays(id).map((date) => run(id, date, index));
  const byDiff = rows
    .slice()
    .sort((a, b) => a.delta - b.delta || a.date.localeCompare(b.date));
  const up = rows.filter((r) => r.delta > 0).length;
  const down = rows.filter((r) => r.delta < 0).length;
  return {
    rows,
    high: byDiff.at(-1),
    low: byDiff[0],
    mid: byDiff[Math.floor((rows.length - 1) / 2)],
    up,
    down,
    tie: rows.length - up - down,
  };
}
export function initial(search) {
  const params = new URLSearchParams(search);
  const id = ids.includes(params.get("city")) ? params.get("city") : "seattle";
  const index = ["0", "1", "2"].includes(params.get("plan"))
    ? Number(params.get("plan"))
    : 1;
  const { high } = summary(id, index);
  const date = sampleDays(id).includes(params.get("date"))
    ? params.get("date")
    : high.date;
  const row = run(id, date, index);
  const p = params.get("step");
  const point =
    /^(?:[0-9]|[1-9][0-9])$/.test(p) && Number(p) < row.frames.length
      ? Number(p)
      : row.point;
  const view = params.get("view") === "flat" ? "flat" : "scene";
  const plan = params.get("show") === "a" ? "a" : "b";
  return { id, index, date, point, view, plan };
}
// Preserve UTC offsets and full seconds for the two taxi observation series.
export function tableRows(row) {
  const fields = Object.keys(row.frames[0]).flatMap((k) =>
    Array.isArray(row.frames[0][k])
      ? row.frames[0][k].map((_, i) => [k, i])
      : typeof row.frames[0][k] === "object" && row.frames[0][k] !== null
        ? Object.keys(row.frames[0][k]).map((s) => [k, s])
        : [[k]],
  );
  const headers = [
    "city",
    "date",
    "scenario_parameter",
    ...fields.map((path) => path.join("_")),
  ];
  const body = row.frames.map((f) => [
    row.id,
    row.date,
    row.value,
    ...fields.map((path) => path.reduce((v, k) => v[k], f)),
  ]);
  return [headers, ...body];
}
