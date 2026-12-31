import { tr as t, lang } from "./site.js";
import { plans, two } from "./counters-model.js";
export const cities = {
  taipei: ["TW", "타이베이", "Taipei", "台北"],
  seattle: ["US", "시애틀", "Seattle", "シアトル"],
  paris: ["FR", "파리", "Paris", "パリ"],
  newyork: ["US", "뉴욕", "New York", "ニューヨーク"],
  buenosaires: ["AR", "부에노스아이레스", "Buenos Aires", "ブエノスアイレス"],
  mexico: ["MX", "멕시코시티", "Mexico City", "メキシコシティ"],
  zurich: ["CH", "취리히", "Zürich", "チューリヒ"],
  dublin: ["IE", "더블린", "Dublin", "ダブリン"],
  singapore: ["SG", "싱가포르", "Singapore", "シンガポール"],
};
export const name = (id) => t(...cities[id].slice(1));
export const chartNumber = (n) =>
  n.toLocaleString(lang, { maximumFractionDigits: 2 });
export const start = (n) => two(n) + ":00";
const pair = (x, y) => chartNumber(x) + " / " + chartNumber(y);
const ccs = "https://creativecommons.org/licenses/by/4.0/";
export function copy(id) {
  const now = plans[id];
  const passage = t("건", "trips", "件"),
    miss = t("처리 한도 초과", "Over capacity", "上限を超えた数");
  switch (id) {
    case "taipei":
      return {
        case: t(
          "타이베이역과 시먼역",
          "Taipei Main and Ximen",
          "台北駅と西門駅",
        ),
        question: t(
          "안내판 한 대, 언제 반대 방향으로 돌릴까요?",
          "When should one display change direction?",
          "案内板を逆方向に切り替えるなら何時？",
        ),
        hint: t(
          "두 역을 오간 지하철 기록을 보면서 안내판을 돌릴 시각을 골라 보세요. 초록불이 켜진 쪽으로 안내합니다.",
          "Choose when to switch a sign between two metro flows. Green marks the direction it serves.",
          "駅間の乗車記録を見て切り替え時刻を選びます。緑のランプが案内中の方向です。",
        ),
        knob: t(
          "시먼발 안내로 바꿀 시각",
          "Switch to trips from Ximen",
          "西門発の案内に切り替える時刻",
        ),
        options: now.map(start),
        a: t("타이베이발만 안내", "Taipei Main only", "台北発のみ"),
        b: t("한 번 방향 전환", "Switch once", "1回切り替え"),
        labels: [
          t("타이베이 → 시먼", "Main → Ximen", "台北 → 西門"),
          t("시먼 → 타이베이", "Ximen → Main", "西門 → 台北"),
        ],
        reading: t(
          "역 사이의 시간대별 이용 건수",
          "Hourly journeys between the two stations",
          "駅間の時間帯別乗車数",
        ),
        live: (f, k) =>
          t("안내", "Showing", "案内") +
          " · " +
          (f["show" + k]
            ? t("시먼 → 타이베이", "Ximen → Main", "西門 → 台北")
            : t("타이베이 → 시먼", "Main → Ximen", "台北 → 西門")),
        lead: t(
          "안내 대상에서 빠진 이용 건수",
          "Trips outside sign coverage",
          "案内の対象外となる乗車数",
        ),
        chart: t("안내 대상 외", "Not covered", "案内対象外"),
        unit: passage,
        reason: (r, f) =>
          t(
            `이 시간에 타이베이역에서 시먼역으로 ${chartNumber(f.x)}건, 반대 방향으로 ${chartNumber(f.y)}건이 집계됐습니다. 한 번에 한 방향만 안내할 수 있습니다.`,
            `${chartNumber(f.x)} trips from Taipei Main to Ximen and ${chartNumber(f.y)} the other way. The display covers one direction at a time.`,
            `台北から西門は${chartNumber(f.x)}件、逆方向は${chartNumber(f.y)}件。同時に案内できるのは片方向だけです。`,
          ),
        method: t(
          "타이베이 지하철 승하차 자료에서 두 역 사이의 양방향 기록만 골랐습니다. 기준안은 하루 종일 타이베이발을 안내합니다. 변경안은 선택한 시각부터 시먼발로 바꿉니다. 자료에 없는 02~04시 구간은 빗금으로 표시하고 계산에서 뺐습니다.",
          "Use only the two directed station pairs in the Taipei Metro file. A always serves passengers from Taipei Main. B switches to those from Ximen at the selected hour. Hatched hours 02–04 are absent from the file and excluded.",
          "台北メトロの両駅間の記録のみを抽出。基本は終日台北発、変更後は指定時刻から西門発を案内。資料にない2～4時台は斜線で示し計算から除きます。",
        ),
        caution: t(
          "안내판은 가상입니다. 이용 건수로 실제 안내 수요나 화면을 본 인원은 알 수 없습니다.",
          "The sign is hypothetical. Actual need and viewing cannot be inferred from trips.",
          "案内板は仮定です。乗車数から案内需要や実際に見た人数は分かりません。",
        ),
        url: "https://data.gov.tw/dataset/128506",
        source:
          "臺北大眾捷運股份有限公司 · 臺北捷運各站分時進出量統計 · 2025-08",
        rights: "Open Government Data License 1.0",
        terms: "https://data.gov.tw/license",
      };
    case "seattle":
      return {
        case: t("프리몬트 다리", "Fremont Bridge", "フリーモント橋"),
        question: t(
          "통행량이 다른 두 통로에 같은 처리 용량이 필요할까요?",
          "Should two bridge counters get the same capacity?",
          "橋の2つの計測器に同じ処理枠が必要？",
        ),
        hint: t(
          "직전 한 시간의 통행 비율에 맞춰 처리 용량을 다시 나눠 보세요. 붉은 신호는 한도를 넘긴 곳입니다.",
          "Reassign a fixed budget of counts using the previous hour’s split. Red means a counter is over its limit.",
          "前の1時間の通行比率で処理枠を配り直します。赤は上限を超えた計測器です。",
        ),
        knob: t(
          "두 센서의 시간당 처리 한도 합계",
          "Combined hourly capacity",
          "2台の処理枠の合計／時",
        ),
        options: now.map((n) => t(n + "건", String(n), n + "件")),
        a: t("반반 배분", "Equal split", "均等配分"),
        b: t("직전 비율로 배분", "Previous-hour split", "前の時間の比率"),
        labels: [
          t("계수기 NB", "NB counter", "計測器 NB"),
          t("계수기 SB", "SB counter", "計測器 SB"),
        ],
        reading: t(
          "시간당 통행 기록",
          "Recorded passages per hour",
          "1時間の通行記録",
        ),
        live: (f, k) =>
          t("처리 한도", "Capacity", "処理枠") + " · " + pair(...f["cap" + k]),
        lead: t(
          "하루 동안 한도를 넘은 통행 건수",
          "Daily counts over the limit",
          "1日の上限超過分",
        ),
        chart: miss,
        unit: t("건", "counts", "件"),
        reason: (r, f) => {
          const prev = r.frames[f.i - 1];
          return prev && prev.x + prev.y > 0
            ? t(
                `직전 기록은 ${pair(prev.x, prev.y)}건입니다. 이 비율을 다음 시간에도 적용하면 이번에는 ${f.b}건이 한도를 넘습니다.`,
                `The previous split was ${pair(prev.x, prev.y)}. Applying it now leaves ${f.b} counts over capacity.`,
                `直前は${pair(prev.x, prev.y)}件。今の時間にその比率を使うと${f.b}件が上限を超えます。`,
              )
            : t(
                "직전 자료가 없거나 두 값이 모두 0이라 반씩 나눕니다.",
                "No previous counts. Split capacity evenly.",
                "直前の記録がないか両方ゼロなので均等に配ります。",
              );
        },
        method: t(
          "매시 실제 통행 건수를 가상의 처리 한도와 대조합니다. 첫 시간은 반반, 이후에는 직전 시간의 NB 비율을 곱해 반올림하고 남은 용량을 SB에 줍니다. 넘친 건수는 다음 시간으로 이월하지 않습니다.",
          "Compare recorded passages against hypothetical hourly limits. Start 50/50, then round the previous NB share times total capacity and give the remainder to SB. Unhandled counts do not carry over.",
          "記録された通行数と仮の処理枠を照合します。最初は半分ずつ、次は直前のNB比率を合計枠に掛けて四捨五入し残りをSBへ。超過分は持ち越しません。",
        ),
        caution: t(
          "NB와 SB는 원본 필드명입니다. 센서는 이동 방향을 구분하지 않습니다. 실제 기록이 누락됐다는 뜻은 아닙니다.",
          "NB and SB are field names. Sensors do not specify travel direction. Missing counts are simulated.",
          "NBとSBは項目名で、実際の進行方向は判別できません。記録漏れは仮定です。",
        ),
        url: "https://data.seattle.gov/Transportation/Fremont-Bridge-Combined-Bicycle-and-Scooter-Counter/65db-xm6k",
        source: "City of Seattle · SDOT · 65db-xm6k",
        rights: "Public domain",
        terms: "https://data.seattle.gov/stories/s/Data-Policy/6ukr-wvup/",
      };
    case "paris":
      return {
        case: t("두 자전거길", "Two cycle routes", "2本の自転車道"),
        question: t(
          "두 자전거길을 동시에 청소하면 몇 대가 지나갈까요?",
          "Could staggered cleaning ease a busy cycling hour?",
          "自転車道を2本同時に清掃すると、何台が通る？",
        ),
        hint: t(
          "리볼리 거리의 작업만 옮겨 보세요. 주황색 울타리가 보이는 길의 통행량을 셉니다.",
          "Move only the Rue de Rivoli crew. Count passages along routes marked with orange barriers.",
          "リヴォリ通りの作業だけを動かし、オレンジの柵がある道の通行数を測ります。",
        ),
        knob: t(
          "리볼리 거리 청소 시작",
          "Start on Rue de Rivoli",
          "リヴォリ通りの開始時刻",
        ),
        options: now.map(start),
        a: t("두 곳 모두 08시", "Both at 08:00", "両方とも8時"),
        b: t("시간차 청소", "Staggered start", "時間をずらす"),
        labels: [
          t("세바스토폴", "Sébastopol", "セバストポル"),
          t("리볼리", "Rivoli", "リヴォリ"),
        ],
        reading: t(
          "시간당 자전거 통행",
          "Bicycle passages per hour",
          "1時間の自転車通行数",
        ),
        live: (f, k) =>
          t("작업 중", "Cleaning", "清掃中") +
          " · " +
          (f["work" + k].some(Boolean)
            ? f["work" + k]
                .map((v, i) => (v ? ["Sébastopol", "Rivoli"][i] : null))
                .filter(Boolean)
                .join(" + ")
            : "—"),
        lead: t(
          "작업 시간 중 가장 붐빈 한 시간의 통행량",
          "Peak passages in active work zones",
          "清掃区間のピーク時通行数",
        ),
        chart: t(
          "작업 구간 통행량",
          "Passages during cleaning",
          "清掃中の通行量",
        ),
        unit: passage,
        reason: (r) =>
          t(
            `작업 시간 전체의 통행 건수는 ${chartNumber(r.totalA)}건에서 ${chartNumber(r.totalB)}건으로 바뀝니다. 가장 붐빈 시간의 변화와 따로 비교하세요.`,
            `Total work-zone passages shift from ${chartNumber(r.totalA)} to ${chartNumber(r.totalB)}. The peak-hour change can tell a different story.`,
            `清掃中の通行数の合計は${chartNumber(r.totalA)}件から${chartNumber(r.totalB)}件に。ピーク時の変化と比べてください。`,
          ),
        method: t(
          "세바스토폴 대로 73번지와 리볼리 거리 64번지에서 각각 양방향 통행량을 더합니다. 청소는 두 시간씩입니다. 세바스토폴은 오전 8시에 시작합니다. 동시에 작업하는 시간에는 두 지점의 건수를 합칩니다.",
          "Add directions at 73 boulevard de Sébastopol and 64 rue de Rivoli separately. Each crew works for two hours. Sébastopol starts at 08:00. Overlap adds both sites in that hour.",
          "セバストポル大通り73番地とリヴォリ通り64番地でそれぞれ両方向を合算。清掃は各2時間で、セバストポルは8時開始。同時作業中は両地点を足します。",
        ),
        caution: t(
          "작업은 가정입니다. 실제 지연이나 우회, 이용자 수를 측정한 결과가 아닙니다.",
          "Cleaning is hypothetical. Counts cannot establish delays, diversions or unique riders.",
          "清掃は仮定です。遅れや迂回、利用者の実人数は分かりません。",
        ),
        url: "https://opendata.paris.fr/explore/assets/comptage-velo-historique-donnees-compteurs/",
        source: "© Ville de Paris · Paris Data · Comptage vélo 2025",
        rights: "ODbL 1.0",
        terms: "https://opendatacommons.org/licenses/odbl/1-0/",
      };
    case "newyork":
      return {
        case: t("맨해튼 지하철", "Manhattan subway", "マンハッタンの地下鉄"),
        question: t(
          "두 역의 안내 인력을 언제 늘려야 할까요?",
          "When should two subway stations add staff?",
          "2駅に案内係を増やすなら何時？",
        ),
        hint: t(
          "지원 근무 네 시간을 옮기고 예상 승차 건수가 안내 기준을 넘는 시간을 찾으세요.",
          "Move a four-hour shift. See when estimated entries exceed the staffing allowance.",
          "4時間の応援勤務を動かし、乗車推計が案内枠を超える時間を探します。",
        ),
        knob: t("추가 근무 시작", "Shift starts", "応援の開始時刻"),
        options: now.map(start),
        a: t("정오부터 근무", "Start at noon", "正午から"),
        b: t("선택한 시간에 근무", "New start", "選んだ時間から"),
        labels: [
          t("그랜드 센트럴", "Grand Central", "グランドセントラル"),
          t("타임스스퀘어", "Times Square", "タイムズスクエア"),
        ],
        reading: t(
          "시간당 추정 승차 건수",
          "Estimated hourly entries",
          "1時間の推定乗車数",
        ),
        live: (f, k) =>
          t("역별 안내 기준", "Allowance per station", "1駅の案内枠") +
          " · " +
          chartNumber(f["cap" + k][0]),
        lead: t(
          "하루 안내 기준을 넘은 승차 건수",
          "Daily entries above allowance",
          "案内枠を超えた乗車数の合計",
        ),
        chart: t(
          "시간별 기준 초과",
          "Entries over allowance",
          "毎時の枠超過分",
        ),
        unit: t("건", "entries", "件"),
        reason: (r, f) =>
          t(
            `이 시간의 추정 승차 합계는 ${chartNumber(f.x + f.y)}건입니다. 지원 근무를 옮겨도 두 역의 총근무 시간은 같습니다.`,
            `${chartNumber(f.x + f.y)} estimated entries this hour. Staff-hours stay the same between schedules.`,
            `この時間の推定乗車数は合計${chartNumber(f.x + f.y)}件。応援の総勤務時間は変わりません。`,
          ),
        method: t(
          "MTA의 그랜드 센트럴 42번가역(610)과 타임스스퀘어·포트 오소리티(611) 승차 추정치를 씁니다. 역마다 시간당 6천 건을 기준으로 잡고, 지원 인력 한 명을 네 시간 배치하면 그동안 8천 건으로 늘어나는 가정입니다.",
          "MTA estimates for Grand Central–42 St (610) and Times Sq–42 St / Port Authority (611). Each station uses a reference allowance of 6,000 entries per hour. One extra four-hour shift at each station raises it to 8,000.",
          "MTAのグランドセントラル42丁目駅（610）とタイムズスクエア42丁目／ポートオーソリティ（611）の乗車推計を使用。各駅の目安は毎時6千件。各駅に4時間、1人ずつ追加すると8千件になる仮定です。",
        ),
        caution: t(
          "안내 기준은 실험용입니다. 실제 문의량, 대기 인원, 역의 수용 능력과 다릅니다.",
          "The allowance is illustrative. These data do not measure help requests, queues or station capacity.",
          "案内枠は仮定で、実際の問い合わせや待ち人数、駅の収容力を示しません。",
        ),
        url: "https://data.ny.gov/Transportation/MTA-Subway-Hourly-Ridership-Beginning-2025/5wq4-mkjj",
        source: "Metropolitan Transportation Authority · OPEN NY · 5wq4-mkjj",
        rights: "OPEN NY Terms of Use",
        terms: "https://data.ny.gov/download/77gx-ii52/application/pdf",
      };

    case "buenosaires":
      return {
        case: t("C선 개찰구 두 곳", "Two Line C gates", "C線の2つの改札"),
        question: t(
          "줄이 생긴 뒤에 개찰구를 더 열어도 될까요?",
          "Is it too late to open an extra gate once a line forms?",
          "列ができてから改札を増やしても間に合う？",
        ),
        hint: t(
          "정해진 시간에 여는 방법과 줄이 길어지면 여는 방법을 비교하세요. 15분마다 모의 대기 줄이 바뀝니다.",
          "Compare a scheduled hour with extra capacity triggered by the previous queue. Step through 15-minute intervals.",
          "時刻を決めて開ける場合と行列を見て開ける場合を比べます。15分ごとの変化に注目してください。",
        ),
        knob: t(
          "추가 개방을 결정할 대기 인원",
          "Queue threshold per gate",
          "追加する待ち人数の目安",
        ),
        options: now.map((v) => t(v + "명", String(v), v + "人")),
        a: t("17시부터 한 시간", "17:00–18:00", "17時から1時間"),
        b: t("대기 인원에 따라", "Based on queue", "待ち人数で判断"),
        labels: [
          t("콘스티투시온 24", "Constitución 24", "コンスティトゥシオン24"),
          t("레티로 07", "Retiro 07", "レティーロ07"),
        ],
        reading: t(
          "15분당 개찰구 통과 기록",
          "Recorded entries per 15 min",
          "15分の改札通過数",
        ),
        live: (f, k) =>
          t("모의 대기", "Queue", "待ち人数") + " · " + pair(...f["queue" + k]),
        lead: t(
          "두 곳을 합친 최대 대기 인원",
          "Peak combined queue",
          "2か所の合計待ち人数の最大値",
        ),
        chart: t("모의 대기 인원", "Model queue", "待ち人数"),
        unit: t("명", "people", "人"),
        reason: (r, f) =>
          t(
            `15분 동안 각 45명, 더 열면 75명을 처리합니다. 지금까지 추가 개방한 횟수는 각각 ${pair(...f.usedB)}회입니다.`,
            `Each gate handles 45 per interval, or 75 with backup. Extra intervals used in B · ${pair(...f.usedB)}.`,
            `15分に各45人、応援時は75人と仮定。変更後の応援回数はそれぞれ${pair(...f.usedB)}回です。`,
          ),
        method: t(
          "오후 3시부터 7시 30분 전까지 C선의 두 개찰구를 따로 계산합니다. 실제 통과 건수를 가상의 도착 인원으로 놓고, 15분 뒤 남은 줄이 기준 이상이면 다음 15분간 개찰구를 추가로 엽니다. 추가 개방은 각 지점에서 최대 네 번입니다.",
          "Use two Line C turnstiles, 15:00–19:30. Treat recorded entries as hypothetical arrivals. A opens extra capacity for four quarters from 17:00. In B each queue can trigger up to four extra quarters, based only on the preceding interval.",
          "15時から19時30分までC線の2台を別々に計算します。通過数を仮の到着人数とし、直前の残りが基準以上なら次の15分だけ追加。各地点で最大4回です。",
        ),
        caution: t(
          "각 역에서 기록이 빠짐없이 남은 개찰구를 한 대씩 골랐습니다. 역 전체 통행량이나 당시의 실제 대기 줄이 아닙니다.",
          "One complete gate series per station. These are neither whole-station counts nor observed queues.",
          "各駅で記録のそろった1台を選択。駅全体の通行量や実際の列を示すものではありません。",
        ),
        url: "https://data.buenosaires.gob.ar/dataset/subte-viajes-molinetes",
        source: "SBASE · Buenos Aires Data · Subte, Viajes Molinetes 2025",
        rights: "CC BY 2.5 AR",
        terms: "https://creativecommons.org/licenses/by/2.5/ar/",
      };
    case "mexico":
      return {
        case: t(
          "공유 자전거 027번 대여소",
          "ECOBICI station 027",
          "シェア自転車 027番",
        ),
        question: t(
          "자전거를 한 번 옮긴다면 몇 시가 좋을까요?",
          "When would a single bike transfer help?",
          "自転車を1日に1回だけ移すなら何時？",
        ),
        hint: t(
          "자전거를 30대로 맞출 시간을 골라 보세요. 너무 늦게 채우면 오히려 반납할 자리가 부족할 수 있습니다.",
          "Choose when to reset the dock to 30 bikes. Adding bikes before a rush of returns can backfire.",
          "自転車を30台に戻す時刻を選択。返却が増える直前に補充すると、空きが足りなくなることもあります。",
        ),
        knob: t("30대로 맞추는 시각", "Restore to 30 at", "30台に戻す時刻"),
        options: now.map(start),
        a: t("옮기지 않음", "No transfer", "移動なし"),
        b: t("하루 한 번 재배치", "One transfer", "1日1回の再配置"),
        labels: [t("대여", "Checkouts", "貸出"), t("반납", "Returns", "返却")],
        reading: t(
          "시간당 대여와 반납",
          "Hourly bike events",
          "1時間の貸出・返却",
        ),
        live: (f, k) =>
          t(
            `자전거 ${f["stock" + k].after}대 · 빈자리 ${60 - f["stock" + k].after}곳`,
            `${f["stock" + k].after} bikes · ${60 - f["stock" + k].after} spaces`,
            `自転車 ${f["stock" + k].after}台 · 空き ${60 - f["stock" + k].after}台分`,
          ),
        lead: t(
          "자전거나 빈자리가 모자란 대수 합계",
          "Daily stock and space shortfall",
          "自転車と空きの不足数の合計",
        ),
        chart: t("자전거·빈자리 부족", "Shortfall", "不足数"),
        unit: t("대", "bikes", "台"),
        reason: (r) => {
          const move = r.frames[r.value].stockB.moved;
          const msg =
            move > 0
              ? t(
                  `${move}대를 채웁니다.`,
                  `Add ${move} bikes.`,
                  `${move}台を補充します。`,
                )
              : move < 0
                ? t(
                    `${-move}대를 다른 곳으로 옮깁니다.`,
                    `Remove ${-move} bikes.`,
                    `${-move}台を別の場所へ移します。`,
                  )
                : t("이미 30대입니다.", "Already at 30.", "すでに30台です。");
          return (
            start(r.value) +
            " · " +
            msg +
            " " +
            t(
              "대여보다 반납이 많으면 빈자리가 줄어듭니다.",
              "Net returns use up empty spaces.",
              "返却が上回ると空きが減ります。",
            )
          );
        },
        method: t(
          "ECOBICI 8월 파일에서 027번 대여소의 대여와 반납을 현지 시각별로 따로 집계했습니다. 가상 거치대는 60칸, 하루 시작은 30대입니다. 해당 시각에 먼저 30대로 맞춘 뒤 한 시간의 순증감을 반영하고 0~60을 벗어난 대수를 셉니다.",
          "Count August departures and arrivals at 027 separately in the August ECOBICI file. Start each day with 30 bikes in 60 assumed slots. Reset before the chosen hour, apply hourly net flows, then count units beyond 0 or 60.",
          "ECOBICIの8月ファイルで027番の貸出と返却を時刻別に集計。仮の60枠に毎朝30台。指定時刻の直前に30台に戻してから1時間の純増減を反映し、0～60を外れた分を数えます。",
        ),
        caution: t(
          "실제 거치대 수나 이용 실패 기록은 없습니다. 시간 내 순서와 월 경계의 일부 운행은 반영되지 않습니다.",
          "Dock size and failed trips are unknown. Within-hour order and some month-boundary trips are outside this sample.",
          "実際のラック数や利用失敗は不明です。時間内の順序や月をまたぐ一部の移動は対象外です。",
        ),
        url: "https://ecobici.cdmx.gob.mx/datos-abiertos/",
        source: "ECOBICI · Ciudad de México · Agosto 2025",
        rights: t("8월 자료", "August file", "8月の資料"),
        terms:
          "https://ecobici.cdmx.gob.mx/wp-content/uploads/2025/09/2025-08.csv",
      };
    case "zurich":
      return {
        case: t(
          "자전거 계수기 2989",
          "Bicycle counter 2989",
          "自転車計測器 2989",
        ),
        question: t(
          "한 시간 평균을 내면 놓치는 15분은?",
          "What can an hourly average hide?",
          "1時間の平均に隠れる15分とは？",
        ),
        hint: t(
          "출퇴근 시간의 15분 기록을 살펴보세요. 한 시간 평균과 실제 기록 사이에 얼마나 차이가 날까요?",
          "Inspect a 15-minute burst. Compare recorded traffic with the same hour spread evenly.",
          "通勤時間の15分値に注目。1時間の通行数を均等に割った場合と記録を比べます。",
        ),
        knob: t(
          "15분당 통행 기준",
          "Threshold per 15 minutes",
          "15分の通行基準",
        ),
        options: now.map((n) => t(n + "건", String(n), n + "件")),
        a: t("한 시간 평균 적용", "Uniform quarters", "1時間の平均"),
        b: t("15분 기록 적용", "Recorded quarters", "15分の記録"),
        labels: [
          t("진입 IN", "IN", "入側 IN"),
          t("진출 OUT", "OUT", "出側 OUT"),
        ],
        reading: t(
          "15분마다 기록한 통행량",
          "15-minute passages",
          "15分の通行記録",
        ),
        live: (f, k) =>
          t("비교값", "Test volume", "比較値") +
          " · " +
          chartNumber(k === "A" ? f.smoothed : f.actual),
        lead: t(
          "평균에 가려졌던 기준 초과분",
          "Excess hidden by averaging",
          "平均で見えなかった超過分",
        ),
        chart: t("15분당 기준 초과분", "15-minute excess", "15分の超過分"),
        unit: t("건", "counts", "件"),
        reason: (r, f) =>
          t(
            `이 15분 사이에 ${f.actual}건이 기록됐습니다. 한 시간 합계를 넷으로 나누면 같은 구간이 ${chartNumber(f.smoothed)}건으로 보입니다.`,
            `${f.actual} recorded in this quarter. Dividing the whole hour by four gives ${chartNumber(f.smoothed)}.`,
            `この15分は${f.actual}件。1時間を4等分すると${chartNumber(f.smoothed)}件に見えます。`,
          ),
        method: t(
          "취리히시 2989번 계수기의 두 방향을 합칩니다. 한 시간 합계를 4로 나눈 경우와 15분 단위 기록을 비교합니다. 매 구간 기준보다 많은 부분만 더합니다. 평균 계산 중에는 소수를 유지합니다.",
          "Sum both channels of city counter 2989. Compare four equal quarters of each hour against the original quarter-hour counts. Sum only the amount above the chosen threshold. Keep fractions while averaging.",
          "チューリヒ市の計測器2989の両方向を合算。1時間を4等分した値と実際の15分値を比べ、基準を超えた分だけを加算。平均は小数のまま計算します。",
        ),
        caution: t(
          "한 시간 기록을 모두 확인한 뒤 비교합니다. 실시간 예측이나 실제 정체 판정에는 쓰지 않습니다.",
          "A complete hour is required. This retrospective comparison does not establish actual congestion.",
          "1時間の記録をそろえた事後比較です。実際の渋滞の判定や予測には使えません。",
        ),
        url: "https://data.stadt-zuerich.ch/dataset/ted_taz_verkehrszaehlungen_werte_fussgaenger_velo",
        source: "Stadt Zürich · Tiefbauamt · Standort 2989",
        rights: "CC0 1.0",
        terms: "https://creativecommons.org/publicdomain/zero/1.0/",
      };
    case "dublin":
      return {
        case: t("거리 엽서 가판대", "Postcard stands", "街角の絵はがき"),
        question: t(
          "엽서 700장, 두 거리에 몇 장씩 보낼까요?",
          "How would you split 700 postcards?",
          "絵はがき700枚を2か所にどう配る？",
        ),
        hint: t(
          "두 가판대 중 한쪽에 더 보내 보세요. 어느 쪽이 먼저 동나는지 시간에 따라 확인할 수 있습니다.",
          "Change the morning drop. Watch which stand runs out while the other still has stock.",
          "朝の配分を変えて、片方に在庫があるのにもう片方が品切れになる時刻を探します。",
        ),
        knob: t(
          "칼리지 그린에 보낼 엽서",
          "Send to College Green",
          "カレッジグリーンに配る枚数",
        ),
        options: now.map((n) => t(n * 7 + "장", String(n * 7), n * 7 + "枚")),
        a: t("각각 350장", "350 each", "各350枚"),
        b: t("선택한 배분", "New allocation", "選んだ配分"),
        labels: [
          t("칼리지 그린", "College Green", "カレッジグリーン"),
          t("그래프턴 거리", "Grafton St", "グラフトン通り"),
        ],
        reading: t("시간당 보행 기록", "Hourly footfall", "1時間の歩行記録"),
        live: (f, k) =>
          t("남은 엽서", "Cards left", "残り枚数") +
          " · " +
          pair(...f["left" + k]),
        lead: t("모자란 엽서 수", "Unfilled requests", "足りなかった枚数"),
        chart: t("시간당 부족분", "Hourly shortfall", "1時間の不足分"),
        unit: t("장", "cards", "枚"),
        reason: (r) =>
          t(
            `칼리지 그린에 ${7 * r.value}장, 그래프턴 거리에 ${700 - 7 * r.value}장을 보냈습니다. 마감 때 남은 엽서는 각각 ${pair(...r.frames[23].leftB)}장입니다.`,
            `${r.value * 7} go to College Green and ${700 - 7 * r.value} to Grafton Street. Closing stock · ${pair(...r.frames[23].leftB)}.`,
            `カレッジグリーンに${7 * r.value}枚、グラフトン通りに${700 - 7 * r.value}枚。閉店時の残りは${pair(...r.frames[23].leftB)}枚です。`,
          ),
        method: t(
          "칼리지 그린·처치 레인과 그래프턴 거리의 보행 기록을 씁니다. 11시부터 20시 전까지 장소별로 한 시간마다 보행 기록 20건당 한 장을 요청한다고 가정합니다. 소수점은 버리고 두 가판대 사이에 재고를 옮기지 않습니다.",
          "Use College Green/Church Lane and Grafton St/Monsoon. From 11:00 until 20:00 assume one request for each 20 recorded passages per stand and hour. Round down. No stock moves between stands.",
          "カレッジグリーンとグラフトン通りの通行量を使用。11時から20時まで、各所で1時間に通行20件につき1枚を希望すると仮定。端数は切り捨て、在庫の移動はしません。",
        ),
        caution: t(
          "보행량은 통과 횟수입니다. 실제 엽서 수요나 순방문자 수는 알 수 없습니다.",
          "Passages cannot establish unique visitors or actual demand for cards.",
          "通行の回数から訪問者の実人数や実際の需要は分かりません。",
        ),
        url: "https://data.gov.ie/dataset/dublin-city-centre-footfall-counters",
        source: "© Dublin City Council · Pedestrian Footfall 2025",
        rights: "CC BY 4.0",
        terms: ccs,
      };

    case "singapore":
      return {
        case: t("빈 택시 현황판", "Taxi availability", "空車の案内板"),
        question: t(
          "아침에 본 빈 택시 수, 오후에도 맞을까요?",
          "Would the morning taxi count still be right at lunch?",
          "朝の空車台数は昼も同じ？",
        ),
        hint: t(
          "현황판의 갱신 간격을 바꾸면 실제 집계와 표시값의 차이도 달라집니다.",
          "Change the refresh interval and compare the display with each recorded snapshot.",
          "更新間隔を変え、実際の記録と案内板の差を比べます。",
        ),
        knob: t("표시값 갱신 간격", "Refresh interval", "更新間隔"),
        options: now.map((n) =>
          t(
            n === 1 ? "매시간" : n + "시간",
            n + " h",
            n === 1 ? "毎時" : n + "時間",
          ),
        ),
        a: t("아침 값 유지", "Morning value", "朝の値を固定"),
        b: t("주기적 갱신", "Refresh", "定期更新"),
        labels: [
          t("공개 집계", "Reported", "記録値"),
          t("현황판 표시", "Displayed", "表示値"),
        ],
        reading: t(
          "싱가포르 전역의 빈 택시",
          "Available taxis across Singapore",
          "全国の空車台数",
        ),
        live: (f, k) =>
          t("표시값 기준 시각", "Display as of", "表示の基準時刻") +
          " · " +
          (k === "A" ? f.firstLabel : f.previousLabel),
        lead: t(
          "집계와 현황판의 평균 절대 오차",
          "Mean absolute display error",
          "表示と記録の平均絶対誤差",
        ),
        chart: t("시점별 오차", "Absolute error", "各時点の誤差"),
        unit: t("대", "taxis", "台"),
        reason: (r, f) =>
          t(
            `${f.label} 집계는 ${chartNumber(f.x)}대입니다. ${r.frames[f.lastB].label} 기록을 표시하면 ${chartNumber(f.b)}대 차이가 납니다.`,
            `At ${f.label} the feed showed ${chartNumber(f.x)}. Using the ${r.frames[f.lastB].label} snapshot gives an error of ${chartNumber(f.b)}.`,
            `${f.label}の集計は${chartNumber(f.x)}台。${r.frames[f.lastB].label}の記録を表示すると差は${chartNumber(f.b)}台です。`,
          ),
        method: t(
          "2025년 8월 4일과 9일, 06~22시 정각마다 요청한 자료입니다. 실제 관측 시각은 정각 직전이라 초까지 표시합니다. 첫 기록을 그대로 두거나 선택한 간격마다 새 기록으로 바꾸고 하루 17개 시점의 절대 오차를 평균냅니다.",
          "Requests at 06:00–22:00 on 4 and 9 August 2025 returned observations shortly before each hour. Times include seconds. Hold the first count or refresh every chosen interval, then average the absolute errors at all 17 points.",
          "2025年8月4日と9日の6～22時に毎正時の値を取得。記録時刻は正時の少し前なので秒まで表示します。最初の値を固定する場合と選んだ間隔で更新する場合で、17時点の絶対誤差を平均します。",
        ),
        caution: t(
          "8월 9일은 싱가포르 국경일입니다. 두 날짜만으로 평일·주말 경향이나 탑승 수요, 대기 시간을 판단할 수 없습니다.",
          "9 August was National Day. Two dates cannot establish weekday patterns, passenger demand or waiting times.",
          "8月9日は建国記念日です。2日間の記録から平日と週末の傾向、乗車需要、待ち時間は判断できません。",
        ),
        url: "https://data.gov.sg/datasets/d_e25662f1a062dd046453926aa284ba64/view",
        source:
          "Land Transport Authority · Taxi Availability (API) · data.gov.sg",
        rights: "Singapore Open Data Licence",
        terms: "https://developers.data.gov.sg/open-data-licence",
      };
    default:
      throw RangeError("unknown_city");
  }
}
