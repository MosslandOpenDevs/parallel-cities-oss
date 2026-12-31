// Reference points · Natural Earth 1:10m populated places. See TRANSFERS.md.
export const stations = {
  belfast: {"id":"belfast","code":"GB","region":1,"ko":"벨파스트","en":"Belfast","ja":"ベルファスト","xy":[-5.96,54.6],"provider":"ODI Belfast","terms":"odbl"},
  detroit: {"id":"detroit","code":"US","region":2,"ko":"디트로이트","en":"Detroit","ja":"デトロイト","xy":[-83.082,42.3319],"provider":"Detroit Department of Transportation","terms":"cc0"},
  canberra: {"id":"canberra","code":"AU","region":5,"ko":"캔버라","en":"Canberra","ja":"キャンベラ","xy":[149.129,-35.283],"provider":"ACT Government, Transport Canberra and City Services • Transport for New South Wales","terms":"by"},
  venice: {"id":"venice","code":"IT","region":1,"ko":"베네치아","en":"Venice","ja":"ベネチア","xy":[12.335,45.4387],"provider":"ACTV SpA","terms":"it"},
  kuopio: {"id":"kuopio","code":"FI","region":1,"ko":"쿠오피오","en":"Kuopio","ja":"クオピオ","xy":[27.6949,62.8943],"provider":"City of Kuopio • Kuopion kaupunki","terms":"by"},
  dublin: {"id":"dublin","code":"IE","region":1,"ko":"더블린","en":"Dublin","ja":"ダブリン","xy":[-6.2509,53.335],"provider":"Transport For Ireland","terms":"by"},
  adelaide: {"id":"adelaide","code":"AU","region":5,"ko":"애들레이드","en":"Adelaide","ja":"アデレード","xy":[138.5981,-34.933],"provider":"Department of Planning, Transport and Infrastructure • South Australia","terms":"by"},
  grenoble: {"id":"grenoble","code":"FR","region":1,"ko":"그르노블","en":"Grenoble","ja":"グルノーブル","xy":[5.72,45.1804],"provider":"MétroMobilité • Grenoble","terms":"odbl"},
  luxembourg: {"id":"luxembourg","code":"LU","region":1,"ko":"룩셈부르크","en":"Luxembourg","ja":"ルクセンブルク","xy":[6.13,49.6117],"provider":"OpenOV Luxembourg","terms":"cc0"},
  prague: {"id":"prague","code":"CZ","region":1,"ko":"프라하","en":"Prague","ja":"プラハ","xy":[14.464,50.0853],"provider":"Institut plánování a rozvoje / DPP • Prague","terms":"cc0"},
  winnipeg: {"id":"winnipeg","code":"CA","region":2,"ko":"위니펙","en":"Winnipeg","ja":"ウィニペグ","xy":[-97.166,49.883],"provider":"Winnipeg Transit","terms":"pddl"},
  bordeaux: {"id":"bordeaux","code":"FR","region":1,"ko":"보르도","en":"Bordeaux","ja":"ボルドー","xy":[-0.597,44.852],"provider":"Bordeaux Métropole","terms":"odbl"},
  nantes: {"id":"nantes","code":"FR","region":1,"ko":"낭트","en":"Nantes","ja":"ナント","xy":[-1.59,47.2104],"provider":"Nantes Métropole","terms":"odbl"},
  rennes: {"id":"rennes","code":"FR","region":1,"ko":"렌","en":"Rennes","ja":"レンヌ","xy":[-1.67,48.1],"provider":"Keolis Rennes","terms":"odbl"},
  palermo: {"id":"palermo","code":"IT","region":1,"ko":"팔레르모","en":"Palermo","ja":"パレルモ","xy":[13.3481,38.127],"provider":"Comune di Palermo, Area della Partecipazione, Decentramento, Servizi al Cittadino e Mobilità","terms":"by"},
  turku: {"id":"turku","code":"FI","region":1,"ko":"투르쿠","en":"Turku","ja":"トゥルク","xy":[22.255,60.4539],"provider":"Turun kaupungin joukkoliikennetoimisto","terms":"by"},
};

// First scenario in each archive. Verified against transfer-model.js.
export const morning = {
  belfast: [3, 28],
  detroit: [3, 20],
  canberra: [3, 22],
  venice: [3, 15],
  kuopio: [3, 30],
  dublin: [3, 25],
  adelaide: [3, 32],
  grenoble: [3, 21],
  luxembourg: [3, 15],
  prague: [3, 18],
  winnipeg: [3, 22],
  bordeaux: [3, 30],
  nantes: [3, 16],
  rennes: [3, 23],
  palermo: [5, 35],
  turku: [4, 20],
};
