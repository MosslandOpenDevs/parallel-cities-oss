import * as T from "three";
import { createView } from "./han-view.js";
import { deckMask } from "./deck.js";
import { sample } from "./rush-model.js";
import { number, tr } from "./site.js";
export function traffic(root, d) {
  const view = createView(root, d, {});
  const { camera, renderer, scene, mat, control } = view.trafficContext();
  renderer.setPixelRatio(1);
  // Keep at most one automatic frame in flight across the two viewports.
  // Explicit seeks and camera changes can still draw without waiting.
  const gl = renderer.getContext();
  let pending = null;
  function ready() {
    if (!pending) return true;
    if (gl.isContextLost()) {
      pending = null;
      return true;
    }
    if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    gl.deleteSync(pending);
    pending = null;
    return true;
  }
  const flags = deckMask(mat),
    nodes = d.nodes;
  const probe = new T.Object3D(),
    color = new T.Color(),
    projected = new T.Vector3();
  const parts = [
    [2.2, 0.95, 4.8, 0, 0, 0],
    [1.82, 0.78, 2.7, 0, 0.8, -0.14],
    [1.85, 0.3, 0.16, 0, 0.14, 2.4],
    [1.85, 0.34, 0.17, 0, 0.14, -2.4],
  ];
  const cars = parts.map(([w, h, z], i) => {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(w, h, z),
      new T.MeshBasicMaterial({ depthTest: false, depthWrite: false }),
      2040,
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 10 + i;
    scene.add(mesh);
    return mesh;
  });
  const labels = Array.from({ length: 6 }, () =>
    document
      .getElementById("overlay")
      .appendChild(document.createElement("span")),
  );
  const pins = [0, 1].map(() =>
    document.getElementById("overlay").appendChild(document.createElement("b")),
  );
  let tracking = false,
    dirty = true,
    person = -1;
  control.addEventListener("change", () => (dirty = true));
  control.addEventListener("start", () => {
    tracking = false;
    person = -1;
    document.getElementById("auto").setAttribute("aria-pressed", false);
  });
  new ResizeObserver(() => (dirty = true)).observe(root);
  function move(to, scale, blend = 1) {
    const target = new T.Vector3(to[0], 0, to[1]);
    const eye = target
      .clone()
      .add(new T.Vector3(scale * 0.18, scale, scale * 0.78));
    camera.position.lerp(eye, blend);
    control.target.lerp(target, blend);
    control.update();
    dirty = true;
  }
  function wide() {
    tracking = false;
    person = -1;
    move(
      [-650, 90],
      Math.min(
        5100,
        2900 * Math.max(1, (root.clientHeight * 2) / root.clientWidth),
      ),
    );
  }
  wide();
  function render(pair, t, closed, force, instant = false) {
    if (!force && !dirty) return;
    const w = root.clientWidth,
      h = root.clientHeight;
    const frames = pair.map((r) => {
      const waiting = new Map(),
        moving = [];
      let arrived = 0,
        queued = 0;
      for (const run of r.runs) {
        const pt = sample(run, t);
        if (!pt) {
          if (run.finish <= t) arrived++;
          continue;
        }
        const { j, wait, f } = pt;
        const a = nodes[run.path.ids[j]],
          b = nodes[run.path.ids[j + 1]];
        if (wait) {
          queued++;
          const e = run.path.edges[j];
          if (!waiting.has(e)) waiting.set(e, { a, b, n: 0 });
          waiting.get(e).n++;
        } else moving.push({ a, b, f, id: run.p.id });
      }
      return {
        arrived,
        queued,
        moving,
        groups: [...waiting.values()].sort((a, b) => b.n - a.n),
      };
    });
    if (tracking && frames[1].groups.length) {
      const q = frames[1].groups[0];
      move(q.a, 275, instant ? 1 : 0.055);
    }
    const positions =
      person < 0
        ? []
        : pair.map((r) => {
            const run = r.runs[person],
              pt = sample(run, t);
            if (!pt) return nodes[t >= run.finish ? run.p.end : run.p.start];
            const a = nodes[run.path.ids[pt.j]],
              b = nodes[run.path.ids[pt.j + 1]];
            return [a[0] + pt.f * (b[0] - a[0]), a[1] + pt.f * (b[1] - a[1])];
          });
    camera.aspect = w / (2 * h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setScissorTest(true);
    const zoom = control.getDistance(),
      scale = person >= 0 ? 1.7 : Math.min(6.5, Math.max(1.6, zoom / 440));
    frames.forEach(({ moving, groups }, side) => {
      pins[side].hidden = person < 0;
      if (person >= 0) {
        const run = pair[side].runs[person],
          pt = sample(run, t);
        const phase = !pt
          ? t >= run.finish
            ? tr("도착", "arrived", "到着")
            : tr("출발 전", "not left yet", "出発前")
          : pt.wait
            ? tr(
                "대기 " + Math.ceil(pt.wait) + "초",
                "waits " + Math.ceil(pt.wait) + " s",
                "待ち" + Math.ceil(pt.wait) + "秒",
              )
            : tr("이동 중", "driving", "走行中");
        pins[side].textContent = "#" + (person + 1) + " · " + phase;
        pins[side].style.left = 25 + side * 50 + "%";
        move(positions[side], 205, 1);
        camera.updateMatrixWorld();
      }
      flags.value.set(
        ...[0, 1, 2, 3].map((i) => (side && closed === i ? 1 : 0)),
      );
      let n = 0;
      function car(a, b, f, id, stop = false) {
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          angle = Math.atan2(dx, dz);
        const x = a[0] + dx * f,
          z = a[1] + dz * f;
        for (let i = 0; i < parts.length; i++) {
          const [, , , lx, ly, lz] = parts[i],
            offset = 1.35 * scale;
          probe.position.set(
            x + Math.sin(angle) * lz * scale - Math.cos(angle) * offset,
            8 + (ly + 1) * scale,
            z + Math.cos(angle) * lz * scale + Math.sin(angle) * offset,
          );
          probe.rotation.y = angle;
          probe.scale.setScalar(scale);
          probe.updateMatrix();
          cars[i].setMatrixAt(n, probe.matrix);
          cars[i].setColorAt(
            n,
            color.set(
              i === 0
                ? stop
                  ? "#fc273f"
                  : ["#ffd350", "#e6f6ff", "#54efff", "#8497f6"][id % 4]
                : i === 1
                  ? stop
                    ? "#941933"
                    : "#153350"
                  : i === 2
                    ? "#fffbe5"
                    : "#ff2546",
            ),
          );
        }
        n++;
      }
      for (const q of moving) car(q.a, q.b, q.f, q.id);
      // One aggregate marker per queue; labels give actual counts.
      for (const q of groups) car(q.a, q.b, 0, 0, true);
      for (const mesh of cars) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      const used = [];
      for (let i = 0; i < 3; i++) {
        const label = labels[side * 3 + i];
        label.hidden = true;
        label.textContent = "";
        const q = groups[i];
        if (!q || q.n < 3) continue;
        projected.set(q.a[0], 12, q.a[1]).project(camera);
        const x = ((projected.x + 1) * w) / 4,
          y = ((1 - projected.y) * h) / 2;
        if (
          x < 42 ||
          x > w / 2 - 42 ||
          y < 150 ||
          y > h - 25 ||
          Math.abs(projected.z) > 1 ||
          used.some(([u, v]) => Math.abs(x - u) < 62 && Math.abs(y - v) < 35)
        )
          continue;
        used.push([x, y]);
        label.hidden = false;
        label.textContent = tr(
          number(q.n) + "대",
          number(q.n) + " cars",
          number(q.n) + "台",
        );
        label.style.setProperty(
          "--glow",
          Math.min(42, Math.sqrt(q.n) * 2) + "px",
        );
        label.style.left = x + (side * w) / 2 + "px";
        label.style.top = y + "px";
      }
      renderer.setViewport((side * w) / 2, 0, w / 2, h);
      renderer.setScissor((side * w) / 2, 0, w / 2, h);
      renderer.render(scene, camera);
    });
    renderer.setScissorTest(false);
    if (pending) gl.deleteSync(pending);
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    dirty = false;
    return frames;
  }
  return {
    wide,
    ready,
    render,
    crossing(node) {
      person = -1;
      tracking = false;
      move(nodes[node], 350);
    },
    follow(i) {
      person = i;
      tracking = false;
      dirty = true;
    },
    track() {
      person = -1;
      tracking = true;
      dirty = true;
    },
    theme: (day) => view.theme(!day),
  };
}
