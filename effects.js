import { cities, experiment } from "./atlas-model.js";
import {
  base,
  bin,
  caps,
  cases,
  concentration,
  heightCuts,
  pace,
  speedIndex,
  timeCuts,
  timed,
  tries,
} from "./effects-model.js";
import { duration, languageMenu, number, siteLinks, tr } from "./site.js";
import { cityNames, policies } from "./words.js";

const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"),
  canvas = document.querySelector("canvas"),
  menu = $("scenario");
const choices = new Map();
for (const key of ["seoul", "london", "paris", "tokyo", "newyork", "dubai"]) {
  const city = cities[key];
  (city.sky ? caps : city.gates).forEach((_, index) =>
    choices.set(`${key}-${index}`, { key, city, index }),
  );
}
const files = new Map();
function load(name) {
  if (!files.has(name))
    files.set(
      name,
      fetch(name).then((response) => {
        if (!response.ok) throw Error(name + " " + response.status);
        return response.json();
      }),
    );
  return files.get(name).catch((error) => {
    files.delete(name);
    throw error;
  });
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
function element(tag, text, name) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (name) node.className = name;
  return node;
}
/** Write text in which **two stars** mark what stands out. */
function write(node, text) {
  node.replaceChildren(
    ...text
      .split("**")
      .map((part, i) => (i % 2 ? element("b", part) : part))
      .filter((part) => part !== ""),
  );
}

// The policy, the assumptions, the class of delays and the trip on screen.
let state, data, ranges, routed, view;
const kind = () => (view.city.sky ? "sky" : view.city.walk ? "walk" : "shut");
const uses = (city) =>
  city.sky
    ? ["guess"]
    : ["car", ...(city.walk ? ["walk"] : []), "size", "draw"];
const changed = () =>
  uses(view.city).filter((name) => state[name] !== base[name]);

function read() {
  const [place = "", ...options] = location.hash.slice(1).split("&");
  const [scenario, trip] = place.split("/");
  const next = { ...base, scenario, trip, group: null };
  if (!choices.has(scenario))
    Object.assign(next, { scenario: "seoul-0", trip: null });
  for (const option of options) {
    const [name, value] = option.split("=");
    if (Object.hasOwn(tries, name) && tries[name].includes(Number(value)))
      next[name] = Number(value);
  }
  return next;
}
const address = (scenario, trip) =>
  "#" +
  scenario +
  (trip ? "/" + trip : "") +
  uses(choices.get(scenario).city)
    .filter((name) => state[name] !== base[name])
    .map((name) => `&${name}=${state[name]}`)
    .join("");

/** Rows of the open policy, the largest effect first. */
function rows(options) {
  const { city, index } = view;
  if (city.sky) return sorted(cases(data, city, index, options));
  const key = [state.scenario, options.size, options.draw].join();
  if (!routed.has(key))
    routed.set(key, experiment(data.nodes, city, index, options));
  return sorted(timed(routed.get(key), city, options));
}
const sorted = (rows) => rows.sort((a, b) => b.value - a.value || a.id - b.id);
const grouped = (rows) => {
  const groups = view.names.map(() => []);
  for (const row of rows) groups[bin(row.value, view.cuts)].push(row);
  return groups;
};

const policy = () => policies[view.key]?.[view.index];
const value = (v) =>
  view.city.sky ? number(v, v && v < 10 ? 1 : 0) + "\u00a0m" : duration(v);
/** One class of delays in words: "3 to 5 minutes". */
function span(group) {
  const cuts = view.city.sky ? heightCuts : timeCuts.map((cut) => cut / 60);
  const low = cuts[group - 2],
    high = cuts[group - 1],
    unit = view.city.sky ? "\u00a0m" : tr("분", " minutes", "分");
  if (group === 1)
    return tr(
      high + unit + " 미만",
      "less than " + (view.city.sky ? high + unit : "a minute"),
      high + unit + "未満",
    );
  if (high === undefined)
    return tr(
      low + unit + " 이상",
      low + unit + " or more",
      low + unit + "以上",
    );
  return tr(
    `${low}~${high}${unit}`,
    `${low} to ${high}${unit}`,
    `${low}〜${high}${unit}`,
  );
}
/** The same class for the head of a column: "3–5 min". */
function brief(group) {
  if (!group) return tr("그대로", "Same", "同じ");
  return tr(
    span(group),
    view.names[group] + (view.city.sky ? " m" : " min"),
    span(group),
  );
}
function answer(count, all, group) {
  const n = number(count),
    total = number(all),
    amount = group ? span(group) : "";
  if (view.city.sky) {
    const cap = caps[view.index];
    const start = tr(
      `높이를 ${cap}\u00a0m로 제한하면`,
      `A ${cap}\u00a0m height limit`,
      `高さを${cap}\u00a0mに制限すると、`,
    );
    if (!group)
      return tr(
        `${start} 건물 형상 ${total}개 중 **${n}개**는 **그대로**입니다.`,
        `${start} leaves **${n} of ${total}** building shapes **unchanged**.`,
        `${start}建物の形${total}個のうち**${n}個**は**変わりません**。`,
      );
    return tr(
      `${start} 건물 형상 ${total}개 중 **${n}개**가 **${amount}** 낮아집니다.`,
      `${start} lowers **${n} of ${total}** building shapes by **${amount}**.`,
      `${start}建物の形${total}個のうち**${n}個**が**${amount}**低くなります。`,
    );
  }
  const start = tr(...policy().doing),
    walk = view.city.walk;
  if (!group)
    return tr(
      `${start} 통행 ${total}건 중 **${n}건**은 **그대로**입니다.`,
      `${start} leaves **${n} of ${total}** trips **unchanged**.`,
      `${start}、移動${total}件のうち**${n}件**は**変わりません**。`,
    );
  if (!count)
    return tr(
      `${start} **${amount}** ${walk ? "더 걸리는" : "늦어지는"} 통행은 **없습니다**.`,
      walk
        ? `${start} adds **${amount}** to **none of ${total}** trips.`
        : `${start} delays **none of ${total}** trips by **${amount}**.`,
      `${start}、**${amount}**${walk ? "長くかかる" : "遅れる"}移動は**ありません**。`,
    );
  return tr(
    `${start} 통행 ${total}건 중 **${n}건**이 **${amount}** ${walk ? "더 걸립니다" : "늦어집니다"}.`,
    walk
      ? `${start} adds **${amount}** to **${n} of ${total}** trips.`
      : `${start} delays **${n} of ${total}** trips by **${amount}**.`,
    `${start}、移動${total}件のうち**${n}件**が**${amount}**${walk ? "長くかかります" : "遅れます"}。`,
  );
}
const plural = (n) =>
  view.city.sky
    ? tr(number(n) + "개", number(n) + " shapes", number(n) + "個")
    : tr(number(n) + "건", number(n) + " trips", number(n) + "件");
