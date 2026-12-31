import { locations } from "./observatory-cities.js";
import { channels } from "./observatory-data.js";
export { locations };
export const cities = Object.keys(locations);
export const period = 29 * 24,
  span = 8,
  days = 29;
export const tags = ["records", "reach", "pair"];
export const price = "0.100";
export const amount = (n) => (n / 10).toFixed(3);
export const active = (code) => code === "1" || code === "2" || code === "3";
export const includes = (mask, index) => !!(mask & (1 << index));
export const bits = (n) => {
  let r = 0;
  for (; n; n &= n - 1) r++;
  return r;
};
export const dayText = (day) => "2024-02-" + String(day + 1).padStart(2, "0");
export const clock = (h) => String(h).padStart(2, "0") + ":00";
export const stamp = (t) => dayText(Math.floor(t / 24)) + " " + clock(t % 24);
export const slotTitle = (i) =>
  String.fromCharCode(65 + Math.floor(i / 3)) +
  " · " +
  clock((i % 3) * span) +
  "–" +
  clock((i % 3) * span + span);
const chosen = (mask, block) =>
  Number(includes(mask, block)) +
  2 * includes(mask, 3 + block) +
  4 * includes(mask, 6 + block);
const profile = (k) =>
  ({
    records: ["records", "reach", "pair"],
    reach: ["reach", "pair", "records"],
    pair: ["pair", "reach", "records"],
  })[k];
// A tie on quantity favours the wider coverage, so differences are not a
// side effect of breaking ties against the recommendation being compared.
export function order(a, b, metric) {
  for (const key of profile(metric))
    if (a[key] !== b[key]) return b[key] - a[key];
  return a.maxPacks - b.maxPacks || a.mask - b.mask;
}
const index = new Map();
function series(id) {
  if (index.has(id)) return index.get(id);
  const area = locations[id],
    source = channels[id];
  const size = source.length * 3,
    all = (1 << size) - 1;
  const hist = Array.from({ length: 3 }, () => Array(8).fill(0));
  const samples = Array.from({ length: period }, (_, n) => {
    let code = 0;
    source.forEach((s, i) => {
      if (active(s.flags[n])) code |= 1 << i;
    });
    const block = Math.floor((n % 24) / span);
    hist[block][code]++;
    return { code, block };
  });
  const cards = source.flatMap((stream, i) =>
    hist.map((h, block) => {
      const count = h.reduce((a, n, k) => a + (includes(k, i) ? n : 0), 0);
      return { slot: i * 3 + block, i, key: stream.point, block, count };
    }),
  );
  const eligible = cards.reduce((v, s) => (s.count ? v | (1 << s.slot) : v), 0);
  const configs = Array.from({ length: all + 1 }, (_, mask) => {
    let reach = 0,
      pair = 0,
      records = 0;
    for (let g = 0; g < 3; g++) {
      const coverage = chosen(mask, g);
      for (let s = 1; s < 8; s++) {
        const weight = hist[g][s],
          contributors = bits(s & coverage);
        records += weight * contributors;
        if (contributors > 0) reach += weight;
        if (contributors >= 2) pair += weight;
      }
    }
    const byPoint = source.map((_, i) => bits((mask >> (i * 3)) & 7));
    const count = bits(mask);
    return {
      mask,
      records,
      reach,
      pair,
      gaps: period - reach,
      byPoint,
      count,
      maxPacks: Math.max(...byPoint),
      cost: amount(count),
    };
  });
  const choices = Array.from({ length: bits(eligible) + 1 }, (_, n) => {
    const candidates = configs.filter(
      (r) => r.count === n && !(r.mask & ~eligible),
    );
    const winners = Object.fromEntries(
      tags.map((k) => [k, [...candidates].sort((a, b) => order(a, b, k))[0]]),
    );
    const raw = candidates.filter((r) => r.records === winners.records.records);
    const tie = {
      n: raw.length,
      min: Math.min(...raw.map((s) => s.reach)),
      max: Math.max(...raw.map((s) => s.reach)),
    };
    return { ...winners, tie, n: candidates.length };
  });
  const data = {
    id,
    area,
    source,
    hist,
    cards,
    samples,
    configs,
    choices,
    eligible,
    capacity: bits(eligible),
    full: configs[all],
  };
  index.set(id, data);
  return data;
}
const integral = (x, d, min, max) => {
  const i =
    typeof x === "number"
      ? x
      : typeof x === "string" && /^(0|[1-9]\d{0,3})$/.test(x)
        ? Number(x)
        : NaN;
  return Number.isSafeInteger(i) && i >= min && i <= max ? i : d;
};
export function settings(x = {}) {
  const city = cities.includes(x.city) ? x.city : "bilbao";
  const table = series(city);
  const n = integral(x.n, 3, 1, table.capacity);
  const target = tags.includes(x.target) ? x.target : "records";
  const mask = integral(x.mask, null, 0, table.configs.length - 1);
  const manual =
    x.target === "manual" &&
    mask !== null &&
    bits(mask) <= n &&
    !(mask & ~table.eligible);
  return {
    city,
    n,
    target: manual ? "manual" : target,
    mask: manual ? mask : table.choices[n][target].mask,
  };
}
const same = (a, b) =>
  a.records === b.records && a.reach === b.reach && a.pair === b.pair;
