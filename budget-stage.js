// A waterfront diagram. Plot order matches the data table, not street addresses.
export const groupColors = [
  0x007e72, 0x476dd2, 0xcf833d, 0x8259ae, 0x518bab, 0x81939e, 0xb7553a,
];
export function civicScene(id, kit) {
  const {
    box,
    ball,
    post,
    rod,
    group,
    tree,
    person,
    house,
    skyline,
    live,
    still,
    paint,
  } = kit;
  const teal = 0x078a7e,
    ink = 0x233e55,
    sky = 0x73d2db,
    cream = 0xfff4db,
    orange = 0xe87b3b,
    stone = 0xdfebe8,
    gold = 0xffc357;
  const city = id.split("-")[0];
  const count = Number(id.split("-")[1]);
  const river = city === "hel" ? 0x6aafc8 : 0x7ec5c7;
  box(still, 0, -0.26, 0, 10, 0.43, 5.74, 0x8bb5bc, true);
  box(still, 0, -0.095, 0.02, 9.98, 0.18, 5.68, river, true);
  box(still, 0, -0.005, -0.49, 9.91, 0.154, 4.67, 0xceddd0, true);
  box(still, 0, 0.07, -0.51, 9.85, 0.043, 4.6, 0xf0e2c9, true);
  box(still, 0, 0.092, -1.04, 9.89, 0.01, 0.542, 0x67849b);
  for (let i = 0; i < 21; i++)
    box(still, (i - 10) * 0.464, 0.101, -1.04, 0.224, 0.012, 0.029, cream);
  for (const x of [-4.04, 1.18]) {
    for (let j = 0; j < 5; j++)
      box(still, x, 0.101, -1.25 + 0.103 * j, 0.331, 0.011, 0.051, cream);
  }
  for (let i = 0; i < 23; i++)
    post(still, -4.82 + 0.438 * i, 0.066, 1.884, 0.047, 0.219, 0x826d61);
  for (let i = 0; i < 14; i++)
    box(
      still,
      -4.5 + (i % 7) * 1.34 + (i % 3) * 0.322,
      0.004,
      2.013 + (i % 5) * 0.171,
      0.19 + 0.08 * (i % 4),
      0.013,
      0.027,
      0xcbecf5,
    );
  const blocks =
    city === "hel"
      ? [0xf2bd7b, 0xe88360, 0xffe3a9, 0x96babe, 0xffedc5]
      : city === "ny"
        ? [0xa6b7c4, 0xc6dbe6, 0x788eac, 0xe0a38a, 0xd8e2e3]
        : [0xffe5be, 0xf7c68b, 0xf5ead6, 0xedc5a7, 0xe1ded5];
  for (let j = 0; j < 7; j++) {
    const h =
      city === "ny"
        ? [1.73, 2.41, 1.51, 2.68, 1.84, 1.27, 1.56][j]
        : [1.11, 1.43, 1.25, 1.05, 1.49, 1.2, 1.28][j];
    house(
      still,
      -4.42 + 0.906 * j,
      -2.141,
      0.851,
      h,
      0.899,
      blocks[j % 5],
      city === "ny" ? 2 : 0,
    );
    if (city === "paris") {
      const x = -4.42 + 0.906 * j;
      for (let k = 0; k < 2; k++)
        box(
          still,
          x,
          h + 0.072,
          -2.141 + (k ? 0.218 : -0.218),
          0.886,
          0.087,
          0.55,
          0x52718b,
        ).rotation.x = k ? 0.58 : -0.58;
      box(still, x - 0.187, h + 0.247, -2.03, 0.088, 0.282, 0.118, 0xb45743);
    }
  }
  if (city === "hel") {
    // Cathedral and steps at the edge of the market square.
    const hall = group(still, 2.894, 0.115, -2.027),
      jade = 0x589184;
    for (let j = 0; j < 3; j++)
      box(
        hall,
        0,
        j * 0.055,
        0.21 - j * 0.07,
        1.98 - j * 0.122,
        0.118,
        1.16,
        0xd9d4c8,
      );
    box(hall, 0, 0.649, -0.106, 1.67, 1.012, 0.98, cream);
    for (const k of [-1, 1]) {
      box(hall, k * 0.669, 1.297, -0.012, 0.31, 0.375, 0.381, cream);
      ball(hall, k * 0.669, 1.51, -0.012, 0.218, 0.183, 0.218, jade);
      post(hall, k * 0.669, 1.735, -0.012, 0.035, 0.217, gold);
    }
    for (let k = 0; k < 6; k++)
      post(hall, (k - 2.5) * 0.201, 0.705, 0.541, 0.051, 0.944, 0xffffff);
    box(hall, 0, 1.179, 0.394, 1.312, 0.107, 0.555, cream);
    post(hall, 0, 1.455, 0.027, 0.435, 0.56, 0xfff6e0, 1, 12);
    ball(hall, 0, 1.792, 0.027, 0.486, 0.472, 0.486, jade);
    post(hall, 0, 2.344, 0.027, 0.069, 0.333, gold, 0.5);
    box(hall, 0, 2.56, 0.027, 0.224, 0.034, 0.033, gold);
    post(hall, 0, 2.585, 0.027, 0.019, 0.288, gold);
  } else skyline(city === "ny" ? "newyork" : "paris", still);
  house(
    still,
    4.269,
    -2.113,
    0.806,
    city === "ny" ? 1.76 : 0.936,
    0.826,
    blocks[2],
  );
  for (let j = 0; j < 10; j++)
    tree(
      still,
      -4.466 + 0.975 * j,
      -1.512,
      0.532 + (j % 3) * 0.091,
      j % 2 ? 0x419580 : 0x95b873,
    );
  for (const side of [-1, 1]) {
    tree(still, 4.73 * side, 0.29, 0.764, 0x589e7f);
    tree(still, 4.73 * side, 1.339, 0.623, 0x96bd6f);
  }
  const boat = group(live, 0, 0.055, 2.309);
  box(boat, 0, 0.072, 0, 1.093, 0.22, 0.4, ink, true);
  box(boat, 0, 0.22, 0, 1.029, 0.138, 0.42, cream, true);
  box(boat, -0.031, 0.35, 0, 0.644, 0.154, 0.369, 0x477590, true);
  box(
    boat,
    -0.03,
    0.471,
    0,
    0.704,
    0.087,
    0.391,
    city === "hel" ? 0xf6f9ef : orange,
    true,
  );
  post(boat, -0.259, 0.606, 0, 0.049, 0.257, ink);
  for (let i = 0; i < 3; i++)
    box(
      boat,
      -0.975 - 0.197 * i,
      0.006,
      (i - 1) * 0.104,
      0.312,
      0.01,
      0.031,
      0xd9fffe,
    );
  const bus = group(live, 0, 0.116, -1.038);
  box(
    bus,
    0,
    0.178,
    0,
    0.977,
    0.28,
    0.314,
    city === "ny" ? gold : city === "paris" ? teal : 0x4199c9,
    true,
  );
  box(bus, 0, 0.231, 0, 0.985, 0.118, 0.326, ink, true);
  box(bus, 0, 0.327, 0, 0.983, 0.053, 0.339, cream, true);
  for (const x of [-0.29, 0.289])
    post(bus, x, 0.052, 0, 0.087, 0.377, ink).rotation.x = Math.PI / 2;
  const walk = person(live, 0, 1.632, orange);
  walk.scale.setScalar(0.607);
  const buildings = [],
    picks = [];
  const paris = city === "paris",
    n = paris ? 7 : count;
  for (let j = 0; j < n; j++) {
    const capacity = paris ? 7 : n > 10 ? Math.ceil(n / 2) : n,
      front = j >= capacity;
    const span = front ? n - capacity : capacity;
    const step = Math.min(1.445, 8.962 / span),
      w = Math.min(step * 0.83, 1.085);
    const x = ((j % capacity) - (span - 1) / 2) * step;
    const z = paris ? 0.35 : n > 10 ? (front ? 1.01 : -0.221) : 0.381;
    const base = group(live, x, 0.121, z);
    const tile = box(
      base,
      0,
      0.025,
      0,
      w + 0.037,
      0.069,
      paris ? 1.69 : 0.939,
      0xbacbd4,
      true,
    );
    const tower = group(base, 0, 0.059, 0);
    const depth = paris ? 1.295 : 0.675;
    const stem = box(
      tower,
      0,
      0.435,
      0,
      w * 0.859,
      0.86,
      depth,
      0x8ed5bc,
      true,
    );
    for (let k = 0; k < 3; k++) {
      box(
        tower,
        0,
        0.199 + k * 0.237,
        depth * 0.5,
        0.694 * w,
        0.11,
        0.021,
        ink,
      );
      box(
        tower,
        w * 0.43,
        0.199 + k * 0.237,
        0,
        0.016,
        0.11,
        depth * 0.688,
        ink,
      );
    }
    box(tower, 0, 0.854, 0, w * 0.906, 0.056, depth + 0.046, cream);
    const roof = box(
      tower,
      0,
      0.955,
      0,
      w * 0.888,
      0.176,
      depth + 0.018,
      teal,
      true,
    );
    const selected = group(base);
    post(selected, 0, 0, 0, 0.115, 0.197, ink, 0.045, 16).rotation.x = Math.PI;
    ball(selected, 0, 0.1, 0, 0.144, 0.144, 0.144, ink);
    ball(selected, 0, 0.11, 0.09, 0.066, 0.066, 0.066, 0xffffff);
    const sign = box(
      base,
      0,
      0.086,
      paris ? 0.77 : 0.418,
      w * 0.733,
      0.03,
      0.072,
      0x617b8a,
    );
    buildings.push({ base, tile, tower, stem, roof, selected, sign });
    base.userData.plot = j;
    picks.push(base);
  }
  let current = 0;
  const update = (frame, t) => {
    boat.position.x = -4.092 + 8.184 * ((0.27 + t * 0.062) % 1);
    boat.position.y = 0.053 + Math.sin(t * 2.1) * 0.013;
    bus.position.x = 4.361 - 8.722 * ((0.591 + t * 0.087) % 1);
    walk.position.x = Math.sin(t * 0.29) * 4.33;
    walk.position.y = 0.118 + 0.015 * Math.abs(Math.sin(t * 6));
    current = frame.focus;
    buildings.forEach(
      ({ base, tile, tower, stem, roof, selected, sign }, i) => {
        const f = frame.plots[i];
        const color = paris ? groupColors[i] : f.on ? teal : 0xa2b3bc;
        const contrast = city === "hel" && frame.shock ? orange : color;
        if (base.userData.row !== f) {
          tower.scale.y = Math.max(0.004, f.height);
          tower.visible = f.height > 0;
          tile.material = paint(
            current === i ? gold : f.on ? 0x87d3c4 : 0xc2cfd5,
          );
          stem.material = paint(
            paris
              ? color
              : f.on
                ? city === "hel"
                  ? 0x7ac2d2
                  : 0x52bea4
                : 0xc5d2d9,
          );
          roof.material = paint(contrast);
          sign.material = paint(contrast);
          selected.visible = i === current;
          base.userData.row = f;
        }
        selected.position.y = 0.267 + f.height * 1.05 + Math.sin(t * 3) * 0.047;
      },
    );
  };
  update.pick = (ray) => {
    for (const hit of ray.intersectObjects(picks, true)) {
      let node = hit.object;
      while (node && node.visible) {
        if (Number.isInteger(node.userData.plot)) return node.userData.plot;
        node = node.parent;
      }
    }
    return null;
  };
  return update;
}
