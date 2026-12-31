import { t, lang } from "./world-ui.js";
import { clock, phase } from "./transfer-model.js";
export const duration = (n) => t(n + "분", n + " min", n + "分");
export const riders = (n) =>
  t(n + "명", n + (n === 1 ? " rider" : " riders"), n + "人");
export const dates = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString(lang, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export const licenses = {
  by: ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"],
  odbl: ["ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/"],
  it: ["CC BY 3.0 IT", "https://creativecommons.org/licenses/by/3.0/it/"],
  pddl: ["PDDL 1.0", "https://opendatacommons.org/licenses/pddl/1-0/"],
  cc0: ["CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"],
};
export function question(s) {
  const late = s.config.late;
  if (!s.required)
    return t(
      "첫 버스가 몇 분 늦으면 환승을 놓칠까요?",
      "How late can the first bus be?",
      "何分の遅れまで乗り継げる？",
    );
  if (s.held)
    return t(
      `${s.held}분 기다리면 도착이 ${s.recovered}분 빨라질까요?`,
      `Wait ${s.held} min and get there ${s.recovered} min sooner?`,
      `${s.held}分待つと、到着が${s.recovered}分早まる？`,
    );
  return t(
    `버스가 ${late}분 늦었는데 도착은 ${s.gap}분 늦어진다고요?`,
    `${late} min late, but ${s.gap} min later at the destination?`,
    `バスが${late}分遅れると、到着は${s.gap}分遅れる？`,
  );
}
export function phaseLine(s, time) {
  const tone = phase(s, time),
    on = s.one.name,
    to = s.two.name,
    dep = clock(s.leave);
  const wait = s.held && time >= s.connection && time < s.leave;
  if (wait)
    return t(
      `${to}번이 ${dep}까지 기다립니다.`,
      `${to} is waiting until ${dep}.`,
      `${to}系統は${dep}まで待ちます。`,
    );
  return {
    incoming: t(
      `${on}번 탑승 중 · ${to}번은 ${dep} 출발`,
      `On ${on} · ${to} leaves at ${dep}`,
      `${on}系統に乗車中 · ${to}系統は${dep}発`,
    ),
    departed: t(
      `${to}번이 먼저 출발했습니다.`,
      `${to} has left. The first bus is still approaching.`,
      `${to}系統が先に発車しました。`,
    ),
    crossing: s.missed
      ? t(
          `환승 중 · ${to}번을 놓쳤습니다.`,
          `Changing buses · missed ${to}`,
          `乗り換え中 · ${to}系統に間に合いません`,
        )
      : t(
          `환승 중 · ${to}번까지 1분`,
          `Changing buses · 1 min to board ${to}`,
          `乗り換え中 · ${to}系統まで1分`,
        ),
    waiting: t(
      `다음 ${to}번은 ${clock(s.board)}에 출발합니다.`,
      `Next ${to} departs at ${clock(s.board)}`,
      `次の${to}系統は${clock(s.board)}発です。`,
    ),
    boarding: t(
      `${to}번 탑승 · ${dep} 출발`,
      `Aboard ${to} · leaves at ${dep}`,
      `${to}系統に乗車 · ${dep}発`,
    ),
    outbound: t(
      `${to}번 탑승 중 · ${clock(s.end)} 도착`,
      `On ${to} · arriving at ${clock(s.end)}`,
      `${to}系統に乗車中 · ${clock(s.end)}着`,
    ),
    arrived: t(
      `목적지 도착 · ${clock(s.end)}`,
      `Arrived at ${clock(s.end)}`,
      `目的地に到着 · ${clock(s.end)}`,
    ),
  }[tone];
}
export function reasoning(s) {
  const ready = clock(s.ready),
    to = s.two.name,
    dep = clock(s.connection),
    later = clock(s.later);
  if (s.held)
    return t(
      `${to}번이 ${dep}에서 ${ready}로 출발을 미뤄 환승에 성공했습니다. 바로 출발했을 때보다 ${s.recovered}분 일찍 도착합니다.`,
      `${to} leaves at ${ready} instead of ${dep}. Riders make the connection and arrive ${s.recovered} minutes earlier than with no hold.`,
      `${to}系統の発車を${dep}から${ready}に遅らせると乗り継げます。待たずに発車した場合より${s.recovered}分早く着きます。`,
    );
  if (!s.missed)
    return t(
      `갈아타는 데 1분을 써도 ${dep} 출발에 맞출 수 있습니다. 첫 버스가 ${s.margin + 1}분 이상 늦으면 환승이 어려워집니다.`,
      `Riders have one minute to change and catch the ${dep}. A delay of ${s.margin + 1} minutes or more would require a hold.`,
      `乗り換えに1分かかっても${dep}発に間に合います。${s.margin + 1}分以上遅れると、接続待ちが必要です。`,
    );
  if (s.config.limit)
    return t(
      `환승하려면 ${s.required}분을 기다려야 해서 설정한 한도를 넘습니다. ${to}번은 정시에 떠나고 ${later}에 다음 차를 탑니다.`,
      `The transfer needs a ${s.required}-minute hold, over the limit. ${to} leaves on time. Riders catch the ${later}.`,
      `接続には${s.required}分の待機が必要で、上限を超えます。${to}系統は定刻に発車し、次の${later}発に乗ります。`,
    );
  return t(
    `${to}번은 ${dep}에 떠납니다. 갈아타는 데 1분이 걸려 ${ready}에야 탈 수 있어 다음 차(${later})를 기다립니다.`,
    `${to} leaves at ${dep}. With a one-minute transfer, riders are ready at ${ready} and must wait for the ${later}.`,
    `${to}系統は${dep}発です。乗り換えに1分かかり、乗れるのは${ready}。次の${later}発を待ちます。`,
  );
}
export function tip(s) {
  if (s.held)
    return t("바로 출발할 때와 비교", "Compare with no hold", "定刻発と比べる");
  if (s.avoidable)
    return t(
      `${s.two.name}번을 ${s.required}분 기다리게 해 보기`,
      `Hold ${s.two.name} for ${s.required} min`,
      `${s.two.name}系統を${s.required}分待たせる`,
    );
  if (!s.missed)
    return t(
      `첫 버스를 ${s.margin + 1}분 늦춰 보기`,
      `Delay the first bus by ${s.margin + 1} min`,
      `最初のバスを${s.margin + 1}分遅らせる`,
    );
  return t(
    "2분만 기다려도 되는 경우 보기",
    "See a two-minute rescue",
    "2分待てば間に合う場合を見る",
  );
}
export function methods() {
  return [
    [
      t("무슨 실험인가요?", "What changes?", "何を比べる？"),
      t(
        "첫 버스가 늦을 때 연결 버스를 잠시 세워 두면 어떤 일이 생길까요? 첫 버스의 지연 시간과 연결 버스가 기다릴 수 있는 시간을 조절하세요. 재생 중에는 환승 직전 구간을 천천히 보여 줍니다.",
        "Try delaying the first bus and adjusting how long the second bus may wait. Playback slows near the transfer. Times are local to the published timetable.",
        "先に乗るバスが遅れたとき、次のバスはどれだけ待つとよいでしょうか。遅れと待機時間の上限を変えられます。乗り換えの前後はゆっくり再生します。",
      ),
    ],
    [
      t("환승 조건", "Connection rule", "乗り継ぎの条件"),
      t(
        "같은 정류장에서 갈아타는 데 1분이 걸린다고 가정합니다. 탈 준비가 끝나는 시각과 출발 시각이 같으면 탑승합니다. 늦는 시간을 정확히 안다고 보고, 한도 안에서 환승이 가능할 때만 필요한 만큼 기다립니다. 한도를 넘으면 정시에 떠납니다. 기다린 시간만큼 도착도 늦어집니다.",
        "A change at the same stop takes one minute. A rider ready exactly at departure can board. The dispatcher knows the exact arrival time and holds only if the whole transfer fits the limit. A hold delays arrival by the same amount. Otherwise, the bus leaves on time.",
        "同じ停留所での乗り換えに1分かかる想定です。発車と同時でも乗れます。到着時刻を正確に把握し、上限内で乗り継げるときだけ必要な分を待ちます。待った分だけ到着も遅れます。上限を超える場合は定刻に発車します。",
      ),
    ],
    [
      t("전체 승객의 시간", "Counting everyone's time", "利用者全員の時間"),
      t(
        "환승객 한 명이 아낀 시간에 환승객 수를 곱합니다. 여기서 이미 탄 승객 수에 실제로 기다린 시간을 곱한 값을 뺍니다. 첫 버스가 똑같이 늦고 연결 버스가 기다리지 않는 경우를 기준으로 합니다. 승객 수는 가정입니다. 이후의 환승·혼잡·배차 영향은 계산에 넣지 않았습니다.",
        "Compare the same initial delay without a hold. Multiply minutes saved by the number transferring, then subtract the time lost by riders already on board. Rider counts are assumed. Further connections, capacity and knock-on delays are outside the calculation.",
        "同じ遅れで待たずに発車した場合と比較します。乗り換える人数に短縮時間を掛け、乗車中の人数に待機時間を掛けた値を引きます。人数は仮定です。その先の乗り継ぎ、満員や運行間隔への影響は含めていません。",
      ),
    ],
    [
      t("자료와 범위", "Source and limits", "資料と範囲"),
      t(
        "당시 시간표에서 같은 노선의 두 연속 출발편과 환승 구간을 골랐습니다. 다른 노선은 탐색하지 않습니다. 위치는 정류장 사이를 직선으로 잇고, 첫 버스의 지연은 구간 전체에 나눠 적용합니다. 3D 풍경과 차량 동작은 설명용입니다. 승객은 최대 6명까지 그립니다. 실제 지연·운행 정보나 현재의 길 안내로 사용할 수 없습니다.",
        "The three trips use published schedule times. We check successive departures on the selected route to the destination. Other lines are excluded. Positions connect stops by straight segments and spread the initial delay over the first ride. The 3D scene, bus movements and up to six rider figures are illustrative. These examples do not provide actual delays or current travel advice.",
        "当時の時刻表から同じ路線で目的地へ向かう連続した2便と、乗り継ぎ区間を選びました。他の路線は対象外です。停留所間は直線で結び、遅れは最初の区間全体に配分します。3Dの街並み、車両の動きと最大6人の乗客は説明用です。実際の遅延や現在の経路案内には使えません。",
      ),
    ],
  ];
}
