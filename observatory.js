import {
  $,
  put,
  t,
  lang,
  pressed,
  announce,
  chrome,
  motion,
  address,
  args,
  dialog,
} from "./world-ui.js";
import {
  compare,
  amount,
  tags,
  cities,
  locations,
  clock,
  days,
  includes,
  swap,
  slotTitle,
} from "./observatory-model.js";
import { conditions } from "./observatory-ledger.js";
import {
  suggestion,
  visible,
  attributes,
  letter,
  names,
  priorities,
  dayShort,
  units,
  notices,
  status,
} from "./observatory-copy.js";
import { viewer, make } from "./observatory-view.js";
import { tabs, panels, buttonId } from "./observatory-panels.js";
import { contrast, note } from "./observatory-trace.js";
import { questions } from "./observatory-questions.js";
const input = Object.fromEntries(new URLSearchParams(location.search));
const integer = (v, d, limit = 696) =>
  /^(0|[1-9]\d{0,2})$/.test(v) && Number(v) < limit ? Number(v) : d;
let m = compare(input),
  c = m.config;
const s = {
  at: integer(input.at, 7),
  tab: tabs.includes(input.tab) ? input.tab : "choose",
  condition: conditions.includes(input.delivery) ? input.delivery : "normal",
  slot: integer(input.slot, -1, m.cards.length),
  pending: -1,
  mode: ["chart", "2d"].includes(input.view) ? input.view : "3d",
  focus: integer(input.focus, -1),
};
function sync() {
  if (!includes(m.r.mask, s.slot) || s.slot < 0)
    s.slot = m.cards.find((a) => includes(m.r.mask, a.slot))?.slot ?? -1;
  if (!m.r.count) s.condition = "normal";
  address({
    ...c,
    at: s.at,
    tab: s.tab,
    delivery: s.condition,
    slot: s.slot,
    view: s.mode,
    focus: s.focus,
  });
  $("lab").dataset.ready = m.area.id;
}
let playing = null,
  choice;
