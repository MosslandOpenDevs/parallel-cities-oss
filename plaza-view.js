import { $, dark, motion, pressed } from "./world-ui.js";
import { diorama } from "./world-stage.js";
import { marketSquare } from "./plaza-stage.js";

export function view({ pause, redraw, select }) {
  const canvas = $("market");
  let stage = null,
    mode = null,
    params = null,
    pointer = null,
    active = true;
  let wasVisible = null,
    wasMoving = null;
  const create = () => {
    try {
      if (
        canvas.getContext("webgl2", {
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
        })
      )
        stage = diorama(
          canvas,
          marketSquare,
          (aspect) =>
            1 - 0.16 * Math.max(0, Math.min(1, (aspect - 1.8) / 0.58)),
        );
    } catch {
      stage = null;
    }
    mode = null;
    wasVisible = null;
    wasMoving = null;
  };
  function show() {
    if (!params) return;
    const { run, turn, part, playing, selected, flat } = params;
    const available = !!stage && !flat;
    if (mode !== available) {
      $("scene").dataset.format = available ? "3d" : "plan";
      $("sceneTools").hidden = $("motion").hidden = canvas.hidden = !available;
      $("timeHere").hidden = !available;
      $("mode").hidden = !stage;
      $("board").hidden = available;
      pressed($("three"), available);
      pressed($("plan"), !available);
      mode = available;
    }
    if (wasVisible !== (available && active)) {
      wasVisible = available && active;
      stage?.active(wasVisible);
    }
    if (!available || !active) return;
    if (wasMoving !== motion) {
      stage.animate(motion);
      wasMoving = motion;
    }
    try {
      stage.set(
        {
          id: run.city.id,
          topic: "plaza",
          date: run.config.date,
          frames: run.frames,
          run,
          turn,
          part,
          playing,
          selected,
        },
        turn,
        dark,
      );
      canvas.dataset.turn = String(turn);
    } catch {
      stage?.dispose();
      stage = null;
      mode = null;
      show();
    }
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stage?.dispose();
    stage = null;
    mode = null;
    canvas.removeAttribute("data-painted");
    show();
    redraw();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    create();
    show();
    redraw();
  });
  for (const name of ["in", "out", "reset"])
    $(name).onclick = () => stage?.control(name);
  canvas.addEventListener("keydown", (e) => {
    const action = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowUp: "up",
      "+": "in",
      "=": "in",
      "-": "out",
      Home: "reset",
      0: "reset",
    };
    if (!Object.hasOwn(action, e.key)) return;
    e.preventDefault();
    stage?.control(action[e.key]);
  });
  canvas.addEventListener("pointerdown", (e) => {
    pointer =
      e.isPrimary && e.button === 0
        ? { x: e.clientX, y: e.clientY, id: e.pointerId }
        : null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      pointer &&
      (e.pointerId !== pointer.id ||
        Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 6)
    )
      pointer = null;
  });
  canvas.addEventListener("pointercancel", () => {
    pointer = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    const hit =
      pointer &&
      pointer.id === e.pointerId &&
      Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) <= 6;
    pointer = null;
    if (!hit) return;
    const id = stage?.pick(e.clientX, e.clientY);
    if (Number.isInteger(id)) select(id);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("pagehide", (e) => {
    pause();
    if (!e.persisted) stage?.dispose();
  });
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (!active) pause();
    show();
  }).observe($("scene"));
  create();
  return (value) => {
    params = value;
    show();
  };
}
