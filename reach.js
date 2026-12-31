import {
  $,
  lang,
  t,
  put,
  pressed,
  announce,
  dark,
  motion,
  chrome,
  group,
  dialog,
  address,
  args,
  saveFile,
  jumpTop,
  icon,
  guideLink,
} from "./world-ui.js";
import {
  network,
  parse,
  names,
  evaluate,
  limits,
  choices,
  modes,
  routes,
} from "./reach-model.js";
import { city, labels, sourceLinks } from "./reach-text.js";
import { streets3D } from "./reach-stage.js";
const s = parse(location.search),
  alphabet = "ABCDE";
const name = (id) => city(id).name;
const options = (mode) => Array.from({ length: choices(mode) }, (_, i) => i);
const metric = (d) => n(Math.round(d)) + " m";
const n = (x) => x.toLocaleString(lang);
const diff = (x, y) => Math.round(y) - Math.round(x);
const row = () => study.rows[s.i];
const statusClass = (r) =>
  r.first !== r.last ? "change" : r.last ? "ok" : "out";
const code = (i) => String(i + 1).padStart(2, "0");
const isMobile = matchMedia("(max-width:739px)");
let study,
  ui,
  gl,
  failed = false,
  frame = 0,
  before = null,
  playing = false,
  progress = 0,
  focusKey = "",
  manual = new URLSearchParams(location.search).has("origin");
const showNotes = dialog("notes", "closeNotes", "method", visibility);
function save() {
  $("navGuide").href = guideLink("streets", s.id, s.i);
  address({
    city: s.id,
    mode: s.mode,
    limit: s.limit,
    choice: s.choice,
    origin: s.i,
    view: s.view,
  });
}
function relocate() {
  const panel = document.querySelector(".controls");
  if (isMobile.matches) $("stage").append(panel);
  else $("decision").insertBefore(panel, $("insight"));
}
isMobile.addEventListener("change", relocate);
relocate();