function playback() {
  put(
    "play",
    playing
      ? t("Ⅱ 멈춤", "Ⅱ Pause", "Ⅱ 停止")
      : t("▶ 재생", "▶ Play", "▶ 再生"),
  );
  pressed($("play"), !!playing);
  announce(
    "play",
    playing
      ? t("이날 재생 멈추기", "Pause this day", "この日の再生を停止")
      : t("하루 24시간 재생", "Play the day", "24時間を再生"),
  );
}
function pause() {
  if (playing !== null) {
    clearInterval(playing);
    playing = null;
    playback();
    sync();
  }
}
function top() {
  const y = $("obIntro").getBoundingClientRect().top;
  if (y < 0 || y > 90) $("obIntro").scrollIntoView({ block: "start" });
}
function bring(id) {
  const r = $(id).getBoundingClientRect();
  if (r.y < 0 || r.bottom > innerHeight)
    $(id).scrollIntoView({ block: "start" });
}
function tap(node) {
  if (
    node &&
    node !== document.body &&
    node !== document.documentElement &&
    node.isConnected &&
    !node.disabled
  )
    node.focus({ preventScroll: true });
}
function calendarSelection() {
  if (s.tab !== "month") return;
  for (const btn of $("calendarGrid").children)
    pressed(btn, Number(btn.dataset.day) === Math.floor(s.at / 24));
}
function jump(q, raise = false, deliberate = true) {
  pause();
  s.at = q;
  visual.set(m, s.at, s.mode);
  if (deliberate) {
    s.focus = q;
    story();
  }
  sync();
  calendarSelection();
  if (raise) top();
}
function update(next, when = s.at, focus = -1) {
  pause();
  const previous = document.activeElement;
  const keeping = previous?.closest?.("[data-slot],[data-goal],[data-order]");
  const key = ["slot", "goal", "order"].find(
    (k) => keeping?.dataset[k] !== undefined,
  );
  const mark = key ? keeping.dataset[key] : null;
  m = compare(next);
  c = m.config;
  Object.assign(s, {
    at: when,
    focus,
    slot: -1,
    condition: "normal",
    pending: -1,
  });
  render();
  if (key) tap(document.querySelector("[data-" + key + "='" + mark + "']"));
}
function objective(goal, n = c.n, at = null) {
  const input = { city: c.city, n, target: goal };
  const preview = compare(input);
  let selected = at ?? s.at;
  if (at === null && goal === "pair")
    selected = preview.frames.find((f) => f.covered >= 2)?.n ?? s.at;
  else if (at === null && goal === "reach") selected = preview.first;
  else if (at === null && goal === "records")
    selected =
      preview.frames.find((f) => f.raw && !f.spread)?.n ??
      preview.frames.find((f) => f.raw >= 2)?.n ??
      7;
  update(input, selected);
}
function locationChange(city) {
  update({ city, n: 3, target: "records" }, 7);
}
function build() {
  sync();
  panels(m, s, callbacks);
}
function tab(id, raise = false) {
  pause();
  s.pending = -1;
  s.tab = id;
  build();
  if (raise) {
    tap($(buttonId(id)));
    bring("inspect");
  }
}
function payment(condition, slot, raise = false) {
  pause();
  s.condition = condition;
  s.slot = slot;
  tab("payments", raise);
}
function toggle(index) {
  const { slot, count } = m.cards[index] ?? {};
  if (!count) return;
  const chosen = includes(c.mask, slot);
  if (!chosen && m.r.count === c.n) {
    s.pending = s.pending === slot ? -1 : slot;
    build();
    tap(document.querySelector('[data-slot="' + slot + '"]'));
    return;
  }
  let mask = c.mask ^ (1 << slot);
  if (chosen && s.pending >= 0) mask |= 1 << s.pending;
  update({ ...c, mask, target: "manual" });
}
const callbacks = {
  tab,
  toggle,
  pay: payment,
  clear: () => update({ ...c, mask: 0, target: "manual" }),
  optimize: () => objective("reach"),
  up: top,
  seek: (n) => jump(n, true),
  city: (id) => {
    locationChange(id);
    top();
  },
};
const prompt = dialog("point", "closePoint", () =>
  $("screen").hidden ? $("sheet") : $("screen"),
);
function inspect(i) {
  pause();
  const f = m.frames[s.at],
    v = f.providers[i],
    report = m.cards[v.slot];
  put("detailName", letter(i) + " · " + dayShort(f.day) + " " + clock(f.hour));
  put("pointID", "NO₂ · " + m.source[i].point + " · UTC+1");
  put("pointValue", v.active ? String(v.value) + " μg/m³" : "—");
  put("pointStatus", notices()[v.flag] + " · " + status(v));
  put(
    "pointScope",
    slotTitle(v.slot) +
      " · " +
      report.count +
      " / 232. " +
      t(
        "표시한 수치는 무료 공개 기록입니다. 검수비는 이 시간대의 29일치 기록을 대조하는 모의 비용입니다.",
        "The raw record is free. The simulated fee covers checking this shift across all 29 days.",
        "元の数値は無料で公開されています。模擬検収費は、この時間帯の29日分を照合する費用です。",
      ),
  );
  const b = $("pointAction");
  b.disabled = !report.count;
  put(
    "pointAction",
    !report.count
      ? t("유효한 기록이 없어요", "No valid hours", "有効な記録なし")
      : v.chosen
        ? t("이 시간대 빼기", "Remove this shift", "この時間帯を外す")
        : m.r.count === c.n
          ? t("이 시간대로 바꾸기", "Swap in this shift", "この時間帯に替える")
          : t("이 시간대 추가", "Add this shift", "この時間帯を追加"),
  );
  b.onclick = () => {
    $("point").close();
    s.tab = "choose";
    toggle(v.slot);
    if (s.pending >= 0) {
      bring("inspect");
      tap(document.querySelector('[data-slot="' + v.slot + '"]'));
    }
  };
  prompt();
}
function trace() {
  const high = contrast(m);
  if (!high) return;
  s.mode = "chart";
  jump(high.n);
}
const visual = viewer({
  trace,
  jump,
  inspect,
  select: (mode) => {
    pause();
    s.mode = mode;
    visual.set(m, s.at, s.mode);
    story();
    sync();
  },
});
$("play").onclick = () => {
  if (playing) return pause();
  let left = 24;
  playing = setInterval(() => {
    const f = m.frames[s.at];
    s.at = f.day * 24 + ((f.hour + 1) % 24);
    visual.set(m, s.at, s.mode);
    if (--left === 0) pause();
  }, 540);
  playback();
};
$("hour").oninput = () =>
  jump(Math.floor(s.at / 24) * 24 + Number($("hour").value));