const between = ([low, high]) =>
  low === high
    ? number(low)
    : tr(
        `${number(low)}~${number(high)}`,
        `${number(low)} to ${number(high)}`,
        `${number(low)}〜${number(high)}`,
      );
const share = (part) =>
  part > 0 && part < 0.005 ? "<1%" : number(part * 100) + "%";

function fill(node, counts, names) {
  while (node.children.length < counts.length)
    node.append(document.createElement("i"));
  while (node.children.length > counts.length) node.lastChild.remove();
  counts.forEach((count, i) => {
    node.children[i].className = names?.[i] ?? "late-" + i;
    node.children[i].style.flexGrow = count;
    node.children[i].hidden = !count;
  });
  return node;
}
const stack = (counts, names) =>
  fill(element("div", "", "stack"), counts, names);

/** Everything that follows from the assumptions. */
function render() {
  const list = rows(state),
    groups = grouped(list);
  const wanted =
    list.find((row) => String(row.id) === String(state.trip)) ?? list[0];
  state.group ??= bin(wanted.value, view.cuts);
  const { group } = state,
    chosen = groups[group];
  const row = chosen.includes(wanted) ? wanted : (chosen[0] ?? wanted);
  state.trip = row.id;
  Object.assign(view, { list, groups, row });

  const counts = groups.map((rows) => rows.length),
    mean = sum(list.map((row) => row.value)) / list.length;
  view.mean = mean;
  write($("answer"), answer(counts[group], list.length, group));
  $("amount").textContent = tr(
    `평균 ${value(mean)} · 최대 ${value(list[0].value)}`,
    `mean ${value(mean)} · most ${value(list[0].value)}`,
    `平均${value(mean)} · 最大${value(list[0].value)}`,
  );
  fill($("bar"), counts);
  [...$("bar").children].forEach((node, i) => {
    node.classList.toggle("on", i === group);
    node.onclick = () => pick(groups[i][0]);
  });
  [...$("bins").children].forEach((button, i) => {
    button.lastChild.textContent = number(counts[i]);
    button.disabled = !counts[i] && i !== group;
    button.setAttribute("aria-pressed", String(i === group));
    button.title = share(counts[i] / list.length);
  });

  if (view.city.sky) {
    const known = data.buildings.filter(([, , source]) => !source).length;
    $("spread").textContent = tr(
      `높이가 기록된 형상은 ${number(known)}개뿐입니다. 나머지 ${number(list.length - known)}개는 층수나 건물 종류로 추정했습니다.`,
      `Only ${number(known)} shapes have a recorded height. The other ${number(list.length - known)} were estimated from floors or the type of building.`,
      `高さの記録がある形は${number(known)}個だけです。残りの${number(list.length - known)}個は階数や建物の種類から推定しました。`,
    );
  } else {
    const area = ranges[view.key].areas[tries.size.indexOf(state.size)],
      own = area.policies[view.index],
      speed = speedIndex(view.city, state);
    const range = between(own.sample[speed][group]);
    const all = share(own.all[speed][group] / area.pairs);
    $("spread").textContent = tr(
      `240건을 1,000번 다시 뽑으면 이 구간은 ${range}건입니다(가운데 90%). 가능한 모든 통행 ${number(area.pairs)}건에서는 ${all}\u2060입니다.`,
      `Over 1,000 draws of 240 trips, this class holds ${range} (middle 90%). Of all ${number(area.pairs)} possible trips, ${all} fall in it.`,
      `240件を1,000回引き直すと、この区間は${range}件です(中央90%)。可能なすべての移動${number(area.pairs)}件では${all}です。`,
    );
  }
  for (const name of uses(view.city)) sync(name);
  const before = grouped(rows({ ...base }))[group].length;
  $("reset").disabled = !changed().length;
  $("changed").textContent = changed().length
    ? tr(
        `기본 가정에서는 ${plural(before)}입니다.`,
        `With the default assumptions: ${plural(before)}.`,
        `標準の前提では${plural(before)}です。`,
      )
    : tr("기본 가정입니다.", "Default assumptions.", "標準の前提です。");
  detail();
}

