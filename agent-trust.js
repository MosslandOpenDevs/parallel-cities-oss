import { tr, number, lang } from "./site.js";
import { t } from "./agent-words.js";
import { evaluate } from "./agent-coverage.js";
import { pt, when, label } from "./agent-art.js";

const $ = (x) => document.getElementById(x);
const set = (id, text) => {
  $(id).textContent = text;
};
const rate = (v, digits = 1) =>
  v === null ? "—" : number(v * 100, digits) + "%";
// The rounded percentages must not suggest a tie when totals differ.
function precision(a, b) {
  if (a === b || a === null || b === null) return 1;
  let digits = 1;
  while (digits < 7 && rate(a, digits) === rate(b, digits)) digits++;
  return digits;
}
const labels = ["success", "failure", "hidden", "abstain"];
function profile(row, name, k, digits) {
  const list = [row.correct, row.failures, row.missing, row.deferred];
  const city = row.n <= 52;
  const tiles = list
    .map((n, i) =>
      city
        ? `<i class="${labels[i]}"></i>`.repeat(n)
        : `<i class="${labels[i]}" style="width:${(100 * n) / row.n}%"></i>`,
    )
    .join("");
  return `<div class="profile"><h3><span class="letter">${k}</span>${name}</h3>
  <div class="inline baseline"><strong class="figure">${rate(row.precision, digits)}</strong><b>${number(row.correct)} / ${number(row.shown)}</b></div>
  <div aria-hidden="true" class="${city ? "tiles" : "strip"}">${tiles}</div>
  <dl>${labels.map((key, i) => `<div><dt>${t(key)}</dt><dd>${number(list[i])}</dd></div>`).join("")}</dl></div>`;
}
function ranges(row, name) {
  const digits = precision(row.low, row.high);
  return `<div class="range"><div class="inline"><b>${name}</b>
    <b>${rate(row.low, digits)}${row.high === row.low ? "" : " – " + rate(row.high, digits)}</b></div>
    <div class="strip"><i class="success" style="width:${row.low * 100}%"></i><i class="hidden" style="width:${(row.high - row.low) * 100}%"></i></div></div>`;
}
const pill = (key, v) => `<div><dt>${key}</dt><dd>${v}</dd></div>`;

