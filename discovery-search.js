export function topics(t) {
  return {
    traffic: t("통행·상권", "Transport & trade", "交通・商業"),
    streets: t("보행·거리", "Walking routes", "徒歩ルート"),
    library: t("인구·이동도서관", "Population & libraries", "人口と移動図書館"),
    festival: t("빛 축제·지형", "Festival & terrain", "光と地形"),
    clock: t("두 도시의 시계", "Two clocks", "2都市の時計"),
    observatory: t("대기 관측", "Air observations", "大気観測"),
    trail: t("명소 코스", "City trails", "街歩き"),
    plaza: t("광장 만들기", "Market square", "広場づくり"),
    transfer: t("버스 환승", "Bus transfers", "バスの乗換"),
    bike: t("공유자전거", "Bike share", "シェアサイクル"),
    budget: t("주민참여예산", "Civic budgets", "参加型予算"),
    solar: t("태양광", "Solar charging", "太陽光"),
    water: t("빗물 저장", "Rain tanks", "雨水利用"),
    courier: t("배송", "Deliveries", "配送"),
    cinema: t("야외 영화", "Outdoor cinema", "屋外上映"),
  };
}
const supported = ["ko", "en", "ja"];
const countries = new Map(
  supported.map((l) => [
    l,
    new Intl.DisplayNames(l, { type: "region", style: "short" }),
  ]),
);
export function country(code, lang) {
  return countries.get(lang).of(code);
}
const normal = (x) =>
  x
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .normalize("NFC")
    .replace(/[.·ʼ'-]/gu, "");
const dictionaries = supported.map((l, i) => topics((...a) => a[i]));
const longNames = supported.map(
  (l) => new Intl.DisplayNames(l, { type: "region" }),
);
const nameAliases = (c) =>
  [
    c.id,
    c.place.code,
    ...(c.place.code === "US" ? ["USA"] : []),
    ...(c.place.code === "GB" ? ["UK"] : []),
    ...longNames.map((dict) => dict.of(c.place.code)),
    ...supported.flatMap((l) => [c.place[l], country(c.place.code, l)]),
  ].map(normal);
// Match a known place as a whole name first. A city should not match
// the last and first syllable of two adjacent Korean words.
export function searchIndex(entries) {
  const official = new Set(entries.flatMap((c) => nameAliases(c)));
  const fields = new Map(
    entries.map((c) => {
      const names = new Set(nameAliases(c));
      const extra = [
        "cart",
        "bike",
        "transfer",
        "trail",
        "observatory",
        "festival",
        "clock",
      ].includes(c.kind)
        ? ["모스코인", "Moss Coin", "MossCoin", "MOC", "モスコイン"]
        : [];
      const location = normal([...names, ...extra].join(" "));
      const subject = normal(
        [
          c.kind,
          ...(c.kind === "festival"
            ? [
                "가상 빛 축제 조명 사진 지형 산 능선 관람 전망 고도 촬영 카메라 단면 시야",
                "festival heights lights hillside terrain elevation vantage photography view camera album",
                "光 夜景 祭り フェス 写真 視界 地形 標高 カメラ 断面 撮影",
                ...({
                  medellin: ["메데진 메델린 Medellin"],
                  cusco: ["Cuzco"],
                  laserena: ["La Serena"],
                  luangprabang: ["루앙 프라방 Luang Prabang"],
                  dalat: ["Da Lat Dalat 달라트"],
                  nagasaki: ["長崎"],
                  keelung: ["기륭 基隆"],
                }[c.place?.id] || []),
              ]
            : []),
          ...(c.kind === "clock"
            ? [
                "세계 시계 시간대 시차 날짜 변경 UTC IANA tzdb 현지시각 주문 섬머타임 서머타임",
                "time zones timezone local clocks daylight saving time international date line AI order calendar hours DST",
                "世界時計 タイムゾーン 時差 注文 日付変更線 サマータイム",
                ...({
                  stjohns: ["セントジョンズ 세인트존스 St. Johns"],
                  saotome: ["Sao Tome 상투메"],
                  portauprince: ["Port au Prince 포르토프랭스"],
                  riobranco: ["Rio Branco 히우브랑쿠"],
                }[c.id] || []),
              ]
            : []),
          ...(c.kind === "observatory"
            ? [
                "대기 공기질 대기질 관측 관측소 이산화질소 기록 시간 유럽 검수 공백 센서 관측실 오염",
                "no2 NO₂ air quality EEA E1a observation monitor monitoring nitrogen dioxide pollution gap coverage station point reports sample review data",
                "大気質 センサー 検収 環境 空白 観測 記録 二酸化窒素 大気汚染",
                ...({
                  aarhus: ["Århus 오르후스 아르후스 オーフス"],
                  reykjavik: ["Reykjavík"],
                  brussels: ["Brussel Bruxelles"],
                  krakow: ["Kraków 크라코프"],
                  milan: ["Milano"],
                }[c.id] || []),
              ]
            : []),
          ...(c.kind === "trail"
            ? [
                "도시 가게 명소 코스 지역 상점 우회 여행 투어 지점 안내문 관광 추천 지출",
                "shop local landmarks attractions tour itinerary tourism walk visitor wikidata",
                "名所 商店 観光 街歩き ツアー 案内文 お店 経路",
                ...({
                  kyoto: [
                    "청수사 헤이안 야사카 교토여행 기온 키요미즈데라 京都 清水寺",
                  ],
                  saigon: ["호치민 베트남 사이공 호찌민 サイゴン"],
                  vienna: ["비엔나 오스트리아 Wien"],
                  washington: ["워싱턴 디시 워싱턴DC 워싱턴디시"],
                  quebec: ["퀘벡시티 Québec"],
                  sanfrancisco: ["샌프란 SF"],
                  kualalumpur: ["KL 쿠알라룸푸르"],
                  budapest: ["부다페슈트 헝가리"],
                }[c.id] ?? []),
                ...c.place.sites.flatMap((s) => [s.en, s.ko, s.ja, s.q]),
              ]
            : []),
          ...(c.kind === "bike"
            ? [
                "공유 자전거 대여 반납 거치대 재배치 자전거 대여소",
                "bikes docks rentals bike cycling",
                "自転車 シェアサイクル 貸出 返却",
              ]
            : []),
          ...(c.kind === "plaza"
            ? [
                "광장 시장 팀 협력 작업 영업 가판대 점수 배분 분배 수리 비가림",
                "plaza market square crew task rewards fairness stalls repair weather points",
                "広場 市場 屋台 チーム 協力 作業 参加 修理 配分 点数",
              ]
            : []),
          ...(c.kind === "transfer"
            ? [
                "버스 환승 지연 시간표 정류장 대중교통 승객 통근 출근",
                "transfer bus departure schedule timetable wait connection commute transit gtfs",
                "バス 乗り換え 乗換 通勤 遅延 時刻表",
              ]
            : []),
          ...(c.kind === "library"
            ? [
                "인구 격자 정류장 이동 도서관 서비스 반경",
                "library bookmobile distance reach population worldpop",
                "人口 分布 移動図書館 距離",
              ]
            : []),
          c.theme,
          ...dictionaries.map((d) => d[c.theme]),
          ...(c.question || ["예산", "사업", "vote", "budget", "事業", "予算"]),
          ...(c.id === "helsinki" ? ["Omastadi"] : []),
        ].join(" "),
      );
      return [c, { names, location, subject }];
    }),
  );
  return function query(text) {
    const phrase = normal((text || "").slice(0, 70).trim());
    const words = official.has(phrase)
      ? [phrase]
      : phrase.split(/\s+/).filter(Boolean);
    return function matches(entry) {
      const { names, location, subject } = fields.get(entry);
      return words.every((word) =>
        official.has(word)
          ? names.has(word)
          : location.includes(word) || subject.includes(word),
      );
    };
  };
}
export function regionName(k, t) {
  return [
    t("아시아", "Asia", "アジア"),
    t("유럽", "Europe", "ヨーロッパ"),
    t("북중미", "North & Central America", "北中米"),
    t("남미", "South America", "南米"),
    t("아프리카·중동", "Africa & Middle East", "アフリカ・中東"),
    t("오세아니아", "Oceania", "オセアニア"),
  ][k];
}
