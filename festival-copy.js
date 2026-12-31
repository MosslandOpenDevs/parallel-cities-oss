import { t, lang, $, announce, put, pressed, args, icon } from "./world-ui.js";
import { tasks, lessons, chapters } from "./festival-stories.js";
import { names, limits, moc, shows } from "./festival-model.js";
import { places } from "./festival-places.js";
export const cityName = (id) => places[id][lang];
export const labelMode = () => ({
  terrain: t("3D 지형", "3D terrain", "3D地形"),
  eye: t("카메라 시점", "Camera", "カメラ"),
  plan: t("평면도", "Map", "地図"),
  profile: t("단면도", "Side view", "断面"),
});
export const paidWord = () => t("모의 결제", "Simulated payment", "模擬決済");
export const labelLed = (n) => t(n + "번", "Light " + n, n + "番");
export const asMeter = (v) => v.toLocaleString(lang) + " m";
export const focusDist = (d) =>
  d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(2) + " km";
export const tagPlan = (p) =>
  p === "A" ? t("무료", "Free", "無料") : p === "BC" ? "B + C" : p;
export function setup(s) {
  const { site, show, n, city } = s.r;
  const suffix = args() + "&city=" + city + "&study=festival-" + city;
  const h = site[lang],
    k = n + 1,
    count = names.length;
  const name = t("빛 축제", "Light festival", "光の祭典");
  document.title = h + " · " + name + " · Parallel Cities";
  const group = Math.floor(n / 5);
  const options = chapters.map(
    (v, i) =>
      `<optgroup label="${t(...v)}">${names
        .slice(i * 5, i * 5 + 5)
        .map(
          (id) =>
            `<option value="${id}">${cityName(id)} · ${places[id].code}</option>`,
        )
        .join("")}</optgroup>`,
  );
  $("route").innerHTML = options.join("");
  $("route").value = city;
  $("limit").innerHTML = limits
    .map((u) => `<option value="${u}">${moc(u)} MOC</option>`)
    .join("");
  for (const x of ["navDiscover", "atlas"])
    $(x).href = "discover.html" + suffix;
  const texts = {
    navDiscover: t("세계 지도", "Atlas", "世界地図"),
    navCases: t("도시 30곳", "30 cities", "30都市"),
    navFest: name,
    atlas: t(
      "세계 지도에서 이 도시 보기 →",
      "Back to the city on the map →",
      "地図でこの街を見る →",
    ),
    topic: `${t("가상 빛 축제", "Virtual festival", "架空の光の祭典")} · ${String(k).padStart(2, "0")}/${count}`,
    mission: t(
      "직접 찍고, 빠진 불빛은 촬영 AI에게 모의 MOC로 사 보세요.",
      "Take your own shots. Buy missing views from camera agents with simulated MOC.",
      "自分で撮影して、足りない写真は模擬MOCで撮影AIから買いましょう。",
    ),
    prompt: t(...tasks[city]),
    ...labelMode(),
    shopLabel: t(
      "불빛 7개를 한 장씩 모아 보세요",
      "Collect one shot of each light",
      "7つの光を1枚ずつ集めよう",
    ),
    lesson: t(...lessons[show.lesson]),
    viewLabel: t("카메라별 시야", "View by camera", "各カメラの視界"),
    ledLegend: t(
      "A 무료 · B, C 촬영 AI",
      "A is free · B and C sell shots",
      "Aは無料 · BとCは撮影AI",
    ),
    again: t("처음부터", "Restart", "最初から"),
    budget: t("모의 예산", "Test budget", "模擬予算"),
    heightTitle: t("조명 높이", "Light height", "光の高さ"),
    controls: t("조작법", "Controls", "操作方法"),
    proof: t("거래 기록", "View log", "取引記録"),
    revise: t("주문 다시 하기", "New order", "注文し直す"),
    photo: t("내 앨범 보기", "My album", "アルバム"),
    nextTown: t("다음 도시 →", "Next city →", "次の街へ →"),
    citiesTitle: t("빛 축제 여행", "Tour the lights", "光の旅"),
    sourceTitle: t(
      "지형 자료와 실험 조건",
      "Terrain data and assumptions",
      "地形データと実験条件",
    ),
    sourceSite: `${h} · ${site.xy[1].toFixed(5)}°, ${site.xy[0].toFixed(5)}° · ${t("표본 고도", "Sample elevations", "標高の範囲")} ${asMeter(site.lo)} – ${asMeter(site.hi)}`,
    sourceStory: t(
      "도시 중심부를 기준으로 9.6 km × 9.6 km를 잘라 냈습니다. 공개 고도 자료 위에 가상의 조명 7개와 카메라 3대를 배치했습니다. 축제와 촬영 장소는 모두 가상으로 설정했습니다.",
      "Each 9.6 km × 9.6 km square is centred on a city reference point. We placed seven fictional lights and three cameras on public elevation data. This is an invented event.",
      "都市の基準点を中心に9.6 km四方を切り出しました。公開標高データに7つの光と3台のカメラを置いた架空の催しです。",
    ),
    sourceGrid: t(
      "Mapzen 고도 타일을 100 m 간격으로 다시 나눠 1 m 단위로 반올림했습니다. 97 × 97개 지점 사이를 삼각형으로 잇습니다. 바닷가의 낮은 지대를 파랗게 칠한 건 참고용입니다. 지형을 높여 보더라도 계산에는 원래 값을 씁니다.",
      "Mapzen heights are resampled at 100 m spacing and rounded to metres. Triangles join 97 × 97 points. Blue indicates very low coastal elevations, not verified water. The calculation always uses unscaled heights.",
      "Mapzenの標高タイルを100 m間隔で取り直し、1 m単位に丸めました。97 × 97点を三角形で結びます。青は海辺の低い地形の目安です。地形の強調時も元の値で計算します。",
    ),
    sourceLens: t(
      "카메라는 지면에서 4 m 위에 있습니다. 조명과 카메라를 잇는 직선이 지형에 닿으면 가려진 것으로 봅니다. 건물, 나무, 대기, 지구 곡률은 반영하지 않았습니다. 지도와 3D 모형의 아이콘 크기는 실제 비율과 다릅니다.",
      "The lens sits 4 m above the surface. Any contact between the sight line and terrain blocks the light. Buildings, trees, weather and Earth curvature are omitted. Map and model symbols are enlarged.",
      "レンズは地表から4 m。光とカメラを結ぶ直線が地形に触れると見えません。建物、木、天候、地球の曲率は考慮しません。地図と模型の記号は拡大表示です。",
    ),
    sourceOrder: t(
      "B는 0.120, C는 0.180 MOC에 보이는 번호를 한 묶음으로 팝니다. 새 번호가 하나도 없는 묶음은 주문하지 않습니다. 번호 목록과 지형, 위치, 높이를 대조한 뒤 모의 지급합니다. 앨범 그림은 이 기록을 바탕으로 기기에서 그립니다.",
      "B charges 0.120 MOC and C charges 0.180 MOC for their full sets. Every paid set must add a unique light. A matching record of the light numbers, terrain, position and height releases the simulated payment. Your device renders the illustrations from these records.",
      "Bは0.120 MOC、Cは0.180 MOCで、見える番号を一括販売します。新しい光が増えないセットは注文しません。番号、地形、位置、高さの記録を照合し、模擬決済します。アルバムは記録をもとに端末で描画します。",
    ),
    disclaimer: t(
      "공개 지형 위의 가상 실험 · 실제 촬영이나 송금은 없습니다.",
      "Public elevation data · simulated views and payments only.",
      "公開地形データを使った架空の撮影・決済です。",
    ),
    exportRange: t("높이별 비교 CSV", "Height sweep CSV", "高さ比較 CSV"),
    exportProfile: t("단면 CSV", "Profile CSV", "断面 CSV"),
    helpTitle: t(
      "어디에서 무엇을 볼 수 있을까요?",
      "What can you see from here?",
      "ここから何が見える？",
    ),
    helpText: t(
      "마우스나 손가락으로 돌리고 두 손가락이나 휠로 확대합니다. 3D 화면에 초점을 맞추고 방향키로 회전하거나 0으로 돌아갈 수 있습니다. 카메라 A는 조명 및 다른 카메라와 650m 이상 떨어진 완만한 곳에만 놓을 수 있습니다.",
      "Drag to orbit. Pinch or scroll to zoom. In 3D, focus the view, use arrow keys to rotate and 0 to reset. Camera A needs gentle terrain at least 650 m from lights and other cameras.",
      "ドラッグで回転、ピンチかホイールでズーム。3D画面にフォーカスして矢印キーで回転し、0で戻します。Aは光や他のカメラから650 m以上離れた緩やかな場所に置きます。",
    ),
    restoreA: t("A를 원위치로", "Restore A", "Aを元に戻す"),
    ledgerTitle: t(
      "촬영 AI별 거래 기록",
      "Camera order history",
      "撮影AI別の取引記録",
    ),
    ledgerInfo: t(
      "현재 실험의 모든 거래를 다시 계산해 저장한 파일과 대조할 수 있습니다. 파일은 이 기기에만 남습니다.",
      "Replay this order locally to check a saved file. Files stay on this device.",
      "同じ注文を再計算し、保存したファイルと照合します。ファイルは端末内で処理します。",
    ),
    download: t("기록 저장", "Save JSON", "記録を保存"),
    openAudit: t("저장본 대조", "Check file", "照合する"),
    printTitle: h + " · " + t("빛 축제 앨범", "Festival album", "光のアルバム"),
    printCredit: "Mapzen Terrain Tiles · USGS · NOAA",
    printSave: t("그림 저장", "Save PNG", "画像を保存"),
    tryShape: t("3D 다시 시도", "Retry 3D", "3Dを再試行"),
  };
  for (const [id, value] of Object.entries(texts)) put(id, value);
  const close = t("닫기", "Close", "閉じる");
  const labels = {
    route: t("도시 선택", "Select city", "都市を選択"),
    prev: t("이전 도시", "Previous city", "前の街"),
    next: t("다음 도시", "Next city", "次の街"),
    switch: t("보는 방법", "View", "表示切替"),
    landscape: t(
      "도시 지형과 카메라 시야",
      "Terrain and camera views",
      "地形とカメラの視界",
    ),
    flatMap: t(
      "위에서 본 지형과 시야",
      "Terrain and sight line from above",
      "上から見た地形と視線",
    ),
    lens: t("촬영 위치", "Vantage point", "撮影位置"),
    beams: t("조명 번호", "Light number", "光の番号"),
    zoomIn: t("확대", "Zoom in", "拡大"),
    zoomOut: t("축소", "Zoom out", "縮小"),
    homeView: t("처음 시점", "Reset view", "初期視点"),
    overview: t("지형 전체 보기", "Fit whole terrain", "地形全体"),
    exitHelp: close,
    exitBill: close,
    exitPrint: close,
    regionsList: t("여행 지역", "Tour regions", "地域を選ぶ"),
  };
  for (const [id, value] of Object.entries(labels)) announce(id, value);
  const steps = [
    t(
      "A, B, C를 누르면 그 자리에서 보이는 번호가 바뀝니다. 노란 불빛은 보이고, 주황색 불빛은 지형에 가립니다.",
      "Choose A, B or C. Gold lights are visible and orange ones are behind terrain.",
      "A・B・Cを切り替えます。黄色は見える光、オレンジは地形で隠れる光です。",
    ),
    t(
      "번호를 선택해 시선을 따라가세요. 빨간 고리에서 시야가 막힙니다. 단면도에서 높이를 바꿔 보세요.",
      "Select a light to trace its line of sight. A red ring marks the first obstruction. Adjust the height in the side view.",
      "番号を選ぶと視線を追えます。赤い輪は最初に遮られる場所。断面で高さを調節します。",
    ),
    t(
      "무료 사진과 합쳐 몇 개가 모일지 비교하세요. 주문 뒤 한 장을 빼고 받으면 모의 지급이 어떻게 달라질까요?",
      "Add a set to your free photos. After ordering, ask for one shot to be left out. How does that change the payment?",
      "手持ちと組み合わせて比べましょう。注文後、1枚足りないと支払額はどう変わるでしょう。",
    ),
    t(
      "높이와 위치, 예산을 바꾸면 주문이 처음부터 시작됩니다. 앨범에는 무료 사진과 지급이 끝난 묶음만 들어갑니다.",
      "Changing the height, position or budget starts a new order. Your album contains free shots and paid sets only.",
      "高さ、位置、予算を変えると注文はリセットされます。アルバムには無料と支払い済みの写真だけが入ります。",
    ),
  ];
  $("steps").innerHTML = steps.map((v) => "<li>" + v + "</li>").join("");
}
