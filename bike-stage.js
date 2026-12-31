// A miniature illustration of three independent stops. The model does not
// impute origin-destination links or plot dock locations from a basemap.
export const colors = [0x057e74, 0x405fbc, 0xb3692e];
const ink = 0x243c53,
  stone = 0xe9e1ce,
  cream = 0xfff9e9,
  teal = 0x00968a,
  ochre = 0xffbb49,
  blue = 0x7fbfd8,
  red = 0xcf513c,
  slate = 0x7692aa;
const xPos = [-3.17, 0, 3.17];
const { PI, sin, cos, min, max } = Math;
function backdrop(id, k) {
  const { still, group, box, house, post, rod, ball, tree, skyline } = k;
  const river = ["bergen", "trondheim", "oslo", "helsinki"].includes(id);
  box(still, 0, -0.27, 0, 10, 0.46, 5.76, 0x8cb2ba, true);
  box(still, 0, -0.064, 0, 9.98, 0.14, 5.68, river ? 0x68c7de : 0xbad3bc, true);
  box(still, 0, 0.022, 0.68, 9.88, 0.066, 4.07, stone, true);
  box(still, 0, 0.035, 1.95, 9.92, 0.058, 1.11, 0x677e8c);
  box(still, 0, 0.058, 1.308, 9.93, 0.04, 0.178, cream);
  box(still, 0, 0.06, 2.64, 9.93, 0.04, 0.16, 0xd0bc9e);
  for (let i = -8; i <= 8; i++)
    box(still, i * 0.575, 0.072, 1.95, 0.293, 0.013, 0.034, cream);
  for (const edge of [-1, 1])
    for (let i = 0; i < 5; i++)
      box(
        still,
        4.36 * edge,
        0.076,
        1.543 + 0.205 * i,
        0.45,
        0.014,
        0.09,
        cream,
      );
  box(still, 0, 0.028, -2.177, 9.77, 0.069, 1.186, 0xa5caa4, true);
  if (river) {
    for (let i = -5; i <= 5; i++)
      box(still, i * 0.83, 0.024, -1.484, 0.38, 0.009, 0.022, 0xade4de);
  }
  const g = group(still, 2.18, 0.055, -2.02);
  const homes = (count, offset, step, palette, roof = 0) => {
    for (let j = 0; j < count; j++)
      house(
        still,
        offset + j * step,
        -2.095,
        step * 0.84,
        0.81 + ((j * 17) % 7) * 0.125,
        0.88,
        palette[j % palette.length],
        roof,
      );
  };
  homes(
    5,
    -4.25,
    0.84,
    id === "bergen"
      ? [0xc95340, 0xf8c56a, 0xe5ebd2, 0xcd796a]
      : [0xe9f3e4, 0x8badcc, 0xe1a481, 0xf4d993],
    river ? 2 : 0,
  );
  if (id === "taipei" || id === "toronto") {
    skyline(id, still);
    house(still, 0.21, -2.02, 0.65, 1.58, 0.74, 0x98c9cb, 2);
    house(still, 1.01, -2.02, 0.71, 0.87, 0.74, cream, 1);
  } else if (id === "oslo") {
    box(g, 0.05, 0.655, 0, 1.514, 1.313, 0.92, blue);
    for (let i = -3; i <= 3; i++)
      box(g, i * 0.196, 0.669, 0.467, 0.043, 1.22, 0.045, cream);
    box(g, 0.05, 1.338, 0, 1.594, 0.152, 1.017, cream, true);
    box(g, -0.926, 0.663, 0.45, 2.74, 0.132, 1.11, cream).rotation.z = 0.45;
    box(g, 1.073, 0.383, 0.31, 2.042, 0.107, 1.076, cream).rotation.z = -0.29;
    box(g, -0.042, 1.65, -0.11, 0.841, 0.59, 0.57, slate);
    box(g, -0.05, 1.983, -0.11, 0.914, 0.107, 0.613, cream);
    house(still, 0.475, -2.036, 0.653, 1.141, 0.681, 0xaac8c5);
  } else if (id === "bergen") {
    for (let j = 0; j < 6; j++) {
      const h = 0.928 + (j % 3) * 0.12,
        p = group(g, -1.85 + j * 0.74, 0, 0);
      const c = [0xdd624b, 0xf6b554, 0xe99959, 0xefdaae, 0xd8594a, 0xc67e55][j];
      box(p, 0, h / 2, 0, 0.674, h, 0.89, c);
      for (const s of [-1, 1]) {
        box(p, 0.18 * s, h + 0.17, 0, 0.557, 0.077, 1.01, ink).rotation.z =
          -0.788 * s;
        for (let i = 0; i < 3; i++)
          box(
            p,
            0.143 * s,
            0.218 + i * 0.289,
            0.45,
            0.105,
            0.147,
            0.042,
            cream,
          );
      }
      for (let i = 0; i < 4; i++)
        box(p, 0, h + 0.047 + i * 0.073, 0, 0.6 - i * 0.148, 0.09, 0.86, c);
    }
  } else if (id === "trondheim") {
    for (let i = 0; i < 4; i++) {
      const x = -1.67 + i * 1.076;
      post(g, x, 0.63, 0, 0.154, 1.234, 0xb95238, 1, 8);
      post(g, x, 1.339, 0, 0.27, 0.37, ink, 0, 8);
      if (i < 3)
        for (let j = 0; j < 8; j++)
          rod(
            g,
            [x + j * 0.1345, 0.93 - 0.29 * sin((j * PI) / 8), 0],
            [x + (j + 1) * 0.1345, 0.93 - 0.29 * sin(((j + 1) * PI) / 8), 0],
            0.045,
            0xb95037,
          );
    }
    box(g, 0, 0.468, 0, 4.472, 0.164, 0.643, 0xbf6340);
    box(g, 0, 0.58, 0, 4.461, 0.056, 0.683, cream);
  } else if (id === "helsinki") {
    box(g, 0, 0.61, 0, 2.26, 1.201, 0.94, cream);
    for (let i = -2; i <= 2; i++)
      post(g, i * 0.196, 0.565, 0.542, 0.056, 1.018, 0xe0dacc);
    box(g, 0, 1.119, 0.536, 1.054, 0.109, 0.253, stone);
    for (const x of [-0.868, 0, 0.868]) {
      const s = x === 0 ? 0.62 : 0.285;
      post(g, x, 1.202 + s / 2, 0, s * 0.616, s, cream);
      ball(g, x, 1.206 + s, 0, s * 0.77, s * 0.79, s * 0.77, 0x368777);
      post(g, x, 1.237 + s * 1.935, 0, 0.052, s * 0.69, ochre, 0.45);
    }
  } else if (id === "montreal") {
    ball(g, 0, 0.169, 0, 1.613, 0.486, 0.727, cream);
    ball(g, 0.243, 0.349, 0.004, 1.042, 0.424, 0.45, 0xacd7e7);
    rod(g, [-1.24, 0, 0], [0.425, 2.621, 0], 0.212, cream);
    for (let j = 0; j < 5; j++)
      rod(
        g,
        [0.334, 2.556, 0],
        [0.167 + j * 0.318, 0.557, 0.237],
        0.022,
        0xc0bdad,
      );
    box(g, 0.398, 2.621, 0, 0.542, 0.231, 0.349, 0xf3f1eb, true);
  } else {
    homes(2, -0.116, 0.675, [0xdbac80, cream], 1);
    box(g, 0.13, 0.164, 0, 0.851, 0.328, 0.746, stone, true);
    post(g, 0.13, 1.384, 0, 0.306, 2.495, cream, 0.53, 4).rotation.y = PI / 4;
    post(g, 0.13, 2.72, 0, 0.174, 0.191, stone, 0, 4).rotation.y = PI / 4;
  }
  for (const [j, x] of [-4.59, -2.877, -1.442, -0.15, 1.663, 4.361].entries()) {
    tree(still, x, -1.23, j % 2 ? 1.176 : 1.411, j % 2 ? 0x67ad69 : 0x429c81);
  }
}

