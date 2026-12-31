// A pair of miniature clock works. The architecture is illustrative.
// Dials, calendar tiles and UTC offsets follow the same UTC frame.
import { orders } from "./clock-zones.js";
const tau = Math.PI * 2;
const cream = 0xfff6df,
  brass = 0xe9ac4c,
  ochre = 0xf3b65a,
  fire = 0xdf6946,
  ink = 0x163753,
  near = 0x196c69,
  far = 0x425598;
const blue = 0x80b4cd,
  water = 0x62bac3,
  mint = 0x68af8d,
  dark = 0x193046;
const signs = [0xb7492d, 0x479c81, 0xdda049, 0x486fb1, 0xc25e45, 0x416579];
const tiled = [0xefb886, 0xf2d9a5, 0xeb977e, 0xbeddd7, 0x78a5c9, 0xffc980];
const index = (s) =>
  [...s].reduce((total, c, i) => total + c.charCodeAt(0) * (i + 7), 0);
const groupBy = (id) =>
  [
    [
      "apia",
      "pagopago",
      "papeete",
      "tarawa",
      "honolulu",
      "noumea",
      "male",
      "portlouis",
      "colombo",
      "nairobi",
      "juba",
      "saotome",
      "kingston",
      "singapore",
      "portofspain",
      "portauprince",
      "georgetown",
      "bangkok",
      "accra",
      "abidjan",
      "chattogram",
      "yangon",
      "dili",
      "riobranco",
      "mexico",
    ],
    [
      "almaty",
      "bishkek",
      "stjohns",
      "ulaanbaatar",
      "nuuk",
      "lapaz",
      "puntaarenas",
      "santiago",
      "toronto",
      "denver",
      "kathmandu",
      "thimphu",
    ],
    [
      "casablanca",
      "windhoek",
      "kabul",
      "dubai",
      "ankara",
      "athens",
      "tijuana",
      "phoenix",
      "losangeles",
      "caracas",
      "johannesburg",
    ],
  ].findIndex((v) => v.includes(id));
