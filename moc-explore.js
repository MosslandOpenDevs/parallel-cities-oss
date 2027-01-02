import {
  dates,
  clock,
  themes,
  electricity,
  labelOrder,
  routeCheck,
  descriptions,
  paths,
} from "./moc-studies.js";
import { works, endpoints } from "./moc-records.js";
import { translator, pickLanguage } from "./moc-story.js";

const $ = (s) => document.getElementById(s),
  txt = (id, v) => ($(id).textContent = v);
const make = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
const search = new URL(location.href).searchParams;
const keys = Object.keys(themes);
const num = (id, low, high, defaultValue) => {
  const x = Number(search.get(id));
  return search.has(id) && Number.isInteger(x) && x >= low && x <= high
    ? x
    : defaultValue;
};
let lang = pickLanguage(search.get("lang"), navigator.languages);
let t = translator(lang),
  dark = search.get("theme") === "dark";
let mode = keys.includes(search.get("study")) ? search.get("study") : "grid";
let preset = themes[mode].includes(search.get("case"))
  ? search.get("case")
  : themes[mode][0];
let work = Math.max(
  0,
  works.findIndex((r) => String(r.id) === search.get("id")),
);
let date = dates.includes(search.get("date"))
  ? search.get("date")
  : dates.at(-1);
