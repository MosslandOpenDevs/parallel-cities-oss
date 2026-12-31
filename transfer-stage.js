// A diagram of the two berths. The separate route view uses the archive's
// stop coordinates. Building shapes, platform and vehicles are illustrative.
import { stations } from "./transfer-cities.js";
import { timetables } from "./transfer-times.js";

const ink = 0x193344,
  dark = 0x203e52,
  glass = 0x335973,
  cloud = 0xf5f5ed,
  ivory = 0xf9e5be,
  mint = 0x67cfb9,
  teal = 0x007b6e,
  yellow = 0xffc456,
  orange = 0xee8440,
  wood = 0xa35b36,
  brick = 0xb3634d,
  grass = 0x77a677;
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => ((n = clamp(n)), n * n * (3 - 2 * n));

function district(city, k) {
  const { T, box, ball, group, still, tree, post, house, rod } = k;
  const seed = Array.from(city).reduce(
    (sum, c, i) => sum + c.charCodeAt(0) * i,
    0,
  );
  const base = group(still, 0, 0, 0);
  box(base, 0, -0.267, 0, 10, 0.466, 5.74, 0x8baab3, true);
  box(base, 0, -0.06, 0, 9.99, 0.166, 5.736, 0xe6ddcb, true);
  box(base, 0, 0.023, -0.43, 9.96, 0.043, 2.75, 0x627987);
  box(base, 0, 0.052, 0.96, 9.86, 0.07, 0.125, cloud);
  box(base, 0, 0.061, -1.84, 9.86, 0.08, 0.115, cloud);
  box(base, 0, 0.042, -2.31, 9.86, 0.07, 0.92, 0xa2caa7);
  box(base, 0, 0.062, 1.88, 9.83, 0.096, 1.75, 0xd7cdb4);
  for (let i = -7; i <= 7; i++) {
    box(base, i * 0.641, 0.051, -0.41, 0.316, 0.01, 0.042, cloud);
    box(
      base,
      i * 0.641,
      0.116,
      1.042,
      0.578,
      0.013,
      0.111,
      i % 2 ? ivory : yellow,
    );
    box(base, i * 0.641, 0.112, 1.886, 0.012, 0.006, 1.57, 0xbcaf97);
  }
  for (let i = 0; i < 10; i++)
    box(base, 4.39, 0.053, -1.6 + i * 0.248, 0.735, 0.012, 0.127, cloud);
  for (const x of [-1.78, 1.78]) {
    for (let i = 0; i < 2; i++) {
      const p = x + (i ? 1 : -1) * 1.521;
      box(base, p, 0.053, 0.334, 0.041, 0.012, 1.0, yellow);
    }
    box(base, x, 0.051, 0.86, 3.07, 0.012, 0.025, yellow);
  }
  const eurasia = stations[city].region === 1;
  const glassCity = ["detroit", "canberra", "adelaide", "winnipeg"].includes(
    city,
  );
  const gables = ["kuopio", "turku", "prague", "belfast"].includes(city);
  const coast = ["venice", "lisbon", "palermo", "adelaide"].includes(city);
  for (let i = -4; i <= 4; i++) {
    const j = i + 4,
      v = (seed * 13 + j * 181) % 23;
    const style = glassCity ? 2 : gables ? 1 : 0;
    if (i >= -1 && i <= 1) continue;
    const h = (glassCity ? 1.46 : 1.19) + v * (glassCity ? 0.073 : 0.041);
    house(
      base,
      i * 1.02,
      -2.28,
      0.95,
      h,
      0.793,
      (glassCity
        ? [0xa5d0d8, 0x859eb6, 0xe7e2cc]
        : [0xf0b797, 0xfce1b1, 0xe7cec0, 0xd78968])[v % (glassCity ? 3 : 4)],
      style,
    );
    if (eurasia) {
      for (const x of [-0.23, 0.23]) {
        box(base, i * 1.02 + x, 0.27, -1.858, 0.333, 0.368, 0.048, 0x34646f);
        box(
          base,
          i * 1.02 + x,
          0.482,
          -1.783,
          0.414,
          0.048,
          0.213,
          j % 2 ? 0xe87655 : teal,
        ).rotation.x = 0.2;
      }
    }
  }
  // City silhouettes. These are intentionally low detail at this scale.
  if (city === "belfast" || city === "prague" || city === "rennes") {
    box(base, 0, 0.83, -2.3, 2.8, 1.57, 0.87, 0xe5cfad);
    box(base, 0, 1.59, -2.3, 2.88, 0.14, 0.96, cloud);
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.31;
      box(base, x, 0.8, -1.834, 0.17, 0.91, 0.046, glass);
      post(base, x - 0.126, 0.805, -1.776, 0.046, 1.247, cloud, 0.85, 10);
    }
    for (const x of [-1.12, 1.12]) {
      box(base, x, 1.74, -2.365, 0.47, 0.57, 0.59, ivory);
      post(base, x, 2.17, -2.37, 0.359, 0.52, teal, 0, 4).rotation.y =
        Math.PI / 4;
      post(base, x, 2.5, -2.36, 0.027, 0.24, ink);
    }
    post(base, 0, 1.92, -2.31, 0.496, 0.612, cloud, 1, 16);
    ball(base, 0, 2.22, -2.31, 0.52, 0.52, 0.52, 0x3c9b8a);
    post(base, 0, 2.79, -2.31, 0.108, 0.29, 0x35685e, 0.6, 8);
    post(base, 0, 3.03, -2.31, 0.025, 0.26, yellow, 0.5, 8);
  } else if (glassCity) {
    if (city === "canberra") {
      box(base, 0, 0.58, -2.31, 2.97, 1.04, 0.88, cloud);
      for (let i = -6; i <= 6; i++)
        box(base, 0.214 * i, 0.61, -1.858, 0.124, 0.664, 0.044, glass);
      for (const x of [-0.78, 0.78])
        for (const z of [-0.35, 0.35])
          rod(base, [x, 1.04, -2.31 + z], [0, 2.58, -2.31], 0.052, cloud);
      post(base, 0, 2.33, -2.31, 0.036, 1.79, ink);
      box(base, 0.294, 2.983, -2.31, 0.54, 0.293, 0.052, 0x3857bc);
    } else {
      for (const n of [-1, 0, 1]) {
        let h = n === 0 ? 3.0 : n === 1 ? 2.14 : 2.45;
        const x = n * 0.863;
        house(base, x, -2.31, 0.76, h, 0.78, n === 0 ? 0xb1c3ce : 0x8298a8, 2);
        box(base, x, h + 0.207, -2.31, 0.52, 0.3, 0.52, 0xb4c3cb);
        for (const a of [-1, 1])
          box(base, x + a * 0.26, h / 2, -1.883, 0.075, h, 0.034, 0xe6cb9e);
      }
    }
  } else if (coast || city === "grenoble") {
    const p = group(base, 0.15, 0, -2.29);
    for (const x of [-1, 0.78])
      house(p, x, 0, 0.88, 1.72 - Math.sign(x) * 0.28, 0.75, ivory);
    box(p, -0.19, 1.301, 0, 0.538, 2.5, 0.578, brick);
    box(p, -0.19, 2.485, 0, 0.652, 0.44, 0.663, cloud);
    for (const x of [-0.15, 0, 0.15])
      box(p, x - 0.19, 2.48, 0.342, 0.102, 0.3, 0.041, dark);
    post(p, -0.19, 3.033, 0, 0.5, 0.687, 0x3a8779, 0, 4).rotation.y =
      Math.PI / 4;
    post(p, -0.19, 3.43, 0, 0.022, 0.184, yellow);
  } else {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.57,
        h = 1.61 + ((seed + 13 * j) % 8) * 0.099;
      const color = [0x9a5148, 0xeab880, 0xf5dcb2, 0xc58a7a, 0xa6ccc4][j + 2];
      house(base, x, -2.27, 0.55, h, 0.781, color, gables ? 1 : 0);
      box(base, x, 0.409, -1.868, 0.21, 0.605, 0.044, j % 2 ? 0x284d62 : teal);
      post(base, x, 0.766, -1.882, 0.111, 0.053, cloud);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.24;
    if (i !== 0)
      tree(
        base,
        x,
        -1.755,
        1.02 + 0.18 * ((seed + Math.abs(i)) % 3),
        i % 2 ? 0x449a81 : 0x86b55d,
        coast,
      );
  }
  // A path in front of the buses and a canopy behind the boarding area.
  for (const x of [-4.29, 4.34]) {
    box(base, x, 0.174, 2.103, 0.796, 0.14, 0.836, 0x98bc91, true);
    tree(base, x, 2.103, 1.62, 0x4d9472, coast);
  }
  for (const s of [-1, 1]) {
    const x = 3.43 * s;
    for (const u of [-0.325, 0.325]) {
      post(base, x + u, 0.321, 1.9, 0.046, 0.481, dark);
      post(base, x + u, 0.321, 2.23, 0.045, 0.481, dark);
    }
    for (let j = 0; j < 3; j++)
      box(base, x, 0.533, 1.903 + j * 0.12, 1.091, 0.079, 0.096, wood, true);
    box(base, x, 0.721, 2.266, 1.091, 0.195, 0.073, wood, true);
    post(base, x - 0.29 * s, 1.17, 1.414, 0.031, 2.16, ink);
    rod(
      base,
      [x - 0.29 * s, 2.234, 1.414],
      [x - 0.29 * s, 2.56, 1.07],
      0.032,
      ink,
    );
    box(base, x - 0.29 * s, 2.545, 0.992, 0.169, 0.086, 0.281, dark, true);
    box(base, x - 0.29 * s, 2.498, 0.986, 0.16, 0.03, 0.22, ivory, false, true);
  }
  // Front corners are kept low so the transfer path is never behind a shelter.
  for (let n = 0; n < 5; n++) {
    const x = -1.82 + n * 0.91;
    box(base, x, 0.158, 2.486, 0.846, 0.102, 0.387, 0xbd9475, true);
    for (let j = -1; j <= 1; j++)
      ball(
        base,
        x + j * 0.228,
        0.257,
        2.477,
        0.177,
        0.11,
        0.148,
        j === 0 ? 0x64ab84 : grass,
      );
  }
}

