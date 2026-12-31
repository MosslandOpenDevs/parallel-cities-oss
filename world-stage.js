import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const { PI, cos, sin, max, min, abs, sqrt } = Math,
  TAU = PI * 2;
const pick = (x, a, b) => min(b, max(a, x));
const amber = 0xffb64f,
  copper = 0xcb6947,
  brick = 0xf17a55,
  stone = 0xeae3cd,
  snow = 0xfffcf5,
  dark = 0x263b54,
  mid = 0x4d7184,
  teal = 0x03857a,
  sky = 0xa5d4ed,
  blue = 0x416bd8,
  jade = 0x44b787,
  leaf = 0xaed778,
  roof = 0x305877,
  light = 0xe1f1ea,
  soil = 0xc3ddc2;
const point = (x, y, z) => new T.Vector3(x, y, z);

export function diorama(
  canvas,
  streetBuilder,
  framing = () => 1,
  direction = [0.185, 0.503, 0.875],
  targetHeight = 0.945,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(min(devicePixelRatio || 1, 1.8));
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.1, 120);
  const hemisphere = new T.HemisphereLight(0xfffcf4, 0xc7e1f5, 2.03);
  const sun = new T.DirectionalLight(0xfff2d1, 2.21);
  sun.position.set(-6, 10, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -8,
    right: 8,
    top: 7,
    bottom: -7,
    near: 0.1,
    far: 28,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.021;
  sun.shadow.bias = -0.0004;
  const side = new T.DirectionalLight(0xc4e3ff, 0.82);
  side.position.set(6, 6, -5);
  scene.add(hemisphere, sun, side);
  const shadowPad = document.createElement("canvas");
  shadowPad.width = 256;
  shadowPad.height = 144;
  const ctx = shadowPad.getContext("2d");
  ctx.shadowColor = "rgba(25,53,81,.45)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgba(15,58,89,.62)";
  ctx.beginPath();
  ctx.roundRect(27, 23, 202, 99, 9);
  ctx.fill();
  const padTexture = new T.CanvasTexture(shadowPad);
  padTexture.colorSpace = T.SRGBColorSpace;
  const shadow = new T.Mesh(
    new T.PlaneGeometry(12.29, 7.86),
    new T.MeshBasicMaterial({
      map: padTexture,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.position.set(0.22, -0.55, -0.06);
  scene.add(shadow);

  const colors = new Map(),
    shapes = new Map();
  const geo = (key, build) => {
    if (!shapes.has(key)) shapes.set(key, build());
    return shapes.get(key);
  };
  const paint = (tint, lit = false) => {
    const key = [tint, lit].join("/");
    if (!colors.has(key))
      colors.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color: tint })
          : new T.MeshStandardMaterial({
              color: tint,
              roughness: 0.8,
              metalness: 0.02,
            }),
      );
    return colors.get(key);
  };
  const group = (p, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };
  function make(p, shape, x, y, z, a, b, c, tint, lit = false) {
    const m = new T.Mesh(shape, paint(tint, lit));
    m.position.set(x, y, z);
    m.scale.set(a, b, c);
    m.castShadow = !lit;
    m.receiveShadow = !lit;
    p.add(m);
    return m;
  }
  const boxMesh = new T.BoxGeometry(),
    roundMesh = new RoundedBoxGeometry(1, 1, 1, 2, 0.104),
    ballMesh = new T.SphereGeometry(1, 14, 10);
  function box(p, x, y, z, w, h, d, color, rounded = false, lit = false) {
    return make(p, rounded ? roundMesh : boxMesh, x, y, z, w, h, d, color, lit);
  }
  function ball(p, x, y, z, w, h, d, color) {
    return make(p, ballMesh, x, y, z, w, h, d, color);
  }
  function post(p, x, y, z, r, h, color, top = 1, n = 18, lit = false) {
    return make(
      p,
      geo("p" + n + "," + top, () => new T.CylinderGeometry(top, 1, 1, n, 1)),
      x,
      y,
      z,
      r,
      h,
      r,
      color,
      lit,
    );
  }
  function rod(p, from, to, width, color) {
    const a = point(...from),
      b = point(...to),
      d = b.clone().sub(a),
      m = post(
        p,
        ...a.add(b).multiplyScalar(0.5).toArray(),
        width,
        d.length(),
        color,
        1,
        9,
      );
    m.quaternion.setFromUnitVectors(point(0, 1, 0), d.normalize());
    return m;
  }
  function tree(p, x, z, h, tone = jade, palm = false) {
    post(p, x, h * 0.29, z, 0.044 * h, h * 0.55, 0x896f52, 0.7, 7);
    if (palm) {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU;
        const crown = group(p, x, h * 0.61, z);
        crown.rotation.y = a;
        ball(
          crown,
          h * 0.2,
          h * 0.032,
          0,
          h * 0.31,
          h * 0.044,
          h * 0.083,
          k % 2 ? leaf : jade,
        ).rotation.z = k % 2 ? 0.18 : -0.37;
      }
    } else {
      ball(p, x, h * 0.8, z, h * 0.27, h * 0.38, h * 0.27, tone);
      ball(
        p,
        x + h * 0.13,
        h * 0.69,
        z + h * 0.095,
        h * 0.22,
        h * 0.205,
        h * 0.19,
        tone,
      );
    }
  }
  function house(p, x, z, w, h, d, tone, style = 0) {
    const m = group(p, x, 0, z);
    box(m, 0, h / 2, 0, w, h, d, tone);
    box(
      m,
      0,
      h + 0.035,
      0,
      w + 0.04,
      0.075,
      d + 0.04,
      style === 1 ? brick : stone,
    );
    box(m, -0.12 * w, h + 0.116, 0, w * 0.28, 0.13, d * 0.42, light);
    if (style === 1)
      post(m, 0, h + 0.18, 0, w * 0.71, 0.3, copper, 0, 4).rotation.y = PI / 4;
    for (let y = 0.25; y < h - 0.04; y += 0.278) {
      box(m, 0, y, d * 0.502, w * 0.79, 0.112, 0.024, style === 2 ? sky : mid);
      box(m, w * 0.506, y, 0, 0.024, 0.112, d * 0.7, style === 2 ? blue : mid);
      if (style !== 2) box(m, -w * 0.506, y, 0, 0.024, 0.112, d * 0.7, mid);
    }
  }
  // Landmarks are small illustrative silhouettes. They are not scaled surveys.
  function skyline(id, p) {
    const g = group(p, 2.68, 0.025, -1.67);
    g.rotation.y = -0.109;
    if (id === "paris" || id === "tokyo") {
      const color = id === "tokyo" ? brick : 0x97764e;
      for (const x of [-1, 1])
        for (const z of [-1, 1]) {
          const path = [
            [0.72 * x, 0, 0.58 * z],
            [0.37 * x, 1, 0.32 * z],
            [0.17 * x, 1.83, 0.15 * z],
            [0.037 * x, 3.06, 0.033 * z],
          ];
          for (let i = 0; i < 3; i++) {
            rod(g, path[i], path[i + 1], 0.082 - i * 0.016, color);
            if (i < 2)
              rod(
                g,
                [path[i][0] * 0.6, path[i][1] + 0.12, path[i][2]],
                [-path[i + 1][0], path[i + 1][1], path[i + 1][2]],
                0.024,
                color,
              );
          }
        }
      for (const [w, y] of [
        [1.06, 1],
        [0.645, 1.83],
        [0.28, 3.03],
      ])
        box(g, 0, y, 0, w, 0.122, w * 0.88, id === "tokyo" ? snow : dark);
      post(g, 0, 3.31, 0, 0.043, 0.46, color, 0.5, 9);
    } else if (
      ["seattle", "toronto", "berlin", "auckland", "nairobi"].includes(id)
    ) {
      post(
        g,
        0,
        1.02,
        0,
        id === "nairobi" ? 0.425 : 0.22,
        2.12,
        id === "nairobi" ? 0xb88159 : snow,
        0.62,
      );
      if (id === "nairobi")
        for (let i = 0; i < 9; i++)
          post(g, 0, 0.21 + i * 0.206, 0, 0.437 - i * 0.013, 0.074, stone);
      if (id === "berlin") ball(g, 0, 2.16, 0, 0.485, 0.473, 0.485, stone);
      else {
        for (const [y, r, c] of [
          [2, 0.58, mid],
          [2.13, 0.71, light],
          [2.25, 0.637, roof],
          [2.34, 0.55, snow],
        ])
          post(g, 0, y, 0, r, 0.124, c, 0.86);
      }
      if (id === "seattle")
        for (let i of [-1, 1])
          rod(g, [i * 0.38, 0, 0.03], [-i * 0.19, 2, 0.03], 0.055, snow);
      post(g, 0, 2.815, 0, 0.076, 1.065, brick, 0.39);
      ball(g, 0, 3.33, 0, 0.07, 0.067, 0.07, amber);
    } else if (id === "singapore") {
      for (let i of [-1, 0, 1]) {
        const tower = group(g, i * 0.77, 0.97, 0);
        tower.rotation.z = 0.05;
        box(tower, 0, 0, 0, 0.55, 1.94, 0.89, light);
        for (let j = 0; j < 9; j++)
          box(tower, 0, j * 0.19 - 0.8, 0.45, 0.455, 0.096, 0.036, mid);
      }
      box(g, 0, 2.01, 0, 2.89, 0.249, 1.1, snow, true);
      box(g, 0, 2.155, 0, 2.55, 0.049, 0.906, jade);
      box(g, -0.68, 2.191, 0.135, 0.87, 0.037, 0.461, 0x49c6e5);
      for (let i of [0, 0.33, 0.66, 1])
        tree(group(g, i, 2.18, 0), 0, 0, 0.28, leaf, true);
    } else if (["taipei", "newyork", "dubai", "hongkong"].includes(id)) {
      const n = id === "taipei" ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const w = 1.035 - (id === "taipei" ? 0.035 : 0.16) * i,
          h = 2.71 / n;
        const m = group(
          g,
          id === "dubai" ? (i - 2) * 0.095 : 0,
          0.24 + h * (i + 0.5),
          0,
        );
        box(m, 0, 0, 0, w, h + 0.004, w, id === "newyork" ? stone : mid);
        box(
          m,
          0,
          h * 0.431,
          0,
          w + 0.05,
          0.071,
          w + 0.05,
          id === "taipei" ? 0x59b69b : sky,
        );
        for (let a = -1; a <= 1; a++)
          box(
            m,
            a * w * 0.28,
            -0.04,
            w * 0.5,
            w * 0.13,
            h * 0.665,
            0.046,
            id === "newyork" ? mid : light,
          );
      }
      box(g, 0, 0.17, 0, 1.252, 0.34, 1.14, 0x7897a6);
      post(g, id === "dubai" ? 0.19 : 0, 3.203, 0, 0.107, 0.69, stone, 0.17);
    } else if (id === "sydney") {
      box(g, 0, 0.22, 0, 2.19, 0.44, 1.265, stone);
      for (let i = 0; i < 5; i++) {
        const sail = group(g, i * 0.348 - 0.791, 0.39, i % 2 ? 0.08 : -0.21);
        sail.rotation.z = i > 2 ? -0.57 : 0.32;
        const shape = new T.Shape();
        const h = i === 2 ? 1.78 : i === 0 || i === 4 ? 1.02 : 1.46;
        shape.moveTo(-0.39, 0);
        shape.quadraticCurveTo(-0.47, h * 0.75, 0.28, h);
        shape.quadraticCurveTo(0.14, h * 0.5, 0.39, 0);
        shape.lineTo(-0.39, 0);
        const part = geo(
          "sail" + i,
          () =>
            new T.ExtrudeGeometry(shape, {
              depth: 0.64,
              bevelEnabled: false,
              curveSegments: 10,
            }),
        );
        make(sail, part, 0, 0, -0.27, 1, 1, 1, i % 2 ? snow : 0xe9f7fa);
      }
    } else if (id === "cairo") {
      for (const [x, r, h] of [
        [-0.15, 1.38, 1.96],
        [0.984, 0.81, 1.12],
        [-0.96, 0.652, 0.942],
      ])
        post(g, x, h / 2, x * 0.39, r, h, 0xeeb769, 0, 4).rotation.y = PI / 4;
    } else if (
      ["bangkok", "osaka", "istanbul", "mumbai", "rome"].includes(id)
    ) {
      if (id === "rome") {
        post(g, 0, 0.675, 0, 0.94, 1.35, 0xdda971);
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 15; i++) {
            const col = group(g);
            col.rotation.y = (i * TAU) / 15;
            box(
              col,
              0,
              j * 0.4 + 0.32,
              0.94,
              0.197,
              0.266,
              0.05,
              0x946854,
              true,
            );
          }
          post(g, 0, 0.48 + j * 0.4, 0, 0.985, 0.084, stone);
        }
      } else if (id === "osaka" || id === "bangkok") {
        for (let i = 0; i < 4; i++) {
          const size = 1.109 - i * 0.161;
          box(g, 0, 0.27 + i * 0.536, 0, size * 1.24, 0.535, size, snow);
          post(
            g,
            0,
            0.59 + i * 0.53,
            0,
            size * 1.16,
            0.34,
            id === "osaka" ? teal : brick,
            0.29,
            4,
          ).rotation.y = PI / 4;
        }
        post(g, 0, 2.42, 0, 0.139, 0.63, amber, 0.02);
      } else {
        box(g, 0, 0.572, 0, 1.6, 1.145, 0.97, stone);
        ball(g, 0, 1.19, 0, 0.64, 0.68, 0.534, id === "istanbul" ? mid : brick);
        for (let i of [-1, 1]) {
          post(g, 0.807 * i, 1.01, 0.3, 0.115, 2.02, snow);
          post(g, 0.807 * i, 2.213, 0.3, 0.16, 0.474, teal, 0);
        }
        box(g, 0, 0.45, 0.5, 0.47, 0.925, 0.06, roof, true);
      }
    } else if (id === "london" || id === "zurich") {
      box(g, 0, 1.125, 0, 0.965, 2.25, 0.965, 0xdbbd87);
      for (let j = 0; j < 4; j++)
        box(g, 0, 0.31 + j * 0.554, 0, 1, 0.082, 1, snow);
      post(g, 0, 2.68, 0, 0.9, 0.928, roof, 0.022, 4).rotation.y = PI / 4;
      for (let i = 0; i < 4; i++) {
        const clock = group(g);
        clock.rotation.y = (i * PI) / 2;
        post(clock, 0, 1.685, 0.495, 0.323, 0.061, snow).rotation.x = PI / 2;
        box(clock, 0, 1.776, 0.533, 0.028, 0.18, 0.038, dark);
        box(clock, 0.08, 1.684, 0.533, 0.16, 0.031, 0.038, dark);
      }
    } else if (
      ["rio", "capetown", "bogota", "santiago", "vancouver", "lima"].includes(
        id,
      )
    ) {
      for (let i of [-1, 0, 1]) {
        const h = i === 0 ? 2.11 : 1.504;
        post(
          g,
          i * 0.986,
          h * 0.5,
          -0.17,
          1.401,
          h,
          id === "lima" ? 0xc9a479 : i === 0 ? 0x659f8e : 0x83b697,
          id === "capetown" ? 0.72 : 0.16,
          7,
        );
        if (id === "vancouver" || id === "santiago")
          post(g, i * 0.986, h * 0.897, -0.17, 0.47, h * 0.32, snow, 0, 7);
      }
      if (id === "rio") {
        box(g, 0, 2.47, 0, 0.18, 0.825, 0.185, snow, true);
        box(g, 0, 2.702, 0, 0.809, 0.101, 0.121, light, true);
        ball(g, 0, 2.93, 0, 0.108, 0.146, 0.112, snow);
      }
    } else if (["amsterdam", "saopaulo", "losangeles"].includes(id)) {
      for (let i = -1; i <= 1; i++) {
        house(
          g,
          i * 0.73,
          0,
          0.697,
          1.34 + i * 0.25,
          0.87,
          [stone, brick, sky][i + 1],
          id === "amsterdam" ? 1 : 0,
        );
        if (id === "losangeles") tree(g, i * 0.85, 0.7, 1.1, leaf, true);
      }
    } else if (["dublin", "buenosaires", "mexico", "jakarta"].includes(id)) {
      box(g, 0, 0.16, 0, 0.902, 0.32, 0.895, stone);
      post(
        g,
        0,
        1.42,
        0,
        id === "dublin" ? 0.122 : 0.31,
        2.566,
        snow,
        id === "dublin" ? 0.046 : 0.36,
        id === "dublin" ? 12 : 4,
      ).rotation.y = PI / 4;
      if (id === "jakarta" || id === "mexico") {
        box(g, 0, 2.63, 0, 0.426, 0.15, 0.428, stone);
        post(g, 0, 2.884, 0, 0.185, 0.455, amber, 0.27, 7);
      }
    } else {
      box(g, 0, 0.62, 0, 2.47, 0.16, 0.49, light);
      for (const i of [-1, 1]) {
        box(g, i * 0.68, 0.947, 0, 0.129, 1.894, 0.171, mid);
        for (const j of [-1, 1])
          rod(
            g,
            [i * 0.68, 1.844, 0],
            [i * 0.68 + 0.52 * j, 0.688, 0.05],
            0.024,
            stone,
          );
      }
    }
  }

  // Collapse repeated static primitives, retaining live nodes for state and motion.
  const still = group(scene),
    live = group(scene);
  let batched = [];
  function batch() {
    for (const obj of batched) {
      scene.remove(obj);
      obj.dispose();
    }
    batched = [];
    still.updateMatrixWorld(true);
    const bins = new Map();
    still.traverse((m) => {
      if (!m.isMesh) return;
      const id =
        m.geometry.uuid + String(m.material.isMeshBasicMaterial === true);
      if (!bins.has(id)) bins.set(id, []);
      bins.get(id).push(m);
    });
    for (const part of bins.values()) {
      const flat = part[0].material.isMeshBasicMaterial === true;
      const pack = new T.InstancedMesh(
        part[0].geometry,
        paint(snow, flat),
        part.length,
      );
      for (const [i, m] of part.entries()) {
        pack.setMatrixAt(i, m.matrixWorld);
        pack.setColorAt(i, m.material.color);
      }
      pack.castShadow = !flat;
      pack.receiveShadow = !flat;
      pack.computeBoundingSphere();
      scene.add(pack);
      batched.push(pack);
    }
    still.clear();
    renderer.shadowMap.needsUpdate = true;
  }
  const controls = new OrbitControls(camera, canvas),
    target = point(0, targetHeight, 0);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = 1.48;
  controls.rotateSpeed = 0.56;
  controls.zoomSpeed = 0.87;
  controls.minAzimuthAngle = -1.27;
  controls.maxAzimuthAngle = 1.27;
  controls.target.copy(target);
  let base = 14,
    width = 0,
    height = 0,
    raf = 0,
    disposed = false,
    isActive = true;
  let row = null,
    value = null,
    key = "",
    lightKey = "",
    parts = {};
  let elapsed = 0,
    previous = null;
  const limited = matchMedia("(prefers-reduced-motion: reduce)");
  let motion = !limited.matches;
  const bounds = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      bounds.push(
        point(sx * 5, -0.5, sz * 2.92).sub(target),
        point(sx * 3.88, 3.48, sz * 2.02).sub(target),
      );
    }
  function recenter() {
    camera.position.copy(target).add(
      point(...direction)
        .normalize()
        .multiplyScalar(base),
    );
    controls.target.copy(target);
    controls.update();
    request();
  }
  function control(what) {
    if (what === "reset") {
      recenter();
      return;
    }
    const delta = camera.position.clone().sub(controls.target);
    if (what === "in" || what === "out")
      delta.multiplyScalar(what === "in" ? 0.808 : 1.238);
    else {
      const orbit = new T.Spherical().setFromVector3(delta);
      if (what === "left" || what === "right")
        orbit.theta += what === "left" ? 0.178 : -0.178;
      else orbit.phi += what === "up" ? 0.123 : -0.123;
      delta.setFromSpherical(orbit);
    }
    camera.position.copy(controls.target).add(delta);
    controls.update();
    request();
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const ratio = width
      ? camera.position.distanceTo(controls.target) / base
      : 1;
    const delta = width
      ? camera.position.clone().sub(controls.target).normalize()
      : point(...direction).normalize();
    width = w;
    height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const dir = point(...direction).normalize(),
      right = new T.Vector3().crossVectors(camera.up, dir).normalize(),
      up = new T.Vector3().crossVectors(dir, right);
    const scale = Math.tan((camera.fov * PI) / 360);
    base =
      max(
        ...bounds.map(
          (c) =>
            c.dot(dir) +
            max(abs(c.dot(right)) / ((scale * w) / h), abs(c.dot(up)) / scale),
        ),
      ) *
      1.015 *
      framing(w / h);
    controls.minDistance = base * 0.435;
    controls.maxDistance = base * 1.51;
    camera.position.copy(target).add(delta.multiplyScalar(base * ratio));
    controls.update();
    request();
  }
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  let mirror = null;
  let receiving = false;
  function orient() {
    request();
    if (mirror && !receiving && !disposed)
      mirror(camera.position.clone().sub(controls.target).divideScalar(base));
  }
  controls.addEventListener("change", orient);
  const pickShadow = (m) => {
    m.traverse((a) => {
      a.castShadow = false;
    });
    return m;
  };
  function rider(p, x, z, tint, parcel) {
    const g = group(p, x, 0.076, z);
    box(g, 0, 0.174, 0, 0.927, 0.335, 0.559, tint, true);
    box(g, 0.282, 0.306, 0, 0.323, 0.26, 0.493, dark, true);
    box(g, 0.47, 0.189, 0, 0.084, 0.164, 0.395, snow, true);
    for (const side of [-1, 1]) {
      for (const a of [-1, 1]) {
        post(
          g,
          0.272 * a,
          0.114,
          0.26 * side,
          0.132,
          0.104,
          dark,
          1,
          16,
        ).rotation.x = PI / 2;
        post(
          g,
          0.272 * a,
          0.114,
          0.319 * side,
          0.058,
          0.021,
          light,
        ).rotation.x = PI / 2;
      }
      box(
        g,
        0.516,
        0.241,
        0.142 * side,
        0.02,
        0.057,
        0.094,
        0xffe899,
        false,
        true,
      );
    }
    if (parcel) {
      box(g, -0.162, 0.53, 0, 0.509, 0.378, 0.531, 0xe1a767);
      box(g, -0.167, 0.538, 0, 0.088, 0.381, 0.534, 0xffe2a8);
    } else {
      box(g, -0.147, 0.48, 0, 0.485, 0.267, 0.427, tint, true);
      post(g, -0.17, 0.66, 0, 0.124, 0.092, teal);
    }
    return pickShadow(g);
  }
  function person(p, x, z, c) {
    const g = group(p, x, 0.072, z);
    for (const d of [-1, 1])
      post(g, d * 0.063, 0.114, 0, 0.045, 0.214, dark, 1, 8);
    post(g, 0, 0.311, 0, 0.146, 0.27, c, 0.8, 12);
    ball(g, 0, 0.55, 0, 0.115, 0.13, 0.118, 0xf1bc88);
    ball(g, -0.01, 0.626, -0.01, 0.126, 0.081, 0.119, dark);
    return g;
  }
  function makeScene(id, topic) {
    parts.update?.dispose?.();
    still.clear();
    live.clear();
    parts = {};
    if (
      topic === "counts" ||
      topic === "transfer" ||
      topic === "plaza" ||
      topic === "depot" ||
      topic === "clocks" ||
      topic === "observatory" ||
      topic === "trail"
    ) {
      parts.update = streetBuilder(id, {
        camera,
        canvas,
        T,
        live,
        still,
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
      });
      batch();
      return;
    }
    const seed = Array.from(id).reduce((s, c) => s + c.charCodeAt(0), 0);
    box(still, 0, -0.253, 0, 10, 0.481, 5.74, 0x92b6b8, true);
    box(still, 0, -0.066, 0, 9.996, 0.152, 5.737, soil, true);
    box(still, 0, 0.012, -0.05, 9.84, 0.045, 2.26, stone);
    box(still, 0, 0.012, -1.907, 9.86, 0.052, 1.544, 0xb3d7cc);
    box(still, 0, 0.033, 1.707, 9.914, 0.044, 1.37, 0x70869a);
    box(still, 0, 0.046, 2.562, 9.806, 0.062, 0.355, stone);
    for (let i = -6; i <= 6; i++)
      box(still, i * 0.742, 0.06, 1.693, 0.346, 0.017, 0.049, snow);
    for (let i = 0; i < 5; i++)
      box(still, 3.362, 0.071, 1.19 + i * 0.25, 0.721, 0.012, 0.127, light);
    for (let i = 0; i < 5; i++) {
      const h = 0.668 + ((seed + 29 * i) % 7) * 0.185;
      house(
        still,
        -4.117 + i * 0.847,
        -1.989,
        0.602 + 0.068 * (i % 3),
        h,
        0.822,
        [0xb0bec4, 0xf3d7b2, light, sky, snow][(seed + i) % 5],
        i % 3 === 0 ? 2 : 0,
      );
    }
    house(still, 4.36, -2.037, 0.622, 1.395, 0.806, light, 2);
    skyline(id, still);
    const tropical = [
      "singapore",
      "bangkok",
      "mumbai",
      "lagos",
      "rio",
      "dubai",
      "mexico",
      "jakarta",
      "losangeles",
      "lima",
    ].includes(id);
    for (const [x, z, h] of [
      [4.13, 0.337, 1.143],
      [-4.26, 0.26, 1.16],
      [-3.94, -0.768, 0.82],
      [0.436, -1.79, 1.1],
      [3.423, -0.844, 0.85],
      [-3.811, 2.541, 0.713],
      [4.294, 2.51, 0.773],
    ])
      tree(still, x, z, h, z > 0 ? jade : leaf, tropical);
    parts.van = rider(live, -2.4, 1.38, teal, topic === "courier");
    parts.car = rider(
      live,
      2.6,
      2.099,
      topic === "solar" ? blue : amber,
      topic === "courier",
    );
    parts.car.rotation.y = PI;
    for (const x of [-3.17, 3.82]) {
      post(still, x, 0.604, 0.876, 0.037, 1.156, dark);
      rod(still, [x, 1.16, 0.88], [x, 1.279, 1.2], 0.037, dark);
      box(still, x, 1.29, 1.226, 0.146, 0.082, 0.294, roof);
      box(still, x, 1.251, 1.226, 0.132, 0.029, 0.271, 0xffd873, false, true);
    }
    if (topic === "solar") {
      box(still, -0.67, 0.183, -0.07, 5.088, 0.271, 1.791, 0xf2eee9, true);
      for (const x of [-2.88, -0.612, 1.566]) {
        post(still, x, 1.012, -0.49, 0.089, 1.91, roof);
        box(still, x, 1.682, -0.168, 0.135, 0.168, 1.73, roof);
      }
      for (let i = 0; i < 3; i++) {
        const x = -2.23 + i * 1.62;
        box(still, x, 0.69, -0.342, 0.305, 0.79, 0.44, snow, true);
        box(still, x, 0.77, -0.112, 0.216, 0.207, 0.032, teal);
        const bot = rider(
          still,
          x + 0.415,
          0.41,
          i === 1 ? amber : teal,
          false,
        );
        bot.position.y = 0.329;
        bot.rotation.y = -PI / 2;
      }
      const panels = group(live, -0.612, 1.877, -0.142);
      parts.modules = [];
      panels.rotation.x = 0.243;
      box(panels, 0, 0, 0, 5.605, 0.12, 2.024, snow);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 3; j++)
          parts.modules.push(
            box(
              panels,
              (i - 3.5) * 0.68,
              0.09,
              (j - 1) * 0.659,
              0.641,
              0.052,
              0.595,
              i % 2 ? 0x3365a6 : 0x2b5894,
            ),
          );
      const cabinet = group(still, 2.932, 0.084, -0.02);
      box(cabinet, 0, 0.57, 0, 0.781, 1.102, 0.773, snow, true);
      box(cabinet, 0, 0.57, 0.39, 0.625, 0.921, 0.058, roof);
      parts.cells = Array.from({ length: 6 }, (_, i) =>
        box(
          live,
          2.934,
          0.363 + i * 0.124,
          0.415,
          0.446,
          0.086,
          0.036,
          jade,
          false,
          true,
        ),
      );
      parts.pulses = Array.from({ length: 6 }, () =>
        ball(live, 0, 0, 0, 0.075, 0.075, 0.075, amber),
      );
    } else if (topic === "water") {
      box(still, -2.124, 0.688, -0.154, 2.56, 1.296, 1.516, 0xe9c89e, true);
      const cap = group(still, -2.061, 1.429, -0.179);
      cap.rotation.z = -0.131;
      box(cap, 0, 0, 0, 2.948, 0.147, 1.832, teal);
      for (const x of [-2.88, -2.08, -1.28])
        box(still, x, 0.782, 0.621, 0.52, 0.55, 0.072, roof);
      parts.reservoir = group(live);
      rod(
        parts.reservoir,
        [-0.603, 1.25, 0.638],
        [0.699, 1.25, 0.638],
        0.085,
        mid,
      );
      rod(
        parts.reservoir,
        [0.699, 1.25, 0.638],
        [0.699, 0.332, 0.638],
        0.085,
        mid,
      );
      box(parts.reservoir, 0.913, 0.163, 0.006, 1.61, 0.223, 1.326, mid, true);
      box(parts.reservoir, 0.913, 0.849, -0.51, 1.567, 1.374, 0.172, sky);
      for (const x of [0.204, 1.621])
        box(parts.reservoir, x, 0.855, 0.006, 0.165, 1.421, 1.24, snow);
      box(parts.reservoir, 0.917, 1.538, 0, 1.57, 0.118, 1.31, snow);
      parts.fill = box(live, 0.918, 0.468, 0, 1.27, 0.25, 1.159, 0x369fd4);
      for (let i = 0; i < 6; i++)
        box(
          parts.reservoir,
          0.368,
          0.417 + i * 0.171,
          0.661,
          i % 2 ? 0.184 : 0.3,
          0.036,
          0.061,
          mid,
        );
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 3; j++) {
          box(
            still,
            2.344 + i * 0.58,
            0.169,
            j * 0.483 - 0.462,
            0.509,
            0.214,
            0.41,
            copper,
          );
          ball(
            still,
            2.344 + i * 0.58,
            0.351,
            j * 0.483 - 0.462,
            0.239,
            0.187,
            0.193,
            j % 2 ? leaf : jade,
          );
        }
      parts.pulses = Array.from({ length: 4 }, () =>
        ball(live, 0, 0, 0, 0.056, 0.083, 0.056, blue),
      );
    } else if (topic === "courier") {
      box(still, -1.794, 0.82, -0.188, 3.251, 1.599, 1.55, light, true);
      box(still, -1.793, 1.562, -0.151, 3.515, 0.261, 1.795, teal);
      for (let i = 0; i < 3; i++) {
        box(still, -2.85 + i * 1.062, 0.697, 0.599, 0.845, 1.166, 0.098, mid);
        for (let j = 0; j < 5; j++)
          box(
            still,
            -2.85 + i * 1.062,
            0.71 + j * 0.124,
            0.662,
            0.775,
            0.079,
            0.073,
            light,
          );
      }
      box(still, -1.787, 1.422, 0.836, 3.41, 0.105, 0.672, amber).rotation.x =
        0.156;
      for (let i = 0; i < 2; i++) {
        const r = rider(
          still,
          -2.742 + 1.419 * i,
          0.626,
          i === 0 ? brick : teal,
          true,
        );
        r.scale.setScalar(0.884);
        r.rotation.y = -0.385;
      }
      box(still, 1.923, 0.133, 0.075, 3.196, 0.147, 1.521, 0x92b1ad);
      parts.parcels = Array.from({ length: 30 }, (_, n) => {
        const q = group(
          live,
          0.651 + (n % 6) * 0.498,
          0.414 + Math.floor(n / 12) * 0.405,
          -0.279 + (Math.floor(n / 6) % 2) * 0.633,
        );
        box(q, 0, 0, 0, 0.438, 0.369, 0.55, n % 3 ? 0xd09255 : 0xe6af66, true);
        box(q, 0, 0.019, 0, 0.084, 0.355, 0.563, 0xffe3b3);
        return pickShadow(q);
      });
    } else {
      for (const x of [-2.935, 0.257])
        post(still, x, 0.977, -0.214, 0.107, 1.887, roof);
      box(still, -1.339, 1.295, -0.266, 3.758, 2.09, 0.159, roof, true);
      box(still, -1.339, 1.321, -0.156, 3.501, 1.844, 0.084, 0x363463);
      parts.movie = group(live, -1.35, 1.427, -0.085);
      ball(parts.movie, 0.721, 0.347, 0, 0.361, 0.361, 0.027, amber);
      for (let i = 0; i < 9; i++)
        ball(
          parts.movie,
          1.373 * sin(i * 3),
          0.58 * cos(i * 1.336),
          0,
          0.049,
          0.049,
          0.027,
          snow,
        );
      for (let i = 0; i < 4; i++)
        post(
          parts.movie,
          -1.08 + i * 0.625,
          -0.565,
          0.022,
          0.552,
          i % 2 ? 1.05 : 0.664,
          i % 2 ? teal : jade,
          0,
          4,
        );
      parts.closed = box(
        live,
        -1.34,
        1.326,
        -0.017,
        3.502,
        1.839,
        0.034,
        0x687a95,
      );
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 4; i++) {
          const a = person(
            still,
            1.136 + i * 0.55,
            -0.312 + 0.829 * j,
            [brick, amber, blue, teal][(i + j) % 4],
          );
          a.rotation.y = -1.1;
          box(
            still,
            1.267 + i * 0.55,
            0.161,
            -0.312 + 0.829 * j,
            0.274,
            0.289,
            0.284,
            0xbd744b,
          );
        }
    }
    parts.walk = person(live, 0, 2.552, brick);
    pickShadow(parts.walk);
    parts.rain = Array.from({ length: 80 }, (_, i) => {
      const m = box(live, 0, 0, 0, 0.016, 0.103, 0.016, 0x86bfdf, false, true);
      m.rotation.z = -0.192;
      return m;
    });
    pickShadow(live);
    batch();
  }

  let initialFrame = true;
  function showFrame() {
    renderer.render(scene, camera);
    if (!initialFrame) return;
    initialFrame = false;
    requestAnimationFrame(() => {
      if (!disposed) canvas.dataset.painted = "true";
    });
  }
  function draw() {
    raf = 0;
    if (disposed || !row || !isActive || document.hidden) return;
    const now = performance.now();
    if (previous !== null && motion)
      elapsed += min(0.084, (now - previous) / 1000);
    previous = now;
    const t = elapsed,
      w = value;
    if (
      row.topic === "counts" ||
      row.topic === "transfer" ||
      row.topic === "plaza" ||
      row.topic === "depot" ||
      row.topic === "clocks" ||
      row.topic === "observatory" ||
      row.topic === "trail"
    ) {
      parts.update(w, t, row, shownPlan);
      showFrame();
      if (motion) request();
      return;
    }
    const speed = row.topic === "courier" && w.wet ? 0.55 : 1;
    parts.van.position.x = -4.46 + 8.92 * ((0.19 + t * 0.121 * speed) % 1);
    parts.car.position.x = 4.46 - 8.92 * ((0.112 + t * 0.104 * speed) % 1);
    parts.walk.position.x = 2.8 * sin(t * 0.54 - 0.23);
    parts.walk.position.y = 0.1 + 0.039 * abs(sin(t * 7));
    for (const [i, m] of parts.rain.entries()) {
      m.visible = w.rain > 0 && i < min(80, 7 + w.rain * 12);
      if (!m.visible) continue;
      const phase = (t * (1.13 + (i % 4) * 0.12) + i * 0.297) % 1;
      m.position.set(
        -4.66 + 9 * ((i * 0.618) % 1) + 0.584 * phase,
        (1 - phase) * 3.462 + 0.084,
        ((i * 0.957) % 5) - 2.51,
      );
    }
    if (row.topic === "solar") {
      const active = shownPlan === "b";
      const cols = active ? Math.round(row.value / 300) : 0;
      parts.modules.forEach((p, i) => {
        p.visible = Math.abs(Math.floor(i / 3) - 3.5) < cols / 2;
      });
      parts.cells.forEach((cell, i) => {
        cell.visible = active && i < Math.round(w.used / 100);
      });
      parts.pulses.forEach((ball, i) => {
        const load = w.need ? w.used / w.need : 0;
        const pulses = Math.ceil(load * 6);
        const phase = (t * (0.35 + 0.644 * load) + i / Math.max(1, pulses)) % 1;
        ball.visible = active && i < pulses;
        ball.position.set(
          -2.76 + 5.677 * phase,
          2.216 - (phase > 0.767 ? (phase - 0.767) * 4.32 : 0),
          0.713,
        );
      });
    } else if (row.topic === "water") {
      const fill = max(0.002, (1.203 * w.tank) / w.capacity);
      parts.reservoir.visible = shownPlan === "b";
      parts.fill.visible = shownPlan === "b" && w.tank > 0;
      parts.fill.scale.y = fill;
      parts.fill.position.y = 0.236 + fill / 2;
      parts.pulses.forEach((ball, i) => {
        const phase = (t * 0.94 + i / 4) % 1;
        ball.visible = shownPlan === "b" && w.inflow > 0;
        ball.position.set(-0.619 + 1.575 * phase, 1.417 - 0.328 * phase, 0.735);
      });
    } else if (row.topic === "courier") {
      const queue = w[shownPlan];
      parts.parcels.forEach((m, i) => {
        m.visible = i < queue;
        m.position.y =
          0.413 +
          Math.floor(i / 12) * 0.405 +
          (i === queue - 1 ? 0.036 * cos(t * 3) : 0);
      });
    } else {
      parts.movie.visible = w[shownPlan] === 1;
      parts.closed.visible = !parts.movie.visible;
      parts.movie.children[0].position.x = 0.654 + 0.396 * sin(t * 0.68);
    }
    showFrame();
    if (motion) request();
  }
  function request() {
    if (!raf && !disposed && isActive && !document.hidden)
      raf = requestAnimationFrame(draw);
  }
  let shownPlan = "b";
  function set(input, hr, darkMode = false, plan = "b") {
    shownPlan = plan;
    row = input;
    value = row.frames[hr];
    const id = input.id + "-" + input.topic;
    if (key !== id) {
      key = id;
      makeScene(input.id, input.topic);
      lightKey = "";
      recenter();
    }
    const localHour = value.hour ?? hr;
    const newLight = [
      id,
      input.date,
      localHour,
      darkMode,
      input.value,
      plan,
    ].join();
    if (lightKey !== newLight) {
      const f =
          value.sun ??
          Math.max(0, 540 * Math.sin((Math.PI * (localHour - 6)) / 12)),
        lit = min(1, 0.49 + sqrt(f) / 29);
      hemisphere.intensity = 1.305 + 0.89 * lit;
      sun.intensity = 0.87 + lit * 1.43;
      sun.position.set(-6 + ((localHour - 8) / 11) * 11, 8 + 4 * lit, 3.4);
      sun.color.setHex(localHour >= 17 || localHour <= 7 ? 0xffddb8 : 0xfff5de);
      hemisphere.color.setHex(f === 0 ? 0xc4d6ff : 0xfaffff);
      side.intensity = darkMode ? 1.09 : 0.86;
      renderer.shadowMap.needsUpdate = true;
      lightKey = newLight;
    }
    request();
  }
  const watch = () => {
    previous = null;
    request();
  };
  document.addEventListener("visibilitychange", watch);
  size();
  recenter();
  return {
    set,
    control,
    // Share relative distance and orientation between different sized panes.
    follow(listener) {
      mirror = listener;
    },
    orient(relative) {
      if (disposed || !relative) return;
      receiving = true;
      try {
        camera.position.copy(controls.target).addScaledVector(relative, base);
        controls.update();
        request();
      } finally {
        receiving = false;
      }
    },
    pick(clientX, clientY) {
      if (!parts?.update?.pick || disposed) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((clientX - r.left) * 2) / r.width - 1,
          1 - ((clientY - r.top) * 2) / r.height,
        ),
        camera,
      );
      return parts.update.pick(ray);
    },
    animate(on) {
      motion = on;
      watch();
    },
    active(on) {
      isActive = on;
      previous = null;
      if (on) {
        size();
        request();
      }
    },
    dispose() {
      disposed = true;
      parts.update?.dispose?.();
      cancelAnimationFrame(raf);
      observer.disconnect();
      mirror = null;
      controls.removeEventListener("change", orient);
      controls.dispose();
      document.removeEventListener("visibilitychange", watch);
      for (const obj of batched) obj.dispose();
      for (const obj of [
        boxMesh,
        roundMesh,
        ballMesh,
        ...shapes.values(),
        ...colors.values(),
      ])
        obj.dispose();
      padTexture.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
