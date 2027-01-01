import { number, tr, lang } from "./site.js";
import { t } from "./agent-words.js";

const glyphs = {
  reset: "M4 10a8 8 0 1 1 1 6M4 4v6h6",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M5 19L19 5",
  play: "M6 4v16l13-8Z",
  pause: "M7 5h3v14H7ZM14 5h3v14h-3Z",
  save: "M5 16v4h14v-4M12 3v12m-5-5 5 5 5-5",
  open: "M3 20V4h7l2 3h8v4M3 20l3-9h16l-3 9Z",
  settings: "M3 7h5m4 0h9M3 17h10m4 0h4M8 5v4h4V5ZM13 15v4h4v-4Z",
  link: "M5 19 19 5M6 5h13v13",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun: "M12 7a5 5 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  coin: "M3 7c0-5 18-5 18 0S3 12 3 7v10c0 5 18 5 18 0V7M3 12c0 5 18 5 18 0",
  check: "M4 12l5 5L20 6",
  ticket: "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM14 5v3m0 3v2m0 3v3",
  pin: "M12 22s8-8 8-13A8 8 0 0 0 4 9c0 5 8 13 8 13ZM12 6a3 3 0 1 0 .1 0",
  chart: "M4 19h16M6 15v-4m6 4V5m6 10V8",
};
export function icon(name) {
  return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[name]}" fill="${["play", "pause"].includes(name) ? "currentColor" : "none"}"/></svg>`;
}
export const signed = (x) =>
  (x > 0 ? "+" : x < 0 ? "−" : "") + number(Math.abs(x));
export const pt = (x, sign = false) =>
  (sign ? signed(x) : number(x)) +
  tr("점", Math.abs(x) === 1 ? " pt" : " pts", "点");