function marker(anchor, a, b, w, h) {
  if (s.view === "map") return;
  const list = [];
  const near = (p) =>
    p && Math.abs(p[0] - anchor[0]) < 33 && Math.abs(p[1] - anchor[1]) < 23;
  const joinFirst = near(a),
    joinLast = near(b);
  const join = joinFirst
    ? alphabet[study.fixed]
    : joinLast
      ? alphabet[study.other]
      : "";
  for (const [id, point, title] of [
    ["startLabel", anchor, code(s.i) + (join ? " · " + join : "")],
    ["firstLabel", joinFirst ? null : a, alphabet[study.fixed]],
    ["lastLabel", joinLast ? null : b, alphabet[study.other]],
  ]) {
    const node = $(id);
    node.hidden =
      !point ||
      point[0] < 8 ||
      point[1] < 0 ||
      point[0] > w - 8 ||
      point[1] > h;
    if (node.hidden) continue;
    let x = point[0],
      y = point[1] - 6;
    if (
      y < 30 ||
      (y < 72 && (x < 144 || x > w - 112)) ||
      list.some(([u, v]) => Math.abs(x - u) < 30 && Math.abs(y - v) < 23)
    ) {
      node.hidden = true;
      continue;
    }
    node.textContent = title;
    node.style.left =
      Math.min(
        w - (title.length > 3 ? 30 : 19),
        Math.max(title.length > 3 ? 30 : 19, x),
      ) + "px";
    node.style.top = y + "px";
    list.push([x, y]);
  }
}
function visibility() {
  gl?.active(s.view === "scene" && !$("notes").open && !document.hidden);
}
function view() {
  if (s.view === "scene" && !gl && !failed) {
    try {
      const canvas = $("model");
      if (
        !canvas.getContext("webgl2", {
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
        })
      )
        throw Error("no WebGL2");
      gl = streets3D(canvas, marker, select);
    } catch {
      failed = true;
    }
  }
  if (failed) s.view = "map";
  const map = s.view === "map";
  for (const id of ["model", "toolbar", "anchors"]) $(id).hidden = map;
  $("overhead").hidden = !map;
  $("scene").disabled = failed;
  pressed($("map"), map);
  pressed($("scene"), !map);
  put(
    "modelLabel",
    map
      ? failed
        ? t("3D 미지원 · 평면도", "3D unavailable · Map", "3D非対応 · 平面図")
        : t("평면도 · 북쪽 ↑", "Map · North ↑", "平面図 · 北 ↑")
      : t(
          "드래그로 회전 · 점 선택",
          "Drag to orbit · Pick a dot",
          "ドラッグで回転 · 点を選択",
        ),
  );
  visibility();
}
function svgPath(coords) {
  return "M" + coords.join(" ") + "Z";
}
function overhead() {
  const { net, rows, current, alt } = study;
  const key = s.id;
  if (focusKey !== key) {
    const vec = net.segments
      .map(({ a, b }) => "M" + net.xy[a].join(",") + "L" + net.xy[b].join(","))
      .join("");
    const polygons = (kind, fill) =>
      `<path fill="${fill}" d="${net[kind].map(svgPath).join("")}"/>`;
    $("overhead").innerHTML =
      `<svg viewBox="-628 -633 1256 1266" aria-hidden="true">
   <rect x="-600" y="-600" width="1200" height="1200" fill="var(--slab)"/>
   ${polygons("water", "var(--sea)")}${polygons("green", "var(--urban)")}${polygons("blocks", "var(--roof)")}
   <path d="${vec}" stroke="var(--street)" stroke-width="6" stroke-linecap="round" fill="none"/>
   <defs><clipPath id="square"><rect x="-600" y="-600" width="1200" height="1200"/></clipPath></defs>
   <g id="trails"></g></svg>`;
    focusKey = key;
  }
  const [a, b] = net.xy[current.site],
    legs = routes(study, s.i);
  const path = (k) => legs[k].map((v) => v.join(",")).join(" ");
  const zone = s.mode === "closed" ? net.segments[alt.skip] : null;
  const [startX, startZ] = net.xy[row().node];
  function point(pos, label, bg) {
    const offset =
      bg === "#007368" && Math.hypot(startX - pos[0], startZ - pos[1]) < 68;
    if (offset) {
      const gap = pos[0] >= startX ? 68 : -68,
        dir = pos[0] > 490 ? -1 : pos[0] < -490 ? 1 : Math.sign(gap);
      return `<g transform="translate(${pos[0]} ${pos[1]})" pointer-events="none"><line stroke="${bg}" stroke-width="6" x2="${dir * 65}" y2="-46"/><circle cx="${dir * 65}" cy="-46" r="29" fill="${bg}" stroke="white" stroke-width="4"/><text x="${dir * 65}" y="-46" text-anchor="middle" dominant-baseline="central" fill="white" font-size="32" font-weight="750">${label}</text></g>`;
    }
    return `<g transform="translate(${pos[0]} ${pos[1]})" pointer-events="none"><circle r="29" fill="${bg}" stroke="white" stroke-width="4"/><text text-anchor="middle" dominant-baseline="central" fill="white" font-size="32" font-weight="750">${label}</text></g>`;
  }
  $("trails").innerHTML =
    `${s.mode === "radius" ? `<circle cx="${a}" cy="${b}" r="${s.limit}" stroke="var(--old)" stroke-width="6" fill="none" clip-path="url(#square)"/>` : ""}
 <polyline id="lineA" fill="none" stroke="var(--old)" stroke-dasharray="21 12" stroke-width="13" points="${path("a")}"/>
 <polyline id="lineB" fill="none" stroke="var(--line)" stroke-linejoin="round" stroke-width="11" points="${path("b")}"/>
 ${rows.map((r) => `<circle cx="${net.xy[r.node][0]}" cy="${net.xy[r.node][1]}" data-o="${r.i}" fill="var(--${r.first !== r.last ? "change" : r.last ? "line" : "off"})" stroke="var(--paper)" stroke-width="3" r="13"/>`).join("")}
 ${zone ? `<path d="M${net.xy[zone.a]}L${net.xy[zone.b]}" fill="none" stroke="#ef613b" stroke-width="13"/><path d="M-19 -19L19 19M-19 19L19 -19" transform="translate(${zone.centre[0]} ${zone.centre[1]})" fill="none" stroke="#c64719" stroke-width="13"/>` : ""}
 ${point([a, b], alphabet[study.fixed], "#007368")}
 ${alt.site !== current.site ? point(net.xy[alt.site], alphabet[study.other], "#007368") : ""}
 ${point(net.xy[row().node], code(s.i), "#31579d")}
 <circle id="dotA" stroke="white" stroke-width="4" fill="var(--old)" r="14" pointer-events="none"/>
 <circle id="dotB" stroke="white" stroke-width="4" fill="var(--line)" r="14" pointer-events="none"/>`;
}
$("overhead").onclick = (event) => {
  const o = event.target.getAttribute("data-o");
  if (o !== null) select(Number(o));
};
function stage() {
  if (s.view === "map") overhead();
  else gl?.set(study, s.i, dark);
}
for (const id of ["map", "scene"])
  $(id).onclick = () => {
    s.view = id;
    view();
    stage();
    paint();
    save();
  };
