import { cities, compare, examples } from "./plaza-model.js";

// Keep all non-policy inputs fixed. A first skipped job and a first change
// in the number of open stalls can happen in different rounds.
export function fork(a, b) {
  const index = (test) => a.frames.findIndex((x, i) => test(x, b.frames[i]));
  const crossing = index((x, y) => x.open !== y.open);
  const work = index(
    (x, y) =>
      x.actions.length !== y.actions.length ||
      x.actions.some(
        (s, i) =>
          s.crew !== y.actions[i].crew ||
          s.to !== y.actions[i].to ||
          s.slot !== y.actions[i].slot,
      ),
  );
  const payment = index((x, y) => x.awards.some((n, i) => n !== y.awards[i]));
  const indexToShow =
    crossing >= 0
      ? crossing
      : work >= 0
        ? work
        : payment >= 0
          ? payment
          : a.frames.length - 1;
  return {
    crossing,
    work,
    payment,
    at: indexToShow,
    gap: a.final.provided - b.final.provided,
  };
}
export function comparison(rows, current, requested) {
  const a = rows.find((r) => r.config.policy === current);
  const others = rows.filter((r) => r !== a);
  const b =
    others.find((r) => r.config.policy === requested) ??
    (current === "equal"
      ? a.wet === 12 && rows[2].final.provided !== a.final.provided
        ? rows[2]
        : rows[0]
      : rows[1]);
  return { a, b, ...fork(a, b) };
}
export function questionFor(rows) {
  const [last, even, byTask] = rows;
  const count = even.final.open,
    repairs = even.final.repairs,
    rest = last.final.rests,
    n = even.wet,
    slots = even.final.provided;
  const changed = fork(even, last);
  const f = byTask.final;
  if (!n && count > last.final.open)
    return [
      `비가 방해하지 않아도 왜 ${last.final.open}곳만 열릴까요?`,
      `Why do only ${last.final.open} stalls open even without rain delays?`,
      `雨の影響がないのに、なぜ${last.final.open}店しか開かない？`,
    ];
  if (n === 12 && f.open === count && f.provided !== slots)
    return [
      `둘 다 ${count}곳이 열렸는데 영업 횟수는 왜 다를까요?`,
      `Both finish with ${count} stalls. Who opened earlier?`,
      `最後はどちらも${count}店。先に開いたのは？`,
    ];
  if (changed.crossing < 0 && rest > 0 && repairs)
    return [
      `${rest}번 더 쉬었는데 영업 횟수는 왜 같을까요?`,
      `Why do ${rest} extra breaks leave the stall count unchanged?`,
      `休憩が${rest}回増えても営業する店数はなぜ同じ？`,
    ];
  if (changed.gap >= 10)
    return [
      `배분만 바꿔서 영업 횟수를 ${changed.gap}회 늘릴 수 있을까요?`,
      `Can a new split add ${changed.gap} stall-hours today?`,
      `配分だけで営業枠が${changed.gap}回分増える？`,
    ];
  if (repairs > 0 && n > repairs)
    return [
      `강수량이 기준에 닿은 건 ${n}번, 수리는 왜 ${repairs}번일까요?`,
      `${n} rainy rounds. Why just ${repairs} ${repairs === 1 ? "repair" : "repairs"}?`,
      `雨は${n}回。修理はなぜ${repairs}回だけ？`,
    ];
  return [
    "점수를 어떻게 나눠야 더 오래 영업할까요?",
    "Which split keeps stalls open longest?",
    "最も長く営業できる配分は？",
  ];
}
export const marketPlaces = new Set(cities.map((c) => c.id));
export function plazaQuestion(city) {
  const date = examples(city).rain.date;
  return questionFor(compare({ city, date }));
}
