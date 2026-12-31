"""Rebuild the international city samples and geographic cutouts.
Python 3.12, pyshp 2.3.1, Shapely 2.1.2, system time zone data and curl.
Use a local cache directory outside the checkout. No network without --fetch.
"""
from pathlib import Path
from datetime import datetime,timedelta,timezone
from decimal import Decimal,ROUND_HALF_UP
import sys, time, os, json, hashlib, argparse, shapefile, subprocess as sp
from zoneinfo import ZoneInfo
from math import cos, radians
import shapely as sh
from shapely.geometry import shape, box
from shapely.affinity import affine_transform
from shapely import STRtree

LOCATIONS = """tokyo|Tokyo|JP|Asia/Tokyo|도쿄|東京|Tokyo
taipei|Taipei|TW|Asia/Taipei|타이베이|台北|Taipei
hongkong|Hong Kong|HK|Asia/Hong_Kong|홍콩|香港|Hong Kong
mumbai|Mumbai|IN|Asia/Kolkata|뭄바이|ムンバイ|Mumbai
singapore|Singapore|SG|Asia/Singapore|싱가포르|シンガポール|Singapore
bangkok|Bangkok|TH|Asia/Bangkok|방콕|バンコク|Bangkok
jakarta|Jakarta|ID|Asia/Jakarta|자카르타|ジャカルタ|Jakarta
osaka|Osaka|JP|Asia/Tokyo|오사카|大阪|Osaka
london|London|GB|Europe/London|런던|ロンドン|London
paris|Paris|FR|Europe/Paris|파리|パリ|Paris
dublin|Dublin|IE|Europe/Dublin|더블린|ダブリン|Dublin
zurich|Zurich|CH|Europe/Zurich|취리히|チューリヒ|Zürich
amsterdam|Amsterdam|NL|Europe/Amsterdam|암스테르담|アムステルダム|Amsterdam
rome|Rome|IT|Europe/Rome|로마|ローマ|Rome
berlin|Berlin|DE|Europe/Berlin|베를린|ベルリン|Berlin
istanbul|Istanbul|TR|Europe/Istanbul|이스탄불|イスタンブール|Istanbul
newyork|New York|US|America/New_York|뉴욕|ニューヨーク|New York
seattle|Seattle|US|America/Los_Angeles|시애틀|シアトル|Seattle
toronto|Toronto|CA|America/Toronto|토론토|トロント|Toronto
vancouver|Vancouver|CA|America/Vancouver|밴쿠버|バンクーバー|Vancouver
losangeles|Los Angeles|US|America/Los_Angeles|로스앤젤레스|ロサンゼルス|Los Angeles
mexico|Mexico City|MX|America/Mexico_City|멕시코시티|メキシコシティ|Mexico City
saopaulo|Sao Paulo|BR|America/Sao_Paulo|상파울루|サンパウロ|São Paulo
rio|Rio de Janeiro|BR|America/Sao_Paulo|리우데자네이루|リオデジャネイロ|Rio de Janeiro
buenosaires|Buenos Aires|AR|America/Argentina/Buenos_Aires|부에노스아이레스|ブエノスアイレス|Buenos Aires
santiago|Santiago|CL|America/Santiago|산티아고|サンティアゴ|Santiago
bogota|Bogota|CO|America/Bogota|보고타|ボゴタ|Bogotá
lima|Lima|PE|America/Lima|리마|リマ|Lima
cairo|Cairo|EG|Africa/Cairo|카이로|カイロ|Cairo
nairobi|Nairobi|KE|Africa/Nairobi|나이로비|ナイロビ|Nairobi
capetown|Cape Town|ZA|Africa/Johannesburg|케이프타운|ケープタウン|Cape Town
dubai|Dubai|AE|Asia/Dubai|두바이|ドバイ|Dubai
lagos|Lagos|NG|Africa/Lagos|라고스|ラゴス|Lagos
auckland|Auckland|NZ|Pacific/Auckland|오클랜드|オークランド|Auckland
sydney|Sydney|AU|Australia/Sydney|시드니|シドニー|Sydney
melbourne|Melbourne|AU|Australia/Melbourne|멜버른|メルボルン|Melbourne"""
ROOT = Path(__file__).resolve().parents[1]

