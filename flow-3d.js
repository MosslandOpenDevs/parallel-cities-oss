import * as T from "three";
import { createView } from "./han-view.js";
import { position } from "./flow-model.js";
import { valueColor } from "./flow-map.js";
export function sky(root, data, exp) {
  const view = createView(root, data, exp);
  const { camera, control, group } = view.trafficContext();
  view.compare(true);
  let clouds = [];
  const nodes = data.nodes;
  function configure(stats, day) {
    view.theme(!day);
    group.children.forEach((o) => {
      o.material.dispose();
      o.geometry.dispose();
    });
    group.clear();
    const cap = Math.max(...stats.map((s) => s.counts.at(-1).count));
    clouds = stats.map((stat, i) => {
      const coords = [],
        colors = [];
      for (const { a, b, count } of stat.counts) {
        const [u, v] = nodes[a],
          [x, y] = nodes[b],
          len = Math.hypot(x - u, y - v);
        const ratio = Math.sqrt(count / cap),
          width = 3 + ratio * 12;
        const dx = ((y - v) / len) * width,
          dz = ((u - x) / len) * width;
        const tint = new T.Color(valueColor(ratio, 1, "flow"));
        for (const [px, py, k] of [
          [u, v, 1],
          [x, y, 1],
          [u, v, -1],
          [u, v, -1],
          [x, y, 1],
          [x, y, -1],
        ]) {
          coords.push(px + dx * k, 12, py + dz * k);
          colors.push(tint.r, tint.g, tint.b);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute(
        "position",
        new T.Float32BufferAttribute(coords, 3),
      );
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      const roads = new T.Mesh(
        geometry,
        new T.MeshBasicMaterial({
          side: T.DoubleSide,
          vertexColors: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      roads.userData.mask = 1 << i;
      roads.renderOrder = 2;
      group.add(roads);
      const dots = new T.BufferGeometry(),
        xyz = new T.BufferAttribute(
          new Float32Array(stat.routes.length * 3),
          3,
        );
      dots.setAttribute("position", xyz);
      const shader = new T.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader: `void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(49000./(-p.z),7.,26.);gl_Position=projectionMatrix*p;}`,
        fragmentShader: `void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(1.),vec3(.03,.35,.54),smoothstep(.12,.2,d)),1.-smoothstep(.12,.48,d));}`,
      });
      const particles = new T.Points(dots, shader);
      particles.userData.mask = 1 << i;
      particles.frustumCulled = false;
      particles.renderOrder = 3;
      group.add(particles);
      return { stat, xyz, dots };
    });
  }
  function reset() {
    // A phone shows the river and its banks rather than the whole width.
    const factor = Math.min(
      1.6,
      Math.max(1, (root.clientHeight * 2) / root.clientWidth),
    );
    control.target.set(-610, 0, 245);
    camera.position.set(540 * factor - 610, 3550 * factor, 2850 * factor + 245);
    control.maxDistance = 11500;
    control.update();
  }
  function paint(t, force) {
    const values = clouds.map(({ stat, xyz, dots }) => {
      let moving = 0,
        arrived = 0;
      for (const r of stat.routes) {
        const p = position(nodes, r, t);
        if (p) xyz.setXYZ(moving++, p[0], 30, p[1]);
        else if (t >= r.at.at(-1)) arrived++;
      }
      xyz.needsUpdate = true;
      dots.setDrawRange(0, moving);
      return { moving, arrived };
    });
    view.draw(0, force);
    return values;
  }
  function zoom(k) {
    camera.position.sub(control.target).multiplyScalar(k).add(control.target);
    control.update();
  }
  return { configure, paint, reset, zoom, idle: () => view.draw(0, false) };
}
