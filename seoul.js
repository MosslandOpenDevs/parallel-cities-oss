import { skyline } from "./skyline.js";
import { readJamsil, example } from "./open-city.js";
import { createView } from "./han-view.js";
import { experiment } from "./han-model.js";
const $ = (id) => document.getElementById(id);
async function init() {
  const [data, city] = await Promise.all(
    ["seoul.json", "city.json"].map((f) => fetch(f).then((r) => r.json())),
  );
  const exp = experiment(data, city),
    view = createView($("world"), data, exp);
  let flying = null,
    night = false,
    cam = "river",
    running = true,
    distance = 0,
    end = 0,
    keys = exp.votes.map((r) => r.winner),
    manual = false;
  const trip = () => exp.trips[$("person").selectedIndex];
  const minutes = (m) => ((m * 0.06) / Number($("speed").value)).toFixed(1);
  const km = (m) => (m / 1000).toFixed(2) + " km";
  $("person").replaceChildren(
    ...exp.trips.map((t, i) => new Option("가상 통행 #0" + (i + 1))),
  );
  const original = data.buildings.slice(0,data.openCityCount);
  const demand = skyline(data.nodes, original);
  let rows = original, visible = true, highlight = false, revision = 0;
  let variant = "기본";
  function curtain() {
    const active = rows !== original && visible && !split;
    $("curtain").hidden = !active;
    $("curtain").style.setProperty("--cut", $("cut").value+"%");
    $("variant").textContent = variant;
    view.curtain(active ? Number($("cut").value)/100 : null);
  }
  $("cut").oninput = () => { curtain(); paint(); };
  function preview(next, name) {
    if (split) $("split").click();
    variant = name;
    $("cut").value = 50;
    visible = highlight = true;
    layer(next);
    camera("tower");
  }
  $("double").onclick = () => {
    revision++;
    $("layerError").textContent = "";
    preview(original.map(([h,b,s,p]) => [h*2,b*2,s,p]), "합성 200%");
  };
  $("half").onclick = () => {
    revision++;
    $("layerError").textContent = "";
    preview(original.map(([h,b,s,p]) => [h/2,b/2,s,p]), "합성 50%");
  };
  const dialog = $("cityDialog");
  const frame = $("cityFrame");
  let resume;
  $("flightCity").onclick = () => {
    resume = running;
    running = false;
    camera("tower");
    $("flightName").textContent = variant+" · 항공 형상 "+rows.length+"개";
    dialog.showModal();
    frame.src = "street.html#jamsil-flight";
  };
  window.addEventListener("message", e => {
    if (dialog.open && e.source === frame.contentWindow &&
        e.origin === location.origin && e.data === "jamsil-ready")
      e.source.postMessage({type:"jamsil",map:example(rows).map,variant,night},location.origin);
  });
  $("closeCity").onclick = () => dialog.close();
  dialog.onclose = () => {
    frame.removeAttribute("src");
    running = resume;
    paint();
  };
  function layer(next) {
    if (next) {rows = next; demand(rows);}
    curtain();
    $("flightCity").disabled = !visible;
    view.jamsil(next, visible, highlight, rows !== original);
    $("accent").setAttribute("aria-pressed", highlight);
    $("visible").setAttribute("aria-pressed", visible);
    $("visible").textContent = visible ? "건물 숨기기" : "건물 표시";
    $("layerInfo").textContent = variant +
      " · "+rows.length+"개 · 최고 "+Math.max(...rows.map(r=>r[0]))+" m" +
      (visible ? "" : " · 숨김");
    $("meta").textContent = $("layerInfo").textContent+" · 표시 형상 " +
      (data.buildings.length-original.length+(visible ? rows.length : 0)).toLocaleString()+
      "개 · 연결 도로 지점 "+data.nodes.length.toLocaleString()+"개 · © OpenStreetMap contributors / ODbL 1.0";
    paint();
  }
  $("accent").onclick = () => {
    highlight = !highlight;
    visible = true;
    if (highlight) camera("tower");
    layer();
  };
  $("visible").onclick = () => { visible = !visible; layer(); };
  $("restoreCity").onclick = () => {
    revision++;
    $("layerError").textContent = "";
    visible = true;
    highlight = false;
    variant = "기본";
    layer(original);
  };
  $("importCity").onclick = () => $("cityFile").click();
  $("cityFile").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    const token = ++revision;
    try {
      if (file.size > 5000000) throw Error("5 MB 이하 JSON을 선택하세요.");
      const next = readJamsil(JSON.parse(await file.text()));
      if (token !== revision) return;
      $("layerError").textContent = "";
      preview(next,"로컬");
    } catch (err) {
      if (token === revision) $("layerError").textContent =
        err instanceof SyntaxError ? "JSON 형식을 확인하세요." : err.message;
    }
  };
  $("sampleCity").onclick = () => {
    const a = document.createElement("a");
    const sample = {...example(original), attribution:data.attribution, example:true};
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sample)],{type:"application/json"}));
    a.download = "jamsil-example.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  function camera(key) {
    flying = null;
    $("film").textContent = "▶ 비행";
    cam = key;
    view.cameraAt(key, trip(), Math.max(...rows.map(r => r[0])));
    document
      .querySelectorAll("[data-cam]")
      .forEach((b) => b.classList.toggle("active", b.dataset.cam === key));
  }
  document
    .querySelectorAll("[data-cam]")
    .forEach((b) => (b.onclick = () => camera(b.dataset.cam)));
  function paint(force = true) {
    view.draw(distance, force);
    $("time").value = distance;
    $("clock").textContent = "출발 후 " + minutes(distance) + "분";
    $("play").textContent = running
      ? "일시정지"
      : distance >= end
        ? "다시 재생"
        : "재생";
    keys.forEach((k, i) => {
      const left = trip()[k].meters - distance;
      $("status" + i).textContent = left <= 0 ? "도착 ✓" : km(left) + " 남음";
    });
  }
  let split = false;
  function sync() {
    document
      .querySelectorAll("#splitLabels b")
      .forEach(
        (el, i) =>
          (el.textContent =
            (keys[i] === "base" ? "기존 도로" : keys[i] + " 가상교") +
            "  ·  " +
            minutes(trip()[keys[i]].meters) +
            "분"),
      );
  }
  $("split").onclick = () => {
    split = !split;
    view.compare(split);
    curtain();
    $("map").classList.toggle("split", split);
    $("split").textContent = split ? "경로 겹쳐 보기" : "두 도시 나란히";
    camera(split ? "trip" : "river");
    view.route(trip(), keys);
    paint();
  };
  function reset() {
    sync();
    const t = trip(),
      [a, b] = keys.map((k) => t[k].meters);
    end = Math.max(a, b);
    distance = 0;
    running = true;
    $("time").max = end;
    $("routes").replaceChildren(
      ...keys.map((k, i) => {
        const r = document.createElement("div");
        r.innerHTML = `<div class="row"><strong>${minutes(t[k].meters)}분</strong><select aria-label="경로 ${i + 1}"></select></div><div>${manual ? "직접 비교" : i ? "결선" : "최다 득표"} · ${km(t[k].meters)} · <span id="status${i}"></span></div>`;
        const sel = r.querySelector("select");
        sel.replaceChildren(
          ...["A", "B", "C", "base"].map(
            (key) =>
              new Option(key === "base" ? "기존 도로" : key + " 가상교", key),
          ),
        );
        sel.value = k;
        sel.onchange = () => {
          keys[i] = sel.value;
          manual = true;
          reset();
        };
        return r;
      }),
    );
    $("before").textContent =
      km(t.base.meters) + " · " + minutes(t.base.meters) + "분";
    $("diff").textContent =
      Math.abs(a - b) < 0.01
        ? "두 경로의 거리가 같습니다"
        : (a < b ? "첫 번째" : "두 번째") +
          " 경로가 " +
          Math.round(Math.abs(a - b)) +
          " m 짧습니다";
    view.route(t, keys);
    if (cam === "trip") camera(cam);
    paint();
  }
  $("sites").replaceChildren(
    ...[..."ABC"].map((k) => {
      const btn = document.createElement("button");
      const saved = exp.trips.map((t) => t.base.meters - t[k].meters);
      const total = saved.reduce((a, b) => a + b, 0);
      btn.innerHTML =
        k +
        " 가상교 <strong>" +
        km(total) +
        " 단축</strong><meter min=" +
        '0 max="' +
        exp.trips.reduce((s, t) => s + t.base.meters, 0) +
        '" value="' +
        total +
        '"></meter>' +
        saved.filter((n) => n > 0.01).length +
        "건 단축 · 건설비 " +
        city.cost[k] +
        " 가상 단위";
      btn.onclick = () => {
        keys[1] = k;
        manual = true;
        reset();
        $("map").scrollIntoView();
      };
      return btn;
    }),
  );
  $("theme").onclick = () => {
    night = !night;
    document.body.classList.toggle("night", night);
    $("theme").textContent = night ? "☀ 주간" : "☾ 야경";
    view.theme(night);
    view.route(trip(), keys);
    paint();
  };
  $("speed").onchange = $("person").onchange = $("reset").onclick = reset;
  $("vote").onclick = () => {
    manual = false;
    keys = exp.votes.map((r) => r.winner);
    reset();
  };
  $("arrival").onclick = () => {
    running = false;
    distance = Math.min(...keys.map((k) => trip()[k].meters));
    paint();
  };
  $("time").oninput = () => {
    running = false;
    distance = +$("time").value;
    paint();
  };
  $("play").onclick = () => {
    if (distance >= end) distance = 0;
    running = !running;
    paint();
  };
  $("export").onclick = () => {
    const a = document.createElement("a");
    a.download = "han-study.json";
    a.href = URL.createObjectURL(
      new Blob([
        JSON.stringify(
          {
            synthetic: true,
            attribution: data.attribution,
            origin: [127.101, 37.526],
            axes: "meters east, south",
            speedKmh: +$("speed").value,
            keys,
            index: $("person").selectedIndex + 1,
            ...exp,
          },
          null,
          2,
        ),
      ]),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  view.theme(false);
  camera(cam);
  reset();
  $("loading").remove();
  if (["#jamsil","#compare","#demand"].includes(location.hash)) {
    $("jamsil").open = true;
    highlight = true;
    camera("tower");
  }
  layer();
  if (location.hash === "#compare") $("half").click();
  if (location.hash === "#demand") {
    $("double").click();
    $("demandLab").open = true;
  }
  const fly = (s) => {
    view.fly(s);
    distance = end * Math.min(1, Math.max(0, (s - 4) / 14));
    paint();
  };
  $("film").onclick = () => {
    if (flying !== null) {
      flying = null;
      $("film").textContent = "▶ 비행";
      return;
    }
    running = false;
    flying = performance.now();
    $("film").textContent = "Ⅱ 정지";
  };
  document.addEventListener("pointerdown", (e) => {
    if (e.target.id !== "film") {
      flying = null;
      $("film").textContent = "▶ 비행";
    }
  });
  if (location.search === "?render")
    window.frameAt = (s) => {
      running = false;
      fly(s);
    };

  let last = performance.now();
  function tick(now) {
    if (now - last > 33) {
      if (flying !== null) {
        const s = (now - flying) / 1000;
        fly(s);
        if (s >= 20) {
          flying = null;
          $("film").textContent = "▶ 비행";
        }
      } else if (running) {
        distance = Math.min(
          end,
          distance + ((now - last) * Number($("speed").value)) / 60,
        );
        if (distance >= end) running = false;
        paint();
      } else view.draw(distance, false);
      last = now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
init().catch((e) => {
  $("loading").textContent =
    "서울 장면을 열지 못했습니다. 새로고침해 주세요. 계속 안 열리면 WebGL 2 지원을 확인하세요.";
  console.error(e);
});
