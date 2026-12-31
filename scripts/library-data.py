#!/usr/bin/env python3
"""Extract local WorldPop windows for the mobile library study.

With pyshp and rasterio installed, use a cache outside the checkout.
The database and source notes are separate from application code.
"""
from pathlib import Path
import argparse
import csv
import hashlib
import io
import json
import subprocess
import tempfile

import rasterio
from rasterio.windows import Window
import shapefile

ROOT = Path(__file__).resolve().parent.parent
PLACES = "https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_populated_places_simple.zip"
GRIDS = "https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj"
WIDTH = 21
YEARS = [2000, 2005, 2010, 2015, 2020]
TARGETS = """region,iso3,city,id,ko,en,ja,code
0,NPL,Kathmandu,kathmandu,카트만두,Kathmandu,カトマンズ,NP
0,BGD,Dhaka,dhaka,다카,Dhaka,ダッカ,BD
0,VNM,Hanoi,hanoi,하노이,Hanoi,ハノイ,VN
0,KHM,Phnom Penh,phnompenh,프놈펜,Phnom Penh,プノンペン,KH
0,PHL,Manila,manila,마닐라,Manila,マニラ,PH
0,SGP,Singapore,singapore,싱가포르,Singapore,シンガポール,SG
1,PRT,Lisbon,lisbon,리스본,Lisbon,リスボン,PT
1,EST,Tallinn,tallinn,탈린,Tallinn,タリン,EE
1,POL,Warsaw,warsaw,바르샤바,Warsaw,ワルシャワ,PL
1,CZE,Prague,prague,프라하,Prague,プラハ,CZ
1,DNK,Kobenhavn,copenhagen,코펜하겐,Copenhagen,コペンハーゲン,DK
1,ISL,Reykjavik,reykjavik,레이캬비크,Reykjavík,レイキャビク,IS
2,JAM,Kingston,kingston,킹스턴,Kingston,キングストン,JM
2,CRI,San Jose,sanjose,산호세,San José,サンホセ,CR
2,PAN,Panama City,panama,파나마시티,Panama City,パナマシティ,PA
2,CUB,Havana,havana,아바나,Havana,ハバナ,CU
2,GTM,Guatemala,guatemala,과테말라시티,Guatemala City,グアテマラシティ,GT
2,DOM,Santo Domingo,santodomingo,산토도밍고,Santo Domingo,サントドミンゴ,DO
3,URY,Montevideo,montevideo,몬테비데오,Montevideo,モンテビデオ,UY
3,PRY,Asuncion,asuncion,아순시온,Asunción,アスンシオン,PY
3,ECU,Quito,quito,키토,Quito,キト,EC
3,COL,Bogota,bogota,보고타,Bogotá,ボゴタ,CO
3,ECU,Guayaquil,guayaquil,과야킬,Guayaquil,グアヤキル,EC
3,SUR,Paramaribo,paramaribo,파라마리보,Paramaribo,パラマリボ,SR
4,RWA,Kigali,kigali,키갈리,Kigali,キガリ,RW
4,UGA,Kampala,kampala,캄팔라,Kampala,カンパラ,UG
4,GHA,Accra,accra,아크라,Accra,アクラ,GH
4,SEN,Dakar,dakar,다카르,Dakar,ダカール,SN
4,TUN,Tunis,tunis,튀니스,Tunis,チュニス,TN
4,JOR,Amman,amman,암만,Amman,アンマン,JO
5,FJI,Suva,suva,수바,Suva,スバ,FJ
5,PNG,Port Moresby,portmoresby,포트모르즈비,Port Moresby,ポートモレスビー,PG
5,VUT,Port Vila,portvila,포트빌라,Port Vila,ポートビラ,VU
5,NZL,Wellington,wellington,웰링턴,Wellington,ウェリントン,NZ
5,NZL,Auckland,auckland,오클랜드,Auckland,オークランド,NZ
5,NZL,Christchurch,christchurch,크라이스트처치,Christchurch,クライストチャーチ,NZ

"""
NOTICE = """// Population estimates adapted from WorldPop & CIESIN (2018).
// https://doi.org/10.5258/SOTON/WP00671 · www.worldpop.org
// See LIBRARY.md for source terms, processing and limitations.
// Five north-up 21 by 21 windows, 2000–2020. -1 is no data.
"""


