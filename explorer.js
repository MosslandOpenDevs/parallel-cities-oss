import { sweep } from "./sensitivity.js";
import { compare } from "./model.js";
const $ = (id) => document.getElementById(id);
const fmt = (n) => +n.toFixed(2);
const signed = (n) => (n > 0 ? "+" : "") + fmt(n);
export function explore(city, preview) {
  const data = sweep(city),
    center = (data.length - 1) / 2;
  const keys = Object.keys(data[0].outcomes);
  const maximum = Math.max(
    1,
    ...data.flatMap((d) => keys.map((k) => d.outcomes[k].saved)),
  );
  const cap = Math.ceil(maximum / 20) * 20;
  const x = (j) => 64 + (center ? (600 * j) / (2 * center) : 300),
    y = (v) => 218 - (v * 188) / cap;
  const axis = [0, cap / 2, cap]
    .map(
      (v) =>
        `<path d="M64 ${y(v)}H664" stroke="var(--line)"/><text x="50" y="${y(v) + 5}" text-anchor="end">${v}</text>`,
    )
    .join("");
  const chart = keys
    .map(
      (k) =>
        `<g style="color:var(--site${k})"><polyline fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" points="${data.map((d, j) => x(j) + "," + y(d.outcomes[k].saved)).join(" ")}"/>${data.map((d, j) => `<circle cx="${x(j)}" cy="${y(d.outcomes[k].saved)}" r="4" fill="currentColor"/>`).join("")}</g>`,
    )
    .join("");
  for (const id of ["fromSite", "toSite"]) {
    const el = $(id),
      old = el.value;
    el.replaceChildren(...keys.map((k) => new Option(k + " 다리", k)));
    el.value = keys.includes(old)
      ? old
      : id === "fromSite"
        ? keys.at(-2) || keys[0]
        : keys.at(-1);
  }
  const slider = $("shift");
  slider.min = -center;
  slider.max = center;
  slider.value = 0;
  function update() {
    const j = +slider.value + center,
      d = data[j],
      a = $("fromSite").value,
      b = $("toSite").value;
    const { rows, delta, faster, slower, unchanged } = compare([
      d.outcomes[a],
      d.outcomes[b],
    ]);
    $("shiftLabel").textContent = d.offset
      ? (d.offset < 0 ? "서쪽 " : "동쪽 ") + Math.abs(d.offset) + "칸"
      : "현재 위치";
    $("leader").textContent =
      d.leaders.join(" · ") +
      "  /  " +
      fmt(d.outcomes[d.leaders[0]].saved) +
      "분";
    $("linePlot").innerHTML =
      axis +
      `<path d="M${x(j)} 14V228" stroke="var(--sub)" stroke-dasharray="4 4"/>` +
      chart +
      keys
        .map(
          (k) =>
            `<circle cx="${x(j)}" cy="${y(d.outcomes[k].saved)}" r="7" stroke="var(--panel)" stroke-width="2" fill="var(--site${k})"/>`,
        )
        .join("") +
      data
        .map(
          (v, n) =>
            `<text x="${x(n)}" y="251" text-anchor="middle" fill="${n === j ? "var(--fg)" : "var(--sub)"}">${signed(v.offset)}</text>`,
        )
        .join("");
    $("legend").innerHTML = keys
      .map(
        (k) =>
          `<span style="color:var(--site${k})">${k}　${fmt(d.outcomes[k].saved)}분</span>`,
      )
      .join("");
    $("effect").textContent =
      `총 ${Math.abs(fmt(delta))}분 ${delta < 0 ? "단축" : delta > 0 ? "증가" : "변화"} · 건설비 ${signed(city.cost[b] - city.cost[a])}`;
    $("split").textContent =
      `단축 ${faster}명　동일 ${unchanged}명　증가 ${slower}명`;
    const max = Math.max(1, ...rows.map((r) => Math.abs(r.delta)));
    $("bars").replaceChildren(
      ...rows.map((r) => {
        const btn = document.createElement("button");
        btn.title = `주민 ${r.id} · ${fmt(r.left)}분 → ${fmt(r.right)}분`;
        btn.innerHTML = `<span>#${r.id}</span><i><b style="width:${(48 * Math.abs(r.delta)) / max}%;${r.delta < 0 ? "right:50%;background:var(--right)" : "left:50%;background:var(--left)"}"></b></i><span>${signed(r.delta)}분</span>`;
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
    slider.value = Math.round(((point.x - 64) * center) / 300) - center;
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
  update();
}
