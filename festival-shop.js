import { $, put, announce, pressed, t, lang, saveFile } from "./world-ui.js";
import {
  moc,
  plans,
  seats,
  count,
  has,
  digits,
  prices,
  high,
  low,
} from "./festival-model.js";
import { album, compare } from "./festival-ledger.js";
import { tagPlan, labelLed, asMeter } from "./festival-copy.js";
import { sources } from "./festival-prints.js";
const cap = (n) => moc(n) + " MOC";
const lineSeats = ["A", "B", "C"];
const slot = (i, tone, label) =>
  `<span class="${tone}" aria-label="${label}" title="${label}">${i + 1}</span>`;
function bits(set, initial = 0, base = "own") {
  return Array.from({ length: 7 }, (_, i) => {
    const lit = has(set, i),
      own = lit && has(initial, i);
    const tip = lit
      ? own
        ? t("무료 사진", "Own shot", "手持ち")
        : base === "new"
          ? t("추가", "New", "追加")
          : t("보임", "In view", "見える")
      : t("없음", "Missing", "なし");
    return slot(
      i,
      lit ? (own ? "own" : base) : "dim",
      labelLed(i + 1) + " · " + tip,
    );
  }).join("");
}
const suggestion = (s) => {
  const { best, bid } = s;
  if (!bid.within)
    return t(
      "예산을 " +
        cap(bid.fee - s.config.limit) +
        " 넘습니다. 예산을 바꾸거나 다른 조합을 골라 보세요.",
      "This exceeds the budget by " +
        cap(bid.fee - s.config.limit) +
        ". Raise the limit or pick another set.",
      "予算を" +
        cap(bid.fee - s.config.limit) +
        "超えます。予算か組み合わせを変えてください。",
    );
  if (bid.id === "A")
    return best.id === "A"
      ? bid.size === 7
        ? t(
            "무료 사진으로 일곱 칸이 모두 찼습니다. 앨범을 저장하세요.",
            "Your free shots cover all seven. Save your album.",
            "無料の写真で7つそろいました。アルバムを保存できます。",
          )
        : t(
            "이 예산에서는 더 살 사진이 없습니다. 조명 높이 또는 위치를 바꿔 보세요.",
            "No purchase helps at this budget. Adjust the lights or move A.",
            "この予算で追加できる写真はありません。高さかAの位置を変えてみましょう。",
          )
      : t(
          "A에서 무료로 찍은 사진입니다. " +
            tagPlan(best.id) +
            "를 더하면 " +
            best.size +
            "개를 모을 수 있습니다.",
          "Free shots from A. Add " +
            tagPlan(best.id) +
            " for a total of " +
            best.size +
            ".",
          "Aの無料写真です。" +
            tagPlan(best.id) +
            "を足すと計" +
            best.size +
            "個になります。",
        );
  if (!bid.useful)
    return t(
      "겹치는 묶음이 있습니다. " +
        tagPlan(best.id) +
        "만 선택해도 " +
        best.size +
        "개를 확보합니다.",
      "One set adds nothing unique. Choose " +
        tagPlan(best.id) +
        " instead to cover " +
        best.size +
        ".",
      "重複だけのセットがあります。" +
        tagPlan(best.id) +
        "だけで" +
        best.size +
        "個集まります。",
    );
  const stats = t(
    "사진 " +
      bid.shots +
      "장 중 중복 " +
      bid.overlap +
      "장, 새 사진 " +
      bid.add +
      "장입니다.",
    bid.shots + " shots · " + bid.overlap + " repeats · " + bid.add + " new.",
    bid.shots +
      "枚のうち重複" +
      bid.overlap +
      "枚。新たに" +
      bid.add +
      "枚加わります。",
  );
  return (
    stats +
    " " +
    (best === bid
      ? t(
          "예산 안에서 가장 유리합니다.",
          "Best value in budget.",
          "予算内の最適な組み合わせです。",
        )
      : best.size === bid.size
        ? t(
            tagPlan(best.id) +
              "로 바꾸면 " +
              cap(bid.fee - best.fee) +
              "를 아낍니다.",
            tagPlan(best.id) + " saves " + cap(bid.fee - best.fee) + ".",
            tagPlan(best.id) +
              "なら" +
              cap(bid.fee - best.fee) +
              "安くなります。",
          )
        : t(
            tagPlan(best.id) + "라면 " + best.size + "개를 모읍니다.",
            tagPlan(best.id) + " would cover " + best.size + ".",
            tagPlan(best.id) + "なら" + best.size + "個です。",
          ))
  );
};
export function shop({ change, pick, moveScene, focus, inspect }) {
  const row = (node, k) => Array.from(node.querySelectorAll(k));
  const sourcesList = $("matrix"),
    offers = $("offers");
  sourcesList.innerHTML = seats
    .map(
      (letter, i) =>
        `<button type="button" class="numRow" data-lens="${letter}"><b class="k${i}">${letter}</b><span class="slots"></span><span class="per"></span></button>`,
    )
    .join("");
  offers.innerHTML = plans
    .map((id) => `<button data-select="${id}"><b></b><small></small></button>`)
    .join("");
  let s = null,
    entry = null,
    run = 0,
    cached = null;
  const pl = () => s.config.phase;
  for (const element of row(sourcesList, "button"))
    element.onclick = () => pick(element.dataset.lens);
  for (const element of row(offers, "button"))
    element.onclick = () => change({ choice: element.dataset.select });
  $("limit").onchange = () => change({ limit: Number($("limit").value) });
  function start(phase) {
    change({ phase });
    focus(phase === "none" ? "shop" : "receipt");
  }
  $("getOrder").onclick = () => {
    if (s.bid.allowed) {
      start("hold");
      return;
    }
    if (s.best.id !== s.bid.id) change({ choice: s.best.id });
    else if (s.bid.size === 7) inspect();
    else {
      change({ mode: "plan", camera: "A" });
      moveScene(true);
    }
  };
  $("reachSeven").onclick = () => {
    if (s.target.height > high) {
      change({ mode: "plan", camera: "A" });
      moveScene(true);
      return;
    }
    if (
      s.best.size === 7 &&
      s.target.height <= s.config.height &&
      Math.max(low, s.target.height) === s.config.height
    ) {
      change({ choice: s.best.id });
      focus("shop");
      return;
    }
    const height = Math.max(low, s.target.height);
    const fields = { height, choice: s.target.id };
    if (s.config.height === height && s.config.choice === s.target.id) {
      inspect();
      return;
    }
    change(fields);
    moveScene(false);
  };
  $("revise").onclick = () => start("none");
  const advice = () => {
    const { best, bid, config: c } = s;
    put("outcome", suggestion(s));
    const n = tagPlan(best.id);
    const buy = bid.allowed
      ? t(
          "주문 · " + moc(bid.fee) + " MOC",
          "Order · " + moc(bid.fee) + " MOC",
          "模擬注文 · " + moc(bid.fee),
        )
      : best.id !== bid.id
        ? t(n + " 선택", "Choose " + n, n + "を選ぶ")
        : bid.size === 7
          ? t("앨범 완성", "View album", "完成を見る")
          : t("A 위치 바꾸기", "Move camera A", "Aを移動");
    put("getOrder", buy);
    const h = Math.max(low, s.target.height);
    const move = h > high;
    const at = h === c.height && s.best.size === 7;
    $("reachSeven").hidden = at || (move && best.id === "A" && bid.id === "A");
    put(
      "reachSeven",
      move
        ? t("A 옮기기", "Move A", "Aを移動")
        : t(
            "최저 높이 " + h + " m",
            "Min for 7 · " + h + " m",
            "最低 " + h + " m",
          ),
    );
    announce(
      "reachSeven",
      move
        ? t("위치 바꾸기", "Move camera A", "Aを移動")
        : t(
            "이 예산으로 7개가 보이는 최저 높이로 조절",
            "Lowest height for all seven within budget",
            "予算内で7つそろう最低の高さに変更",
          ) +
            " · " +
            h +
            " m",
    );
  };
  const progress = () => {
    const { config: c } = s;
    $("limit").value = String(c.limit);
    row(sourcesList, "button").forEach((button, i) => {
      const v = s.masks[i],
        qty = count(v);
      button.querySelector(".slots").innerHTML = bits(v);
      button.querySelector(".per").textContent =
        i === 0 ? t("무료", "Free", "無料") : moc(prices[i]);
      pressed(button, i === s.at);
      const list =
        digits(v)
          .map((j) => j + 1)
          .join(", ") || "—";
      button.setAttribute(
        "aria-label",
        seats[i] + " · " + qty + " / 7 · " + list + " · " + cap(prices[i]),
      );
    });
    row(offers, "button").forEach((button, i) => {
      const r = s.rows[i],
        n = tagPlan(r.id);
      button.querySelector("b").textContent = n;
      button.querySelector("small").textContent = r.size + " / 7";
      button.classList.toggle("outside", !r.within);
      button.classList.toggle("best", s.best === r);
      button.setAttribute(
        "aria-label",
        n +
          " · " +
          cap(r.fee) +
          " · " +
          r.size +
          " / 7" +
          (!r.within ? t(" · 예산 초과", " · Over budget", " · 予算超過") : ""),
      );
      pressed(button, c.choice === r.id);
    });
    put(
      "resultCount",
      t("합치면 ", "Combined ", "合わせて ") + s.bid.size + " / 7",
    );
    put("resultFee", cap(s.bid.fee));
    $("slots").innerHTML = bits(s.bid.total, s.masks[0], "new");
    advice();
  };
  function settle() {
    const m = entry.snapshot;
    const n = count(entry.paidMask);
    const labels = [
      t("지급", "Paid", "支払済み"),
      t("보류", "Held", "保留"),
      t("잔여", "Available", "残り"),
    ];
    const codes = ["spent", "held", "available"];
    $("money").innerHTML = labels
      .map(
        (v, i) =>
          `<div><small>${v} · MOC</small><b data-balance="${codes[i]}">${m[codes[i]]}</b></div>`,
      )
      .join("");
    $("confirmed").innerHTML = bits(entry.paidMask, s.masks[0], "new");
    const key = s.bid.keys.at(-1);
    const seller = seats[key];
    const missing = digits(s.masks[key]).at(-1) + 1;
    const text = {
      hold: [
        t(
          "주문 금액을 따로 보관합니다",
          "Funds set aside",
          "注文額を確保しました",
        ),
        t(
          "사진 번호를 대조한 다음 지급합니다. 한 장을 빼고 받아 보세요.",
          "The buyer checks every light number first. Try a delivery missing one shot.",
          "写真の番号が一致したら支払います。1枚不足の状態で試しましょう。",
        ),
      ],
      missing: [
        t(
          seller + "의 지급을 보류했습니다",
          seller + " has not been paid",
          seller + "への支払いは保留中",
        ),
        t(
          seller +
            "의 " +
            missing +
            "번 사진이 빠졌습니다. 완전한 묶음만 지급하고 " +
            cap(prices[key]) +
            "는 보관합니다.",
          seller +
            " left out light " +
            missing +
            ". Only complete sets are paid. " +
            cap(prices[key]) +
            " stays on hold.",
          seller +
            "の" +
            missing +
            "番が不足しています。完全なセットだけ支払い、" +
            cap(prices[key]) +
            "を保留します。",
        ),
      ],
      confirm: [
        t(
          "모든 사진 번호가 맞습니다",
          "Every light number matches",
          "すべての番号が一致しました",
        ),
        t(
          "확인된 사진 묶음에 " +
            m.spent +
            " MOC를 지급했습니다. 같은 청구가 또 오면 어떻게 될까요?",
          "Paid " +
            m.spent +
            " MOC for verified sets. What happens if the same bill arrives again?",
          "確認したセットに" +
            m.spent +
            " MOCを支払いました。同じ請求がもう一度届いたら？",
        ),
      ],
      replace: [
        t(
          missing + "번을 다시 받았습니다",
          "Light " + missing + " restored",
          missing + "番が届きました",
        ),
        t(
          "빠졌던 번호까지 확인했습니다. 총 " +
            m.spent +
            " MOC가 지급됐습니다.",
          "The missing shot now matches. Total paid is " + m.spent + " MOC.",
          "不足分を確認しました。支払総額は" + m.spent + " MOCです。",
        ),
      ],
      repeat: [
        t("이미 지급한 청구입니다", "Already paid", "支払い済みの請求です"),
        t(
          "같은 거래라 추가 지급은 0.000 MOC입니다. 총액은 " +
            m.spent +
            " MOC 그대로입니다.",
          "The duplicate added 0.000 MOC. Total paid stays at " +
            m.spent +
            " MOC.",
          "重複請求の追加支払いは0.000 MOC。合計は" +
            m.spent +
            " MOCのままです。",
        ),
      ],
    };
    const p = pl(),
      [a, b] = text[p] || text.repeat;
    put("paidTitle", n + " / 7 · " + a);
    put("detail", b);
    const next =
      p === "hold"
        ? [
            ["missing", t("한 장 빼고 받기", "Leave one out", "1枚不足")],
            ["confirm", t("정상 납품", "Full delivery", "全数を受け取る")],
          ]
        : p === "missing"
          ? [
              [
                "replace",
                t("누락분 받기", "Get missing shot", "不足分を受け取る"),
              ],
            ]
          : ["replace", "confirm"].includes(p)
            ? [
                [
                  p === "replace" ? "repeat" : "retry",
                  t(
                    "같은 청구 다시 받기",
                    "Repeat the invoice",
                    "再請求を試す",
                  ),
                ],
              ]
            : [["photo", t("결과 저장하기", "Open album", "結果を保存")]];
    $("payButtons").innerHTML = next
      .map(
        ([phase, label], i) =>
          `<button data-act="${phase}" class="${i === 0 ? "solid" : ""}">${label}</button>`,
      )
      .join("");
    row($("payButtons"), "button").forEach(
      (b) =>
        (b.onclick = () =>
          b.dataset.act === "photo" ? inspect() : start(b.dataset.act)),
    );
    $("receipt").dataset.phase = p;
    $("receipt").removeAttribute("aria-busy");
    $("photo").disabled = false;
    $("proof").disabled = false;
  }
  async function refresh(v) {
    s = v;
    progress();
    const ordered = pl() !== "none";
    $("shop").hidden = ordered;
    $("receipt").hidden = !ordered;
    const { city, limit, x, y, height, choice, phase } = s.config;
    const id = [city, x, y, height, limit, choice, phase].join("/");
    if (cached === id && entry) {
      settle();
      return;
    }
    const k = ++run;
    cached = null;
    entry = null;
    put("auditText", "");
    $("photo").disabled = ordered;
    $("proof").disabled = true;
    $("receipt").removeAttribute("data-phase");
    if (!ordered) return;
    $("receipt").setAttribute("aria-busy", "true");
    for (const el of [
      "money",
      "confirmed",
      "paidTitle",
      "detail",
      "payButtons",
    ])
      put(el, "");
    try {
      const v = await album(s.config);
      if (run !== k) return;
      if (!v.ok) throw Error("order");
      entry = v;
      cached = id;
      settle();
    } catch {
      if (run === k) {
        put(
          "detail",
          t(
            "주문을 대조할 수 없어 지급을 중단했습니다.",
            "Order verification failed. Payment paused.",
            "照合できないため支払いを停止しました。",
          ),
        );
        $("receipt").removeAttribute("aria-busy");
      }
    }
  }
  const viewLog = () => {
    if (!entry) return;
    const labels = {
      reserved: t("예산 확보", "Reserved", "確保"),
      content: t("누락 발견", "Missing shot", "不足"),
      verified: t("번호 일치", "Matched", "一致"),
      unverified: t("지급 보류", "On hold", "保留"),
      paid: t("지급", "Paid", "支払い"),
      duplicate: t("중복 차단", "Duplicate", "重複を拒否"),
    };
    const h = [
      "AI",
      t("결과", "Result", "結果"),
      t("지급", "Paid", "支払"),
      t("보류", "Held", "保留"),
      t("잔여", "Left", "残り"),
      t("앨범", "Album", "取得"),
    ];
    $("events").innerHTML =
      `<table><caption>${paid()} · MOC</caption><thead><tr>${h.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${entry.events.map((e) => `<tr data-code="${e.code}"><th>${seats[e.camera]}</th><td>${labels[e.code]}</td><td>${e.spent}</td><td>${e.held}</td><td>${e.available}</td><td>${e.accepted}/7</td></tr>`).join("")}</tbody></table>`;
    put("auditText", "");
  };
  const paid = () =>
    t("모의 지급 누계", "Simulated running totals", "模擬支払の累計");
  $("download").onclick = () =>
    entry &&
    saveFile(
      "festival-" + s.r.city + "-" + pl() + ".json",
      JSON.stringify(entry.proof, null, 2) + "\n",
      "application/json",
    );
  $("openAudit").onclick = () => $("saved").click();
  $("saved").onchange = async (e) => {
    const ref = run;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !entry) return;
    let ok = false;
    try {
      if (file.size <= 300000) ok = await compare(s.config, await file.text());
    } catch {}
    if (ref === run) {
      put(
        "auditText",
        ok
          ? t(
              "현재 주문과 일치합니다.",
              "Matches the current order.",
              "現在の注文と一致しました。",
            )
          : t(
              "일치하지 않습니다. 도시와 주문 단계를 확인하세요.",
              "No match. Check the city and order step.",
              "不一致です。都市と注文の段階を確認してください。",
            ),
      );
      $("auditText").dataset.ok = String(ok);
    }
  };
  return {
    refresh,
    viewLog,
    get receipt() {
      return entry;
    },
  };
}
