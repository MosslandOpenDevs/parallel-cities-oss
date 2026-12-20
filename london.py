"""Build the London snapshot from two OSM XML extracts."""
import sys,json,re,xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict
N,W={},{}
for file in sys.argv[1:]:
 root=ET.parse(file)
 for e in root.findall('node'):
  N[e.get('id')]=[round((float(e.get('lon'))+0.1155)*69200,1),round((51.504-float(e.get('lat')))*111100,1)]
 for w in root.findall('way'):
  W[w.get('id')]=([n.get('ref') for n in w.findall('nd')],{v.get('k'):v.get('v') for v in w.findall('tag')})
buildings=[];parks=[];roads=[];bridge=[];graph=defaultdict(set)
bank=[]
for key in ('367645110','672068856','672068853','369912040','431275464','333226157','204068876','369912047'):
 ns=W[key][0]
 if bank: assert bank[-1]==ns[0]
 bank.extend(ns[1:] if bank else ns)
water=[[v for n in bank for v in N[n]]]
def inside(pt):return -795<pt[0]<795 and -1220<pt[1]<777
def height(t):
 for code,key,scale in [(0,'height',1),(1,'building:levels',3.1)]:
  m=re.match(r'^(\d+(?:\.\d+)?)\s*m?$',t.get(key,''))
  if m and 0<float(m[1])*scale<600:return round(float(m[1])*scale,1),code
 return {'apartments':43,'school':14,'house':7,'commercial':22,'office':29}.get(t['building'],11),2
for key,(ns,t) in W.items():
 if not all(n in N for n in ns):continue
 pts=[N[n] for n in ns]
 if len(ns)<2 or not any(map(inside,pts)):continue
 poly=[a for pt in pts for a in pt]
 if (t.get('natural')=='water' and ns[0]==ns[-1]):water.append(poly)
 if t.get('man_made')=='bridge' and ns[0]==ns[-1]:bridge.append(poly)
 if t.get('leisure')=='park' or t.get('landuse') in ('forest','grass','recreation_ground') or t.get('natural')=='wood':parks.append(poly)
 if 'building' in t and ns[0]==ns[-1] and len(ns)>3:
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
Path('london.json').write_text(json.dumps(dict(attribution='© OpenStreetMap contributors, ODbL 1.0',openCityCount=0,buildings=buildings,water=water,parks=parks,roads=roads,bridges=bridge,nodes=nodes),separators=(',',':')))