for (const id of ["in", "out", "top", "reset"])
  $(id).onclick = () => gl?.control(id === "top" ? "above" : id);
$("model").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  failed = true;
  view();
  stage();
  paint();
  save();
});
$("model").addEventListener("webglcontextrestored", () => {
  failed = false;
  gl?.dispose();
  gl = null;
  s.view = "scene";
  view();
  stage();
  paint();
  save();
});
$("model").onkeydown = (e) => {
  const command = new Map([
    ["ArrowUp", "up"],
    ["ArrowDown", "down"],
    ["ArrowLeft", "left"],
    ["ArrowRight", "right"],
    ["+", "in"],
    ["=", "in"],
    ["-", "out"],
    ["0", "reset"],
    ["Home", "reset"],
  ]).get(e.key);
  if (command) {
    e.preventDefault();
    gl?.control(command);
  }
};

function paint() {
  const phase = !motion && playing ? Math.floor(progress * 12) / 12 : progress;
  const { a, b } = row(),
    distance = phase * Math.max(a, b);
  const value = metric(distance);
  $("position").value = String(Math.round(phase * 1000));
  $("position").setAttribute("aria-valuetext", value);
  if (value !== $("distance").textContent) put("distance", value);
  for (const [letter, total] of [
    ["A", a],
    ["B", b],
  ]) {
    const fraction = total ? Math.min(1, distance / total) : 1;
    $("done" + letter).style.width = fraction * 100 + "%";
    if (s.view === "map") {
      const line = $("line" + letter),
        dot = $("dot" + letter);
      const point = line.getPointAtLength(fraction * line.getTotalLength());
      dot.setAttribute("cx", point.x);
      dot.setAttribute("cy", point.y);
      dot.setAttribute(
        "opacity",
        progress > 0.001 && progress < 0.999 ? "1" : "0",
      );
    }
  }
  if (s.view === "scene") gl?.at(phase);
}
function playLabel() {
  const value = playing
    ? t("정지", "Pause", "停止")
    : progress === 1
      ? t("다시", "Replay", "再生")
      : t("재생", "Play", "再生");
  put("play", value);
  announce(
    "play",
    playing
      ? t("경로 비교 일시 정지", "Pause comparison", "経路比較を一時停止")
      : t(
          "두 경로를 같은 속도로 이동",
          "Trace both paths at equal speed",
          "同じ速さで2つの経路を進む",
        ),
  );
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  before = null;
  playing = false;
  playLabel();
}
function tick(now) {
  if (!playing) return;
  if (before !== null)
    progress = Math.min(
      1,
      progress +
        (Math.min(100, now - before) * Number($("speed").value)) / 8400,
    );
  before = now;
  paint();
  if (progress === 1) stop();
  else frame = requestAnimationFrame(tick);
}
$("play").onclick = () => {
  if (playing) {
    stop();
    return;
  }
  if (progress === 1) progress = 0;
  playing = true;
  playLabel();
  frame = requestAnimationFrame(tick);
};
$("position").oninput = () => {
  progress = Number($("position").value) / 1000;
  stop();
  paint();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  visibility();
});
$("method").onclick = () => {
  stop();
  showNotes();
};
function distanceText(r) {
  const delta = diff(r.a, r.b);
  if (!delta && Math.abs(r.change) > 0.001) return "< 1 m";
  return (delta > 0 ? "+" : delta < 0 ? "−" : "") + metric(Math.abs(delta));
}
function select(i, pin = true) {
  if (!Number.isInteger(i) || !study.rows[i]) return;
  s.i = i;
  manual = pin;
  progress = 0;
  stop();
  const r = row();
  $("pick").value = String(i);
  for (const button of $("dots").children)
    pressed(button, Number(button.dataset.index) === i);
  put("pastDist", metric(r.a));
  put("newDist", metric(r.b));
  put("extraDist", distanceText(r));
  put(
    "newName",
    s.mode === "second"
      ? ui.b + " · " + alphabet[r.tree === study.current ? 0 : study.other]
      : ui.b,
  );
  announce(
    "model",
    t(
      name(s.id) +
        " · 출발점 " +
        code(i) +
        ". 방향키로 회전, +와 −로 확대와 축소, 0으로 처음 보기.",
      name(s.id) +
        " · Origin " +
        code(i) +
        ". Arrows to orbit, + and − to zoom, 0 to reset.",
      name(s.id) +
        " · 出発点" +
        code(i) +
        "。矢印キーで回転、＋と−で拡大縮小、0で初期表示。",
    ),
  );
  stage();
  paint();
  save();
}
$("pick").onchange = () => select(Number($("pick").value));
$("highlight").onclick = () => select(study.focus, false);
function update(values, fromDeck = false) {
  const old = document.activeElement,
    parent = old?.parentElement?.id,
    focus = old?.dataset.option;
  if (values.id && s.id !== values.id) manual = false;
  Object.assign(s, values);
  progress = 0;
  stop();
  study = evaluate(s.id, s.mode, s.choice, s.limit);
  if (!manual) s.i = study.focus;
  render();
  if (fromDeck) {
    jumpTop();
    $("city").focus({ preventScroll: true });
  } else if (parent && focus !== undefined)
    $(parent).children[Number(focus)]?.focus({ preventScroll: true });
}
$("city").onchange = () => update({ id: $("city").value });
$("next").onclick = () =>
  update({ id: names[(names.indexOf(s.id) + 1) % names.length] });
