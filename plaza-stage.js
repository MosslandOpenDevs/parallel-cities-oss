// The public weather series drives the rain and the decisions. The square
// and its team are game pieces. The skyline is an illustrative backdrop.
import { outcomeAt } from "./plaza-model.js";
const colors = [0x259795, 0xe27d40, 0x6274cc];
const ink = 0x214159,
  oak = 0xaf6536,
  cream = 0xfff1ce,
  tan = 0xebae65;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const centre = (i) => [((i % 5) - 2) * 1.65, i < 5 ? -0.47 : 1.53];

function scenery(id, k) {
  const { box, still, post, ball, tree, rod, skyline, house, group } = k;
  const seed = Array.from(id).reduce((n, c) => n + c.charCodeAt(0), 0);
  const palm = [
    "singapore",
    "lima",
    "dubai",
    "mumbai",
    "jakarta",
    "bangkok",
    "hongkong",
    "lagos",
    "rio",
    "cairo",
    "saopaulo",
  ].includes(id);
  box(still, 0, -0.27, 0, 10, 0.49, 5.78, 0x81a6a6, true);
  box(still, 0, -0.04, 0, 10.01, 0.18, 5.78, 0xdfd6be, true);
  box(still, 0, 0.048, -1.96, 9.97, 0.075, 1.7, 0xb5d1ba);
  box(still, 0, 0.063, 0.5, 8.5, 0.039, 0.79, 0xc6b89f);
  for (let i = 0; i < 22; i++)
    box(
      still,
      (i - 10.5) * 0.38,
      0.086,
      0.5,
      0.358,
      0.02,
      0.7,
      i % 2 ? 0xe2d6b6 : 0xf2e4cc,
    );
  for (let i = 0; i < 10; i++) {
    const [x, z] = centre(i);
    box(still, x, 0.079, z, 1.47, 0.063, 1.12, 0xb1a58f, true);
    box(still, x, 0.113, z, 1.399, 0.043, 1.047, 0xffefcf, true);
    for (const d of [-1, 1]) {
      box(still, x + d * 0.62, 0.148, z + 0.42, 0.07, 0.024, 0.16, oak);
      box(still, x + d * 0.62, 0.148, z - 0.42, 0.07, 0.024, 0.16, oak);
    }
  }
  const palette = [0xf2ad75, 0xadc5c7, 0xeaca97, 0xd7a28b, 0x78a6af, 0xfbf1da];
  for (let i = 0; i < 7; i++) {
    const height = 0.79 + ((i * 13 + seed) % 9) * 0.135;
    house(
      still,
      -4.39 + i * 0.9,
      -2.32,
      0.79,
      height,
      0.733,
      palette[(i + seed) % 6],
      (i + seed) % 3,
    );
  }
  // Keep the landmarks free of the front row and of the tower controls.
  const silhouette = group(still, -0.3, 0, -0.27);
  silhouette.scale.setScalar(0.9);
  skyline(id, silhouette);
  for (const i of [-4.52, -2.37, -0.2, 1.04, 4.4]) {
    tree(
      still,
      i,
      -1.36,
      1.1 + Math.abs(i) * 0.07,
      i > 0 ? 0x5aaf85 : 0x459575,
      palm,
    );
  }
  for (const x of [-4.53, 4.53]) {
    box(still, x, 0.179, -0.6, 0.71, 0.26, 0.83, oak, true);
    box(still, x, 0.344, -0.6, 0.69, 0.13, 0.81, 0x4c9c74, true);
    post(still, x, 0.944, 1.49, 0.048, 1.78, ink, 1, 9);
    ball(still, x, 1.893, 1.49, 0.147, 0.179, 0.147, cream);
    box(
      still,
      x,
      1.273,
      1.49,
      0.355,
      0.502,
      0.077,
      x < 0 ? colors[1] : colors[2],
      true,
    );
    for (const y of [1.18, 1.27, 1.36])
      box(still, x, y, 1.535, 0.165, 0.032, 0.018, cream);
  }
  for (let j = 0; j < 2; j++) {
    const start = j === 0 ? -4.5 : 0,
      end = start + 4.5;
    post(still, start, 0.86, -1.24, 0.027, 1.58, ink, 1, 8);
    for (let i = 0; i < 10; i++) {
      const x = start + ((end - start) * i) / 10;
      const y = 1.6 - 0.34 * Math.sin((Math.PI * i) / 10);
      rod(
        still,
        [x, y, -1.24],
        [x + 0.45, 1.6 - 0.34 * Math.sin((Math.PI * (i + 1)) / 10), -1.24],
        0.01,
        ink,
      );
      post(
        still,
        x,
        y - 0.087,
        -1.24,
        0.076,
        0.165,
        [0xef794f, 0xffce58, 0x398e89, 0xeff7ea][i % 4],
        0.08,
        3,
      );
    }
  }
  post(still, 4.5, 0.86, -1.24, 0.027, 1.58, ink, 1, 8);
  // A striped cart, two planters and a paved route on the south side.
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? -4.24 + i * 0.54 : 3.7 + (i - 2) * 0.54;
    post(still, x, 0.25, 2.34, 0.218, 0.27, 0xc0794b, 1.18, 12);
    for (let j = -1; j <= 1; j++)
      ball(
        still,
        x + j * 0.122,
        0.45 + (j === 0 ? 0.095 : 0),
        2.34,
        0.128,
        0.162,
        0.127,
        j === 0 ? 0x409667 : 0x74b471,
      );
  }
  for (let i = 0; i < 15; i++)
    box(
      still,
      (i - 7) * 0.435,
      0.072,
      2.53,
      0.418,
      0.062,
      0.39,
      i % 2 ? 0xc1cfcb : 0xc5cfbc,
    );
}