/** One trip, or one building shape. */
function detail() {
  const { list, groups, row, mean } = view,
    { sky, walk } = view.city,
    chosen = groups[state.group],
    at = chosen.indexOf(row),
    amount = state.group ? span(state.group) : "";
  $("title").textContent = !state.group
    ? sky
      ? tr("그대로인 형상", "Shapes left unchanged", "変わらない形")
      : tr("그대로인 통행", "Trips left unchanged", "変わらない移動")
    : sky
      ? tr(
          amount + " 낮아지는 형상",
          "Shapes lowered by " + amount,
          amount + "低くなる形",
        )
      : walk
        ? tr(
            amount + " 더 걸리는 통행",
            "Trips that take " + amount + " longer",
            amount + "長くかかる移動",
          )
        : tr(
            amount + " 늦어지는 통행",
            "Trips delayed by " + amount,
            amount + "遅れる移動",
          );
  $("count").textContent = `${at + 1} / ${chosen.length}`;
  $("prev").disabled = $("next").disabled = chosen.length < 2;
  const sides = sky
    ? [tr("지금", "Now", "今"), tr("제한 후", "With the limit", "制限後")]
    : walk
      ? [tr("자동차", "By car", "車"), tr("도보", "On foot", "徒歩")]
      : policy().place === "bridge"
        ? [tr("열림", "Open", "開通"), tr("닫힘", "Closed", "閉鎖")]
        : [
            tr("차가 다님", "With cars", "車あり"),
            tr("차 없음", "Car-free", "車なし"),
          ];
  [row.before, row.after].forEach((v, i) => {
    const node = $(i ? "after" : "before");
    const distance = sky
      ? ""
      : ` · ${number(row.paths[i].meters / 1000, 2)} km`;
    node.replaceChildren(sides[i], element("b", value(v) + distance));
  });
  $("case").textContent =
    (sky ? tr("건물 형상", "Shape", "形") : tr("통행", "Trip", "移動")) +
    " #" +
    row.id;
  const late = value(row.value);
  $("delta").dataset.value = row.value;
  $("delta").textContent = !row.value
    ? tr("그대로", "No change", "変化なし")
    : sky
      ? tr(late + " 낮아짐", late + " lower", late + "低い")
      : walk
        ? tr(late + " 더 걸림", late + " longer", late + "長い")
        : tr(late + " 늦어짐", late + " later", late + "遅れ");
  canvas.setAttribute(
    "aria-label",
    ["case", "before", "after"].map((id) => $(id).textContent).join(", "),
  );
  $("credit").textContent = sky
    ? tr("동일 축척 모식도", "Drawn to one scale", "同じ縮尺の模式図")
    : tr("A 출발 · B 도착", "A start · B end", "A 出発 · B 到着") +
      (walk ? "" : tr(" · ✕ 막힌 곳", " · ✕ closed", " · ✕ 閉鎖"));

  const { first, last, index } = view.top.ranks.get(row.id),
    tied = first !== last,
    total = number(list.length);
  const rank = tr(
    `${total}${sky ? "개" : "건"} 중 ${tied ? `${first}–${last}위 동률` : first + "위"}`,
    `No. ${tied ? `${first}–${last}` : first} of ${total}${tied ? " (tied)" : ""}`,
    `${total}${sky ? "個" : "件"}中${tied ? `${first}–${last}位タイ` : first + "位"}`,
  );
  $("rank").textContent = rank;
  const gap = value(Math.abs(row.value - mean));
  $("average").textContent =
    row.value >= mean
      ? tr(
          `평균보다 ${gap} 큼`,
          `${gap} above the mean`,
          `平均より${gap}大きい`,
        )
      : tr(
          `평균보다 ${gap} 작음`,
          `${gap} below the mean`,
          `平均より${gap}小さい`,
        );
  const x = (600 * index) / (list.length - 1);
  $("needle").setAttribute("d", `M${x} 0V100`);
  $("position").value = index;
  $("position").setAttribute("aria-valuetext", `${rank}, ${late}`);
  $("caseLink").href = address(state.scenario, row.id);
  draw();
}
/** The curve of all rows, from the largest effect to the smallest. */
function profile() {
  const { list } = view,
    top = (view.top = concentration(list)),
    x = (i) => (600 * i) / (list.length - 1),
    y = (v) => 100 - (94 * v) / (list[0].value || 1);
  const line = (rows) =>
    rows.map((row, i) => `${x(i)} ${y(row.value)}`).join("L");
  $("area").setAttribute("d", `M0 100L${line(list)}L600 100Z`);
  $("topArea").setAttribute(
    "d",
    top.top
      ? `M0 100L${line(list.slice(0, top.top))}L${x(top.top - 1)} 100Z`
      : "",
  );
  $("avgLine").setAttribute("d", `M0 ${y(view.mean)}H600`);
  $("position").max = list.length - 1;
  $("cutoff").disabled = !top.top;
  const part = number(top.share * 100, 1) + "%",
    count = plural(top.top);
  $("share").textContent = top.top
    ? view.city.sky
      ? tr(
          `낮아지는 형상 중 위쪽 10%(${count})가 전체의 ${part}입니다.`,
          `The top 10% of the lowered shapes (${count}) make up ${part} of the whole cut.`,
          `低くなる形の上位10%(${count})が全体の${part}です。`,
        )
      : tr(
          `늦어지는 통행 중 위쪽 10%(${count})가 전체 지연의 ${part}입니다.`,
          `The top 10% of the delayed trips (${count}) carry ${part} of all delay.`,
          `遅れる移動の上位10%(${count})が遅れ全体の${part}です。`,
        )
    : "";
}