function bicycle(group, kit, color) {
  const { box, rod, geo, make, T } = kit;
  const ring = geo("bike-tire", () => new T.TorusGeometry(0.199, 0.03, 5, 14));
  for (const sign of [-1, 1]) {
    make(group, ring, 0.319 * sign, 0.219, 0, 1, 1, 1, ink);
    rod(
      group,
      [0.319 * sign, 0.217, -0.052],
      [0.319 * sign, 0.217, 0.052],
      0.036,
      cream,
    );
  }
  const left = [-0.32, 0.227, 0],
    right = [0.319, 0.227, 0],
    pedal = [-0.034, 0.21, 0],
    seat = [-0.166, 0.541, 0],
    bar = [0.217, 0.508, 0];
  for (const [a, b] of [
    [left, seat],
    [left, pedal],
    [pedal, seat],
    [pedal, bar],
    [seat, bar],
    [bar, right],
  ])
    rod(group, a, b, 0.028, color);
  rod(group, bar, [0.175, 0.675, 0], 0.024, ink);
  rod(group, [0.174, 0.669, -0.16], [0.174, 0.669, 0.16], 0.027, ink);
  box(group, -0.186, 0.554, 0, 0.216, 0.065, 0.129, ink, true);
  box(group, 0.323, 0.547, 0, 0.193, 0.185, 0.272, ochre);
}
function parked(kit, root, capacity) {
  const { T } = kit;
  const template = new T.Group();
  bicycle(template, kit, teal);
  template.updateMatrixWorld(true);
  const pieces = new Map();
  template.traverse((m) => {
    if (!m.isMesh) return;
    if (!pieces.has(m.geometry)) pieces.set(m.geometry, []);
    pieces.get(m.geometry).push(m);
  });
  const sets = [];
  const cols = capacity === 12 ? 6 : capacity === 24 ? 8 : 12,
    rows = capacity / cols;
  const scale = capacity === 12 ? 0.71 : capacity === 24 ? 0.527 : 0.367;
  const anchor = new T.Object3D();
  anchor.rotation.y = 1.13;
  anchor.scale.setScalar(scale);
  for (const [geometry, members] of pieces) {
    const instances = new T.InstancedMesh(
      geometry,
      kit.paint(0xffffff),
      members.length * capacity * 3,
    );
    const matrix = new T.Matrix4();
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < capacity; j++) {
        anchor.position.set(
          xPos[i] + (((j % cols) - (cols - 1) * 0.5) * 2.602) / cols,
          0.193,
          0.014 + ((Math.floor(j / cols) + 0.5) * 1.961) / rows - 0.84,
        );
        anchor.updateMatrix();
        for (const [k, m] of members.entries()) {
          const ix = (capacity * i + j) * members.length + k;
          matrix.multiplyMatrices(anchor.matrix, m.matrixWorld);
          instances.setMatrixAt(ix, matrix);
          instances.setColorAt(
            ix,
            m.material.color.getHex() === teal
              ? new T.Color(colors[i])
              : m.material.color,
          );
        }
      }
    // The packing order changes when a station fills. Retain the unmodified poses.
    const full = instances.instanceMatrix.array.slice();
    instances.castShadow = true;
    instances.receiveShadow = true;
    instances.frustumCulled = false;
    instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(instances);
    const tint = instances.instanceColor.array.slice();
    instances.instanceColor.setUsage(T.DynamicDrawUsage);
    sets.push({ instances, full, tint, n: members.length });
  }
  let key = "";
  function set(values) {
    const next = values.map((v) => v.stock).join(",");
    if (next === key) return;
    key = next;
    for (const { instances, full, tint, n } of sets) {
      let offset = 0;
      for (let j = 0; j < 3; j++) {
        const start = j * capacity * n,
          end = start + values[j].stock * n;
        instances.instanceMatrix.array.set(
          full.subarray(start * 16, end * 16),
          offset * 16,
        );
        instances.instanceColor.array.set(
          tint.subarray(start * 3, end * 3),
          offset * 3,
        );
        offset += end - start;
      }
      instances.count = offset;
      instances.instanceMatrix.needsUpdate = true;
      instances.instanceColor.needsUpdate = true;
    }
  }
  return { set, dispose: () => sets.forEach((s) => s.instances.dispose()) };
}

