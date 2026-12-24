import * as T from "three";
export function boulevard(root) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.2, 600);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  root.append(renderer.domElement);
  const hemi = new T.HemisphereLight(0xfffaff, 0x9aa4b8, 1.8),
    sun = new T.DirectionalLight(0xffebca, 2.35);
  sun.position.set(-35, 52, -23);
  scene.add(hemi, sun);
  const cube = new T.BoxGeometry(),
    orb = new T.IcosahedronGeometry(1, 1);
  const obj = new T.Object3D(),
    color = new T.Color();
  function batch(geometry, n, bright = false) {
    const mesh = new T.InstancedMesh(
      geometry,
      bright
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ roughness: 0.69 }),
      n,
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const buildings = batch(cube, 18000),
    trees = batch(orb, 1300),
    lamps = batch(cube, 7000, true),
    cars = batch(cube, 4900),
    lights = batch(cube, 1400, true),
    heads = batch(orb, 100);
  function box(m, c, x, y, z, w, h, d, angle = 0) {
    const i = m.count++;
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.z = angle;
    obj.updateMatrix();
    m.setMatrixAt(i, obj.matrix);
    m.setColorAt(i, color.set(c));
  }
  function commit(...list) {
    for (const m of list) {
      if (m.count > m.instanceMatrix.count) throw Error("Instance budget");
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  let night = false,
    lanes = 2;
  function build(dark, n) {
    night = dark;
    lanes = n;
    const sky = night ? 0x182747 : 0xaddafa;
    scene.background = new T.Color(sky);
    scene.fog = new T.FogExp2(sky, 0.007);
    hemi.intensity = night ? 0.63 : 1.75;
    sun.intensity = night ? 0.36 : 2.1;
    sun.color.set(night ? 0x77aaff : 0xffebca);
    buildings.count = trees.count = lamps.count = 0;
    const block = (...a) => box(buildings, ...a);
    let seed = 77;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    block(0x749575, 0, -0.45, 42, 450, 0.6, 460);
    block(0x414958, 0, -0.09, 65, 9, 0.18, 348);
    for (const side of [-1, 1]) {
      block(0xb8bec1, side * 7, 0.02, 36, 5, 0.24, 290);
      block(0xffcf54, side * 4.22, 0.015, 36, 0.11, 0.025, 290);
      block(0x818997, side * 4.59, 0.11, 36, 0.16, 0.24, 290);
      for (let z = -100; z < 185; z += 3)
        block(0x929ea6, side * 7, 0.145, z, 4.9, 0.012, 0.036);
      for (let z = -69; z < 185; z += 8) {
        if (z >= -23 && z < 2) continue;
        const u = side * 5.45;
        block(0x866143, u, 1.46, z, 0.36, 2.7, 0.36);
        block(0x829091, u, 0.155, z, 1.35, 0.02, 1.35);
        for (let i = 0; i < 7; i++)
          box(
            trees,
            [0x2a8464, 0x57994d, 0x399562, 0x7ca844][i % 4],
            u + rand() * 1.55 - 0.8,
            3.25 + rand() * 1.9,
            z + rand() * 2 - 1,
            1.2,
            1.48,
            1.32,
          );
      }
      for (let z = -80; z < 186; z += 19) {
        const u = side * 4.83;
        block(0x344456, u, 3, z, 0.11, 6, 0.11);
        block(0x344456, u - side * 0.95, 6, z, 2, 0.11, 0.16);
        box(lamps, 0xffefad, u - side * 1.8, 5.93, z, 0.9, 0.12, 0.36);
      }
      for (let row = 0; row < 2; row++)
        for (let z = -95; z < 200; z += 18) {
          const x = side * (17 + row * 24),
            levels = 2 + Math.floor(rand() * (row ? 17 : 7)),
            h = levels * 3.2;
          block(
            [0xc3c8ce, 0x8ca9bb, 0xe0d1c1, 0xb3bfd4][Math.floor(rand() * 4)],
            x,
            h / 2,
            z,
            14,
            h,
            16,
          );
          block(0xf0efe9, x, h + 0.11, z, 14.3, 0.22, 16.3);
          block(0x91a1ac, x + 2, h + 1, z, 6, 2, 6);
          for (let f = 0; f < levels; f++) {
            const y = 1.7 + f * 3.2;
            for (let l = 0; l < 5; l++) {
              const lit = night && rand() < 0.36;
              box(
                lit ? lamps : buildings,
                lit ? 0xffd489 : 0x305173,
                x - side * 7.02,
                y,
                z - 6 + l * 3,
                0.12,
                1.75,
                2.42,
              );
              box(
                lit ? lamps : buildings,
                lit ? 0xffe8bc : 0x456684,
                x - 5 + l * 2.5,
                y,
                z - 8.02,
                2,
                1.75,
                0.12,
              );
            }
          }
          if (!row) {
            block(0x233952, side * 9.84, 1.64, z, 0.4, 3.1, 14);
            box(
              lamps,
              [0xe15332, 0x098377, 0xfbb449, 0x326fc5][Math.floor(rand() * 4)],
              side * 9.26,
              3,
              z,
              1.6,
              0.43,
              15,
            );
            for (let k = 0; k < 6; k++)
              block(
                0x101f34,
                side * 9.59,
                1.4,
                z - 6 + k * 2.4,
                0.3,
                2.8,
                0.12,
              );
          }
        }
    }
    if (lanes === 2)
      for (let z = -95; z < 182; z += 6) {
        if (z < -12 || z > 1) block(0xffffff, 0, 0.018, z, 0.13, 0.02, 3);
      }
    for (let i = -5; i <= 5; i++)
      block(0xfaf8ef, i * 0.74, 0.02, -7.5, 0.43, 0.04, 4.5);
    block(0xfafafa, 0, 0.02, 0, 8.25, 0.04, 0.45);
    for (let z = 14; z < 175; z += 32)
      for (let i = 0; i < lanes; i++) {
        const x = lanes === 1 ? 0 : i ? 2 : -2;
        block(0xffffff, x, 0.015, z, 0.25, 0.02, 3);
        for (let j = 0; j < 5; j++)
          block(
            0xffffff,
            x,
            0.015,
            z - 2 + j * 0.22,
            0.17 + j * 0.3,
            0.02,
            0.24,
          );
      }
    block(0x243346, -4.7, 3.4, -11, 0.23, 6.8, 0.23);
    block(0x243346, -0.4, 6.7, -11, 8.8, 0.2, 0.22);
    for (const x of [-2, 2]) block(0x182331, x, 6.2, -11, 2, 0.78, 0.42);
    commit(buildings, trees, lamps);
  }
  function vehicle(q, focus) {
    const x = lanes === 1 ? 0 : q.lane ? 2 : -2,
      z = -q.s + (q.bus ? 5.5 : 2.3),
      bus = q.bus,
      L = bus ? 11 : 4.6,
      W = bus ? 2.48 : 1.91;
    const paint = focus ? 0x00ffd1 : bus
      ? 0x087dda
      : [0xefece3, 0xffa62c, 0xe5eff3, 0x283951, 0xce4940, 0xd8dce1, 0x30aa98][
          q.id % 7
        ];
    function part(c, u, y, v, w, h, d, m = cars) {
      box(m, c, x + u, y, z + v, w, h, d);
    }
    if (focus) {
      part(0x00ffd1, 0, 1.69, 0, 1.38, 0.12, 1.8, lights);
      for (const side of [-1, 1])
        part(0x00ffd1, side * 1.1, 0.1, 0, 0.09, 0.07, L, lights);
    }
    part(0x202736, 0, 0.07, 0.08, W + 0.32, 0.035, L + 0.24);
    part(paint, 0, bus ? 1.55 : 0.68, 0, W, bus ? 2.56 : 0.78, L);
    part(
      0x18354b,
      0,
      bus ? 1.96 : 1.27,
      bus ? 0 : 0.23,
      W - 0.14,
      bus ? 1.23 : 0.69,
      bus ? 11.04 : 2.73,
    );
    part(
      paint,
      0,
      bus ? 2.87 : 1.64,
      bus ? 0 : 0.24,
      W - 0.19,
      0.14,
      bus ? 11 : 2.38,
    );
    if (bus) {
      part(0xf3f7ff, 0, 3.12, 0.5, 1.65, 0.4, 4);
      for (const side of [-1, 1]) {
        part(0x17324c, side * 1.248, 2, 0, 0.08, 1, 10.6);
        for (let k = -4; k <= 4; k += 2)
          part(0x678795, side * 1.3, 2, k, 0.06, 1, 0.1);
        part(0xffdc66, side * 1.25, 1, 0, 0.05, 0.15, 10.9);
      }
    }
    part(0x202533, 0, 0.39, -L / 2, 0.87, 0.24, 0.07);
    part(0xecebd9, 0, 0.49, L / 2, 0.58, 0.19, 0.07);
    part(0xb9c5c7, 0, 0.34, L / 2, W * 0.94, 0.1, 0.08);
    part(0x183246, 0, 0.88, -L / 2, W * 0.55, 0.1, 0.08);
    for (const sign of [-1, 1]) {
      part(paint, sign * (W / 2 + 0.08), 1.1, -0.77, 0.2, 0.15, 0.24);
      for (const e of [-1, 1])
        part(
          0x101624,
          (sign * W) / 2,
          0.37,
          e * (bus ? 3.6 : 1.42),
          0.2,
          0.69,
          0.76,
        );
      part(0xffface, 0.34 * W * sign, 0.7, -L / 2, 0.46, 0.18, 0.08, lights);
      part(
        q.v < 0.5 ? 0xff1839 : 0x982b32,
        0.34 * W * sign,
        0.8,
        L / 2,
        0.45,
        0.22,
        0.08,
        lights,
      );
    }
  }
  function walker(x, z, t, id) {
    const col = [0xff9042, 0x3c91dd, 0xffda51, 0x8c69bc, 0x21b399][id % 5];
    box(heads, 0xe8ad85, x, 1.65, z, 0.18, 0.22, 0.19);
    box(heads, 0x24263a, x, 1.76, z, 0.19, 0.14, 0.2);
    box(cars, col, x, 1.13, z, 0.43, 0.65, 0.32);
    for (const sign of [-1, 1]) {
      const swing = Math.sin(t * 7 + id) * sign;
      box(
        cars,
        0x263453,
        x + 0.14 * swing,
        0.47,
        z + sign * 0.1,
        0.16,
        0.76,
        0.16,
        swing * 0.47,
      );
      box(
        cars,
        col,
        x - 0.11 * swing,
        1.1,
        z + sign * 0.24,
        0.13,
        0.58,
        0.16,
        -swing * 0.46,
      );
    }
  }
  function render(pair, t, phase, cam, flight) {
    const w = root.clientWidth,
      h = root.clientHeight;
    if (
      renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false);

    renderer.setScissorTest(true);
    const width = w * (1 - (flight?.split ?? 1) / 2);
    camera.aspect = width / h;
    camera.updateProjectionMatrix();
    pair.forEach((state, i) => {
      if (i && width === w) return;
      cars.count = lights.count = heads.count = 0;
      for (const q of state.cars) vehicle(q, state.me && q.id === state.target);
      for (const x of [-2, 2])
        for (const side of [-1, 1])
          for (let j = -1; j <= 1; j++) {
            const on = phase.red ? j === -1 : j === 1;
            box(
              lights,
              on ? (phase.red ? 0xff2127 : 0x2eff9d) : 0x252f39,
              x + j * 0.59,
              6.2,
              -11 + side * 0.23,
              0.38,
              0.38,
              0.1,
            );
          }
      const r = phase.phase - phase.green;
      for (let id = 0; id < 12; id++) {
        const rel = r - 8 - id * 0.76,
          u = Math.min(1, Math.max(0, rel / 9.2));
        const direction = id % 2 ? 1 : -1;
        if (r > 1 + id * 0.45 && rel < 11.8)
          walker(
            (u - 0.5) * 11.6 * direction,
            -6 - (id % 6) * 0.59,
            u > 0 && u < 1 ? t : 0,
            id,
          );
      }
      commit(cars, lights, heads);
      scene.fog.density = 0.007;
      const factor = Math.max(1, (h * 1.7) / w);
      if (cam === "air") {
        scene.fog.density = 0.002;
        camera.position.set(6, 180 * factor, 45);
        camera.lookAt(0, 0, 79);
      } else if (cam === "driver" || cam === "one") {
        const q = state.cars.find((q) => q.id === state.target);
        const z = q ? -q.s + 3 : state.past ? -55 : 170;
        const x = q && lanes === 2 ? (q.lane ? 2 : -2) : 0;
        camera.position.set(state.me ? x : 1.1, 4.6, z + (state.me ? 12 : 9));
        camera.lookAt(state.me ? x : 0, 1, z - (state.me ? 4 : 11));
        if (state.me && !q) {
          camera.position.set(5, 16, state.past ? -103 : 194);
          camera.lookAt(0, 0, state.past ? -61 : 157);
        }
      } else {
        camera.position.set(-7, 8.3 * factor, -21);
        camera.lookAt(0, 1, 1);
      }
      if (flight && !i) {
        const car = state.cars.find(c => c.id === state.target);
        if (car) {
          const k = 1-flight.drop;
          const x = lanes === 2 ? (car.lane ? 2 : -2) : 0;
          const z = -car.s+3;
          camera.position.set(x,4.6+208*k*k,z+12+52*k*k);
          camera.lookAt(x,1,z-4*flight.drop);
          scene.fog.density = .007-.005*k;
        }
      }
      renderer.setViewport(i * width, 0, width, h);
      renderer.setScissor(i * width, 0, width, h);
      renderer.render(scene, camera);
    });
    renderer.setScissorTest(false);
  }
  return { render, build };
}