export function summary(input = {}) {
  const config = settings(input),
    t = series(config.city);
  const r = t.configs[config.mask],
    options = t.choices[config.n];
  const missed = t.full.reach - r.reach;
  const base = options.records;
  const spread = options.reach;
  const two = options.pair;
  return {
    config,
    options,
    area: t.area,
    cards: t.cards,
    source: t.source,
    eligible: t.eligible,
    capacity: t.capacity,
    full: t.full,
    r,
    missed,
    gain: spread.reach - base.reach,
    loss: base.records - spread.records,
    double: two.pair - spread.pair,
    trade: spread.reach - two.reach,
    identical: same(base, spread) && same(two, spread),
  };
}
export function compare(input = {}) {
  const s = summary(input),
    t = series(s.config.city);
  const frames = t.samples.map(({ code, block }, n) => {
    const net = chosen(s.r.mask, block);
    const reference = chosen(s.options.records.mask, block);
    const alternative = chosen(s.options.reach.mask, block);
    const paired = chosen(s.options.pair.mask, block);
    const covered = bits(net & code);
    const providers = t.source.map((row, i) => {
      const flag = row.flags[n];
      return {
        i,
        slot: i * 3 + block,
        flag,
        active: includes(code, i),
        chosen: includes(net, i),
        value: row.values[n],
      };
    });
    return {
      n,
      block,
      providers,
      incoming: bits(code),
      covered,
      day: Math.floor(n / 24),
      hour: n % 24,
      raw: bits(reference & code),
      spread: bits(alternative & code),
      both: bits(paired & code),
    };
  });
  const calendar = Array.from({ length: days }, (_, d) => {
    const slots = frames.slice(24 * d, 24 * d + 24);
    const count = (p) => slots.filter(p).length;
    return {
      day: d,
      reach: count((f) => f.covered),
      pair: count((f) => f.covered >= 2),
      records: slots.reduce((sum, f) => sum + f.covered, 0),
      missing: count((f) => !f.incoming),
      skipped: count((f) => !f.covered && f.incoming),
      gain: count((f) => f.spread && !f.raw),
      loss: count((f) => f.raw && !f.spread),
      more: count((f) => f.both >= 2 && f.spread < 2),
    };
  });
  const first =
    frames.find((f) => f.spread && !f.raw) ??
    frames.find((f) => f.both >= 2 && f.spread < 2) ??
    frames.find((f) => !f.incoming) ??
    frames.find((f) => f.incoming < t.source.length) ??
    frames[10];
  return { ...s, calendar, frames, first: first.n };
}
export function swap(input = {}) {
  const s = summary(input);
  const { configs } = series(s.config.city),
    mask = s.r.mask;
  const n = bits(mask),
    candidates = [];
  for (const card of s.cards) {
    if (!card.count || includes(mask, card.slot)) continue;
    const plus = mask | (1 << card.slot);
    if (n < s.config.n)
      candidates.push({ add: card.slot, drop: -1, to: configs[plus] });
    else
      for (const k of s.cards)
        if (includes(mask, k.slot))
          candidates.push({
            add: card.slot,
            drop: k.slot,
            to: configs[plus ^ (1 << k.slot)],
          });
  }
  candidates.sort((a, b) => order(a.to, b.to, "reach"));
  const best = candidates[0];
  if (!best || best.to.reach <= s.r.reach) return null;
  return { ...best, delta: best.to.reach - s.r.reach };
}
export function atlas(n = 3) {
  return cities.map((city) => summary({ city, n }));
}
export function seriesCSV(input = {}) {
  const m = compare(input);
  const header = [
    "city",
    "fixed_utc_plus_01",
    "packs",
    "mode",
    "mask",
    "fee_max_moc_sim",
    "available",
    "included",
    ...m.source.flatMap((_, i) =>
      ["point", "flag", "no2_ug_m3", "ordered"].map(
        (k) => k + "_" + String.fromCharCode(97 + i),
      ),
    ),
  ];
  const rows = m.frames.map((f) => [
    m.area.id,
    stamp(f.n),
    m.config.n,
    m.config.target,
    m.r.mask,
    m.r.cost,
    f.incoming,
    f.covered,
    ...f.providers.flatMap((p, i) => [
      m.source[i].point,
      p.flag,
      p.value ?? "",
      Number(p.chosen),
    ]),
  ]);
  return [header, ...rows].map((r) => r.join(",")).join("\r\n") + "\r\n";
}
