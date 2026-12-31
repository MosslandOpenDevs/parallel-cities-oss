import { places } from "./trail-places.js";
import { boardSites, segment } from "./trail-layout.js";
import { miniature } from "./trail-icons.js";

const ink = 0x19394c,
  slate = 0x34566e,
  teal = 0x0d8f7c,
  plant = 0x3e8d73,
  orange = 0xe47a3a,
  ivory = 0xfff6df;
const colors = [
  [0xc9533c, 0x375971, 0x31816a, 0xf29843],
  [0x477d79, 0xae553b, 0xa64c43, 0x3c6685],
  [0x365d76, 0xb16642, 0x309283, 0x637d84],
  [0xd36035, 0x4699af, 0xd78c31, 0x408765],
  [0x378890, 0xd97d35, 0xb9543a, 0x3b7388],
  [0x269791, 0xce754b, 0x43667a, 0xd99625],
];
// Every landmark has a fixed local layout for all policies and all departures.
function district(city, anchors, k) {
  const { group, still, live, box, post, ball, tree, person } = k;
  const tints = colors[city.region],
    structures = [],
    tokens = [],
    spots = [];
  const seed = city.id
    .split("")
    .reduce((a, c, i) => a + c.charCodeAt(0) * (i + 1), 0);
  const rand = (n) => ((seed + 73 * n) % 167) / 167;
  box(still, 0, -0.263, 0, 10, 0.441, 5.722, 0x4c8584, true);
  box(still, 0, -0.11, 0, 10.01, 0.24, 5.727, 0x91b3a8, true);
  box(still, 0, -0.018, 0, 9.954, 0.147, 5.687, 0xb2c6c2, true);
  for (const x of [-2.79, -0.93, 0.93, 2.79])
    for (let i = 0; i < 17; i++)
      box(still, x, 0.062, i * 0.32 - 2.56, 0.024, 0.008, 0.125, ivory);
  for (const z of [-0.85, 0.85])
    for (let i = 0; i < 29; i++)
      box(still, i * 0.331 - 4.62, 0.062, z, 0.135, 0.008, 0.021, ivory);
  let n = 0;
  for (const z of [-1.7, 0, 1.7])
    for (const x of [-3.72, -1.86, 0, 1.86, 3.72]) {
      n++;
      const index = anchors.findIndex((q) => q[0] === x && q[1] === z);
      const b = group(still, x, 0.065, z);
      box(b, 0, 0.051, 0, 1.648, 0.093, 1.446, 0xe1dabb, true);
      box(
        b,
        0,
        0.101,
        0,
        1.467,
        0.041,
        1.301,
        index < 0 ? 0xbad4a5 : ivory,
        true,
      );
      if (index < 0) {
        if (rand(n) < 0.4) {
          box(b, 0, 0.13, -0.021, 1.04, 0.043, 0.443, 0x78b5bb, true);
          for (const s of [-1, 1])
            box(b, 0.331 * s, 0.18, 0.335, 0.289, 0.093, 0.092, 0xb17f56, true);
        } else {
          for (const d of [-0.324, 0.324]) {
            const h =
              0.246 + rand(n + (d > 0 ? 4 : 5)) * (z < 0 ? 0.503 : 0.217);
            const w = 0.43 + rand(n + 6) * 0.163;
            const color = [0xefd7b9, 0xeff1e4, 0xe9b79a, 0xcbd5c9][
              Math.floor(rand(n + (d > 0 ? 1 : 2)) * 4)
            ];
            box(b, d, 0.135 + h / 2, -0.036, w, h, 0.548, color, true);
            box(
              b,
              d,
              0.135 + h,
              -0.036,
              w + 0.032,
              0.05,
              0.572,
              n % 3 === 0 ? 0x89a59e : 0xf8e3c7,
              true,
            );
            for (let i = 0; i < (h > 0.4 ? 2 : 1); i++)
              box(
                b,
                d,
                0.235 + i * 0.163,
                0.244,
                w * 0.724,
                0.061,
                0.018,
                0x7397a2,
              );
          }
        }
        for (const sign of [-1, 1]) {
          tree(
            b,
            sign * 0.55,
            0.416 * sign,
            0.404 + 0.17 * rand(n + 3),
            plant,
            city.region === 4 || city.region === 3,
          );
          const walker = person(
            b,
            sign * 0.158,
            0.686,
            (n + sign) % 3 === 0 ? ink : orange,
          );
          walker.scale.setScalar(0.337);
        }
        continue;
      }
      const site = city.sites[index];
      const base = group(still, x, 0.197, z - 0.055);
      const roof = miniature(k, base, site.form, tints[(index + seed) % 4]);
      // Small striped kiosks are invented participants, not actual businesses.
      if (index) {
        const shop = group(still, x + 0.42, 0.189, z + 0.457);
        box(shop, 0, 0.113, 0, 0.465, 0.227, 0.281, 0xc0875f, true);
        for (const d of [-1, 1])
          post(shop, d * 0.193, 0.223, -0.106, 0.019, 0.384, 0x79452e);
        for (let i = -2; i < 3; i++)
          box(
            shop,
            0.103 * i,
            0.405,
            -0.028,
            0.104,
            0.049,
            0.362,
            i % 2 ? ivory : tints[index % 4],
            true,
          ).rotation.x = 0.135;
        const shopper = person(b, -0.411, 0.531, teal);
        shopper.scale.setScalar(0.445);
      }
      const surround = group(live, x, 0.19, z);
      for (const sign of [-1, 1]) {
        box(
          surround,
          0.805 * sign,
          -0.026,
          0,
          0.053,
          0.084,
          1.402,
          0xffc448,
          true,
          true,
        );
        box(
          surround,
          0,
          -0.026,
          0.7 * sign,
          1.612,
          0.084,
          0.047,
          0xffc448,
          true,
          true,
        );
      }
      const proxy = box(
        live,
        x,
        0.165 + roof / 2,
        z,
        1.477,
        roof + 0.2,
        1.216,
        ink,
      );
      proxy.visible = false;
      proxy.userData.index = index;
      structures[index] = { x, z, y: roof + 0.29 };
      tokens[index] = surround;
      spots.push(proxy);
    }
  for (const edge of [-1, 1])
    for (let i = 0; i < 9; i++)
      tree(
        still,
        edge * 4.765,
        (i - 4) * 0.593,
        0.474 + 0.257 * rand(i),
        i % 2 ? plant : 0x629d62,
        i % 4 === 1 && city.region !== 1,
      );
  return { structures, tokens, spots };
}
function traveller(k) {
  const { group, live, ball, post, rod, box, pickShadow } = k;
  const p = group(live);
  const red = 0xe5552b;
  ball(p, 0, 0.249, 0, 0.176, 0.213, 0.176, ivory);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3;
    ball(
      p,
      Math.cos(a) * 0.116,
      0.248,
      Math.sin(a) * 0.116,
      0.071,
      0.196,
      0.071,
      red,
    );
  }
  post(p, 0, 0.056, 0, 0.047, 0.079, red);
  for (const d of [-1, 1])
    rod(p, [d * 0.061, -0.033, 0], [d * 0.062, 0.114, 0], 0.011, ink);
  box(p, 0, -0.067, 0, 0.141, 0.087, 0.135, 0x785032, true);
  return pickShadow(p);
}
export function trailTown(id, k) {
  const { T, camera, canvas, live, ball, group, paint, pickShadow } = k;
  const city = places[id],
    anchors = boardSites(city),
    { structures, tokens, spots } = district(city, anchors, k);
  const route = group(live),
    vehicle = traveller(k),
    probe = new T.Vector3();
  const dots = Array.from({ length: 6 }, () =>
    ball(live, 0, 0, 0, 0.053, 0.053, 0.053, 0xffc14c),
  );
  dots.forEach(pickShadow);
  let last = "",
    arcs = [],
    lastProjection = "";
  const release = () => {
    for (const { mesh } of arcs) mesh.geometry.dispose();
    arcs = [];
    route.clear();
  };
  function build(r) {
    release();
    for (let i = 0; i < 4; i++) {
      const a = structures[r.tour[i]],
        b = structures[r.tour[i + 1]];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const top = Math.max(a.y, b.y, 1.4) + 0.53 + 0.128 * dist;
      const start = new T.Vector3(a.x, a.y, a.z),
        end = new T.Vector3(b.x, b.y, b.z);
      const control = start.clone().lerp(end, 0.5);
      control.y = top;
      control.x += (0.31 * (b.z - a.z)) / dist;
      control.z -= (0.31 * (b.x - a.x)) / dist;
      const curve = new T.QuadraticBezierCurve3(start, control, end);
      const mesh = new T.Mesh(
        new T.TubeGeometry(curve, 32, 0.035, 7, false),
        paint(slate, true),
      );
      route.add(mesh);
      arcs.push({ mesh, curve });
    }
  }
  const update = (_, t, row) => {
    const { tour, progress, selection, onPins } = row;
    if (last !== tour.code) {
      last = tour.code;
      build(tour);
    }
    const { leg, partial } = segment(progress);
    arcs.forEach(({ mesh }, i) => {
      mesh.material = paint(
        i === leg ? 0xf27827 : i < leg ? 0x008675 : 0x667b93,
        true,
      );
    });
    const track = arcs[leg].curve;
    const pos = track.getPointAt(partial);
    vehicle.position.copy(pos);
    vehicle.position.y += 0.183 + 0.035 * Math.sin(t * 2.9);
    vehicle.rotation.z = 0.054 * Math.sin(2.51 * t);
    dots.forEach((m, i) => {
      const d = (t * 0.37 + i / dots.length) % 1;
      m.position.copy(track.getPointAt(d));
    });
    tokens.forEach((m, i) => {
      m.visible = i === selection;
    });
    if (onPins) {
      camera.updateMatrixWorld();
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const signature = [
        w,
        h,
        ...camera.position.toArray(),
        ...camera.quaternion.toArray(),
      ].join(",");
      if (signature !== lastProjection) {
        lastProjection = signature;
        onPins(
          structures.map(({ x, z, y }) => {
            probe.set(x, y, z).project(camera);
            return probe.z < -1 || probe.z > 1
              ? null
              : [((probe.x + 1) * w) / 2, ((1 - probe.y) * h) / 2];
          }),
        );
      }
    }
  };
  update.pick = (ray) =>
    ray.intersectObjects(spots, false)[0]?.object.userData.index ?? null;
  update.dispose = release;
  return update;
}