const windows = { evening: [36, 48], morning: [12, 20], night: [0, 12] };
let [start, finish] = windows[preset] ?? [36, 48];
if (mode === "grid" && preset === "manual") {
  start = num("from", 0, 47, 36);
  finish = num("until", start + 1, 48, 48);
}
let cursor = start,
  current,
  stamp = 0,
  timer = null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function button(id, title, fn, active) {
  const el = make("button", title);
  el.setAttribute("aria-pressed", String(active));
  el.dataset.option = id;
  el.onclick = fn;
  return el;
}
function line(name, key) {
  const el = make("div", "");
  el.className = "row";
  el.append(make("span", name), make("b", key));
  $("metrics").append(el);
}
function graph(name, key, label) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(key)) el.setAttribute(k, String(v));
  if (label != null) el.textContent = label;
  return el;
}
function title(node, caption) {
  node.title = caption;
  node.setAttribute("aria-label", caption);
}
function link(url, name) {
  const el = make("a", name + " ↗");
  el.href = url;
  el.target = "_blank";
  el.rel = "noopener noreferrer";
  $("sources").append(el);
}
function notice(head, detail, amount, meaning, kind) {
  txt("why", head);
  txt("answer", detail);
  txt("gate", amount);
  txt("meaning", meaning);
  $("gate").dataset.kind = $("meaning").dataset.kind = kind;
}
function nav() {
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.lang = lang;
  $("language").value = lang;
  txt(
    "theme",
    dark ? t("라이트", "Light", "ライト") : t("다크", "Dark", "ダーク"),
  );
  $("theme").setAttribute("aria-pressed", String(dark));
  txt("grid", t("충전 시간", "Charging time", "充電時間"));
  txt("label", t("미술관 해설", "Art guide", "作品の解説"));
  txt("route", t("승강기 제보", "Lift reports", "運行の報告"));
  txt(
    "safe",
    t(
      "모의 MOC · 실제 송금 없음",
      "Simulated MOC · No transfers",
      "模擬MOC・送金なし",
    ),
  );
  txt("tag", t("판단 실험", "Evidence studies", "判断の実験"));
  txt("back", t("← 결제 실험", "← Payment lab", "← 決済実験"));
  $("home").href = "earth.html?lang=" + lang;
  $("back").href =
    "moc.html?lang=" + lang + "&scene=" + (mode === "grid" ? "robot" : "data");
  $("again").href = $("back").href;
  txt("again", t("결제 흐름 보기 →", "Payment replay →", "決済の流れ →"));
  txt("amountLabel", t("결제 금액", "Net paid", "支払額"));
  txt(
    "details",
    t(
      "판단 기준과 자료 출처",
      "Method, downloads and sources",
      "検証方法と出典",
    ),
  );
  txt("logSave", t("모의 결제 기록", "Save payment log", "模擬決済の記録"));
  txt("policySave", t("검증 기준", "Save policy", "検証条件"));
  title($("presets"), t("상황 선택", "Choose a case", "状況を選択"));
  for (const [i, k] of keys.entries()) {
    $(k).setAttribute("aria-pressed", String(k === mode));
    $(["g", "art", "station"][i]).hidden = k !== mode;
  }
}
function updateURL() {
  const u = new URL(location.href);
  u.search = "";
  const fields = { study: mode, case: preset, lang };
  if (dark) fields.theme = "dark";
  if (mode === "grid") {
    fields.date = date;
    if (preset === "manual") {
      fields.from = start;
      fields.until = finish;
    }
  } else if (mode === "label") fields.id = works[work].id;
  for (const [k, v] of Object.entries(fields)) u.searchParams.set(k, v);
  try {
    history.replaceState(null, "", u.href);
  } catch {}
}
function choose(list) {
  const target = $("presets");
  const focused = target.contains(document.activeElement);
  target.replaceChildren(
    ...list.map(([id, name]) =>
      button(
        id,
        name,
        () => {
          preset = id;
          if (mode === "grid") [start, finish] = windows[id];
          show();
        },
        preset === id,
      ),
    ),
  );
  if (focused)
    target
      .querySelector("[aria-pressed='true']")
      ?.focus({ preventScroll: true });
}
function grams(v) {
  return (v / 10).toFixed(1) + " g";
}
function useTime(el, n, low, high) {
  el.replaceChildren();
  for (let i = low; i <= high; i++) el.add(new Option(clock(i), String(i)));
  el.value = n;
}
function plot(x) {
  const svg = $("trace");
  const compact = svg.clientWidth < 515;
  const w = compact ? 365 : 660,
    h = compact ? 232 : 275;
  const left = compact ? 35 : 45,
    top = compact ? 28 : 35,
    right = w - 13,
    bottom = h - 35;
  const ceiling = Math.max(...x.fc, ...x.approx);
  const unit = Math.ceil(ceiling / 4 / 10) * 10;
  const px = (v) => left + ((right - left) * v) / 48,
    py = (v) => bottom - ((bottom - top) * v) / (unit * 4);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.dataset.width = w;
  svg.dataset.x = left;
  svg.dataset.end = right;
  const text = (x, y, c, color = "var(--muted)", anchor = "middle") =>
    graph(
      "text",
      {
        x,
        y,
        fill: color,
        "font-size": compact ? 12 : 14,
        "text-anchor": anchor,
      },
      c,
    );
  svg.replaceChildren();
  svg.setAttribute(
    "aria-label",
    t(
      "전력 1kWh당 이산화탄소 배출량 추정값과 예보",
      "Forecast and estimated grams of CO₂ per kilowatt-hour",
      "1 kWhあたりの予測値と事後推計の比較",
    ),
  );
  svg.append(
    graph("rect", {
      x: px(start),
      y: top,
      width: px(finish) - px(start),
      height: bottom - top,
      fill: "var(--soft)",
    }),
  );
  for (let i = 0; i <= 4; i++) {
    svg.append(
      graph("path", {
        d: `M${left} ${py(i * unit)} H${right}`,
        stroke: "var(--line)",
      }),
      text(left - 8, py(i * unit) + 4, String(i * unit), "var(--muted)", "end"),
    );
    const z = i * 12;
    svg.append(
      text(
        px(z),
        h - 11,
        String(i * 6).padStart(2, "0"),
        "var(--muted)",
        "middle",
      ),
    );
  }
  for (const [color, row, dash] of [
    ["var(--purple)", x.fc, "5 5"],
    ["var(--teal)", x.approx, "none"],
  ]) {
    svg.append(
      graph("path", {
        fill: "none",
        d: row
          .map((v, i) => (i ? "L" : "M") + px(i + 0.5) + "," + py(v))
          .join(" "),
        stroke: color,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-width": compact ? 2.2 : 2.7,
        "stroke-dasharray": dash,
      }),
    );
  }
  for (const [n, col] of [
    [start, "#bd682e"],
    [x.selected, "var(--purple)"],
  ]) {
    svg.append(
      graph("circle", {
        cx: px(n + 0.5),
        cy: py(x.approx[n]),
        r: compact ? 5 : 6,
        fill: col,
        stroke: "var(--panel)",
        "stroke-width": 2,
      }),
    );
  }
  const line = graph("path", {
    id: "line",
    d: `M0 ${top} V${bottom}`,
    stroke: "var(--ink)",
    opacity: 0.72,
    "stroke-width": 1.5,
  });
  const tip = text(24, compact ? 18 : 22, "", "var(--ink)");
  tip.id = "timeText";
  tip.setAttribute("font-weight", "740");
  svg.append(line, tip);
  const dot = graph("circle", {
    r: 3.8,
    id: "dot",
    fill: "var(--ink)",
    stroke: "var(--panel)",
    "stroke-width": 1.4,
  });
  svg.append(dot);
  const pointer = (ev) => {
    const pos =
      ((ev.clientX - svg.getBoundingClientRect().x) /
        svg.getBoundingClientRect().width) *
      w;
    stop();
    move(
      Math.max(
        0,
        Math.min(47, Math.floor((48 * (pos - left)) / (right - left))),
      ),
    );
  };
  svg.onpointerdown = (ev) => {
    svg.setPointerCapture(ev.pointerId);
    pointer(ev);
  };
  svg.onpointermove = (ev) => {
    if (svg.hasPointerCapture(ev.pointerId)) pointer(ev);
  };
  svg._position = (n) => {
    line.setAttribute("transform", "translate(" + px(n + 0.5) + ",0)");
    dot.setAttribute("cx", px(n + 0.5));
    dot.setAttribute("cy", py(x.approx[n]));
    tip.setAttribute("x", Math.max(left + 5, Math.min(w - 28, px(n + 0.5))));
    tip.textContent = clock(n);
  };
}
function move(n) {
  cursor = n;
  $("scrub").value = n;
  $("trace")._position(n);
  const label = clock(n) + "–" + clock(n + 1) + " UTC";
  txt("slot", label);
  const value = current.fc[n] + " / " + current.approx[n] + " g CO₂/kWh";
  $("scrub").setAttribute("aria-valuetext", label + " · " + value);
  txt("slotValues", value);
}
function stop() {
  clearInterval(timer);
  timer = null;
  txt(
    "watch",
    reduced.matches
      ? t("다음 구간", "Next slot", "次へ")
      : t("하루 재생", "Play day", "1日を再生"),
  );
}
function play() {
  if (timer) {
    stop();
    return;
  }
  if (reduced.matches) {
    move((cursor + 1) % 48);
    return;
  }
  move(0);
  txt("watch", t("일시 정지", "Pause", "一時停止"));
  timer = setInterval(() => {
    if (cursor >= 47) stop();
    else move(cursor + 1);
  }, 280);
}
function gridView(x) {
  txt(
    "title",
    t(
      "충전 시간을 바꾸면 배출량도 달라질까요?",
      "Could a later charge lower emissions?",
      "充電時間をずらすと排出量は変わる？",
    ),
  );
  txt(
    "intro",
    t(
      "영국 전력망의 기록으로 비교합니다. 시간만 바꾸고 전력량 300 Wh와 요금 1.200 MOC는 그대로 둡니다.",
      "Use Great Britain’s grid records to move a 300 Wh charge. Its simulated price stays at 1.200 MOC.",
      "英国の電力記録を使い、300 Whの充電時間を変更。料金は1.200 MOCで固定します。",
    ),
  );
  txt(
    "timeTitle",
    t("30분 단위 탄소집약도", "Half-hour grid intensity", "30分ごとの炭素強度"),
  );
  txt("forecast", t("예보", "Forecast", "予測"));
  txt(
    "observed",
    t("발전량 기반 사후 추정", "Post-event estimate", "発電量による事後推計"),
  );
  txt("earliest", t("충전 가능", "Earliest", "開始可能"));
  txt("departure", t("출발", "Depart", "出発"));
  title($("scrub"), t("시간대별 비교", "Inspect a time slot", "時間帯を選択"));
  title(
    $("date"),
    t("영국 전력망 기록 날짜", "GB record date", "英国の記録日"),
  );
  useTime($("start"), start, 0, 47);
  useTime($("finish"), finish, start + 1, 48);
  $("date").value = date;
  $("again").href = "moc.html?scene=robot&case=complete&step=4&lang=" + lang;
  plot(x);
  move(x.selected);
  choose([
    ["evening", t("저녁 18–24시", "18–24 UTC", "夜 18–24時")],
    ["morning", t("아침 06–10시", "06–10 UTC", "朝 06–10時")],
    ["night", t("심야 00–06시", "00–06 UTC", "深夜 00–06時")],
  ]);
  const later = clock(x.selected);
  const changed = x.selected !== start;
  const head = changed
    ? t(later + "에 충전 시작", "Charge at " + later, later + "に充電開始")
    : t("도착하자마자 충전합니다", "Charge on arrival", "到着後すぐに充電");
  const note = t(
    "보라색 구간에서 예보가 가장 낮은 30분을 골랐습니다. 아래 두 수치는 발전량을 반영해 사후에 추정한 배출량입니다.",
    "Choose the half hour with the lowest forecast inside the shaded window. Compare both times with generation-based estimates afterward.",
    "色のついた区間で予測値が最も低い30分を選びます。発電量から事後推計した排出量で比較します。",
  );
  const effect =
    x.avoided > 0
      ? t(
          grams(x.avoided) + " 감소",
          "Down " + grams(x.avoided),
          grams(x.avoided) + "減少",
        )
      : x.avoided < 0
        ? t(
            grams(-x.avoided) + " 증가",
            "Up " + grams(-x.avoided),
            grams(-x.avoided) + "増加",
          )
        : t("변화 없음", "No change", "変化なし");
  notice(
    head,
    note,
    t("요금 고정", "Fixed price", "料金固定"),
    effect +
      " · " +
      t("사후 최저", "Lowest afterward", "事後最低") +
      " " +
      clock(x.hindsight) +
      " (" +
      grams(x.best) +
      ")",
    x.avoided < 0 ? "warn" : "ok",
  );
  line(
    t("바로 충전", "On arrival", "到着後すぐ"),
    clock(start) + " · " + grams(x.immediate),
  );
  line(
    t("예보로 선택", "By forecast", "予測で選択"),
    later + " · " + grams(x.actual),
  );
  line(
    t("선택 시각 예보 오차", "Error at chosen time", "選択時刻の誤差"),
    grams(Math.abs(x.forecast - x.actual)),
  );
  const s = x.summary;
  txt(
    "context",
    t(
      "같은 조건을 28일 모두에 적용하면?",
      "Try the same window on all 28 days",
      "同じ条件で28日間を比べると？",
    ),
  );
  const miss = s.days.find((a) => a.avoided < 0);

  txt(
    "example",
    t("배출량이 늘어난 날 보기 →", "See a worse outcome →", "増えた日を見る →"),
  );
  $("example").onclick = () => {
    preset = miss ? preset : "morning";
    date = miss?.date ?? "2025-02-22";
    if (!miss) [start, finish] = windows.morning;
    show(true);
  };
  const series = make("div", "");
  series.id = "stripRows";
  for (const v of s.days) {
    const mark = v.avoided > 0 ? "↓" : v.avoided < 0 ? "↑" : "=";
    const b = button(
      v.date,
      mark + v.date.slice(-2),
      () => {
        date = v.date;
        show(true);
      },
      v.date === date,
    );
    title(b, v.date + " · " + grams(v.immediate) + " → " + grams(v.actual));
    b.className = v.avoided > 0 ? "lower" : v.avoided < 0 ? "higher" : "same";
    series.append(b);
  }
  const summary = make(
    "p",
    t(
      `감소 ${s.lower}일 · 증가 ${s.higher}일 · 동일 ${s.ties}일. 사후 최저치와 같았던 날은 ${s.best}일입니다. 2월, 5월, 8월, 11월 순입니다.`,
      `${s.lower} lower, ${s.higher} higher, ${s.ties} unchanged. The chosen slot tied the lowest estimate on ${s.best} days. February, May, August, November in order.`,
      `減少${s.lower}日、増加${s.higher}日、変化なし${s.ties}日。事後最低値と一致したのは${s.best}日。2・5・8・11月の順です。`,
    ),
  );
  summary.id = "summaryLine";
  $("insight").append(series, summary);
  txt(
    "limits",
    t(
      "2025년 각 표본 월 16~22일의 영국(GB) 기록을 UTC로 표시합니다. 저장된 예보의 최초 발표 시점은 확인되지 않았습니다. 발전 배출량 추정 실험으로, 한국 현장의 배출량이나 탄소배출권 산정에는 쓸 수 없습니다.",
      "GB records shown in UTC for the 16th–22nd of four months in 2025. The original issue time of each archived forecast is unknown. This generation estimate is specific to the sample and cannot establish carbon credits.",
      "2025年の各月16〜22日の英国（GB）記録をUTCで表示。保存された予測値の初回発表時刻は不明です。発電に伴う推計で、排出枠の算定には使えません。",
    ),
  );
  txt(
    "checkNote",
    t(
      "0.300 kWh × 당시 탄소집약도(g CO₂/kWh)로 비교합니다. 결제 기록은 300 Wh를 공급한 가상 충전소의 계량만 검증합니다.",
      "Multiply the grid estimate in g CO₂/kWh by 0.300 kWh. The payment log checks only the simulated 300 Wh delivery.",
      "0.300 kWhに炭素強度を掛けます。決済記録の検証対象は模擬の供給量300 Whだけです。",
    ),
  );
  txt("credit", "NESO Carbon Intensity API · CC BY 4.0 · GB · UTC");
  link("https://carbonintensity.org.uk/", "NESO");
  link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0");
  endpoints.forEach((u, i) =>
    link(u, "2025-" + ["02", "05", "08", "11"][i] + " · JSON"),
  );
}

