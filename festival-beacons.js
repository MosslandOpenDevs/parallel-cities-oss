import * as T from "three";
import { has } from "./festival-model.js";
const { PI, sin } = Math;
const point = () => new T.Vector3();
const yAxis = new T.Vector3(0, 1, 0);
const glowMap = () => {
  const el = document.createElement("canvas");
  el.width = el.height = 128;
  const c = el.getContext("2d"),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [x, b] of [
    [0, 1],
    [0.13, 0.96],
    [0.22, 0.48],
    [0.38, 0.24],
    [0.7, 0.05],
    [1, 0],
  ])
    g.addColorStop(x, "rgba(255,255,255," + b + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
};
function node(scene, shape, tint, unlit = false) {
  const material = unlit
    ? new T.MeshBasicMaterial({ color: tint })
    : new T.MeshStandardMaterial({
        color: tint,
        roughness: 0.67,
        metalness: 0.12,
      });
  const m = new T.Mesh(shape, material);
  scene.add(m);
  return m;
}
const cylinder = (target, size, color, flat = false) =>
  node(target, new T.CylinderGeometry(size, size, 1, 12), color, flat);
const sphere = (parent, size, tint, lit = false) =>
  node(parent, new T.SphereGeometry(size, 18, 12), tint, lit);
function line(m, a, b) {
  const v = point().subVectors(b, a),
    d = v.length();
  m.visible = d > 0.001;
  m.position.lerpVectors(a, b, 0.5);
  m.scale.y = d;
  if (m.visible) m.quaternion.setFromUnitVectors(yAxis, v.normalize());
}
function ring(parent, r, tint, wire = 0.045) {
  const mesh = node(parent, new T.TorusGeometry(r, wire, 6, 52), tint, true);
  mesh.rotation.x = -PI / 2;
  return mesh;
}
function halo(map, parent) {
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: 0xffcd50,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  parent.add(glow);
  return glow;
}
function stand(group, colour) {
  const tripod = new T.Group();
  group.add(tripod);
  const feet = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * PI) / 3;
    const leg = cylinder(tripod, 0.073, 0x1d3041);
    line(
      leg,
      new T.Vector3(0, 1.48, 0),
      new T.Vector3(0.76 * Math.sin(a), -0.16, 0.76 * Math.cos(a)),
    );
    feet.push(leg);
  }
  const stage = cylinder(tripod, 0.94, colour);
  stage.scale.y = 0.31;
  stage.position.y = -0.02;
  const body = node(tripod, new T.BoxGeometry(1.32, 0.85, 0.89), colour);
  body.position.y = 1.78;
  const base = cylinder(tripod, 0.42, 0x223343);
  const glass = cylinder(tripod, 0.29, 0x82fbfb, true);
  for (const [m, z, h] of [
    [base, 0.53, 0.61],
    [glass, 0.849, 0.06],
  ]) {
    m.rotation.x = PI / 2;
    m.position.set(0.13, 1.78, z);
    m.scale.y = h;
  }
  const top = node(tripod, new T.BoxGeometry(0.52, 0.18, 0.48), 0xecf5e1);
  top.position.set(-0.21, 2.26, 0);
  const badge = ring(tripod, 1, 0xeefcfb, 0.079);
  badge.position.y = 0.18;
  return { tripod, badge };
}
export function beacons(floor, through, night) {
  const group = new T.Group(),
    map = glowMap();
  const colours = night
    ? [0x53d6b1, 0x89beff, 0xf0bb6f]
    : [0x047868, 0x215698, 0xb45523];
  const cameras = through ? [] : colours.map((c) => stand(group, c));
  const objects = Array.from({ length: 7 }, () => {
    const unit = new T.Group();
    group.add(unit);
    const lamp = sphere(unit, through ? 0.102 : 0.514, 0xffed9b, true);
    const glow = halo(map, unit);
    const pole = cylinder(unit, through ? 0.008 : 0.065, 0xf4fffa, true);
    const base = ring(unit, 0.537, 0xffdb91, 0.051);
    const collar = ring(unit, 0.634, 0x00364b, 0.095);
    base.visible = collar.visible = !through;
    return { unit, lamp, base, pole, collar, glow };
  });
  const aim = ring(group, 1.23, 0xf8e393, 0.086);
  const spot = halo(map, group);
  const packet = sphere(group, 0.242, 0xffffff, true);
  const beam = cylinder(group, 0.083, 0x19ffe5, true);
  const gate = ring(group, 0.74, 0xff563c, 0.109);
  const dashed = new T.Line(
    new T.BufferGeometry().setFromPoints([point(), point()]),
    new T.LineDashedMaterial({
      color: 0xff764b,
      depthTest: false,
      depthWrite: false,
      dashSize: 0.48,
      gapSize: 0.31,
      transparent: true,
      opacity: 0.94,
    }),
  );
  group.add(dashed);
  dashed.renderOrder = 4;
  const gradient = sphere(group, 0.389, 0xff5228, true);
  const ringSet = Array.from({ length: 2 }, () =>
    ring(group, 0.7, 0x67f8ff, 0.054),
  );
  for (const m of [aim, gate, gradient, ...ringSet]) {
    m.material.depthTest = false;
    m.material.depthWrite = false;
    m.material.transparent = true;
    m.renderOrder = 6;
  }
  let data = null;
  function sync(s) {
    const eye = floor.position(s.shot.position, 4);
    const points = s.r.show.lamps.map((p) =>
      floor.position(p, s.config.height),
    );
    const origins = s.cameras.map((q) => floor.position(q.position, 4));
    const active = s.config.light - 1;
    const colour = through ? 0xffdc54 : night ? 0x5cfff4 : 0x23ffff;
    cameras.forEach(({ tripod, badge }, i) => {
      tripod.position.copy(floor.position(s.cameras[i].position));
      tripod.lookAt(points[3].x, tripod.position.y, points[3].z);
      badge.material.color.setHex(i === s.at ? 0xffffff : colours[i]);
      tripod.scale.setScalar(i === s.at ? 1.37 : 1);
    });
    objects.forEach(({ unit, lamp, base, pole, collar, glow }, i) => {
      const on = has(s.masks[s.at], i);
      const tint = on ? 0xffd139 : 0xff7846;
      unit.visible = !through || on;
      const center = points[i];
      const ground = floor.position(s.r.show.lamps[i]);
      line(pole, ground, center);
      pole.material.color.setHex(on ? 0xfff5a0 : 0xff8755);
      pole.visible = !through;
      lamp.position.copy(center);
      lamp.material.color.setHex(on ? 0xfffcc7 : 0xff673b);
      glow.position.copy(center);
      glow.material.color.setHex(tint);
      base.position.copy(ground);
      base.position.y += 0.08;
      collar.position.copy(center);
      collar.material.color.setHex(on ? 0xa6640a : 0x9d361d);
    });
    const signal = points[active];
    const end = s.hit ? floor.position([s.hit.x, s.hit.y]) : signal;
    line(beam, eye, end);
    beam.material.color.setHex(colour);
    aim.material.color.setHex(s.hit ? 0xff643d : 0xfff28f);
    const face = !through;
    aim.position.copy(signal);
    aim.visible = face || !s.hit;
    gradient.visible = gate.visible = dashed.visible = face && !!s.hit;
    packet.visible = spot.visible = beam.visible = face;
    if (s.hit) {
      gate.position.copy(end);
      gradient.position.copy(end);
      dashed.geometry.setFromPoints([end, signal]);
      dashed.geometry.computeBoundingSphere();
      dashed.computeLineDistances();
    }
    ringSet.forEach((r) => {
      r.visible = face;
      r.material.color.setHex(s.hit ? 0xff5022 : colour);
      r.position.copy(end);
    });
    data = { eye, signal, end, points, origins, active };
    return data;
  }
  function draw(t, camera, h) {
    if (!data) return;
    const { eye, signal, end, active } = data;
    const radians = (2 * Math.tan((camera.fov * PI) / 360)) / Math.max(100, h);
    const span = (p) => camera.position.distanceTo(p) * radians;
    const phase = (t * 0.64) % 1;
    if (!through) {
      const radius = span(end);
      const width = Math.max(0.46, radius * 3.4);
      const k = Math.max(0.93, span(eye) * 3.4);
      beam.scale.x = beam.scale.z = k;
      packet.position.lerpVectors(eye, end, 0.035 + 0.95 * phase);
      packet.scale.setScalar(Math.max(0.99, span(packet.position) * 8.2));
      spot.position.copy(packet.position);
      spot.scale.setScalar(k * 3.3);
      gradient.scale.setScalar(width * 2.45);
      gate.scale.setScalar(width * 2.96);
      gate.quaternion.copy(camera.quaternion);
      ringSet.forEach((r, i) => {
        const f = (phase + 0.5 * i) % 1;
        r.scale.setScalar(width * (3.2 + 4.7 * f));
        r.material.opacity = 0.86 * (1 - f);
        r.quaternion.copy(camera.quaternion);
      });
    }
    aim.quaternion.copy(camera.quaternion);
    aim.scale.setScalar(
      Math.max(through ? 0.082 : 0.67, span(signal) * (through ? 9 : 6.7)) *
        (1 + 0.068 * sin(t * 4)),
    );
    objects.forEach(({ lamp, glow, collar }, i) => {
      const px = span(lamp.position);
      const size = through
        ? Math.min(0.23, Math.max(0.055, px * (i === active ? 6.4 : 4.2)))
        : Math.min(0.96, Math.max(0.37, px * 3.87));
      const z = 1 + 0.025 * sin(t * 4.9 + 0.3 * i);
      const pixel = size * z;
      lamp.scale.setScalar(pixel / (through ? 0.102 : 0.514));
      glow.scale.setScalar(pixel * (through ? 10.2 : 8.8));
      glow.material.opacity = (i === active ? 0.96 : 0.72) + 0.04 * sin(t * 4);
      collar.scale.setScalar(pixel / 0.51);
      collar.quaternion.copy(camera.quaternion);
    });
  }
  return { group, sync, draw, map };
}
