// Motion is a scaled visual cue. No trajectories, faces or vehicle identifiers
// come from the feeds. The time series and paired values remain available in 2D.
export function streets(id, kit) {
  const {
    T,
    still,
    live,
    box,
    ball,
    post,
    person,
    geo,
    make,
    group,
    rod,
    house,
    tree,
    skyline,
    paint,
    pickShadow,
  } = kit;
  const { sin, cos, PI, ceil, sqrt, max, min } = Math;
  const grass = 0xb6d8ad,
    steel = 0x45617a,
    navy = 0x19374d,
    ink = 0x283745,
    plaster = 0xfff3dc,
    slate = 0x728694,
    leaf = 0x44ae71,
    teal = 0x009783,
    water = 0x61c6dd,
    sand = 0xedd8b1,
    coral = 0xed6542,
    amber = 0xffb52b,
    white = 0xfcf9ee,
    violet = 0x8e7fdf;
  const bike =
      id === "seattle" || id === "paris" || id === "zurich" || id === "mexico",
    river = id === "seattle",
    taxi = id === "singapore",
    sub = ["newyork", "taipei", "buenosaires"].includes(id),
    market = id === "dublin";
  const stalls = [],
    signals = [],
    posts = [],
    users = [],
    docks = [],
    flags = [];
  const bright = [0x307da5, 0xb65124, 0x327575, 0x925237, 0xd0ab79];
  const lanes = river ? [0.19, 1.884] : [0.4, 1.861];
  const laneColors = [0x30739a, 0x068575];
  const support = (x, z, h = 0.76) => {
    post(still, x, 0.5 * h, z, 0.035, h, ink);
    post(still, x, h, z, 0.123, 0.12, plaster);
    post(still, x, h + 0.074, z, 0.175, 0.056, navy);
  };
  function block() {
    box(still, 0, -0.26, 0, 10, 0.49, 5.74, 0x8aa9b6, true);
    box(still, 0, -0.061, 0, 9.99, 0.151, 5.736, river ? water : grass, true);
    box(
      still,
      0,
      0.031,
      -1.929,
      9.97,
      0.066,
      1.766,
      river ? grass : 0xc5ded2,
      true,
    );
    skyline(id, still);
    for (let i = 0; i < 5; i++) {
      const tint = market
        ? bright[(i + 3) % 5]
        : [0xf5c6a1, plaster, 0xf5e5cb, 0xb7cddd, white][i];
      const height = market
        ? 1.568 + 0.215 * (i % 2)
        : sub
          ? 1.37 + ((i * 5) % 8) * 0.203
          : 0.849 + ((i * 17) % 5) * 0.186;
      house(
        still,
        -4.15 + i * 0.956,
        -1.996,
        0.838,
        height,
        0.805,
        tint,
        market || id === "zurich" ? 1 : 2,
      );
    }
    house(still, 4.394, -1.951, 0.682, 1.405, 0.811, plaster, 1);
    for (const x of [-4.62, 0.514, 3.846])
      tree(still, x, -1.23, x < 0 ? 1.4 : 0.92, leaf, taxi);
    if (river) {
      for (const x of [-3.183, -1.555, -0.52, 1.76, 3.92]) {
        for (let i = 0; i < 3; i++)
          box(
            still,
            x + 0.121 * i,
            0.043,
            -0.862 + i * 0.136,
            0.712 - i * 0.172,
            0.009,
            0.037,
            0xb3e1ef,
          );
      }
      for (const x of [-4.47, -2.822, 2.822, 4.47]) {
        box(still, x, 0.205, 1.023, 0.558, 0.413, 2.41, 0x92a8ad);
        for (const z of [-0.38, 2.428])
          box(still, x, 0.231, z, 0.441, 0.472, 0.557, plaster);
      }
      for (const x of [-3.09, 3.09]) {
        box(still, x, 0.7, -0.458, 0.778, 1.117, 0.643, 0xefc668);
        box(still, x, 1.136, -0.45, 0.822, 0.294, 0.694, 0x396581);
        box(still, x, 1.356, -0.46, 0.973, 0.156, 0.896, 0xb85438, true);
        post(still, x, 1.557, -0.45, 0.252, 0.25, plaster, 0.2);
        post(still, x, 1.755, -0.45, 0.083, 0.21, ink);
      }
      box(still, 0, 0.37, 1.04, 9.961, 0.213, 2.769, 0x466173);
      for (const z of [-0.37, 2.393]) {
        for (let j = 0; j < 15; j++)
          post(still, -4.76 + j * 0.68, 0.58, z, 0.023, 0.306, teal);
        box(still, 0, 0.751, z, 9.811, 0.04, 0.043, teal);
      }
      for (let j = 0; j < 11; j++) {
        const x = -4.73 + j * 0.849;
        rod(still, [x, 0.48, 0.99], [x + 0.423, 1.021, 0.99], 0.037, 0x46786b);
        rod(
          still,
          [x + 0.423, 1.021, 0.99],
          [x + 0.842, 0.48, 0.99],
          0.037,
          0x46786b,
        );
      }
      box(still, -0.08, 1.021, 0.99, 9.449, 0.065, 0.067, 0x46786b);
    } else {
      box(still, 0, 0.039, 0.816, 9.892, 0.088, 3.866, 0xe1d9cc, true);
      for (const x of [-4.23, 4.326])
        tree(still, x, -0.653, 1.167, leaf, taxi || id === "mexico");
      for (const x of [-4.333, 4.211]) support(x, 2.469, 0.82);
      if (!sub && !market)
        for (const x of [-3.667, 3.711]) support(x, -0.069, 1.19);
    }
  }
  function bikeMesh(color, occupied) {
    const g = group(live);
    const wheel = geo("cycle", () => new T.TorusGeometry(0.102, 0.021, 5, 12));
    for (const sign of [-1, 1])
      make(g, wheel, sign * 0.184, 0.119, 0, 1, 1, 1, ink);
    rod(g, [-0.184, 0.119, 0], [0.061, 0.179, 0], 0.021, color);
    rod(g, [0.184, 0.119, 0], [0.062, 0.179, 0], 0.022, color);
    rod(g, [0.184, 0.119, 0], [0.143, 0.353, 0], 0.022, color);
    rod(g, [-0.184, 0.119, 0], [-0.043, 0.293, 0], 0.023, color);
    rod(g, [-0.043, 0.293, 0], [0.143, 0.303, 0], 0.021, color);
    box(g, 0.143, 0.351, 0, 0.044, 0.031, 0.163, ink);
    if (occupied) {
      post(g, -0.025, 0.414, 0, 0.087, 0.244, color, 0.846, 8).rotation.z =
        -0.23;
      ball(g, 0.001, 0.599, 0, 0.089, 0.099, 0.092, 0xf1c49a);
      ball(g, 0.001, 0.662, 0, 0.107, 0.059, 0.1, plaster);
      rod(g, [0.002, 0.486, 0.044], [0.144, 0.346, 0.061], 0.033, color);
      rod(g, [-0.009, 0.33, 0.041], [0.059, 0.153, 0.058], 0.039, ink);
    }
    g.scale.setScalar(1.05);
    return g;
  }
  function cab(color) {
    const g = group(live);
    box(g, 0, 0.207, 0, 0.938, 0.251, 0.465, color, true);
    box(g, -0.043, 0.38, 0, 0.524, 0.244, 0.413, navy, true);
    box(g, -0.045, 0.499, 0, 0.442, 0.047, 0.37, color, true);
    box(g, -0.02, 0.56, 0, 0.124, 0.076, 0.213, plaster);
    for (const x of [-0.304, 0.304])
      for (const z of [-0.216, 0.216])
        post(g, x, 0.125, z, 0.106, 0.084, ink, 1, 10).rotation.x = PI / 2;
    return g;
  }
  function traffic() {
    const y = river ? 0.489 : 0.103;
    for (const [j, z] of lanes.entries()) {
      const line = laneColors[j],
        road = market || sub ? 0xcac7bd : taxi ? slate : 0xb2c6cb;
      box(still, 0, y - 0.006, z, 9.794, 0.028, 1.029, road);
      box(still, 0, y + 0.016, z + 0.483, 9.816, 0.012, 0.085, line);
      if (!market && !sub) {
        for (let k = 0; k < 15; k++)
          box(
            still,
            -4.546 + k * 0.647,
            y + 0.015,
            z - 0.431,
            0.359,
            0.01,
            0.05,
            white,
          );
      } else {
        for (let k = 0; k < 21; k++)
          box(
            still,
            -4.563 + k * 0.454,
            y + 0.017,
            z,
            0.017,
            0.011,
            1.014,
            0xe3e2d6,
          );
      }
      const n = taxi ? 6 : bike ? 8 : 13;
      const pieces = Array.from({ length: n }, (_, i) => {
        const tone = [teal, coral, amber, navy, violet][(j * 3 + i) % 5];
        const m = taxi
          ? cab(j ? (i % 2 ? amber : coral) : 0x4290bf)
          : bike
            ? bikeMesh(tone, true)
            : person(live, 0, z, tone);
        m.rotation.y = j ? PI : 0;
        return pickShadow(m);
      });
      users.push(pieces);
      if (id === "paris") {
        const wall = group(live, 0, y + 0.031, z + 0.387);
        for (const x of [-2.9, -1.455, 0, 1.456, 2.9]) {
          post(wall, x, 0.163, 0, 0.096, 0.31, coral, 0.21, 8);
          post(wall, x, 0.17, 0, 0.061, 0.069, white, 0.77, 8);
          box(wall, x, 0.026, 0, 0.228, 0.047, 0.184, coral);
        }
        box(wall, 0, 0.352, 0, 6.212, 0.062, 0.03, coral);
        flags.push(wall);
      }
      const x = j ? 3.911 : -3.94;
      post(still, x, y + 0.455, z - 0.433, 0.039, 0.935, ink);
      box(still, x, y + 0.893, z - 0.426, 0.335, 0.502, 0.171, navy, true);
      const lamp = ball(
        live,
        x,
        y + 0.936,
        z - 0.317,
        0.103,
        0.102,
        0.051,
        leaf,
      );
      signals.push(lamp);
      box(still, x, y + 0.724, z - 0.319, 0.219, 0.052, 0.03, line);
    }
  }
  function buildings() {
    if (market || sub) {
      for (let k = 0; k < 2; k++) {
        const x = k ? 1.763 : -1.809,
          z = -0.699,
          color = laneColors[k];
        box(still, x, 0.189, z, 2.657, 0.188, 1.168, plaster, true);
        if (sub) {
          box(still, x, 0.315, z, 2.193, 0.096, 0.932, ink);
          for (let i = 0; i < 6; i++)
            box(
              still,
              x,
              0.394 + i * 0.044,
              z - 0.361 + i * 0.148,
              1.857,
              0.085,
              0.141,
              0x94a9b7,
            );
          for (const side of [-1, 1]) {
            box(still, x + side * 1.1, 0.481, z, 0.179, 0.538, 1.073, navy);
            post(
              still,
              x + side * 1.151,
              0.977,
              z + 0.454,
              0.047,
              1.426,
              0x154e45,
            );
            ball(
              still,
              x + side * 1.151,
              1.713,
              z + 0.454,
              0.122,
              0.14,
              0.122,
              0x64c58e,
            );
          }
          box(still, x, 1.426, z + 0.373, 2.365, 0.366, 0.148, ink, true);
          for (let j = 0; j <= k + 1; j++)
            post(
              still,
              x - 0.766 + j * 0.322,
              1.425,
              z + 0.45,
              0.108,
              0.037,
              [0xeac048, 0x63a96a, 0xc9614b][j],
              1,
              14,
              true,
            ).rotation.x = PI / 2;
          box(still, x + 0.49, 1.443, z + 0.461, 0.715, 0.053, 0.035, white);
        } else {
          for (const offset of [-0.997, 0.997])
            post(still, x + offset, 0.782, z, 0.038, 1.135, steel);
          box(still, x, 0.455, z + 0.065, 2.23, 0.471, 0.714, color);
          box(still, x, 0.727, z + 0.063, 2.26, 0.103, 0.897, sand);
          for (let i = 0; i < 9; i++)
            box(
              still,
              x - 1.054 + i * 0.264,
              1.397,
              z,
              0.267,
              0.164,
              1.086,
              i % 2 ? white : color,
            ).rotation.x = 0.179;
          const stack = group(live, x, 0.784, z + 0.151);
          for (let i = 0; i < 4; i++) {
            box(
              stack,
              -0.744 + i * 0.504,
              0.164,
              0,
              0.384,
              0.324,
              0.386,
              [plaster, 0xf8b06a, lightBlue(), white][i],
            );
          }
          stalls.push(stack);
        }
      }
    } else if (id === "mexico") {
      for (let i = 0; i < 10; i++) {
        const x = -3.262 + i * 0.718;
        box(still, x, 0.193, -0.698, 0.388, 0.239, 0.933, steel, true);
        box(still, x, 0.496, -0.929, 0.22, 0.524, 0.215, teal);
        const b = bikeMesh(i % 2 ? coral : amber, false);
        b.position.set(x, 0.307, -0.546);
        b.rotation.y = -0.917;
        b.scale.setScalar(1.253);
        docks.push(b);
      }
    } else if (!river) {
      for (const x of [-2.935, -1.37, 0.324]) {
        box(still, x, 0.206, -0.827, 1.192, 0.32, 0.502, lightBlue(), true);
        for (let j = 0; j < 4; j++)
          ball(
            still,
            x - 0.441 + j * 0.289,
            0.405,
            -0.8,
            0.207,
            0.23,
            0.206,
            j % 2 ? leaf : grass,
          );
      }
    }
    for (let j = 0; j < 2; j++) {
      const x = j ? 2.252 : -2.252;
      const y = river ? 0.268 : 0.113;
      box(still, x, y, 2.562, 3.547, 0.067, 0.224, navy, true);
      const value = box(
        live,
        x,
        y + 0.043,
        2.561,
        3.523,
        0.07,
        0.212,
        laneColors[j],
        false,
        true,
      );
      posts.push(value);
    }
  }
  function lightBlue() {
    return 0xaad3e2;
  }
  block();
  traffic();
  buildings();
  const norms = {
    seattle: 450,
    paris: 1700,
    newyork: 22000,
    singapore: 2450,
    buenosaires: 133,
    taipei: 1750,
    mexico: 100,
    zurich: 160,
    dublin: 4100,
  };
  return (f, t, row, plan) => {
    const tag = plan.toUpperCase();
    const levels = taxi ? [f.x, f["show" + tag]] : [f.x, f.y];
    const caps = f["cap" + tag];
    const work = f["work" + tag];
    const left = f["left" + tag];
    const stock = f["stock" + tag];
    for (const j of [0, 1]) {
      const intensity = min(1, levels[j] / norms[id]);
      const peak = ceil(users[j].length * sqrt(intensity));
      users[j].forEach((node, i) => {
        node.visible = i < peak;
        if (!node.visible) return;
        const phase =
          (i / max(1, peak) +
            t * (taxi ? 0.113 : bike ? 0.078 : 0.049) +
            0.16 +
            j * 0.178) %
          1;
        node.position.x = (j ? -1 : 1) * (phase * 9.01 - 4.51);
        node.position.y =
          (river ? 0.512 : 0.126) +
          (bike || taxi ? 0 : 0.028 * Math.abs(sin(t * 5 + i)));
        node.position.z =
          lanes[j] + (i % 2 ? 1 : -1) * (taxi ? 0.044 : bike ? 0.082 : 0.142);
        if (!taxi && !bike) node.rotation.z = 0.053 * sin(t * 5 + i);
      });
      const high = caps
        ? levels[j] > caps[j]
        : work
          ? work[j]
          : left
            ? left[j] === 0
            : stock
              ? (j ? stock.full : stock.lost) > 0
              : taxi
                ? j && f[plan] > 0
                : f[plan] > 0;
      signals[j].material = paint(
        (
          id === "buenosaires"
            ? f["queue" + tag][j] > 0
            : id === "taipei"
              ? j !== f["show" + tag]
              : high
        )
          ? coral
          : 0x28ebae,
        true,
      );
      const n = caps
        ? min(1, levels[j] / max(caps[j], 1))
        : left
          ? left[j] / 700
          : stock
            ? (j ? 60 - stock.after : stock.after) / 60
            : intensity;
      posts[j].scale.x = max(0.002, 3.525 * n);
      posts[j].position.x = (j ? 2.252 : -2.252) - 1.762 * (1 - n);
      if (work) flags[j].visible = work[j];
      if (left) {
        stalls[j].visible = left[j] > 0;
        stalls[j].scale.y = 0.082 + min(1.19, left[j] / 370);
      }
    }
    if (stock) docks.forEach((obj, i) => (obj.visible = i * 6 < stock.after));
  };
}