function labelView(x) {
  txt(
    "title",
    t(
      "그림이 무료라면, AI는 무엇을 팔까요?",
      "If the art is free, what can an AI sell?",
      "作品が無料なら、AIは何を売る？",
    ),
  );
  txt(
    "intro",
    t(
      "원본은 누구나 무료로 봅니다. 관람객 AI가 주문한 언어와 작품에 맞는 해설이 도착했을 때만 0.120 MOC를 냅니다.",
      "The artwork is free. A visitor’s AI pays 0.120 MOC only for a matching approved guide in its chosen language.",
      "作品は無料。来館者のAIは、指定した作品と言語に合う解説だけに0.120 MOCを支払います。",
    ),
  );
  const record = x.work;
  const image = "assets/moc/" + record.id + ".jpg";
  const alt = x.expected[0] + " · " + x.expected[1];
  $("picture").src = image;
  $("picture").alt = alt;
  txt("catalog", "The Met  ·  " + record.id);
  txt("artTitle", x.expected[0]);
  txt("creator", x.expected[1] + " · " + record.date);
  const focus = $("thumbs").contains(document.activeElement);
  $("thumbs").replaceChildren(
    ...works.map((a, i) => {
      const btn = button(
        String(a.id),
        "",
        () => {
          work = i;
          show();
        },
        i === work,
      );
      const pic = new Image();
      pic.src = "assets/moc/" + a.id + ".jpg";
      pic.alt = descriptions[i][lang][0];
      btn.append(pic);
      return btn;
    }),
  );
  if (focus)
    $("thumbs")
      .querySelector("[aria-pressed=true]")
      .focus({ preventScroll: true });
  choose([
    ["browse", t("원작만 보기", "Free image", "原画のみ")],
    ["correct", t("해설 주문", "Buy guide", "解説を購入")],
    ["wrong", t("다른 작품", "Wrong work", "別の作品")],
    ["language", t("다른 언어", "Wrong language", "別の言語")],
    ["duplicate", t("이중 청구", "Repeat bill", "二重請求")],
  ]);
  const free = !x.packet;
  const header = free
    ? t(
        "작품은 무료로 열렸어요",
        "The artwork opens for free",
        "作品を無料で表示",
      )
    : x.paid
      ? preset === "duplicate"
        ? t("해설 한 건만 결제해요", "Charge only once", "支払いは1回だけ")
        : t(
            "주문한 해설이 맞아요",
            "A matching guide arrived",
            "解説が一致しました",
          )
      : preset === "wrong"
        ? t(
            "다른 작품 해설이 왔어요",
            "A different artwork",
            "別の作品が届きました",
          )
        : t("요청한 언어가 아니에요", "A different language", "言語が違います");
  notice(
    header,
    free
      ? t(
          "작품을 바꾸거나 ‘해설 주문’을 눌러 보세요. 이 그림을 보는 데에는 비용이 들지 않습니다.",
          "Choose an artwork and order a guide. The image itself always costs zero.",
          "作品を選び、解説を注文してください。作品の閲覧は無料です。",
        )
      : x.paid
        ? t(
            "작품 번호와 언어, 사전에 정한 해설 문구를 대조했습니다.",
            "The object ID, language and approved text match the order.",
            "作品番号、言語、事前に指定した解説文が一致しました。",
          )
        : t(
            "승인된 해설과 전달된 파일이 일치하지 않습니다. 결제는 보류하고 아래에 불일치 원인을 표시합니다.",
            "The delivery differs from the approved package. Payment stays on hold. Inspect the mismatch below.",
            "承認済みの解説と受信内容が異なるため支払いを保留し、相違点を下に表示します。",
          ),
    free
      ? t("무료 열람", "Free access", "無料閲覧")
      : x.paid
        ? t("결제 완료", "Paid", "支払い済み")
        : t("결제 보류", "On hold", "保留"),
    free
      ? t(
          "작품과 해설 주문은 별개입니다.",
          "The art and the guide are separate.",
          "作品と解説を分けます。",
        )
      : preset === "duplicate"
        ? t(
            "요청은 두 번, 지급은 한 번입니다.",
            "Two requests, one payment.",
            "2回の請求に支払いは1回です。",
          )
        : x.paid
          ? t(
              "구입한 해설은 아래에 표시됩니다.",
              "The guide appears below.",
              "購入した解説は下に表示されます。",
            )
          : t(
              "0.120 MOC를 확보한 상태로 올바른 해설을 기다립니다.",
              "The 0.120 MOC reservation remains while waiting for a replacement.",
              "0.120 MOCを確保したまま正しい解説を待ちます。",
            ),
    free || x.paid ? "ok" : "warn",
  );
  line(
    t("선택한 작품", "Selected", "選択作品"),
    "#" + record.id + " · " + lang.toUpperCase(),
  );
  line(
    t("받은 해설", "Delivered", "届いた解説"),
    free ? "—" : "#" + x.packet.id + " · " + x.packet.language.toUpperCase(),
  );
  line(
    t("지급 횟수", "Payments", "支払い回数"),
    String(x.stages.filter((a) => a.paymentRecorded).length),
  );
  txt(
    "context",
    free
      ? t(
          "이 그림은 어디서 왔나요?",
          "Where does this image come from?",
          "この作品の出典は？",
        )
      : x.paid
        ? t("해설을 읽어 보세요", "Read the guide", "解説を読む")
        : t(
            "보류한 해설 미리 보기",
            "Inspect the rejected guide",
            "保留中の解説を確認",
          ),
  );
  txt(
    "example",
    x.paid
      ? t(
          "다른 언어가 오면? →",
          "What if the language changes? →",
          "別の言語なら？ →",
        )
      : t("일치하는 해설 보기 →", "See a match →", "一致する例へ →"),
  );
  $("example").onclick = () => {
    preset = x.paid ? "language" : "correct";
    show(true);
  };
  const content = make(
    "blockquote",
    free ? record.title + " · " + record.artist : x.packet.script,
  );
  content.lang = free ? "en" : x.packet.language;
  $("insight").append(content);
  txt(
    "limits",
    t(
      "메트로폴리탄 미술관의 퍼블릭 도메인 작품 3점을 사용합니다. 해설문과 가격은 실험용으로 만들었습니다. 실제 미술관의 유료 상품이나 사용료와는 무관합니다.",
      "The Met makes the three public-domain images available through Open Access. The wording and sample fees are original to this demo. The museum charges none of these fees.",
      "メトロポリタン美術館が公開するパブリックドメインの3作品です。解説と料金はこの実験用に作成し、実際の美術館のサービスとは関係ありません。",
    ),
  );
  txt(
    "checkNote",
    t(
      "주문한 작품 번호·언어·해설문과 전달된 자료의 일치 여부를 확인합니다. 번역의 정확성이나 저작권을 판단하지는 않습니다.",
      "The SDK compares a pre-approved object ID, language and script with the supplied fields. Translation quality and copyright status require separate review.",
      "作品番号、言語、解説文を事前指定の内容と照合します。翻訳の質や著作権の判断は含みません。",
    ),
  );
  txt("credit", "The Metropolitan Museum of Art · Open Access · CC0");
  for (const w of works)
    link("https://www.metmuseum.org/art/collection/search/" + w.id, w.artist);
  link("https://metmuseum.github.io/", "The Met Collection API");
}
function routeGraphic(x) {
  const box = $("drawing"),
    small = box.clientWidth < 510;
  const svg = graph("svg", {
    viewBox: small ? "0 0 350 270" : "0 0 660 330",
    role: "img",
    "aria-label": t(
      "엘리베이터 연결이 포함된 예시 경로",
      "Illustrative lift connection and concourse links",
      "エレベーターと通路の接続例",
    ),
  });
  const pts = small
    ? {
        92: [36, 67],
        91: [108, 67],
        90: [181, 67],
        99: [36, 164],
        96: [108, 164],
        95: [181, 164],
        97: [247, 164],
        98: [313, 164],
      }
    : {
        92: [69, 82],
        91: [197, 82],
        90: [327, 82],
        99: [69, 210],
        96: [197, 210],
        95: [327, 210],
        97: [458, 210],
        98: [594, 210],
      };
  const txt = (
    a,
    b,
    v,
    col = "var(--muted)",
    size = small ? 12 : 15,
    weight = 625,
  ) =>
    graph(
      "text",
      {
        x: a,
        y: b,
        fill: col,
        "font-size": size,
        "font-weight": weight,
        "text-anchor": "middle",
      },
      v,
    );
  const path = (a, b, c, w = 5, dash = "", animated = false) => {
    const l = graph("path", {
      d: `M${pts[a].join(" ")} L${pts[b].join(" ")}`,
      stroke: c,
      fill: "none",
      "stroke-linecap": "round",
      "stroke-width": w,
      "stroke-dasharray": dash || "none",
    });
    if (animated) l.setAttribute("class", "moving");
    svg.append(l);
  };
  const y = small ? 28 : 36,
    bottom = small ? 202 : 259,
    col = x.open ? "var(--teal)" : x.paid ? "var(--bad)" : "var(--purple)";
  svg.append(
    txt(pts[92][0], y, t("승강기", "Lift", "昇降機"), col),
    txt(pts[91][0], y, t("상행", "Up only", "上り"), "var(--muted)"),
    txt(pts[90][0], y, t("계단", "Stairs", "階段")),
    txt(pts[98][0], bottom, t("도착", "End", "終点")),
  );
  for (const [a, b, type] of paths)
    path(
      a,
      b,
      type === 1 ? "#9badc3" : "#a4acb5",
      small ? 4 : 6,
      type === 2 ? "2 6" : "",
    );
  const [tipX, tipY] = pts[96];
  svg.append(
    graph("path", {
      d: `M${tipX - 6} ${tipY - 44} l6 -8 6 8`,
      fill: "none",
      stroke: "var(--muted)",
      "stroke-width": 3,
    }),
  );
  path(92, 99, col, 6, x.open ? "" : "5 8");
  if (x.open)
    for (let i = 1; i < x.trace.length; i++) {
      path(x.trace[i - 1], x.trace[i], "var(--teal)", 8);
      path(x.trace[i - 1], x.trace[i], "var(--mint)", 3, "4 12", true);
    }
  for (const [id, [xx, yy]] of Object.entries(pts)) {
    const stroke = [92, 99].includes(+id)
      ? col
      : x.open && x.trace.includes(+id)
        ? "var(--teal)"
        : "#869eb6";
    svg.append(
      graph("circle", {
        cx: xx,
        cy: yy,
        r: small ? 15 : 21,
        fill: "var(--panel)",
        stroke,
        "stroke-width": 2.3,
      }),
      txt(xx, yy + (small ? 4 : 5), id, "var(--ink)", small ? 12 : 15, 770),
    );
  }
  if (!x.open)
    svg.append(
      txt(
        pts[92][0] + (small ? 19 : 27),
        (pts[92][1] + pts[99][1]) / 2 + 5,
        x.paid ? "×" : "?",
        col,
        21,
        820,
      ),
    );
  svg.append(
    txt(
      small ? 175 : 330,
      small ? 236 : 295,
      x.open
        ? "92 → 99 → 96 → 95 → 97 → 98"
        : t(
            "92 ↔ 99 연결 확인 필요",
            "Check the 92 ↔ 99 link",
            "92 ↔ 99 の接続を確認",
          ),
      col,
      small ? 14 : 19,
    ),
  );
  box.replaceChildren(svg);
}

