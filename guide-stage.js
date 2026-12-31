import { streets } from "./counters-stage.js";

// Two separate schematic sites, shown side by side for comparison.
// The walkers illustrate binned counts. No trajectories are reconstructed.
export function streetScene(id, kit) {
  if (id !== "melbourne") return streets(id, kit);
  const {
    still,
    live,
    box,
    house,
    tree,
    post,
    group,
    person,
    ball,
    rod,
    pickShadow,
  } = kit;
  const teal = 0x187b77,
    coral = 0xee6d4a,
    water = 0x53b8cc,
    stone = 0xe7decd,
    ink = 0x283d51,
    white = 0xfff8eb;
  box(still, 0, -0.258, 0, 10, 0.48, 5.75, water, true);
  box(still, -2.47, 0.005, 0, 4.94, 0.11, 5.68, stone, true);
  for (let i = -2; i < 3; i++) {
    const x = -2.47 + i * 0.96;
    house(
      still,
      x,
      -2.04,
      0.91,
      1.45 + 0.42 * Math.cos(3 * i),
      1.47,
      [teal, white, 0xf7bd8d, 0xd57861, white][i + 2],
      i % 2 ? 1 : 0,
    );
    box(
      still,
      x,
      0.74,
      -1.1,
      0.89,
      0.17,
      0.52,
      [coral, teal, 0xe1ba76, teal, coral][i + 2],
    );
    for (let j = 0; j < 4; j++)
      box(still, x + j * 0.216 - 0.32, 0.756, -1.1, 0.108, 0.16, 0.53, white);
    box(still, -2.5, 0.065, i * 0.51 + 0.37, 4.76, 0.013, 0.019, 0xd1bba2);
  }
  tree(still, -4.3, 1.85, 1.35);
  tree(still, -0.58, 1.84, 1.22);
  box(still, 0.01, 0.077, 0, 0.041, 0.17, 5.49, white);
  box(still, 2.486, 0.038, 0.15, 4.82, 0.175, 2.48, 0xe1c392, true);
  for (let i = 0; i < 4; i++)
    box(
      still,
      0.393 + i * 1.37,
      -0.048,
      0.13,
      0.34,
      0.275,
      2.83,
      0xb89a7f,
      true,
    );
  for (const z of [-0.969, 1.3]) {
    box(still, 2.48, 0.407, z, 4.86, 0.054, 0.054, ink);
    for (let i = 0; i < 17; i++)
      box(still, 0.11 + i * 0.297, 0.241, z, 0.039, 0.336, 0.039, 0x5a6973);
    for (const x of [0.193, 4.744]) {
      post(still, x, 0.607, z, 0.048, 0.996, ink);
      ball(still, x, 1.153, z, 0.098, 0.136, 0.098, white);
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = 0.28 + ((i * 1.68) % 4.49),
      z = (i % 2 ? 1 : -1) * (1.69 + (i % 5) * 0.232);
    box(still, x, 0.008, z, 0.32 + 0.12 * (i % 3), 0.018, 0.047, 0xa1e2e5);
  }
  for (const x of [0.656, 1.728, 3.523, 4.481])
    box(still, x, -0.01, -2.612, 0.762, 0.134, 0.288, 0x6aa9a7, true);
  const queues = [],
    carts = [];
  for (const j of [0, 1]) {
    const cart = group(live, j ? 2.71 : -2.57, 0.13, j ? -0.53 : -0.48);
    carts.push(cart);
    const tone = j ? coral : teal;
    box(cart, 0, 0.356, 0, 1.047, 0.49, 0.57, tone, true);
    box(cart, 0, 0.612, 0, 1.164, 0.074, 0.658, white);
    for (const x of [-0.332, 0.332])
      post(cart, x, 0.12, 0.26, 0.124, 0.077, ink).rotation.x = Math.PI / 2;
    rod(cart, [-0.43, 0.63, -0.18], [-0.43, 1.17, -0.18], 0.04, ink);
    rod(cart, [0.43, 0.63, -0.18], [0.43, 1.17, -0.18], 0.04, ink);
    for (let k = -3; k <= 3; k++)
      box(
        cart,
        k * 0.179,
        1.157,
        0.03,
        0.182,
        0.115,
        0.804,
        k % 2 ? white : tone,
        true,
      );
    post(cart, 0, 1.42, 0, 0.017, 0.443, 0xd59745, 10);
    ball(cart, 0, 1.682, 0, 0.215, 0.195, 0.215, 0xfdc2a7);
    ball(cart, 0.043, 1.847, -0.032, 0.138, 0.124, 0.138, white);
    queues.push(
      Array.from({ length: 20 }, (_, i) => {
        const node = person(
          live,
          0,
          0,
          [coral, teal, 0x5364ba, 0xffac38, 0x324a68][(i * 3 + j) % 5],
        );
        node.scale.setScalar(0.705);
        return pickShadow(node);
      }),
    );
  }
  return (f, time) => {
    queues.forEach((list, j) => {
      carts[j].visible = !Number.isInteger(f.selected) || j === f.selected;
      const show = Math.min(20, Math.round([f.x, f.y][j] / 190));
      for (const [i, node] of list.entries()) {
        node.visible = i < show;
        if (!node.visible) continue;
        const dir = i % 2 ? 1 : -1;
        const k = (time * 0.083 + i * 0.3281 + j * 0.247) % 1;
        node.position.set(
          (j ? 2.5 : -2.5) + dir * (k - 0.5) * 4.31,
          (j ? 0.126 : 0.076) + 0.012 * Math.sin(i + time * 9),
          0.225 + (i % 4) * 0.252,
        );
        node.rotation.y = (dir * Math.PI) / 2;
      }
    });
  };
}
