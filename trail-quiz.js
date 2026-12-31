import { places, atlas, bearing, metres } from "./trail-model.js";
import { cards } from "./trail-stories.js";
// Stable order and IDs let a local link restore an album. Each character
// belongs to one card. 0 = new, 1 = found, 2 = found with help, 3 = tried.
export const chapters = [
  ["kyoto", "doha", "saigon", "samarkand"],
  ["edinburgh", "newdelhi", "sanfrancisco", "dunedin"],
  ["madrid", "vienna", "chicago", "valparaiso"],
  ["quebec", "cartagena", "alexandria", "cuenca"],
  ["kualalumpur", "salvador", "perth", "brisbane"],
  ["budapest", "washington", "johannesburg", "marrakesh"],
];
export const lineup = chapters.flat();
export const defaultCity = lineup[0];
const order = [
  1, 0, 2, 1, 2, 2, 1, 0, 0, 1, 2, 0, 2, 1, 0, 2, 0, 2, 1, 0, 1, 2, 0, 1,
];
export const letters = ["A", "B", "C"];
const questions = new Map();
const rad = Math.PI / 180;
const distinct = (u, v) => Math.hypot(u.x - v.x, u.y - v.y);
const origin = { x: 0, y: 0 };
export function puzzle(id) {
  if (!lineup.includes(id)) throw new RangeError("city");
  if (questions.has(id)) return questions.get(id);
  const city = places[id],
    story = cards[id],
    index = lineup.indexOf(id);
  const start = city.sites[0];
  const targets = city.sites.slice(1).map((site, k) => {
    const angle = bearing(start.xy, site.xy);
    const length = metres(start.xy, site.xy);
    return {
      site,
      n: k + 1,
      angle,
      octant: Math.round(angle / 45) % 8,
      length,
      x: length * Math.sin(angle * rad),
      y: -length * Math.cos(angle * rad),
    };
  });
  const goal = targets[story.place - 1];
  // Choose three plausible options. Prefer contrasting bearings and well
  // separated dots, avoiding too-short baselines and ambiguous rounded clues.
  let pair,
    top = -Infinity;
  for (const a of targets)
    for (const b of targets) {
      if (a.n >= b.n || a === goal || b === goal) continue;
      const set = [goal, a, b];
      if (new Set(set.map((v) => v.octant + "-" + v.length)).size < 3) continue;
      const max = Math.max(...set.map((v) => v.length));
      const nearest = Math.min(
        ...set.map((v) => distinct(v, origin)),
        distinct(goal, a),
        distinct(goal, b),
        distinct(a, b),
      );
      const score =
        nearest / max + 0.14 * new Set(set.map((v) => v.octant)).size;
      if (score > top) {
        pair = [a, b];
        top = score;
      }
    }
  if (!pair) throw new RangeError("choices");
  if (index % 2) pair.reverse();
  const result = [...pair];
  result.splice(order[index], 0, goal);
  const m = atlas(id);
  const allowance = Math.max(m.exact[2], m.pinCost[story.place - 1]);
  const out = {
    city,
    id,
    story,
    goal,
    index,
    start,
    chapter: Math.floor(index / 4),
    choices: result,
    answer: order[index],
    allowance,
  };
  questions.set(id, out);
  return out;
}
export function clean(input = {}) {
  const city = lineup.includes(input.city) ? input.city : defaultCity;
  const index = lineup.indexOf(city);
  const album =
    typeof input.album === "string" && /^[0-3]{24}$/.test(input.album)
      ? input.album
      : "0".repeat(24);
  const found = /[12]/.test(album[index]);
  const map = input.clue === "map";
  const wrong = found
    ? []
    : letters.filter(
        (s, n) =>
          n !== puzzle(city).answer && String(input.tried || "").includes(s),
      );
  const helped =
    !found &&
    (map || input.help === "1" || album[index] === "3" || wrong.length > 0);
  return { city, index, album, found, map, wrong, helped };
}
export function query(s) {
  return {
    city: s.city,
    album: s.album,
    clue: s.map ? "map" : "model",
    tried: s.wrong.join(""),
    help: s.helped ? "1" : "0",
  };
}
function mark(s, value) {
  return s.album.slice(0, s.index) + value + s.album.slice(s.index + 1);
}
export function tally(s) {
  const solved = [...s.album].map((x) => x === "1" || x === "2");
  const byCourse = chapters.map(
    (row) => row.filter((id) => solved[lineup.indexOf(id)]).length,
  );
  const found = byCourse.reduce((a, b) => a + b, 0);
  return {
    solved,
    byCourse,
    found,
    first: [...s.album].filter((x) => x === "1").length,
    complete: found === lineup.length,
  };
}
export function visit(s, city) {
  if (s.city === city || !lineup.includes(city)) return s;
  return clean({ city, album: s.album });
}
export function nextCity(s) {
  const { solved } = tally(s);
  for (let i = 1; i <= lineup.length; i++) {
    const k = (s.index + i) % lineup.length;
    if (!solved[k]) return lineup[k];
  }
  return null;
}
export function view(s, map) {
  return clean({
    ...query(s),
    clue: map ? "map" : "model",
    album: map && !s.found ? mark(s, "3") : s.album,
  });
}
export function choose(s, n) {
  if (
    s.found ||
    !Number.isInteger(n) ||
    n < 0 ||
    n >= 3 ||
    s.wrong.includes(letters[n])
  )
    return s;
  const yes = puzzle(s.city).answer === n;
  return clean({
    ...query(s),
    album: mark(s, yes ? (s.helped ? "2" : "1") : "3"),
    tried: s.wrong.join("") + letters[n],
    clue: yes ? "model" : "map",
  });
}
// North-up diagram sized to the available width. Fitting a clipped area
// around four points leaves room for touch markers and a compass.
export function mapPoints(q, w, h) {
  const base = [origin, ...q.choices];
  const xs = base.map((p) => p.x),
    ys = base.map((p) => p.y);
  const dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys);
  const scale = Math.min((w - 98) / dx, (h - 78) / dy);
  return base.map((p) => [
    w / 2 - 7 + (p.x - Math.min(...xs) - dx / 2) * scale,
    h / 2 - 4 + (p.y - Math.min(...ys) - dy / 2) * scale,
  ]);
}
