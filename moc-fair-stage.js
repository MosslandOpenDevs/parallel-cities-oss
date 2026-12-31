import {
  tools,
  white,
  steel,
  ink,
  slate,
  mint,
  teal,
  copper,
  gold,
  blue,
  tau,
  vec,
  states,
  robot,
  dial,
} from "./moc-fair-objects.js";
import { terrain, scaleFor } from "./festival-mesh.js";
import { has, count, money, goal } from "./moc-fair-model.js";

const bases = [
  [-4.18, 0, -0.12],
  [0, 0, -1.82],
  [4.18, 0, -0.12],
];
const inks = [0x16675e, 0x343f73, 0x004d70];
const lights = [0xf7bb47, 0x98c3f3, 0x55e1c7];
const signal = (v) => "#" + v.toString(16).padStart(6, "0");
const loop = (v) => v - Math.floor(v);
const { sin, cos, PI } = Math;
function trim(k, scene, night) {
  const { group, box, tube, basic } = k;
  const deck = group(scene, 0, -0.21, -0.36);
  const cover = night ? 0x234052 : 0xd9e6e4;
  box(deck, 0, -0.3, 0, 12.92, 0.42, 7.52, ink, 0.18);
  box(
    deck,
    0,
    -0.118,
    0,
    12.89,
    0.062,
    7.51,
    night ? 0x5bb3ac : 0x9dc2bf,
    0.03,
  );
  box(deck, 0, 0.02, 0, 12.86, 0.247, 7.47, cover, 0.12);
  for (let i = -12; i < 13; i++)
    box(
      deck,
      i * 0.494,
      0.147,
      0,
      0.008,
      0.007,
      7.16,
      night ? 0x335564 : 0xcadad9,
    );
  for (let i = -7; i < 8; i++)
    box(
      deck,
      0,
      0.147,
      i * 0.493,
      12.53,
      0.007,
      0.008,
      night ? 0x335564 : 0xcadad9,
    );
  for (const x of [-6.19, 6.19])
    for (const z of [-3.51, 3.51]) {
      tube(deck, x, 0.125, z, 0.084, 0.09, slate);
      box(deck, x, 0.172, z, 0.105, 0.01, 0.012, basic(steel)).rotation.y =
        -0.545;
    }
  for (const x of [-5.71, -5.44, -5.17, 5.17, 5.44, 5.71])
    box(deck, x, 0.162, 3.393, 0.184, 0.021, 0.039, basic(night ? mint : teal));
  const anch = group(deck, 0, 0, -3.68);
  box(anch, 0, 0.204, 0, 12.13, 0.129, 0.091, night ? 0x324952 : 0xb6c7ca);
  for (let i = 0; i < 29; i++) {
    const x = (i - 14) * 0.41;
    const hi = 0.15 + 0.085 * (1 + cos(i * 0.65));
    box(
      anch,
      x,
      hi + 0.137,
      0,
      0.285,
      hi * 1.4,
      0.094,
      night ? 0x3f6378 : steel,
      0.02,
    );
  }
  k.batch(deck);
  return deck;
}
function platform(k, parent, i) {
  const { group, box, emit, plate } = k;
  const root = group(parent, ...bases[i]);
  const base = group(root);
  const stripe = emit(lights[i]);
  box(base, 0, 0.03, 0, 3.92, 0.204, 3.93, inks[i], 0.079);
  box(base, 0, 0.142, 0, 3.88, 0.069, 3.87, stripe, 0.032);
  box(base, 0, 0.295, 0, 3.85, 0.26, 3.84, white, 0.09);
  box(base, 0, 0.39, 0, 3.71, 0.088, 3.69, steel, 0.04);
  const txt = plate(root, 0, 0.321, 1.96, 3.08, 0.376, ink);
  box(root, -1.686, 0.3, 1.961, 0.095, 0.269, 0.058, stripe, 0.022);
  box(root, 1.686, 0.3, 1.961, 0.095, 0.269, 0.058, stripe, 0.022);
  k.batch(base);
  return { root, txt, stripe };
}
function topography(k, p, room, night) {
  const { group, tube, rim, box, ball, emit, basic } = k;
  const field = group(p.root, 0, 0.546, -0.022);
  const { land, show, site } = room.terrain.r;
  const factor = scaleFor(site, "relief");
  const base = terrain(land, factor, night, false, true);
  field.add(base.model);
  field.scale.setScalar(0.0353);
  const flags = [];
  for (const xy of show.lamps) {
    const height = (show.start * factor) / 100;
    const pt = base.position(xy, 0);
    tube(field, pt.x, pt.y + height / 2, pt.z, 0.21, height, ink, 0.16, 8);
    const mat = emit(gold);
    const lamp = ball(field, pt.x, pt.y + height, pt.z, 0.96, mat);
    const ring = rim(field, pt.x, pt.y + height, pt.z, 1.8, 0.13, mat);
    flags.push({ mat, ring, lamp });
  }
  const display = group(p.root, 0, 2.01, -1.66);
  for (const x of [-1.45, 1.45]) {
    tube(p.root, x, 1.154, -1.756, 0.057, 1.436, ink);
    tube(p.root, x, 1.438, -1.756, 0.081, 0.207, copper);
  }
  box(display, 0, 0.219, -0.1, 3.578, 1.193, 0.206, ink, 0.09);
  const name = k.plate(display, 0, 0.494, 0.036, 3.27, 0.382);
  const slots = [];
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.452,
      m = emit();
    box(display, x, -0.036, -0.004, 0.37, 0.414, 0.048, m, 0.022);
    slots.push({
      mat: m,
      write: k.plate(display, x, -0.036, 0.068, 0.233, 0.248),
    });
  }
  const lens = group(p.root, -1.343, 1.695, 1.266);
  lens.rotation.y = 0.435;
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3;
    k.strut(
      lens,
      vec(0.336 * cos(a), -1.225, 0.336 * sin(a)),
      vec(0, 0.032, 0),
      0.047,
      ink,
    );
  }
  box(lens, 0, 0.242, 0, 0.753, 0.514, 0.452, ink, 0.081);
  box(lens, -0.109, 0.552, 0.01, 0.268, 0.161, 0.244, slate, 0.052);
  box(lens, 0.252, 0.511, 0.05, 0.126, 0.095, 0.154, copper, 0.024);
  const disk = (z, r, d, mat) => {
    const b = tube(lens, 0, 0.252, z, r, d, mat);
    b.rotation.x = tau / 4;
    return b;
  };
  disk(0.255, 0.21, 0.293, steel);
  disk(0.405, 0.199, 0.122, ink);
  disk(0.482, 0.142, 0.054, blue);
  disk(0.507, 0.118, 0.027, basic(0x142e51));
  ball(lens, -0.047, 0.309, 0.533, 0.04, basic(0xdedfff));
  const shutter = emit();
  ball(lens, 0.285, 0.372, 0.238, 0.039, shutter);
  let active = 0,
    missing = -1;
  return {
    set(model, lang) {
      const { mask, colors, missingLight, missingCamera } = model;
      active = mask;
      missing = missingLight - 1;
      const note = missingLight
        ? "  ·  " +
          missingCamera +
          "  " +
          {
            ko: missingLight + "번 누락",
            en: "missing " + missingLight,
            ja: missingLight + "番なし",
          }[lang]
        : "";
      name(
        site[lang] + note,
        missingLight ? "#fff4e8" : "#fffced",
        0.79,
        missingLight ? "#9d341d" : "#122b40",
      );
      flags.forEach(({ mat, ring, lamp }, i) => {
        mat.color.setHex(
          i === missing ? states.mismatch : has(mask, i) ? gold : 0xaa6d4f,
        );
        ring.visible = i === missing || has(active, i);
        ring.scale.setScalar(i === missing ? 3.12 : 1.74);
        lamp.scale.setScalar(
          i === missing ? 1.54 : has(active, i) ? 1.02 : 0.65,
        );
      });
      slots.forEach(({ mat, write }, i) => {
        const ok = has(mask, i);
        const own = has(room.terrain.masks[0], i);
        const problem = i === missing;
        const tone = problem
          ? states.mismatch
          : own
            ? mint
            : ok
              ? gold
              : 0x4a6476;
        mat.color.setHex(tone);
        write(
          String(i + 1),
          problem ? "#ffffff" : signal(tone),
          problem ? 0.93 : 0.78,
          problem ? "#c03b1b" : "#122b40",
        );
      });
      shutter.color.setHex(colors[0]);
    },
    animate(t) {
      lens.rotation.y = 0.64 + 0.167 * sin(t * 0.86);
      flags.forEach(({ ring, lamp }, i) => {
        const lost = i === missing;
        ring.visible = lost || has(active, i);
        const f = sin(3.6 * t + i * 0.51);
        ring.scale.setScalar(lost ? 3.15 + f * 0.84 : 1.84 + f * 0.38);
        lamp.scale.setScalar(
          (lost ? 1.54 : has(active, i) ? 1.02 : 0.65) + 0.068 * f,
        );
      });
    },
  };
}
function towers(k, p, room, night) {
  const { group, box, plate } = k;
  const building = group(p.root);
  const a = room.request.item.a,
    b = room.request.item.b;
  const clocks = [];
  for (let i = 0; i < 2; i++) {
    const x = (2 * i - 1) * 0.871,
      z = -0.284;
    const tower = group(building, x, 0.432, z);
    const panel = group(p.root, x, 0.432, z);
    box(tower, 0, 1.329, 0, 1.677, 2.587, 1.16, i ? 0x425e80 : 0x237a75, 0.119);
    box(tower, 0, 0.224, 0, 1.73, 0.357, 1.23, white, 0.081);
    for (const side of [-1, 1]) {
      box(tower, side * 0.763, 1.181, 0.595, 0.087, 1.85, 0.092, steel, 0.04);
      for (let g = 0; g < 3; g++)
        box(
          tower,
          side * 0.839,
          1.259,
          (g - 1) * 0.248,
          0.032,
          1.72,
          0.081,
          ink,
          0.01,
        );
    }
    box(tower, 0, 2.819, 0, 1.726, 0.152, 1.333, ink, 0.074);
    box(tower, 0, 2.676, 0, 1.704, 0.146, 1.268, white, 0.061);
    box(tower, 0, 2.958, 0, 1.412, 0.13, 1.013, night ? steel : white, 0.051);
    const clk = dial(k, panel, 0, 1.968, 0.611, 0.663, i);
    const timeText = plate(panel, 0, 1.032, 0.732, 1.31, 0.368);
    const place = plate(panel, 0, 0.571, 0.736, 1.31, 0.307);
    clocks.push({ clk, timeText, place });
  }
  const post = group(building, 0, 0.437, 1.25);
  box(post, 0, 0.043, 0, 3.132, 0.082, 0.487, slate, 0.023);
  for (let i = -6; i <= 6; i++)
    box(
      post,
      i * 0.226,
      0.097,
      0,
      0.07,
      0.034,
      i === 0 ? 0.366 : 0.236,
      i === 0 ? gold : white,
    );

  k.batch(building);

  return {
    set(model, lang) {
      const ev = model.badClock ? room.other : room.request.booking.event;
      for (let i = 0; i < 2; i++) {
        const node = clocks[i],
          stamp = i ? ev.right : ev.left;
        node.clk.update(stamp);
        node.timeText(
          stamp.hhmm,
          model.badClock ? "#fff8ec" : i ? "#a4ede5" : "#ffcd76",
          0.83,
          model.badClock ? "#ab361b" : "#122b40",
        );
        node.place([a, b][i][lang], "#e7ede8", 0.753);
      }
    },
  };
}
function charger(k, p) {
  const { group, tube, rim, box, basic, emit } = k;
  const base = group(p.root, 0, 0.465, 0);
  const robotGroup = group(p.root, 0, 0.465, 0);
  tube(base, 0.337, 0.047, 0.382, 1.136, 0.119, ink, 1.087, 56);
  const ringLight = emit();
  rim(robotGroup, 0.337, 0.117, 0.382, 1.047, 0.032, ringLight);
  tube(base, 0.337, 0.109, 0.382, 0.999, 0.049, teal, 1, 48);
  tube(base, 0.337, 0.139, 0.382, 0.893, 0.059, steel, 0.872, 44);
  const machine = robot(k, robotGroup, 0.335, 0.168, 0.382);
  machine.body.scale.setScalar(1.104);
  box(base, -1.236, 0.744, 0.68, 0.675, 1.469, 0.596, white, 0.147);
  box(base, -1.226, 0.902, 1.01, 0.494, 0.703, 0.145, ink, 0.071);
  for (let i = 0; i < 3; i++)
    box(base, -1.254, 0.318 + i * 0.078, 0.986, 0.293, 0.04, 0.036, slate);
  const powerMark = box(
    robotGroup,
    -1.22,
    1.006,
    1.091,
    0.174,
    0.282,
    0.033,
    ringLight,
    0.016,
  );
  powerMark.rotation.z = -0.44;
  const cable = k.line(
    robotGroup,
    [
      [-1.26, 0.68, 0.952],
      [-1.11, 0.433, 1.354],
      [-0.726, 0.315, 1.345],
      [-0.475, 0.409, 0.951],
      [-0.392, 0.63, 0.631],
    ],
    0.047,
    ink,
  );
  const spark = ballAt(k, robotGroup, ringLight, 0.083);
  const roof = group(base, 0, 2.551, -1.162);
  roof.rotation.x = 0.354;
  for (const sign of [-1, 1])
    tube(base, sign * 1.396, 1.225, -1.151, 0.064, 2.42, slate);
  box(roof, 0, -0.063, 0, 3.393, 0.151, 1.336, white, 0.054);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 3; j++) {
      box(
        roof,
        (i - 3.5) * 0.405,
        0.028,
        (j - 1) * 0.409,
        0.381,
        0.057,
        0.384,
        i % 3 === 1 ? 0x1c5079 : 0x193f6c,
        0.02,
      );
      box(
        roof,
        (i - 3.5) * 0.405,
        0.061,
        (j - 1) * 0.409,
        0.323,
        0.01,
        0.015,
        basic(0x7bb7de),
      );
    }
  for (const sign of [-1, 1])
    tube(base, sign * 1.394, 2.826, -1.145, 0.045, 0.743, ink);
  k.batch(base);
  const label = k.plate(robotGroup, 0, 3.151, -1.103, 3.006, 0.396);
  return {
    set(model, lang) {
      const { colors, s } = model;
      label(
        s.sun.view.city[lang] +
          "  ·  " +
          (model.badPower
            ? "+" + (model.billed - model.meter) + " Wh ?"
            : s.sun.view.stamps[0]),
        model.badPower ? "#fff8ec" : "#dff8ff",
        0.77,
        model.badPower ? "#ab361b" : "#122b40",
      );
      ringLight.color.setHex(colors[2]);
    },
    animate(t, model) {
      machine.update({
        time: t,
        ratio: model.wh / goal,
        color: model.colors[2],
      });
      spark.visible = model.s.bid.wh > 0;
      spark.position.copy(cable.path.getPointAt(loop(0.644 * t)));
    },
  };
}
function ballAt(k, parent, color, r) {
  return k.ball(parent, 0, 0, 0, r, color);
}
function terminal(k, parent) {
  const { box, tube, group, rim, basic } = k;
  const tray = group(parent, 0, 0.066, 2.117);
  box(tray, 0, 0.039, 0, 3.99, 0.26, 1.87, ink, 0.091);
  box(tray, 0, 0.207, 0, 3.88, 0.142, 1.81, teal, 0.068);
  box(tray, 0, 0.44, 0, 3.77, 0.406, 1.722, white, 0.157);
  box(tray, 0.431, 0.743, 0.163, 2.373, 0.345, 0.383, slate, 0.035);
  const console = group(tray, 0.39, 0.847, 0.353);
  console.rotation.x = -0.58;
  const price = k.plate(console, 0.042, 0.0, 0.032, 2.56, 0.584);

  for (let i = 0; i < 3; i++) {
    const x = -1.407;
    tube(tray, x, 0.72 + 0.093 * i, 0.15, 0.312, 0.096, copper, 0.312, 44);
    tube(tray, x, 0.736 + 0.093 * i, 0.15, 0.306, 0.092, gold, 0.306, 44);
  }
  const mark = group(tray, -1.357, 1.326, 0.159);
  const coin = tube(mark, 0, 0, 0, 0.453, 0.115, gold, 0.453, 48);
  coin.rotation.x = PI / 2;
  rim(mark, 0, 0, 0.061, 0.401, 0.021, basic(0xffeda7), true);
  const path = [
    [-0.191, -0.151],
    [-0.191, 0.156],
    [0, -0.026],
    [0.191, 0.156],
    [0.191, -0.151],
  ];
  for (let i = 1; i < path.length; i++)
    k.strut(
      mark,
      vec(...path[i - 1], 0.076),
      vec(...path[i], 0.076),
      0.037,
      basic(0xfffbed),
    );
  return {
    set(model) {
      price(
        money(model.amount) + " MOC",
        model.s.config.step === "draft" && model.s.bid.shortage
          ? "#ff9455"
          : "#bff9df",
        0.764,
      );
    },
    animate(t) {
      mark.position.y = 1.364 + 0.078 * sin(t * 2.15);
      mark.rotation.y = 0.502 * sin(t * 1.67);
      mark.rotation.x = -0.259;
    },
  };
}
export function construct(scene, s, night) {
  const k = tools(),
    root = k.group(scene);
  const { ball } = k;
  trim(k, root, night);
  const land = bases.map((_, i) => platform(k, root, i));
  const shows = [
    topography(k, land[0], s.f, night),
    towers(k, land[1], s.f, night),
    charger(k, land[2]),
    terminal(k, root),
  ];
  const routes = land.map(({ stripe }, i) => {
    const curves = [
      [
        [-1.86, 0.115, 2.25],
        [-2.36, 0.108, 2.314],
        [-3.91, 0.089, 2.221],
        [-4.176, 0.103, 1.821],
      ],
      [
        [0, 0.11, 1.402],
        [0.014, 0.12, 0.76],
        [0, 0.119, 0.02],
      ],
      [
        [1.87, 0.116, 2.25],
        [2.633, 0.111, 2.314],
        [3.877, 0.099, 2.221],
        [4.197, 0.104, 1.82],
      ],
    ];
    const { path } = k.line(root, curves[i], 0.047, slate);
    const pellets = [0, 1, 2].map(() => ball(root, 0, 0, 0, 0.077, stripe));
    return { path, pellets };
  });
  let current = null;
  return {
    set(model, lang) {
      current = model;
      for (const [i, { stripe, txt }] of land.entries()) {
        stripe.color.setHex(model.colors[i]);
        txt(
          [
            count(model.mask) + " / 7",
            model.stamp.slice(0, 10) + " · " + model.stamp.slice(11) + "Z",
            model.badPower
              ? model.meter + " ≠ " + model.billed + " Wh"
              : model.wh + " / 300 Wh",
          ][i],
          signal(model.colors[i]),
          i === 1 ? 0.714 : 0.81,
        );
      }
      for (const obj of shows) obj.set(model, lang);
    },
    tick(t) {
      if (!current) return;
      for (const obj of shows) obj.animate?.(t, current);
      for (const [i, { path, pellets }] of routes.entries()) {
        const on = current.s.bid.reserved[i] > 0;
        pellets.forEach((p, j) => {
          p.visible = on;
          p.position.copy(path.getPointAt(loop(0.439 * t + j / 3)));
        });
      }
    },
    dispose() {
      k.dispose(root);
    },
    root,
  };
}
export function presentation(s, order) {
  const { bid: b } = s;
  const mask = order?.ok ? order.mask : b.photo.total;
  const badClock = order?.blocked.includes("record") || false;
  const hasPower = order?.ok ? order.paid.includes("charge") : true;
  const wh = s.sun.free + (hasPower ? b.received : 0);
  const badPower = !!order?.blocked.includes("charge");
  const record = badPower
    ? order.copies.find((x) => x.job === "charge").record
    : null;
  const meter = record?.samples.at(-1)[1] ?? 0,
    billed = record?.claimedWh ?? 0;
  const badPhoto = order?.blocked.find((x) => x.startsWith("print-"));
  const file = badPhoto
    ? order.copies.find((x) => x.job === badPhoto).record
    : null;
  const missingCamera = file?.camera || "";
  const expected = file ? s.f.terrain.masks[missingCamera === "B" ? 1 : 2] : 0;
  const missingLight = file
    ? 1 +
      Array.from({ length: 7 }, (_, i) => i).find(
        (n) => has(expected, n) && !file.lights.includes(n + 1),
      )
    : 0;
  const states3 =
    order?.status ||
    b.match.map((v, i) => (v ? "ready" : b.due[i] ? "partial" : "off"));
  return {
    s,
    order,
    states: states3,
    mask,
    badClock,
    badPower,
    meter,
    billed,
    missingLight,
    missingCamera,
    wh,
    colors: states3.map((k) => states[k]),
    stamp: (badClock ? s.f.other : s.f.request.booking.event).stamp,
    amount: order?.ok ? order.pay : b.total,
  };
}
