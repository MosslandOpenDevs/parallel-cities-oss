import { prepare, simulateRush } from "./rush-model.js";

// A relative index only. Building parts can overlap.
export function mass(rows) {
  return rows.reduce((total, [roof, base, , p]) => {
    let twiceArea = 0;
    for (let j = 0; j < p.length; j += 2) {
      const k = (j + 2) % p.length;
      twiceArea += p[j] * p[k + 1] - p[k] * p[j + 1];
    }
    return total + Math.abs(twiceArea) * (roof - base) / 2;
  }, 0);
}

export function scaleTrips(drivers, nodes, {x, z, radius}, factor) {
  const local = drivers.filter(p => {
    const [a, b] = nodes[p.end];
    return Math.hypot(a-x, b-z) <= radius;
  });
  // Spread removals over the departure cohorts, keeping the retained order.
  const target = Math.round(local.length * factor);
  const keep = new Set();
  for (let i = 0; i < Math.min(target, local.length); i++)
    keep.add(local[Math.floor((i+.5)*local.length/Math.min(target, local.length))]);
  const area = new Set(local);
  const result = drivers.filter(p => !area.has(p) || keep.has(p));
  const extra = target - local.length;
  for (let i = 0; i < extra; i++) {
    const p = local[Math.floor((i+.5)*local.length/extra)];
    result.push({...p, depart:p.depart + 1 + (p.id*17 % 29)});
  }
  return {original:local.length, target, drivers:result.map((p,i)=>({...p,id:i+1}))};
}

export function simulateArea(nodes, district) {
  const drivers = prepare(nodes);
  const cache = new Map();
  function run(list, closed) {
    const result = simulateRush(list, closed);
    const bridges = Array.from({length:4},()=>({count:0, delay:0}));
    for (const r of result.runs) bridges[r.path.k].count++;
    for (const w of result.waits)
      if (w.bridge >= 0) bridges[w.bridge].delay += w.end - w.start;
    return {vehicles:list.length, wait:result.wait, peak:Math.max(...result.series), bridges};
  }
  return (ratio, sensitivity, closed) => {
    const raw = 1 + (ratio - 1)*sensitivity;
    const factor = Math.min(2, Math.max(0,raw));
    const scaled = scaleTrips(drivers,nodes,district,factor);
    if (!cache.has(closed)) cache.set(closed,run(drivers,closed));
    const base = cache.get(closed);
    const changed = scaled.target === scaled.original ? base : run(scaled.drivers,closed);
    return {ratio, factor, capped:factor !== raw, original:scaled.original,
      target:scaled.target, base, changed, sensitivity, closed};
  };
}
