"""Build the Han River snapshot from OSM XML, or refresh just the Jamsil layer."""
import sys,json,re,math,xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict
N,W={},{}
for file in sys.argv[2:]:
 root=ET.parse(file)
 for e in root.findall('node'):
  N[e.get('id')]=[round((float(e.get('lon'))-127.101)*88300,1),round((37.526-float(e.get('lat')))*111100,1)]
 for w in root.findall('way'):
  W[w.get('id')]=([n.get('ref') for n in w.findall('nd')],{v.get('k'):v.get('v') for v in w.findall('tag')})
buildings=[];water=[];parks=[];roads=[];bridge=[];graph=defaultdict(set)
def inside(pt):return -2900<pt[0]<1760 and -2700<pt[1]<2500
def height(t):
 for code,key,scale in [(0,'height',1),(1,'building:levels',3.1)]:
  m=re.match(r'^(\d+(?:\.\d+)?)\s*m?$',t.get(key,''))
  if m and 0<float(m[1])*scale<600:return round(float(m[1])*scale,1),code
 return {'apartments':43,'school':14,'house':7,'commercial':22,'office':29}.get(t.get('building'),11),2
def in_jamsil(poly):
 return abs(poly[0]-147)<460 and abs(poly[1]-1496)<460

def jamsil(path):
 root=ET.parse(path)
 points={e.get("id"):(round((float(e.get("lon"))-127.101)*88300,1),
                       round((37.526-float(e.get("lat")))*111100,1))
         for e in root.findall("node")}
 rows=[]
 for way in root.findall("way"):
  tags={e.get("k"):e.get("v") for e in way.findall("tag")}
  if not ("building" in tags or "building:part" in tags):continue
  # A vertical extrusion cannot represent a sloping roof. The tower's
  # envelope would also fill in all the stepped parts underneath it.
  if tags.get("building:part")=="roof":continue
  refs=[e.get("ref") for e in way.findall("nd")]
  if len(refs)<4 or refs[0]!=refs[-1]:continue
  poly=[v for n in refs[:-1] for v in points[n]]
  if not in_jamsil(poly) or max(abs(v-(132.45 if i%2==0 else 1444.3)) for i,v in enumerate(poly))>1200:continue
  if abs(poly[0]-147)<80 and abs(poly[1]-1496)<80 and "building:part" not in tags:continue
  h,src=height(tags)
  if src==1:h=round(float(tags["building:levels"])*3.4,1)
  m=re.match(r'^(\d+(?:\.\d+)?)',tags.get("min_height",""))
  base=round(float(m[1]),1) if m else 0
  if not m and tags.get("building:min_level","").isdigit():
   base=round(float(tags["building:min_level"])*3.4,1)
  if h<=base or not sum(poly[i]*poly[(i+3)%len(poly)]-poly[i+1]*poly[(i+2)%len(poly)] for i in range(0,len(poly),2)):continue
  rows.append([h,base,src,poly])
 if not rows:raise ValueError("No Jamsil buildings in this extract")
 return rows

for key,(ns,t) in W.items():
 if not all(n in N for n in ns):continue
 pts=[N[n] for n in ns]
 if len(ns)<2 or not any(map(inside,pts)):continue
 poly=[a for pt in pts for a in pt]
 if key in ('469332612','961505274','636500726') or (t.get('natural')=='water' and ns[0]==ns[-1]):water.append(poly)
 if t.get('man_made')=='bridge' and ns[0]==ns[-1]:bridge.append(poly)
 if t.get('leisure')=='park' or t.get('landuse') in ('forest','grass','recreation_ground') or t.get('natural')=='wood':parks.append(poly)
 if 'building' in t and ns[0]==ns[-1] and len(ns)>3 and not in_jamsil(poly):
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
target=Path("seoul.json")
if components:
 ids=sorted(max(components,key=len))
 ix={n:i for i,n in enumerate(ids)}
 nodes=[[*N[n],*[ix[b] for b in sorted(graph[n])]] for n in ids]
 data=dict(buildings=buildings,water=water,parks=parks,roads=roads,bridges=bridge,nodes=nodes)
elif len(sys.argv)==2:
 data=json.loads(target.read_text())
 # Replace the entire editable layer. Preserve the pinned OSM routing graph.
 count=data.pop("openCityCount")
 data["buildings"]=[b for b in data["buildings"][count:] if not in_jamsil(b[3])]
else:
 raise ValueError("No road network in these tiles")
layer=jamsil(sys.argv[1])
data.update(attribution="© OpenStreetMap contributors, ODbL 1.0",openCityCount=len(layer),
            buildings=layer+data["buildings"])
print(len(layer),"Jamsil records,",len(data["nodes"]),"road nodes")
target.write_text(json.dumps(data,separators=(",",":")))