def retrieve(file, url, allow, hashes):
    if not file.is_file():
        if not allow:
            raise FileNotFoundError(file)
        file.parent.mkdir(exist_ok=True, parents=True)
        with tempfile.TemporaryDirectory(dir=file.parent) as temp:
            stage = Path(temp) / file.name
            subprocess.run(
                ["curl", "-fsSL", "--connect-timeout", "20", "--max-time",
                 "180", "--retry", "2", "-o", str(stage), url], check=True)
            stage.replace(file)
    if file.name not in hashes:
        hashes[file.name] = hashlib.sha256(file.read_bytes()).hexdigest()
    return file


def extract(file, x, y):
    with rasterio.open(file) as src:
        if (src.count != 1 or src.crs.to_epsg() != 4326 or
                any(abs(r - 1 / 120) > 1e-7 for r in src.res) or
                src.transform.e >= 0 or src.transform.a <= 0):
            raise ValueError("expected north-up 30 arc-second WGS84 population counts")
        row, col = src.index(x, y)
        half = WIDTH // 2
        start = src.xy(row - half, col - half)
        window = Window(col - half, row - half, WIDTH, WIDTH)
        data = src.read(1, window=window, boundless=True, masked=True)
        if data.count() == 0 or data.min() < 0 or data.max() > 1_000_000:
            raise ValueError("no valid data at " + file.name)
        values = [int(float(n) + 0.5) if n >= 0 else -1
                  for n in data.filled(-1).ravel()]
        if len(values) != WIDTH ** 2 or sum(v for v in values if v > 0) == 0:
            raise ValueError("invalid local grid")
        return [round(float(v), 9) for v in (*start, *src.res)], values


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def build(args):
    folder = args.cache.resolve()
    if folder == ROOT or ROOT in folder.parents:
        raise ValueError("use an external data cache")
    hashes = {}
    file = retrieve(folder / "places.zip", PLACES, args.fetch, hashes)
    places = list(shapefile.Reader(str(file)).iterRecords())
    data, labels = {}, {}
    for item in csv.DictReader(io.StringIO(TARGETS)):
        iso, key = item["iso3"], item["id"]
        point, = [v for v in places if v.adm0_a3 == iso and v.nameascii == item["city"]]
        if point.iso_a2 != item["code"] or key in labels:
            raise ValueError("location mismatch for " + key)
        lon, lat = point.longitude, point.latitude
        labels[key] = dict(id=key, code=item["code"], region=int(item["region"]),
                           ko=item["ko"], en=item["en"], ja=item["ja"],
                           xy=[round(lon, 4), round(lat, 4)])
        origin, samples = None, []
        for year in YEARS:
            name = f"{iso.lower()}_ppp_{year}_1km_Aggregated_UNadj.tif"
            url = f"{GRIDS}/{year}/{iso}/{name}"
            file = retrieve(folder / "pop" / f"{iso}-{year}.tif", url, args.fetch, hashes)
            grid, values = extract(file, lon, lat)
            if origin is not None and grid != origin:
                raise ValueError("grid alignment changed for " + key)
            origin = grid
            samples.append(values)
        data[key] = {"iso": iso, "origin": origin, "values": samples}
    metadata = "// City reference points from Natural Earth 1:10m populated places.\n"
    metadata += "export const libraryCities = {\n"
    metadata += "".join("  " + k + ": " + encode(v) + ",\n" for k, v in labels.items())
    metadata += "};\n"
    database = NOTICE + "export const bookGrid = {\n"
    database += "".join("  " + k + ": " + encode(v) + ",\n" for k, v in data.items())
    database += "};\n"
    manifest = "".join(f"{v}  {k}\n" for k, v in sorted(hashes.items()))
    for key, value in [("library-cities.js", metadata), ("library-grid.js", database),
                       ("scripts/library-inputs.sha256", manifest)]:
        dest = ROOT / key
        if args.check:
            if not dest.exists() or dest.read_bytes() != value.encode("utf-8"):
                raise ValueError("mismatch " + key)
        else:
            dest.write_bytes(value.encode("utf-8"))
    print(len(labels), "sites", len(hashes) - 1, "country-year grids", len(database), "bytes of grid data")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("cache", type=Path)
    cli.add_argument("--fetch", action="store_true")
    cli.add_argument("--check", action="store_true")
    build(cli.parse_args())
