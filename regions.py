"""Convert the bounding boxes in ATLAS.md into numeric map layers."""
import sys,json,re,xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict
key=sys.argv[1]
x0,y0,sx,dx,dz={
 "newyork":(-73.986,40.757,84300,925,775),
 "tokyo":(139.7015,35.6595,90400,765,720),
 "dubai":(55.274,25.197,100600,1200,995),
 "paris":(2.3295,48.860,73200,910,663)
}[key]
N,W={},{}
for file in sys.argv[2:]:
 root=ET.parse(file)
 for e in root.findall('node'):
  N[e.get('id')]=[round((float(e.get('lon'))-x0)*sx,1),round((y0-float(e.get('lat')))*111100,1)]
 for w in root.findall('way'):
  W[w.get('id')]=([n.get('ref') for n in w.findall('nd')],{v.get('k'):v.get('v') for v in w.findall('tag')})
buildings=[];parks=[];roads=[];bridge=[];graph=defaultdict(set)
water=[]
if key=="paris":
 water.append([v for k in ("123374200","930786304") for n in W[k][0] for v in N[n]])
def inside(pt):return abs(pt[0])<dx and abs(pt[1])<dz
def height(t):
 for code,key,scale in [(0,'height',1),(1,'building:levels',3.1)]:
  m=re.match(r'^(\d+(?:\.\d+)?)\s*m?$',t.get(key,''))
  if m and 0<float(m[1])*scale<900:return round(float(m[1])*scale,1),code
 return {'apartments':43,'school':14,'house':7,'commercial':22,'office':29}.get(t['building'],11),2
for way,(ns,t) in W.items():
 if not all(n in N for n in ns):continue
 pts=[N[n] for n in ns]
 if len(ns)<2 or not any(map(inside,pts)):continue
 poly=[a for pt in pts for a in pt]
 if (t.get('natural')=='water' and ns[0]==ns[-1]):water.append(poly)
 if t.get('man_made')=='bridge' and ns[0]==ns[-1]:bridge.append(poly)
 if t.get('leisure')=='park' or t.get('landuse') in ('forest','grass','recreation_ground') or t.get('natural')=='wood':parks.append(poly)
 tower_part=(key=='dubai' and 'building:part' in t and 'height' in t and
             min(x*x+y*y for x,y in pts)<90**2)
 shell=key=='dubai' and way=='446646206'
 if (('building' in t and not shell) or tower_part) and ns[0]==ns[-1] and len(ns)>3:
  h,src=height(t);buildings.append([h,0,src,poly[:-2]])
 road=t.get('highway','').split('_')[0]
 if road not in ['trunk','primary','secondary','tertiary','residential','unclassified','service','living']:continue
 if t.get('access') in ['no','private'] or t.get('area')=='yes':continue
 roads.append([{'trunk':14,'primary':12,'secondary':10,'tertiary':8}.get(road,5),poly])
 for a,b in zip(ns,ns[1:]):
  if inside(N[a]) and inside(N[b]) and N[a]!=N[b]:
   graph[a].add(b);graph[b].add(a)
components=[]
seen=set()
for n in graph:
 if n in seen:continue
 q=[n];seen.add(n)
 for a in q:
  for b in sorted(graph[a]-seen):q.append(b);seen.add(b)
 components.append(q)
ids=sorted(max(components,key=len))
ix={n:i for i,n in enumerate(ids)}
nodes=[[ *N[n],*[ix[b] for b in sorted(graph[n])]] for n in ids]
print(len(buildings),0,len(water),len(parks),len(roads),len(nodes),len(graph))
Path(key+'.json').write_text(json.dumps(dict(attribution='© OpenStreetMap contributors, ODbL 1.0',openCityCount=0,buildings=buildings,water=water,parks=parks,roads=roads,bridges=bridge,nodes=nodes),separators=(',',':')))
