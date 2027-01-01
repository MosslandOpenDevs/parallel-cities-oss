// Every text of the city ride that does not depend on the moment of the ride.
import { local, siteLinks, tr } from "./site.js";
import { cityNames } from "./words.js";

const $ = (id) => document.getElementById(id);
const bridge = ["다리 차단", "Bridge closed", "橋を閉鎖"];
const policies = {
  seoul: bridge,
  london: bridge,
  newyork: ["차 없는 거리", "Car-free streets", "車のない通り"],
  tokyo: ["차 없는 교차로", "Car-free crossing", "車のない交差点"],
  paris: bridge,
  dubai: ["높이 제한", "Height limit", "高さ制限"],
};
/** One day in both cities: the city and the visitor, before and after. */
export const stories = {
  seoul: [
    ["잠실대교 개방", "Jamsil Bridge open", "蚕室大橋は開通"],
    ["유람선에서 쉬기", "Resting on a river cruise", "遊覧船でひと休み"],
    [
      "잠실대교 폐쇄 · 통근선 운항",
      "Bridge closed · commuter boats",
      "橋は閉鎖 · 通勤船が運航",
    ],
    ["배로 출근하기", "Taking the boat to work", "船で出勤"],
  ],
  london: [
    [
      "웨스트민스터교 개방",
      "Westminster Bridge open",
      "ウェストミンスター橋は開通",
    ],
    ["강변을 따라 걷기", "Walking along the river", "川沿いを歩く"],
    [
      "교량 폐쇄 · 입구 통제",
      "Bridge closed · entrance shut",
      "橋は閉鎖 · 入口を封鎖",
    ],
    ["우회 안내 기다리기", "Waiting for directions", "迂回の案内を待つ"],
  ],
  tokyo: [
    ["차와 보행자가 번갈아 통행", "Cars and people take turns", "車と信号を共用"],
    ["신호에 맞춰 건너기", "Crossing on the signal", "信号に合わせて渡る"],
    [
      "보행 전용 · 거리 공연",
      "People only · street show",
      "歩行者専用 · 路上ライブ",
    ],
    ["광장에 머물기", "Staying in the square", "広場で過ごす"],
  ],
  paris: [
    ["퐁루아얄 개방", "Pont Royal open", "ロワイヤル橋は開通"],
    ["광장 산책하기", "Strolling across the square", "広場を散歩"],
    [
      "교량 폐쇄 · 자전거 우회로",
      "Bridge closed · cycle detour",
      "橋は閉鎖 · 自転車の迂回路",
    ],
    ["자전거로 돌아가기", "Going around by bike", "自転車で遠回り"],
  ],
  newyork: [
    ["차량 진입 허용", "Cars allowed", "車の進入を許可"],
    ["옥상 주차장으로", "Up to the rooftop car park", "屋上の駐車場へ"],
    [
      "차 없는 거리 · 옥상 스케이트장",
      "Car-free · the roof reused",
      "車のない通り · 屋上を転用",
    ],
    ["빙판에서 스케이트 타기", "Skating on the ice", "氷の上でスケート"],
  ],
  dubai: [
    ["고층 건축 허용", "Tall buildings allowed", "高層建築を許可"],
    ["전망대에서 관람", "Watching from the top deck", "展望台から眺める"],
    [
      "높이 상한 24 m · 수변 데크",
      "24 m limit · waterside deck",
      "高さ24 mまで · 水辺のデッキ",
    ],
    ["물가에서 관람", "Watching from the waterside", "水辺から眺める"],
  ],
};

export function words() {
  document.title = tr("도시 여행", "Cities", "都市の旅") + " · Parallel Cities";
  siteLinks($("pages"));
  $("international").href = local("discover.html");
  $("purpose").href = tr("why-ko.html", "why.html?lang=en", "why-ja.html");
  $("purpose").textContent = tr("왜 오픈소스인가", "Why open source?", "公開する理由");
  $("international").textContent = tr(
    "세계 200개 도시 탐색 →",
    "Explore 200 cities →",
    "世界の200都市を探す →",
  );
  const texts = {
    question: tr(
      "정책 하나로 일상이 어떻게 달라질까?",
      "How does one rule change a journey?",
      "政策ひとつで道のりはどれだけ変わる？",
    ),
    introText: tr(
      "같은 길에서 두 가지 선택을 비교해 보세요.",
      "Compare two routes on a real map.",
      "同じ地図で2つのルートを比べよう。",
    ),
    home: tr("‹ 지구", "‹ Globe", "‹ 地球"),
    mini: tr("미니어처", "Miniature", "ミニチュア"),
    traffic: tr("가상 정체", "Synthetic queue", "仮想の渋滞"),
    split: tr("두 도시", "Two cities", "二つの街"),
    me: tr("거리에서", "Street level", "路上で"),
    enter: tr("지도 조작", "Explore", "地図を操作"),
    back: tr("‹ 지구로 돌아가기", "‹ Back to the globe", "‹ 地球に戻る"),
  };
  for (const [id, text] of Object.entries(texts)) $(id).textContent = text;
  const names = {
    traveler: tr(
      "통행 선택(차이가 큰 순)",
      "Choose a trip, largest difference first",
      "移動を選ぶ(差の大きい順)",
    ),
    seek: tr("재생 위치", "Position", "再生位置"),
  };
  for (const [id, text] of Object.entries(names))
    $(id).setAttribute("aria-label", text);
  $("city").title = tr("도시 지도", "City map", "都市の地図");
  $("traffic").title = tr(
    "도로 이용량에 따라 신호 대기 차량 수를 가정했습니다. 끄면 차량이 일정한 속도로 달립니다.",
    "A queue at the signal, made from the trips on this road. Without it the car keeps one speed.",
    "この道を使う移動の件数から作った信号待ちの列です。消すと一定の速度で走ります。",
  );
  for (const [key, name] of Object.entries(cityNames)) {
    const city = tr(...name);
    $(key).lastElementChild.textContent = city;
    $(key).setAttribute(
      "aria-label",
      tr(city + " 선택", "Choose " + city, city + "を選ぶ"),
    );
    const button = $("go" + key[0].toUpperCase() + key.slice(1));
    const policy = document.createElement("small");
    policy.textContent = tr(...policies[key]);
    // The emblem of the city is drawn into the button once.
    button.replaceChildren(...button.querySelectorAll("svg"), policy, city);
  }
}
words();