export function showRecord(p, r, href) {
  const robot = r.domain === "robot";
  const { a, b, visible, verified, robust, detail, enough } = evaluate(p, r);
  const names = robot
    ? [
        tr("항상 버틴다", "Always upright", "常に転倒なし"),
        tr("직전과 같다", "Repeat first result", "直前と同じ"),
      ]
    : [
        tr("무료로 선택", "Free rule", "無料で選択"),
        tr("지출 규칙 적용", "Budgeted agent", "予算付きAI"),
      ];
  for (const el of document.querySelectorAll("[data-domain]"))
    el.setAttribute("aria-pressed", el.dataset.domain === r.domain);
  $("omit").value = r.omit;
  set("portion", r.omit + "%");
  $("defer").checked = r.defer;
  $("botFilter").hidden = !robot;
  $("force").value = r.force;
  $("width").value = r.width;
  $("weeks").hidden = robot;
  $("weeks").value = r.weeks;
  const publicLabel = visible === 1 ? names[0] : names[1];
  const actual = verified === 1 ? names[0] : names[1];
  set(
    "resultTitle",
    tr(
      `공개 정답률 · 등록 ${number(a.n)}건씩`,
      `Reported accuracy · ${number(a.n)} trials each`,
      `公開正解率 · 各${number(a.n)}件登録`,
    ),
  );
  const outcome = !enough
    ? tr(
        "공개한 판단이 20건 미만이라 순위를 보류합니다.",
        "Fewer than 20 reported decisions. Ranking withheld.",
        "報告された判定が20件未満のため、順位は保留です。",
      )
    : visible * verified === -1
      ? tr(
          "공개 기록만 보면 순위가 뒤집힙니다.",
          "Missing reports reverse the ranking.",
          "公開記録だけでは順位が逆転します。",
        )
      : visible === 0
        ? tr(
            "공개한 정답률은 같습니다.",
            "Reported accuracy is tied.",
            "公開正解率は同じです。",
          )
        : tr(
            `공개 정답률은 ‘${publicLabel}’ 쪽이 높습니다.`,
            `“${publicLabel}” leads on reported accuracy.`,
            `公開正解率は「${publicLabel}」が上位です。`,
          );
  set("spin", outcome);
  const fact = !enough
    ? tr(
        "먼저 충분한 기록을 확보하세요.",
        "Collect more observations before ranking.",
        "比較にはさらに記録が必要です。",
      )
    : verified === 0
      ? tr(
          "두 방식의 성공 횟수는 같습니다.",
          "Both have the same number correct.",
          "正解数は同じです。",
        )
      : tr(
          `전체 기록에서는 ‘${actual}’ 쪽이 ${number(Math.abs(a.correct - b.correct))}건 더 맞혔습니다.`,
          `With every trial counted, “${actual}” gets ${number(Math.abs(a.correct - b.correct))} more right.`,
          `全記録では「${actual}」が${number(Math.abs(a.correct - b.correct))}件多く正解しました。`,
        );
  set(
    "spinNote",
    tr(
      `첫 번째 방식의 실패 ${number(a.mistakes)}건 중 ${number(a.missing)}건을 숨겼습니다. `,
      `Omitted ${number(a.missing)} of the first rule’s ${number(a.mistakes)} misses. `,
      `1つ目の方法の失敗${number(a.mistakes)}件中${number(a.missing)}件を隠しました。`,
    ) + fact,
  );
  set("live", outcome + " " + fact);
  $("profiles").innerHTML =
    profile(a, names[0], "1", precision(a.precision, b.precision)) +
    profile(b, names[1], "2", precision(a.precision, b.precision));
  $("legend").innerHTML =
    labels.map((k) => `<span><i class="${k}"></i>${t(k)}</span>`).join("") +
    `<small>${robot ? tr("막대 전체 = 등록한 실험", "Full bar = all registered pairs", "棒全体 = 登録ペア") : tr("한 칸 = 토요일 하루 · 결과별 정렬", "One cell per Saturday, grouped by outcome", "1マス = 土曜1日 · 結果別")}</small>`;
  set(
    "denominator",
    !enough
      ? tr(
          "20건은 이 실험에서 정한 표시 기준입니다. 정확도나 통계적 유의성을 보장하지 않습니다.",
          "Twenty is a display threshold, not a claim of statistical significance.",
          "20件は表示するための基準で、統計的有意性を意味しません。",
        )
      : robust === null
        ? tr(
            "공개 기록만으로는 우위를 확정할 수 없습니다. 빗금은 결과를 알 수 없는 몫입니다.",
            "The public record cannot establish a winner. Hatching shows the unknown portion.",
            "公開情報だけでは優劣を決められません。斜線は結果不明の割合です。",
          )
        : tr(
            "등록한 모든 실험 중 성공한 비율입니다. 미보고 건을 모두 성공으로 봐도 순위가 같습니다.",
            "The denominator includes all registered trials. Treating every missing report as correct leaves the ranking unchanged.",
            "登録した全件に対する正解率です。未報告をすべて正解とみなしても順位は変わりません。",
          ),
  );
  $("ranges").innerHTML = ranges(a, names[0]) + ranges(b, names[1]);
  set(
    "deferLabel",
    robot
      ? tr(
          "두 번째 방식에서 먼저 넘어진 경우 판단 보류",
          "Rule 2 abstains after a first fall",
          "方法2は初回に転倒した場合に判断保留",
        )
      : tr(
          "AI가 일정 정보를 쓰지 못한 날은 판단 보류",
          "Abstain when no listing was used",
          "照会結果を使わなかった日は判断保留",
        ),
  );
  $("followup").hidden = false;
  if (robot) {
    set(
      "triage",
      tr(
        "실제로 넘어질 때는?",
        "When the simulation falls",
        "転倒したケースでは？",
      ),
    );
    const { falls, caught } = detail;
    set(
      "followTitle",
      tr(
        "충격 방향별로 두 번의 결과가 바뀐 비율",
        "When a later push changes the outcome",
        "衝撃の向き別に結果が変わった割合",
      ),
    );
    set(
      "windowNote",
      tr(
        `G1 모의실험 ${number(detail.matched)}쌍을 개별 실행 기록에서 다시 집계했습니다. 같은 입력에서 시점만 50ms 늦춘 결과입니다. 방향을 선택하면 해당 사례로 이동합니다.`,
        `Recounted ${number(detail.matched)} pairs from individual runs. Only the onset shifts by 50 ms. Open a direction to inspect a pair.`,
        `G1の個別記録から${number(detail.matched)}ペアを再集計。衝撃を50ミリ秒遅らせた結果です。向きを押すと該当例を開けます。`,
      ),
    );
    $("instances").className = "angles";
    $("instances").innerHTML = detail.byAngle
      .map((cells, i) => {
        const change = cells[1] + cells[2],
          total = cells.reduce((x, y) => x + y, 0);
        const entry = detail.perAngle[i];
        return `<a class="compass" href="https://mosslandopendevs.github.io/physical-sim-lab/robots/workspace/?lang=${lang}&amp;width=${entry.ms}&amp;j=${entry.j}&amp;angle=${entry.angle}&amp;a=${entry.phase}"><b>${i * 22.5}°</b><i><i style="width:${(100 * change) / total}%"></i></i><span>${rate(change / total)} ↗</span></a>`;
      })
      .join("");
    const ring = polar(detail.byAngle);
    $("instances").innerHTML =
      ring + "<div class=angleList>" + $("instances").innerHTML + "</div>";
    const note = falls
      ? tr(
          `모의실험에서 두 번째에 넘어진 ${number(falls)}건 중 맞힌 수입니다. 판단 보류는 성공으로 세지 않습니다.`,
          `Falls predicted out of ${number(falls)} simulated falls on the second run. Abstaining earns no credit.`,
          `2回目に転倒した${number(falls)}件のうち予測できた数です。保留は正解に含めません。`,
        )
      : tr(
          "넘어진 사례가 없어 감지율을 계산할 수 없습니다.",
          "No falls in this group. Detection rate is undefined.",
          "転倒例がなく検出率は算出できません。",
        );
    $("extra").innerHTML =
      `<p>${note}</p><dl class="two">${pill(names[0], falls ? "0 / " + number(falls) : "—")}${pill(names[1], falls ? number(caught) + " / " + number(falls) : "—")}</dl>`;
    $("sourceLink").href =
      "https://mosslandopendevs.github.io/physical-sim-lab/robots/workspace/?lang=" +
      lang +
      "&width=" +
      (r.width || 100) +
      "&j=" +
      (r.force || 24) +
      "&angle=247.5&a=0";
    set(
      "sourceText",
      tr("G1 예시 한 쌍 보기", "Open a G1 pair", "G1の1ペアを見る"),
    );
  } else {
    set(
      "triage",
      tr(
        "정답과 수익은 다릅니다",
        "Correct choices vs gain",
        "正解と効果の違い",
      ),
    );
    const { ties, net, withNoCall } = detail;
    $("extra").innerHTML = `<p>${tr(
      `선택 기간의 조회료와 이동비를 반영했습니다. 두 역의 배부량이 같았던 ${ties}일은 어느 역을 골라도 정답입니다.`,
      `Period scores include lookup and moving costs. Both stations count as correct on ${ties} tied days.`,
      `照会と移動の費用を引いた期間内の得点です。同数の${ties}日間は両駅とも正解とします。`,
    )}</p>
      <dl class="two">${pill(names[0], pt(withNoCall))}${pill(names[1], pt(net))}</dl>
      <p class="note">${t(p.mode)} · ${t("fee")} ${pt(p.price)}. ${tr("판단 보류 설정은 이 화면의 실적 집계에만 적용됩니다.", "Abstentions affect the reporting exercise only.", "保留の設定はこの実績集計にのみ適用されます。")}</p>`;

    set(
      "followTitle",
      tr(
        "비용을 내고도 배부량이 적은 역을 고른 날",
        "Paid, but picked the lower-yield station",
        "照会後に配布の少ない駅を選んだ日",
      ),
    );
    set(
      "windowNote",
      tr(
        `${detail.from} – ${detail.to} · 하차 인원에서 ${detail.matched}주를 다시 계산했습니다. 유료 조회 뒤 역 선택이 빗나간 날은 ${detail.misses.length}일입니다. 주간 점수 차이가 낮은 순으로 최대 4일을 표시합니다.`,
        `${detail.from} – ${detail.to} · ${detail.matched} weeks recounted from exits. ${detail.misses.length} paid misses. Up to four shown, lowest weekly score change first.`,
        `${detail.from} – ${detail.to} · 降車記録から${detail.matched}週を再計算。照会して外した${detail.misses.length}日のうち、週の点差が低い順に最大4日を表示。`,
      ),
    );
    $("instances").className = "dates";
    $("instances").innerHTML = detail.misses
      .slice(0, 4)
      .map((row) => {
        const u = new URL(href, location.href);
        u.searchParams.set("week", row.i);
        return `<a href="agent.html${u.search}"><b>${when(row.d)} ↗</b>
      <span>${label(row.loc)}</span><span>${row.amt[row.loc]} / ${Math.max(...row.amt)} ${tr("장", "cards", "枚")}</span>
      <span>${t("fee")} ${pt(row.value)}</span></a>`;
      })
      .join("");
    $("sourceLink").href = href;
    set(
      "sourceText",
      tr("지출 판단 확인하기", "Inspect the spending rule", "支出の判断を見る"),
    );
  }
}

