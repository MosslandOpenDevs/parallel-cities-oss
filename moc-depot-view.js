import { $, t, dark, motion, pressed, announce, put } from "./world-ui.js";
import { diorama } from "./world-stage.js";
import { garage } from "./moc-depot-stage.js";

const sum = (a) => a[0] + a[1];
const power = (n) => n + " Wh";
const icon = (type) =>
  [
    '<path d="M4 17L6 7h12l2 10z M5 12h14 M10 7L9 17 M14 7l1 10 M12 17v4M8 21h8" />',
    '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
    '<path d="M2 7l10-5 10 5v11l-10 4-10-4z M2 7l10 5 10-5 M12 12v10 M7 4l10 5v4"/>',
    '<path d="M3 9l9-5 9 5v9H3z M12 4V1 M7 18v3m10-3v3"/><circle cx="9" cy="12" r="1.35"/><circle cx="15" cy="12" r="1.35"/>',
  ][type];

function schematic() {
  const root = $("wires");
  const paths = [
    [142, 50, 370, 50],
    [142, 86, 370, 184],
    [142, 184, 370, 86],
    [142, 224, 370, 224],
  ].map(([x, y, a, b]) => `M${x} ${y} C245 ${y} 258 ${b} ${a} ${b}`);
  // The path widths encode this block's energy split. Every endpoint also
  // has a number, so an unanimated or monochrome display remains usable.
  const pipes = paths.map(
    (d, i) =>
      `<g class="hose ${i > 1 ? "lineGrid" : "lineSun"}" id="wire${i}"><path d="${d}" class="outline"/><path d="${d}" class="beam"/><path d="${d}" class="dash"/></g>`,
  );
  const tags = paths.map(
    (_, i) =>
      `<g transform="translate(${[264, 199, 199, 264][i]} ${[50, 94, 176, 224][i]})" class="flowTag"><rect x="-22" y="-14" width="44" height="28" rx="9"/><text text-anchor="middle" y="6" id="wireCount${i}"></text></g>`,
  );
  const nodes = [0, 1, 2, 3].map(
    (i) =>
      `<g class="machine m${i}" transform="translate(${i > 1 ? 370 : 5} ${i % 2 ? 148 : 12})"><rect width="137" height="108" rx="15"/><g stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" transform="translate(55 11) scale(1.16)">${icon(i)}</g><text x="68.5" y="62" id="node${i}" text-anchor="middle"/><text x="68.5" y="92" id="volume${i}" text-anchor="middle" class="bold"/></g>`,
  );
  root.innerHTML = `<svg role="img" viewBox="0 0 512 269" width="100%" height="100%">${pipes.join("")}${nodes.join("")}${tags.join("")}</svg>`;
  return (f) => {
    const flow = [...f.solar, ...f.paid];
    const values = [
      sum(f.solar),
      sum(f.paid),
      f.solar[0] + f.paid[0],
      f.solar[1] + f.paid[1],
    ];
    const names = [
      t("태양광", "Solar", "太陽光"),
      t("구매", "Grid", "購入"),
      t("배송", "Delivery", "配送"),
      t("순찰", "Patrol", "巡回"),
    ];
    for (let i = 0; i < 4; i++) {
      put("node" + i, names[i]);
      put("volume" + i, power(values[i]));
      put("wireCount" + i, String(flow[i]));
      const hose = $("wire" + i);
      hose.style.setProperty(
        "--width",
        String(3 + Math.sqrt(flow[i] / 300) * 13),
      );
      hose.classList.toggle("empty", !flow[i]);
    }
    const both = (n, offset) =>
      names[n] +
      " → " +
      names[2] +
      " " +
      power(flow[offset]) +
      ", " +
      names[3] +
      " " +
      power(flow[offset + 1]);
    root.firstChild.setAttribute("aria-label", both(0, 0) + " · " + both(1, 2));
  };
}
export function instant(m, at, animate) {
  const progress = Math.min(180, Math.max(at, 0)) / 60;
  const t = Math.max(0, Math.ceil(progress) - 1);
  const step = m.selected.steps[t];
  const fraction = progress - t;
  const current = step.start.map(
    (from, i) => from + Math.floor((step.stored[i] - from) * fraction + 1e-8),
  );
  const base = m.config.start * 60 + Number(m.stamps[0].slice(-2));
  const minute = base + Math.floor(progress * 60 + 1e-7);
  const time =
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0");
  return {
    ...step,
    current,
    progress,
    hour: m.config.start + t,
    sun: m.actual.sunlight[t],
    time,
    animate,
  };
}
export function viewer(onChange) {
  let showModel = true,
    active = true,
    drawing = null,
    instance = null,
    stamp = "",
    animate = null;
  const canvas = $("robots");
  const flow = schematic();
  function stop() {
    instance?.dispose();
    instance = null;
    stamp = "";
    animate = null;
    canvas.removeAttribute("data-painted");
  }
  function init() {
    try {
      if (
        canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        })
      ) {
        instance = diorama(
          canvas,
          garage,
          (r) => 1.058 - 0.115 * Math.min(1, Math.max(0, r - 1.25)),
          [0.203, 0.734, 0.988],
          0.544,
        );
      }
    } catch {
      stop();
    }
  }
  function resize() {
    if (!drawing) return;
    const { m, f } = drawing;
    const gl = showModel && !!instance;
    canvas.hidden = !gl;
    $("wires").hidden = gl;
    $("camera").hidden = !gl;
    $("scene").dataset.mode = gl ? "3d" : "2d";
    $("garage3d").disabled = !instance;
    pressed($("garage3d"), gl);
    pressed($("diagram"), !gl);
    const next = [m.city.id, m.config.date, f.t, gl, dark].join("-");
    if (!gl) {
      if (next !== stamp) instance?.active(false);
      flow(f);
    } else if (active) {
      try {
        if (animate !== motion) {
          instance.animate(motion);
          animate = motion;
        }
        if (next !== stamp) instance.active(true);
        instance.set(
          { id: m.city.id, topic: "depot", date: m.config.date, frames: [f] },
          0,
          dark,
        );
        canvas.dataset.city = m.city.id;
      } catch {
        stop();
        resize();
        return;
      }
    } else instance.active(false);
    stamp = next;
  }
  init();
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    stop();
    resize();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    init();
    resize();
  });
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    stamp = "";
    resize();
  }).observe($("scene"));
  const control = {
    "+": "in",
    "=": "in",
    "-": "out",
    0: "reset",
    Home: "reset",
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
  };
  canvas.onkeydown = (e) => {
    if (Object.hasOwn(control, e.key)) {
      e.preventDefault();
      instance?.control(control[e.key]);
    }
  };
  for (const k of ["in", "out", "reset"])
    $(k).onclick = () => instance?.control(k);
  $("garage3d").onclick = () => onChange(true);
  $("diagram").onclick = () => onChange(false);
  return {
    set(m, f, mode) {
      showModel = mode;
      drawing = { m, f };
      resize();
    },
    get ready() {
      return !!instance;
    },
  };
}
