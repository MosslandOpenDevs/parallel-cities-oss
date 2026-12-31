import { tr as t } from "./site.js";
export function city(id) {
  const names = {
    nairobi: ["KE", "나이로비", "Nairobi", "ナイロビ"],
    yaounde: ["CM", "야운데", "Yaoundé", "ヤウンデ"],
    addis: ["ET", "아디스아바바", "Addis Ababa", "アディスアベバ"],
    tokyo: ["JP", "도쿄", "Tokyo", "東京"],
    newyork: ["US", "뉴욕", "New York", "ニューヨーク"],
    london: ["GB", "런던", "London", "ロンドン"],
    paris: ["FR", "파리", "Paris", "パリ"],
    dubai: ["AE", "두바이", "Dubai", "ドバイ"],
  };
  const [code, ...local] = names[id];
  return { code, name: t(...local) };
}
export function labels(study) {
  const { mode, limit, after, before, changed, net } = study;
  const count = Math.abs(after - before);
  return {
    radius: {
      title: t("직선과 도로", "Radius", "直線と道"),
      question: t(
        `반경 ${limit}m면 길을 따라가도 가까울까요?`,
        `Is everything in a ${limit} m circle really that close?`,
        `半径${limit}mなら道をたどっても近い？`,
      ),
      hint: t(
        "택배 수령함의 위치를 바꿔 보세요. 주황색 점에서 출발하면 직선으로는 가깝지만 길을 따라가면 기준을 넘습니다.",
        "Move the parcel locker. Orange origins fall inside the circle but exceed the distance by street.",
        "宅配ロッカーの位置を変更。オレンジの出発点は円内にあっても、道なりでは上限を超えます。",
      ),
      a: t("직선거리", "Straight line", "直線距離"),
      b: t("도로 거리", "By street", "道のり"),
      knob: t("수령함 위치", "Locker site", "ロッカーの位置"),
      result: t(
        "직선과 도로로 비교한 출발점 수",
        "Origins in range by radius and by street",
        "直線と道のりで比べた範囲内の出発点",
      ),
      explanation: t(
        `반경 안에 있는 ${before}곳 중 ${count}곳은 도로로 이동하면 ${limit}m를 넘습니다. 수령함을 옮겨도 출발점 48곳은 그대로입니다.`,
        `Of ${before} origins in the circle, ${count} exceed ${limit} m by street. All sites use the same 48 origins.`,
        `円内${before}地点のうち、道なりでは${count}地点が${limit}mを超えます。48の出発点は固定です。`,
      ),
      diff: t("직선만 해당", "Circle only", "円内のみ"),
    },
    second: {
      title: t("수령함 추가", "Add a locker", "拠点追加"),
      question: t(
        "수령함을 하나 더 놓는다면 어디가 좋을까요?",
        "Where should the second locker go?",
        "ロッカーを1台増やすならどこ？",
      ),
      hint: t(
        "기존 A는 그대로 둡니다. B부터 E까지 한 곳을 선택하면 짧은 길로 갈 수 있는 수령함을 다시 찾습니다.",
        "Keep A. Try B through E and send each origin to its nearer locker by street.",
        "Aを残してB～Eから1か所を選び、道のりの短いロッカーを探します。",
      ),
      a: t("기존 A", "A only", "Aのみ"),
      b: t("가까운 수령함", "Nearest site", "近い方"),
      knob: t("추가할 위치", "Second location", "追加する位置"),
      result: t(
        "한 곳에서 두 곳으로 늘릴 때 닿는 출발점 수",
        "Origins in range with one and two lockers",
        "1台と2台で比べた範囲内の出発点",
      ),
      explanation: t(
        `새 수령함 덕분에 ${changed}곳의 길이 짧아집니다. 그중 ${count}곳은 새로 ${limit}m 안에 들어옵니다. 각 출발점을 같은 비중으로 셉니다.`,
        `The new site shortens ${changed} routes. Of these, ${count} move inside ${limit} m. Every origin counts equally.`,
        `新設で${changed}地点の経路が短くなり、うち${count}地点が新たに${limit}m以内に入ります。各地点の重みは同じです。`,
      ),
      diff: t("새로 포함", "Newly served", "新たに圏内"),
    },
    closed: {
      title: t("공사 우회", "Detour", "工事の迂回"),
      question: t(
        "길 한 구간이 공사 중이면 얼마나 돌아갈까요?",
        "How far around one work zone?",
        "工事で1区間が通れないと、どれだけ遠回り？",
      ),
      hint: t(
        "통행을 막을 구간을 고르세요. 빨간 표시를 피해 같은 수령함까지 가는 길을 찾습니다.",
        "Choose a temporary closure. Follow the new route past the red cross to the same locker.",
        "通行止めにする区間を選び、赤い印を避けて同じロッカーへ向かいます。",
      ),
      a: t("공사 전", "Before", "工事前"),
      b: t("우회 후", "Detour", "迂回後"),
      knob: t("공사 구간", "Work zone", "工事区間"),
      result: t(
        "공사 전과 우회 후 기준 안에 드는 출발점 수",
        "Origins within the limit before and after",
        "工事前後で比べた範囲内の出発点",
      ),
      explanation: t(
        `표시한 구간을 막으면 ${changed}곳의 이동 거리가 늘어납니다. ${limit}m 안에 도착하던 곳 중 ${count}곳은 이제 기준을 넘습니다.`,
        `Closing this link lengthens ${changed} routes. ${count} of the previously covered origins are now beyond ${limit} m.`,
        `この区間を閉じると${changed}地点の経路が長くなり、うち${count}地点が${limit}mを超えます。`,
      ),
      diff: t("기준 초과", "Outside after", "圏外に変化"),
    },
  }[mode];
}
export function sourceLinks(id) {
  const sources = {
    nairobi: "geodata-nairobi-kenya",
    yaounde: "geodata-yaounde-cameroon",
    addis: "geodata-addis-ababa-ethiopia",
  };
  const tumi = sources[id]
    ? `<a target="_blank" rel="noopener" href="https://portal.transport-data.org/%40tumi/${sources[id]}">TUMI · TDC 2025 ↗</a>`
    : "";
  const microsoft =
    id === "yaounde"
      ? `<a target="_blank" rel="noopener" href="https://github.com/microsoft/GlobalMLBuildingFootprints">© Microsoft ↗</a> <a href="CDLA-Permissive-2.0.txt">CDLA 2.0</a> <a href="reach-roofs.js" download>${t("건물 윤곽", "Footprints", "建物の形状")} ↓</a>`
      : "";
  return `<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors ↗</a><a rel="noopener" target="_blank" href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0 ↗</a>${tumi} <a href="reach-grid.js" download>${t("가공한 지도 자료", "Derived maps", "加工した地図")} ↓</a>${microsoft}`;
}