/** Two maps side by side, or two heights. */
function draw() {
  const { row, city } = view,
    width = canvas.clientWidth,
    height = canvas.clientHeight,
    ratio = devicePixelRatio,
    style = getComputedStyle(document.documentElement),
    color = (name) => style.getPropertyValue("--" + name).trim();
  if (!width) return;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext("2d"),
    half = (width - 2) / 2;
  ctx.scale(ratio, ratio);
  ctx.lineJoin = ctx.lineCap = "round";
  const panel = (i, paint) => {
    ctx.save();
    ctx.translate(i * (half + 2), 0);
    ctx.beginPath();
    ctx.rect(0, 0, half, height);
    ctx.clip();
    ctx.fillStyle = color("tint");
    ctx.fillRect(0, 0, half, height);
    paint(color(i ? "shut" : "open"));
    ctx.restore();
  };
  if (city.sky) {
    const scale = (height - 56) / Math.max(row.before, 1),
      wide = Math.min(90, half / 2),
      x = (half - wide) / 2;
    [row.before, row.after].forEach((h, i) =>
      panel(i, (fill) => {
        ctx.fillStyle = fill;
        ctx.fillRect(x, height - 20 - h * scale, wide, h * scale);
        ctx.strokeStyle = color("edge");
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x, 36, wide, height - 56);
        ctx.setLineDash([]);
        ctx.fillRect(0, height - 20, half, 1);
      }),
    );
    return;
  }
  const points = row.paths.flatMap((path) => path.path),
    [xs, zs] = [0, 1].map((i) => points.map((p) => p[i])),
    [left, right] = [Math.min(...xs), Math.max(...xs)],
    [top, bottom] = [Math.min(...zs), Math.max(...zs)],
    room = 30,
    scale = Math.min(
      (half - 2 * room) / Math.max(right - left, 100),
      (height - 2 * room) / Math.max(bottom - top, 100),
    ),
    X = (p) => half / 2 + (p[0] - (left + right) / 2) * scale,
    Y = (p) => height / 2 + (p[1] - (top + bottom) / 2) * scale;
  const water = new Path2D(),
    roads = new Path2D();
  for (const shape of data.water) {
    for (let i = 0; i < shape.length; i += 2) {
      const p = [shape[i], shape[i + 1]];
      if (i) water.lineTo(X(p), Y(p));
      else water.moveTo(X(p), Y(p));
    }
    water.closePath();
  }
  data.nodes.forEach((p, a) => {
    for (const b of p.slice(2)) {
      if (b < a) continue;
      const q = data.nodes[b];
      roads.moveTo(X(p), Y(p));
      roads.lineTo(X(q), Y(q));
    }
  });
  row.paths.forEach(({ path }, i) =>
    panel(i, (stroke) => {
      ctx.fillStyle = color("water");
      ctx.fill(water);
      ctx.strokeStyle = color("road");
      ctx.lineWidth = 1;
      ctx.stroke(roads);
      ctx.beginPath();
      for (const p of path) ctx.lineTo(X(p), Y(p));
      ctx.strokeStyle = color("tint");
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 5;
      ctx.stroke();
      if (i && !city.walk) {
        const seen = [];
        for (const edge of city.gates[view.index][1]) {
          const [p, q] = edge.map((n) => data.nodes[n]),
            x = (X(p) + X(q)) / 2,
            y = (Y(p) + Y(q)) / 2;
          if (seen.some(([a, b]) => Math.hypot(a - x, b - y) < 18)) continue;
          seen.push([x, y]);
          for (const [line, ink] of [
            [7, "tint"],
            [3.5, "ink"],
          ]) {
            ctx.beginPath();
            ctx.moveTo(x - 7, y - 7);
            ctx.lineTo(x + 7, y + 7);
            ctx.moveTo(x + 7, y - 7);
            ctx.lineTo(x - 7, y + 7);
            ctx.strokeStyle = color(ink);
            ctx.lineWidth = line;
            ctx.stroke();
          }
        }
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 14px system-ui";
      for (const [p, name] of [
        [path[0], "A"],
        [path.at(-1), "B"],
      ]) {
        ctx.beginPath();
        ctx.arc(X(p), Y(p), 12, 0, 7);
        ctx.fillStyle = color("ink");
        ctx.fill();
        ctx.fillStyle = color("page");
        ctx.fillText(name, X(p), Y(p) + 1);
      }
    }),
  );
}