export const label = (i) => t(i === 0 ? "A" : "B");
export const when = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString(lang, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
// An illustrative railway, not a geographic projection. West is on the left.
function tower(x, y, w, h) {
  const depth = w * 0.32;
  return `<g transform="translate(${x} ${y})">
    <path d="M0 0l${w} 6 22 -10 -${w} -5Z" fill="#405372" opacity=".12"/>
    <path d="M0 0v-${h}l${w} 6v${h}Z" fill="var(--front)"/>
    <path d="M${w} 6l${depth} -6v-${h}l-${depth} 6Z" fill="var(--side)"/>
    <path d="M0 -${h}l${depth} -6 ${w} 6 -${depth} 6Z" fill="var(--roof)"/>
    ${repeat(Math.floor((h - 5) / 8), (i) => `<path d="M4 ${5 + i * 8 - h}l${w - 8} 4m5 0l${depth * 0.63} -4" fill="none" stroke="var(--glass)" stroke-width="3" opacity=".72"/>`)}
  </g>`;
}
function tree(x, y, n) {
  return `<g transform="translate(${x} ${y}) scale(${n})">
    <ellipse cy="1" cx="5" rx="11" ry="3" fill="#13565a" opacity=".15"/>
    <path d="M0 -14V0" stroke="var(--tree2)" stroke-width="2"/>
    <ellipse cy="-15" rx="8" ry="11" fill="var(--tree2)"/>
    <ellipse cx="-2" cy="-17" rx="6" ry="9" fill="var(--tree)"/>
  </g>`;
}
const art = `<rect width="490" height="151" fill="var(--sky)"/>
  <g opacity=".6" fill="var(--distant)">
    ${repeat(25, (i) => `<rect x="${i * 21 - 7}" y="${21 + ((i * 37) % 35)}" width="${20 + (i % 5)}" height="60" rx="1"/>`)}
  </g>
  <path d="M0 58Q130 69 237 51T490 58V170H0Z" fill="var(--field)"/>
  <path d="M-5 81L319 58l36 38 150-27M62 38L227 147M171 121l126-67M249 143l142-62 122 9" stroke="var(--roof)" stroke-width="4" opacity=".7" fill="none"/>
  ${tower(7, 65, 20, 28)}${tower(30, 68, 27, 24)}${tower(158, 65, 24, 32)}${tower(182, 67, 20, 23)}
  ${tower(270, 60, 21, 31)}${tower(299, 76, 29, 30)}${tower(373, 57, 34, 45)}${tower(408, 73, 28, 51)}${tower(446, 61, 23, 34)}
  ${tower(342, 81, 42, 62)}${tower(391, 88, 31, 27)}${tower(310, 83, 23, 21)}
  <g transform="translate(109 53)">
    <ellipse cx="6" cy="27" rx="63" ry="15" fill="#2b5172" opacity=".14"/>
    <path d="M-63 0l8 21A55 18 0 0 0 55 21l8-21Z" fill="var(--side)"/>
    ${repeat(19, (i) => {
      const f = Math.cos(((i + 1) * Math.PI) / 20),
        u = Math.sin(((i + 1) * Math.PI) / 20);
      return `<path d="M${62 * f} ${u * 17}L${54 * f} ${21 + 16 * u}" fill="none" stroke="var(--roof)" stroke-width="2.1"/>`;
    })}
    <ellipse rx="63" ry="22" fill="var(--roof)"/>
    <ellipse rx="47" ry="14.8" fill="#707e9d"/>
    <ellipse cy="3" rx="45" ry="11.5" fill="var(--seat)"/>
    <ellipse cy="6" rx="40" ry="8.6" fill="#37958b"/>
    <path d="M-16 6 0 0l16 6-16 6Z" fill="#d4e5b8"/>
    <path d="M-43-10v-16m0 3h13M43-10v-16m0 3h13" stroke="var(--glass)" stroke-width="2"/>
    <path d="M-46-25h17M41-25h17" stroke="var(--roof)" stroke-width="6"/>
  </g>
  ${[
    [4, 90, 1],
    [23, 88, 0.8],
    [38, 91, 1.2],
    [174, 88, 1],
    [194, 83, 0.9],
    [233, 71, 0.86],
    [253, 76, 1.15],
    [272, 73, 0.8],
    [290, 82, 0.9],
    [431, 89, 1],
    [450, 83, 0.77],
    [477, 80, 1.3],
  ]
    .map((v) => tree(...v))
    .join("")}
  <path d="M-4 105H496" stroke="var(--side)" stroke-width="13"/>
  <path d="M-4 101H496" stroke="var(--roof)" stroke-width="11"/>
  <path d="M-4 101H496" stroke="var(--rail)" stroke-width="5"/>
  <g transform="translate(218 85)">
    <rect width="54" height="17" fill="var(--glass)" rx="6"/>
    <rect width="54" height="15" fill="var(--roof)" rx="6"/>
    <rect y="10" width="54" height="3" fill="var(--rail)"/>
    ${repeat(6, (i) => `<rect x="${4 + i * 8}" y="3" width="5" height="5" fill="var(--glass)" rx="1"/>`)}
  </g>`;
export function scene(row) {
  return `<svg viewBox="0 0 490 151" aria-hidden="true">
    ${art}
    ${[1, 0]
      .map((site, k) => {
        const x = k ? 373 : 111,
          hot = row.loc === site;
        return `<g transform="translate(${x} 101)">
        ${hot ? '<circle class="pulse" r="20" fill="var(--accent)" opacity=".15"/>' : ""}
        <circle r="14" fill="${hot ? "var(--accent)" : "var(--muted)"}" stroke="var(--card)" stroke-width="3"/>
        <text text-anchor="middle" fill="var(--card)" y="5" font-weight="820" font-size="15">${site ? "B" : "A"}</text>
        <text text-anchor="middle" fill="var(--ink)" y="34" font-size="16" font-weight="700">${label(site)}</text>
        ${hot ? `<g class="mark"><rect x="-22" y="-55" rx="8" width="44" height="31" fill="var(--accent)"/><path d="M-6-25L0-18 6-25" fill="var(--accent)"/><text y="-34" fill="var(--card)" text-anchor="middle" font-size="16" font-weight="850">AI</text></g>` : ""}
      </g>`;
      })
      .join("")}
  </svg>`;
}

export function graph(data, index, axis, width, height) {
  const w = Math.max(180, Math.round(width)),
    h = Math.max(120, Math.round(height)),
    L = 6,
    R = w - 6,
    top = 24,
    bottom = h - 27;
  const values = data.map((d) => d[axis]),
    start = Math.min(0, ...values),
    end = Math.max(0, ...values);
  const span = Math.max(end - start, 1);
  const y = (v) =>
    end === start
      ? (top + bottom) / 2
      : top + ((end - v) / span) * (bottom - top);
  const x = (i) => L + (i * (R - L)) / 51;
  const path = values
    .map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v))
    .join("");
  const px = x(index),
    py = y(values[index]),
    positive = values[index] >= 0;
  const label = when(data[index].d) + "   " + signed(values[index]);
  const box = Math.max(102, label.length * 7.5 + 14);
  const tx = Math.min(w - box / 2, Math.max(box / 2, px));
  const ty = py > h * 0.49 ? 6 : h - 51;
  return `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="trend">
    <defs>
      <clipPath id="topChart"><rect width="${w}" height="${y(0)}"/></clipPath>
      <clipPath id="bottomChart"><rect y="${y(0)}" width="${w}" height="${h - y(0)}"/></clipPath>
    </defs>
    ${[0, 13, 26, 39, 51]
      .map(
        (
          i,
        ) => `<path stroke="var(--grid)" stroke-dasharray="2 3" d="M${x(i)} ${top}V${bottom}"/>
    <text x="${x(i)}" y="${h - 5}" fill="var(--muted)" text-anchor="${i === 0 ? "start" : i === 51 ? "end" : "middle"}">${w < 350 ? data[i].d.slice(5).replace("-", "/") : when(data[i].d)}</text>`,
      )
      .join("")}
    <path d="M0 ${y(0)}H${w}" stroke="var(--muted)" opacity=".55" stroke-dasharray="3 3"/>
    ${
      axis === "swing"
        ? values
            .map(
              (v, i) =>
                `<rect fill="${v >= 0 ? "var(--good)" : "var(--bad)"}" opacity="${i === index ? 1 : 0.78}" x="${x(i) - (0.32 * (R - L)) / 51}" y="${Math.min(y(0), y(v))}" width="${((R - L) / 51) * 0.64}" height="${Math.abs(y(v) - y(0))}" rx=".8"/>`,
            )
            .join("")
        : ["topChart", "bottomChart"]
            .map(
              (
                clip,
                k,
              ) => `<g clip-path="url(#${clip})" color="${k ? "var(--bad)" : "var(--good)"}">
      <path d="${path}L${R} ${y(0)}H${L}Z" fill="currentColor" opacity=".10"/>
      <path d="${path}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.5"/>
    </g>`,
            )
            .join("")
    }
    <text class="zero" fill="var(--muted)" x="${L}" y="${y(0) - 6}">0</text>
    <path d="M${px} ${top}V${bottom}" stroke="var(--ink)" stroke-width="1.1"/>
    <circle cx="${px}" cy="${py}" r="5" fill="${values[index] === 0 ? "var(--ink)" : positive ? "var(--good)" : "var(--bad)"}" stroke="var(--card)" stroke-width="2.3"/>
    <rect x="${tx - box / 2}" y="${ty}" width="${box}" height="24" rx="6" fill="var(--ink)"/>
    <text text-anchor="middle" x="${tx}" y="${ty + 16}" font-size="12" fill="var(--card)" font-weight="720">${label}</text>
  </svg>`;
}
