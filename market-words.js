import { lang, tr, number } from "./site.js";
import { calendarPeriods } from "./market-observations.js";

export const stations = () =>
  tr(
    ["잠실새내", "종합운동장"],
    ["Jamsilsaenae", "Sports Complex"],
    ["チャムシルセネ", "総合運動場"],
  );
export const letters = ["A", "B"];
export const unit = (post = false) =>
  post ? tr("장", "cards", "枚") : tr("명", "exits", "人");
export const labels = () => ({
  back: tr("도시로", "Cities", "都市へ"),
  method: tr("이용 안내", "Guide", "遊び方"),
  seoul: tr("서울 2호선 · 잠실", "Seoul Metro · Jamsil", "ソウル2号線 · 蚕室"),
  title: tr(
    "잠실 팝업, 어느 역이 좋을까요?",
    "Where would you set up in Jamsil?",
    "蚕室で出店するなら、どちらの駅？",
  ),
  task: tr(
    "매주 토요일 오후 1시부터 한 시간, 내리는 사람의 5%가 엽서를 한 장씩 원한다고 가정합니다.",
    "Give out postcards every Saturday from 1 to 2 pm. Assume 5% of passengers getting off want one.",
    "毎週土曜の13時から1時間、降りる人の5%がポストカードを1枚ずつ希望すると仮定します。",
  ),
  year: tr("운영 연도", "Pop-up year", "出店年"),
  stock: tr("하루 준비할 엽서 수", "Daily stock", "1日分の枚数"),
  exits: tr("하차 인원", "Exits", "降車人数"),
  post: tr("엽서 배부", "Cards", "配布数"),
  loading: tr("잠실 지도를 불러오는 중", "Loading Jamsil", "地図を読み込み中"),
  minus: tr("지도 축소", "Zoom out", "縮小"),
  plus: tr("지도 확대", "Zoom in", "拡大"),
  restore: tr("처음 시점으로", "Reset view", "視点を戻す"),
  prev: tr("한 주 전", "Previous Saturday", "前の土曜日"),
  next: tr("한 주 뒤", "Next Saturday", "次の土曜日"),
  close: tr("닫기", "Close", "閉じる"),
  play: tr("재생", "Play", "再生"),
  pause: tr("정지", "Pause", "停止"),
  week: tr("토요일 선택", "Select a Saturday", "土曜日を選択"),
  usual: tr("평소 토요일", "Typical day", "普段の土曜"),
  peak: tr("B에 몰린 날", "B surge", "Bの混雑日"),
  change: tr("역전한 날", "Lead switch", "逆転の日"),
  largest: tr("최대 인원 차", "Largest gap", "最大の差"),
  why: tr("추천 근거", "Why these picks?", "提案の根拠"),
  wait: tr(
    "선택을 보류하고 결과 보기",
    "See results without picking",
    "選ばずに結果を見る",
  ),
  again: tr("다시 선택", "Pick again", "選び直す"),
  caption: tr(
    "실제 하차 집계에 가상의 배부 조건을 적용했습니다. 지도는 역의 대표 위치를 표시합니다.",
    "Recorded exits, simulated giveaways. Pins mark stations, not individual gates.",
    "実際の降車人数を使った配布の試算です。ピンは駅の代表位置を示します。",
  ),
  source: tr("출처와 한계", "Sources & limits", "出典と限界"),
  modeled: tr("조건 바꿔 보기", "What if", "条件を変える"),
  patterns: tr(
    "사람이 몰리는 날이 더 적었다면?",
    "What if B drew crowds less often?",
    "Bに人が集まる日が少なければ？",
  ),
  learn: tr("날짜를 나눈 기준", "How days are grouped", "日の分け方"),
  busyDays: tr(
    "B에 유독 몰리는 토요일",
    "Saturdays with a surge at B",
    "Bに集中する土曜日",
  ),
  observed: tr("원래대로", "Reset", "元に戻す"),
  replay: tr("같은 자료로 다시 계산", "Replay the counts", "同じ記録で再計算"),
  verify: tr(
    "Voting Lab에서 검산하기",
    "Check in Voting Lab",
    "Voting Lab で確かめる",
  ),
  fileHint: tr(
    "52일치 기록을 저장해 Voting Lab에서 열어 보세요. 하루치 기록을 빼거나 엽서 수를 바꿔 봐도 됩니다. 이 지도는 원본과 집계가 일치하는 파일만 엽니다.",
    "Save all 52 dates and open the JSON in Voting Lab. Omit a day or change the stock there. This map only accepts files that match the original counts.",
    "52日分のJSONを保存し、Voting Lab で1日を除くか枚数を変えてみましょう。この地図では元の記録と人数が一致するファイルだけを開けます。",
  ),
  openFile: tr("기록 열기", "Open JSON", "記録を開く"),
  outside: tr(
    "다른 노선 107쌍에서도 결과가 바뀔까요?",
    "Do winners change across 107 other station pairs?",
    "他の路線の107組でも順位は変わる？",
  ),
  other: tr(
    "한강 출근길 실험 →",
    "Try the Han River commute →",
    "漢江の通勤実験へ →",
  ),
});
export function dateText(date, year = true) {
  return new Intl.DateTimeFormat(lang, {
    month: lang === "en" ? "short" : "numeric",
    day: "numeric",
    year: year ? "numeric" : undefined,
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
}
export function amount(n) {
  return number(n) + tr("장", n === 1 ? " card" : " cards", "枚");
}
export function days(n) {
  return number(n) + tr("일", n === 1 ? " day" : " days", "日");
}
export function lead(gap, full = false) {
  if (gap === 0) return tr("동일 수량", "Equal totals", "同数");
  const winner = (full ? stations() : letters)[gap > 0 ? 0 : 1];
  const v = amount(Math.abs(gap));
  return tr(
    winner + " " + v + " 우세",
    winner + " +" + v,
    winner + " が" + v + "リード",
  );
}
export const people = () => [
  {
    name: tr("민아", "Mina", "ミナ"),
    job: tr("동네 책방 주인", "Bookseller", "書店店主"),
    tag: tr("평소 토요일 보기", "See a typical day", "普段の土曜を見る"),
  },
  {
    name: tr("준", "Jun", "ジュン"),
    job: tr("행사 기획자", "Event planner", "イベント企画"),
    tag: tr("B에 몰린 날 보기", "See a surge at B", "Bの混雑日を見る"),
  },
];
export function quote(s, k) {
  const a = s.recommendations[k],
    n = stations()[a];
  if (a === null)
    return tr(
      "두 역이 같아서 고르기 어려워요.",
      "It's a tie for me.",
      "同じなので選べません。",
    );
  if (k === 0) {
    const win = s.wins[a];
    return tr(
      "**52일 중 " +
        win +
        "일**은 " +
        n +
        "역에 더 많이 내렸어요. 꾸준한 쪽이 좋겠어요.",
      "**" +
        win +
        " of 52 Saturdays** were busier at " +
        n +
        ". I'd go for consistency.",
      "52日のうち**" +
        win +
        "日**は" +
        n +
        "駅のほうが多いんです。普段の人通りを重視します。",
    );
  }
  const diff = number(Math.abs(s.total[0] - s.total[1]));
  return tr(
    "1년을 다 합치면 " +
      n +
      "역이 **" +
      diff +
      "명** 더 많아요. 한꺼번에 몰리는 날도 중요하죠.",
    "Add up all 52 days and " +
      n +
      " is ahead by **" +
      diff +
      " exits**. Big days count too.",
    "52日分を合計すると" +
      n +
      "駅が**" +
      diff +
      "人**多いです。混む日の差も大事です。",
  );
}

const urls = {
  seoul: "https://data.seoul.go.kr/dataList/OA-12921/A/1/datasetView.do",
  schedule: "https://data.seoul.go.kr/dataList/OA-15497/S/1/datasetView.do",
  other: "https://data.seoul.go.kr/dataList/OA-22534/S/1/datasetView.do",
  master:
    "https://t-data.seoul.go.kr/dataprovide/trafficdataviewfile.do?data_id=36",
  osm: "https://www.openstreetmap.org/copyright",
};
export function dialogInfo(
  key,
  { before, groups, year, limit },
  week,
  calendar,
) {
  const label = labels();
  const blocks = [];
  const h = (...l) => blocks.push(["h3", tr(...l)]);
  const p = (...l) => blocks.push(["p", tr(...l)]);
  const a = (id, ...l) => blocks.push(["a", tr(...l) + " ↗", urls[id]]);
  let title = label[key];
  if (key === "source") {
    p(
      "서울교통공사의 2023~2025년 2호선 잠실새내역(217)과 종합운동장역(218) 토요일 13~14시 하차 집계입니다. 9호선 하차량과 역 밖의 보행자는 포함하지 않습니다.",
      "Seoul Metro Saturday exits from 1 to 2 pm in 2023–2025 for Line 2 stations 217 and 218. This excludes Line 9 and passers-by outside the stations.",
      "ソウル交通公社の2023～2025年、2号線217駅と218駅の土曜13～14時の降車人数です。9号線の降車や駅前の通行人は含みません。",
    );
    a(
      "seoul",
      "서울교통공사 시간대별 승하차",
      "Seoul Metro data",
      "ソウル交通公社の記録",
    );
    h(
      "엽서 수는 가정입니다",
      "A stock-limited simulation",
      "配布枚数は試算です",
    );
    p(
      "해당 시간대의 하차 인원을 20으로 나눠 소수점을 버리고, 준비한 " +
        limit +
        "장까지만 나눠 줍니다. 남은 엽서를 다음 주로 넘기지 않습니다. 수요나 매출, 미래의 인파를 예측하지 않습니다.",
      "Divide the hourly exits by 20, round down and cap at " +
        limit +
        " cards. No stock carries over. We do not forecast demand, sales or future crowds.",
      "対象時間の降車人数を20で割り、小数点以下を切り捨て、上限を" +
        limit +
        "枚とします。余りは繰り越しません。需要、売上、今後の混雑は予測しません。",
    );
    p(
      "지도에서 역의 막대 높이는 당일 수치에 비례합니다. 건물과 지형은 배경입니다. 역의 대표 좌표를 사용하므로 어느 출구 앞이 좋은지는 알 수 없습니다.",
      "Columns show daily counts. Buildings and terrain are context. Station coordinates cannot tell us which exit to stand by.",
      "棒の高さは当日の値に比例します。建物や地形は背景です。駅の代表座標から最適な出口は判断できません。",
    );
    a(
      "master",
      "서울시 역사마스터",
      "Seoul station locations",
      "ソウル市の駅情報",
    );
    p(
      "서울교통공사의 별도 좌표 파일에서는 잠실새내역이 잠실나루역 근처로 표시됩니다. 두 자료의 위치가 약 1.85km 달라, 여기서는 서울시 역사마스터의 좌표를 썼습니다. 하차 인원은 역 번호로 연결했습니다.",
      "A separate Seoul Metro location file places Jamsilsaenae near Jamsillaru. The two locations differ by about 1.85 km. We used the Seoul station master for the map and joined exits by station number.",
      "別の座標データでは蚕室セネ駅が蚕室ナル駅の近くにあり、約1.85 kmの差があります。地図にはソウル市の駅マスターを使い、降車人数は駅番号で照合しました。",
    );
    a(
      "other",
      "비교한 역 좌표 자료",
      "Coordinate cross-check",
      "比較した駅の座標",
    );
    a("osm", "지도 저작권 및 이용 조건", "Map credits", "地図の利用条件");
    a(
      "schedule",
      "서울시 체육시설 행사 일정",
      "Seoul venue calendar",
      "ソウル市の催事日程",
    );
  } else if (key === "calendar") {
    title = dateText(week.date);
    const v = calendar ?? [[], []];
    for (let i = 0; i < 2; i++) {
      h(
        ...(i === 0
          ? ["잠실야구장", "Jamsil Baseball Stadium", "蚕室野球場"]
          : ["잠실실내체육관", "Jamsil Indoor Arena", "蚕室室内体育館"]),
      );
      const categories = tr(
        ["스포츠 경기", "공연", "이벤트", "기타"],
        ["Sports", "Performance", "Event", "Other"],
        ["スポーツ", "公演", "催事", "その他"],
      );
      const date = (n) =>
        n.slice(0, 4) + "." + n.slice(4, 6) + "." + n.slice(6);
      for (const id of v[i]) {
        const [k, from, to, updated] = calendarPeriods[id];
        const line =
          categories[k - 1] +
          " · " +
          date(from) +
          (from === to ? "" : " – " + date(to)) +
          " (#" +
          id +
          ")";
        p(line, line, line);
        if (updated >= week.date)
          p(
            "이 일정은 " +
              updated +
              "에 등록·수정돼 주민들의 선택에 사용하지 않았습니다.",
            "Filed or changed " +
              updated +
              ". Excluded from the residents’ decisions.",
            updated + "に登録・更新されたため住民の選択には使いません。",
          );
      }
      if (!v[i].length)
        p(
          "이날과 겹치는 등록 일정이 없습니다.",
          "No listed period overlaps this day.",
          "この日に重なる登録はありません。",
        );
    }
    p(
      "행사 기간에 이 날짜가 포함되는지만 확인합니다. 실제 진행 여부, 시간, 관람객 수, 하차 인원 변화의 원인은 확인할 수 없습니다.",
      "A calendar match means the date falls inside a listed period. It does not confirm an event took place, its time or attendance, or why exits changed.",
      "登録期間にこの日が含まれるかを調べています。開催の有無、時刻、観客数、降車人数の変動理由はわかりません。",
    );
    a("schedule", "서울시 행사 자료", "Venue calendar", "催事日程");
  } else if (key === "why") {
    p(
      "두 사람은 같은 토요일 52일을 서로 다른 기준으로 읽는 가상의 주민입니다. 추천 규칙을 직접 확인해 보세요.",
      "These two fictional residents use different rules to read the same 52 Saturdays.",
      "架空の住民2人が、同じ52日間の記録を別々の基準で読みます。",
    );
    for (const [k, name] of people().entries()) {
      h(name.name, name.name, name.name);
      const vec = k === 0 ? before.wins : before.total;
      p(
        ...(k === 0
          ? [
              "각 역에 더 많이 내린 날이 며칠인지 셉니다.",
              "Counts days with more exits.",
              "降車人数が上回った日数を数えます。",
            ]
          : [
              "두 역에서 각각 몇 명이 내렸는지 합산합니다.",
              "Sums all exits.",
              "降車人数を合計します。",
            ]),
      );
      const u = k === 0 ? days : (i) => number(i) + " " + unit();
      const line = "A · " + u(vec[0]) + "     /     B · " + u(vec[1]);
      p(line, line, line);
    }
    p(
      "두 사람 모두 엽서 수를 고려하지 않았습니다. 한 번에 많이 내려도 엽서를 다 나눠 주고 나면 더 줄 수 없어요.",
      "Neither rule caps demand. Once your stock runs out, extra exits cannot increase your giveaway.",
      "どちらも在庫を考慮していません。降りる人が多くても、その日の分を配り終えれば終了です。",
    );
  } else if (key === "learn") {
    const cutoff = number(Math.floor(groups.boundary) + 1);
    p(
      year -
        1 +
        "년의 토요일마다 B 하차 인원에서 A를 뺍니다. 이 차이가 비슷한 날끼리 두 무리로 나눕니다. 이때 각 무리의 평균과 각 날의 차이를 제곱한 합이 가장 작아지도록 정합니다.",
      "Subtract A's exits from B's on each Saturday in " +
        (year - 1) +
        ". Split those gaps into two groups that minimize the sum of squared distances to their group means.",
      "" +
        (year - 1) +
        "年の各土曜日にBの降車人数からAを引きます。その差を2群に分け、各群の平均からの偏差の二乗和が最小になる境界を求めます。",
    );
    p(
      "이 기준에서는 B가 " +
        cutoff +
        "명 이상 많으면 ‘B에 몰린 날’입니다. 다음 해에도 같은 경계를 씁니다. 행사 일정은 분류에 쓰지 않습니다.",
      "A B lead of at least " +
        cutoff +
        " exits counts as a surge here. The next year uses the same cutoff. Venue listings have no role in grouping.",
      "Bが" +
        cutoff +
        "人以上多い日を集中日とします。翌年にも同じ境界を使います。催事日程は分類には使いません。",
    );
    p(
      "대표 날짜는 각 무리의 평균에 가장 가까운 날입니다. 아래 슬라이더는 두 무리의 하루 평균 배부량 차이를 고정하고 일수만 바꿉니다. 가상의 결과는 반올림해 표시합니다.",
      "Representative dates are closest to each group’s original mean. The slider varies the number of days while keeping each group's mean daily card gap fixed. Projected totals are rounded.",
      "代表日は各群の元の平均に最も近い日です。スライダーでは各群の1日平均の配布差を固定し、日数だけを変えます。試算結果は四捨五入します。",
    );
  } else {
    h(
      "① 지난해의 두 역을 비교하세요",
      "① Compare the previous year",
      "① 前年の2駅を比べる",
    );
    p(
      "지도에서 역을 누르면 하루 배부량과 남는 엽서를 볼 수 있습니다. 재생하거나 그래프를 움직여 52주를 훑어보세요. 3D에서는 드래그로 돌리고 두 손가락으로 확대합니다.",
      "Tap a station to see its giveaway and spare stock. Press play or drag along the chart to scan 52 weeks. In 3D, drag to rotate or pinch to zoom.",
      "駅を押すと当日の配布数と残りがわかります。再生やグラフのドラッグで52週を確認できます。3Dではドラッグで回転、ピンチで拡大します。",
    );
    h(
      "② 한 해 동안 운영할 역을 고르세요",
      "② Commit to one station",
      "② 1年間出店する駅を選ぶ",
    );
    p(
      "엽서를 더 많이 나눠 줄 수 있을 것 같은 역을 고르세요. 그다음 해의 토요일마다 각 역에서 얼마나 나눠 줬을지 비교합니다.",
      "Pick the station where you expect to give out more cards. Compare both choices against the following year’s recorded exits.",
      "より多く配れそうな駅を選びます。翌年の記録で、毎週それぞれの駅で何枚配れたかを比べます。",
    );
    h(
      "③ 하루치가 빠지면 어떻게 될까요?",
      "③ How much does one day matter?",
      "③ 1日抜けると？",
    );
    p(
      "토요일을 하나씩 빼고 52번 계산해 순위가 바뀌거나 동률이 되는지 봅니다. 작은 차이라면 준비할 엽서 수도 바꿔 보세요.",
      "Leave out one Saturday at a time and check for a tie or reversal in 52 runs. If it's close, change the daily stock.",
      "土曜を1日ずつ外して52回計算し、順位の逆転や同数になる日を調べます。僅差のときは枚数も変えてみましょう。",
    );
  }
  return { title, blocks };
}