function polar(cells) {
  const rates = cells.map(([a, b, c, d]) => (b + c) / (a + b + c + d));
  const max = Math.max(0.05, Math.ceil(Math.max(...rates) * 20) / 20);
  const point = (i, r) => [
    150 + Math.cos((i * Math.PI) / 8) * r,
    145 - Math.sin((i * Math.PI) / 8) * r,
  ];
  const pointText = (p) => p.map((x) => x.toFixed(2)).join(",");
  const peak = rates.indexOf(Math.max(...rates));
  const color = (i) =>
    rates[i] && rates[i] === rates[peak] ? "var(--bad)" : "var(--accent)";
  const mesh = rates
    .map(
      (_, i) =>
        `<path d="M150 145L${pointText(point(i, 98))}" stroke="var(--grid)"/>`,
    )
    .join("");
  const bars = rates
    .map((v, i) => {
      const p0 = point(i, 6),
        p1 = point(i, 6 + (92 * v) / max);
      const [x, y] = point(i, 119);
      return `<path d="M${pointText(p0)}L${pointText(p1)}" stroke="${color(i)}" stroke-width="8" opacity="${v ? 1 : 0}" stroke-linecap="round"/>
   <text x="${x}" y="${y + 4}" font-size="11" fill="${v && rates[peak] === v ? "var(--bad)" : "var(--muted)"}" text-anchor="middle">${i * 22.5}°</text>`;
    })
    .join("");
  return `<div class="polar"><svg aria-hidden="true" viewBox="0 0 300 285">
   ${[52, 98].map((r) => `<circle r="${r}" cx="150" cy="145" fill="none" stroke="var(--grid)"/>`).join("")}
   ${mesh}${bars}<circle r="5" cx="150" cy="145" fill="var(--ink)"/></svg>
   <div>${tr("바깥 원", "Outer ring", "外周")} ${rate(max)} · ${tr("최대", "Peak", "最大")} ${rate(rates[peak])}</div></div>`;
}
