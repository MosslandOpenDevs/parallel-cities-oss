import { $, put, t, lang, pressed, motion, dark } from "./world-ui.js";
import { plain, short, time } from "./clock-model.js";
import { distanceLine } from "./clock-copy.js";
import { diorama } from "./world-stage.js";
import { station } from "./clock-stage.js";
export const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function sample(q, x) {
  const lo = q.first,
    hi = q.last,
    clip = (n) => Math.max(lo, Math.min(hi, n));
  const v = q.item.at(x);
  return {
    frame: v,
    values: [-2, -1, 0, 1, 2].map((d) =>
      q.item.at(
        clip(x) < lo + 2 ? lo + d + 2 : x > hi - 2 ? hi + d - 2 : x + d,
      ),
    ),
  };
}
const hint3D = () =>
  t(
    "시계를 눌러 날짜 확인 · 끌어서 회전",
    "Pick a clock · Drag to turn",
    "時計を押して日付を確認 · ドラッグで回転",
  );
const hintTable = () =>
  t(
    "한 줄이 같은 순간입니다. 눌러서 이동하세요.",
    "One instant per row. Tap a row to select it.",
    "同じ行は同じ瞬間です。押すと移動できます。",
  );
export function clockView(cb) {
  const canvas = $("towers"),
    pointers = new Set();
  let renderer = null,
    visible = true,
    model = true,
    last = null,
    row = null,
    cache = "",
    drag = null;
  function dispose() {
    renderer?.dispose();
    renderer = null;
    cache = "";
    canvas.removeAttribute("data-painted");
  }
  function build() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        renderer = diorama(
          canvas,
          station,
          (r) => 1.073 - 0.069 * Math.min(1, Math.max(0, r - 1.156)),
          [0.059, 0.512, 0.998],
          1.553,
        );
    } catch {
      dispose();
    }
  }
  function resetTable(state) {
    const trow = make("div", null, "bands");
    trow.append(
      make("small", "UTC"),
      make("b", state.item.a[lang]),
      make("b", state.item.b[lang]),
    );
    row = Array.from({ length: 5 }, () => {
      const b = make("button", null, "bands");
      b.append(make("small"), make("strong"), make("strong"));
      b.onclick = () => cb.seek(Number(b.dataset.at));
      return b;
    });
    $("flat").replaceChildren(trow, ...row);
  }
  function render() {
    if (!last) return;
    const { s, frame } = last;
    const gl = model && !!renderer;
    canvas.hidden = !gl;
    $("camera").hidden = !gl;
    $("flat").hidden = gl;
    $("clockModel").disabled = !renderer;
    $("stage").dataset.map = gl ? "3d" : "2d";
    pressed($("clockModel"), gl);
    pressed($("table"), !gl);
    const signature = [s.item.city, gl, visible, lang, dark, motion].join("/");
    if (signature !== cache) {
      put("hint", gl ? hint3D() : hintTable());
      renderer?.active(gl && visible);
      renderer?.animate(motion);
      if (!gl) resetTable(s);
      cache = signature;
    }
    if (gl && visible) {
      const stage = s.config.bill;
      const operation = !s.booking
        ? "open"
        : stage === "wrong"
          ? "held"
          : stage === "quote"
            ? "ordered"
            : "accepted";
      try {
        renderer.set(
          {
            id: s.item.id,
            topic: "clocks",
            date: frame.left.wall.slice(0, 10),
            frames: [{ ...frame, operation, hour: frame.left.hour }],
          },
          0,
          dark,
        );
        canvas.dataset.place = s.item.id;
      } catch {
        dispose();
        render();
      }
    }
    if (!gl) {
      const cells = sample(s, frame.x).values;
      for (let i = 0; i < 5; i++) {
        const b = row[i],
          v = cells[i];
        const [utc, source, buyer] = b.children;
        utc.textContent = time(v.stamp);
        source.textContent = short(v.left.wall);
        buyer.textContent = short(v.right.wall);
        b.dataset.at = v.x;
        pressed(b, v.x === frame.x);
        b.setAttribute(
          "aria-label",
          "UTC " +
            plain(v.stamp) +
            " · " +
            s.item.a[lang] +
            " " +
            plain(v.left.wall) +
            " · " +
            s.item.b[lang] +
            " " +
            plain(v.right.wall),
        );
      }
    }
  }
  function view(s, frame, three) {
    model = three;
    last = { s, frame };
    render();
    for (const [index, dir] of ["left", "right"].entries()) {
      const data = frame[dir],
        city = index ? s.item.b : s.item.a;
      const b = $(dir),
        [label, name, offset, wall] = b.children;
      label.textContent = index
        ? t("구매 AI", "Buyer", "購入AI")
        : t("판매 AI", "Seller", "販売AI");
      name.textContent = city[lang];
      offset.textContent = data.utc;
      wall.textContent = short(data.wall);
      b.title = city.zone + " · " + plain(data.wall) + " · " + data.utc;
      b.setAttribute(
        "aria-label",
        label.textContent + " · " + name.textContent + " · " + b.title,
      );
    }
    $("seek").value = String(frame.x - s.first);
    $("seek").setAttribute("aria-valuetext", "UTC " + plain(frame.stamp));
    $("minus").disabled = frame.x <= s.first;
    $("plus").disabled = frame.x >= s.last;
    put("utc", "UTC · " + plain(frame.stamp));
    put("difference", distanceLine(frame));
    $("difference").dataset.shift = String(frame.dateDelta);
    $("stage").dataset.cursor = frame.x;
  }
  function scale(s) {
    const points = [s.first, s.first + 60, s.center, s.last - 60, s.last];
    $("tickText").replaceChildren(
      ...points.map((x, i) => {
        const f = s.item.at(x);
        const b = make("button", time(f.stamp));
        b.dataset.tick = i;
        b.onclick = () => cb.seek(x);
        b.title = "UTC " + plain(f.stamp);
        return b;
      }),
    );
    const list = [];
    if (s.item.jump && s.config.range === "original")
      list.push([
        s.item.mid,
        "shift",
        t("시계 변경", "Clock change", "時刻変更"),
      ]);
    for (const o of s.item.slots) {
      if (
        o.event.x < s.first ||
        o.event.x > s.last ||
        (s.item.kind === "gap" && s.booking?.id !== o.id)
      )
        continue;
      list.push([
        o.event.x,
        "pin",
        plain(o.event.left.wall) + " · " + o.event.left.utc,
      ]);
    }
    $("major").replaceChildren(
      ...list.map(([x, cls, label]) => {
        const b = make("i", null, cls);
        b.style.left = (100 * (x - s.first)) / 240 + "%";
        b.title = label;
        return b;
      }),
    );
  }
  build();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    dispose();
    render();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    build();
    render();
  });
  new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    render();
  }).observe($("stage"));
  const actions = {
    "+": "in",
    "=": "in",
    "-": "out",
    0: "reset",
    Home: "reset",
    ArrowUp: "up",
    ArrowRight: "right",
    ArrowLeft: "left",
    ArrowDown: "down",
  };
  canvas.addEventListener("keydown", (e) => {
    if (Object.hasOwn(actions, e.key)) {
      e.preventDefault();
      renderer?.control(actions[e.key]);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      cb.inspect(0);
    }
  });
  canvas.addEventListener("pointerdown", (e) => {
    pointers.add(e.pointerId);
    drag =
      pointers.size === 1 && e.button === 0 ? [e.clientX, e.clientY] : null;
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
    if (!drag || !renderer) return;
    drag = null;
    const hit = renderer.pick(e.clientX, e.clientY);
    if (hit?.side >= 0) cb.inspect(hit.side);
  });
  for (const [key, id] of [
    ["in", "zoomIn"],
    ["out", "zoomOut"],
    ["reset", "homeView"],
  ])
    $(id).onclick = () => renderer?.control(key);
  $("clockModel").onclick = () => cb.select(true);
  $("table").onclick = () => cb.select(false);
  $("left").onclick = () => cb.inspect(0);
  $("right").onclick = () => cb.inspect(1);
  return { view, scale };
}
