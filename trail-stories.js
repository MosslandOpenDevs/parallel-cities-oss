// Original clues and short notes. The source for each card is shown
// alongside its answer. The models are illustrative and built locally.
export const cards = {
  kyoto: {
    place: 1,
    prompt: {
      ko: "물줄기가 세 갈래로 갈라지는 폭포, 어느 절에 있을까요?",
      en: "Which temple has a waterfall that splits into three streams?",
      ja: "滝の水が三筋に分かれて流れ落ちるお寺はどこ？",
    },
    note: {
      ko: "긴 국자로 세 줄기 중 하나를 받아 마셔요. ‘맑은 물의 절’이라는 이름도 이 오토와 폭포에서 왔습니다.",
      en: "The temple takes its name from the clear water of Otowa Falls. Visitors use ladles to catch water from one of the three streams.",
      ja: "寺の名の由来は音羽の瀧の清らかな水。三筋に分かれて落ちる水を柄杓で受けます。",
    },
    source: "Kiyomizu-dera",
    url: "https://www.kiyomizudera.or.jp/en/visit/",
  },
  doha: {
    place: 2,
    prompt: {
      ko: "사막에서 발견한 장미 모양의 결정을 본뜬 건물은?",
      en: "Which building takes its shape from a desert rose crystal?",
      ja: "砂漠で生まれる結晶を建物の形にしたのはどこ？",
    },
    note: {
      ko: "건축가 장 누벨이 주목한 건 ‘사막의 장미’라는 광물이에요. 꽃잎처럼 겹친 원반들이 옛 궁전을 둘러싸고 있습니다.",
      en: "Jean Nouvel drew on the desert rose, a crystal formation found in Qatar. The museum wraps around an older palace.",
      ja: "建築家ジャン・ヌーヴェルが着想を得たのは、カタールにできるバラ形の結晶。建物はかつての宮殿を囲んでいます。",
    },
    source: "National Museum of Qatar",
    url: "https://nmoq.org.qa/en/about-us/architecture/",
  },
  saigon: {
    place: 1,
    prompt: {
      ko: "돌로 대나무 무늬를 내서 햇빛을 가린 건물은?",
      en: "Which building has a stone screen shaped like bamboo?",
      ja: "石でできた竹が日差しを和らげる建物はどれ？",
    },
    note: {
      ko: "2층을 둘러싼 석재 가림막에는 대나무 마디를 본뜬 무늬가 있어요. 그 사이로 자연광이 들어옵니다.",
      en: "Screens around the second floor echo the joints of a bamboo stem. Gaps in the stone let daylight through.",
      ja: "2階を囲む石のスクリーンは竹の節をかたどったもの。石のすき間から自然の光が入ります。",
    },
    source: "Independence Palace",
    url: "https://dinhdoclap.gov.vn/en/the-independence-palace-national-historic-site/",
  },
  samarkand: {
    place: 1,
    prompt: {
      ko: "파란 돔 안에 돔이 하나 더 숨어 있는 곳은 어디일까요?",
      en: "Which blue dome hides another dome inside it?",
      ja: "青いドームの内側にもう一つのドームがあるのはどこ？",
    },
    note: {
      ko: "밖에서 보는 돔과 안에서 올려다보는 천장이 달라요. 두 겹의 돔 사이에는 바깥 지붕을 받치는 구조가 숨어 있습니다.",
      en: "The dome overhead inside is different from the one you see from the street. Supports between the two shells help carry the outer dome.",
      ja: "外から見える屋根と、中で見上げる天井は別のドームです。二つの間に外側を支える構造が隠れています。",
    },
    source: "Archnet",
    url: "https://next.archnet.org/sites/2127",
  },
  edinburgh: {
    place: 1,
    prompt: {
      ko: "항구에 오후 한 시를 알리던 대포는 어디에 있을까요?",
      en: "Where did the one o’clock gun give sailors a time check?",
      ja: "午後1時を船に知らせるために大砲を鳴らしたのはどこ？",
    },
    note: {
      ko: "1861년부터 성에서 시각을 알리는 대포를 쐈어요. 항구까지는 소리가 닿는 데 약 10초가 걸렸습니다.",
      en: "The first time signal from the castle gun came in 1861. The sound took about ten seconds to reach the ports of Leith and Newhaven.",
      ja: "城の時報の大砲が初めて鳴ったのは1861年。リースやニューヘイブンの港に音が届くまで約10秒かかりました。",
    },
    source: "Edinburgh Castle",
    url: "https://blog.edinburghcastle.scot/the-origins-of-the-one-oclock-gun/",
  },
  newdelhi: {
    place: 5,
    prompt: {
      ko: "건물처럼 큰 기구로 하늘을 관측한 곳은 어디일까요?",
      en: "Where did people build giant instruments to measure the sky?",
      ja: "空を測るために巨大な観測器を造ったのはどこ？",
    },
    note: {
      ko: "자이 싱은 작은 관측기구로는 정밀하게 재기 어렵다고 봤어요. 그래서 기구 자체를 건물만큼 크게 만들었습니다.",
      en: "Jai Singh wanted finer readings than small instruments could give. He built a collection of instruments on an architectural scale.",
      ja: "ジャイ・シンは小さな観測器では精度に限界があると考えました。そこで建物ほどの大きさの観測器を造りました。",
    },
    source: "Delhi Tourism",
    url: "https://www.delhitourism.gov.in/tourist_place/jantar_mantar.html",
  },
  sanfrancisco: {
    place: 2,
    prompt: {
      ko: "배로 도심에 들어오는 승객들을 맞던 시계탑은?",
      en: "Which clock tower greeted people arriving by boat?",
      ja: "船で着いた人を出迎えていた時計塔はどこ？",
    },
    note: {
      ko: "큰 다리가 놓이기 전에는 많은 사람이 배로 도심에 들어왔어요. 선착장의 시계탑은 마켓 스트리트 끝에 서 있습니다.",
      en: "Before the bay bridges opened, many travellers reached the city by ferry. The terminal’s clock tower stands at the foot of Market Street.",
      ja: "湾に橋が架かる前、多くの人がフェリーで街に入りました。船着き場の時計塔はマーケット通りの突き当たりにあります。",
    },
    source: "Ferry Building Marketplace",
    url: "https://www.ferrybuildingmarketplace.com/about/",
  },
  dunedin: {
    place: 1,
    prompt: {
      ko: "승강장으로 가는 길에 발밑에도 기차가 보여요. 어디일까요?",
      en: "Where do you cross a mosaic floor to catch a train?",
      ja: "列車に乗る前にモザイクの床を歩くのはどこ？",
    },
    note: {
      ko: "역에 들어서면 발밑을 보세요. 작은 타일을 이어 붙인 모자이크 바닥에 기관차 한 대가 숨어 있어요.",
      en: "Look down as you enter the station. A locomotive is set into the mosaic floor of the foyer.",
      ja: "駅に入ったら足元にも注目。ホールのモザイクの床に機関車が描かれています。",
    },
    source: "Heritage New Zealand",
    url: "https://www.heritage.org.nz/list-details/59/Dunedin-Railway-Station-Platform-Gates",
  },
  madrid: {
    place: 3,
    prompt: {
      ko: "자연사 박물관으로 설계했다가 미술관으로 문을 연 곳은?",
      en: "Which building was designed for natural history but opened as an art gallery?",
      ja: "自然史の標本を収めるはずが、絵画を飾ることになったのはどこ？",
    },
    note: {
      ko: "후안 데 비야누에바는 자연사 수집품을 위한 건물을 설계했어요. 1819년 문을 열 때는 왕립 회화관이 됐습니다.",
      en: "Juan de Villanueva designed the building for a natural history collection. In 1819 it opened as a royal museum of paintings.",
      ja: "フアン・デ・ビリャヌエバが自然史の収蔵品のために設計した建物は、1819年に王立絵画館として開館しました。",
    },
    source: "La Moncloa",
    url: "https://www.lamoncloa.gob.es/lang/en/gobierno/news/paginas/2018/20180911prado.aspx",
  },
  vienna: {
    place: 3,
    prompt: {
      ko: "계단을 오르며 클림트의 그림을 볼 수 있는 곳은 어디일까요?",
      en: "Where can you see paintings by Klimt on your way upstairs?",
      ja: "階段を上りながらクリムトの絵を見られるのはどこ？",
    },
    note: {
      ko: "전시실에 닿기 전부터 작품을 만날 수 있어요. 대계단 위쪽 벽에는 젊은 구스타프 클림트가 그린 그림이 있습니다.",
      en: "Art greets you before the galleries. Paintings by a young Gustav Klimt decorate the walls high above the main staircase.",
      ja: "展示室に着く前から作品に出会えます。大階段の上の壁を飾るのは若きグスタフ・クリムトの絵です。",
    },
    source: "Kunsthistorisches Museum Wien",
    url: "https://artsandculture.google.com/asset/florence-of-the-cinquecento-and-quattrocento-gustav-klimt/gwFXjEbi38z61A?hl=en",
  },
  chicago: {
    place: 2,
    prompt: {
      ko: "도서관으로 쓰던 건물에 색유리 돔이 두 개나 있는 곳은 어디일까요?",
      en: "Which former library has two stained-glass domes?",
      ja: "図書館だった建物にステンドグラスのドームが二つ。ここはどこ？",
    },
    note: {
      ko: "옛 시립도서관이 지금은 문화센터가 됐어요. 두 돔 아래로 모자이크와 대리석 장식이 이어집니다.",
      en: "The former public library is now a cultural center. The two glass domes share the interior with mosaics and marble.",
      ja: "かつての市立図書館は今の文化センター。二つのガラスドームの下にはモザイクや大理石の装飾が広がります。",
    },
    source: "Chicago Architecture Center",
    url: "https://www.architecture.org/online-resources/buildings-of-chicago/chicago-cultural-center",
  },
  valparaiso: {
    place: 1,
    prompt: {
      ko: "시인 네루다가 완공 전에 친구들과 함께 사들인 집은?",
      en: "Which house did poet Pablo Neruda and his friends buy before it was finished?",
      ja: "詩人が友人たちと買った建築途中の家はどれ？",
    },
    note: {
      ko: "파블로 네루다는 1959년 친구 두 명과 함께 아직 다 짓지 않은 집을 샀어요. 그 집이 라 세바스티아나입니다.",
      en: "In 1959 Pablo Neruda and two friends bought an unfinished house. It became La Sebastiana.",
      ja: "1959年、詩人パブロ・ネルーダは二人の友人と建築途中の家を購入しました。それがラ・セバスティアナです。",
    },
    source: "Fundación Pablo Neruda",
    url: "https://cultura.fundacionneruda.org/2020/10/neruda-y-valparaiso-1959-a-1973/",
  },
  quebec: {
    place: 1,
    prompt: {
      ko: "위에서 보면 별처럼 보이는 요새는 어디일까요?",
      en: "Which fortress looks like a star from above?",
      ja: "上から見ると星の形に見える要塞はどれ？",
    },
    note: {
      ko: "다섯 개의 보루가 바깥으로 뻗어 별 모양을 이뤄요. 요새가 있는 카프디아망은 퀘벡시에서 가장 높은 언덕입니다.",
      en: "Five bastions give the stone fortress its star shape. Its site on Cap Diamant is the highest natural point in the city.",
      ja: "五つの稜堡が外に張り出し、石の要塞が星の形に。カップ・ディアマンは市内で最も標高の高い自然の地形です。",
    },
    source: "La Citadelle de Québec",
    url: "https://www.lacitadelle.qc.ca/en/the-fortress",
  },
  cartagena: {
    place: 1,
    prompt: {
      ko: "언덕 위 요새의 두꺼운 벽 뒤로 터널이 이어져요. 어디일까요?",
      en: "Where do tunnels run inside a hillside fortress?",
      ja: "丘の分厚い城壁の中にトンネルが通っているのはどこ？",
    },
    note: {
      ko: "도시를 지키기 위해 언덕에 요새를 세웠어요. 바깥에서 성벽만 볼 때는 안쪽에 터널이 이어져 있다는 걸 알기 어렵습니다.",
      en: "A fortress on a hill defended the city. A network of tunnels runs inside the structure, hidden from view behind the walls.",
      ja: "街を守るため丘の上に築かれた要塞。その厚い壁の内側には、外からは見えないトンネルが通っています。",
    },
    source: "Colombia Travel",
    url: "https://colombia.travel/es/cartagena/el-castillo-de-san-felipe",
  },
  alexandria: {
    place: 1,
    prompt: {
      ko: "고대 등대가 무너진 자리에 세운 건물은 어디일까요?",
      en: "What was built on the ruins of an ancient lighthouse?",
      ja: "古代の灯台の跡に建てられたのはどれ？",
    },
    note: {
      ko: "알렉산드리아 등대가 있던 자리에 15세기 후반 석회암으로 요새를 쌓았어요. 같은 해안이 배의 길잡이에서 방어 거점으로 바뀌었습니다.",
      en: "A limestone fortress rose over the remains of the Lighthouse of Alexandria in the late 1400s. The same headland went from guiding ships to defending the coast.",
      ja: "アレクサンドリアの灯台跡に、15世紀後半、石灰岩の要塞が築かれました。船を導いた場所が海岸を守る拠点に変わりました。",
    },
    source: "Ministry of Tourism and Antiquities",
    url: "https://egymonuments.gov.eg/en/monuments/qaitbay-fort/",
  },
  cuenca: {
    place: 2,
    prompt: {
      ko: "잉카의 행정 중심지였던 땅을 품은 박물관은 어디일까요?",
      en: "Which museum stands at the site of an Inca administrative centre?",
      ja: "インカの行政拠点だった土地にある博物館はどこ？",
    },
    note: {
      ko: "박물관 뒤편에는 잉카 시대의 유적이 남아 있어요. 과거 이곳은 행정 업무를 보던 중요한 거점이었습니다.",
      en: "The archaeological remains at Pumapungo tell a story beyond the museum galleries. This was an important administrative centre under the Inca.",
      ja: "プマプンゴでは博物館の外にも遺跡が残っています。インカの時代には行政を担う重要な拠点でした。",
    },
    source: "Museo Pumapungo",
    url: "https://pumapungo.gob.ec/",
  },
  kualalumpur: {
    place: 1,
    prompt: {
      ko: "신선한 식재료를 팔던 곳이 공예품 시장이 됐어요. 어디일까요?",
      en: "Where did a wet market become a home for arts and crafts?",
      ja: "生鮮食品の市場が工芸品の集まる場所に。ここはどこ？",
    },
    note: {
      ko: "1888년 문을 연 재래시장이 출발점이었어요. 지금은 말레이시아의 예술과 공예를 만나는 곳입니다.",
      en: "This market began in 1888 as a place to buy fresh food. Today its shops showcase Malaysian art and crafts.",
      ja: "1888年に生鮮市場として始まりました。今はマレーシアの美術や工芸に触れられる場所です。",
    },
    source: "Central Market Kuala Lumpur",
    url: "https://centralmarket.com.my/about/",
  },
  salvador: {
    place: 1,
    prompt: {
      ko: "세관 건물에 상인들이 들어선 곳은 어디일까요?",
      en: "Which market moved into a former customs house?",
      ja: "かつての税関に店が並ぶ市場はどれ？",
    },
    note: {
      ko: "항구의 세관 건물은 1861년에 지어졌어요. 지금은 메르카두 모델루 시장이 이 건물을 쓰고 있습니다.",
      en: "The old customs house dates to 1861. Today the same building houses the stalls of Mercado Modelo.",
      ja: "港の税関の建物は1861年に建てられました。今はその中にメルカド・モデロの店が並びます。",
    },
    source: "Salvador da Bahia",
    url: "https://www.salvadordabahia.com/experiencias/mercado-modelo/",
  },
  perth: {
    place: 3,
    prompt: {
      ko: "무게가 1톤인 금화는 어디에서 볼 수 있을까요?",
      en: "Where can you see a gold coin that weighs a tonne?",
      ja: "重さ1トンの金貨が見られるのはどこ？",
    },
    note: {
      ko: "2011년 호주의 캥거루 금화 시리즈를 알리기 위해 특별히 만든 금화예요. 무게만 1,000kg에 달합니다.",
      en: "This coin was cast in 2011 to showcase the Australian Kangaroo series. It weighs 1,000 kilograms.",
      ja: "2011年、オーストラリアのカンガルー金貨シリーズを紹介するために造られました。重さはなんと1,000キロです。",
    },
    source: "The Perth Mint",
    url: "https://www.perthmint.com/visit/attractions/one-tonne-gold-coin/",
  },
  brisbane: {
    place: 5,
    prompt: {
      ko: "엑스포가 끝난 뒤 강변 공원으로 바뀐 곳은 어디일까요?",
      en: "Where did a world expo leave a riverside park?",
      ja: "万博の跡地が川沿いの公園になったのはどこ？",
    },
    note: {
      ko: "1988년 세계박람회 때 여섯 달 동안 약 1,800만 명이 이곳을 찾았어요. 오늘날에는 강을 따라 공원이 이어집니다.",
      en: "World Expo 88 drew about 18 million visits to this part of the river in six months. Parklands now occupy the site.",
      ja: "1988年の万博では半年で延べ約1,800万人が訪れました。今はその跡地に川沿いの公園が広がります。",
    },
    source: "Visit Brisbane",
    url: "https://visit.brisbane.qld.au/places-to-go/inner-city/south-bank/about-south-bank",
  },
  budapest: {
    place: 1,
    prompt: {
      ko: "돔 높이도 96m, 중앙 계단도 96개인 곳은 어디일까요?",
      en: "Where does a 96-metre dome meet a staircase with 96 steps?",
      ja: "ドームの高さは96メートル、大階段も96段。どこでしょう？",
    },
    note: {
      ko: "중앙 계단을 끝까지 오르면 96번째 단에 닿아요. 건물의 가장 높은 돔도 지상에서 96m입니다.",
      en: "Count the steps of the grand staircase and you get 96. Measure up to the top of the dome and you get the same number in metres.",
      ja: "大階段を数えると96段。ドームの頂点までの高さをメートルで測ると、同じ数字になります。",
    },
    source: "Visit Hungary",
    url: "https://visithungary.com/en/magazine/a-riverside-rendezvous-with-hungarian-history-the-parliament-interesting-facts-and-experiences.html",
  },
  washington: {
    place: 1,
    prompt: {
      ko: "미국의 주를 하나씩 나타내는 기둥 36개는 어디에 있을까요?",
      en: "Where do 36 columns stand for 36 states?",
      ja: "36本の柱が36の州を表しているのはどこ？",
    },
    note: {
      ko: "링컨이 세상을 떠났을 때 미국에는 36개 주가 있었어요. 기념관 둘레의 기둥 수에 그 시점을 담았습니다.",
      en: "There were 36 states in the Union when Abraham Lincoln died. The number of columns around his memorial records that moment.",
      ja: "リンカーンが亡くなった当時、アメリカには36の州がありました。記念堂を囲む柱の数はそれにちなんでいます。",
    },
    source: "National Park Service",
    url: "https://www.nps.gov/places/000/lincoln-memorial.htm",
  },
  johannesburg: {
    place: 3,
    prompt: {
      ko: "감옥에서 나온 벽돌로 헌법재판소를 지은 곳은 어디일까요?",
      en: "Where did bricks from a prison become part of a court?",
      ja: "刑務所のれんがが裁判所に使われたのはどこ？",
    },
    note: {
      ko: "재판을 기다리는 사람들이 갇혀 있던 건물이었어요. 건물을 허문 뒤 그 벽돌로 남아프리카공화국 헌법재판소의 일부를 지었습니다.",
      en: "Bricks from the former Awaiting Trial Block were reused in the construction of South Africa’s Constitutional Court.",
      ja: "かつて裁判を待つ人たちが収容された棟のれんがが、南アフリカの憲法裁判所の建設に再利用されました。",
    },
    source: "Constitution Hill",
    url: "https://www.constitutionhill.org.za/sites/site-awaiting-trial-block",
  },
  marrakesh: {
    place: 3,
    prompt: {
      ko: "궁전의 벽은 허물어졌지만 안뜰에 연못과 오렌지나무가 남은 곳은 어디일까요?",
      en: "Which palace ruins have pools and orange trees in the courtyard?",
      ja: "宮殿の跡に池とオレンジの木が残っているのはどこ？",
    },
    note: {
      ko: "안뜰에 남은 연못과 오렌지나무를 따라가 보세요. 궁전이 온전히 남아 있던 시절의 정원 모양을 짐작할 수 있어요.",
      en: "Look between the surviving walls. Sunken pools and orange trees still trace the layout of the palace gardens.",
      ja: "壁が残る中庭には掘り下げた池とオレンジの木。宮殿の庭がどんな配置だったか、今もたどれます。",
    },
    source: "Visit Marrakech",
    url: "https://www.visitmarrakech.com/en/places/el-badii-palace",
  },
};
