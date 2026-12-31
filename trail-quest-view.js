import {
  $,
  t,
  lang,
  dark,
  motion,
  pressed,
  announce,
  put,
} from "./world-ui.js";
import { labels } from "./trail-layout.js";
import { mapPoints, letters } from "./trail-quiz.js";
import { diorama } from "./world-stage.js";
import { cityPiece } from "./trail-art.js";
import { metresText } from "./trail-copy.js";

export function directions(p) {
  const names = [
    t("북쪽", "north", "北"),
    t("북동쪽", "northeast", "北東"),
    t("동쪽", "east", "東"),
    t("남동쪽", "southeast", "南東"),
    t("남쪽", "south", "南"),
    t("남서쪽", "southwest", "南西"),
    t("서쪽", "west", "西"),
    t("북서쪽", "northwest", "北西"),
  ];
  return names[p.octant] + " · " + metresText(p.length);
}
const svg = (name, attrs) => {
  const item = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) item.setAttribute(k, v);
  return item;
};
function mapDrawer(answer) {
  const dots = letters.map((letter, n) => {
    const pin = document.createElement("button");
    pin.textContent = letter;
    pin.onclick = () => answer(n);
    $("pins").append(pin);
    return pin;
  });
  return (q, s) => {
    const root = $("chart"),
      w = root.clientWidth,
      h = root.clientHeight;
    if (!w || !h) return;
    const diagram = $("diagram"),
      pts = mapPoints(q, w, h);
    const size = dots[0].offsetWidth;
    const display = labels(pts, w, h, size + 2, 0, true);
    diagram.setAttribute("viewBox", `0 0 ${w} ${h}`);
    diagram.replaceChildren();
    const [ox, oy] = pts[0];
    for (const r of [45, 90, 135, 180, 225, 270, 315, 360, 405])
      diagram.append(svg("circle", { cx: ox, cy: oy, r, class: "compassArc" }));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      diagram.append(
        svg("line", {
          x1: ox,
          y1: oy,
          x2: ox + Math.sin(a) * Math.max(w, h) * 2,
          y2: oy + Math.cos(a) * Math.max(w, h) * 2,
          class: "compassArc",
        }),
      );
    }
    for (const [i, pt] of pts.entries()) {
      if (!i) continue;
      const [x, y] = pt;
      const b = dots[i - 1],
        letter = letters[i - 1],
        v = q.choices[i - 1];
      const miss = s.wrong.includes(letter),
        hit = s.found && i - 1 === q.answer;
      const [xx, yy] = display[i] || [x, y];
      diagram.append(
        svg("line", {
          x1: ox,
          y1: oy,
          x2: x,
          y2: y,
          class: hit ? "target" : miss ? "dim" : "possible",
        }),
      );
      diagram.append(
        svg("line", { x1: x, y1: y, x2: xx, y2: yy, class: "leader" }),
      );
      diagram.append(
        svg("circle", { cx: x, cy: y, r: 4.1, class: "reference" }),
      );
      b.title = letter + " · " + v.site[lang] + " · " + directions(v);
      b.setAttribute("aria-label", b.title);
      b.dataset.mark = hit ? "yes" : miss ? "miss" : "";
      b.disabled = s.found || miss;
      b.style.left = xx + "px";
      b.style.top = yy + "px";
    }
    diagram.append(
      svg("circle", { cx: ox, cy: oy, r: 10.5, class: "homePin" }),
      svg("path", { d: `M${ox} ${oy - 5}l5 5 -5 5 -5 -5Z`, fill: "#fff" }),
    );
  };
}
export function picture(answer) {
  const canvas = $("artifact"),
    backdrop = $("staticPostcard"),
    wrap = $("stage"),
    draw = mapDrawer(answer);
  let obj = null,
    active = true,
    pic = null,
    model = null,
    last = null,
    stamp = null;
  function setup() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        obj = diorama(
          canvas,
          cityPiece,
          (w) => 0.968 - 0.074 * Math.min(1, Math.max(0, w - 1.244)),
          [0.322, 0.535, 0.877],
          1.04,
        );
    } catch {
      obj = null;
    }
  }
  function stop() {
    obj?.dispose();
    obj = null;
    last = null;
    stamp = null;
    canvas.removeAttribute("data-painted");
  }
  function paint() {
    if (!pic) return;
    const { q, s } = pic;
    const gl = !!obj && !s.map;
    canvas.hidden = !gl;
    backdrop.hidden = s.map || gl;
    $("controlStrip").hidden = !gl;
    $("chart").hidden = !s.map;
    wrap.dataset.display = s.map ? "map" : gl ? "model" : "photo";
    pressed($("object"), !s.map);
    pressed($("locator"), s.map);
    put(
      "object",
      obj
        ? t("3D 모형", "3D model", "3D模型")
        : t("모형 사진", "Picture", "模型写真"),
    );
    put(
      "locator",
      s.found
        ? t("위치 확인", "Location", "位置を見る")
        : t("지도 단서", "Map clue", "地図のヒント"),
    );
    const alt = q.city[lang] + " · " + q.story.prompt[lang];
    announce("artifact", alt);
    backdrop.alt = alt;
    if (obj && active && gl) {
      try {
        if (stamp !== motion) {
          obj.animate(motion);
          stamp = motion;
        }
        obj.active(true);
        if (q.id + "-" + dark !== last) {
          obj.set(
            {
              id: q.id,
              topic: "trail",
              date: "scene",
              frames: [{ hour: 12, sun: 532 }],
            },
            0,
            dark,
          );
          canvas.dataset.city = q.id;
          last = q.id + "-" + dark;
        }
      } catch {
        stop();
        paint();
        return;
      }
    } else obj?.active(false);
    if (!obj && !s.map && backdrop.dataset.city !== q.id) {
      backdrop.src = "assets/clue-" + q.id + ".jpg";
      backdrop.dataset.city = q.id;
    }
    if (s.map) {
      draw(q, s);
      put("pictureCaption", "◆ " + q.start[lang]);
      put(
        "hintText",
        s.found
          ? letters[q.answer] + " · " + directions(q.goal)
          : t(
              "출발점에서 바라본 방향과 직선거리",
              "Bearing and direct distance from ◆",
              "◆からの方角と直線距離",
            ),
      );
    } else {
      put(
        "pictureCaption",
        t("특징을 살린 모형", "Illustrative model", "特徴を表す模型"),
      );
      put(
        "hintText",
        gl
          ? t(
              "드래그로 회전 · 두 손가락이나 휠로 확대",
              "Drag to rotate · pinch or scroll to zoom",
              "ドラッグで回転 · ピンチかホイールで拡大",
            )
          : t(
              "이 기기에서는 정지 화면을 표시합니다.",
              "Still preview on this device",
              "この端末では静止画を表示します",
            ),
      );
    }
  }
  setup();
  for (const id of ["in", "out", "reset"])
    $(id).onclick = () => obj?.control(id);
  canvas.onkeydown = (e) => {
    const act = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      Home: "reset",
      "+": "in",
      "=": "in",
      "-": "out",
    }[e.key];
    if (act) {
      e.preventDefault();
      obj?.control(act);
    }
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    paint();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    setup();
    paint();
  });
  new ResizeObserver(() => {
    if (pic?.s.map) draw(pic.q, pic.s);
  }).observe(wrap);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    paint();
  }).observe(wrap);
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) stop();
  });
  return (q, s) => {
    pic = { q, s };
    announce("in", t("확대", "Zoom in", "拡大"));
    announce("out", t("축소", "Zoom out", "縮小"));
    announce("reset", t("시점 초기화", "Reset view", "視点を戻す"));
    announce("visualType", t("단서 선택", "Choose a clue", "ヒントを選択"));
    paint();
  };
}