const symbol = [
  icon(
    '<circle cx="12" cy="12" r="9"/><path d="M12 12 19 6M4 9l6 1-1 6 5 1 1-5 6-1"/>',
  ),
  icon(
    '<path d="M13 12a5 5 0 1 0-10 0c0 3 5 8 5 8s5-5 5-8ZM18 4v9M14 8h8"/><circle cx="8" cy="12" r="1.5"/>',
  ),
  icon('<path d="M4 18v-7a6 6 0 0 1 12 0v8M12 15l4 5 4-5M2 12h5M2 16h5"/>'),
];
function controls() {
  $("city").innerHTML = names
    .map(
      (id) => `<option value="${id}">${name(id)} · ${city(id).code}</option>`,
    )
    .join("");
  $("city").value = s.id;
  put("question", ui.question);
  put("hint", ui.hint);
  group(
    "modes",
    modes.map((mode, i) => symbol[i] + labels({ ...study, mode }).title),
    modes.indexOf(s.mode),
    (i) => {
      if (modes[i] !== s.mode) update({ mode: modes[i], choice: 0 });
    },
  );
  group("limits", limits.map(metric), limits.indexOf(s.limit), (i) =>
    update({ limit: limits[i] }),
  );
  const scores = options(s.mode).map((i) => evaluate(s.id, s.mode, i, s.limit));
  const best = scores
    .slice()
    .sort(
      (a, b) => b.after - a.after || a.totalB - b.totalB || a.choice - b.choice,
    )[0];
  $("options").style.gridTemplateColumns =
    "repeat(" + scores.length + ",minmax(0,1fr))";
  const optionKey = (x) =>
    x.mode === "closed" ? code(x.choice) : alphabet[x.other];
  group(
    "options",
    scores.map(
      (x) => `<strong>${optionKey(x)}</strong><small>${x.after}/48</small>`,
    ),
    s.choice,
    (i) => update({ choice: i }),
  );
  for (const [i, btn] of Array.from($("options").children).entries()) {
    const x = scores[i];
    const txt = t(
      `${x.after}곳이 ${s.limit}m 이내`,
      `${x.after} origins within ${s.limit} m`,
      `${s.limit}m以内が${x.after}地点`,
    );
    btn.title = ui.knob + " " + optionKey(x) + " · " + txt;
    btn.setAttribute("aria-label", btn.title);
  }
  put("decisionLabel", ui.knob);
  put("choiceHelp", t("거리 기준 안에 드는 곳", "In range", "範囲内の地点数"));
  put("knob", t("거리 기준", "Distance limit", "距離の上限"));
  put(
    "status",
    t(
      `${name(s.id)} · ${s.limit}m 이내`,
      `${name(s.id)} · Within ${s.limit} m`,
      `${name(s.id)} · ${s.limit}m以内`,
    ),
  );
  put(
    "smallResult",
    t("범위 안", "In range", "範囲内") +
      ` · ${study.before} → ${study.after} / 48`,
  );
  $("result").className = study.after < study.before ? "negative" : "";
  $("result").innerHTML =
    `<b>${study.before} → <strong>${study.after}</strong> <em>/ 48</em></b><span>${ui.result}</span>`;
  $("bars").innerHTML = [
    [ui.a, study.before, "old"],
    [ui.b, study.after, "option"],
  ]
    .map(
      ([lbl, value, cls]) =>
        `<div class="topline"><span>${lbl}</span><b>${value} / 48</b></div><div class="rail"><i class="${cls}" style="width:${(value / 48) * 100}%"></i></div>`,
    )
    .join("");
  const site = optionKey(best);
  let extra = "";
  if (s.mode === "second" && best.after > study.after)
    extra = t(
      ` ${site}를 고르면 ${best.after}곳까지 늘어납니다.`,
      ` Try ${site} to cover ${best.after}.`,
      ` ${site}では${best.after}地点に増えます。`,
    );
  put("insight", ui.explanation + extra);
  $("dots").innerHTML = study.rows
    .map(
      (r) =>
        `<button class="${statusClass(r)}" data-index="${r.i}" title="${code(r.i)} · ${metric(r.a)} → ${metric(r.b)}" aria-label="${code(r.i)} · ${metric(r.a)} → ${metric(r.b)}">${code(r.i)}</button>`,
    )
    .join("");
  $("dots").onclick = (e) => {
    const btn = e.target.closest("button");
    if (btn) {
      select(Number(btn.dataset.index));
      if (isMobile.matches)
        $("sky").scrollIntoView({
          block: "start",
          behavior: motion ? "smooth" : "instant",
        });
    }
  };
  $("pick").innerHTML = study.rows
    .map((r) => `<option value="${r.i}">${code(r.i)}</option>`)
    .join("");
  put(
    "miniInfo",
    t("번호를 눌러 경로 비교", "Select a route", "番号を選んで比較"),
  );
  put("miniTitle", t("출발점 48곳", "48 origins", "48の出発点"));
  put("pointName", t("출발점", "Origin", "出発点"));
  put("highlight", t("차이 큰 곳 보기", "Show key change", "差が大きい地点"));
  put("pastName", ui.a);
  put("extraName", t("거리 변화", "Change", "距離の差"));
  const legend = [
    ["change", ui.diff],
    ["ok", t("둘 다 포함", "Both in range", "両方で圏内")],
    ["", t("둘 다 초과", "Both outside", "両方で圏外")],
  ];
  if (s.mode === "closed")
    legend.push(["blocked", t("공사 중", "Closure", "通行止め")]);
  $("legend").innerHTML = legend
    .map(([cls, text]) => `<span><i class="${cls}"></i>${text}</span>`)
    .join("");
}