function routeView(x) {
  txt(
    "title",
    t(
      "승강기가 멈췄다는 제보에도 보상할까요?",
      "Reward a report that the lift is out?",
      "運休の報告にも報酬を出す？",
    ),
  );
  txt(
    "intro",
    t(
      "두 사람이 같은 상황을 확인해야 제보자 A에게 0.050 MOC를 줍니다. 계단을 쓰지 않는 경로가 어떻게 달라지는지 확인하세요.",
      "Two different observers must agree before A earns 0.050 MOC. See what happens to the step-free connection.",
      "異なる2人の観察が一致するとAに0.050 MOCを支払います。階段を使わない経路の変化を確認しましょう。",
    ),
  );
  txt("planTitle", t("예시 연결도", "Sample station", "接続の例"));
  txt(
    "planTag",
    t(
      "가상 제보 · 실제 길 안내 아님",
      "Fictional reports · Not for travel",
      "架空の報告・案内用ではありません",
    ),
  );
  routeGraphic(x);
  const on = t("운행 중", "Running", "運行中"),
    off = t("운행 중단", "Stopped", "停止中"),
    none = t("제보 없음", "No report", "未報告");
  $("report").replaceChildren();
  for (const i of [0, 1]) {
    const r = x.reports[i],
      actor = r?.author === "observer-a" ? "A" : r ? "B" : "–";
    const el = make("div", "");
    el.append(
      make(
        "small",
        t(
          `제보 ${i + 1} · 관찰자 ${actor}`,
          `Report ${i + 1} · Observer ${actor}`,
          `報告 ${i + 1} · 観察者 ${actor}`,
        ),
      ),
      make("b", r ? (r.value === "open" ? on : off) : none),
    );
    $("report").append(el);
  }
  choose([
    ["source", t("원본만", "Source", "原資料")],
    ["single", t("한 명만 제보", "One report", "1人だけ")],
    ["repeat", t("같은 사람 두 번", "Same person", "同じ人が2回")],
    ["up", t("운행 일치", "Both running", "運行で一致")],
    ["down", t("중단 일치", "Both stopped", "停止で一致")],
    ["conflict", t("의견 불일치", "Disagree", "不一致")],
  ]);
  const free = preset === "source";
  const outcome = x.open
    ? t("운행이 확인돼 연결했습니다", "The link is available", "運行一致で接続")
    : x.paid
      ? t(
          "중단 제보에도 값을 줍니다",
          "An outage report is useful",
          "停止報告にも支払います",
        )
      : free
        ? t(
            "문에 붙은 번호만으로는 부족해요",
            "Two doors, one missing link",
            "扉の番号だけでは不十分",
          )
        : preset === "repeat"
          ? t(
              "한 사람이 두 번 보냈어요",
              "One person posted twice",
              "同じ人が2回報告",
            )
          : preset === "single"
            ? t(
                "두 번째 관찰을 기다립니다",
                "Waiting for a second observer",
                "もう1人の報告を待ちます",
              )
            : t("제보 내용이 달라요", "Reports disagree", "報告が異なります");
  const explain = x.open
    ? t(
        "가상 운행 제보가 일치해 92번에서 99번까지 연결했습니다.",
        "Matching reports add an illustrative edge from 92 to 99.",
        "模擬の報告が一致し、92から99を接続します。",
      )
    : x.paid
      ? t(
          "두 사람 모두 멈췄다고 확인했습니다. 이 구간을 비워 두고 유용한 정보에는 보상합니다.",
          "Both observers report an outage. Leave the edge out and reward the report.",
          "2人とも停止を確認。経路はつながず、情報には報酬を出します。",
        )
      : free
        ? t(
            "지상과 지하의 승강기 출입구가 도면에 있어도, 경로표에 두 곳을 잇는 정보가 없으면 연결 여부를 알 수 없습니다.",
            "The example identifies two lift doors. Start with the six links explicitly tabulated in the sample.",
            "原資料には扉が2か所あります。例にある6本の接続から始めます。",
          )
        : t(
            "같은 시점에 서로 다른 두 사람이 같은 상태를 보고할 때까지 연결과 지급을 보류합니다.",
            "Wait for two distinct observers to report the same state for the same interval.",
            "同時点の状態について別々の2人が一致するまで接続も支払いも保留します。",
          );
  notice(
    outcome,
    explain,
    x.paid
      ? t("보상 완료", "Rewarded", "支払い済み")
      : free
        ? t("주문 전", "No order", "依頼前")
        : t("보류", "Held", "保留"),
    t(
      "보상 기준은 서로 독립된 확인입니다. 경로가 열렸는지는 따로 판단합니다.",
      "Reward agreement separately from whether the link can be used.",
      "報酬の条件と経路の利用可否を分けます。",
    ),
    !x.paid && !free ? "warn" : "ok",
  );
  line(
    t("서로 다른 제보자", "Unique observers", "報告者数"),
    String(new Set(x.reports.map((a) => a.author)).size),
  );
  line(
    t("92 → 98 연결", "92 → 98 link", "92 → 98"),
    x.open
      ? t("있음", "Found", "接続あり")
      : t("보류", "Unavailable", "接続なし"),
  );
  line(t("계단 경로", "Via stairs", "階段経由"), x.other.join(" → "));
  txt(
    "context",
    t(
      "지급 기준과 통행 조건은 어떻게 다를까요?",
      "Separate payment from routing",
      "支払いと経路を分ける理由",
    ),
  );
  txt(
    "example",
    x.open
      ? t("운행 중단 비교 →", "Show outage →", "停止と比較 →")
      : t("운행 확인 비교 →", "Show running →", "運行と比較 →"),
  );
  $("example").onclick = () => {
    preset = x.open ? "down" : "up";
    show(true);
  };
  $("insight").append(
    make(
      "p",
      t(
        "위쪽 출입구 92와 지하 통로 99의 연결은 실험에서 추가합니다. 90번에서 시작하는 계단과 96번에서 지상으로 올라가는 에스컬레이터는 이 경로에서 제외합니다.",
        "The experiment adds the link between upper entrance 92 and concourse 99. It excludes the stairs from 90 and the up-only escalator from 96.",
        "92番の入口と99番の地下通路の接続は実験で追加します。90番の階段と96番の上りエスカレーターは対象外です。",
      ),
    ),
  );
  txt(
    "limits",
    t(
      "GTFS의 Waterfront 역 설명 예제를 재구성했습니다. 실제 역이나 경로의 접근성, 승강기 운행 상태를 알 수 있는 정보는 없습니다. 제보자와 관찰 시각은 가상입니다.",
      "Adapted from the GTFS Waterfront Station tutorial. The graph is incomplete, the observers are fictional, and no current lift or access status is known.",
      "GTFSのWaterfront駅の説明例を再構成した模式図です。観察者と時刻は架空で、実駅の経路や運行状況は示しません。",
    ),
  );
  txt(
    "checkNote",
    t(
      "별도 ID를 가진 관찰자 B의 기록을 기준으로 A의 제보를 대조합니다. 실제 사람의 독립성이나 허위 제보 여부까지 판별할 수는 없습니다.",
      "Compare A’s submission with B’s reference for the same slot. Distinct example IDs do not authenticate independent people or prove the observation.",
      "別IDのBの観察とAの報告を照合します。現実の独立性や報告の真偽までは判定できません。",
    ),
  );
  txt("credit", "GTFS.org · Waterfront Station · CC BY 3.0 · Adapted");
  link(
    "https://gtfs.org/documentation/schedule/examples/pathways/",
    "GTFS · Pathways",
  );
  link("https://gtfs.org/about/", "GTFS · License");
  link("https://creativecommons.org/licenses/by/3.0/", "CC BY 3.0");
}
async function show(scroll = false) {
  const id = ++stamp;
  stop();
  nav();
  $("logSave").disabled = $("policySave").disabled = true;
  try {
    const data = await (mode === "grid"
      ? electricity(date, start, finish)
      : mode === "label"
        ? labelOrder(work, lang, preset)
        : routeCheck(preset));
    if (stamp !== id) return;
    current = data;
    $("error").hidden = true;
    $("metrics").replaceChildren();
    $("insight").replaceChildren();
    $("sources").replaceChildren();
    $("g").hidden = mode !== "grid";
    $("art").hidden = mode !== "label";
    $("station").hidden = mode !== "route";
    ({ grid: gridView, label: labelView, route: routeView })[mode](current);
    txt("due", current.charge.spent);
    txt(
      "subamount",
      t("확보 중 ", "Held ", "確保中 ") +
        current.charge.held +
        " · " +
        t("사용 가능 ", "Available ", "利用可能 ") +
        current.charge.available +
        " MOC",
    );
    $("logSave").disabled = $("policySave").disabled = false;
    document.title = $("title").textContent + " · Mossland";
    updateURL();
    if (scroll && $("title").getBoundingClientRect().bottom < 0)
      $("title").scrollIntoView({
        behavior: reduced.matches ? "instant" : "smooth",
        block: "start",
      });
  } catch (e) {
    $("error").hidden = false;
    txt(
      "error",
      t(
        "기록을 검증할 수 없습니다.",
        "Cannot verify this record.",
        "記録を検証できません。",
      ),
    );
    console.error(e);
  }
}
function save(kind) {
  const el = make("a", "");
  el.download = "study-" + mode + "-" + kind + ".json";
  const ref = URL.createObjectURL(
    new Blob(
      [kind === "policy" ? JSON.stringify(current.policy) : current.receipt],
      { type: "application/json" },
    ),
  );
  el.href = ref;
  el.click();
  setTimeout(() => URL.revokeObjectURL(ref), 3500);
}
for (const k of keys)
  $(k).onclick = () => {
    if (k === mode) return;
    mode = k;
    preset = themes[k][0];
    if (mode === "grid") [start, finish] = windows.evening;
    show();
  };
for (const d of dates) $("date").add(new Option(d, d));
$("date").onchange = () => {
  date = $("date").value;
  show();
};
$("theme").onclick = () => {
  dark = !dark;
  nav();
  updateURL();
};
$("language").onchange = () => {
  lang = $("language").value;
  t = translator(lang);
  show();
};
$("start").onchange = () => {
  start = Number($("start").value);
  finish = Math.max(start + 1, finish);
  preset = "manual";
  show();
};
$("finish").onchange = () => {
  finish = Number($("finish").value);
  preset = "manual";
  show();
};
$("watch").onclick = play;
$("scrub").oninput = () => {
  stop();
  move(Number($("scrub").value));
};
$("logSave").onclick = () => save("log");
$("policySave").onclick = () => save("policy");
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", stop);
window.addEventListener("resize", () => {
  if (current?.fc && mode === "grid") {
    plot(current);
    move(cursor);
  }
  if (mode === "route" && current?.reports) routeGraphic(current);
});
show();
