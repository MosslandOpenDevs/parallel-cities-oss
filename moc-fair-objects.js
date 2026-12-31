import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const white = 0xf6f7ed,
  steel = 0x95b9bb,
  ink = 0x18364a,
  slate = 0x36526b,
  grey = 0x708799;
export const mint = 0x62eedb,
  teal = 0x027c72,
  copper = 0xc87834,
  gold = 0xffbc38,
  coral = 0xff6940,
  blue = 0x4c7ddd;
export const tau = Math.PI * 2;
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const states = {
  ready: mint,
  held: gold,
  partial: 0xff955b,
  mismatch: coral,
  off: grey,
};
export function tools() {
  const light = new Map(),
    lit = new Map(),
    forms = new Map(),
    instances = [],
    textures = new Set();
  const basic = (color) => {
    if (!light.has(color)) light.set(color, new T.MeshBasicMaterial({ color }));
    return light.get(color);
  };
  const paint = (color) => {
    if (typeof color === "object") return color;
    if (!lit.has(color))
      lit.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: color === gold ? 0.42 : 0.72,
          metalness: color === gold ? 0.31 : 0.048,
        }),
      );
    return lit.get(color);
  };
  const emit = (color = mint) => new T.MeshBasicMaterial({ color });
  const geometry = (name, fun) => {
    if (!forms.has(name)) forms.set(name, fun());
    return forms.get(name);
  };
  function under(p, obj, x = 0, y = 0, z = 0) {
    p.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const group = (p, ...args) => under(p, new T.Group(), ...args);
  function part(p, shape, x, y, z, dx, dy, dz, mat, ray = true) {
    const m = under(p, new T.Mesh(shape, paint(mat)), x, y, z);
    m.scale.set(dx, dy, dz);
    m.castShadow = ray && !m.material.isMeshBasicMaterial;
    m.receiveShadow = ray;
    return m;
  }
  function box(parent, x, y, z, w, h, d, tone, r = 0) {
    const geo = r
      ? geometry(
          [w, h, d, r].join("|"),
          () => new RoundedBoxGeometry(w, h, d, 2, r),
        )
      : geometry("box", () => new T.BoxGeometry());
    return part(parent, geo, x, y, z, r ? 1 : w, r ? 1 : h, r ? 1 : d, tone);
  }
  function tube(parent, x, y, z, r, h, tone, r1 = r, n = 30) {
    const ratio = r1 / r;
    const g = geometry(
      "c" + ratio + "-" + n,
      () => new T.CylinderGeometry(ratio, 1, 1, n),
    );
    return part(parent, g, x, y, z, r, h, r, tone);
  }
  function ball(parent, x, y, z, r, tone) {
    const g = geometry("sphere", () => new T.SphereGeometry(1, 18, 12));
    return part(parent, g, x, y, z, r, r, r, tone);
  }
  function rim(parent, x, y, z, r, d, tone, upright = false) {
    const g = geometry("o" + d / r, () => new T.TorusGeometry(1, d / r, 8, 48));
    const m = part(parent, g, x, y, z, r, r, r, tone);
    if (!upright) m.rotation.x = tau / 4;
    return m;
  }
  function strut(parent, a, b, r, tone) {
    const d = b.clone().sub(a),
      v = b.clone().lerp(a, 0.5);
    const obj = tube(parent, v.x, v.y, v.z, r, d.length(), tone, r, 10);
    obj.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
    return obj;
  }
  function line(parent, nodes, r, tone) {
    const path = new T.CatmullRomCurve3(
      nodes.map((p) => vec(...p)),
      false,
      "centripetal",
    );
    const mesh = part(
      parent,
      new T.TubeGeometry(path, 64, r, 7, false),
      0,
      0,
      0,
      1,
      1,
      1,
      tone,
    );
    return { path, mesh };
  }
  function screen(parent, x, y, z, w, h, pw = 624, ph = 152) {
    const el = document.createElement("canvas");
    el.width = pw;
    el.height = ph;
    const ctx = el.getContext("2d");
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    textures.add(map);
    const g = geometry("quad", () => new T.PlaneGeometry());
    const material = new T.MeshBasicMaterial({ map, side: T.FrontSide });
    const panel = part(parent, g, x, y, z, w, h, 1, material, false);
    let last = null;
    function write(key, fn) {
      if (key === last) return;
      last = key;
      ctx.save();
      ctx.clearRect(0, 0, pw, ph);
      fn(ctx, pw, ph);
      ctx.restore();
      map.needsUpdate = true;
    }
    return { panel, write };
  }
  function plate(parent, x, y, z, w, h, ink = 0x18364a) {
    box(parent, x, y, z - 0.051, w + 0.12, h + 0.105, 0.112, ink, 0.046);
    const s = screen(
      parent,
      x,
      y,
      z + 0.011,
      w,
      h,
      640,
      Math.floor((h * 640) / w),
    );
    return (top, fg = "#f1fff7", size = 0.715, bg = "#122b40") => {
      s.write([top, fg, size, bg].join("/"), (ctx, a, b) => {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, a, b);
        ctx.font = `720 ${Math.floor(b * size)}px system-ui,-apple-system,"Apple SD Gothic Neo","Hiragino Kaku Gothic ProN",sans-serif`;
        ctx.fillStyle = fg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(top, a * 0.5, b * 0.493, a - 30);
      });
    };
  }
  // Static repeated details are batched without including moving or textured parts.
  function batch(group) {
    group.updateWorldMatrix(true, true);
    const inv = group.matrixWorld.clone().invert(),
      parts = new Map();
    group.traverse((n) => {
      if (
        !n.isMesh ||
        n.material.map ||
        n.userData.unique ||
        n.material.transparent
      )
        return;
      const id = n.geometry.uuid + "-" + n.material.uuid;
      if (!parts.has(id)) parts.set(id, []);
      parts.get(id).push(n);
    });
    for (const a of parts.values()) {
      if (a.length < 3) continue;
      const mesh = new T.InstancedMesh(a[0].geometry, a[0].material, a.length);
      a.forEach((node, i) => {
        mesh.setMatrixAt(
          i,
          new T.Matrix4().multiplyMatrices(inv, node.matrixWorld),
        );
        node.removeFromParent();
      });
      mesh.castShadow = a[0].castShadow;
      mesh.receiveShadow = a[0].receiveShadow;
      instances.push(mesh);
      group.add(mesh);
    }
  }
  function dispose(root) {
    const gs = new Set(forms.values()),
      ms = new Set([...lit.values(), ...light.values()]);
    root.traverse((m) => {
      if (m.geometry) gs.add(m.geometry);
      if (m.material) ms.add(m.material);
    });
    for (const m of gs) m.dispose();
    for (const m of ms) m.dispose();
    for (const t of textures) t.dispose();
    for (const i of instances) i.dispose();
    root.removeFromParent();
  }
  return {
    group,
    box,
    tube,
    rim,
    strut,
    line,
    part,
    basic,
    paint,
    emit,
    ball,
    screen,
    plate,
    batch,
    dispose,
  };
}
export function robot(k, parent, x, y, z) {
  const { group, box, tube, basic, emit } = k;
  const body = group(parent, x, y, z);
  const rimLight = emit();
  tube(body, 0, 0.12, 0, 0.65, 0.142, ink, 0.71, 44);
  tube(body, 0, 0.26, 0, 0.75, 0.23, white, 0.77, 44);
  tube(body, 0, 0.404, 0, 0.755, 0.054, rimLight, 0.742, 48);
  tube(body, 0, 0.511, 0, 0.75, 0.18, white, 0.65, 48);
  for (const flip of [-1, 1]) {
    const side = group(body, flip * 0.665, 0.232, 0);
    side.rotation.z = tau / 4;
    tube(side, 0, 0, 0, 0.245, 0.19, ink);
    tube(side, 0, -flip * 0.108, 0, 0.135, 0.036, steel);
    for (let i = -2; i <= 2; i++)
      box(
        body,
        i * 0.086,
        0.505,
        0.698 - Math.abs(i) * 0.01,
        0.04,
        0.056,
        0.036,
        slate,
        0.011,
      );
  }
  tube(body, 0, 0.755, 0, 0.51, 0.49, slate, 0.44);
  tube(body, 0, 0.83, 0, 0.529, 0.456, white, 0.484);
  box(body, 0, 0.836, 0.47, 0.422, 0.22, 0.097, ink, 0.042);
  const cells = Array.from({ length: 5 }, (_, i) =>
    box(
      body,
      (i - 2) * 0.069,
      0.836,
      0.526,
      0.048,
      0.113,
      0.022,
      emit(),
      0.008,
    ),
  );
  tube(body, 0, 1.094, 0, 0.39, 0.21, ink, 0.365);
  const head = group(body, 0, 1.493, 0);
  box(head, 0, 0.01, 0, 1.29, 0.758, 1.03, white, 0.245);
  box(head, 0, 0.008, 0.354, 1.19, 0.597, 0.44, ink, 0.182);
  box(head, 0, 0.034, 0.471, 1.07, 0.45, 0.248, basic(0x0a2538), 0.109);
  const eyes = [];
  for (const sign of [-1, 1]) {
    eyes.push(
      box(
        head,
        sign * 0.231,
        0.05,
        0.598,
        0.119,
        0.224,
        0.028,
        rimLight,
        0.035,
      ),
    );
    const part = group(head, sign * 0.622, -0.02, 0);
    part.rotation.z = tau / 4;
    tube(part, 0, 0, 0, 0.189, 0.075, slate);
    tube(part, 0, -sign * 0.048, 0, 0.118, 0.036, rimLight);
  }
  tube(head, 0, 0.415, -0.092, 0.223, 0.061, slate);
  tube(head, 0, 0.469, -0.092, 0.193, 0.084, rimLight);
  tube(head, 0, 0.515, -0.092, 0.202, 0.043, white, 0.182);
  body.rotation.y = -0.27;
  function update({ time: t, ratio = 1, color = mint }) {
    rimLight.color.setHex(color);
    cells.forEach((item, i) =>
      item.material.color.setHex((i + 0.5) / 5 <= ratio ? color : 0x355166),
    );
    const blink = Math.sin(t * 2.14) > 0.987;
    eyes.forEach((eye) => (eye.scale.y = blink ? 0.22 : 1));
    head.position.y = 1.493 + 0.018 * Math.sin(t * 2.415);
    head.rotation.y = Math.sin(t * 0.75) * 0.255;
    head.rotation.z = Math.sin(t * 1.52) * 0.042;
  }
  return { body, update };
}
export function dial(k, host, x, y, z, r, style = 0) {
  const { group, tube, box, ball, rim, basic } = k;
  const clock = group(host, x, y, z);
  const mid = tube(
    clock,
    0,
    0,
    -0.126,
    r * 1.03,
    0.262,
    style ? steel : ink,
    r * 1.03,
    52,
  );
  mid.rotation.x = tau / 4;
  const face = tube(
    clock,
    0,
    0,
    0.012,
    r * 0.923,
    0.048,
    basic(style ? 0xeafffc : 0xf9edcb),
    r * 0.923,
    50,
  );
  face.rotation.x = tau / 4;
  rim(clock, 0, 0, 0.026, r * 0.922, r * 0.035, style ? teal : copper, true);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      hw = j % 3 === 0;
    box(
      clock,
      Math.sin(a) * r * 0.756,
      Math.cos(a) * r * 0.756,
      0.066,
      r * (hw ? 0.062 : 0.035),
      r * (hw ? 0.194 : 0.092),
      0.03,
      ink,
    ).rotation.z = -a;
  }
  const h = group(clock, 0, 0, 0.094),
    m = group(clock, 0, 0, 0.112);
  box(h, 0, r * 0.207, 0, r * 0.094, r * 0.526, 0.047, basic(ink), 0.012);
  box(
    m,
    0,
    r * 0.3,
    0.022,
    r * 0.061,
    r * 0.78,
    0.035,
    basic(style ? teal : 0xc44627),
    0.01,
  );
  ball(clock, 0, 0, 0.184, r * 0.094, ink);
  return {
    clock,
    update(stamp) {
      h.rotation.z = (-(stamp.hour + stamp.min / 60) * tau) / 12;
      m.rotation.z = (-stamp.min * tau) / 60;
    },
  };
}
