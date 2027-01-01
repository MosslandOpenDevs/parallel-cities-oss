// Two shopfront portraits and an accessible, keyboard-driven 52-week rail.
export const icon = (name) =>
  '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
export function portrait(index) {
  const book =
    '<circle cx="28" cy="28" r="28" fill="#e2ddf6"/><path d="M10 24C10 5 29 4 35 10C48 10 44 32 48 38Q30 49 8 39Z" fill="#2a253f"/><ellipse cx="28" cy="27" rx="13" ry="15" fill="#ffc497"/><path d="M12 24Q16 7 29 9T44 25Q36 24 34 16Q24 23 12 24" fill="#2a253f"/><path d="M9 56Q10 43 27 40Q46 42 48 56" fill="#5941be"/><path d="M24 37h8v6q-4 6-8 0" fill="#ffc497"/><path d="m38 46-3 10H19l-3-10 11 3Z" fill="#fff8dd"/><path d="M27 50v6" stroke="#be9360"/><g fill="none" stroke="#40334c" stroke-width="1.6"><circle cx="22" cy="27" r="5"/><circle cx="35" cy="27" r="5"/><path d="M27 27h3"/></g>';
  const event =
    '<circle cx="28" cy="28" r="28" fill="#fee6d1"/><path d="M7 56Q12 41 27 39Q45 39 49 56" fill="#ba491d"/><path d="M26 35h7v11q-6 4-9-2Z" fill="#e99e66"/><path d="M14 31C9 5 47 5 44 27l-3 9-21 1" fill="#30273b"/><path d="M15 21l24-1v6q6-3 5 3-1 5-6 5-8 11-18 5-6-5-5-18" fill="#f6b583"/><path d="M12 18Q16 3 31 6Q46 7 44 21L16 20" fill="#176551"/><path d="M7 20Q10 14 43 19L27 24H11Q6 24 7 20" fill="#0d463b"/><path d="m26 10 2 2 3-2-2 5h-2Z" fill="#ffdb9b"/><path d="m17 43 11 13 10-13" fill="none" stroke="#ffda92" stroke-width="2"/>';
  return (
    '<svg class="portrait" aria-hidden="true" viewBox="0 0 56 56" style="overflow:hidden;border-radius:50%">' +
    (index ? event : book) +
    '<g fill="#211a30"><circle cx="22" cy="27" r="1.4"/><circle cx="34" cy="27" r="1.4"/></g><path d="M25 34q3 2.5 6-.2" fill="none" stroke="#8c3a31" stroke-width="1.6"/></svg>'
  );
}

export function chart(canvas, values, index) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 3);
  if (!(w && h)) return;
  const width = Math.round(w * density),
    height = Math.round(h * density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const c = canvas.getContext("2d");
  c.setTransform(density, 0, 0, density, 0, 0);
  c.clearRect(0, 0, w, h);
  const left = 10,
    pitch = (w - 2 * left) / (values.length - 1),
    mid = h / 2;
  const pos = (i) => left + pitch * i;
  const max = Math.max(1, ...values.map(Math.abs));
  const bar = Math.max(1.8, pitch * 0.69);
  for (const y of [mid, mid / 2, mid * 1.5]) {
    c.fillStyle = y === mid ? "#c4c7ce" : "#ececf3";
    c.fillRect(0, y, w, 1);
  }
  c.fillStyle = "#ebe9f6";
  c.beginPath();
  c.roundRect(pos(index) - pitch * 0.55, 0, pitch * 1.1, h, 4);
  c.fill();
  values.forEach((v, i) => {
    if (!v) return;
    const size = Math.max(1.5, ((mid - 4) * Math.abs(v)) / max);
    c.fillStyle = v > 0 ? "#5941be" : "#bd4c1b";
    c.globalAlpha = i === index ? 1 : 0.72;
    c.beginPath();
    c.roundRect(
      pos(i) - bar / 2,
      v > 0 ? mid - size : mid + 1,
      bar,
      size,
      Math.min(2, bar / 2),
    );
    c.fill();
  });
  c.globalAlpha = 1;
  c.fillStyle = "#1f193b";
  c.fillRect(pos(index) - 0.9, 2, 1.8, h - 4);
  const value = values[index];
  const top =
    mid - Math.sign(value) * Math.max(1.5, ((mid - 4) * Math.abs(value)) / max);
  c.beginPath();
  c.arc(pos(index), top, 3.5, 0, 2 * Math.PI);
  c.fill();
  c.strokeStyle = "white";
  c.lineWidth = 1.4;
  c.stroke();
}