/** Rows of every possible trip with one assumption changed at a time. */
function robust() {
  const { city, key, index } = view,
    { group } = state;
  let lines, note, range;
  if (city.sky) {
    const all = data.buildings.length;
    lines = [0.5, 1, 1.1, 1.5, 2.5].map((guess) => {
      const counts = grouped(rows({ ...base, guess })).map((r) => r.length);
      const label =
        guess === 1
          ? tr("추정 그대로", "As estimated", "推定のまま")
          : tr("추정 높이 ×", "Estimates ×", "推定の高さ×") + number(guess, 1);
      return {
        label,
        counts,
        number: all - counts[0],
        middle: number(all - counts[0]),
        last: number(counts[group]),
      };
    });
    const now = lines[1].number;
    range = [now * 0.9, now * 1.1];
    note = tr(
      "▲▼ 추정 그대로일 때보다 10% 넘게 다른 값입니다.",
      "▲▼ More than 10% away from the estimates as they are.",
      "▲▼ 推定のままより10%を超えて違う値です。",
    );
  } else {
    const area = (size) => ranges[key].areas[tries.size.indexOf(size)];
    const line = (label, options) => {
      const now = { ...base, ...options },
        { pairs, policies } = area(now.size),
        own = policies[index],
        counts = own.all[speedIndex(city, now)];
      return {
        label,
        counts,
        number: (counts[group] / pairs) * 240,
        middle: duration(own.mean * pace(city, now)),
        last: share(counts[group] / pairs),
      };
    };
    const car = (speed) =>
      line(
        tr(`자동차 ${speed} km/h`, `Cars at ${speed} km/h`, `車${speed} km/h`),
        { car: speed },
      );
    const walk = (speed) =>
      line(
        tr(
          `걷기 ${speed} km/h`,
          `Walking at ${speed} km/h`,
          `徒歩${speed} km/h`,
        ),
        { walk: speed },
      );
    lines = [
      line(tr("기본 가정", "Default", "標準の前提"), {}),
      ...(city.walk
        ? [car(10), car(20), walk(4), walk(6)]
        : [car(20), car(50)]),
      line(tr("좁은 구역", "Smaller areas", "狭い範囲"), { size: 0.75 }),
      line(tr("넓은 구역", "Larger areas", "広い範囲"), { size: 1.25 }),
      ...(ranges[key].queues ?? []).map(({ cars, capacity, policies }) => {
        const { mean, all } = policies[index];
        return {
          label:
            tr(
              `다리 앞 정체, 차 ${number(cars)}대`,
              `Queues, ${number(cars)} cars`,
              `橋の渋滞、車${number(cars)}台`,
            ) +
            (capacity === 1
              ? ""
              : tr(
                  `, 다리 용량 ${capacity}배`,
                  `, ${capacity}× bridge capacity`,
                  `、橋の容量${capacity}倍`,
                )),
          counts: all,
          names: ["sooner", ...view.names.map((_, i) => "late-" + i)],
          number: (all[group + 1] / cars) * 240,
          middle: duration(mean),
          last: share(all[group + 1] / cars),
        };
      }),
    ];
    range = area(1).policies[index].sample[speedIndex(city, base)][group];
    note = tr(
      `▲▼ 240건을 다시 뽑을 때 생기는 차이(${between(range)}건)를 벗어난 값입니다. 모든 줄은 가능한 모든 통행으로 계산했습니다.`,
      `▲▼ Beyond what drawing 240 trips again gives (${between(range)} trips). Every row counts all possible trips.`,
      `▲▼ 240件を引き直すと生じる差(${between(range)}件)を超える値です。どの行も可能なすべての移動で計算しました。`,
    );
    if (ranges[key].queues)
      note += tr(
        " 정체 줄은 차가 다리 앞에서 차례를 기다리는 별도 모형이고, 초록은 오히려 빨라진 차입니다.",
        " The queue rows come from a separate model in which cars wait in line at the bridges. Green marks cars that got through sooner.",
        " 渋滞の行は、車が橋の前で順番を待つ別のモデルです。緑はかえって早く着いた車です。",
      );
  }
  const differs = (line) =>
    line.number < range[0] ? "▼" : line.number > range[1] ? "▲" : "";
  const found = lines.filter(differs).map(({ label }) => label);
  write(
    $("verdict"),
    found.length
      ? tr("**달라지는 경우:** ", "**It changes with:** ", "**変わる場合:** ") +
          found.join(tr(" · ", " · ", " · "))
      : tr(
          "**아래 가정에서는 달라지지 않습니다.**",
          "**None of these assumptions changes it.**",
          "**下の前提では変わりません。**",
        ),
  );
  $("mark").textContent = note;
  const head = [
    tr("가정", "Assumption", "前提"),
    "",
    city.sky ? tr("낮아짐", "Lowered", "低くなる") : tr("평균", "Mean", "平均"),
    brief(group),
  ];
  table(
    $("tries"),
    head,
    lines.map((line) => {
      const mark = differs(line),
        cells = [line.middle, line.last].map((text) => element("td", text)),
        cell = cells[city.sky ? 0 : 1];
      if (mark) {
        cell.className = "mark";
        cell.textContent = mark + " " + cell.textContent;
      }
      const wide = element("td", "", "wide");
      wide.append(stack(line.counts, line.names));
      return [line.label, wide, ...cells];
    }),
  );
}
function table(node, head, lines) {
  const body = document.createElement("tbody"),
    top = document.createElement("thead"),
    first = top.insertRow();
  head.forEach((text, i) => {
    const cell = element("th", text);
    cell.scope = "col";
    if (i === 1) cell.className = "wide";
    first.append(cell);
  });
  for (const [label, ...cells] of lines) {
    const row = body.insertRow(),
      name = element("th", label);
    name.scope = "row";
    row.append(name, ...cells);
  }
  node.replaceChildren(top, body);
}

