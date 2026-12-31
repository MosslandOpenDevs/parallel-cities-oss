import { diorama } from "./world-stage.js";
import { bikeScene } from "./bike-stage.js";
import { $, put, dark, motion } from "./world-ui.js";

export function bikeViewer(focusStation, stop) {
  const canvas = $("view");
  let stage = null,
    active = true,
    down = null,
    current = null;
  function scene() {
    if (!current) return;
    const { flat, input } = current;
    const full = stage && !flat;
    canvas.hidden = !full;
    $("plan").hidden = !!full;
    document.querySelector(".zoom").hidden = $("motion").hidden = !full;
    $("variant").hidden = !stage;
    put("variant", full ? "2D" : "3D");
    stage?.active(!!full && active);
    if (!full || !active) return;
    try {
      stage.set(input, 0, dark);
      stage.animate(motion);
    } catch {
      stage?.dispose();
      stage = null;
      scene();
    }
  }
  for (const name of ["in", "out", "reset"])
    $(name).onclick = () => stage?.control(name);
  canvas.addEventListener("keydown", (e) => {
    const actions = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowUp: "up",
      "+": "in",
      "=": "in",
      "-": "out",
      Home: "reset",
    };
    if (!Object.hasOwn(actions, e.key)) return;
    e.preventDefault();
    stage?.control(actions[e.key]);
  });
  canvas.addEventListener("pointerdown", (e) => {
    down = e.isPrimary && e.button === 0 ? e : null;
  });
  canvas.addEventListener("pointercancel", () => (down = null));
  canvas.addEventListener("pointermove", (e) => {
    if (
      down &&
      Math.hypot(down.clientX - e.clientX, down.clientY - e.clientY) > 6
    )
      down = null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      down?.pointerId === e.pointerId &&
      Math.hypot(down.clientX - e.clientX, down.clientY - e.clientY) <= 6
    ) {
      const index = stage?.pick(e.clientX, e.clientY);
      if (Number.isInteger(index)) focusStation(index);
    }
    down = null;
  });
  function create() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      )
        stage = diorama(canvas, bikeScene);
    } catch {
      stage = null;
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", (e) => {
    stop();
    if (!e.persisted) stage?.dispose();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stage?.dispose();
    stage = null;
    canvas.removeAttribute("data-painted");
    scene();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    create();
    scene();
  });
  new IntersectionObserver((entries) => {
    active = entries[0].isIntersecting;
    scene();
  }).observe($("set"));
  create();

  return (input, flat) => {
    current = { input, flat };
    scene();
  };
}
