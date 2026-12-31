import { $, t, dark, motion, put, pressed, announce } from "./world-ui.js";
import { chart } from "./observatory-trace.js";
import { diorama } from "./world-stage.js";
import { workshop } from "./observatory-stage.js";
import { clock } from "./observatory-model.js";
import {
  letter,
  dayShort,
  display,
  stageName,
  swatches,
  status,
  notices,
} from "./observatory-copy.js";
export const make = (tag, text, cls = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
export const letterTag = (i) => make("span", letter(i), "tagPoint tag" + i);

function displayKeys() {
  const text = swatches();
  $("colors").replaceChildren(
    ...Object.entries(text).map(([kind, name]) => make("span", name, kind)),
  );
}
const usable = (v) => v.chosen && v.active;
const caption = (f) =>
  clock(f.hour) + " · " + swatches()[stageName(f)] + " · " + f.covered;
const mark = (r) => (!r.incoming ? "×" : r.covered ? String(r.covered) : "–");
function grid(m, row, cb) {
  const title = make("div", null, "keyRow");
  title.append(make("b", t("지점", "Point", "地点")));
  for (let h = 0; h < 24; h += 4)
    title.append(make("b", String(h).padStart(2, "0")));
  const panels = [title];
  for (let q = 0; q <= m.source.length; q++) {
    const total = q === m.source.length;
    const line = make("div", null, "strip" + (total ? " grand" : ""));
    const marker = make("button", total ? "Σ" : letter(q), "idKey");
    marker.disabled = total;
    if (!total) marker.onclick = () => cb.inspect(q);
    line.append(marker);
    for (const f of row) {
      const v = f.providers[q];
      const icon = total ? mark(f) : !v.active ? "×" : v.chosen ? "•" : "–";
      const cell = make(
        "button",
        icon,
        total ? stageName(f) : !v.active ? "empty" : v.chosen ? "solo" : "skip",
      );
      cell.dataset.stamp = f.hour;
      cell.title = total
        ? caption(f)
        : clock(f.hour) +
          " · " +
          letter(q) +
          " · " +
          notices()[v.flag] +
          " · " +
          status(v);
      cell.setAttribute("aria-label", cell.title);
      cell.tabIndex = -1;
      cell.onclick = () => cb.jump(f.n);
      line.append(cell);
    }
    panels.push(line);
  }
  $("flat").replaceChildren(...panels);
}
export function viewer(cb) {
  const canvas = $("screen"),
    trace = chart(cb.jump, cb.trace);
  let engine = null,
    shown = true,
    visible = true,
    frame = null,
    cache = "",
    latestMotion,
    drag = null,
    multi = false;
  const pointers = new Set();
  function stop() {
    engine?.dispose();
    engine = null;
    cache = "";
    canvas.removeAttribute("data-painted");
  }
  function start() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      ) {
        engine = diorama(
          canvas,
          workshop,
          (r) => 1.066 - 0.067 * Math.min(1, Math.max(0, r - 1.155)),
          [0.127, 0.663, 0.966],
          0.57,
        );
        latestMotion = null;
      }
    } catch {
      stop();
    }
  }
  function project() {
    if (!frame) return;
    const { m, at, row, f } = frame;
    const plot = shown === "chart";
    const gl = shown === "3d" && !!engine;
    if (plot) trace.set(m, f);
    else $("chart").hidden = true;
    canvas.hidden = !gl;
    $("flat").hidden = gl || plot;
    $("camera").hidden = !gl;
    $("room").dataset.mode = gl ? "3d" : plot ? "chart" : "2d";
    $("garage").disabled = !engine;
    pressed($("garage"), gl);
    pressed($("sheet"), !gl && !plot);
    pressed($("trace"), plot);
    const key = [m.config.city, m.r.mask, f.day, gl, plot, dark].join("/");
    if (cache !== key) {
      put(
        "directions",
        plot
          ? t(
              "Δ는 같은 시각 최댓값과 최솟값의 차이입니다. 검출한계 미만·음수·무효 기록은 선을 끊습니다.",
              "Δ is the high–low range. Below-limit, negative and invalid values break the lines.",
              "Δは同時刻の最大値と最小値の差。検出限界未満・負の値・無効な記録は線を切ります。",
            )
          : gl
            ? t(
                "지점이나 시간표를 눌러 보세요",
                "Pick a point or hour · Drag to turn",
                "地点か時間を選択 · ドラッグで回転",
              )
            : t(
                "● 포함  – 미포함  × 자료 없음  Σ 지점 수",
                "• included  – not selected  × no data  Σ count",
                "● 収録  – 未収録  × 記録なし  Σ 地点数",
              ),
      );
      if (!gl && !plot) grid(m, row, cb);
      engine?.active(gl && visible);
      cache = key;
    }
    if (gl && visible) {
      try {
        if (latestMotion !== motion) {
          engine.animate(motion);
          latestMotion = motion;
        }
        engine.set(
          {
            id: m.area.id,
            topic: "observatory",
            date: "2024-02",
            frames: [{ ...f, key: key + "/" + at, row }],
          },
          0,
          dark,
        );
        canvas.dataset.city = m.area.id;
      } catch {
        stop();
        project();
      }
    } else if (!gl && !plot)
      for (const b of $("flat").querySelectorAll("[data-stamp]"))
        b.classList.toggle("selected", Number(b.dataset.stamp) === f.hour);
  }
  start();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    project();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    start();
    project();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cache = "";
    project();
  }).observe($("room"));
  const controls = {
    "+": "in",
    "=": "in",
    "-": "out",
    0: "reset",
    Home: "reset",
    ArrowRight: "right",
    ArrowLeft: "left",
    ArrowUp: "up",
    ArrowDown: "down",
  };
  canvas.addEventListener("keydown", (e) => {
    if (Object.hasOwn(controls, e.key)) {
      e.preventDefault();
      engine?.control(controls[e.key]);
    }
  });
  canvas.addEventListener("pointerdown", (e) => {
    pointers.add(e.pointerId);
    if (pointers.size === 1) {
      multi = false;
      drag = [e.clientX, e.clientY];
    } else multi = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      drag &&
      pointers.has(e.pointerId) &&
      Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 6
    )
      drag = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    drag = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    pointers.delete(e.pointerId);
    if (!drag || multi || e.button !== 0 || !engine) return;
    drag = null;
    const hit = engine.pick(e.clientX, e.clientY);
    if (hit?.point >= 0) cb.inspect(hit.point);
    else if (hit?.hour >= 0) cb.jump(frame.f.day * 24 + hit.hour);
  });
  for (const k of ["in", "out", "reset"])
    $(k).onclick = () => engine?.control(k);
  $("garage").onclick = () => cb.select("3d");
  $("sheet").onclick = () => cb.select("2d");
  $("trace").onclick = () => cb.select("chart");
  let markers = [],
    providers = [];
  function build(m, at, mode) {
    cache = "";
    displayKeys();
    const f = m.frames[at],
      start = f.day * 24,
      row = m.frames.slice(start, start + 24);
    markers = row.map((v) => {
      const b = make("button", String(v.hour).padStart(2, "0"), stageName(v));
      b.dataset.tick = v.hour;
      b.setAttribute("aria-label", caption(v));
      b.title = caption(v);
      b.onclick = () => cb.jump(v.n);
      return b;
    });
    $("ticks").replaceChildren(...markers);
    $("marks").replaceChildren(
      ...[0, 6, 12, 18, 23].map((h) => {
        const b = make("button", String(h).padStart(2, "0"));
        b.dataset.hour = h;
        b.onclick = () => cb.jump(start + h);
        return b;
      }),
    );
    providers = m.source.map((x, i) => {
      const b = make("button");
      b.append(letterTag(i), make("b"), make("small"));
      b.dataset.source = i;
      b.onclick = () => cb.inspect(i);
      return b;
    });
    $("feeds").style.setProperty("--points", m.source.length);
    $("feeds").replaceChildren(...providers);
    set(m, at, mode, row);
  }
  function set(m, at, mode, row) {
    const f = m.frames[at];
    if (!row && (frame?.m !== m || frame.f.day !== f.day))
      return build(m, at, mode);
    frame = { m, at, row: row ?? frame.row, f };
    shown = mode;
    project();
    put("time", clock(f.hour));
    $("pickDay").value = String(f.day);
    $("hour").value = String(f.hour);
    $("hour").setAttribute(
      "aria-valuetext",
      dayShort(f.day) + " " + clock(f.hour),
    );
    for (const [i, b] of markers.entries()) pressed(b, i === f.hour);
    f.providers.forEach((v, i) => {
      const b = providers[i];
      b.dataset.state = !v.active ? "empty" : usable(v) ? "yes" : "off";
      b.children[1].textContent = display(v, true);
      b.children[2].textContent = status(v);
      b.title =
        letter(i) +
        " · " +
        notices()[v.flag] +
        " · " +
        status(v) +
        " · " +
        display(v);
      b.setAttribute("aria-label", b.title);
    });
    put("readLabel", "NO₂ · μg/m³");
    put(
      "readState",
      !f.incoming
        ? t("세부 자료에도 유효 기록 없음", "No valid source", "有効な記録なし")
        : !f.covered
          ? t(
              "기록은 있지만 미포함",
              "Records exist outside this plan",
              "有効な記録はあるが未収録",
            )
          : t(
              f.covered + "곳 포함 · " + f.incoming + "곳 유효",
              f.covered + " of " + f.incoming + " available points",
              f.incoming + "地点中" + f.covered + "地点を収録",
            ),
    );
    $("readState").dataset.quality = stageName(f);
  }
  return {
    build,
    set,
    get available() {
      return !!engine;
    },
  };
}
