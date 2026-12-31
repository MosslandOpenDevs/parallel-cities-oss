// Each prompt refers to the three-report comparison or an hour in the full sample.
export const questions = {
  aarhus: [
    "두 지점의 기록을 다 모아도 비는 시간은?",
    "How many hours are missing from both points?",
    "両地点を調べても記録がないのは何時間？",
  ],
  athens: [
    "같은 밤 11시, 한 지점은 38인데 다른 곳은 116?",
    "At 23:00, one point reads 38. Which one reads 116?",
    "同じ23時。ある地点は38、どこが116？",
  ],
  barcelona: [
    "기록 네 건을 덜 모으면 몇 시간이 더 보일까요?",
    "What can four fewer records reveal?",
    "記録を4件減らすと何時間増える？",
  ],
  bilbao: [
    "696건을 모으면 696시간이 보일까요?",
    "Do 696 records cover 696 hours?",
    "696件あれば696時間分を確認できる？",
  ],
  bratislava: [
    "빈 시간 24개가 하루에 몰렸을까요?",
    "Are the 24 missing hours all on the same day?",
    "空白の24時間は同じ日に集中している？",
  ],
  brno: [
    "오후 5시, 두 곳이 비슷한데 어느 지점만 높을까요?",
    "Two points agree at 17:00. Which is much higher?",
    "17時、2地点は近い値。どこだけ高い？",
  ],
  brussels: [
    "월초와 월말에 한 시간씩, 언제 비었을까요?",
    "One gap near each end of the month. At what hours?",
    "月初と月末、1時間ずつ空いているのは何時？",
  ],
  bucharest: [
    "빠진 27시간 중 첫 기록은 어디서 보충할까요?",
    "Which point can fill the first of 27 gaps?",
    "27時間の空白。最初の1時間を補えるのはどの地点？",
  ],
  budapest: [
    "두 건만 줄여도 아침부터 더 보일까요?",
    "Could two fewer reports of NO₂ reveal the morning?",
    "記録を2件減らして朝の空白を補える？",
  ],
  cork: [
    "오전 9시, 가장 낮은 값과 높은 값은 얼마나 다를까요?",
    "At 09:00, how far apart are the highest and lowest readings?",
    "朝9時の最高値と最低値、差はどれくらい？",
  ],
  geneva: [
    "오후 5시, 세 지점에서 모두 같은 값이 나올까요?",
    "Do the three points agree at 17:00?",
    "17時、3地点の値はそろう？",
  ],
  graz: [
    "같은 예산으로 463시간보다 더 볼 수 있을까요?",
    "Can the same budget cover more than 463 hours?",
    "同じ予算で463時間を超えられる？",
  ],
  hamburg: [
    "기록 다섯 건과 227시간, 무엇을 먼저 챙길까요?",
    "Five extra records or 227 more hours?",
    "記録5件と227時間、どちらを優先？",
  ],
  krakow: [
    "검수표 세 장으로 2월을 한 시간만 빼고 볼 수 있을까요?",
    "Can three shifts cover all but one hour?",
    "検収表3件で残り1時間まで埋められる？",
  ],
  ljubljana: [
    "2월 6일 아침, 두 곳 모두 기록이 비었을까요?",
    "What happened to both records on 6 February?",
    "2月6日の朝、両地点の記録がない？",
  ],
  luxembourg: [
    "검수 시간을 나누면 218시간을 더 볼 수 있을까요?",
    "Can staggering the shifts reveal 218 more hours?",
    "時間帯をずらすと218時間増える？",
  ],
  marseille: [
    "저녁 7시, 어느 지점의 값이 유독 높았을까요?",
    "Which point stood out at 19:00?",
    "夜7時、どの地点が特に高い？",
  ],
  milan: [
    "한낮의 관측값, 어느 두 곳이 가장 달랐을까요?",
    "At midday, which two points were furthest apart?",
    "正午に最も差があったのはどの2地点？",
  ],
  nicosia: [
    "0으로 기록한 값과 빈칸은 어떻게 다를까요?",
    "Is a reported zero a missing reading?",
    "ゼロという記録と空白はどう違う？",
  ],
  porto: [
    "딱 한 시간 빠진 기록, 어느 날일까요?",
    "One hour is missing. On which day?",
    "欠けている1時間は何日？",
  ],
  reykjavik: [
    "같은 아침 9시, 두 지점의 값이 150 넘게 차이 날까요?",
    "Can two readings at 09:00 differ by more than 150?",
    "朝9時、同じ時刻の2地点で150以上の差？",
  ],
  riga: [
    "시간대를 바꿔도 남는 빈칸은 몇 개일까요?",
    "How many gaps survive every possible shift change?",
    "全時間帯を調べても空白は残る？",
  ],
  rotterdam: [
    "한 건을 포기하면 230시간을 더 확인할 수 있을까요?",
    "One fewer record for 230 more hours?",
    "1件減らすと230時間増える？",
  ],
  sofia: [
    "모아 둔 696건 중 겹치는 시간은 얼마나 될까요?",
    "How much overlap is hidden in 696 records?",
    "696件の記録。何時間重なっている？",
  ],
  stavanger: [
    "다른 시간대로 옮기면 빈칸 232개가 얼마나 줄까요?",
    "Switch shifts. How many of the 232 gaps close?",
    "時間帯を変えると232時間の空白がどれだけ減る？",
  ],
  stockholm: [
    "오전 9시, 어느 지점의 값이 가운데일까요?",
    "Which point sits between the other two at 09:00?",
    "朝9時、3地点の真ん中の値は？",
  ],
  tallinn: [
    "저녁 8시, 세 지점의 값은 어떤 순서일까요?",
    "Can you rank the three readings at 20:00?",
    "夜8時、3地点の値はどんな順番？",
  ],
  tampere: [
    "같은 오전 7시, 세 지점의 수치는 얼마나 차이 날까요?",
    "How far apart are the three readings at 07:00?",
    "同じ朝7時、3地点の差はどのくらい？",
  ],
  vilnius: [
    "윤일인 2월 29일, 세 곳 모두 기록이 없는 시각은?",
    "On leap day, which hour is missing at all three points?",
    "うるう日の2月29日、3地点とも空白なのは何時？",
  ],
  zagreb: [
    "빈칸 일곱 개 중 다른 지점으로 몇 개를 채울 수 있을까요?",
    "How many of seven gaps can another point fill?",
    "7時間の空白のうち別の地点で補えるのは何時間？",
  ],
};
