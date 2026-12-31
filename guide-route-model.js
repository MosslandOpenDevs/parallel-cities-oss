import { gallery, sample } from "./guide-model.js";

// Each stop reads the same two experiments as the library. The alternatives
// are compared in raw units, before any localization or rounding for display.
const routes = [
  [
    "start",
    "counts-paris streets-nairobi cart-melbourne water-rome solar-dubai courier-bangkok",
  ],
  [
    "rush",
    "counts-taipei counts-buenosaires counts-singapore counts-zurich counts-seattle counts-newyork",
  ],
  [
    "locker",
    "streets-yaounde streets-addis streets-tokyo streets-london streets-paris streets-newyork",
  ],
  [
    "shifts",
    "counts-mexico counts-dublin streets-dubai courier-hongkong courier-osaka cinema-jakarta",
  ],
  [
    "parcels",
    "courier-dublin courier-buenosaires courier-paris courier-seattle courier-capetown courier-auckland",
  ],
  [
    "sun",
    "solar-toronto solar-amsterdam solar-saopaulo solar-sydney solar-zurich solar-mexico",
  ],
  [
    "tanks",
    "water-mumbai water-cairo water-london water-taipei water-bogota water-lagos",
  ],
  [
    "film",
    "cinema-berlin cinema-santiago cinema-newyork cinema-istanbul cinema-losangeles cinema-singapore",
  ],
  [
    "remix",
    "solar-tokyo water-vancouver cinema-nairobi solar-rio water-lima cinema-melbourne",
  ],
];
export const courses = routes.map(([key, list]) => ({
  key,
  stories: list.split(" ").map((k) => gallery.find((g) => g.key === k)),
}));
export const routeOf = (s) => courses.find((x) => x.stories.includes(s));
export function readRoute(q) {
  const route = courses.find((x) => x.key === q.get("trip"));
  if (!route) return null;
  const match = route.stories.find((s) => s.key === q.get("story"));
  const answers = /^[abc-]{6}$/.test(q.get("picks") || "")
    ? q.get("picks")
    : "------";
  const choices = route.stories.map((_, i) => "abc".indexOf(answers[i]));
  return { route, story: match ?? route.stories[0], choices };
}
export function record(choices) {
  if (choices.length !== 6 || !choices.every((x) => [-1, 0, 1, 2].includes(x)))
    throw new RangeError("route_choices");
  return choices.map((x) => "abc"[x] ?? "-").join("");
}
const second = new Set([
  "counts-buenosaires",
  "counts-mexico",
  "counts-dublin",
  "cinema-jakarta",
  "cinema-newyork",
  "cinema-istanbul",
  "cinema-singapore",
  "cinema-melbourne",
]);
export function task(story, models = [sample(story, 0), sample(story, 1)]) {
  const { kind, id, key } = story;
  let side = Number(second.has(key)),
    scope = "policy",
    higher = kind === "cart" || kind === "cinema" || id === "zurich";
  const first = models[0],
    last = models[1],
    same = first.date === last.date;
  let values = [models[side].a, models[side].b];
  if (kind === "streets") {
    higher = true;
    if (id === "nairobi") {
      scope = "geometry";
    } else {
      scope = ["newyork", "tokyo"].includes(id) ? "shorter" : "coverage";
      values = models.map((k) =>
        scope === "shorter"
          ? k.frames.filter((f) => f.a > f.b + 1e-6).length
          : k.b,
      );
    }
  } else if (kind === "water" || kind === "solar" || kind === "courier") {
    if (kind === "courier" && ["seattle", "bangkok"].includes(id)) {
      scope = "remaining";
      values = models.map((m) => m.frames[21][id === "bangkok" ? "a" : "b"]);
      higher = id === "bangkok";
    } else if (kind === "solar" && same) {
      scope = "shortage";
      values = models.map(
        (m) => m.frames.filter((v) => v.need > 0 && v.b > 0).length,
      );
    } else {
      scope = "consumption";
      values = models.map((m) => m.b);
      if (!same)
        higher = ["tokyo", "sydney", "dublin", "osaka", "auckland"].includes(
          id,
        );
    }
  }
  // In a second-site problem the alternative location belongs to that scene.
  const winner =
    values[0] === values[1]
      ? 2
      : Number(higher ? values[1] > values[0] : values[1] < values[0]);
  const paired = !["policy", "geometry"].includes(scope);
  if (paired && winner === 1) side = 1;
  const before = paired ? 0 : side;
  return { scope, values, higher, winner, paired, side, before };
}
export function countRight(route, choices) {
  return route.stories.reduce(
    (n, s, i) => n + Number(choices[i] === task(s).winner),
    0,
  );
}
