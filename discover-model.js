import { stations, morning } from "./transfer-cities.js";
import { places as trails, question as trailQuestion } from "./trail-model.js";
import { marketPlaces, plazaQuestion } from "./plaza-study.js";
import { libraryCities } from "./library-cities.js";
import { missions } from "./library-questions.js";
import { bikeQuestions } from "./bike-questions.js";
import { gallery } from "./guide-model.js";
import { journeys } from "./pair-model.js";
import { cities } from "./world-model.js";

const coordinates = new Map(cities.map((c) => [c.id, c.xy]));
// Natural Earth 1:10m populated places, rounded to four decimals.
// Pins indicate cities, never the address of a project or sensor.
coordinates.set("helsinki", [24.9322, 60.1775]);
coordinates.set("addis", [38.6981, 9.0353]);
coordinates.set("yaounde", [11.5147, 3.8686]);
const labels = new Map(gallery.map((r) => [r.id, r.place]));
labels.set("helsinki", {
  id: "helsinki",
  ko: "헬싱키",
  ja: "ヘルシンキ",
  en: "Helsinki",
  region: 1,
  code: "FI",
});
for (const [id, ko, en, ja, code, region, x, y] of [
  ["oslo", "오슬로", "Oslo", "オスロ", "NO", 1, 10.748, 59.9186],
  [
    "montreal",
    "몬트리올",
    "Montréal",
    "モントリオール",
    "CA",
    2,
    -73.5852,
    45.5019,
  ],
  ["bergen", "베르겐", "Bergen", "ベルゲン", "NO", 1, 5.3245, 60.391],
  [
    "trondheim",
    "트론헤임",
    "Trondheim",
    "トロンハイム",
    "NO",
    1,
    10.4167,
    63.4167,
  ],
]) {
  labels.set(id, { id, ko, en, ja, code, region });
  coordinates.set(id, [x, y]);
}
for (const item of Object.values(libraryCities)) {
  if (labels.has(item.id)) continue;
  coordinates.set(item.id, item.xy);
  labels.set(item.id, item);
}
for (const item of Object.values(stations)) {
  if (labels.has(item.id)) continue;
  coordinates.set(item.id, item.xy);
  labels.set(item.id, item);
}
// These city markers use the Wikidata P625 points in TRAIL.md.
for (const place of Object.values(trails)) {
  if (labels.has(place.id)) throw Error("city_duplicate");
  coordinates.set(place.id, place.xy);
  labels.set(place.id, place);
}
import { locations as observations } from "./observatory-cities.js";
import { questions as observationQuestions } from "./observatory-questions.js";
for (const place of Object.values(observations)) {
  if (labels.has(place.id)) continue;
  labels.set(place.id, place);
  coordinates.set(place.id, place.xy);
}
import { clocks, orders } from "./clock-zones.js";
import { prompts as clockPrompts } from "./clock-stories.js";
// Only origin cities have a case here. Some comparison clocks have their own case.
for (const id of Object.keys(orders)) {
  if (labels.has(id)) continue;
  labels.set(id, clocks[id]);
  coordinates.set(id, clocks[id].xy);
}
import { places as festivalPlaces } from "./festival-places.js";
import { tasks as festivalQuestions } from "./festival-stories.js";
for (const place of Object.values(festivalPlaces)) {
  if (labels.has(place.id)) throw new Error("duplicate place");
  labels.set(place.id, place);
  coordinates.set(place.id, place.xy);
}
const budgets = { helsinki: "hel", paris: "paris", newyork: "ny" };
export const citiesWithStories = [...labels.values()].map((place) => {
  const id = place.id;
  const stories = gallery
    .filter((s) => s.id === id)
    .map((s) => ({
      id: s.key,
      theme: s.theme,
      kind: s.kind,
      question: s.question,
      image: "assets/stories/" + s.key + "-0.jpg",
      href: "guide.html?story=" + s.key,
    }));
  if (Object.hasOwn(trails, id)) {
    stories.push({
      id: "trail-" + id,
      kind: "trail",
      theme: "trail",
      question: trailQuestion(id),
      image: "assets/trail-" + id + ".jpg",
      href: "trail.html?city=" + id,
    });
  }
  if (Object.hasOwn(festivalPlaces, id)) {
    stories.push({
      id: "festival-" + id,
      kind: "festival",
      theme: "festival",
      question: festivalQuestions[id],
      image: "assets/festival-" + id + ".jpg",
      href: "festival.html?city=" + id,
    });
  }
  if (Object.hasOwn(orders, id)) {
    stories.push({
      id: "clock-" + id,
      kind: "clock",
      theme: "clock",
      question: clockPrompts[id],
      image: "assets/clock-" + id + ".jpg",
      href: "clocks.html?city=" + id,
    });
  }
  if (Object.hasOwn(observations, id)) {
    stories.push({
      id: "observatory-" + id,
      kind: "observatory",
      theme: "observatory",
      question: observationQuestions[id],
      image: "assets/observatory-" + id + ".jpg",
      href: "observatory.html?city=" + id,
    });
  }
  if (id in budgets)
    stories.push({
      id: "budget-" + id,
      theme: "budget",
      kind: "budget",
      budget: budgets[id],
      image: "assets/budget-" + id + ".jpg",
      href: "budget.html?city=" + budgets[id],
    });
  if (Object.hasOwn(bikeQuestions, id))
    stories.push({
      id: "bike-" + id,
      kind: "bike",
      theme: "bike",
      question: bikeQuestions[id],
      image: "assets/bike-" + id + ".jpg",
      href: "bike.html?city=" + id,
    });
  if (Object.hasOwn(libraryCities, id))
    stories.push({
      id: "library-" + id,
      kind: "library",
      theme: "library",
      question: missions[id].slice(1),
      image: "assets/library-" + id + ".jpg",
      href: "library.html?city=" + id,
    });
  if (Object.hasOwn(stations, id)) {
    const [late, gap] = morning[id];
    stories.push({
      id: "transfer-" + id,
      kind: "transfer",
      theme: "transfer",
      question: [
        `첫 버스가 ${late}분 늦으면 왜 도착은 ${gap}분 늦어질까요?`,
        `Why does a ${late}-minute bus delay cost ${gap} minutes?`,
        `バスが${late}分遅れると、なぜ到着は${gap}分遅れる？`,
      ],
      image: "assets/transfer-" + id + ".jpg",
      href: "transfer.html?city=" + id,
    });
  }
  if (marketPlaces.has(id))
    stories.push({
      id: "plaza-" + id,
      kind: "plaza",
      theme: "plaza",
      question: plazaQuestion(id),
      image: "assets/plaza-" + id + ".jpg",
      href: "plaza.html?city=" + id,
    });
  const route = journeys.findIndex((j) => j.left === id || j.right === id);
  const target = journeys[route];
  return {
    id,
    place,
    stories,
    xy: coordinates.get(id),
    route: route + 1,
    other: target
      ? labels.get(target.left === id ? target.right : target.left)
      : null,
  };
});
export { country, topics, regionName } from "./discovery-search.js";
import { searchIndex } from "./discovery-search.js";
const records = new Map(
  citiesWithStories.flatMap((c) =>
    c.stories.map((r) => [r, { ...r, id: c.id, place: c.place }]),
  ),
);
const query = searchIndex([...records.values()]);
export const totals = {
  cities: citiesWithStories.length,
  areas: new Set(citiesWithStories.map((c) => c.place.code)).size,
  cases: records.size,
};
export function filter(region = -1, topic = "any", text = "") {
  const matches = query(text);
  return citiesWithStories.flatMap((c) => {
    if (region !== -1 && c.place.region !== region) return [];
    const stories = c.stories.filter(
      (s) => (topic === "any" || s.theme === topic) && matches(records.get(s)),
    );
    return stories.length ? [{ ...c, stories }] : [];
  });
}
export function validPin(id) {
  return citiesWithStories.find((c) => c.id === id) ?? citiesWithStories[0];
}
export function wrap(lon) {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}
export function frame(from, to, p) {
  const ease = p * p * (3 - 2 * p);
  return [
    from[0] + wrap(to[0] - from[0]) * ease,
    from[1] + (to[1] - from[1]) * ease,
    from[2] + (to[2] - from[2]) * ease,
  ];
}