function neighbourhood(k, id, p, side, wet) {
  const { group: g, box: b, post, ball, tree, person } = k;
  const seed = index(id),
    climate = groupBy(id),
    tone = side < 0 ? near : far;
  const tropical = climate === 0,
    snow = climate === 1;
  const next = (i) => ((seed + i * 47) % 107) / 106;
  b(p, 0, -0.176, 0, 4.39, 0.57, 4.84, 0x375971, true);
  b(p, 0, -0.008, 0, 4.4, 0.245, 4.85, 0xfae4bd, true);
  b(
    p,
    0,
    0.097,
    0,
    4.3,
    0.119,
    4.75,
    wet ? water : climate === 2 ? 0xd5bf93 : 0xa9c89d,
    true,
  );
  b(p, 0, 0.179, -0.647, 4.24, 0.129, 3.38, 0xe6dcc0, true);
  b(
    p,
    0,
    0.24,
    -1.82,
    4.23,
    0.111,
    1.06,
    tropical ? 0x8fb998 : snow ? 0xc3cbca : 0xd7b884,
    true,
  );
  // Layered rooflines behind the dials.
  if (snow || climate === 2) {
    for (let i = 0; i < 3; i++) {
      const h = 1.4 + next(i) * 1.4;
      const mt = g(p, -1.33 + i * 1.34, 0.275, -1.976);
      post(mt, 0, h / 2, 0, 0.684, h, snow ? 0x7c9ea6 : 0xc47e5c, 0.092, 6);
      post(
        mt,
        0,
        h * 0.883,
        0,
        0.224,
        h * 0.254,
        snow ? cream : 0xe5b889,
        0.08,
        6,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const width = 0.594 + next(i + 54) * 0.098;
    const house = g(p, (i - 2.5) * 0.676, 0.25, -1.562 + next(i) * 0.138);
    const high = climate === -1 || i === 0 || i === 5;
    const h = (high ? 1.734 : 0.845) + next(i + 7) * (high ? 1.07 : 0.86);
    const color = tiled[(i + seed) % 6],
      cap = signs[(seed + i * 7) % 6];
    b(house, 0, h / 2, 0, width, h, 0.748, color, true);
    b(house, 0, h - 0.013, 0, width + 0.035, 0.13, 0.785, cream, true);
    if (climate === 2 && (i + seed) % 3 === 0) {
      ball(house, 0, h + 0.044, 0, 0.305, 0.365, 0.305, tone);
      post(house, 0, h + 0.437, 0, 0.021, 0.19, brass, 0.05, 9);
      ball(house, 0, h + 0.502, 0, 0.056, 0.056, 0.056, brass);
    } else if (tropical || snow) {
      for (const k of [-1, 1])
        b(
          house,
          k * 0.176,
          h + 0.108,
          0,
          0.459,
          0.091,
          0.825,
          snow ? cream : cap,
          true,
        ).rotation.z = -0.5 * k;
    } else {
      b(house, 0, h + 0.077, 0, width + 0.071, 0.102, 0.809, cap, true);
      b(house, 0.066, h + 0.208, -0.083, 0.266, 0.235, 0.31, tone, true);
    }
    for (let v = 0.32; v < h - 0.1; v += 0.345)
      for (const x of [-0.139, 0.139]) {
        const lit = next(i + Math.round(v * 8) + (x > 0 ? 4 : 0)) > 0.72;
        b(
          house,
          x,
          v,
          0.376,
          0.148,
          0.184,
          0.035,
          lit ? 0xffdb83 : 0x375c78,
          false,
          lit,
        );
        if (high)
          b(house, side * width * 0.502, v, x, 0.034, 0.184, 0.146, 0x47657c);
      }
    if (i === 0 || i === 5) {
      b(house, 0, 0.113, 0.45, 0.773, 0.191, 0.378, cap, true);
      b(house, -0.04, 0.245, 0.382, 0.215, 0.48, 0.061, ink);
    }
  }
  for (const sign of [-1, 1]) {
    const plaza = g(p, sign * 1.638, 0.247, -0.712);
    for (let t = 0; t < 2; t++) {
      tree(
        plaza,
        t === 1 ? 0.213 * sign : -0.147 * sign,
        t * 0.681,
        0.992 + next(t + sign + 9) * 0.722,
        t === 1 ? mint : 0x307d66,
        tropical,
      );
    }
    const light = g(p, sign * 1.854, 0, 0.358);
    post(light, 0, 0.729, 0, 0.024, 0.984, ink);
    post(light, 0, 1.261, 0, 0.083, 0.205, 0xffd791, 1, 10, true);
    post(light, 0, 1.386, 0, 0.128, 0.111, ink, 0.21, 10);
  }
  for (const x of [-1.15, 1.41]) {
    const pp = person(p, x, 0.825, signs[(seed + (x > 0 ? 1 : 0)) % 6]);
    pp.position.y = 0.253;
    pp.scale.setScalar(0.68);
  }
}
function gangway(k) {
  const { still: s, rod, box: b, post, group: g, ball } = k;
  b(s, 0, -0.183, 0.075, 1.54, 0.25, 1.456, ink, true);
  b(s, 0, 0.104, 0.075, 1.416, 0.174, 1.4, brass, true);
  for (let h = 0; h < 8; h++)
    b(s, 0, 0.19, (h - 3.5) * 0.157 + 0.08, 1.423, 0.083, 0.12, 0xe4ba87, true);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.205;
      post(s, x, 0.413, 0.08 + side * 0.638, 0.029, 0.42, ink);
    }
    b(s, 0, 0.628, 0.08 + side * 0.638, 1.37, 0.066, 0.059, ink, true);
  }
  for (const x of [-0.449, 0.449]) {
    post(s, x, 0.068, 1.515, 0.132, 0.387, 0x396c7c, 1, 16);
    post(s, x, 0.262, 1.515, 0.132, 0.125, cream, 1, 16);
    post(s, x, 0.379, 1.515, 0.134, 0.126, fire, 1, 16);
    ball(s, x, 0.455, 1.515, 0.119, 0.053, 0.119, fire);
  }
  const mid = g(s, 0, 0.001, -0.869);
  b(mid, 0, 0.754, 0, 0.873, 1.738, 0.755, ink, true);
  for (const side of [-1, 1])
    b(mid, 0, side * 0.596 + 0.906, 0, 0.947, 0.108, 0.805, brass, true);
  b(mid, 0, 1.863, 0, 0.758, 0.569, 0.629, cream, true);
  for (let j = 0; j < 3; j++)
    b(mid, (j - 1) * 0.196, 1.869, 0.315, 0.138, 0.348, 0.04, 0x448389, true);
  post(mid, 0, 2.214, 0, 0.608, 0.382, near, 0.072, 4).rotation.y = 0.785;
  post(mid, 0, 2.708, 0, 0.016, 0.717, ink);
  b(mid, 0.162, 2.924, 0, 0.314, 0.196, 0.036, fire, true);
}
// Separate meshes for dials and digital date tiles. The canvas only carries
// variable glyphs, while hands and tick marks have real depth.
function clock(k, side) {
  const { still: s, live, T, group: g, post, box: b, ball, paint } = k;
  const x = side * 2.723,
    shade = side < 0 ? near : far;
  const plinth = g(s, x, 0.238, -0.17);
  b(plinth, 0, 0.635, 0, 1.92, 1.281, 1.034, shade, true);
  b(plinth, 0, 0.192, 0, 2.207, 0.222, 1.344, cream, true);
  b(plinth, 0, 0.367, 0, 2.057, 0.162, 1.277, brass, true);
  for (const h of [-1, 1]) {
    b(plinth, h * 0.706, 0.651, 0.543, 0.138, 0.574, 0.083, cream, true);
    post(plinth, h * 0.981, 0.558, 0, 0.081, 0.626, cream);
  }
  const dial = g(s, x, 2.29, -0.166);
  const hand = g(live, x, 2.29, -0.166);
  dial.rotation.x = hand.rotation.x = -0.29;
  const disc = (z, rad, depth, color) =>
    post(dial, 0, 0, z, rad, depth, color, 1, 64).rotateX(Math.PI / 2);
  disc(0, 1.262, 0.421, shade);
  disc(0.212, 1.248, 0.044, ink);
  disc(0.266, 1.206, 0.084, brass);
  disc(0.306, 1.115, 0.08, cream).material = paint(0xfff6df, true);
  for (let j = 0; j < 60; j++) {
    const a = (j / 60) * tau,
      whole = j % 5 === 0;
    b(
      dial,
      Math.sin(a) * 0.965,
      Math.cos(a) * 0.965,
      0.36,
      whole ? 0.067 : 0.024,
      whole ? 0.168 : 0.064,
      0.031,
      whole ? ink : 0x8498a2,
      whole,
      whole,
    ).rotation.z = -a;
  }
  for (let j = 0; j < 4; j++) {
    const a = (j * tau) / 4;
    ball(
      dial,
      Math.sin(a) * 0.798,
      Math.cos(a) * 0.798,
      0.376,
      0.047,
      0.047,
      0.036,
      brass,
    );
  }
  const big = g(hand, 0, 0, 0.422);
  b(big, 0, 0.19, 0, 0.122, 0.852, 0.076, shade, true, true);
  const little = g(hand, 0, 0, 0.514);
  b(little, 0, 0.344, 0, 0.062, 0.982, 0.055, 0xd94d29, true, true);
  ball(hand, 0, 0, 0.587, 0.114, 0.114, 0.062, ink);
  ball(hand, 0, 0, 0.638, 0.062, 0.062, 0.04, ochre);
  for (const sign of [-1, 1]) {
    b(s, x + 0.733 * sign, 0.558, 0.998, 0.084, 0.732, 0.131, shade, true);
    b(s, x + 0.733 * sign, 0.228, 1.016, 0.202, 0.122, 0.225, brass, true);
  }
  const badge = g(s, x, 1.126, 1.057);
  badge.rotation.x = -0.518;
  b(badge, 0, 0, 0, 2.107, 0.813, 0.187, ink, true);
  b(badge, 0, 0, 0.094, 1.998, 0.744, 0.042, shade, true);
  const paper = document.createElement("canvas");
  paper.width = 640;
  paper.height = 226;
  const ctx = paper.getContext("2d");
  const texture = new T.CanvasTexture(paper);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const panel = new T.Mesh(
    new T.PlaneGeometry(1.94, 0.682),
    new T.MeshBasicMaterial({ map: texture }),
  );
  const owner = g(live, x, 1.126, 1.057);
  owner.rotation.x = -0.518;
  owner.add(panel);
  panel.position.z = 0.133;
  const mask = new T.Mesh(
    new T.CircleGeometry(1.255, 48),
    new T.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  hand.add(mask);
  mask.position.z = 0.647;
  let latest = null;
  const timePanel = (frame) => {
    const now = side < 0 ? frame.left : frame.right;
    if (now.wall === latest) return;
    latest = now.wall;
    big.rotation.z = (-((now.hour % 12) + now.min / 60) * tau) / 12;
    little.rotation.z = (-now.min * tau) / 60;
    ctx.fillStyle = side < 0 ? "#115d5a" : "#314678";
    ctx.fillRect(0, 0, paper.width, paper.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fafffa";
    ctx.font = "bold 139px Helvetica, sans-serif";
    ctx.fillText(now.hhmm, 320, 88);
    ctx.font = "bold 67px Helvetica, sans-serif";
    ctx.fillStyle = "#fff0bc";
    ctx.fillText(now.wall.slice(0, 10).replaceAll("-", " / "), 320, 185);
    texture.needsUpdate = true;
  };
  return {
    timePanel,
    hits: [mask, panel],
    dispose() {
      texture.dispose();
      mask.geometry.dispose();
      mask.material.dispose();
      panel.geometry.dispose();
      panel.material.dispose();
    },
  };
}

function foreground(k, view, p, side, seed) {
  const { group: g, live, box: b, post, rod, ball } = k;
  const mobile = g(live, side * 2.72, 0.158, 1.91);
  const colors = [fire, brass, mint, far];
  const theme = colors[seed % 4];
  const li = side < 0 ? near : far;
  const metal = 0x58788b;
  const deck = g(p, 0, 0.156, 1.96);
  const cart = (track, x) => {
    const train = g(track, x, 0.159, 0);
    b(train, 0, 0.11, 0, 1.048, 0.286, 0.432, cream, true);
    b(train, 0, 0.079, 0, 1.071, 0.164, 0.461, li, true);
    b(train, 0, 0.256, 0, 1.041, 0.043, 0.445, fire, true);
    for (let j = 0; j < 5; j++)
      for (const sign of [-1, 1])
        b(
          train,
          (j - 2) * 0.177,
          0.09,
          sign * 0.229,
          0.13,
          0.125,
          0.026,
          j === 4 ? 0xffd879 : ink,
          true,
        );
    for (const sign of [-1, 1]) {
      b(train, sign * 0.519, 0.121, 0, 0.042, 0.125, 0.278, blue, true);
      for (const z of [-0.172, 0.172])
        post(train, sign * 0.331, -0.045, z, 0.093, 0.092, ink).rotateX(
          Math.PI / 2,
        );
    }
  };
  if (view === "harbour") {
    for (let i = 0; i < 17; i++)
      b(
        deck,
        ((seed + i * 109) % 125) / 31 - 2,
        0.023,
        i % 2 === 0 ? -0.28 : 0.261,
        0.084 + (i % 3) * 0.053,
        0.024,
        0.031,
        0xddffff,
        true,
      );
    const ship = g(mobile);
    b(ship, 0, 0.097, 0, 0.951, 0.174, 0.404, li, true);
    b(ship, 0, 0.169, 0, 1.073, 0.124, 0.426, cream, true);
    b(ship, -0.142, 0.29, 0, 0.577, 0.172, 0.366, cream, true);
    for (let j = 0; j < 4; j++)
      b(ship, -0.335 + j * 0.136, 0.307, 0.178, 0.091, 0.089, 0.032, far);
    b(ship, -0.127, 0.397, 0, 0.604, 0.079, 0.394, fire, true);
    post(ship, -0.258, 0.493, 0, 0.064, 0.146, ink);
    post(ship, 0.192, 0.453, 0, 0.016, 0.342, metal);
    b(ship, 0.296, 0.588, 0, 0.211, 0.125, 0.036, brass);
    for (const sign of [-1, 1]) {
      const pier = g(deck, sign * 1.69, 0, 0);
      b(pier, 0, 0.079, 0, 0.86, 0.169, 0.949, 0xc99b69, true);
      for (const m of [-1, 1]) {
        b(
          pier,
          0.13 * m,
          0.282,
          0,
          0.252,
          0.208,
          0.468,
          m === 1 ? theme : li,
          true,
        );
        b(pier, 0.13 * m, 0.299, 0, 0.052, 0.217, 0.479, cream);
      }
    }
    return (t) => {
      mobile.position.x = side * 2.72 + 0.68 * Math.sin(t * 0.63);
      mobile.position.y = 0.158 + 0.028 * Math.cos(t * 2.2);
      mobile.rotation.z = 0.035 * Math.sin(t * 2.08);
    };
  }
  if (view === "rail") {
    for (let i = 0; i < 17; i++)
      b(deck, -2 + i * 0.25, 0.032, 0, 0.084, 0.082, 0.604, 0x87685c);
    for (const i of [-1, 1])
      b(deck, 0, 0.094, i * 0.19, 4.29, 0.059, 0.061, metal);
    cart(mobile, 0.566);
    cart(mobile, -0.566);
    return (t) => {
      mobile.position.y = 0.274;
      mobile.position.x = side * 2.72 + 0.908 * Math.sin(t * 0.87);
    };
  }
  if (view === "robot") {
    b(deck, 0, 0.015, 0, 4.218, 0.091, 0.727, 0x607687, true);
    for (let i = 0; i < 12; i++)
      b(deck, -1.93 + i * 0.35, 0.066, 0, 0.169, 0.016, 0.035, cream, true);
    for (let x of [-1.858, 1.858]) {
      b(deck, x, 0.24, 0, 0.293, 0.461, 0.292, li, true);
      b(deck, x, 0.332, 0.152, 0.178, 0.079, 0.031, 0x92ffca, false, true);
    }
    const unit = g(mobile, 0, 0.203, 0);
    b(unit, 0, 0.173, 0, 0.666, 0.35, 0.486, cream, true);
    b(unit, 0, 0.192, 0.241, 0.627, 0.103, 0.039, ink, true);
    b(unit, 0, 0.39, 0, 0.563, 0.137, 0.399, theme, true);
    post(unit, -0.137, 0.471, 0, 0.054, 0.136, li);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        post(unit, i * 0.194, -0.011, j * 0.211, 0.124, 0.074, ink).rotateX(
          Math.PI / 2,
        );
    const pupils = [-0.172, 0.173].map((x) =>
      b(unit, x, 0.188, 0.268, 0.073, 0.035, 0.032, 0x8bffef, true, true),
    );
    return (t) => {
      mobile.position.x = side * 2.72 + 1.137 * Math.sin(t * 0.89);
      pupils.forEach((v) => (v.scale.y = 0.024 + 0.011 * Math.sin(t * 3)));
    };
  }
  if (view === "garden") {
    b(deck, 0, 0.026, 0, 4.193, 0.09, 0.268, 0xe6d2a4, true);
    for (let x = 0; x < 9; x++) {
      const pos = -1.869 + x * 0.47;
      const shrub = g(deck, pos, 0.072, 0.193);
      ball(
        shrub,
        0,
        0.102,
        0,
        0.251,
        0.138,
        0.17,
        x % 2 === 0 ? mint : 0x378460,
      );
      for (let i = -1; i < 2; i++)
        ball(
          shrub,
          i * 0.126,
          0.219 + ((x + i + 3) % 3) * 0.052,
          0,
          0.085,
          0.094,
          0.085,
          [0xec9161, 0xead799, 0xe56549][(i + x + 3) % 3],
        );
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const flower = g(mobile, i * 0.898 - 1.38, 0.165, -0.05);
        rod(flower, [0, 0, 0], [0, 0.31, 0], 0.014, near);
        const petal = ball(
          flower,
          0,
          0.372,
          j * 0.029,
          0.072,
          0.147,
          0.082,
          j ? cream : fire,
        );
        petal.rotation.z = (j === 0 ? -1 : 1) * 0.56;
      }
    return (t) => {
      mobile.rotation.x = 0.088 * Math.sin(t * 1.4);
    };
  }
  if (view === "stage") {
    b(deck, 0, 0.087, 0, 4.087, 0.119, 0.636, ink, true);
    const bars = [];
    for (let i = 0; i < 19; i++) {
      const bar = b(
        mobile,
        (i - 9) * 0.198,
        0.227,
        0,
        0.157,
        0.17,
        0.311,
        i < 10 ? (i % 2 === 0 ? mint : near) : i % 2 === 0 ? brass : fire,
        true,
      );
      bars.push(bar);
    }
    return (t) => {
      bars.forEach((v, i) => {
        const h =
          0.156 +
          0.384 *
            Math.abs(
              Math.sin(t * 1.74 + i * 0.88) * Math.sin(i * 0.68 + t * 1.33),
            );
        v.scale.y = h;
        v.position.y = 0.149 + h * 0.5;
      });
    };
  }
  if (view === "ticket") {
    for (const j of [-1, 1]) {
      const booth = g(deck, j * 1.473, 0.138, 0);
      b(booth, 0, 0.201, 0, 0.663, 0.506, 0.511, li, true);
      b(booth, 0, 0.252, 0.245, 0.485, 0.231, 0.047, 0x82c8d2, true);
      b(booth, 0, 0.493, 0, 0.779, 0.117, 0.566, brass, true);
      b(booth, 0, 0.088, 0.292, 0.607, 0.045, 0.101, cream);
    }
    b(deck, 0, 0.026, 0, 2.34, 0.087, 0.48, 0xeee2c9, true);
    b(mobile, 0, 0.272, 0, 0.608, 0.367, 0.077, cream, true);
    b(mobile, 0.164, 0.272, 0.047, 0.029, 0.351, 0.016, fire);
    for (let h = 0; h < 3; h++)
      b(mobile, -0.068, 0.188 + h * 0.077, 0.052, 0.265, 0.028, 0.014, li);
    return (t) => {
      mobile.position.x = side * 2.72 + 0.764 * Math.sin(t * 1.6);
      mobile.position.y = 0.198 + 0.061 * Math.cos(t * 3.2);
    };
  }
  for (let row = 0; row < 4; row++) {
    const v = g(deck, -1.57 + row * 1.045, 0.014, 0);
    b(v, 0, 0.133, 0, 0.879, 0.269, 0.548, 0xbf8052, true);
    for (const i of [-0.343, 0.343])
      post(v, i, 0.414, -0.121, 0.023, 0.533, ink);
    for (let j = 0; j < 6; j++)
      b(
        v,
        -0.393 + j * 0.157,
        0.675,
        0.026,
        0.159,
        0.094,
        0.591,
        j % 2 === 0 ? cream : signs[(row + seed) % 6],
        true,
      ).rotation.x = 0.19;
    for (let i = 0; i < 4; i++)
      ball(
        v,
        -0.292 + i * 0.184,
        0.291,
        0.089,
        0.079,
        0.082,
        0.076,
        [0xe17940, 0x88b351, 0xe1b146][(i + row) % 3],
      );
  }
  const mover = k.person(mobile, 0, 0.414, li);
  mover.scale.setScalar(0.516);
  return (t) => {
    mover.position.x = 1.808 * Math.sin(t * 0.708);
    mover.position.y = 0.008 + 0.038 * Math.abs(Math.sin(t * 5));
    mover.rotation.y = Math.sign(Math.cos(t * 0.708)) * 1.4;
  };
}
function transfer(k) {
  const { box: b, live, still: s, group: g, ball, rod, paint } = k;
  const path = (t) => [
    (t - 0.5) * 4.606,
    3.536 + 0.462 * Math.sin(Math.PI * t),
    -0.613,
  ];
  for (let i = 0; i < 20; i++)
    rod(
      s,
      path(i / 20),
      path((i + 1) / 20),
      0.023,
      i % 2 === 0 ? brass : cream,
    );
  for (const sign of [-1, 1]) {
    const tower = g(s, sign * 2.309, 0, -0.613);
    b(tower, 0, 3.04, 0, 0.102, 1.132, 0.122, ink, true);
    ball(tower, 0, 3.536, 0, 0.115, 0.115, 0.115, brass);
  }
  const note = g(live);
  const envelope = b(note, 0, 0, 0, 0.59, 0.419, 0.173, brass, true, true);
  for (const sign of [-1, 1])
    b(
      note,
      sign * 0.119,
      0.055,
      0.083,
      0.331,
      0.04,
      0.045,
      ink,
      true,
    ).rotation.z = 0.64 * sign;
  const lights = Array.from({ length: 9 }, (_, i) =>
    ball(live, ...path((i + 1) / 10), 0.045, 0.045, 0.045, cream),
  );
  let last;
  function update(f, t) {
    const step = f.operation || "open";
    if (last !== step) {
      last = step;
      envelope.material = paint(
        step === "held" ? 0xf97657 : step === "accepted" ? 0x62e1a9 : 0xffdb73,
        true,
      );
      for (const light of lights) light.material = envelope.material;
    }
    const q =
      step === "held"
        ? 0.495
        : step === "accepted"
          ? 0.929
          : step === "ordered"
            ? 0.073
            : 0.04 + 0.92 * ((t * 0.179 + 0.215) % 1);
    note.position.set(...path(q));
    note.rotation.z = 0.164 * Math.cos(q * Math.PI);
    for (let j = 0; j < lights.length; j++)
      lights[j].visible = (q * 10 - j + 20) % 10 < 3.8;
  }
  return update;
}
export function station(id, k) {
  const { still: s, group: g } = k,
    r = orders[id];
  const activities = [],
    clocks = [];
  for (const side of [-1, 1]) {
    const key = side < 0 ? id : r.other;
    const p = g(s, side * 2.723, 0, 0);
    neighbourhood(k, key, p, side, r.view === "harbour");
    clocks.push(clock(k, side));
    activities.push(foreground(k, r.view, p, side, index(key)));
  }
  gangway(k);
  const move = transfer(k);
  const tick = (frame, t) => {
    clocks.forEach((c) => c.timePanel(frame));
    activities.forEach((fn) => fn(t));
    move(frame, t);
  };
  tick.pick = (ray) => {
    const hit = ray.intersectObjects(
      clocks.flatMap((c) => c.hits),
      false,
    )[0];
    return !hit
      ? null
      : { side: clocks.findIndex((c) => c.hits.includes(hit.object)) };
  };
  tick.dispose = () => clocks.forEach((c) => c.dispose());
  return tick;
}