// One instanced batch per shape. Changing a tile does not allocate geometry
// or recreate the orbit camera. The hit table maps visible pieces to stalls.
function tiles(k) {
  const { box, post, ball, T, live, group, paint } = k;
  const board = group(live);
  const source = new T.Group(),
    bins = new Map(),
    parts = [];
  const pickers = [];
  const palette = [0x31977a, 0x338e98, 0x26997b, 0x419b82, 0x32908e];
  function sample(index, kind, builder) {
    const m = group(source, ...[centre(index)[0], 0.14, centre(index)[1]]);
    builder(m);
    m.updateMatrixWorld(true);
    m.traverse((n) => {
      if (!n.isMesh) return;
      const id = n.geometry.uuid + (n.material.isMeshBasicMaterial ? "1" : "0");
      if (!bins.has(id)) bins.set(id, { prototype: n, pieces: [] });
      bins.get(id).pieces.push({
        index,
        kind,
        matrix: n.matrixWorld.clone(),
        color: n.material.color,
      });
    });
  }
  for (let i = 0; i < 10; i++) {
    sample(i, "foot", (m) => box(m, 0, 0.01, 0, 1.41, 0.02, 1.07, 0xf5e9cb));
    sample(i, "crate", (m) => {
      for (const side of [-1, 1]) {
        const x = side * 0.272;
        box(m, x, 0.192, 0, 0.509, 0.385, 0.532, tan, true);
        for (const z of [-0.188, 0.188])
          box(m, x, 0.195, z, 0.518, 0.398, 0.054, 0x9d593c);
        for (const y of [0.121, 0.266])
          box(m, x, y, 0.268, 0.474, 0.021, 0.012, oak);
      }
      box(m, 0, 0.393, 0, 0.996, 0.081, 0.14, cream);
    });
    sample(i, "built", (m) => {
      box(m, 0, 0.051, 0, 1.29, 0.095, 0.891, oak, true);
      box(m, 0, 0.249, 0.142, 1.18, 0.319, 0.421, 0xe6b469);
      for (const x of [-0.509, 0.509]) {
        for (const z of [-0.324, 0.285])
          post(m, x, 0.541, z, 0.035, 1.025, 0x965736, 1, 7);
      }
      box(m, 0, 0.431, 0.16, 1.316, 0.103, 0.49, cream, true);
      box(m, 0, 0.992, -0.04, 1.27, 0.099, 0.126, oak);
      for (const x of [-0.51, 0.51])
        box(m, x, 0.97, -0.008, 0.086, 0.11, 0.937, oak);
    });
    for (const kind of ["open", "covered", "closed"])
      sample(i, kind, (m) => {
        const color =
          kind === "closed"
            ? 0xa56a55
            : kind === "covered"
              ? 0x4377b3
              : palette[i % 5];
        // Roof ridge, awning panels and a valance, with a blue extra rain fly.
        for (let j = -3; j <= 3; j++) {
          const tone = j % 2 === 0 || kind === "closed" ? color : cream;
          const x = j * 0.19;
          for (const d of [-1, 1]) {
            const slab = box(
              m,
              x,
              1.058,
              d * 0.258 - 0.025,
              0.191,
              0.064,
              0.61,
              tone,
            );
            slab.rotation.x = d * 0.383;
          }
          box(m, x, 0.887, 0.508, 0.19, 0.117, 0.057, tone);
        }
        box(m, 0, 1.18, -0.025, 1.346, 0.081, 0.079, color, true);
        if (kind === "covered") {
          box(m, 0, 0.693, -0.32, 1.19, 0.426, 0.037, 0x698caf);
          box(m, 0, 1.274, 0, 0.142, 0.125, 0.136, 0x3c74c7);
        }
        if (kind === "closed") {
          box(m, 0, 0.548, 0.341, 1.18, 0.627, 0.045, 0x8a7365);
          for (const d of [-1, 1])
            box(m, 0, 0.526, 0.386, 0.482, 0.082, 0.052, 0xffb049).rotation.z =
              d * 0.732;
        } else {
          const produce = [0xf0783d, 0x83b338, 0xc54b55, 0x8851a8, 0xeeb733];
          for (let j = 0; j < 5; j++)
            ball(
              m,
              (j - 2) * 0.202,
              0.555,
              0.233,
              0.104,
              0.098,
              0.107,
              produce[(i + Math.floor(j * 0.6)) % 5],
            );
          box(m, 0, 0.273, 0.368, 0.624, 0.137, 0.053, color, true);
          for (let j = -2; j < 3; j++)
            box(m, j * 0.092, 0.275, 0.398, 0.053, 0.043, 0.011, cream);
        }
      });
  }
  source.clear();
  for (const { prototype: m, pieces } of bins.values()) {
    const lit = m.material.isMeshBasicMaterial === true;
    const inst = new T.InstancedMesh(
      m.geometry,
      paint(0xffffff, lit),
      pieces.length,
    );
    inst.frustumCulled = false;
    inst.castShadow = false;
    inst.receiveShadow = !lit;
    board.add(inst);
    pickers.push(inst);
    parts.push({ inst, pieces });
  }
  const ring = group(live);
  for (const dir of [-1, 1]) {
    box(ring, 0, 0.169, 0.562 * dir, 1.52, 0.033, 0.043, 0xfb9c27, false, true);
    box(ring, 0.74 * dir, 0.169, 0, 0.043, 0.033, 1.146, 0xfb9c27, false, true);
  }
  let showing = "";
  function draw(states, index) {
    ring.visible = index >= 0;
    if (index >= 0) {
      const [x, z] = centre(index);
      ring.position.set(x, 0, z);
    }
    const key = states.join(":");
    if (key === showing) return;
    showing = key;
    for (const { inst, pieces } of parts) {
      let total = 0;
      const ids = [];
      for (const piece of pieces) {
        const state = states[piece.index];
        const visible =
          piece.kind === "foot" ||
          piece.kind === state ||
          (piece.kind === "built" &&
            ["open", "covered", "closed"].includes(state));
        if (!visible) continue;
        inst.setMatrixAt(total, piece.matrix);
        inst.setColorAt(total, piece.color);
        ids.push(piece.index);
        total++;
      }
      inst.count = total;
      inst.visible = total > 0;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      if (total) inst.computeBoundingSphere();
      inst.userData.indices = ids;
    }
  }
  draw.pick = (ray) => {
    const hit = ray.intersectObjects(
      pickers.filter((p) => p.visible),
      false,
    )[0];
    return hit ? hit.object.userData.indices[hit.instanceId] : null;
  };
  draw.dispose = () => pickers.forEach((p) => p.dispose());
  return draw;
}

