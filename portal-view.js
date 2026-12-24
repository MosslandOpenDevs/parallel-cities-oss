import { deckMask } from "./deck.js";
import * as T from "three";
import { createView } from "./han-view.js";
import { position } from "./flow-model.js";
import { gate } from "./portal-model.js";
import { tr } from "./site.js";
import { crossings } from "./words.js";
export function portalView(root, canvas, data, model) {
  const v = createView(root, data, {}),
    { camera, renderer, scene, mat, control } = v.trafficContext();
  control.enabled = false;
  const nodes = data.nodes,
    g = canvas.getContext("2d"),
    scratch = new T.Vector3();
  const cuts = [];
  nodes.forEach((a, i) =>
    a.slice(2).forEach((j) => {
      const k = gate(a, nodes[j]);
      if (i < j && k >= 0) cuts.push([k, a, nodes[j]]);
    }),
  );
  const flags = deckMask(mat);
  const buffers = [
    document.createElement("canvas"),
    document.createElement("canvas"),
  ];
  const matrices = [new T.Matrix4(), new T.Matrix4()];
  let w,
    h,
    logicalW,
    pixel,
    dirty = true,
    lastMask,
    lastDay,
    lastDual;
  function project(i, p, height = 14) {
    scratch.set(p[0], height, p[1]).applyMatrix4(matrices[i]);
    return [((scratch.x + 1) * logicalW) / 2, ((1 - scratch.y) * h) / 2];
  }
  function backdrop(i, mask, day, dual, center, follow, worlds, person) {
    const aspect = logicalW / h;
    const eye = dual ? center : [-535, 80];
    const height =
      (follow ? 900 : dual ? 2450 : 2560) *
      Math.max(1, (dual ? 1 : 1.62) / aspect);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.set(
      eye[0] + height * 0.13,
      height,
      eye[1] + height * (follow ? 0.58 : 0.76),
    );
    camera.lookAt(eye[0], 0, eye[1]);
    camera.updateMatrixWorld();
    matrices[i].multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    if (dual && !follow) {
      const path = worlds.flatMap((w) => w.routes[person]?.ids || []);
      for (let j = 0; j < 16; j++) {
        const points = path.map((n) => project(i, nodes[n]));
        if (
          points.every(
            ([x, y]) =>
              x > 22 && x < logicalW - 22 && y > h * 0.24 && y < h * 0.84,
          )
        )
          break;
        camera.position
          .sub(new T.Vector3(eye[0], 0, eye[1]))
          .multiplyScalar(1.13)
          .add(new T.Vector3(eye[0], 0, eye[1]));
        camera.updateMatrixWorld();
        matrices[i].multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        );
      }
    }

    flags.value.set(...[1, 2, 4, 8].map((b) => (mask & b ? 0 : 1)));
    v.theme(!day);
    renderer.setSize(Math.round(logicalW), h, false);
    renderer.render(scene, camera);
    const b = buffers[i];
    b.width = renderer.domElement.width;
    b.height = renderer.domElement.height;
    const ctx = b.getContext("2d");
    ctx.drawImage(renderer.domElement, 0, 0);
    if (i && !day) {
      ctx.fillStyle = "#54154726";
      ctx.fillRect(0, 0, b.width, b.height);
    }
  }
  function line(pts, color, width, glow = 0) {
    g.beginPath();
    for (const p of pts) g.lineTo(...p);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.shadowBlur = glow;
    g.shadowColor = color;
    g.stroke();
    g.shadowBlur = 0;
  }
  function dot(x, y, r, col) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = col;
    g.fill();
  }
  function tag(x, y, label, col) {
    if (x < 0 || x > logicalW || y < 0 || y > h) return;
    g.font = "bold 12px system-ui";
    g.textAlign = "center";
    const width = g.measureText(label).width + 18;
    x = Math.max(width / 2 + 3, Math.min(logicalW - width / 2 - 3, x));
    g.beginPath();
    g.roundRect(x - width / 2, y - 18, width, 25, 8);
    g.fillStyle = "#061327ef";
    g.fill();
    g.fillStyle = col;
    g.fillText(label, x, y);
  }
  function draw({ mask, worlds, day, dual, person, time, ratio, follow }) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    if (width !== w || height !== h || lastDual !== dual) {
      w = width;
      h = height;
      logicalW = dual ? w / 2 : w;
      pixel = Math.min(devicePixelRatio, 1.6);
      canvas.width = w * pixel;
      canvas.height = h * pixel;
      dirty = true;
    }
    g.setTransform(pixel, 0, 0, pixel, 0, 0);
    g.lineCap = g.lineJoin = "round";
    for (let i = 0; i < 2; i++) {
      const active = i ? mask : 15,
        routes = worlds[i].routes,
        r = routes[person],
        user = model.people[person],
        where = model.locate(r, person, time);
      const col = i ? "#ffae60" : "#49ffe2",
        ink = i ? "#ff7229" : "#00efd9";
      const a = nodes[user.start],
        b = nodes[user.end],
        mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (dirty || lastMask !== mask || lastDay !== day || (dual && follow))
        backdrop(
          i,
          active,
          day,
          dual,
          follow ? where : mid,
          dual && follow,
          worlds,
          person,
        );
      g.save();
      const split = Math.round(w * ratio);
      if (dual) g.translate(i * logicalW, 0);
      g.beginPath();
      g.rect(
        dual ? 0 : i ? split : 0,
        0,
        dual ? logicalW : i ? w - split : split,
        h,
      );
      g.clip();
      g.drawImage(buffers[i], 0, 0, logicalW, h);
      if (day) {
        g.fillStyle = "#0415313b";
        g.fillRect(0, 0, logicalW, h);
      }
      const glow = g.createLinearGradient(0, 0, 0, h);
      glow.addColorStop(0, "#03112999");
      glow.addColorStop(0.35, "#03112900");
      glow.addColorStop(0.78, "#03112900");
      glow.addColorStop(1, "#03112977");
      g.fillStyle = glow;
      g.fillRect(0, 0, logicalW, h);
      if (!dual) {
        for (const [k, u, v] of cuts)
          if (active & (1 << k)) {
            const pts = [project(i, u), project(i, v)];
            line(pts, ink, 3, 12);
            line(pts, "white", 1);
          }
      }
      for (let j = 0; j < Math.min(680, routes.length); j++) {
        const trip = routes[j];
        if (!trip) continue;
        const pt = position(nodes, trip, time);
        if (!pt) continue;
        const [x, y] = project(i, pt);
        if (x < 0 || x > logicalW || y < 0 || y > h) continue;
        const tail = position(nodes, trip, Math.max(trip.at[0], time - 6));
        line([project(i, tail), [x, y]], i ? "#ff9b4e9c" : "#2effe4aa", 1.7);
        dot(x, y, 1.3, "#fff");
      }
      if (!dual && !active) {
        for (const p of model.people.slice(0, 680)) {
          const [x, y] = project(i, nodes[p.start]);
          dot(x, y, 5, "#ff7d4229");
          dot(x, y, 1.65, "#ffae78");
        }
      }
      if (dual && r) {
        const path = r.ids.map((n) => project(i, nodes[n], 20));
        line(path, "#031026", 8);
        line(path, ink, 4, 9);
        const done = path.filter((_, j) => r.at[j] <= time);
        done.push(project(i, where, 20));
        line(done, "white", 2);
      }
      if (dual) {
        const [x, y] = project(i, where, 20),
          [u, z] = project(i, b, 20);
        tag(u, z - 17, tr("직장", "Work", "職場"), "#fff");
        dot(u, z, 5, "white");
        dot(x, y, 18 + 4 * Math.sin(time * 0.23), ink + "4a");
        dot(x, y, 11, "#041324");
        dot(x, y, 8, col);
        dot(x, y, 4, "white");
        tag(
          x,
          // On a phone the cards cover the top of the map.
          w < 700 && y < 150 ? y + 42 : y - 28,
          !r
            ? tr("집", "Home", "家")
            : time < user.depart
              ? tr("출발 전", "Not left yet", "出発前")
              : time >= r.at.at(-1)
                ? tr("도착", "Arrived", "到着")
                : user.id > 680
                  ? tr("나", "You", "自分")
                  : tr("시민 ", "Person ", "市民 ") + user.id,
          col,
        );
      } else {
        for (const [k, x, y] of [
          [0, -805, 200],
          [1, -120, -255],
          [2, 305, -845],
        ]) {
          const name = tr(...crossings[k]).replace(/^the /, "");
          const [l, m] = project(i, [x, y]);
          if (w > 700 && Math.abs(l - w * ratio) > 55)
            tag(
              l,
              m - 13,
              name + (active & (1 << k) ? "" : " ×"),
              active & (1 << k) ? col : "#ffb48d",
            );
        }
      }
      g.restore();
    }
    if (!dual) {
      const x = w * ratio;
      const halo = g.createLinearGradient(x - 55, 0, x + 55, 0);
      for (const [p, col] of [
        [0, "#14efff00"],
        [0.48, "#28fff54f"],
        [0.5, "#fff"],
        [0.52, "#f868b855"],
        [1, "#ff974400"],
      ])
        halo.addColorStop(p, col);
      g.fillStyle = halo;
      g.fillRect(x - 55, 0, 110, h);
      for (let j = 0; j < 94; j++) {
        const f = ((j * 319 + time * 1.6) % 137) / 137;
        dot(
          x + Math.sin(j * 37 + time * 0.05) * f * 38,
          (j * 197 - time * 1.4 + h * 50) % h,
          1.5 * (1 - f),
          "#ffffffb0",
        );
      }
    }
    dirty = false;
    lastMask = mask;
    lastDay = day;
    lastDual = dual;
  }
  return {
    draw,
    nearest(x, y) {
      let id = null,
        best = 34;
      for (let i = 0; i < nodes.length; i++) {
        const [a, b] = project(0, nodes[i], 4);
        const distance = Math.hypot(a - x, b - y);
        if (distance < best) {
          id = i;
          best = distance;
        }
      }
      return id;
    },
    pin(id) {
      if (id == null) return;
      const [x, y] = project(0, nodes[id], 4);
      dot(x, y, 10, "#071320");
      dot(x, y, 6, "#ffec7c");
      tag(x, y - 20, tr("출발", "Start", "出発"), "#ffec7c");
    },
    invalidate() {
      dirty = true;
    },
  };
}