$("pickDay").onchange = () =>
  jump(24 * Number($("pickDay").value) + (s.at % 24));
$("area").onchange = () => locationChange($("area").value);
$("cap").onchange = () => {
  const n = Number($("cap").value);
  if (c.target === "manual" && n >= m.r.count) update({ ...c, n });
  else objective(c.target === "manual" ? "reach" : c.target, n);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("pagehide", pause);
$("builder").onclick = () => tab("choose", true);
$("toPayments").onclick = () => tab("payments", true);
$("up").onclick = (e) => {
  e.preventDefault();
  top();
};
function advance() {
  pause();
  const { op, at } = choice;
  switch (op) {
    case "contrast":
      trace();
      break;
    case "assign": {
      const mask = choice.add.reduce((v, index) => v | (1 << index), 0);
      s.mode = "3d";
      update({ ...c, n: 2, target: "manual", mask }, at, at);
      break;
    }
    case "find":
      jump(at);
      break;
    case "addA":
      update({ ...c, n: 4, mask: 86, target: "manual" }, at, at);
      break;
    case "swap": {
      const move = swap(c);
      if (move) update({ ...c, mask: move.to.mask, target: "manual" });
      break;
    }
    case "reach":
      objective("reach", c.n, at < 0 ? null : at);
      break;
    case "pair":
      objective("pair");
      break;
    case "two":
      objective("pair", 2);
      break;
    case "wrong":
      return payment("wrong", 1, true);
    case "payments":
    case "choose":
      return tab(op, true);
  }
  if (narrow.matches) {
    const r = $("room").getBoundingClientRect();
    if (
      r.y < -8 ||
      $("advance").getBoundingClientRect().bottom > innerHeight - 12
    ) {
      const top = Math.max(0, r.top + scrollY - 9);
      const end =
        $("advance").getBoundingClientRect().bottom +
        scrollY -
        innerHeight +
        22;
      scrollTo({ top: Math.max(top, end) });
    }
  }
}
$("advance").onclick = advance;
function story() {
  const sample = contrast(m);
  const show = s.mode === "chart" && s.focus === sample?.n;
  const initial = c.n === 3 && c.target === "records" && m.r.reach === 696;
  choice = show
    ? note(m, s.focus)
    : initial
      ? note(m, -1)
      : suggestion(m, s.focus);
  if (
    !show &&
    s.focus >= 0 &&
    c.n === 2 &&
    c.target === "manual" &&
    sample?.n === s.focus &&
    m.frames[s.focus].covered === 2
  ) {
    choice = {
      heading: t(
        "같은 시각의 두 값을 검수했습니다",
        "Two readings checked at the same hour",
        "同時刻の2地点を検収",
      ),
      body: t(
        "0.200 MOC로 2월 중 " +
          m.r.pair +
          "시간을 대조할 수 있습니다. 한 지점의 시간대가 다르면 지급을 멈출까요?",
        "For 0.200 MOC we can compare " +
          m.r.pair +
          " hours. What if a reviewer sends the wrong shift?",
        "0.200 MOCで" + m.r.pair + "時間を比較可能。時間帯を間違えたら？",
      ),
      action: t(
        "다른 시간대 납품 시험",
        "Test a wrong delivery",
        "時間帯違いを試す",
      ),
      op: "wrong",
    };
  }
  if (
    s.focus < 0 &&
    c.n === 3 &&
    c.target === "records" &&
    m.gain === 0 &&
    m.full.gaps === 0 &&
    m.r.gaps
  ) {
    const times = m.frames.filter((f) => !f.covered),
      first = times[0],
      last = times.at(-1),
      n = new Set(times.map((f) => f.day)).size;
    const time = (f) => dayShort(f.day) + " " + clock(f.hour);
    const more = first.providers
      .filter((v) => v.active)
      .map((v) => letter(v.i))
      .join(" · ");
    choice = {
      heading: t(
        "빠진 " + m.r.gaps + "시간이 " + n + "일에 걸쳐 있어요",
        m.r.gaps === 1
          ? "One hour is missing"
          : m.r.gaps + " hours missing across " + n + " days",
        "空白は" + n + "日間に計" + m.r.gaps + "時間",
      ),
      body:
        (first === last ? time(first) : time(first) + " ~ " + time(last)) +
        ". " +
        t(
          "첫 빈칸은 " + more + "에 유효한 기록이 있어요.",
          "The first gap has valid readings at " + more + ".",
          "最初の空白は" + more + "で補えます。",
        ),
      action: t("첫 빈칸 확인", "Check the first gap", "最初の空白を確認"),
      op: "find",
      at: first.n,
    };
  }
  put("headline", choice.heading);
  put("narration", choice.body);
  put("advance", choice.action + " →");
  $("advance").dataset.action = choice.op;
}
function analysis() {
  const { r, options } = m;
  const labels = names(),
    goals = priorities();
  put("cost", units(r.cost) + " · " + t("모의", "Sim.", "模擬"));
  $("counts").replaceChildren(
    ...tags.map((key) => {
      const cell = make("div", null, "metric " + key);
      const value = make("b", r[key]);
      cell.append(make("small", labels[key]), value);
      return cell;
    }),
  );
  put(
    "numberTested",
    t(
      options.n + "개 조합",
      options.n === 1 ? "1 plan" : options.n + " plans",
      options.n + "通り",
    ),
  );
  $("targetHead").replaceChildren(
    ...[
      t("기준", "Goal", "基準"),
      t("기록 수", "Records", "件数"),
      t("시간", "Hours", "時間"),
      t("대조", "Paired", "比較"),
    ].map((s) => make("span", s)),
  );
  $("strategies").replaceChildren(
    ...(c.target === "manual" ? [...tags, "manual"] : tags).map((key) => {
      const plan = key === "manual" ? r : options[key];
      const btn = make("button", null, "goalLine");
      btn.dataset.goal = key;
      btn.append(
        make("b", goals[key]),
        ...tags.map((k) => make("span", plan[k], key === k ? "primary" : "")),
      );
      pressed(btn, key === c.target);
      btn.onclick = () =>
        key === "manual" ? tab("choose", true) : objective(key);
      btn.setAttribute(
        "aria-label",
        [goals[key], ...tags.map((k) => labels[k] + " " + plan[k])].join(" · "),
      );
      return btn;
    }),
  );
  story();
}
const narrow = matchMedia("(max-width:759px)");
function layout() {
  if (narrow.matches) $("view").insertBefore($("step"), $("ticks"));
  else $("decisionBox").insertBefore($("step"), $("counts"));
}
narrow.addEventListener("change", layout);
layout();
function render() {
  pause();
  chrome("navRecords", render);
  const labels = {
    ...visible(),
    title: t(...questions[c.city]),
    trace: t("실측 그래프", "Plot", "実測グラフ"),
  };
  for (const [id, v] of Object.entries(labels)) put(id, v);
  for (const [id, v] of Object.entries(attributes())) announce(id, v);
  document.title = m.area[lang] + " · " + labels.title + " · Parallel Cities";
  $("navDiscover").href = $("atlas").href =
    "discover.html" +
    args() +
    "&city=" +
    c.city +
    "&study=observatory-" +
    c.city;
  $("navDepot").href = "moc-depot.html" + args();
  $("area").replaceChildren(
    ...cities
      .slice()
      .sort((a, b) =>
        locations[a][lang].localeCompare(locations[b][lang], lang),
      )
      .map(
        (id) =>
          new Option(locations[id][lang] + " · " + locations[id].code, id),
      ),
  );
  $("area").value = c.city;
  $("cap").replaceChildren(
    ...Array.from(
      { length: m.capacity },
      (_, i) =>
        new Option(units(amount(i + 1)) + " · " + (i + 1), String(i + 1)),
    ),
  );
  $("cap").value = String(c.n);
  $("pickDay").replaceChildren(
    ...Array.from(
      { length: days },
      (_, i) => new Option(dayShort(i), String(i)),
    ),
  );
  announce("motion", $("motion").textContent);
  put(
    "motion",
    motion
      ? t("동작 끄기", "Still", "動きオフ")
      : t("동작 켜기", "Animate", "動きオン"),
  );
  pressed($("motion"), motion);
  playback();
  analysis();
  visual.build(m, s.at, s.mode);
  build();
}
render();
if (input.example === "range" && input.at == null) trace();
