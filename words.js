// Names of the cities and their policies, in Korean, English and Japanese.
export const skyQuestion = [
  "다운타운 건물 높이를 24 m로 제한하면?",
  "What if Downtown buildings stopped at 24 m?",
  "ダウンタウンの建物を高さ24 mまでにすると？",
];
export const cityNames = {
  seoul: ["서울", "Seoul", "ソウル"],
  london: ["런던", "London", "ロンドン"],
  paris: ["파리", "Paris", "パリ"],
  tokyo: ["도쿄", "Tokyo", "東京"],
  newyork: ["뉴욕", "New York", "ニューヨーク"],
  dubai: ["두바이", "Dubai", "ドバイ"],
};
// The part of the city on the map.
export const areas = {
  seoul: ["한강", "Han River", "漢江"],
  london: ["템스강", "Thames", "テムズ川"],
  paris: ["센강", "Seine", "セーヌ川"],
  tokyo: ["시부야", "Shibuya", "渋谷"],
  newyork: ["미드타운", "Midtown", "ミッドタウン"],
  dubai: ["다운타운", "Downtown", "ダウンタウン"],
};
const closed = (place, name, object = name[0] + "를") => ({
  place,
  name,
  question: [
    object + " 닫으면?",
    `What if ${name[1]} closes?`,
    name[2] + "を閉じると？",
  ],
  title: [name[0] + " 차단", "close " + name[1], name[2] + "を閉鎖"],
  doing: [object + " 닫으면", "Closing " + name[1], name[2] + "を閉じると"],
});
// In the order of the gates in atlas-model.js.
export const policies = {
  seoul: [
    closed("bridge", ["잠실대교", "Jamsil Bridge", "蚕室大橋"]),
    closed(
      "bridge",
      ["잠실철교 구간", "the Jamsil Railway Bridge road", "蚕室鉄橋の道路"],
      "잠실철교 구간을",
    ),
  ],
  london: [
    closed("bridge", [
      "웨스트민스터교",
      "Westminster Bridge",
      "ウェストミンスター橋",
    ]),
    closed("bridge", ["워털루교", "Waterloo Bridge", "ウォータールー橋"]),
  ],
  paris: [
    closed("bridge", ["퐁루아얄", "Pont Royal", "ロワイヤル橋"], "퐁루아얄을"),
    closed("bridge", ["콩코르드교", "Pont de la Concorde", "コンコルド橋"]),
  ],
  tokyo: [
    {
      place: "crossing",
      name: ["시부야 교차로", "Shibuya Crossing", "渋谷の交差点"],
      question: [
        "시부야 교차로에 차가 못 들어가면?",
        "What if cars could not enter Shibuya Crossing?",
        "渋谷の交差点に車が入れないと？",
      ],
      title: [
        "차 없는 시부야 교차로",
        "car-free Shibuya Crossing",
        "車が入れない渋谷の交差点",
      ],
      doing: [
        "시부야 교차로에 차가 못 들어가면",
        "Keeping cars out of Shibuya Crossing",
        "渋谷の交差点に車が入れないと",
      ],
    },
  ],
  newyork: [
    {
      place: "walk",
      name: ["미드타운", "Midtown", "ミッドタウン"],
      question: [
        "미드타운에서 차 대신 걸으면?",
        "What if you walked through Midtown instead of driving?",
        "ミッドタウンで車の代わりに歩くと？",
      ],
      title: [
        "자동차 없는 미드타운",
        "car-free Midtown",
        "車のないミッドタウン",
      ],
      doing: [
        "미드타운에서 차 대신 걸으면",
        "Walking instead of driving in Midtown",
        "ミッドタウンで車の代わりに歩くと",
      ],
    },
  ],
};
/** The four ways over the river in Jamsil, in the order of portal-model.js. */
export const crossings = [
  ...policies.seoul.map(({ name }) => name),
  ["올림픽대교", "Olympic Bridge", "オリンピック大橋"],
  ["동쪽 끝 도로", "the eastern road", "東端の道路"],
];
