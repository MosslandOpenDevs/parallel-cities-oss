// Illustrative charging yard. The two plugs, metered grid feed and PV
// combiner keep fixed positions in every city. Only the backdrop changes.
const night = 0x172f45,
  iron = 0x40627b,
  steel = 0x8eabb2,
  white = 0xfffbee;
const orange = 0xf68039,
  honey = 0xffb423,
  jade = 0x048779,
  mint = 0x74dfb2;
const indigo = 0x495fef,
  coral = 0xec582d,
  sea = 0x7ecfda;
const PI = Math.PI,
  twist = 2 * PI,
  clamp = (n) => Math.max(0, Math.min(1, n));
const each = (n, f) => {
  for (let i = 0; i < n; i++) f(i);
};
function architecture(id, k) {
  const { still: s, box: b, group: g, skyline, tree, post: p, rod } = k;
  b(s, 0, -0.242, 0, 10, 0.512, 5.8, 0x63979c, true);
  b(s, 0, 0.005, 0, 10.07, 0.17, 5.84, 0xe9e1c9, true);
  b(s, 0, 0.098, 0.32, 9.87, 0.033, 4.99, 0xb7c8c5, true);
  const park = g(s, 0, 0.1, -2.1);
  b(park, 0, 0, 0.01, 9.93, 0.092, 1.45, 0xb4ca93, true);
  b(park, 0.02, 0.053, 0.01, 3.66, 0.026, 1.31, 0x8bb0a0);
  const silhouette = g(park, -1.85, 0.07, 1.07);
  silhouette.scale.setScalar(0.69);
  skyline(id, silhouette);
  const palm = [
    "mexico",
    "singapore",
    "jakarta",
    "rio",
    "miami",
    "mumbai",
    "bangkok",
    "cairo",
    "dubai",
    "losangeles",
  ].includes(id);
  for (const x of [-4.52, -1.32, 1.47, 4.48])
    tree(
      park,
      x,
      0.055,
      x * x > 3 ? 1.46 : 1.2,
      x < 0 ? 0x319675 : 0x438a6d,
      palm,
    );
  for (const side of [-1, 1]) {
    const gate = g(s, side * 4.63, 0.09, 0.21);
    b(gate, 0, 0.12, 0.61, 0.52, 0.26, 2.93, white, true);
    b(gate, 0, 0.263, 0.61, 0.46, 0.037, 2.76, 0x79b281);
    for (const z of [-0.11, 1.2])
      tree(gate, 0, z, z > 1 ? 0.72 : 1.21, side === 1 ? 0x409b72 : 0x87ae53);
    each(4, (i) =>
      b(s, side * 3.99, 0.151, 0.54 + i * 0.59, 0.09, 0.024, 0.3, white, true),
    );
    const lane = g(s, side * 2.02, 0.114, 1.46);
    b(lane, 0, 0.031, 0, 2.65, 0.065, 2.68, 0xe8eddf, true);
    b(lane, 0, 0.071, 0, 2.39, 0.039, 2.57, 0x546d7e, true);
    for (const a of [-1, 1]) {
      b(lane, a * 1.12, 0.094, 0, 0.041, 0.008, 2.4, white);
      each(4, (i) =>
        b(lane, a * 0.93, 0.098, -0.88 + i * 0.56, 0.06, 0.01, 0.25, 0xeee6c8),
      );
    }
    const foot = g(lane, 0, 0.1, 1.09);
    for (const a of [-1, 1])
      b(foot, a * 0.15, 0, 0, 0.35, 0.022, 0.084, white).rotation.y = a * 0.52;
    const charge = g(s, side * 3.58, 0.125, 1.05);
    b(charge, 0, 0.13, 0, 0.57, 0.26, 0.63, iron, true);
    b(charge, 0, 0.77, 0, 0.49, 1.21, 0.46, white, true);
    b(charge, 0, 1.24, 0, 0.54, 0.23, 0.53, side === 1 ? jade : orange, true);
    b(charge, 0, 0.87, 0.232, 0.36, 0.46, 0.052, night, true);
    b(charge, 0, 0.5, 0.24, 0.19, 0.111, 0.038, steel, true);
    each(3, (j) =>
      b(charge, 0, 0.302 + j * 0.062, 0.24, 0.31, 0.021, 0.028, iron),
    );
    p(charge, 0, 1.39, 0, 0.15, 0.1, night);
    for (const a of [-1, 1])
      rod(charge, [a * 0.2, 0.11, 0.3], [a * 0.27, 0.11, 0.55], 0.029, steel);
  }
  // The six small panels face the same way. Power is computed separately
  // from the historical irradiance integral, without ray tracing.
  const array = g(s, -3.03, 0.126, -1.24);
  b(array, 0, 0.215, 0, 2.97, 0.43, 1.48, white, true);
  for (const x of [-1.08, 1.08]) {
    b(array, x, 0.86, 0.42, 0.171, 1.03, 0.16, steel);
    b(array, x, 1.12, -0.44, 0.171, 1.51, 0.16, iron);
    rod(array, [x, 0.61, 0.44], [x, 1.8, -0.43], 0.048, iron);
  }
  const rack = g(array, 0, 1.679, 0.01);
  rack.rotation.x = 0.453;
  b(rack, 0, 0, 0, 3.27, 0.159, 1.98, white, true);
  each(3, (i) =>
    each(2, (j) => {
      const panel = g(rack, (i - 1) * 1.057, 0.09, (j - 0.5) * 0.952);
      b(panel, 0, 0, 0, 1.002, 0.062, 0.886, 0x19365c);
      each(4, (col) =>
        each(3, (row) =>
          b(
            panel,
            (col - 1.5) * 0.236,
            0.036,
            (row - 1) * 0.271,
            0.221,
            0.019,
            0.244,
            (col + row + i) % 3 === 0 ? 0x3378ab : 0x266593,
          ),
        ),
      );
      each(3, (r) =>
        b(panel, (r - 1) * 0.236, 0.05, 0, 0.009, 0.009, 0.81, 0xb0dacc),
      );
    }),
  );
  for (const x of [-1.22, 1.22])
    b(array, x, 0.255, 0.736, 0.19, 0.225, 0.041, honey, true);
  // Meter and transformer.
  const transformer = g(s, 3.19, 0.133, -1.29);
  b(transformer, 0, 0.114, 0, 2.44, 0.226, 1.378, white, true);
  b(transformer, -0.07, 0.824, 0, 1.71, 1.245, 1.03, 0x84a5bc, true);
  b(transformer, -0.07, 1.432, 0, 1.91, 0.148, 1.144, 0x55768f, true);
  each(11, (i) =>
    b(transformer, -0.824 + i * 0.15, 0.814, 0.526, 0.068, 1, 0.178, 0xacbfca),
  );
  for (const x of [-0.657, -0.017, 0.623]) {
    p(transformer, x, 1.674, 0, 0.069, 0.42, night);
    each(4, (i) =>
      p(transformer, x, 1.549 + i * 0.085, 0, 0.138, 0.057, 0x34436a, 0.93, 12),
    );
    p(transformer, x, 1.949, 0, 0.058, 0.24, 0xe6ba75);
  }
  b(transformer, 1.011, 0.82, 0, 0.423, 1.196, 0.804, indigo, true);
  b(transformer, 1.012, 1.01, 0.407, 0.308, 0.4, 0.045, 0xd7f4ff, true);
  b(transformer, -0.08, 0.81, 0.647, 0.564, 0.66, 0.055, night, true);
  b(transformer, -0.064, 0.929, 0.69, 0.138, 0.307, 0.042, honey).rotation.z =
    -0.41;
  b(transformer, -0.105, 0.699, 0.69, 0.138, 0.313, 0.042, honey).rotation.z =
    -0.46;
  // Low central switching station with two colour-coded buses.
  const box = g(s, 0, 0.13, -0.578);
  b(box, 0, 0.11, 0, 1.47, 0.226, 1.098, 0x819ca9, true);
  b(box, 0, 0.64, -0.054, 1.274, 1.004, 0.786, white, true);
  b(box, 0, 1.12, -0.043, 1.4, 0.154, 0.899, iron, true);
  b(box, 0, 0.783, 0.352, 1.09, 0.488, 0.12, night, true);
  each(6, (j) =>
    b(box, (j - 2.5) * 0.139, 0.399, 0.361, 0.073, 0.097, 0.066, steel),
  );
  for (const a of [-1, 1]) {
    b(
      box,
      a * 0.256,
      0.779,
      0.428,
      0.414,
      0.263,
      0.035,
      a === -1 ? honey : indigo,
      true,
      true,
    );
    p(box, a * 0.45, 1.224, -0.232, 0.087, 0.126, night);
  }
  // Bollards, lane markings and the recessed feeder strip.
  each(4, (i) => {
    const x = (i % 2 ? 1 : -1) * 0.49,
      z = 1.23 + Math.floor(i / 2) * 1.13;
    p(s, x, 0.33, z, 0.086, 0.413, orange);
    p(s, x, 0.407, z, 0.088, 0.07, white);
    p(s, x, 0.148, z, 0.122, 0.078, night);
  });
  b(s, 0, 0.134, 1.78, 0.428, 0.036, 1.575, 0x92a8aa, true);
  each(6, (i) =>
    b(s, 0, 0.156, 1.121 + i * 0.261, 0.32, 0.015, 0.068, 0x6e888d),
  );
}