/** Which policy of the city has the larger effect, and whether that holds. */
function order() {
  const { city, key } = view;
  const several = city.sky || city.gates.length > 1;
  $("order").hidden = !several;
  if (!several) return;
  if (city.sky) {
    $("orderTitle").textContent = tr(
      "어떤 제한이 더 많이 낮출까?",
      "Which limit lowers more?",
      "どの制限がより多く下げる？",
    );
    write(
      $("winner"),
      tr(
        "**순위는 바뀌지 않습니다.** 제한이 낮을수록 항상 더 많이 낮아집니다.",
        "**The order holds.** A lower limit always lowers at least as much.",
        "**順位は変わりません。** 制限が低いほど必ず多く低くなります。",
      ),
    );
    $("orderNote").textContent = "";
    table(
      $("ranking"),
      [
        tr("제한", "Limit", "制限"),
        "",
        tr("낮아짐", "Lowered", "低くなる"),
        tr("평균", "Mean", "平均"),
      ],
      caps.map((cap, i) => {
        const list = cases(data, city, i, state),
          counts = grouped(list).map((rows) => rows.length),
          wide = element("td", "", "wide");
        wide.append(stack(counts));
        return [
          cap + " m",
          wide,
          element("td", number(list.length - counts[0])),
          element("td", value(sum(list.map((row) => row.value)) / list.length)),
        ];
      }),
    );
    return;
  }
  const names = policies[key].map(({ name }) => tr(...name)),
    { areas, queues } = ranges[key],
    { wins } = areas[1];
  const settled = areas.every(({ wins }) => Math.max(...wins) >= 950);
  $("orderTitle").textContent = tr(
    "어느 쪽을 닫는 게 더 늦을까?",
    "Which closure delays more?",
    "どちらを閉じると遅れが大きい？",
  );
  const lead = wins[0] >= wins[1] ? 0 : 1,
    times = number(wins[lead]);
  write(
    $("winner"),
    settled
      ? tr(
          `**순위는 바뀌지 않습니다.** 240건을 1,000번 뽑으면 ${times}번 모두 ${names[lead]} 쪽이 더 늦습니다.`,
          `**The order holds.** ${capital(names[lead])} delays more in ${times} of 1,000 draws of 240 trips.`,
          `**順位は変わりません。** 240件を1,000回引くと、${times}回とも${names[lead]}のほうが遅れます。`,
        )
      : tr(
          `**순위를 정할 수 없습니다.** 240건을 1,000번 뽑으면 ${number(wins[0])}번은 ${names[0]}, ${number(wins[1])}번은 ${names[1]} 쪽이 더 늦습니다.`,
          `**The order is not settled.** In 1,000 draws of 240 trips, ${names[0]} delays more ${number(wins[0])} times and ${names[1]} ${number(wins[1])} times.`,
          `**順位は決められません。** 240件を1,000回引くと、${number(wins[0])}回は${names[0]}、${number(wins[1])}回は${names[1]}のほうが遅れます。`,
        ),
  );
  const cells = (means) =>
    means.map((mean, i) =>
      element("td", duration(mean), mean > means[1 - i] ? "more" : "less"),
    );
  const speed = pace(city, base);
  const labels = [
    tr("좁은 구역", "Smaller areas", "狭い範囲"),
    tr("기본 구역", "Default areas", "標準の範囲"),
    tr("넓은 구역", "Larger areas", "広い範囲"),
  ];
  const lines = areas.map(({ wins, policies }, i) => {
    const wide = element("td", "", "wide");
    wide.append(stack(wins, ["first", "second"]));
    wide.title = names.map((name, k) => `${name} ${wins[k]}`).join(" · ");
    return [
      labels[i],
      wide,
      ...cells(policies.map(({ mean }) => mean * speed)),
    ];
  });
  for (const { cars, capacity, policies } of queues ?? [])
    if (capacity === 1)
      lines.push([
        tr(
          `정체, 차 ${number(cars)}대`,
          `Queues, ${number(cars)} cars`,
          `渋滞、車${number(cars)}台`,
        ),
        element("td", "", "wide"),
        ...cells(policies.map(({ mean }) => mean)),
      ]);
  table(
    $("ranking"),
    [tr("평균 지연", "Mean delay", "平均の遅れ"), "", ...names],
    lines,
  );
  $("ranking")
    .querySelectorAll("thead th:nth-child(n + 3)")
    .forEach((cell, i) => (cell.className = "dot " + ["first", "second"][i]));
  const recorded = city.gates.map((_, i) => {
    const list = timed(experiment(data.nodes, city, i), city, base);
    return duration(sum(list.map((row) => row.value)) / list.length);
  });
  $("orderNote").textContent = tr(
    `막대는 1,000번 중 더 늦은 쪽입니다. 첫 표본 240건의 평균은 ${names[0]} ${recorded[0]}, ${names[1]} ${recorded[1]}입니다. 자동차 속도는 두 값을 같은 비율로 바꿉니다.`,
    `The bars split the 1,000 draws by the closure that delays more. In the first 240 trips the means are ${recorded[0]} for ${names[0]} and ${recorded[1]} for ${names[1]}. Car speed scales both alike.`,
    `棒は1,000回のうち遅れが大きかったほうの割合です。最初の240件の平均は${names[0]}${recorded[0]}、${names[1]}${recorded[1]}です。車の速さは両方を同じ割合で変えます。`,
  );
  if (settled) {
    const other = element(
      "a",
      tr(
        "순위가 바뀌는 예: 런던",
        "Where the order changes: London",
        "順位が変わる例: ロンドン",
      ),
    );
    other.href = "#london-0";
    $("orderNote").append(" ", other);
  }
}
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// Controls. They are built once for a policy, so a drag is not interrupted.
const labels = {
  car: () => tr("자동차 속도", "Car speed", "車の速さ"),
  walk: () => tr("걷는 속도", "Walking speed", "歩く速さ"),
  size: () => tr("출발·도착 구역", "Start and end areas", "出発・到着の範囲"),
  draw: () => tr("통행 240건", "The 240 trips", "240件の移動"),
  guess: () => tr("추정한 높이", "Estimated heights", "推定した高さ"),
};
function control(name) {
  const node = element("div", "", "control"),
    label = element("span", labels[name]()),
    output = document.createElement("output");
  node.dataset.name = name;
  label.id = "label-" + name;
  node.append(label, output);
  if (name === "size") {
    const group = element("div", "", "choices");
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", label.id);
    [
      tr("좁게", "Smaller", "狭く"),
      tr("기본", "Default", "標準"),
      tr("넓게", "Larger", "広く"),
    ].forEach((text, i) => {
      const button = element("button", text);
      button.onclick = () => assume({ size: tries.size[i] });
      group.append(button);
    });
    node.append(group);
  } else if (name === "draw") {
    const button = element("button", tr("다시 뽑기", "Draw again", "引き直す"));
    button.onclick = () =>
      assume({ draw: (state.draw % tries.draw.length) + 1 });
    node.append(button);
  } else {
    const range = document.createElement("input");
    range.type = "range";
    range.max = tries[name].length - 1;
    range.setAttribute("aria-labelledby", label.id);
    range.oninput = () => assume({ [name]: tries[name][range.value] });
    node.append(range);
  }
  return node;
}
function sync(name) {
  const node = $("controls").querySelector(`[data-name="${name}"]`),
    now = state[name];
  const text = {
    car: `${now} km/h`,
    walk: `${now} km/h`,
    size: "",
    draw: tr(`${now}번째 표본`, `sample ${now}`, `標本${now}`),
    guess: "×" + number(now, now % 1 && (now * 10) % 1 ? 2 : 1),
  }[name];
  node.querySelector("output").textContent = text;
  const range = node.querySelector("input");
  if (range) {
    range.value = tries[name].indexOf(now);
    range.setAttribute("aria-valuetext", text);
  }
  if (name === "size")
    node
      .querySelectorAll("button")
      .forEach((button, i) =>
        button.setAttribute("aria-pressed", String(tries.size[i] === now)),
      );
}
function assume(options) {
  Object.assign(state, options);
  // Another sample or area has other trips under the same numbers.
  if ("draw" in options || "size" in options) state.trip = null;
  update();
}
function update() {
  view.list = rows(state);
  view.mean = sum(view.list.map((row) => row.value)) / view.list.length;
  profile();
  render();
  if (view.city.sky) order();
  history.replaceState(null, "", address(state.scenario, state.trip));
}
/** Show one row and the class it belongs to. */
function pick(row) {
  if (!row) return;
  const group = bin(row.value, view.cuts);
  const moved = group !== state.group;
  Object.assign(state, { trip: row.id, group });
  render();
  if (moved) robust();
  history.replaceState(null, "", address(state.scenario, state.trip));
}

