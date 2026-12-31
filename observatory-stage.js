// A cutaway of an imaginary records workshop. A, B and C follow the
// selected EEA sampling-point identifiers, not their physical coordinates.
import { channels } from "./observatory-data.js";
const ink = 0x1d3954,
  grey = 0x5e8194,
  paper = 0xfffbec,
  stone = 0xe7dbbd,
  clay = 0xd46b50,
  sea = 0x80bec5,
  leaf = 0x48a67a;
const textColor = 0x152b3c,
  amber = 0xe8812e,
  emerald = 0x007f69,
  blue = 0x435eca;
const pastel = [0x3fb7ab, 0x6688e0, 0xcca544];
const tau = 2 * Math.PI;
const series = (n, cb) => Array.from({ length: n }, (_, i) => cb(i));
function backdrop(id, k) {
  const { box: b, post: p, tree, rod, still: s, ball, group: g } = k;
  const seed = [...id].reduce((n, t, i) => n + t.charCodeAt(0) * (i + 3), 0);
  const rand = (i) => ((i * 137 + seed * 17) % 371) / 371;
  const quay = [
    "bilbao",
    "aarhus",
    "hamburg",
    "riga",
    "stockholm",
    "stavanger",
    "tampere",
    "marseille",
    "rotterdam",
    "barcelona",
    "porto",
    "cork",
    "geneva",
    "reykjavik",
  ].includes(id);
  const high = [
    "hamburg",
    "brussels",
    "milan",
    "rotterdam",
    "bratislava",
    "barcelona",
  ].includes(id);
  const ice = [
    "reykjavik",
    "tampere",
    "stockholm",
    "tallinn",
    "stavanger",
  ].includes(id);
  const green = ice ? 0xcedfd6 : 0xb6d0a2;
  b(s, 0, -0.25, 0, 10, 0.47, 5.75, 0x496f80, true);
  b(s, 0, -0.021, 0, 10.028, 0.19, 5.79, stone, true);
  b(s, 0, 0.066, 0.55, 9.93, 0.051, 4.59, 0x9cb1ac, true);
  b(s, 0, 0.112, 0.14, 9.42, 0.09, 2.95, 0xdadfd4, true);
  b(s, 0, 0.087, -2.12, 9.93, 0.046, 1.43, quay ? sea : green, true);
  const scene = g(s, 0, 0.114, -2.13);
  const colors = [0xf5e6cf, 0xcaa080, 0xe3af97, 0xacc9d4, 0xeac47f, 0xbcd3c2];
  // Layer roofs and streets behind the sensors, leaving sightlines open.
  for (let i = 0; i < 13; i++) {
    if (quay && Math.abs(i - 6) <= 2) continue;
    const w = 0.528 + rand(i) * 0.27,
      h = (high ? 0.906 : 0.39) + rand(i + 2) * (high ? 1.64 : 1.31);
    const house = g(scene, (i - 6) * 0.707, 0, -0.08 - rand(i + 3) * 0.227);
    const roof = ice ? paper : [clay, grey, 0xc35232][(seed + i) % 3];
    const blocks = colors[(i + seed) % colors.length];
    b(house, 0, h * 0.5, 0, w, h, 0.749, blocks, true);
    if (!high) {
      for (const side of [-1, 1])
        b(
          house,
          side * w * 0.265,
          h + 0.072,
          0,
          w * 0.669,
          0.128,
          0.817,
          roof,
        ).rotation.z = -0.545 * side;
      b(house, 0.174, h + 0.14, -0.12, 0.107, 0.307, 0.121, blocks);
    } else b(house, 0, h + 0.071, 0, w + 0.04, 0.115, 0.795, ink, true);
    for (let j = 0.258; j < h - 0.09; j += 0.26) {
      for (let v = 0; v < 2; v++) {
        b(
          house,
          (v - 0.5) * 0.304,
          j,
          0.389,
          0.161,
          0.131,
          0.035,
          rand(i + v + Math.round(j * 9)) > 0.65 ? 0xffe48d : 0x476c86,
        );
      }
      if (high)
        b(
          house,
          Math.sign(i - 6) * 0.506 * w,
          j,
          0,
          0.025,
          0.134,
          0.621,
          0x456985,
        );
    }
  }
  if (quay) {
    b(scene, 0, 0.023, 0, 3.607, 0.026, 1.32, 0x57abb8, true);
    for (let j = 0; j < 18; j++)
      b(
        scene,
        3.28 * (rand(j) - 0.5),
        0.043,
        -0.498 + rand(j * j + 1),
        0.15 + rand(j) * 0.32,
        0.012,
        0.041,
        0xb3e0dd,
      );
    if (["bilbao", "porto", "rotterdam", "hamburg", "cork"].includes(id)) {
      b(scene, 0, 0.61, -0.08, 3.77, 0.127, 0.57, ink, true);
      for (const side of [-1, 1])
        b(scene, side * 1.55, 0.312, -0.08, 0.18, 0.605, 0.56, grey, true);
      for (const z of [-0.357, 0.196]) {
        const arc = (x) => [
          1.702 * x,
          0.719 +
            Math.sqrt(Math.max(0, 1 - x * x)) *
              (id === "bilbao" ? 1.589 : 1.098),
          z,
        ];
        for (let i = 0; i < 20; i++) {
          const a = arc(Math.cos((i * Math.PI) / 20)),
            end = arc(Math.cos(((i + 1) * Math.PI) / 20));
          rod(scene, a, end, 0.039, paper);
          if (i % 2 === 0) rod(scene, [a[0], 0.689, z], a, 0.013, stone);
        }
      }
    } else {
      for (const x of [-1.05, 0.982]) {
        const sail = g(scene, x, 0, 0.07);
        b(sail, 0, 0.153, 0, 0.886, 0.186, 0.351, paper, true);
        p(sail, 0.098, 0.738, 0.04, 0.021, 1.42, ink, 1, 9);
        for (let i = 0; i < 11; i++)
          b(
            sail,
            0.044 - i * 0.017,
            1.31 - i * 0.081,
            0.04,
            0.046 + i * 0.04,
            0.092,
            0.055,
            i < 8 ? paper : clay,
          );
      }
    }
  } else {
    b(scene, 0, 0.02, 0.42, 9.569, 0.028, 0.318, 0x738996);
    for (let i = 0; i < 21; i++)
      b(scene, -4.51 + i * 0.441, 0.048, 0.42, 0.232, 0.012, 0.027, paper);
  }
  for (const [i, x] of [-4.563, -3.77, -1.53, 1.54, 3.72, 4.59].entries()) {
    tree(s, x, -1.44, 0.769 + rand(i + 2) * 0.622, i % 2 ? 0x83bd74 : leaf);
  }
  for (const x of [-4.65, 4.65]) {
    b(s, x, 0.219, 0.15, 0.502, 0.274, 2.26, 0xf1e5cc, true);
    for (let j = 0; j < 6; j++) {
      p(
        s,
        x,
        0.498 + rand(j) * 0.039,
        j * 0.351 - 0.723,
        0.216,
        0.29 + 0.13 * rand(j),
        j % 2 ? 0x6fae60 : leaf,
        0.75,
        9,
      );
    }
  }
  for (let i = 0; i < 5; i++)
    for (const x of [-4.228, 4.228])
      b(s, x, 0.164, i * 0.399 - 0.824, 0.076, 0.026, 0.241, paper);
}
function panel(k) {
  const { T, live } = k;
  const atlas = document.createElement("canvas");
  atlas.width = 1280;
  atlas.height = 206;
  const ctx = atlas.getContext("2d");
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const board = new T.Mesh(
    new T.PlaneGeometry(8.83, 1.415),
    new T.MeshBasicMaterial({ map }),
  );
  board.position.set(0, 0.629, 2.151);
  board.rotation.x = -1.143;
  live.add(board);
  const labels = {
    none: "#465768",
    silent: "#ad5c29",
    one: "#0c917d",
    many: "#586ecf",
  };
  let prior;
  function paint(frame) {
    if (frame.key === prior) return;
    ctx.fillStyle = "#12293e";
    ctx.fillRect(0, 0, 1280, 206);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 24; i++) {
      const hour = frame.row[i],
        x = 15 + i * 52;
      const color =
        hour.incoming === 0
          ? labels.none
          : hour.covered === 0
            ? labels.silent
            : hour.covered === 1
              ? labels.one
              : labels.many;
      ctx.beginPath();
      ctx.roundRect(x, 12, 47, 181, 10);
      ctx.fillStyle = color;
      ctx.fill();
      if (hour.hour === frame.hour) {
        ctx.strokeStyle = "#fff7a3";
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.fillStyle = "#fff";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(String(i).padStart(2, "0"), x + 23.5, 159);
      if (hour.covered) {
        for (let j = 0; j < hour.covered; j++) {
          ctx.beginPath();
          ctx.roundRect(x + 10, 86 - 28 * j, 27, 17, 6);
          ctx.fill();
        }
      } else {
        ctx.lineCap = "round";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(x + 14, 70);
        ctx.lineTo(x + 32, 70);
        ctx.stroke();
        if (hour.incoming === 0) {
          ctx.fillStyle = "#e0e6ed";
          for (let j = 0; j < 4; j++) ctx.fillRect(x + 7 + j * 10, 103, 4, 8);
        }
      }
    }
    map.needsUpdate = true;
    prior = frame.key;
  }
  return {
    paint,
    board,
    dispose() {
      map.dispose();
      board.material.dispose();
      board.geometry.dispose();
    },
  };
}
function alphabet(k, parent, i) {
  const { rod, box: b, post: p } = k;
  const x = 0,
    y = 0.94,
    z = 0.713;
  b(parent, x, y, z, 0.787, 0.753, 0.08, ink, true);
  const line = (x0, y0, x1, y1) =>
    rod(
      parent,
      [x + x0, y + y0, z + 0.052],
      [x + x1, y + y1, z + 0.052],
      0.043,
      paper,
    );
  if (i === 0) {
    line(-0.201, -0.227, 0, 0.24);
    line(0, 0.24, 0.201, -0.227);
    line(-0.122, -0.048, 0.122, -0.048);
  } else if (i === 1) {
    line(-0.13, -0.237, -0.13, 0.237);
    for (const v of [-1, 1]) {
      line(-0.13, v * 0.233, 0.08, v * 0.233);
      line(0.08, v * 0.233, 0.173, v * 0.153);
      line(0.173, v * 0.153, 0.173, v * 0.083);
      line(0.173, v * 0.083, 0.08, 0);
    }
    line(-0.13, 0, 0.08, 0);
  } else {
    line(0.147, 0.151, 0.064, 0.232);
    line(0.064, 0.232, -0.113, 0.232);
    line(-0.113, 0.232, -0.184, 0.148);
    line(-0.184, 0.148, -0.184, -0.148);
    line(-0.184, -0.148, -0.113, -0.232);
    line(-0.113, -0.232, 0.064, -0.232);
    line(0.064, -0.232, 0.147, -0.151);
  }
}
function cabin(k, x, i) {
  const {
    box: b,
    post: p,
    ball,
    tree,
    still: s,
    live,
    group: g,
    T,
    paint,
    rod,
  } = k;
  const lab = g(s, x, 0.156, -0.053);
  const tint = pastel[i];
  b(lab, 0, 0.197, 0, 2.14, 0.362, 1.54, 0x587787, true);
  b(lab, 0, 0.77, 0, 2.039, 1.118, 1.334, paper, true);
  b(lab, 0, 1.288, 0, 2.139, 0.11, 1.452, tint, true);
  b(lab, 0, 1.401, 0, 2.249, 0.157, 1.542, ink, true);
  b(lab, 0, 1.493, 0, 2.063, 0.07, 1.386, paper, true);
  b(lab, 0, 0.424, 0.69, 1.791, 0.124, 0.046, ink, true);
  alphabet(k, lab, i);
  for (const side of [-1, 1]) {
    b(lab, side * 0.69, 0.896, 0.647, 0.435, 0.685, 0.094, 0x658699, true);
    for (let n = 0; n < 5; n++)
      b(
        lab,
        side * 0.69,
        0.694 + n * 0.096,
        0.71,
        0.326,
        0.039,
        0.064,
        paper,
        true,
      );
    b(lab, side * 0.997, 0.839, 0, 0.067, 0.755, 0.76, grey, true);
    for (let n = 0; n < 4; n++)
      b(
        lab,
        side * 1.041,
        0.684 + n * 0.122,
        -0.036,
        0.044,
        0.041,
        0.557,
        paper,
        true,
      );
  }
  // Inlets and electronics sit on a fixed schematic roof.
  p(lab, -0.594, 1.89, 0.186, 0.078, 0.887, grey);
  for (let j = 0; j < 5; j++)
    p(lab, -0.594, 2.19 + j * 0.065, 0.186, 0.174, 0.044, paper, 0.87);
  p(lab, -0.594, 2.522, 0.186, 0.187, 0.09, tint, 0.47);
  b(lab, 0.5, 1.627, 0, 0.75, 0.161, 1.125, grey, true);
  b(lab, 0.5, 1.756, 0, 0.634, 0.139, 0.959, ink, true);
  for (let j = 0; j < 7; j++)
    b(lab, 0.5, 1.842, -0.36 + j * 0.12, 0.484, 0.041, 0.048, 0xa8c3d5, true);
  b(lab, 0.01, 1.59, 0.415, 0.365, 0.105, 0.368, ink, true);
  p(lab, 0.01, 1.801, 0.415, 0.083, 0.412, grey);
  p(lab, 0.01, 1.98, 0.415, 0.193, 0.096, ink);
  const beacon = p(live, x + 0.01, 2.298, 0.362, 0.168, 0.224, tint);
  p(lab, 0.01, 2.296, 0.415, 0.18, 0.078, ink);
  const line = b(live, x, 0.566, 0.673, 1.591, 0.068, 0.068, grey, true, true);
  const h = g(live, x, 0, 0);
  const wire = (x, y, z) => new T.Vector3(x, y, z);
  const curve = new T.CatmullRomCurve3([
    wire(0, 0.557, 0.718),
    wire(0, 0.523, 0.934),
    wire(0, 0.595, 1.161),
    wire(0, 0.756, 1.402),
  ]);
  const conduit = new T.Mesh(
    new T.TubeGeometry(curve, 24, 0.073, 8, false),
    paint(ink),
  );
  h.add(conduit);
  const cable = new T.Mesh(
    new T.TubeGeometry(curve, 24, 0.039, 8, false),
    paint(tint, true),
  );
  cable.position.y = 0.062;
  h.add(cable);
  const pulse = ball(h, 0, 0.72, 1, 0.116, 0.104, 0.084, 0x55edb1);
  const helper = g(live, x, 0.927, -0.042);
  const area = new T.Mesh(
    new T.BoxGeometry(2.27, 1.924, 1.68),
    new T.MeshBasicMaterial({ visible: false }),
  );
  helper.add(area);
  function tick(f, time) {
    const item = f.providers[i];
    const on = item.active && item.chosen;
    const tint = on ? 0x49fac1 : item.chosen ? 0xff8a35 : 0x869aab;
    line.material = paint(tint, true);
    beacon.material = paint(tint, true);
    beacon.scale.y =
      (on ? 0.229 : 0.112) * (on ? 1 + 0.12 * Math.sin(tau * time) : 1);
    beacon.position.y = on ? 2.287 : 2.207;
    pulse.visible = on;
    if (on) {
      const a = (time * 1.22 + 0.1 * i) % 1;
      curve.getPoint(a, pulse.position);
      pulse.position.y += 0.115;
      pulse.material = paint(0x8bffcb, true);
    }
    cable.material = paint(tint, true);
  }
  return {
    tick,
    area,
    dispose() {
      cable.geometry.dispose();
      conduit.geometry.dispose();
      area.geometry.dispose();
      area.material.dispose();
    },
  };
}
export function workshop(id, k) {
  const { box: b, still: s, group: g, tree, person, post: p } = k;
  backdrop(id, k);
  const count = channels[id].length;
  const desks = (count === 2 ? [-2.021, 2.021] : [-2.963, 0, 2.963]).map(
    (x, i) => cabin(k, x, i),
  );
  if (count === 2) {
    for (const x of [-0.47, 0.476])
      tree(s, x, -0.37, 1.448, x > 0 ? leaf : 0x8ab772);
    const human = person(s, 0.18, 0.555, clay);
    human.rotation.y = 0.45;
  }
  const consolePanel = g(s, 0, 0.516, 2.096);
  consolePanel.rotation.x = -1.143;
  b(consolePanel, 0, 0, 0, 9.17, 1.623, 0.16, 0x27445b, true);
  b(consolePanel, 0, 0, 0.059, 8.969, 1.505, 0.06, 0x0d283d);
  for (const x of [-3.94, 3.94]) {
    b(s, x, 0.213, 1.891, 0.408, 0.313, 0.677, ink, true);
    b(s, x, 0.211, 1.891, 0.435, 0.082, 0.691, sea, true);
  }
  const chart = panel(k);
  const run = (f, t) => {
    desks.forEach((d) => d.tick(f, t));
    chart.paint(f);
  };
  run.pick = (ray) => {
    const hits = ray.intersectObjects(
      [chart.board, ...desks.map((d) => d.area)],
      false,
    );
    if (!hits.length) return null;
    const hit = hits[0];
    if (hit.object === chart.board) {
      const col = Math.floor((hit.uv.x * 1280 - 13) / 52);
      return col >= 0 && col < 24 ? { hour: col } : null;
    }
    return { point: desks.findIndex((d) => d.area === hit.object) };
  };
  run.dispose = () => {
    desks.forEach((d) => d.dispose());
    chart.dispose();
  };
  return run;
}