fields=['T2M','PRECTOTCORR','ALLSKY_SFC_SW_DWN','WS10M']
# The first two full Monday-through-Sunday weeks from each selected month.
starts=['2025-02-03','2025-05-05','2025-08-04','2025-11-03']
columns=[datetime.fromisoformat(d)+timedelta(days=i)for d in starts for i in range(14)]
compact=lambda obj:json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def snapshot(c,cache):
 src=json.loads((cache/(c['id']+'.json')).read_bytes(),parse_float=Decimal)
 head=src['header']
 assert head['time_standard']=='UTC' and head['start']=='20250201' and head['end']=='20251119'
 assert set(head['sources'])=={'MERRA2','SYN1DEG','POWER'}
 assert max(abs(Decimal(str(v))-Decimal(str(ref)))for v,ref in zip(src['geometry']['coordinates'][:2], c['xy']))<=Decimal('0.0005')  # Three decimal places in the response
 assert [src['parameters'][k]['units']for k in fields]==['C','mm/hour','Wh/m^2','m/s']
 values=src['properties']['parameter']
 hours={(datetime(2025,2,1)+timedelta(hours=h)).strftime('%Y%m%d%H') for h in range(7008)}
 for field in fields:
  assert set(values[field])==hours
  assert all(x!=head['fill_value']for x in values[field].values())
 tz=ZoneInfo(c['tz'])
 chunks=[];offsets=[]
 for date in columns:
  local=date.replace(tzinfo=tz)
  off=int(local.utcoffset().total_seconds()//60)
  offsets.append(off)
  block=[]
  for hour in range(24):
   # Hourly products have UTC labels. A UTC hour falls on :30 in Mumbai.
   instant=local+timedelta(hours=hour,minutes=off%60)
   utc=instant.astimezone(timezone.utc)
   assert utc.minute==0 and instant.utcoffset()==local.utcoffset() and instant==utc.astimezone(tz)
   row=[values[f][utc.strftime('%Y%m%d%H')]for f in fields]
   assert -100<row[0]<70 and 0<=row[1]<400 and 0<=row[2]<1550 and 0<=row[3]<120
   block.extend([int((Decimal(x)*scale).to_integral_value(rounding=ROUND_HALF_UP))for x,scale in zip(row,[10,100,1,10])])
  chunks.append(block)
 assert len(chunks)==56 and all(len(b)==96 for b in chunks)
 assert all(len(set(offsets[k:k+14]))==1 for k in range(0,56,14))
 return {**c,'offsets':offsets[::14],'samples':chunks}

def join(citylist,cache):
 allrows=[snapshot(c,cache)for c in citylist]
 return '// NASA POWER, CC BY 4.0. City points from Natural Earth. See WORLD.md for units and attribution.\nexport const firstDays='+compact(starts)+';\nexport const cities=[\n'+',\n'.join(compact(c)for c in allrows)+'\n];\n'
def encode(records,cache,globe):
 store=[]
 for label in ['land','urban','lakes','rivers']:
  src=shapefile.Reader(str(cache/(label+'.zip')))
  pieces=[]
  for row in src.iterShapes():
   geom=shape(row.__geo_interface__)
   for part in sh.get_parts(geom):
    if not part.is_valid:part=sh.make_valid(part)
    for item in sh.get_parts(part):
     if not item.is_empty and item.geom_type in ('Polygon','LineString'):pieces.append(item)
  store.append((label,STRtree(pieces)))
  print('map',label,len(pieces),flush=True)
 result={}
 for n,city in enumerate(records):
  lon,lat=city['xy']
  w=35/(111.32*cos(radians(lat)));h=23.1/111.32
  viewport=box(lon-w,lat-h,lon+w,lat+h)
  affine=[500/w,0,0,-330/h,500-500*lon/w,330+330*lat/h]
  out={}
  for label,tree in store:
   coords=[]
   for i in sorted(tree.query(viewport).tolist()):
    part=tree.geometries[i]
    geom=sh.clip_by_rect(part,*viewport.bounds)
    if geom.is_empty:continue
    geo=affine_transform(geom,affine)
    for obj in sh.get_parts(geo.simplify(1.3,preserve_topology=True)):
     if obj.geom_type=="Polygon" and obj.area>=5 and label!='rivers':
      coords.append([(round(x),round(y)) for x,y in obj.exterior.coords])
      coords.extend([[(round(x),round(y)) for x,y in ring.coords]for ring in obj.interiors if sh.Polygon(ring).area>=5])
     elif obj.geom_type=="LineString" and obj.length>=4 and label=='rivers':
      coords.append([(round(x),round(y))for x,y in obj.coords])
   out[label]=['M'+' '.join(str(x)+','+str(y)for x,y in ring)+('Z'if label!='rivers' else '')for ring in coords]
  result[city['id']]={k:''.join(v)for k,v in out.items()}
  print("city",n+1,city['id'],[len(r)for r in result[city['id']].values()],flush=True)
 world=[]
 for ring in json.loads(globe.read_text()):
  points=[(round((x+180)*3),round((90-y)*3))for x,y in ring]
  world.append('M'+' '.join(str(x)+','+str(y)for x,y in points)+'Z')
 compact=lambda it:json.dumps(it,separators=(',',':'))
 return '// Natural Earth regional cutouts and world overview, public domain. See WORLD.md.\nexport const maps='+compact(result)+';\nexport const globe='+compact(''.join(world))+';\n'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch",action="store_true")
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    d=args.cache.resolve()
    if ROOT==d or ROOT in d.parents:
        parser.error("Place input downloads outside the checkout")
    d.mkdir(exist_ok=True,parents=True,mode=0o700)
    def fetch(url,p):
        if p.is_file():return
        if not args.fetch:raise FileNotFoundError(p)
        tmp=p.with_suffix(".part")
        sp.run(["curl","-fLsS","--compressed","--connect-timeout","12","--max-time","90","--retry","2","--retry-delay","4","-o",tmp,url],check=True)
        tmp.replace(p)
    for file,category,label in [('places','cultural','populated_places_simple'),('urban','cultural','urban_areas'),('land','physical','land'),('lakes','physical','lakes'),('rivers','physical','rivers_lake_centerlines')]:
     fetch("https://naturalearth.s3.amazonaws.com/10m_"+category+"/ne_10m_"+label+".zip",d/(file+".zip"))
    places=list(shapefile.Reader(str(d/'places.zip')).iterRecords())
    todos=[]
    for i,line in enumerate(LOCATIONS.splitlines()):
     if not line:continue
     key,asciiName,code,tz,ko,ja,en=line.split('|')
     ZoneInfo(tz)
     result=max((r for r in places if r.nameascii==asciiName and r.iso_a2==code),key=lambda r:r.pop_max)
     x,y=round(result.longitude,4),round(result.latitude,4)
     group=next(n for n,lim in enumerate([8,16,22,28,33,36]) if i<lim)
     base=f'https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=ALLSKY_SFC_SW_DWN,T2M,PRECTOTCORR,WS10M&community=RE&longitude={x}&latitude={y}&start=20250201&end=20251119&format=JSON&time-standard=UTC'
     todos.append(dict(id=key,en=en,ko=ko,ja=ja,tz=tz,code=code,xy=[x,y],region=group,source=base))
    assert len(todos)==36
    for n,c in enumerate(todos):
        p=d/(c["id"]+".json")
        if not p.exists() and n and args.fetch:time.sleep(3.5)
        fetch(c["source"],p)
    for name,data in [
        ("world-weather.js",join(todos,d)),
        ("world-areas.js",encode(todos,d,ROOT/"land.json")),
    ]:
        f=ROOT/name
        if args.check:
            if f.read_bytes()!=data.encode():raise ValueError("differs from "+name)
        else:f.write_text(data)
        print(name,hashlib.sha256(data.encode()).hexdigest())

if __name__=="__main__":main()
