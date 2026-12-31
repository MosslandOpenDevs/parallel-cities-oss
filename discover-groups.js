// Work in display pixels. Counts refer only to the visible projection,
// never to a geographical radius or to a common administrative area.
export function groupPins(points, active, radius) {
  if (!Number.isFinite(radius) || radius <= 0) throw RangeError("map radius");
  const squared = radius * radius;
  const dist = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const centers = [];
  const focus = points.find((p) => p.id === active);
  if (focus) centers.push({ ...focus, members: [focus.id] });
  // Choose anchors from the actual points in catalogue order. Keeping
  // the selected point as an anchor avoids snapping the map to a centroid.
  const other = [];
  for (const p of points) {
    if (p === focus) continue;
    if (centers.some((k) => dist(p, k) < squared)) other.push(p);
    else centers.push({ ...p, members: [p.id] });
  }
  for (const p of other) {
    let closest,
      nearest = Infinity;
    for (const c of centers) {
      const d = dist(p, c);
      if (d < nearest) {
        nearest = d;
        closest = c;
      }
    }
    closest.members.push(p.id);
  }
  return centers;
}

export function hit(pins, x, y, touch) {
  let best = null,
    score = touch ? 24 : 15;
  for (const p of pins) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < score) {
      best = p;
      score = d;
    }
  }
  return best;
}