function comparison() {
  put(
    "otherTitle",
    t(
      "같은 조건, 다른 동네",
      "Try the same test elsewhere",
      "同じ条件で別の街へ",
    ),
  );
  put(
    "explain",
    t(
      `도시마다 가로·세로 1.2km 구역 한 곳만 비교합니다. 막대는 ${s.limit}m 안에 드는 출발점 수입니다. 도시 전체의 접근성 순위는 아닙니다.`,
      `One 1.2 km square per city. Bars count sample origins within ${s.limit} m. Each square represents a neighbourhood, not citywide access.`,
      `比較するのは各都市の1.2km四方の一区画です。棒は${s.limit}m以内の出発点の数で、都市全体の順位ではありません。`,
    ),
  );
  group(
    "deck",
    names.map((id) => {
      const x = evaluate(id, s.mode, s.choice, s.limit);
      const bars = [x.before, x.after]
        .map(
          (value, i) =>
            `<rect x="0" y="${i * 18 + 1}" height="10" width="192" rx="5" fill="var(--wash)"/><rect x="0" y="${i * 18 + 1}" height="10" width="${value * 4}" rx="5" fill="${i ? "var(--line)" : "#eb995c"}"/>`,
        )
        .join("");
      return `<b>${name(id)} <span>${x.before} → ${x.after}</span></b>
    <svg aria-hidden="true" viewBox="0 0 192 32" preserveAspectRatio="none">${bars}</svg>
    <small>${ui.diff} · ${x.crossing} / 48</small>`;
    }),
    names.indexOf(s.id),
    (i) => update({ id: names[i] }, true),
    "data-place",
  );
}
function notes() {
  const { net } = study;
  put(
    "notesTitle",
    t("어떻게 비교했나요?", "How to read this", "比較の仕組み"),
  );
  const entries = [
    [
      t("한 동네에서 시작", "One neighbourhood", "対象にした街区"),
      t(
        `${name(s.id)} 한 구역의 실제 지도에서 도로 구간 ${n(net.segments.length)}개와 건물 윤곽 ${n(net.blocks.length)}개를 가져왔습니다. 건물 높이와 색, 수령함, 공사 구간은 설명용입니다. 실시간 영업·공사 정보는 포함하지 않습니다.`,
        `The ${name(s.id)} extract has ${n(net.segments.length)} street segments and ${n(net.blocks.length)} building outlines. Colours, heights, lockers and work zones are illustrative. There are no live service or closure reports.`,
        `${name(s.id)}の地図から道路${n(net.segments.length)}区間と建物の外形${n(net.blocks.length)}件を抽出。建物の高さや色、ロッカー、工事は仮の設定です。実際の営業・工事情報は含みません。`,
      ),
    ],
    [
      t("출발점과 수령함", "Origins and lockers", "出発点とロッカー"),
      t(
        "도로망 안에서 서로 떨어진 48곳을 출발점으로 삼았습니다. 한 점은 한 표입니다. 실제 주민 분포나 고객 수는 반영하지 않습니다. A~E는 모든 도시에서 같은 상대 위치를 기준으로 잡은 후보지입니다.",
        "We spread 48 origins across the connected street graph. Each counts once, regardless of residents or demand. A–E are street nodes chosen near the same relative targets in every square.",
        "道路網から互いに離れた48地点を選び、同じ重みで数えます。人口や需要の分布は反映しません。A～Eは各区画の同じ相対位置を目安に設定した候補です。",
      ),
    ],
    [
      t("길이 겹치면", "When paths coincide", "経路の重なり"),
      t(
        "주황 점선이 처음 경로, 청록 실선이 비교할 경로입니다. 두 경로가 겹치면 실선이 위에 보입니다. 재생하면 같은 속도로 움직이며 먼저 도착한 점은 기다립니다. 거리 표시는 반올림하고 판정에는 반올림 전 값을 씁니다.",
        "Orange dashes trace the first path. A solid teal route lies above it when they overlap. Both dots move at equal speed. The shorter one waits. Distances are rounded for display only.",
        "オレンジの破線は元の経路、青緑の実線は比較先です。重なる場合は実線が上になります。同じ速度で進み、先に着いた点は待ちます。距離の判定は表示の丸め処理前に行います。",
      ),
    ],
    [
      t("길찾기에 쓰기 어려운 이유", "Why this is a model", "経路案内との違い"),
      t(
        "구역 안에서 가장 큰 연결망만 사용합니다. 길은 양방향으로 두고 교차점 사이의 길이를 합해 최단 거리를 계산합니다. 구역 밖으로 나가는 길, 일방통행, 출입 제한, 경사, 횡단 여건은 빠져 있습니다. 실제 길 안내로 사용하지 마세요.",
        "Shortest paths use segment lengths on the largest connected component. Edges work in both directions. Outside shortcuts, one-way rules, access restrictions, grades and crossings are omitted. Do not use for navigation.",
        "最大の連結成分だけを使い、双方向の区間長を足して最短距離を求めます。区域外の近道、一方通行、通行制限、勾配、横断条件は含みません。実際の経路案内には使えません。",
      ),
    ],
  ];
  $("details").innerHTML =
    entries.map(([h, p]) => `<h3>${h}</h3><p>${p}</p>`).join("") +
    `<div class="sources">${sourceLinks(s.id)}</div>`;
  $("credits").innerHTML = sourceLinks(s.id);
}
function exportRoutes() {
  const cols = [
    "city",
    "comparison",
    "site_or_closure",
    "limit_m",
    "test_origin",
    "baseline_m",
    "alternative_m",
    "before_in_range",
    "after_in_range",
    "chosen_locker",
    "derived_streets",
    "license",
  ];
  const lines = study.rows.map((r) =>
    [
      s.id,
      s.mode,
      s.mode === "closed" ? s.choice + 1 : alphabet[study.other],
      s.limit,
      r.i + 1,
      r.a.toFixed(5),
      r.b.toFixed(5),
      Number(r.first),
      Number(r.last),
      alphabet[r.tree === study.current ? study.fixed : study.other],
      "© OpenStreetMap contributors https://www.openstreetmap.org/copyright",
      "ODbL 1.0",
    ].join(","),
  );
  saveFile(
    `parallel-${s.id}-${s.mode}-${s.choice + 1}-${s.limit}m.csv`,
    [cols.join(","), ...lines].join("\r\n") + "\r\n",
  );
}
$("export").onclick = exportRoutes;
function render() {
  chrome("navReach", render);
  if (!study) study = evaluate(s.id, s.mode, s.choice, s.limit);
  ui = labels(study);
  document.title = name(s.id) + " · " + ui.title + " · Parallel Cities";
  put("cityLabel", t("도시의 한 구역", "Neighbourhood", "対象の街区"));
  put("next", t("다음 도시 →", "Next city →", "次の都市 →"));
  put("method", t("계산 방법", "Method", "計算方法"));
  put("map", t("평면도", "Map", "平面図"));
  put("cityField", name(s.id) + " · 1.2 × 1.2 km");
  put(
    "sourceText",
    t(
      "도로와 건물 윤곽은 지도에서 가져왔습니다. 높이·출발점·수령함·공사는 가상입니다.",
      "Mapped streets and footprints. Heights, origins, lockers and closures are simulated.",
      "地図の道路と建物形状を使用。高さ・出発点・ロッカー・工事は仮の設定です。",
    ),
  );
  put("export", t("48곳 CSV ↓", "48 routes CSV ↓", "48地点 CSV ↓"));
  $("msCredit").hidden = s.id !== "yaounde";
  for (const [id, label] of [
    ["in", t("확대", "Zoom in", "拡大")],
    ["out", t("축소", "Zoom out", "縮小")],
    ["top", t("위에서 보기", "Top view", "真上から")],
    ["reset", t("시점 초기화", "Reset view", "視点を戻す")],
    ["speed", t("재생 속도", "Playback speed", "再生速度")],
    ["position", t("경로 재생 위치", "Route progress", "移動距離")],
    ["closeNotes", t("닫기", "Close", "閉じる")],
    ["modes", t("비교할 상황", "Scenario", "比較する条件")],
  ])
    announce(id, label);
  put(
    "motion",
    motion
      ? t("재생 시 움직임 줄이기", "Reduce motion", "動きを減らす")
      : t("부드럽게 재생", "Smooth playback", "滑らかに再生"),
  );
  put("world", t("도시별 날씨 실험", "Weather experiments", "天気の実験"));
  put("counter", t("도시 통행 기록", "Street counts", "交通量の記録"));
  if (!["yaounde", "addis"].includes(s.id))
    $("navHome").href += "&city=" + s.id;
  if (["newyork", "paris"].includes(s.id))
    $("navCounts").href += "&city=" + s.id;
  $("world").href = $("navHome").href;
  $("counter").href = $("navCounts").href;
  controls();
  comparison();
  notes();
  view();
  const preserved = progress;
  select(s.i, manual);
  progress = preserved;
  paint();
  playLabel();
}
render();