/** Words that stay the same while a policy is open. */
function words() {
  document.title = tr(
    "정책 효과 · Parallel Cities",
    "Policy effects · Parallel Cities",
    "政策の効果 · Parallel Cities",
  );
  siteLinks($("pages"));
  const texts = {
    question: tr(
      "가정을 바꿔도 같은 결론일까?",
      "Does the result survive other assumptions?",
      "前提を変えても同じ結論か？",
    ),
    lede: tr(
      "실제 지도 위의 가상 실험입니다. 예측이 아닙니다.",
      "Simulated on real maps. Not a forecast.",
      "地図上の仮想実験です。予測ではありません。",
    ),
    reset: tr("기본으로", "Reset", "標準に戻す"),
    cutoff: tr("10% 경계 보기", "Show the 10% mark", "10%の境目を見る"),
    caseLink: tr(
      "이 화면의 링크 복사",
      "Copy link to this view",
      "この画面のリンクをコピー",
    ),
    sources: tr("자료와 방법", "Data and method", "データと方法"),
    repo: tr(
      "GitHub에서 소스 보기",
      "Source on GitHub",
      "GitHubでソースを見る",
    ),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  const names = {
    scenario: tr("도시와 정책", "City and policy", "都市と政策"),
    prev: tr("이전", "Previous", "前へ"),
    next: tr("다음", "Next", "次へ"),
    position: tr(
      "영향이 큰 순서로 넘기기",
      "Go through all, largest effect first",
      "影響の大きい順にたどる",
    ),
    bins: tr("구간 선택", "Choose a class", "区間を選ぶ"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  $("bins").setAttribute("role", "group");
  menu.replaceChildren(
    ...[...choices].map(([id, { key, city, index }]) => {
      const title = city.sky
        ? tr(
            `${caps[index]} m 높이 제한`,
            `${caps[index]} m height limit`,
            `高さ${caps[index]} mまで`,
          )
        : tr(...policies[key][index].title);
      return new Option(`${tr(...cityNames[key])} · ${title}`, id);
    }),
  );
  menu.value = state.scenario;
}
function open() {
  const { city } = view,
    { sky, walk } = city;
  view.cuts = sky ? heightCuts : timeCuts;
  view.names = sky
    ? ["0", "<12", "12–24", "24–50", "50–100", "100+"]
    : ["0", "<1", "1–3", "3–5", "5–10", "10–20", "20+"];
  $("metric").textContent = sky
    ? tr("낮아지는 높이 (m)", "Metres removed", "低くなる高さ (m)")
    : walk
      ? tr("더 걸리는 시간 (분)", "Extra minutes", "長くなる時間 (分)")
      : tr("늦어지는 시간 (분)", "Minutes late", "遅れる時間 (分)");
  $("bins").style.setProperty("--cells", view.names.length);
  $("bins").replaceChildren(
    ...view.names.map((name, i) => {
      const button = element("button", "", "late-" + i);
      button.append(element("span", name), element("strong", ""));
      button.onclick = () => pick(view.groups[i][0]);
      return button;
    }),
  );
  $("controls").replaceChildren(...uses(city).map(control));
  $("robustTitle").textContent = tr(
    "가정을 하나씩 바꾸면",
    "One assumption at a time",
    "前提を一つずつ変えると",
  );
  $("method").textContent = sky
    ? tr(
        "건물 형상은 OpenStreetMap에서 가져왔고 서로 겹치는 부분이 있어 실제 건물 수와 다릅니다. 높이가 없는 형상에는 층수×3.1 m나 건물 종류별 값을 넣었습니다. 실제 규제의 효과를 예측할 수 없습니다.",
        "Building shapes come from OpenStreetMap. Some overlap, so they are not a count of buildings. Shapes without a height were given 3.1 m per floor or a value for their type. This cannot predict the effect of a real rule.",
        "建物の形はOpenStreetMapのもので、重なる部分があり実際の棟数とは違います。高さのない形には階数×3.1 mか種類ごとの値を入れました。実際の規制の効果は予測できません。",
      )
    : tr(
        "통행은 모두 가상입니다. 정해 둔 구역에서 출발지 12곳과 도착지 20곳을 뽑아 240건을 만들고, 다닐 수 있는 길의 최단 거리로 시간을 계산합니다. 혼잡과 신호, 일방통행은 넣지 않았습니다. 실제 교통량이나 정책 효과의 예측으로 쓸 수 없습니다.",
        "Every trip is synthetic. 12 starts and 20 ends drawn from fixed areas make 240 trips, timed along the shortest road left open. Congestion, signals and one-way streets are left out. This is not traffic data and cannot forecast a policy.",
        "移動はすべて仮想です。決めた範囲から出発地12か所と到着地20か所を選んで240件とし、通れる道の最短距離で時間を計算します。混雑、信号、一方通行は含みません。実際の交通量や政策効果の予測には使えません。",
      );
  view.list = rows(state);
  view.mean = sum(view.list.map((row) => row.value)) / view.list.length;
  main.hidden = false;
  profile();
  render();
  robust();
  order();
}

let revision = 0;
async function refresh() {
  const token = ++revision;
  state = read();
  const choice = choices.get(state.scenario);
  menu.value = state.scenario;
  main.setAttribute("aria-busy", "true");
  if (main.hidden)
    $("state").textContent = tr("불러오는 중…", "Loading…", "読み込み中…");
  try {
    const [city, computed] = await Promise.all([
      load(choice.key + ".json"),
      load("effects.json"),
    ]);
    if (token !== revision) return;
    data = city;
    ranges = computed;
    routed = new Map();
    view = { ...choice };
    $("state").textContent = "";
    open();
    main.dataset.scenario = state.scenario;
    main.removeAttribute("aria-busy");
  } catch (error) {
    if (token !== revision) return;
    console.error(error);
    $("state").textContent = tr(
      "자료를 불러오지 못했습니다. 새로고침해 주세요.",
      "The data did not load. Please reload the page.",
      "データを読み込めませんでした。再読み込みしてください。",
    );
  }
}
menu.onchange = () => {
  const { city } = choices.get(menu.value);
  const kept = uses(city)
    .filter((name) => state[name] !== base[name])
    .map((name) => `&${name}=${state[name]}`);
  location.hash = menu.value + kept.join("");
};
$("reset").onclick = () => {
  // A trip keeps its number only while the sample and the areas stay.
  const same = state.size === base.size && state.draw === base.draw;
  Object.assign(state, base, same ? {} : { trip: null });
  update();
};
$("position").oninput = () => pick(view.list[$("position").value]);
$("cutoff").onclick = () => pick(view.list[view.top.top - 1]);
for (const [id, step] of [
  ["prev", -1],
  ["next", 1],
])
  $(id).onclick = () => {
    const chosen = view.groups[state.group],
      at = chosen.indexOf(view.row) + step;
    pick(chosen[(at + chosen.length) % chosen.length]);
  };
$("caseLink").onclick = async (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const link = $("caseLink");
  try {
    await navigator.clipboard.writeText(link.href);
    link.textContent = tr("복사했습니다", "Copied", "コピーしました");
  } catch {
    // Without a clipboard the address bar already holds the link.
    location.href = link.href;
    link.textContent = tr(
      "주소창의 링크를 복사하세요",
      "Copy it from the address bar",
      "アドレスバーのリンクをコピーしてください",
    );
  }
};
window.onhashchange = refresh;
new ResizeObserver(() => view?.row && draw()).observe(canvas);
matchMedia("(prefers-color-scheme: dark)").onchange = () => view?.row && draw();
state = read();
languageMenu($("language"), () => {
  words();
  if (view?.row) open();
});
words();
refresh();
