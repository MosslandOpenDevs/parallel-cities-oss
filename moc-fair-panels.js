import { $, t, lang, put, announce, dialog, saveFile } from "./world-ui.js";
import {
  fair,
  names,
  days,
  shifts,
  exposure,
  daily,
  settingsFor,
} from "./moc-fair-model.js";
import { matchFile } from "./moc-fair-ledger.js";
import { country } from "./discovery-search.js";
import { tags, stations, two, bill, cap, strategy } from "./moc-fair-words.js";
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .normalize("NFC")
    .replace(/[ \-·.ʼ']/g, "");
const locations = (s) => [
  s.f.terrain.r.site,
  s.f.request.item.a,
  s.sun.view.city,
];
export const option = (k, text) => `<option value="${k}">${text}</option>`;
function challenges() {
  return {
    all: t("모든 조합", "All sets", "全組み合わせ"),
    budget: t("예산 초과", "Over budget", "予算超過"),
    coverage: t("불빛 부족", "Missing lights", "光が不足"),
    weather: t("충전 부족", "Short charge", "充電不足"),
    savings: t("추가 절약 가능", "Lower the quote", "さらに節約"),
    right: t("이미 최저가", "Optimal already", "すでに最安"),
  };
}
const key = (s) =>
  s.raw.shortage
    ? "budget"
    : !s.raw.match[0]
      ? "coverage"
      : !s.raw.match[2]
        ? "weather"
        : s.raw.total > s.best.total
          ? "savings"
          : "right";
function findDisplay(rows, finished) {
  const q = normalize($("lookUp").value);
  const selected = $("lessonChoice").value;
  const visible = rows.filter(
    (v) =>
      (selected === "all" || key(v) === selected) &&
      locations(v).some((x) =>
        [
          x.id,
          ...["en", "ko", "ja"].flatMap((locale) => [
            x[locale],
            country(x.code, locale),
          ]),
        ].some((name) => normalize(name).includes(q)),
      ),
  );
  const labels = challenges();
  put(
    "findScore",
    t(
      `검색 결과 ${visible.length}개 · 기본 조건에서 최저가로 완료 ${finished.size}/30`,
      `${visible.length} sets · ${finished.size}/30 optimal openings at default settings`,
      `${visible.length}件 · 初期条件の最安達成 ${finished.size}/30`,
    ),
  );
  $("destinations").innerHTML = visible
    .map((s) => {
      const result = key(s),
        id = s.f.city;
      return `<button data-room="${id}"><span><b>${finished.has(id) ? "✓ " : ""}${two(s.f.slot + 1)}</b><strong>${labels[result]}</strong></span><span>${locations(
        s,
      )
        .map(
          (x) =>
            `<span>${x[lang]}<small>${country(x.code, lang)}</small></span>`,
        )
        .join(
          "",
        )}</span><small>${strategy(s)} · ${bill(s.raw.total)}</small></button>`;
    })
    .join("");
}
const timeline = (s) => s.config.date + " · " + s.sun.view.stamps[0];
function history(s, chosen, clock) {
  const c = s.config;
  const h = fair({ city: c.city, date: chosen, start: clock, limit: c.limit });
  const at = daily(h),
    ready = at.filter((x) => x.at(-1) === 3).length;
  const weak = at.filter((x) => x[6] === "").length;
  const over = 44 - ready - weak;
  const m = stations(s)[2],
    y = h.sun;
  put(
    "historyTitle",
    t(
      `${m}에서 언제 충전할까요?`,
      `When to charge in ${m}?`,
      `${m}でいつ充電する？`,
    ),
  );
  put(
    "historyNote",
    t(
      `2025년 2·5·8·11월 중 11일씩을 골라 현지 시각으로 비교합니다. 사진과 시각 기록은 두고 일사량만 바꿔요.`,
      `Eleven days from each of four months in 2025. Local start times. Only sunlight changes. Photo and clock requirements stay the same.`,
      `2025年の4つの月から11日ずつ選びました。時刻は現地時間です。写真と時刻の条件は固定し、日射量を変えます。`,
    ),
  );
  const keys = [
    t("준비 가능", "Can open", "準備可能"),
    t("예산 부족", "Over budget", "予算不足"),
    t("충전 한도", "Port limit", "充電上限"),
  ];
  const outcomes = ["yes", "expensive", "low"];
  $("historyStats").innerHTML = [ready, over, weak]
    .map(
      (n, i) =>
        `<span data-weather="${outcomes[i]}">${keys[i]} <b>${n}</b></span>`,
    )
    .join("");
  $("monthly").innerHTML = [0, 1, 2, 3]
    .map((i) => {
      const rows = at.slice(i * 11, (i + 1) * 11);
      const month = rows[0][0].slice(5, 7);
      return `<div><b>${t(Number(month) + "월", ["Feb", "May", "Aug", "Nov"][i], Number(month) + "月")}</b>${rows
        .map((row) => {
          const day = row[0],
            wh = row[3],
            idx = row[6] === "" ? 2 : row[8] === 3 ? 0 : 1;
          const label =
            day +
            " · " +
            wh +
            " Wh · " +
            keys[idx] +
            (row[6] !== "" ? " · " + bill(row[6]) : "");
          return `<button type="button" data-day="${day}" title="${label}" aria-label="${label}" aria-pressed="${day === chosen}" data-weather="${outcomes[idx]}"><span style="height:${Math.max(2, Math.min(96, wh / 4))}%"></span><b>${day.slice(8)}</b></button>`;
        })
        .join("")}</div>`;
    })
    .join("");
  const still = !!h.minimum;
  const foot = still
    ? t(
        `최소 비용 ${bill(h.minimum)} · 예산 ${cap(c.limit)}`,
        `Needs ${bill(h.minimum)} · budget ${cap(c.limit)}`,
        `最低${bill(h.minimum)} · 予算${cap(c.limit)}`,
      )
    : t(
        `최대로 충전해도 ${y.need - 150} Wh가 모자라요.`,
        `Still ${y.need - 150} Wh short at full port capacity.`,
        `最大まで充電しても${y.need - 150} Wh不足します。`,
      );
  put(
    "historyFoot",
    timeline(h) +
      " · " +
      t("태양광 ", "Solar ", "太陽光 ") +
      y.source +
      " Wh · " +
      foot,
  );
  put("useDay", t("이 날로 다시 견적", "Quote this slot", "この日時で再計算"));
  put("restoreDay", t("기본 날짜", "Original date", "初期日時"));
  return h;
}
const csv = (s) =>
  [
    [
      "date",
      "local_start",
      "surface_wh_per_m2",
      "solar_wh",
      "median_previous_three_wh",
      "gap_wh",
      "min_for_three_milli_moc",
      "chosen_milli_moc",
      "complete_count",
    ],
    ...daily(s),
  ]
    .map((row) => row.join(","))
    .join("\r\n") + "\r\n";
function receipt(s, o) {
  const table = {
    reserved: t("예약", "Reserved", "確保"),
    content: t("파일 불일치", "File mismatch", "ファイル不一致"),
    bill_mismatch: t("과다 청구", "Overbilled", "過大請求"),
    unverified: t("지급 보류", "Blocked", "支払保留"),
    verified: t("일치", "Matched", "一致"),
    paid: t("지급", "Paid", "支払済"),
    duplicate: t("중복 거절", "Duplicate ignored", "重複を除外"),
  };
  const heads = [
    t("거래", "Order", "注文"),
    t("결과", "Event", "結果"),
    t("보류", "Held", "確保中"),
    t("지급", "Paid", "支払済"),
    t("잔액", "Free", "残高"),
  ];
  put("ledgerName", t("검증 기록", "Verification log", "検証記録"));
  put(
    "ledgerNote",
    stations(s).join(" · ") +
      " / " +
      cap(s.config.limit) +
      " · " +
      t(
        "각 단계의 누적 금액입니다.",
        "Amounts are cumulative after each event.",
        "各段階での累計額です。",
      ),
  );
  $("entries").innerHTML =
    `<table><thead><tr>${heads.map((v) => `<th scope="col">${v}</th>`).join("")}</tr></thead><tbody>${o.events
      .map((e) => {
        const part =
          e.part === "photo"
            ? t("사진", "Photo", "写真") + " " + e.job.at(-1)
            : e.part === "clock"
              ? t("기록", "Time", "時刻")
              : t("충전", "Power", "充電");
        return `<tr data-code="${e.code}"><th scope="row">${part}</th><td>${table[e.code]}</td><td>${e.held}</td><td>${e.spent}</td><td>${e.available}</td></tr>`;
      })
      .join("")}</tbody></table>`;
  put("proofSave", t("영수증 저장", "Save receipt", "領収書を保存") + " ↓");
  put(
    "proofLabel",
    t("저장한 영수증 대조", "Compare saved JSON", "保存したJSONと照合"),
  );
  put(
    "proofHint",
    t(
      "같은 주문과 검수 단계로 다시 계산해 파일 전체를 대조합니다. 파일은 기기에서만 읽으며 외부 발행자의 진위는 보증하지 않습니다.",
      "Recompute the current order at this stage and match the entire record on this device. This does not authenticate a third-party issuer.",
      "現在の注文と検収段階で再計算し、ファイル全体を端末内で照合します。外部発行者の真正性は保証しません。",
    ),
  );
  put("proofResult", "");
  $("proofOpen").value = "";
  $("proofLabel").onclick = () => $("proofOpen").click();
  $("proofSave").onclick = () =>
    saveFile(
      "exhibit-" + s.f.city + "-" + s.config.step + ".json",
      JSON.stringify(o.proof, null, 2),
      "application/json",
    );
  $("proofOpen").onchange = async () => {
    const file = $("proofOpen").files[0];
    if (!file) return;
    let pass = false;
    try {
      pass =
        file.size <= 490000 && (await matchFile(s.config, await file.text()));
    } catch {}
    if (file !== $("proofOpen").files[0]) return;
    $("proofResult").dataset.pass = String(pass);
    put(
      "proofResult",
      pass
        ? t(
            "일치 · 같은 주문과 검수 결과입니다.",
            "Match · same order and results.",
            "一致 · 同じ注文と検収結果です。",
          )
        : t(
            "불일치 · 주문 조건과 검수 단계를 확인하세요.",
            "Mismatch · check order and review stage.",
            "不一致 · 注文条件と検収段階をご確認ください。",
          ),
    );
    $("proofOpen").value = "";
  };
}

function help(s) {
  put(
    "methodName",
    t(
      "전시를 준비하는 기준",
      "How the exhibition works",
      "展示の準備と計算方法",
    ),
  );
  const info = [
    [
      t("공통 예산 한 개", "One shared budget", "共通の予算"),
      t(
        "전시 AI가 촬영 AI와 자료 보관소에서 기록을 구입합니다. 안내 로봇은 부족한 전력을 주문합니다. 콘텐츠와 충전은 각각 최대 0.600 MOC까지, 합계는 지정한 예산까지만 예약할 수 있습니다.",
        "A simulated curator buys records from camera and archive agents. A guide robot buys electricity. Content and power each have a 0.600 MOC ceiling, both subject to the shared budget.",
        "展示AIが撮影AIと資料庫から記録を買い、案内ロボットは不足する電力を注文します。コンテンツと電力はそれぞれ最大0.600 MOCで、合計は共通予算内です。",
      ),
    ],
    [
      t("첫 견적과 추천안", "Initial vs suggested order", "初期見積もりと提案"),
      strategy(s) +
        " · " +
        bill(s.raw.total) +
        ". " +
        t(
          "추천안은 세 목표 중 완료 수를 가장 먼저 따지고, 다음으로 예약 금액이 적은 안을 고릅니다. 동점이면 시각 기록, 사진 순으로 우선합니다. 해당 시간의 발전량을 이미 안다고 가정한 규칙 계산입니다. 예측 성능을 재는 실험은 아닙니다.",
          "The rule maximizes complete goals, then minimizes committed funds. Ties favor the time record and then photos. It uses the selected hour’s known output, so it measures hindsight rather than forecast skill.",
          "達成数を最大にし、次に確保額を最小にします。同点なら時刻の記録、写真の順で優先します。対象時刻の発電量が既知という条件でのルール計算です。予測精度の評価には使えません。",
        ),
    ],
    [
      t("사진 판정", "Photos", "写真の判定"),
      t(
        "지형은 100 m 간격으로 표본화한 높이 자료입니다. 불빛과 촬영 지점은 가상입니다. 같은 불빛은 한 번만 세고 다른 사진에서 전부 보이는 유료 묶음은 주문할 수 없습니다. A는 무료, B와 C는 각각 0.120, 0.180 MOC입니다.",
        "Elevations are sampled 100 m apart. Lights and cameras are fictional. Count each light once. A paid set must add a light unique to it in the order. A is free, B costs 0.120 and C costs 0.180 MOC.",
        "標高は100 m間隔のサンプルで、光と撮影地点は架空です。同じ光は一度だけ数え、固有の光が増えない有料セットは注文できません。Aは無料、Bは0.120、Cは0.180 MOCです。",
      ),
    ],
    [
      t("시각 판정", "Time record", "時刻の判定"),
      t(
        "현지 시각이 반복되면 두 번째, 건너뛰면 다음 날 같은 시각으로 별도 허락한 주문입니다. 원래 요청과 실제 시각은 아래 카드에서 비교할 수 있습니다.",
        "The buyer explicitly requests the second occurrence of repeated times and authorizes the same time on the following day for skipped times. The source card lists both the request and its resolution.",
        "重なる時刻は2回目、存在しない時刻は翌日の同時刻を依頼者が許可した注文です。資料カードで元の依頼と採用時刻を比較できます。",
      ),
    ],
    [
      t("충전량과 요금", "Charging and billing", "充電と料金"),
      t(
        "한 시간의 지표면 일사량(Wh/m²)에 600 W 설비와 효율 계수 0.8을 가정해 0.48을 곱하고 Wh 단위로 반올림합니다. 충전 전력량은 150 Wh까지 주문합니다. 실제로 받은 모의 계량값만큼 0.004 MOC/Wh로 정산합니다. 날짜는 비교를 위해 고른 예시로 연간 대표값이 아닙니다.",
        "Multiply hourly surface exposure in Wh/m² by 0.48 and round to Wh, assuming a 600 W array and an 80% yield factor. Order up to 150 Wh. Only delivered units on the simulated meter are settled at 0.004 MOC/Wh. Dates are selected examples, not annual averages.",
        "1時間の日射量（Wh/m²）に600 Wの設備と係数0.8を仮定し、0.48を掛けてWh単位で四捨五入します。上限150 Whで、模擬メーターの受取量のみ0.004 MOC/Whで精算します。日付は比較例で年間を代表しません。",
      ),
    ],
    [
      t("결제 전 확인", "Before payment", "支払い前の確認"),
      t(
        "비교용 파일의 지문과 계량기 기록을 검사합니다. 오류가 있는 주문은 수정본을 받은 뒤 다시 대조합니다. 시연용 판매자, 가격, 납품 자료를 사용합니다. 실시간 통신이나 지갑 연결은 없습니다.",
        "The SDK checks file digests and meter records. It rechecks corrected deliveries before paying. Sellers, prices and delivery records are simulated. No live feeds or wallets.",
        "SDKがファイルのダイジェストとメーター記録を確認します。誤りは訂正後に再確認します。売り手、価格、納品物は模擬設定で、ライブ通信やウォレット接続はありません。",
      ),
    ],
  ];
  $("rules").innerHTML =
    info.map(([h, p]) => `<h3>${h}</h3><p>${p}</p>`).join("") +
    `<h3>${t("자료 출처", "Data sources", "出典")}</h3>
 <p><a href="https://registry.opendata.aws/terrain-tiles/">Mapzen Terrain Tiles</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">USGS SRTM, GMTED2010 · NOAA ETOPO1</a></p>
 <p><a href="https://www.iana.org/time-zones">IANA Time Zone Database 2026f</a></p>
 <p><a href="https://power.larc.nasa.gov/">NASA POWER</a> · <a href="${s.sun.view.city.source}">${s.sun.view.city[lang]} ↗</a></p>`;
}
export function panels(get, change, toggle, finished) {
  const openFind = dialog("finder", "exitFind", "roomList", toggle);
  const openDay = dialog("historyPane", "exitHistory", "moreDates", toggle);
  const openBook = dialog("bookPane", "exitBook", "receipt", toggle);
  const openMethod = dialog("methodsPane", "exitMethod", "method", toggle);
  let rows = [],
    d;
  const search = () => findDisplay(rows, finished);
  $("roomList").onclick = () => {
    rows = names.map((city) => fair({ city }));
    put(
      "findTitle",
      t(
        "도시 90곳, 30개의 전시",
        "90 cities, 30 exhibitions",
        "90都市、30の展示",
      ),
    );
    put(
      "findNote",
      tags().join(" · ") +
        " — " +
        t(
          "각 조합은 예산 1 MOC로 시작해요.",
          "Start with 1 MOC on each default date.",
          "初期日時と1 MOCで開始します。",
        ),
    );
    $("lookUp").placeholder = t(
      "도시나 나라 검색",
      "City or country",
      "都市・国を検索",
    );
    $("lookUp").value = "";
    announce("lookUp", $("lookUp").placeholder);
    announce(
      "lessonChoice",
      t("첫 견적 유형", "Initial quote type", "初期見積もりの種類"),
    );
    announce(
      "listCSV",
      t("30개 조합 내려받기", "Export 30 sets", "30組を書き出す"),
    );
    $("lessonChoice").innerHTML = Object.entries(challenges())
      .map((entry) => option(...entry))
      .join("");
    search();
    openFind();
  };
  $("lookUp").oninput = search;
  $("lessonChoice").onchange = search;
  $("destinations").onclick = (e) => {
    const node = e.target.closest("button[data-room]");
    if (!node) return;
    $("finder").close();
    change({ city: node.dataset.room });
  };
  $("listCSV").onclick = () => saveFile("exhibitions.csv", exposure(rows[0]));
  const setDay = () => {
    const spot = $("monthly").contains(document.activeElement)
      ? document.activeElement.dataset.day
      : null;
    d = history(get().s, $("datePick").value, Number($("hourPick").value));
    if (spot)
      $("monthly")
        .querySelector('[data-day="' + spot + '"]')
        ?.focus({ preventScroll: true });
  };
  function selectDay(date, start) {
    $("datePick").value = date;
    $("hourPick").value = start;
    setDay();
  }
  function pick() {
    const { s } = get();
    $("datePick").innerHTML = days.map((v) => option(v, v)).join("");
    $("hourPick").innerHTML = shifts
      .map((v) =>
        option(
          v,
          fair({ city: s.f.city, date: s.config.date, start: v }).sun.view
            .stamps[0],
        ),
      )
      .join("");
    announce("datePick", t("날짜", "Date", "日付"));
    announce("hourPick", t("현지 시각", "Local start", "現地時刻"));
    announce(
      "dailyCSV",
      t("44일 자료 내려받기", "Export 44 days", "44日分を書き出す"),
    );
    selectDay(s.config.date, s.config.start);
    openDay();
  }
  $("moreDates").onclick = pick;
  $("monthly").onclick = (e) => {
    const node = e.target.closest("[data-day]");
    if (node) selectDay(node.dataset.day, d.config.start);
  };
  $("datePick").onchange = $("hourPick").onchange = setDay;
  $("restoreDay").onclick = () => selectDay(d.f.date, d.f.start);
  $("dailyCSV").onclick = () =>
    saveFile(d.f.host + "-" + d.config.start + "h.csv", csv(d));
  $("useDay").onclick = () => {
    $("historyPane").close();
    change({
      date: d.config.date,
      start: d.config.start,
      ...settingsFor(d.raw),
    });
    if ($("orderBox").getBoundingClientRect().bottom < 0)
      $("orderBox").scrollIntoView({ block: "center" });
  };
  $("receipt").onclick = () => {
    const { s, o } = get();
    if (!o) return;
    receipt(s, o);
    openBook();
  };
  $("method").onclick = () => {
    help(get().s);
    openMethod();
  };
  return { pick, showReceipt: () => $("receipt").click() };
}
