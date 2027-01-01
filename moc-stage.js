import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const { PI, sin, cos } = Math;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const unit = (n) => clamp(n, 0, 1);
const ease = (t) => {
  const u = unit(t);
  return u * u * (3 - 2 * u);
};
const ink = 0x192e42,
  slate = 0x45627a,
  silver = 0xa3bfd0,
  white = 0xfafcff,
  mint = 0x13bfa3,
  violet = 0x7766e1,
  orange = 0xffac44,
  gold = 0xffc247,
  light = 0x9dece1,
  blush = 0xe2573b;

// All geometry is local. The camera orbits an actual 3D assembly with depth testing.
export function mountStage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.1, 100);
  const floor = new T.Group();
  scene.add(floor);
  const materials = new Map(),
    geometry = new Map();
  const baseMat = (color, lit = false) => {
    const key = color + (lit ? "-lit" : "");
    if (!materials.has(key))
      materials.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({
              color,
              roughness: 0.62,
              metalness: 0.055,
            }),
      );
    return materials.get(key);
  };
  const geo = (key, create) => {
    if (!geometry.has(key)) geometry.set(key, create());
    return geometry.get(key);
  };
  const node = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const mesh = (parent, g, c, x, y, z, lit = false) => {
    const part = new T.Mesh(g, typeof c === "object" ? c : baseMat(c, lit));
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  };
  const box = (p, x, y, z, w, h, d, c, r = 0, lit = false) => {
    const g = r
      ? geo([w, h, d, r].join("/"), () => new RoundedBoxGeometry(w, h, d, 2, r))
      : geo("box", () => new T.BoxGeometry(1, 1, 1));
    const m = mesh(p, g, c, x, y, z, lit);
    if (!r) m.scale.set(w, h, d);
    return m;
  };
  const disc = (p, x, y, z, rad, h, c, lit = false) => {
    const m = mesh(
      p,
      geo("disc", () => new T.CylinderGeometry(1, 1, 1, 32)),
      c,
      x,
      y,
      z,
      lit,
    );
    m.scale.set(rad, h, rad);
    return m;
  };
  const ball = (p, x, y, z, rad, c, lit = false) => {
    const m = mesh(
      p,
      geo("round", () => new T.SphereGeometry(1, 18, 12)),
      c,
      x,
      y,
      z,
      lit,
    );
    m.scale.setScalar(rad);
    return m;
  };
  const pipe = (p, points, r, c) => {
    const curve = new T.CatmullRomCurve3(
      points.map((v) => new T.Vector3(...v)),
    );
    return mesh(
      p,
      geo(
        "tube" + points.join() + r,
        () => new T.TubeGeometry(curve, 36, r, 9, false),
      ),
      c,
      0,
      0,
      0,
    );
  };
  const ring = (p, x, y, z, r, w, c, lit = false) => {
    const a = mesh(
      p,
      geo("ring" + [r, w], () => new T.TorusGeometry(r, w, 8, 48)),
      c,
      x,
      y,
      z,
      lit,
    );
    a.rotation.x = -PI / 2;
    return a;
  };
  const shade = document.createElement("canvas");
  shade.width = shade.height = 128;
  const paint = shade.getContext("2d"),
    gradient = paint.createRadialGradient(64, 64, 2, 64, 64, 64);
  gradient.addColorStop(0, "rgba(12,35,53,.42)");
  gradient.addColorStop(0.45, "rgba(19,41,68,.25)");
  gradient.addColorStop(1, "rgba(18,53,70,0)");
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(shade);
  const sm = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const shadow = (p, x, z, w, d, y = 0.02) => {
    const m = mesh(
      p,
      geo("shadow", () => new T.PlaneGeometry(1, 1)),
      sm,
      x,
      y,
      z,
    );
    m.rotation.x = -PI / 2;
    m.scale.set(w, d, 1);
    return m;
  };
  // Instance repeated primitives within static subassemblies. Keep motion parts separate.
  function batch(parent) {
    const groups = new Map();
    for (const o of [...parent.children]) {
      if (
        !o.isMesh ||
        o.material.transparent ||
        o.children.length ||
        o.userData.move
      )
        continue;
      const key = o.geometry.id + "-" + o.material.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    }
    for (const list of groups.values()) {
      if (list.length < 3) continue;
      const im = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      );
      list.forEach((item, i) => {
        item.updateMatrix();
        im.setMatrixAt(i, item.matrix);
        parent.remove(item);
      });
      im.computeBoundingSphere();
      parent.add(im);
    }
  }
  const ambient = new T.HemisphereLight(0xfffbf5, 0xc8def5, 1.78);
  const key = new T.DirectionalLight(0xfff5df, 2.18);
  key.position.set(-4, 8, 3.8);
  const fill = new T.DirectionalLight(0xbcd2ff, 1.0);
  fill.position.set(2, 5, -3);
  scene.add(ambient, key, fill);
  const platform = box(floor, 0, -0.2, 0, 11.55, 0.36, 5.25, 0xc7d9e4, 0.14);
  box(floor, 0, -0.395, 0, 11.04, 0.1, 4.92, 0x8ca8bc, 0.045);
  box(floor, 0, -0.462, 0, 10.58, 0.05, 4.78, 0x536b85, 0.02);
  shadow(floor, 0, 0, 15.2, 7, -0.49);
  const grid = node(floor);
  for (let n = -10; n <= 10; n++)
    box(grid, n * 0.52, -0.016, 0, 0.012, 0.006, 4.76, 0xafc7d8);
  for (let n = -4; n <= 4; n++)
    box(grid, 0, -0.015, n * 0.52, 11.2, 0.006, 0.012, 0xafc7d8);
  for (let n = -11; n <= 11; n++)
    box(
      grid,
      n * 0.46,
      -0.182,
      2.636,
      0.22,
      0.028,
      0.018,
      n % 3 === 0 ? 0x89b6c6 : 0xa9c5d5,
    );
  batch(grid);
  function base(p, x, c) {
    shadow(p, x, 0.23, 3.8, 3.8);
    disc(p, x, 0.093, 0.18, 1.4, 0.18, ink);
    disc(p, x, 0.202, 0.18, 1.31, 0.095, 0xe6f1f5);
    ring(p, x, 0.215, 0.18, 1.32, 0.032, c, true);
    for (let n = 0; n < 14; n++) {
      const a = (n / 14) * 2 * PI;
      box(
        p,
        x + 1.21 * sin(a),
        0.256,
        0.18 + 1.21 * cos(a),
        0.034,
        0.016,
        0.115,
        slate,
      ).rotation.y = a;
    }
  }
  function agent(p, x, color, isBuyer) {
    base(p, x, color);
    const bot = node(p, x, 0.255, 0.18);
    bot.rotation.y = isBuyer ? 0.34 : -0.34;
    box(bot, 0, 0.31, 0, 1.58, 0.54, 1.25, ink, 0.13);
    box(bot, 0, 0.31, 0.12, 1.65, 0.38, 1.19, white, 0.09);
    for (let i = -1; i <= 1; i++)
      box(bot, i * 0.35, 0.295, 0.726, 0.22, 0.09, 0.028, color, 0.014, true);
    disc(bot, 0, 0.62, 0, 0.48, 0.17, slate);
    const head = node(bot, 0, 1.26, 0);
    box(head, 0, 0.02, 0, 1.83, 1.26, 1.32, white, 0.24);
    box(head, 0, 0.02, 0.47, 1.67, 1.09, 0.46, ink, 0.22);
    box(head, 0, 0.02, 0.685, 1.3, 0.69, 0.055, 0x0b2130, 0.027);
    for (let k of [-1, 1]) {
      disc(head, 0.931 * k, 0, -0.07, 0.31, 0.16, color).rotation.z = PI / 2;
      disc(head, 0.99 * k, 0, -0.07, 0.18, 0.08, ink).rotation.z = PI / 2;
      box(
        head,
        k * 0.25,
        0.045,
        0.73,
        0.16,
        0.357,
        0.051,
        isBuyer ? 0x69ffdf : 0xc2aeff,
        0.025,
        true,
      );
    }
    box(head, 0, -0.251, 0.716, 0.22, 0.053, 0.039, 0xb7e4ef, 0.013, true);
    box(head, 0, 0.651, 0, 0.66, 0.058, 0.3, color, 0.026);
    disc(head, 0, 0.805, 0, 0.033, 0.28, slate);
    ball(head, 0, 0.962, 0, 0.105, color, true);
    if (!isBuyer) {
      for (let i = 0; i < 3; i++)
        box(
          bot,
          -0.87,
          0.78 + i * 0.144,
          0.56,
          0.36,
          0.065,
          0.32,
          violet,
          0.022,
        );
    }
    batch(head);
    batch(bot);
    return head;
  }
  function tree(p, x, z, r) {
    shadow(p, x, z, r * 3.4, r * 2.9);
    disc(p, x, 0.29, z, 0.061, 0.52, 0x9b7050);
    ball(p, x, 0.45 + r * 0.58, z, r, 0x379883).scale.y = r * 1.25;
    ball(p, x - 0.05, 0.53 + r * 0.64, z + 0.014, r * 0.83, 0x67bf9a).scale.y =
      r * 1.18;
  }
  const district = node(floor);
  function skyline() {
    const strip = node(district);
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.75;
      if (Math.abs(x) < 1.6) continue;
      const h = 0.64 + Math.abs(Math.sin(i * 4.7)) * 1.05;
      box(
        strip,
        x,
        h * 0.5,
        -1.973,
        0.57,
        h,
        0.67,
        i % 2 ? 0xb6ccdc : 0xe0ecf5,
        0.025,
      );
      box(strip, x, h + 0.012, -1.973, 0.6, 0.055, 0.71, white);
      box(strip, x - 0.07, h + 0.107, -1.99, 0.17, 0.15, 0.28, 0xa0becf);
      for (let j = 0; j < 5 && 0.23 + j * 0.28 < h - 0.12; j++)
        for (let n = -1; n < 2; n++)
          box(
            strip,
            x + n * 0.164,
            0.23 + j * 0.28,
            -1.627,
            0.105,
            0.118,
            0.027,
            (i + j + n) % 4 ? 0x779aae : 0xffcc7a,
          );
    }
    for (const [x, z, r] of [
      [-5.12, -0.53, 0.44],
      [5.17, 0.42, 0.37],
      [4.96, -0.54, 0.44],
      [-4.99, 1.09, 0.31],
      [4.94, 1.34, 0.33],
      [-1.64, -1.43, 0.23],
      [1.56, -1.68, 0.3],
    ])
      tree(strip, x, z, r);
    const bowl = node(strip, 0, 0.04, -1.73);
    bowl.scale.z = 0.61;
    disc(bowl, 0, 0.225, 0, 1.21, 0.41, 0x7e9caf);
    disc(bowl, 0, 0.436, 0, 1.13, 0.03, 0x58b68b);
    ring(bowl, 0, 0.432, 0, 1.08, 0.119, white);
    ring(bowl, 0, 0.464, 0, 0.3, 0.018, white);
    box(bowl, 0, 0.46, 0, 0.02, 0.016, 1.92, white);
    for (let i = 0; i < 26; i++) {
      const a = (i * PI) / 13;
      box(
        bowl,
        sin(a) * 1.205,
        0.21,
        cos(a) * 1.205,
        0.089,
        0.44,
        0.044,
        0xdce6ef,
      ).rotation.y = a;
    }
    for (const i of [-1, 1]) {
      disc(strip, i * 0.97, 0.446, -2.045, 0.028, 0.87, ink);
      box(strip, i * 0.97, 0.899, -2.05, 0.451, 0.23, 0.075, silver, 0.018);
      for (let n = -1; n <= 1; n++)
        box(
          strip,
          i * 0.97 + 0.124 * n,
          0.912,
          -2.004,
          0.07,
          0.094,
          0.014,
          0xffdc9d,
          true,
        );
    }
    batch(strip);
    batch(bowl);
  }
  skyline();
  const buyer = agent(district, -3.42, mint, true),
    seller = agent(district, 3.42, violet, false);
  const rails = node(district, 0, 0, 0);
  for (const z of [0.083, 1.236]) {
    box(rails, 0, 0.059, z, 4.87, 0.1, 0.33, 0x5e7c96, 0.036);
    box(rails, 0, 0.114, z, 4.62, 0.03, 0.11, 0xc2e0eb);
    for (let n = -2; n <= 2; n++)
      box(rails, n * 0.785, 0.135, z, 0.04, 0.012, 0.22, 0x90b1c5);
  }
  batch(rails);
  const files = node(district, 0, 1.19, 0);
  for (let i = 2; i >= 0; i--) {
    const file = node(files, -i * 0.102, i * 0.079, -i * 0.074);
    box(file, 0, 0, 0, 0.873, 0.995, 0.067, i === 0 ? white : 0xa18bfa, 0.033);
    if (i === 0) {
      box(file, 0, 0.34, 0.04, 0.865, 0.237, 0.041, violet, 0.02);
      for (const a of [-1, 1])
        box(file, 0.225 * a, 0.481, 0.039, 0.078, 0.221, 0.069, ink, 0.026);
      for (let a = -1; a <= 1; a++)
        for (let b = 0; b < 2; b++)
          box(
            file,
            0.194 * a,
            -0.029 - b * 0.205,
            0.039,
            0.128,
            0.134,
            0.037,
            a === 1 && b === 1 ? mint : 0x9fb2ca,
            0.017,
          );
    }
  }
  files.rotation.x = -0.22;
  batch(district);

  const depot = node(floor);
  const rack = node(depot);
  for (const s of [-1, 1]) {
    const x = s * 3.1;
    box(rack, x, 0.8, -2.13, 3.88, 1.54, 0.25, 0x99b1c3, 0.09);
    for (let m = -2; m <= 2; m += 2)
      box(rack, x + m * 0.94, 0.89, -1.82, 0.079, 1.83, 0.13, slate);
    for (let i = 0; i < 3; i++)
      box(
        rack,
        x,
        0.07 + i * 0.785,
        -1.96,
        3.86,
        0.075,
        0.625,
        i === 0 ? slate : 0xd9e6eb,
      );
    for (let i = 0; i < 4; i++)
      for (let n = 0; n < 2; n++) {
        if ((i + 2 * n + Number(s === -1)) % 5 === 0) continue;
        const px = x + (i - 1.5) * 0.94,
          py = 0.38 + n * 0.79;
        const c = i % 2 ? 0xd09e6b : 0x8aa1ad;
        box(rack, px, py, -1.93, 0.809, 0.55, 0.53, c, 0.033);
        box(rack, px - 0.046, py, -1.66, 0.089, 0.547, 0.018, 0xe1cfae);
        box(rack, px + 0.2, py + 0.051, -1.648, 0.198, 0.114, 0.016, white);
      }
  }
  for (let n = -4; n <= 4; n++) {
    box(rack, n * 0.7, 0.014, 1.879, 0.42, 0.018, 0.045, 0xf5f8ff);
    box(rack, n * 0.7, 0.014, -0.88, 0.42, 0.018, 0.045, 0xf5f8ff);
  }
  box(rack, -0.2, 0.005, 0.46, 9.85, 0.023, 2.29, 0xa9c4ce, 0.01);
  for (let step = 0; step < 6; step++) {
    const x = -0.25 + step * 0.43;
    box(rack, x, 0.023, 0.09, 0.12, 0.018, 0.301, 0xe1f5f8).rotation.y = -0.75;
    box(rack, x, 0.023, 0.3, 0.12, 0.018, 0.301, 0xe1f5f8).rotation.y = 0.75;
  }
  batch(rack);
  const pedestal = node(depot, 3.73, 0, -0.16);
  shadow(pedestal, 0.15, 0.15, 3.45, 3.41);
  box(pedestal, 0, 0.139, 0, 2.06, 0.255, 1.93, ink, 0.092);
  box(pedestal, 0, 1.385, -0.061, 1.56, 2.38, 0.927, white, 0.195);
  box(pedestal, 0, 1.392, 0.303, 1.407, 2.233, 0.318, 0x253554, 0.127);
  box(pedestal, 0, 2.54, -0.055, 1.413, 0.165, 0.76, violet, 0.066);
  box(pedestal, 0, 1.78, 0.496, 1.2, 0.906, 0.073, 0x151c37, 0.034);
  for (const sign of [-1, 1])
    box(
      pedestal,
      0.121 * sign,
      1.82 + sign * 0.19,
      0.542,
      0.173,
      0.451,
      0.045,
      0xc4b5ff,
      0.018,
      true,
    ).rotation.z = -0.6;
  box(pedestal, 0, 1.821, 0.541, 0.54, 0.139, 0.055, violet, 0.026, true);
  for (let i = 0; i < 3; i++)
    box(pedestal, 0, 0.625 + i * 0.135, 0.49, 1.045, 0.064, 0.052, slate, 0.02);
  box(pedestal, -0.88, 0.83, 0.06, 0.5, 0.681, 0.723, ink, 0.085);
  disc(pedestal, -1.16, 0.81, 0.121, 0.207, 0.32, violet).rotation.z = PI / 2;
  const led = box(
    pedestal,
    0,
    1.174,
    0.502,
    0.912,
    0.103,
    0.048,
    mint,
    0.024,
    true,
  );
  led.userData.move = true;
  pipe(
    pedestal,
    [
      [0.54, 2.26, 0],
      [1.08, 2.112, 0.17],
      [1.195, 0.631, 0.126],
      [0.906, 0.391, 0.524],
      [0.851, 1.216, 0.419],
    ],
    0.071,
    0x293852,
  );
  batch(pedestal);
  const rover = node(depot, -3.25, 0, 0.42);
  shadow(rover, 0, 0, 4.7, 2.81, 0.04);
  const shell = node(rover);
  box(shell, 0, 0.434, 0, 2.765, 0.54, 1.64, ink, 0.19);
  box(shell, 0, 0.682, 0, 2.962, 0.539, 1.744, white, 0.17);
  box(shell, 0, 0.509, 0, 2.989, 0.107, 1.772, mint, 0.049);
  box(shell, 0.92, 0.87, 0, 0.644, 0.304, 1.274, 0xccdbe1, 0.101);
  box(shell, 1.49, 0.702, 0, 0.076, 0.233, 0.86, ink, 0.033);
  for (const s of [-1, 1])
    box(
      shell,
      1.535,
      0.709,
      s * 0.273,
      0.023,
      0.117,
      0.214,
      0xa1fff2,
      0.009,
      true,
    );
  for (const sign of [-1, 1])
    for (const n of [-1, 1]) {
      const hub = node(shell, 0.936 * sign, 0.328, n * 0.784);
      hub.rotation.x = PI / 2;
      disc(hub, 0, 0, 0, 0.322, 0.214, 0x101d2b);
      disc(hub, 0, 0.113 * n, 0, 0.217, 0.047, slate);
      disc(hub, 0, 0.153 * n, 0, 0.129, 0.058, white);
      disc(hub, 0, 0.185 * n, 0, 0.062, 0.024, mint);
    }
  for (let row = 0; row < 2; row++) {
    box(
      shell,
      -0.426,
      1.107 + row * 0.246,
      0,
      1.54,
      0.17,
      1.304,
      0x62788a,
      0.056,
    );
    box(
      shell,
      -0.426,
      1.204 + row * 0.246,
      0,
      1.634,
      0.084,
      1.406,
      0x263e56,
      0.03,
    );
  }
  box(shell, -0.438, 1.791, 0, 1.383, 0.698, 1.131, 0xe6af74, 0.073);
  box(shell, -0.438, 2.036, 0, 1.414, 0.202, 1.165, 0xeaba7e, 0.03);
  box(shell, -0.437, 1.818, 0, 0.178, 0.731, 1.177, 0xf1d2a1, 0.019);
  box(shell, -0.099, 1.807, 0.575, 0.366, 0.182, 0.033, white, 0.011);
  for (let n = 0; n < 4; n++)
    box(shell, -0.19 + n * 0.052, 1.81, 0.598, 0.023, 0.125, 0.012, ink);
  box(shell, 0, 0.718, 0.89, 1.401, 0.293, 0.056, ink, 0.025);
  const lights = Array.from({ length: 10 }, (_, i) => {
    const bulb = box(
      rover,
      -0.552 + i * 0.122,
      0.719,
      0.926,
      0.084,
      0.16,
      0.031,
      slate,
      0.012,
      true,
    );
    return bulb;
  });
  disc(shell, 0.954, 1.091, 0, 0.298, 0.161, ink);
  disc(shell, 0.954, 1.189, 0, 0.216, 0.066, mint, true);
  disc(shell, 0.954, 1.259, 0, 0.226, 0.077, ink);
  const scanner = node(rover, 0.967, 1.19, 0);
  box(scanner, 0, 0, 0.236, 0.195, 0.051, 0.038, light, 0.012, true);
  batch(shell);
  const wirePoints = [
    [-1.758, 0.706, 0.422],
    [-1.37, 0.511, 0.444],
    [-0.751, 0.214, 0.54],
    [0.24, 0.241, 0.55],
    [1.558, 0.292, 0.217],
    [1.949, 0.49, 0.072],
    [2.55, 0.81, -0.04],
  ];
  const wire = pipe(depot, wirePoints, 0.074, 0x384965);
  const wirePath = new T.CatmullRomCurve3(
    wirePoints.map((q) => new T.Vector3(...q)),
  );
  const glints = Array.from({ length: 5 }, () =>
    ball(depot, 0, 0, 0, 0.108, 0x36ffe0, true),
  );
  const joint = node(depot, -1.781, 0.717, 0.44);
  box(joint, 0, 0, 0, 0.301, 0.323, 0.41, slate, 0.062);
  box(joint, 0.126, 0, 0, 0.061, 0.259, 0.42, mint, 0.022, true);
  // The pool view puts both bidders beside one shared allowance.
  const shared = node(floor);
  base(shared, 0, gold);
  const ledger = node(shared, 0, 0.69, 0.2);
  box(ledger, 0, 0, 0, 1.832, 1.02, 1.12, ink, 0.124);
  box(ledger, 0, 0.52, 0, 1.68, 0.169, 1.039, slate, 0.056);
  box(ledger, 0, 0.609, 0, 0.959, 0.018, 0.132, 0x102333, 0.009);
  disc(ledger, -0.283, 0, 0.579, 0.348, 0.118, silver).rotation.x = PI / 2;
  disc(ledger, -0.283, 0, 0.646, 0.254, 0.084, slate).rotation.x = PI / 2;
  for (let n = 0; n < 3; n++)
    box(
      ledger,
      -0.283,
      0,
      0.704,
      0.437,
      0.064,
      0.091,
      white,
      0.023,
    ).rotation.z = (PI * n) / 3;
  for (let n = 0; n < 3; n++)
    box(
      ledger,
      0.409,
      0.149 - n * 0.151,
      0.568,
      0.334,
      0.066,
      0.055,
      n === 0 ? mint : violet,
      0.023,
      true,
    );
  const splitBot = agent(shared, -3.653, mint, true);
  splitBot.parent.rotation.y = 0.38;
  const splitCar = rover.clone(true);
  splitCar.position.set(3.59, 0, 0.215);
  splitCar.rotation.y = -0.18;
  shared.add(splitCar);
  for (let m of [-1, 1])
    box(
      shared,
      m * 1.829,
      0.11,
      0.15,
      2.1,
      0.082,
      0.152,
      m > 0 ? mint : violet,
      0.036,
      true,
    );
  const coin = node(floor);
  const medal = node(coin);
  function money(p, s) {
    disc(p, 0, 0, 0, 0.482, 0.148, gold).rotation.x = PI / 2;
    const obverse = node(p);
    disc(obverse, 0, 0, 0.081, 0.401, 0.041, 0xffdc78).rotation.x = PI / 2;
    ring(obverse, 0, 0, 0.112, 0.426, 0.028, 0xd18c24).rotation.x = 0;
    for (const dir of [-1, 1]) {
      box(obverse, 0.204 * dir, 0, 0.123, 0.079, 0.429, 0.065, 0x9e5723, 0.018);
      box(
        obverse,
        0.081 * dir,
        0.082,
        0.123,
        0.08,
        0.308,
        0.065,
        0x9e5723,
        0.019,
      ).rotation.z = dir * -0.602;
    }
    const reverse = obverse.clone(true);
    reverse.rotation.y = PI;
    p.add(reverse);
    p.scale.setScalar(s);
  }
  money(medal, 1);
  const flow = node(floor);
  const sparks = Array.from({ length: 7 }, (_, i) =>
    ball(flow, 0, 0, 0, i % 2 ? 0.042 : 0.061, 0x036a72, true),
  );
  const guard = node(floor, 0, 0.78, 1.341);
  ring(guard, 0, 0, 0, 0.478, 0.057, blush, true).rotation.x = 0;
  box(guard, 0, 0, 0.047, 0.751, 0.109, 0.111, blush, 0.028, true).rotation.z =
    0.79;
  box(guard, 0, 0, 0.049, 0.751, 0.109, 0.111, blush, 0.028, true).rotation.z =
    -0.79;
  guard.rotation.x = -0.318;
  const mark = node(floor, 0, 1.4, 0.64);
  disc(mark, 0, 0, 0, 0.389, 0.104, 0x088974, true).rotation.x = PI / 2;
  box(
    mark,
    -0.12,
    -0.054,
    0.096,
    0.278,
    0.068,
    0.063,
    white,
    0.023,
    true,
  ).rotation.z = -0.755;
  box(
    mark,
    0.078,
    0.011,
    0.094,
    0.455,
    0.069,
    0.063,
    white,
    0.022,
    true,
  ).rotation.z = 0.799;
  mark.rotation.x = -0.302;

  const bonus = coin.clone(true);
  floor.add(bonus);
  const target = new T.Vector3(0, 0.69, 0),
    toward = new T.Vector3(),
    up = new T.Vector3(),
    right = new T.Vector3();
  const corners = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      corners.push(new T.Vector3(sx * 5.82, -0.51, sz * 2.66).sub(target));
      corners.push(new T.Vector3(sx * 4.58, 2.78, sz * 1.14).sub(target));
      corners.push(new T.Vector3(sx * 5.11, 2.12, -2.22).sub(target));
    }
  let yaw,
    pitch,
    zoom,
    ready = false;
  const render = () => {
    if (ready && !renderer.getContext().isContextLost())
      renderer.render(scene, camera);
  };
  function orbit() {
    yaw = clamp(yaw, -1.27, 1.27);
    pitch = clamp(pitch, 0.109, 1.37);
    zoom = clamp(zoom, 0.76, 2.54);
    toward.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
    right.crossVectors(camera.up, toward).normalize();
    up.crossVectors(toward, right).normalize();
    const scale = Math.tan((camera.fov * PI) / 360),
      aspect = camera.aspect;
    const distance = Math.max(
      ...corners.map(
        (c) =>
          c.dot(toward) +
          Math.max(
            Math.abs(c.dot(right)) / (scale * aspect),
            Math.abs(c.dot(up)) / scale,
          ),
      ),
    );
    camera.position
      .copy(toward)
      .multiplyScalar((distance * 1.04) / zoom)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    render();
  }
  function control(action) {
    switch (action) {
      case "in":
        zoom *= 1.17;
        break;
      case "out":
        zoom /= 1.17;
        break;
      case "left":
        yaw += 0.165;
        break;
      case "right":
        yaw -= 0.165;
        break;
      case "up":
        pitch -= 0.113;
        break;
      case "down":
        pitch += 0.113;
        break;
      default:
        yaw = -0.117;
        pitch = 0.426;
        zoom = 1;
    }
    orbit();
  }
  const controls = new AbortController(),
    opts = { signal: controls.signal };
  const points = new Map();
  function span() {
    const [a, b] = [...points.values()];
    return b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 0;
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || points.size >= 2) return;
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const start = points.get(e.pointerId);
      if (!start) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y,
        gap = span();
      start.x = e.clientX;
      start.y = e.clientY;
      if (points.size === 2) {
        zoom *= span() / gap;
      } else {
        yaw -= (dx * 2.8) / canvas.clientWidth;
        pitch += (dy * 1.59) / canvas.clientHeight;
      }
      orbit();
    },
    opts,
  );
  for (const ev of ["lostpointercapture", "pointerup", "pointercancel"])
    canvas.addEventListener(ev, (e) => points.delete(e.pointerId), opts);
  canvas.addEventListener(
    "keydown",
    (e) => {
      const key = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        "+": "in",
        "=": "in",
        "-": "out",
        0: "reset",
        Home: "reset",
      }[e.key];
      if (key) {
        e.preventDefault();
        control(key);
      }
    },
    opts,
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!(e.shiftKey || e.altKey) || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoom *= Math.exp(-clamp((e.deltaY || e.deltaX) * 0.002, -0.25, 0.25));
      orbit();
    },
    { ...opts, passive: false },
  );
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    orbit();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  control("reset");
  resize();
  function draw(plan, p, t, charge) {
    const { scene: s, choice: c } = plan,
      data = s === "data",
      robot = s === "robot",
      pool = s === "pool";
    district.visible = data;
    depot.visible = robot;
    shared.visible = pool;
    const step = Math.floor(p);
    const limit = c === "limit",
      broken =
        c === "tamper" ||
        c === "stale" ||
        c === "mismatch" ||
        c === "offline" ||
        (c === "corrected" && step === 2);
    const halted = (step >= 1 && limit) || (step >= 2 && broken);
    const timing = c === "corrected" ? 3 : 2;
    const paid = ease(p - timing),
      back = c === "refund" ? ease(p - 3) : 0;
    guard.visible = halted || (pool && step === 2 && c !== "both");
    guard.position.set(
      pool ? (c === "dataFirst" ? 1.75 : -1.75) : 0,
      pool ? 1.18 : 1.04,
      1.26,
    );
    mark.visible = !guard.visible && (pool ? step >= 3 : step >= 2);
    mark.position.set(0, pool ? 2.32 : 1.015, pool ? 0.42 : 1.47);
    mark.scale.setScalar(0.85 + 0.22 * Math.sin(PI * unit((p - 2) * 3)));
    files.visible = (!limit || step === 0) && !(c === "refund" && p > 3.55);
    files.position.set(
      1.865 - (broken ? 1.03 : 3.746) * ease(p - 1),
      1.59 + 0.37 * sin(PI * ease(p - 1)) + 0.043 * sin(t * 2.52),
      -0.05,
    );
    files.rotation.y = 0.21 * sin(t * 1.89);
    for (const [i, bot] of [buyer, seller, splitBot].entries()) {
      bot.position.y = 1.26 + 0.04 * sin(t * 2.16 + i * 0.84);
      bot.rotation.z = 0.035 * sin(t * 1.65 + i * 1.83) + (halted ? 0.071 : 0);
      bot.rotation.x =
        (i === 0 ? -0.052 : -0.073) + 0.092 * sin(PI * ease(p - 1));
    }
    rover.position.x = -3.25 - 0.91 * (1 - ease(p));
    scanner.rotation.y = 2.45 * t;
    led.material = baseMat(halted ? blush : p < 1 ? violet : mint, true);
    wire.visible = joint.visible = p >= 0.93;
    const fill = charge?.percent ?? 18;
    lights.forEach(
      (item, i) =>
        (item.material = baseMat(
          i < Math.round(fill / 10) ? 0x25f4bc : slate,
          true,
        )),
    );
    glints.forEach((v, i) => {
      v.visible = robot && p >= 1 && p < 2;
      if (v.visible)
        v.position.copy(wirePath.getPointAt(1 - ((t * 0.61 + i * 0.2) % 1)));
    });
    // A pre-authorization travels to the central hold. Only a verified charge
    // can cross the right boundary. Credits return in the opposite direction.
    const settle = broken || limit ? 0 : paid;
    coin.visible = !limit || step === 0;
    bonus.visible = false;
    if (!pool) {
      const x =
        -1.83 +
        ease(p) * 1.83 +
        settle * 1.993 -
        back * 3.87 -
        (broken && data ? 0.58 * ease(p - 1) : 0);
      coin.position.set(
        x,
        1.885 +
          0.26 * sin(PI * settle) +
          0.051 * cos(2.6 * t) +
          (robot ? 0.15 : 0),
        0.785,
      );
      coin.rotation.y = 0.26 * sin(t * 2) + PI * 2 * (settle - back);
    } else {
      const end = c === "dataFirst" || c === "cancel" ? -1 : 1;
      coin.position.set(
        1.912 * end * ease(p - 3),
        2.1 + 0.29 * sin(PI * ease(p - 3)) + 0.057 * cos(2 * t),
        0.69,
      );
      coin.rotation.y = 0.28 * sin(2 * t);
      bonus.visible = c === "both" && p > 3;
      bonus.position.set(-coin.position.x, coin.position.y, 0.69);
      bonus.rotation.y = -coin.rotation.y;
      mark.visible = step === 4;
      mark.position.y = 2.003;
    }
    coin.rotation.x = -0.36;
    bonus.rotation.x = -0.36;
    flow.visible =
      (!pool && step === 1 && !limit) ||
      (pool && step === 3) ||
      (!pool && step === timing && !halted);
    sparks.forEach((v, i) => {
      const phase = (i / 7 + t * 0.59) % 1,
        source = pool ? 0 : step === 1 ? 1.76 : -0.18;
      v.position.set(
        source +
          phase *
            (pool
              ? c === "dataFirst" || c === "cancel"
                ? -1.95
                : 1.95
              : step === 1
                ? -3.42
                : 2.26),
        pool ? 1.96 : step === 1 ? 1.52 : 1.856,
        pool ? 0.7 : step === 1 ? 0.06 : 0.77,
      );
      v.material = baseMat(step === 1 ? 0x7156dc : 0xefac30, true);
    });
    ready = true;
    render();
  }
  return {
    draw,
    control,
    resize,
    dispose() {
      ready = false;
      observer.disconnect();
      controls.abort();
      texture.dispose();
      sm.dispose();
      for (const v of geometry.values()) v.dispose();
      for (const v of materials.values()) v.dispose();
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
      renderer.dispose();
    },
  };
}