function vehicle(i, k) {
  const { live, group: g, box: b, ball, post: p, rod, paint } = k;
  const side = i === 0 ? -1 : 1;
  const x = 2.02 * side;
  const body = g(live, x, 0.219, 1.274);
  const color = i ? jade : orange;
  const wheels = [];
  const wheel = (where, z, r) => {
    const d = g(body, where * 0.569, r, z);
    const disc = (x, r, h, tint) => {
      const m = p(d, x, 0, 0, r, h, tint, 1, 20);
      m.rotation.z = PI / 2;
    };
    disc(0, r, 0.191, night);
    disc(where * 0.096, r * 0.583, 0.036, white);
    disc(where * 0.115, r * 0.321, 0.046, iron);
    b(d, where * 0.144, 0.047, 0, 0.017, 0.089, 0.042, honey, true);
    wheels.push(d);
  };
  for (const a of [-1, 1])
    for (const z of [-0.416, 0, 0.416]) wheel(a, z, 0.193);
  b(body, 0, 0.36, 0, 1.254, 0.345, 1.344, night, true);
  b(body, 0, 0.54, 0, 1.401, 0.286, 1.413, color, true);
  b(body, 0, 0.655, 0, 1.368, 0.169, 1.393, white, true);
  b(body, 0, 0.472, 0.688, 0.891, 0.259, 0.111, 0x142c44, true);
  for (const a of [-1, 1]) {
    b(body, a * 0.501, 0.366, 0.67, 0.194, 0.072, 0.07, white, true, true);
    b(body, a * 0.654, 0.521, 0, 0.118, 0.113, 0.68, night, true);
    b(body, a * 0.646, 0.521, 0, 0.157, 0.042, 0.334, 0xcaf7ef, true, true);
  }
  const eyes = [-1, 1].map((a) =>
    b(body, a * 0.198, 0.484, 0.751, 0.109, 0.118, 0.044, 0x7bfff0, true, true),
  );
  let sensor;
  if (!i) {
    // Closed cargo box with a tape seam and two printed address labels.
    b(body, 0, 0.974, -0.022, 1.215, 0.62, 1.131, 0xf2ae60, true);
    b(body, 0, 1.29, -0.02, 0.207, 0.031, 1.109, 0xf6dfac);
    b(body, 0, 0.991, 0.543, 0.207, 0.595, 0.018, 0xf9d69b);
    b(body, 0.338, 0.987, 0.551, 0.252, 0.21, 0.021, white);
    for (let j = 0; j < 4; j++)
      b(body, 0.263 + j * 0.044, 0.992, 0.567, 0.019, 0.121, 0.008, night);
    b(body, -0.36, 1.301, -0.171, 0.334, 0.027, 0.378, white);
    b(body, -0.356, 1.321, -0.178, 0.247, 0.017, 0.157, iron);
    for (const a of [-1, 1])
      rod(
        body,
        [a * 0.516, 0.709, -0.558],
        [a * 0.516, 0.709, 0.556],
        0.045,
        orange,
      );
    p(body, 0.51, 1.18, -0.616, 0.022, 0.961, iron);
    ball(body, 0.51, 1.66, -0.616, 0.073, 0.073, 0.073, orange);
  } else {
    // Patrol rover, telescoping neck and sensor head.
    p(body, 0, 0.831, -0.068, 0.469, 0.304, white);
    p(body, 0, 0.974, -0.068, 0.391, 0.113, night);
    p(body, 0, 1.137, -0.068, 0.223, 0.45, steel);
    p(body, 0, 1.273, -0.068, 0.253, 0.09, jade);
    sensor = g(body, 0, 1.552, -0.068);
    b(sensor, 0, 0, 0, 1.118, 0.607, 0.812, white, true);
    b(sensor, 0, 0.016, 0.334, 1.011, 0.451, 0.23, night, true);
    for (const a of [-1, 1]) {
      const lens = p(
        sensor,
        a * 0.216,
        0.021,
        0.465,
        0.136,
        0.057,
        0x74efdf,
        1,
        24,
        true,
      );
      lens.rotation.x = PI / 2;
      const iris = p(sensor, a * 0.216, 0.021, 0.504, 0.071, 0.033, night);
      iris.rotation.x = PI / 2;
      b(sensor, a * 0.523, 0.023, -0.048, 0.135, 0.221, 0.337, jade, true);
    }
    p(sensor, 0, 0.332, 0, 0.247, 0.133, iron);
    p(sensor, 0, 0.424, 0, 0.216, 0.071, sea);
  }
  const column = p(
    live,
    side * 3.58,
    1.635,
    1.05,
    0.125,
    0.18,
    mint,
    1,
    14,
    true,
  );
  const meter = b(
    live,
    side * 3.58,
    0.8314,
    1.32,
    0.248,
    0.231,
    0.04,
    mint,
    true,
    true,
  );
  // The arm opens on a completed departure. A missed mission stays in the bay.
  const gate = g(live, side * 2.971, 0.398, 2.46);
  b(gate, 0, 0, 0, 0.114, 0.429, 0.111, night, true);
  const barrier = g(gate, 0, 0.17, 0);
  b(barrier, -side * 0.936, 0, 0, 1.938, 0.104, 0.09, white, true);
  each(6, (j) =>
    b(
      barrier,
      -side * (0.166 + 0.303 * j),
      0,
      0,
      0.149,
      0.123,
      0.106,
      coral,
      true,
    ),
  );
  b(live, x, 0.088, 2.93, 1.765, 0.115, 0.043, night, true, true);
  const bar = b(live, x, 0.088, 2.96, 1, 0.081, 0.039, color, true, true);
  let last = null,
    opened = 0;
  const ease = (n) => {
    const a = clamp(n);
    return a * a * (3 - 2 * a);
  };
  return (frame, t) => {
    const fraction = clamp(frame.current[i] / 300);
    const go = frame.progress >= 2 + i && fraction >= 1;
    const missed = frame.progress >= 2 + i && !go;
    if (go && last === false && frame.animate) opened = t;
    else if (!go || !frame.animate || last === null) opened = t - 2;
    last = go;
    const turning = go ? ease((t - opened) / 0.38) : 0;
    const moved = go ? 0.589 * ease((t - opened - 0.31) / 0.63) : 0;
    // Stop at the edge of the model, with wheels rolled by distance / radius.
    body.position.z = 1.274 + moved;
    for (const w of wheels) w.rotation.x = moved / 0.193;
    barrier.rotation.z = -side * turning * 1.475;
    const signal = go
      ? 0x32f9b8
      : missed
        ? 0xff714b
        : fraction >= 1
          ? 0x91ffbc
          : 0xffba28;
    column.material = paint(signal, true);
    meter.scale.y = 0.31 * Math.max(0.035, fraction);
    meter.position.y = 0.848 + meter.scale.y / 2;
    meter.material = paint(signal, true);
    bar.scale.x = Math.max(0.02, 1.686 * fraction);
    bar.position.x = x - 0.843 + 0.5 * bar.scale.x;
    bar.material = paint(signal, true);
    const blink = (t + 0.741 * i) % 4.38;
    for (const e of eyes)
      e.scale.y = blink > 3.91 && blink < 4.045 ? 0.018 : 0.118;
    if (sensor) sensor.rotation.y = 0.624 * Math.sin(0.76 * t);
  };
}
function conduit(path, kind, flow, k) {
  const { T, still: s, live, rod, ball } = k;
  const color = kind === "sun" ? honey : indigo;
  const track = path.map((p) => new T.Vector3(...p));
  const lengths = track.slice(1).map((v, j) => v.distanceTo(track[j]));
  const length = lengths.reduce((a, b) => a + b, 0);
  const loc = (f) => {
    let left = f * length;
    for (let j = 0; j < lengths.length; j++) {
      if (left <= lengths[j])
        return track[j].clone().lerp(track[j + 1], left / lengths[j]);
      left -= lengths[j];
    }
    return track.at(-1);
  };
  for (let i = 1; i < path.length; i++)
    rod(s, path[i - 1], path[i], 0.048, color);
  for (const [x, y, z] of path) ball(s, x, y, z, 0.05, 0.05, 0.05, color);
  const signals = Array.from({ length: 5 }, () =>
    ball(live, 0, 0, 0, 0.08, 0.08, 0.08, kind === "sun" ? 0xfff1a3 : 0xb6c5ff),
  );
  for (const p of signals)
    p.material = k.paint(kind === "sun" ? 0xfffbda : 0xc3d5ff, true);
  return (frame, t) => {
    const wh = flow(frame);
    const count = wh > 0 ? Math.min(5, 1 + Math.ceil(wh / 44)) : 0;
    signals.forEach((v, i) => {
      v.visible = i < count;
      if (v.visible)
        v.position.copy(
          loc((i / count + t * (0.47 + Math.min(1, wh / 180) * 0.21)) % 1),
        );
    });
  };
}
export function garage(id, k) {
  const { live, paint, post: p, box: b, group: g, ball } = k;
  architecture(id, k);
  const gates = [vehicle(0, k), vehicle(1, k)];
  const pipes = [
    conduit(
      [
        [-2.67, 1.379, -0.95],
        [-2.67, 0.465, -0.59],
        [-2.67, 0.31, -0.322],
        [-0.61, 0.31, -0.322],
      ],
      "sun",
      (f) => f.solar[0] + f.solar[1],
      k,
    ),
    conduit(
      [
        [3.19, 0.635, -0.681],
        [3.19, 0.331, -0.475],
        [0.61, 0.331, -0.475],
      ],
      "grid",
      (f) => f.paid[0] + f.paid[1],
      k,
    ),
  ];
  for (const [i, side] of [-1, 1].entries()) {
    for (const [j, kind] of ["sun", "grid"].entries()) {
      const y = 0.24 + 0.01 * j,
        z = -0.027 + 0.161 * j;
      pipes.push(
        conduit(
          [
            [side * (0.24 + 0.196 * j), 0.428, -0.145],
            [side * (0.24 + 0.196 * j), y, z],
            [side * (3.58 - 0.184 * j), y, z],
            [side * (3.58 - 0.184 * j), y, 0.837],
          ],
          kind,
          (f) => (j ? f.paid[i] : f.solar[i]),
          k,
        ),
      );
    }
  }
  const wheel = g(live, 0, 1.73, -0.652);
  p(live, 0, 1.531, -0.686, 0.064, 0.673, iron);
  const coin = p(wheel, 0, 0, 0, 0.344, 0.102, honey, 1, 40);
  coin.rotation.x = PI / 2;
  for (const d of [-1, 1]) {
    const face = p(wheel, 0, 0, 0.054 * d, 0.277, 0.012, 0xe88e1c, 1, 32);
    face.rotation.x = PI / 2;
    for (const x of [-0.134, 0.134])
      b(wheel, x, 0, 0.078 * d, 0.049, 0.285, 0.036, white, true, true);
    for (const a of [-1, 1])
      b(
        wheel,
        a * 0.067,
        0.061,
        0.078 * d,
        0.049,
        0.193,
        0.038,
        white,
        true,
        true,
      ).rotation.z = -a * 0.78;
  }
  const light = ball(live, 0, 1.15, -0.29, 0.079, 0.078, 0.077, mint);
  return (f, t) => {
    gates.forEach((v) => v(f, t));
    pipes.forEach((v) => v(f, t));
    wheel.rotation.y = f.paid.some(Boolean) ? 0.57 * Math.sin(t * 2.8) : 0;
    wheel.position.y =
      1.743 + (f.paid.some(Boolean) ? 0.065 * Math.sin(t * 3) : 0);
    light.material = paint(
      f.held ? coral : f.paid.some(Boolean) ? mint : 0xb1c0c4,
      true,
    );
  };
}