function assistants(k) {
  const { box, ball, post, live, group, pickShadow, T } = k;
  const people = colors.map((tint, i) => {
    const n = group(live),
      body = group(n);
    post(body, 0, 0.323, 0, 0.137, 0.266, tint, 0.847, 12);
    ball(body, 0, 0.562, 0, 0.117, 0.133, 0.108, 0xf0b483);
    post(body, 0, 0.654, -0.014, 0.142, 0.091, tint, 0.844, 14);
    box(body, 0, 0.617, 0.11, 0.245, 0.035, 0.116, tint, true);
    const limbs = [-1, 1].map((d) => {
      const leg = group(body, d * 0.067, 0.242, 0),
        arm = group(body, d * 0.131, 0.41, 0);
      box(leg, 0, -0.099, 0, 0.083, 0.184, 0.097, ink, true);
      box(leg, 0, -0.188, 0.023, 0.084, 0.074, 0.14, 0x29404d, true);
      post(arm, 0, -0.092, 0, 0.036, 0.172, cream, 0.96, 9);
      ball(arm, 0, -0.19, 0, 0.045, 0.05, 0.046, 0xf0b483);
      return { leg, arm, d };
    });
    const job = group(n, 0, 0.278, 0.247);
    if (i === 0) {
      box(job, 0, 0, 0, 0.342, 0.253, 0.253, tan, true);
      box(job, 0, 0.002, 0, 0.061, 0.256, 0.259, oak);
    } else if (i === 1) {
      box(job, 0, 0, 0, 0.5, 0.074, 0.087, oak);
      box(job, 0, 0.076, 0, 0.409, 0.076, 0.089, tan);
    } else {
      box(job, 0, 0, 0, 0.235, 0.192, 0.047, 0x728cb8, true);
      box(job, 0, 0, 0.047, 0.145, 0.103, 0.025, cream);
    }
    pickShadow(n);
    return { n, body, limbs, job, i };
  });
  const up = new T.Object3D();
  const rain = new T.InstancedMesh(
    k.geo("plaza-rain", () => new T.BoxGeometry()),
    k.paint(0x69adc9, true),
    100,
  );
  rain.frustumCulled = false;
  live.add(rain);
  const update = (frame, t, progress, playing) => {
    const n =
      frame.rain < 0.01 ? 0 : Math.min(100, Math.ceil(12 + 32 * frame.rain));
    rain.count = n;
    rain.visible = n > 0;
    for (let i = 0; i < n; i++) {
      const p = (i * 0.61803 + t * 1.38) % 1;
      up.position.set(
        -4.86 + 9.43 * (((i * 11) % 67) / 67) + 0.255 * p,
        3.62 - 3.48 * p,
        -2.1 + 4.57 * (((i * 25) % 83) / 83),
      );
      up.scale.set(0.013, 0.117, 0.013);
      up.rotation.z = 0.092;
      up.updateMatrix();
      rain.setMatrixAt(i, up.matrix);
    }
    rain.instanceMatrix.needsUpdate = true;
    for (const { n: mesh, body, limbs, job, i } of people) {
      const task = frame.actions.find((a) => a.crew === i);
      const target = task ? centre(task.slot) : [(i - 1) * 1.41, 2.12];
      const finish = [0.2, 0.5, 0.83][i];
      const f = playing ? smooth((progress - finish + 0.25) / 0.23) : 1;
      const prevX = (i - 1) * 2.39;
      const x = prevX + (target[0] - prevX) * f;
      const z = 2.415 + (target[1] + 0.721 - 2.415) * f;
      const walk = task && f > 0 && f < 1;
      const wave = walk ? Math.sin(t * 13 + i) * 0.515 : 0;
      mesh.position.set(x, 0.139 + 0.014 * Math.abs(wave), z);
      mesh.rotation.y = walk
        ? Math.atan2(target[0] - prevX, target[1] - 1.694)
        : task
          ? Math.PI + 0.143
          : 0;
      body.position.y = task ? Math.cos(t * 2.42 + i) * 0.009 : 0;
      job.visible = !!task && (!playing || progress < finish);
      for (const { leg, arm, d } of limbs) {
        leg.rotation.x = wave * d;
        arm.rotation.x = task ? -1.033 + 0.202 * Math.sin(t * 5.2 + i) : 0;
      }
    }
  };
  update.dispose = () => rain.dispose();
  return update;
}
export function marketSquare(id, k) {
  scenery(id, k);
  const paint = tiles(k),
    work = assistants(k);
  function update(w, t, row) {
    const { run, turn, part, selected, playing } = row;
    paint(outcomeAt(run, turn, part), selected);
    work(w, t, part, playing);
  }
  update.pick = paint.pick;
  update.dispose = () => {
    paint.dispose();
    work.dispose();
  };
  return update;
}
