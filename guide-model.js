import { stories } from "./guide-stories.js";
import { cities, dates, series, timeLabel, focusHour } from "./world-model.js";
import { run } from "./counters-model.js";
import { records } from "./melbourne-data.js";
import { trial } from "./melbourne-model.js";
import { evaluate } from "./reach-model.js";

const placeNames = new Map(cities.map((c) => [c.id, c]));
placeNames.set("addis", {
  id: "addis",
  code: "ET",
  region: 4,
  ko: "아디스아바바",
  en: "Addis Ababa",
  ja: "アディスアベバ",
});
placeNames.set("yaounde", {
  id: "yaounde",
  code: "CM",
  region: 4,
  ko: "야운데",
  en: "Yaoundé",
  ja: "ヤウンデ",
});
export const themes = [
  "traffic",
  "streets",
  "solar",
  "water",
  "courier",
  "cinema",
];
export const gallery = stories.map(
  ([kind, id, left, right, question, answer], index) => ({
    id,
    index,
    kind,
    key: kind + "-" + id,
    theme: kind === "counts" || kind === "cart" ? "traffic" : kind,
    place: placeNames.get(id),
    options: [left, right],
    question,
    answer,
  }),
);
const pad = (n) => String(n).padStart(2, "0");
export function findStory(key, city) {
  return (
    gallery.find((s) => s.key === key) ||
    gallery.find((s) => s.id === city) ||
    gallery[0]
  );
}
import { searchIndex } from "./discovery-search.js";
const query = searchIndex(gallery);
export function filterStories(theme, region, term) {
  const matches = query(term);
  return gallery.filter(
    (r) =>
      (!themes.includes(theme) || r.theme === theme) &&
      (!Number.isInteger(region) || region < 0 || region === r.place.region) &&
      matches(r),
  );
}
export function sample(story, side) {
  if (!gallery.includes(story) || ![0, 1].includes(side))
    throw RangeError("unknown_story");
  const { id, kind, place } = story,
    opt = story.options[side];
  if (kind === "streets") {
    const [mode, choice] = opt,
      study = evaluate(id, mode, choice, 550);
    const trail = study.rows.map((r) => ({
      a: r.a,
      b: r.b,
      label: pad(r.i + 1),
      h: r.i,
    }));
    return {
      kind,
      mode,
      choice,
      id,
      study,
      frames: trail,
      point: study.focus,
      a: study.before,
      b: study.after,
      page: "reach",
      params: { city: id, mode, choice, limit: 550 },
    };
  }
  if (kind === "cart") {
    const date = "2025-02-" + pad(opt),
      samples = records[date];
    const frames = samples.slice(0, -1).map(([x, y], i) => {
      const {
        units: [a, b],
      } = trial(samples, i, 1, 2, 0);
      return { x, y, a, b, h: i + 8, hour: i + 8, label: pad(8 + i) + ":00" };
    });
    const point = 5,
      { a, b } = frames[point],
      row = { id, topic: "counts", date, value: 2, frames };
    return {
      kind,
      id,
      date,
      row,
      frames,
      point,
      a,
      b,
      page: "melbourne",
      params: { date },
    };
  }
  if (kind === "counts") {
    const date = "2025-08-" + pad(opt),
      row = run(id, date, 1);
    return {
      kind,
      id,
      date,
      row,
      frames: row.frames,
      point: row.point,
      a: row.a,
      b: row.b,
      page: "counters",
      params: { city: id, date, plan: 1 },
    };
  }
  const [d, plan = 1] = opt,
    row = series(id, kind, plan).rows[d];
  const scale = kind === "water" ? 10 : kind === "solar" ? 1000 : 1;
  const frames = row.frames.map((f) => ({
    ...f,
    label: timeLabel(place, d, f.h),
    a: f.a / scale,
    b: f.b / scale,
  }));
  const point = kind === "cinema" ? 20 : kind === "water" ? 8 : focusHour(row);
  return {
    kind,
    id,
    row,
    date: dates[d],
    frames,
    point,
    a: row.a / scale,
    b: row.b / scale,
    page: "world",
    params: { city: id, date: dates[d], topic: kind, plan },
  };
}
export function destination(model, index = model.point) {
  if (!Number.isInteger(index) || !model.frames[index])
    throw RangeError("sample_point");
  const key = {
    reach: "origin",
    world: "hour",
    counters: "step",
    melbourne: "slot",
  }[model.page];
  return (
    model.page +
    ".html?" +
    new URLSearchParams({ ...model.params, [key]: index })
  );
}
