import { edge, places, step } from "./festival-places.js";
import { cells } from "./festival-heights.js";
export { edge, places, step };
export const width = edge - 1,
  mid = width / 2;
export const names = Object.keys(places);
export const seats = ["A", "B", "C"];
const memory = new Map();
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const metres = (a, b) => step * Math.hypot(a[0] - b[0], a[1] - b[1]);
export const count = (mask) => {
  let bits = mask,
    total = 0;
  while (bits > 0) {
    bits &= bits - 1;
    total++;
  }
  return total;
};
export const lights = 7;
export const full = (1 << lights) - 1;
export const has = (mask, n) => !!(mask & (1 << n));
export const digits = (mask) =>
  Array.from({ length: lights }, (_, i) => i).filter((i) => has(mask, i));
export function surface(city) {
  if (!names.includes(city)) throw RangeError("city");
  if (memory.has(city)) return memory.get(city);
  const site = places[city],
    bytes = atob(cells[city]);
  if (bytes.length !== edge * edge * 2) throw Error("terrain extent");
  const data = Uint8Array.from(bytes, (c) => c.charCodeAt(0));
  const view = new DataView(data.buffer),
    values = Int16Array.from({ length: edge * edge }, (_, i) =>
      view.getInt16(i * 2, true),
    );
  function sample(x, y) {
    return values[y * edge + x];
  }
  // Each cell is split along its NE to SW diagonal, just like the renderer.
  function z(x, y) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      y < 0 ||
      x > width ||
      y > width
    )
      throw RangeError("terrain coordinate");
    const i = Math.min(width - 1, Math.floor(x)),
      j = Math.min(width - 1, Math.floor(y));
    const u = x - i,
      v = y - j;
    const b = sample(i + 1, j),
      c = sample(i, j + 1);
    return u + v <= 1
      ? (1 - u - v) * sample(i, j) + u * b + v * c
      : (1 - v) * b + (1 - u) * c + (u + v - 1) * sample(i + 1, j + 1);
  }
  function coordinate(point) {
    const [lon, lat] = site.xy;
    const k = (step * 180) / (Math.PI * 6371008.8);
    return [
      lon + ((point[0] - mid) * k) / Math.cos((lat * Math.PI) / 180),
      lat - (point[1] - mid) * k,
    ];
  }
  function valid(point) {
    return (
      Array.isArray(point) &&
      point.length === 2 &&
      point.every((x) => Number.isInteger(x) && x >= 0 && x <= width)
    );
  }
  function local(point) {
    if (!valid(point) || point.some((a) => a < 1 || a >= width)) return null;
    const [x, y] = point;
    const samples = [
      sample(x, y),
      sample(x, y - 1),
      sample(x + 1, y),
      sample(x, y + 1),
      sample(x - 1, y),
    ];
    const low = Math.min(...samples),
      high = Math.max(...samples);
    // A simple placement rule for this fictional event. No land-use data is inferred.
    if (low < 3) return null;
    return { z: samples[0], relief: high - low };
  }
  const item = { site, values, z, sample, valid, coordinate, local };
  memory.set(city, item);
  return item;
}
// A straight segment can change triangles only at integer x, y or x+y.
// Between pairs of crossings both the line and the surface are affine.
export function stops(a, b) {
  const nodes = [0, 1];
  function cross(first, last) {
    if (first === last) return;
    for (
      let u = Math.floor(Math.min(first, last)) + 1;
      u < Math.max(first, last);
      u++
    )
      nodes.push((u - first) / (last - first));
  }
  cross(a[0], b[0]);
  cross(a[1], b[1]);
  cross(a[0] + a[1], b[0] + b[1]);
  nodes.sort((m, n) => m - n);
  return nodes.filter((t, i) => i === 0 || t - nodes[i - 1] > 1e-10);
}
export const eyeLevel = 4;
export function segment(land, from, to, eye = eyeLevel) {
  if (
    !land.valid(from) ||
    !land.valid(to) ||
    !Number.isFinite(eye) ||
    eye <= 0 ||
    metres(from, to) < step
  )
    throw RangeError("ray");
  const [u, v] = from,
    dx = to[0] - u,
    dy = to[1] - v;
  const source = land.sample(u, v) + eye,
    target = land.sample(...to);
  let min = 0,
    block = null;
  const profile = stops(from, to).map((t) => {
    const x = clamp(u + t * dx, 0, width),
      y = clamp(v + t * dy, 0, width),
      z = land.z(x, y);
    const line = source * (1 - t) + target * t;
    const needed = t > 0 ? (z - line) / t : 0;
    const sample = { x, y, t, z, line, needed };
    if (needed > min + 1e-8) {
      min = needed;
      block = sample;
    }
    return sample;
  });
  // Count grazing as hidden and use the next whole metre.
  const threshold = Math.floor(min + 1e-7) + 1;
  return {
    source,
    target,
    eye,
    from,
    to,
    profile,
    minimum: threshold,
    block,
    distance: metres(from, to),
  };
}
export function state(ray, height) {
  if (!Number.isInteger(height) || height < 1 || height > 1000)
    throw RangeError("height");
  let shade = Infinity,
    peak = null;
  for (const p of ray.profile) {
    if (p.t === 0 || p.t === 1) continue;
    const room = p.line + p.t * height - p.z;
    if (room < shade) {
      shade = room;
      peak = p;
    }
  }
  const visible = height >= ray.minimum;
  return {
    ray,
    height,
    visible,
    margin: peak && shade,
    peak,
    shortfall: Math.max(0, ray.minimum - height),
  };
}
export function needed(rays) {
  return Math.max(...rays.map((z) => z.minimum));
}
export function mask(rays, height) {
  return rays.reduce(
    (bits, r, i) => bits + (height >= r.minimum ? 1 << i : 0),
    0,
  );
}
export function firstHit(probe) {
  if (probe.visible) return null;
  const { profile } = probe.ray;
  for (let i = 1; i < profile.length; i++) {
    const p = profile[i],
      v = p.line + p.t * probe.height - p.z;
    if (v > 1e-7) continue;
    const a = profile[i - 1],
      u = a.line + a.t * probe.height - a.z;
    const k = clamp(u / (u - v), 0, 1);
    return {
      x: a.x + (p.x - a.x) * k,
      y: a.y + (p.y - a.y) * k,
      t: a.t + (p.t - a.t) * k,
      z: a.z + (p.z - a.z) * k,
    };
  }
  return null;
}
