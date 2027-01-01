// Shared by the preview server and the static site build.
export function webAsset(file) {
  return (
    /^assets\/festival-(?:algiers|antananarivo|asmara|baguio|bamenda|bandung|cochabamba|cusco|dalat|durban|freetown|kandy|keelung|laserena|loja|luangprabang|mandeville|maseru|matagalpa|mbeya|medellin|mindelo|nagasaki|paro|pokhara|quetzaltenango|sansalvador|shimla|tangier|tegucigalpa)\.jpg$/.test(
      file,
    ) ||
    /^assets\/clock-(?:almaty|ankara|apia|caracas|casablanca|chattogram|colombo|dili|georgetown|honolulu|juba|kabul|lapaz|male|nuuk|pagopago|papeete|phoenix|portauprince|portlouis|puntaarenas|riobranco|saotome|stjohns|tarawa|thimphu|tijuana|ulaanbaatar|windhoek|yangon)\.jpg$/.test(
      file,
    ) ||
    /^assets\/observatory-(?:aarhus|athens|barcelona|bilbao|bratislava|brno|brussels|bucharest|budapest|cork|geneva|graz|hamburg|krakow|ljubljana|luxembourg|marseille|milan|nicosia|porto|reykjavik|riga|rotterdam|sofia|stavanger|stockholm|tallinn|tampere|vilnius|zagreb)\.jpg$/.test(
      file,
    ) ||
    /^assets\/(?:trail|clue)-(?:alexandria|brisbane|budapest|cartagena|chicago|cuenca|doha|dunedin|edinburgh|johannesburg|kualalumpur|kyoto|madrid|marrakesh|newdelhi|perth|quebec|saigon|salvador|samarkand|sanfrancisco|valparaiso|vienna|washington)\.jpg$/.test(
      file,
    ) ||
    /^assets\/plaza-(?:amsterdam|auckland|bangkok|berlin|bogota|buenosaires|cairo|capetown|dubai|dublin|hongkong|istanbul|jakarta|lagos|lima|london|losangeles|melbourne|mexico|mumbai|nairobi|newyork|osaka|paris|rio|rome|santiago|saopaulo|seattle|singapore|sydney|taipei|tokyo|toronto|vancouver|zurich)\.jpg$/.test(
      file,
    ) ||
    /^assets\/transfer-(?:adelaide|belfast|bordeaux|canberra|detroit|dublin|grenoble|kuopio|luxembourg|nantes|palermo|prague|rennes|turku|venice|winnipeg)\.jpg$/.test(
      file,
    ) ||
    /^assets\/library-(?:kathmandu|dhaka|hanoi|phnompenh|manila|singapore|lisbon|tallinn|warsaw|prague|copenhagen|reykjavik|kingston|sanjose|panama|havana|guatemala|santodomingo|montevideo|asuncion|quito|bogota|guayaquil|paramaribo|kigali|kampala|accra|dakar|tunis|amman|suva|portmoresby|portvila|wellington|auckland|christchurch)\.jpg$/.test(
      file,
    ) ||
    /^assets\/bike-(?:oslo|helsinki|bergen|trondheim|montreal|toronto|taipei|buenosaires)\.jpg$/.test(
      file,
    ) ||
    /^assets\/budget-(?:newyork|paris|helsinki)\.jpg$/.test(file) ||
    file === "sdk/moc-spend/index.js" ||
    /^assets\/moc\/(436535|45434|437853)\.jpg$/.test(file) ||
    file === "why.webp" ||
    file === "docs/city-discover.jpg" ||
    /^assets\/stories\/(?:counts|streets|cart|water|solar|courier|cinema)-[a-z]+-[01]\.jpg$/.test(
      file,
    )
  );
}
