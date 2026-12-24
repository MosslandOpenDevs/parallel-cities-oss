import { compare } from "./model.js";
import { sweep } from "./sensitivity.js";
import { tr } from "./site.js";
const $ = (id) => document.getElementById(id);
const fmt = (n) => +n.toFixed(2);
const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(fmt(n));
const minutes = (n) => tr(n + "분", n + "\u00a0min", n + "分");

/** "3 blocks east": how far the workplaces moved. */
export function place(offset) {
  const n = Math.abs(offset),
    blocks = n === 1 ? "1 block" : n + " blocks";
  return !offset
    ? tr("지금 자리", "as they are", "今の位置")
    : offset < 0
      ? tr(`서쪽으로 ${n}칸`, blocks + " west", `西へ${n}区画`)
      : tr(`동쪽으로 ${n}칸`, blocks + " east", `東へ${n}区画`);
}

let redraw = () => {};
/** Draw the analysis again, for another language or another width. */
export const refresh = () => redraw();

/** Time saved with each bridge while the workplaces move along the river. */
export function explore(city, preview) {
  const data = sweep(city),
    center = (data.length - 1) / 2;
  const keys = Object.keys(data[0].outcomes);
  const maximum = Math.max(
    1,
    ...data.flatMap((d) => keys.map((k) => d.outcomes[k].saved)),
  );
  const cap = Math.ceil(maximum / 20) * 20;
  const slider = $("shift");
  slider.min = -center;
  slider.max = center;
  slider.value = 0;
  function names() {
    for (const id of ["fromSite", "toSite"]) {
      const el = $(id),
        old = el.value;
      el.replaceChildren(
        ...keys.map(
          (k) => new Option(tr(k + " 다리", "Bridge " + k, k + "橋"), k),
        ),
      );
      el.value = keys.includes(old)
        ? old
        : id === "fromSite"
          ? keys.at(-2) || keys[0]
          : keys.at(-1);
    }
  }
  // One unit is one pixel, so that the letters keep their size on a phone.
  const span = () => Math.max(300, $("linePlot").clientWidth || 700);
  const at = (j, width) =>
    50 + (center ? ((width - 70) * j) / (2 * center) : (width - 70) / 2);
  function draw(j, d) {
    const width = span(),
      x = (j) => at(j, width),
      y = (v) => 218 - (v * 188) / cap;
    $("linePlot").setAttribute("viewBox", `0 0 ${width} 260`);
    const axis = [0, cap / 2, cap]
      .map(
        (v) =>
          `<path d="M50 ${y(v)}H${width - 20}" stroke="var(--line)"/><text x="40" y="${y(v) + 5}" text-anchor="end">${v}</text>`,
      )
      .join("");
    const lines = keys
      .map(
        (k) =>
          `<g style="color:var(--site${k})"><polyline fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" points="${data.map((d, j) => x(j) + "," + y(d.outcomes[k].saved)).join(" ")}"/>${data.map((d, j) => `<circle cx="${x(j)}" cy="${y(d.outcomes[k].saved)}" r="4" fill="currentColor"/>`).join("")}<circle cx="${x(j)}" cy="${y(d.outcomes[k].saved)}" r="7" stroke="var(--panel)" stroke-width="2" fill="currentColor"/></g>`,
      )
      .join("");
    // Not every step has room for its number on a phone.
    const tight = (width - 70) / (data.length - 1) < 28;
    const steps = data
      .map((v, n) =>
        n === j || !tight || (v.offset % 2 === 0 && Math.abs(n - j) > 1)
          ? `<text x="${x(n)}" y="248" text-anchor="middle" fill="${n === j ? "var(--ink)" : "var(--quiet)"}">${signed(v.offset)}</text>`
          : "",
      )
      .join("");
    $("linePlot").innerHTML =
      axis +
      `<path d="M${x(j)} 14V228" stroke="var(--quiet)" stroke-dasharray="4 4"/>` +
      lines +
      steps;
  }
  function update() {
    const j = +slider.value + center,
      d = data[j],
      a = $("fromSite").value,
      b = $("toSite").value;
    const { rows, delta, faster, slower, unchanged } = compare([
      d.outcomes[a],
      d.outcomes[b],
    ]);
    $("shiftLabel").textContent = place(d.offset);
    $("zero").disabled = !d.offset;
    slider.setAttribute("aria-valuetext", place(d.offset));
    $("leader").textContent =
      d.leaders.join(" · ") +
      " · " +
      minutes(fmt(d.outcomes[d.leaders[0]].saved));
    draw(j, d);
    $("legend").replaceChildren(
      ...keys.map((k) => {
        const item = document.createElement("span");
        item.style.color = `var(--site${k})`;
        item.textContent = k + "  " + minutes(fmt(d.outcomes[k].saved));
        return item;
      }),
    );
    const total = minutes(Math.abs(fmt(delta))),
      cost = signed(city.cost[b] - city.cost[a]);
    $("effect").textContent =
      a === b
        ? tr("같은 다리입니다", "The same bridge", "同じ橋です")
        : delta < 0
          ? tr(
              `모두 합해 ${total} 단축, 공사비 ${cost}`,
              `${total} saved in all, cost ${cost}`,
              `合計${total}短縮、工事費${cost}`,
            )
          : delta > 0
            ? tr(
                `모두 합해 ${total} 증가, 공사비 ${cost}`,
                `${total} lost in all, cost ${cost}`,
                `合計${total}増加、工事費${cost}`,
              )
            : tr(
                `합계 시간은 같음, 공사비 ${cost}`,
                `The same time in all, cost ${cost}`,
                `合計時間は同じ、工事費${cost}`,
              );
    $("split").textContent = tr(
      `${faster}명 단축, ${unchanged}명 동일, ${slower}명 증가`,
      `${faster} sooner, ${unchanged} the same, ${slower} later`,
      `${faster}人短縮、${unchanged}人同じ、${slower}人増加`,
    );
    const max = Math.max(1, ...rows.map((r) => Math.abs(r.delta)));
    $("bars").replaceChildren(
      ...rows.map((r) => {
        const btn = document.createElement("button"),
          track = document.createElement("i"),
          bar = document.createElement("b"),
          [id, value] = ["#" + r.id, minutes(signed(r.delta))].map((text) => {
            const span = document.createElement("span");
            span.textContent = text;
            return span;
          });
        btn.setAttribute(
          "aria-label",
          `${tr("주민", "Resident", "住民")} ${r.id}, ${minutes(fmt(r.left))} → ${minutes(fmt(r.right))}`,
        );
        if (r.delta < 0) bar.className = "sooner";
        bar.style.width = (48 * Math.abs(r.delta)) / max + "%";
        bar.style[r.delta < 0 ? "right" : "left"] = "50%";
        track.append(bar);
        btn.append(id, track, value);
        btn.onclick = () => preview(d, a, b, r.id - 1);
        return btn;
      }),
    );
    $("replay").onclick = () => preview(d, a, b);
  }
  $("linePlot").onclick = (e) => {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      $("linePlot").getScreenCTM().inverse(),
    );
    const width = span();
    slider.value =
      Math.round(((point.x - 50) * 2 * center) / (width - 70)) - center;
    update();
  };
  $("zero").onclick = () => {
    slider.value = 0;
    update();
  };
  $("fromSite").onchange = $("toSite").onchange = slider.oninput = update;
  $("exportSweep").onclick = () => {
    const link = document.createElement("a");
    const lines = data.flatMap((d) =>
      keys.map((k) =>
        [
          d.offset,
          k,
          city.cost[k],
          d.outcomes[k].saved,
          +d.leaders.includes(k),
        ].join(","),
      ),
    );
    link.href = URL.createObjectURL(
      new Blob(["shift,site,cost,saved_minutes,leader\n" + lines.join("\n")]),
    );
    link.download = "sensitivity.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  redraw = () => {
    names();
    update();
  };
  redraw();
}