function board(k, parent, line, x, y, z, w, h, resources) {
  const { T } = k;
  const el = document.createElement("canvas");
  el.width = 256;
  el.height = 96;
  const ctx = el.getContext("2d");
  ctx.fillStyle = "#132b3c";
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = "#fff2ae";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 84px Arial,sans-serif";
  ctx.fillText(line, 128, 52, 231);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  const shape = new T.PlaneGeometry(w, h),
    paint = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
  const obj = new T.Mesh(shape, paint);
  parent.add(obj);
  obj.position.set(x, y, z);
  resources.push(tex, paint, shape);
  return obj;
}
function coach(k, route, theme, resources) {
  const { box, group, post, live, pickShadow, T } = k;
  const g = group(live, 0, 0.047, 0);
  const doors = [],
    wheels = [];
  box(g, 0, 0.014, 0, 2.907, 0.015, 0.987, 0x384f60, true);
  box(g, 0, 0.637, 0, 2.83, 0.981, 0.882, theme, true);
  box(g, -0.024, 0.795, 0, 2.786, 0.588, 0.9, ink, true);
  box(g, -0.023, 1.117, 0, 2.777, 0.134, 0.899, cloud, true);
  box(g, -0.18, 1.218, 0, 1.226, 0.101, 0.584, 0xd6e4e0, true);
  for (let i = 0; i < 7; i++)
    box(g, -0.586 + i * 0.138, 1.272, 0, 0.067, 0.014, 0.33, 0x8ba1a6, true);
  box(g, 1.389, 0.798, 0, 0.067, 0.51, 0.802, glass, true);
  for (const sign of [-1, 1]) {
    box(g, 0.011, 0.479, sign * 0.448, 2.723, 0.051, 0.018, cloud);
    for (let i = 0; i < 8; i++) {
      const x = -1.169 + i * 0.333;
      box(g, x, 0.779, sign * 0.453, 0.284, 0.405, 0.018, glass, true);
      if (i % 3 === 0)
        box(
          g,
          x - 0.076,
          0.778,
          sign * 0.468,
          0.031,
          0.361,
          0.01,
          0x80abb8,
        ).rotation.z = -0.282;
    }
    for (const slot of [-0.838, 0.861]) {
      const wheel = group(g, slot, 0.212, sign * 0.445);
      post(wheel, 0, 0, 0, 0.216, 0.107, ink, 1, 24).rotation.x = Math.PI / 2;
      post(wheel, 0, 0, sign * 0.062, 0.116, 0.04, 0x93a7ae, 1, 16).rotation.x =
        Math.PI / 2;
      post(wheel, 0, 0, sign * 0.085, 0.054, 0.016, ivory, 1, 14).rotation.x =
        Math.PI / 2;
      box(wheel, 0, 0, sign * 0.096, 0.176, 0.027, 0.009, cloud);
      wheels.push(wheel);
    }
    box(
      g,
      1.416,
      0.382,
      sign * 0.283,
      0.044,
      0.105,
      0.204,
      0xffedac,
      true,
      true,
    );
    box(g, -1.414, 0.35, sign * 0.282, 0.041, 0.13, 0.14, 0xf04927, true, true);
    box(g, 1.23, 0.964, sign * 0.539, 0.115, 0.161, 0.077, ink, true);
    box(g, 1.23, 1.021, sign * 0.478, 0.043, 0.041, 0.145, dark);
  }
  box(g, 0, 0.362, 0.462, 0.473, 0.151, 0.024, ink, true);
  box(g, 0.027, 0.558, 0.466, 0.532, 0.867, 0.028, dark, true);
  for (const sign of [-1, 1]) {
    const panel = group(g, 0.018 + sign * 0.122, 0.564, 0.488);
    box(panel, 0, 0, 0, 0.224, 0.812, 0.031, cloud);
    box(panel, 0, 0.088, 0.02, 0.158, 0.462, 0.041, glass);
    box(panel, sign * 0.075, 0, 0.05, 0.021, 0.374, 0.022, yellow);
    doors.push([panel, sign]);
  }
  board(k, g, route, -0.803, 0.821, 0.483, 1.011, 0.382, resources);
  board(k, g, route, 1.452, 0.906, 0, 0.764, 0.285, resources).rotation.y =
    Math.PI / 2;
  const badge = box(g, 0, 1.315, -0.06, 0.963, 0.124, 0.575, theme, true);
  badge.visible = false;
  const signal = box(
    g,
    1.42,
    0.456,
    -0.36,
    0.06,
    0.089,
    0.145,
    yellow,
    true,
    true,
  );
  const lightMat = new T.MeshBasicMaterial({ color: yellow });
  resources.push(lightMat);
  signal.material = lightMat;
  pickShadow(g);
  return (x, z, yaw, open, wait, t) => {
    g.position.x = x;
    g.position.z = z;
    g.rotation.y = yaw;
    g.visible = x > -6.42 && x < 6.42;
    if (!g.visible) return;
    for (const w of wheels) w.rotation.z = -x / 0.211;
    for (const [p, sign] of doors)
      p.position.x = 0.018 + sign * (0.122 + 0.2 * open);
    signal.visible = wait;
    badge.visible = wait;
    lightMat.color.setHex(t % 6 < 3 ? yellow : orange);
  };
}
function traveler(k, p, color, i) {
  const { T, group, post, ball, box, pickShadow } = k;
  const g = group(p, 0, 0.097, 0);
  const skin = [0xffc78b, 0xaf7558, 0xcf9071, 0xf1be90][i % 4];
  post(g, 0, 0.362, 0, 0.129, 0.302, color, 0.92, 12);
  ball(g, 0, 0.536, 0, 0.116, 0.12, 0.11, skin);
  ball(g, -0.011, 0.602, -0.016, 0.125, 0.083, 0.116, i % 2 ? 0x5a453b : ink);
  if (i % 2) box(g, 0, 0.662, 0.032, 0.214, 0.044, 0.206, orange, true);
  box(g, 0, 0.346, -0.127, 0.197, 0.241, 0.093, dark, true);
  const limbs = [];
  for (const s of [-1, 1]) {
    const arm = group(g, 0.141 * s, 0.48, 0);
    post(arm, 0, -0.104, 0, 0.042, 0.21, color, 1, 10);
    ball(arm, 0, -0.222, 0, 0.043, 0.059, 0.043, skin);
    const leg = group(g, 0.072 * s, 0.239, 0);
    post(leg, 0, -0.098, 0, 0.047, 0.196, 0x2e5477, 1, 10);
    box(leg, 0, -0.202, 0.023, 0.096, 0.081, 0.155, ink, true);
    limbs.push({ arm, leg, s });
  }
  pickShadow(g);
  return (x, z, facing, stride, visible) => {
    g.visible = visible;
    if (!visible) return;
    g.rotation.y = facing;
    g.position.set(x, 0.109 + 0.028 * Math.abs(stride), z);
    for (const { arm, leg, s } of limbs) {
      arm.rotation.x = s * stride * 0.47;
      leg.rotation.x = -s * stride * 0.45;
    }
  };
}
export function stopScene(key, k) {
  const { live, still, box, post, tree, person, group } = k;
  const [city, tag] = key.split("!");
  const [first, second] = timetables[city].samples[Number(tag)];
  district(city, k);
  const resources = [];
  const a = coach(k, first.name, teal, resources);
  const b = coach(k, second.name, orange, resources);
  for (const x of [-2.85, 2.85]) {
    post(still, x, 0.872, 1.183, 0.032, 1.58, ink);
    box(still, x, 1.636, 1.18, 0.634, 0.302, 0.066, ink, true);
    board(
      k,
      live,
      x < 0 ? first.name : second.name,
      x,
      1.636,
      1.224,
      0.616,
      0.246,
      resources,
    );
  }
  const walkers = Array.from({ length: 6 }, (_, i) =>
    traveler(
      k,
      live,
      [0xf09455, 0x278d89, 0x4e7ccc, 0xd25152, 0xa379c3, 0x538972][i],
      i,
    ),
  );
  const blocks = [];
  for (let j = 0; j < 8; j++) {
    const x = -1.463 + 0.409 * j;
    const q = group(live, x, 0.134, 1.39);
    for (const s of [-1, 1])
      box(
        q,
        0,
        0,
        0.053 * s,
        0.174,
        0.021,
        0.058,
        teal,
        false,
        true,
      ).rotation.y = 0.731 * s;
    k.pickShadow(q);
    blocks.push(q);
  }
  // Two positions on the same curb. Only the incoming trip and passenger
  // handoff are timed. The approach, dwell, road and scenery are schematic.
  const update = ({ s, time }, anim) => {
    const { arrival, ready, leave, later, held, connection, board, missed } = s;
    const dt = time - arrival;
    const go = clamp((dt - 42) / 105);
    const offset = -4.93 * (1 - clamp(1 + dt / 228)) ** 2 + 8.54 * go * go;
    const turn = ease((dt - 25) / 52);
    const x = -1.78 + offset;
    a(
      x,
      0.268 - turn * 1.407,
      Math.sin(Math.PI * turn) * 0.34,
      ease(dt / 6) * (1 - ease((dt - 24) / 8)),
      false,
      time,
    );
    const secondTrip = missed && time > later - 146;
    const top = secondTrip ? later : leave,
      away = clamp((time - top) / 104);
    const inBay = secondTrip ? ease((time - later + 146) / 114) : 1;
    const intoStop = 1 - inBay;
    const wait = !secondTrip && held > 0 && time >= connection && time < top;
    b(
      1.77 - 8.41 * intoStop + 4.82 * away * away,
      0.268,
      0,
      ease((inBay - 0.92) * 14) * (1 - ease((time - top + 8) / 8)),
      wait,
      time,
    );
    const crowd = Math.min(6, s.config.change);
    for (let i = 0; i < walkers.length; i++) {
      const r = (i + 0.5) / crowd;
      const d = dt - r * 12;
      const alight = ease(d / 12);
      const slide = ease((d - 10) / 24);
      const waitingX = 0.163 + (i % 3) * 0.523;
      const waitingZ = 1.699 + Math.floor(i / 3) * 0.412;
      const entry = ease((time - (board - 17 + r * 5)) / 12);
      const sx = -1.78 + slide * (waitingX + 1.78);
      const sz = 0.705 + (waitingZ - 0.705) * alight;
      const cx = sx + (1.78 - sx) * entry,
        cz = sz + (0.685 - sz) * entry;
      const angle =
        entry > 0
          ? Math.PI - 0.44
          : slide >= 1
            ? Math.PI
            : slide > 0
              ? Math.PI / 2
              : 0;
      const step = d < 35 || entry > 0 ? Math.sin(d * 0.83) : 0;
      walkers[i](
        cx,
        cz,
        angle,
        step,
        i < crowd && d >= 1 && time < board && entry < 1,
      );
    }
    for (let i = 0; i < blocks.length; i++) {
      const q = blocks[i];
      q.visible = time < s.end && time < board;
      q.scale.setScalar(0.83 + 0.32 * Math.sin(3.31 * anim - i * 1.11));
    }
  };
  update.dispose = () => {
    for (const item of resources) item.dispose();
  };
  return update;
}