function letters(kit, p, ix) {
  const { rod } = kit;
  const lines = [
    [
      [-0.15, -0.18, 0, 0.18],
      [0.15, -0.18, 0, 0.18],
      [-0.095, -0.057, 0.096, -0.057],
    ],
    [
      [-0.114, -0.18, -0.114, 0.18],
      [-0.12, 0.18, 0.067, 0.18],
      [0.067, 0.18, 0.122, 0.119],
      [0.122, 0.119, 0.122, 0.055],
      [0.122, 0.055, 0.066, 0],
      [-0.114, 0, 0.081, 0],
      [0.081, 0, 0.14, -0.054],
      [0.14, -0.054, 0.14, -0.132],
      [0.14, -0.132, 0.053, -0.18],
      [0.053, -0.18, -0.114, -0.18],
    ],
    [
      [0.12, 0.166, -0.06, 0.166],
      [-0.06, 0.166, -0.135, 0.08],
      [-0.135, 0.08, -0.135, -0.082],
      [-0.135, -0.082, -0.06, -0.17],
      [-0.06, -0.17, 0.127, -0.17],
    ],
  ][ix];
  for (const [x1, y1, x2, y2] of lines)
    rod(p, [x1, y1, 0.052], [x2, y2, 0.052], 0.032, cream);
}
function cart(k) {
  const { live, box, post, group } = k;
  const body = group(live, 0, 0.085, 2.034);
  box(body, -0.198, 0.397, 0, 1.059, 0.546, 0.581, ochre, true);
  box(body, 0.51, 0.313, 0, 0.441, 0.451, 0.588, 0xe96839, true);
  box(body, 0.572, 0.435, 0, 0.34, 0.208, 0.603, ink, true);
  box(body, 0.74, 0.249, 0, 0.066, 0.094, 0.512, cream);
  for (const j of [-1, 1])
    for (const x of [-0.5, 0.48]) {
      post(body, x, 0.129, 0.286 * j, 0.148, 0.088, ink, 1, 16).rotation.x =
        PI / 2;
      post(body, x, 0.129, 0.333 * j, 0.069, 0.021, cream, 1, 12).rotation.x =
        PI / 2;
    }
  const sign = group(body, -0.23, 0.307, 0.302);
  sign.scale.setScalar(0.65);
  for (const s of [-1, 1])
    post(sign, 0.286 * s, 0.059, 0, 0.137, 0.023, ink, 1, 14).rotation.x =
      PI / 2;
  box(sign, 0, 0.18, 0.006, 0.625, 0.064, 0.035, ink);
  return body;
}
function rider(k, color) {
  const { group, ball, post, box, rod, live } = k;
  const m = group(live, 0, 0.068, 1.68);
  m.scale.setScalar(0.612);
  bicycle(m, k, color);
  const shirt = box(m, -0.051, 0.835, 0, 0.263, 0.366, 0.255, color, true);
  shirt.rotation.z = -0.311;
  ball(m, -0.007, 1.125, 0, 0.135, 0.145, 0.13, 0xf1bd8f);
  ball(m, -0.006, 1.213, 0, 0.154, 0.081, 0.149, ochre);
  for (const sign of [-1, 1]) {
    rod(
      m,
      [-0.117, 0.673, sign * 0.09],
      [0.048, 0.45, sign * 0.076],
      0.055,
      ink,
    );
    rod(
      m,
      [0.048, 0.45, sign * 0.076],
      [-0.032, 0.234, sign * 0.076],
      0.051,
      ink,
    );
    rod(
      m,
      [-0.031, 0.933, sign * 0.136],
      [0.168, 0.68, sign * 0.149],
      0.043,
      0xf1bd8f,
    );
  }
  return m;
}
export function bikeScene(identifier, k) {
  const [city, capacity] = identifier.split("-");
  const cap = Number(capacity);
  const { T, box, live, group, post, still, paint } = k;
  backdrop(city, k);
  const bikes = parked(k, live, cap);
  const truck = cart(k);
  const masks = [],
    pads = [];
  for (let s = 0; s < 3; s++) {
    const x = xPos[s];
    const frame = box(
      live,
      x,
      0.098,
      0.127,
      3.006,
      0.08,
      2.18,
      colors[s],
      true,
    );
    box(still, x, 0.153, 0.127, 2.909, 0.055, 2.054, 0xeef1ec, true);
    const cols = cap === 12 ? 6 : cap === 24 ? 8 : 12,
      rows = cap / cols;
    for (let i = 0; i < cols; i++) {
      const dx = x + ((i - (cols - 1) * 0.5) * 2.602) / cols;
      for (let j = 0; j < rows; j++) {
        const z = 0.014 + ((j + 0.5) * 1.961) / rows - 0.84;
        box(still, dx, 0.184, z, 0.123, 0.019, 0.261, 0xb0c1c8);
      }
    }
    box(still, x, 0.357, -0.928, 2.937, 0.277, 0.15, colors[s], true);
    for (const sign of [-1, 1])
      post(still, x + 0.22 * sign, 0.761, -0.856, 0.028, 1.127, ink);
    const shield = group(still, x, 1.208, -0.864);
    box(shield, 0, 0, 0, 0.643, 0.564, 0.094, colors[s], true);
    letters(k, shield, s);
    const band = box(
      live,
      x,
      0.435,
      -0.833,
      2.775,
      0.104,
      0.058,
      0x52eab2,
      false,
      true,
    );
    const marker = group(live, x, 1.927, -0.864);
    const needle = post(marker, 0, 0, 0, 0.137, 0.212, ochre, 0, 4, true);
    needle.rotation.z = PI;
    const light = box(
      live,
      x,
      0.153,
      1.174,
      2.744,
      0.073,
      0.077,
      ochre,
      true,
      true,
    );
    const mask = new T.Box3(
      new T.Vector3(x - 1.48, 0.054, -1.026),
      new T.Vector3(x + 1.48, 1.4, 1.26),
    );
    masks.push(mask);
    const arrive = rider(k, colors[s]),
      leave = rider(k, red);
    pads.push({ x, band, light, frame, marker, arrive, leave });
  }
  let started = null,
    lastKey = "";
  const update = (v, time) => {
    const stamp = [v.movement, v.cycle].join(".");
    if (stamp !== lastKey) {
      lastKey = stamp;
      started = time;
    }
    bikes.set(v.values);
    for (const [i, p] of pads.entries()) {
      const obs = v.values[i];
      p.marker.visible = v.focus === i;
      p.marker.position.y = 1.89 + 0.066 * sin(time * 3.17);
      p.frame.material = paint(v.focus === i ? ochre : colors[i]);
      const color =
        obs.gap > 0 ? red : obs.stock === 0 || obs.stock === cap ? ochre : teal;
      p.band.material = paint(obs.gap ? 0xff9c5e : 0x90e3c5, true);
      p.band.scale.x = max(0.002, (2.77 * obs.stock) / cap);
      p.band.position.x = p.x - 1.385 + p.band.scale.x * 0.5;
      p.light.material = paint(color, true);
      for (const type of ["arrive", "leave"]) {
        const m = p[type],
          arriving = type === "arrive";
        const count = arriving ? obs.back - obs.high : obs.rent - obs.low;
        const phase =
          (time * (0.163 + min(0.27, count * 0.019)) +
            i * 0.247 +
            (arriving ? 0.11 : 0.56)) %
          1;
        const at = arriving ? 1 - phase : phase;
        m.visible = count > 0 && v.index > 0;
        m.scale.setScalar(0.59 * min(1, 4 * phase, 4 * (1 - phase)));
        m.position.x = p.x + (arriving ? -1 : 1) * (0.17 + at * 1.32);
        m.position.z = (arriving ? 2.279 : 1.601) + 0.027 * cos(phase * PI);
        m.position.y = 0.083 + sin(time * 11) * 0.014;
      }
    }
    truck.visible = v.index === 0 && v.move;
    if (!truck.visible) return;
    const from = xPos[v.from],
      to = xPos[v.to];
    const elapsed = min(1, (time - started) / 1.74);
    truck.position.x =
      from + (to - from) * elapsed * elapsed * (3 - 2 * elapsed);
    truck.rotation.y = to > from ? 0 : PI;
  };
  update.pick = (ray) => {
    let hit = null,
      dist = Infinity;
    for (const [i, b] of masks.entries()) {
      const p = ray.ray.intersectBox(b, new T.Vector3());
      if (!p) continue;
      const d = p.distanceTo(ray.ray.origin);
      if (d < dist) {
        dist = d;
        hit = i;
      }
    }
    return hit;
  };
  update.dispose = bikes.dispose;
  return update;
}
