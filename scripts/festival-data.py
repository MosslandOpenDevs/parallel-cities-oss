#!/usr/bin/env python3
"""Build small, reproducible terrain grids from Mapzen's RGB data tiles.

Inputs are numerical raster tiles, not screenshots. Use a cache outside
the source tree. See FESTIVAL.md for data sources and assumptions.
"""
from pathlib import Path
import argparse
import hashlib
import subprocess
import math
import json
import base64
import tempfile
import csv
import warnings

import numpy as np
import rasterio
import shapefile
from rasterio.errors import NotGeoreferencedWarning

ROOT = Path(__file__).resolve().parent
INPUT = ROOT / "festival-cities.tsv"
SOURCES = ROOT / "festival-tiles.json"
MAP = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"
PLACES = "2963ee08f7743f13f37d5243acd77a2f7a510e26a36c7e04b920f1b381f2b251"
Z = 12
R = 6371008.8
SCALE = 256*(1<<Z)
HALF = 48
EDGE = 2*HALF+1
STEP = 100
OFFSETS = [-25,25]

def require(ok,msg):
    if not ok:
        raise ValueError(msg)

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def cities(points):
    require(digest(points)==PLACES,"Unexpected populated places archive")
    with shapefile.Reader(str(points)) as f:
        records=f.records()
    ids={}
    with INPUT.open(encoding="utf-8") as f:
        for row in csv.reader(f,delimiter="\t"):
            if not row:
                continue
            id,code,region,key,ko,en,ja=row
            require(id not in ids and id.isascii() and id.isalpha(),"Duplicate or invalid city")
            hits=[s for s in records if (s.nameascii,s.iso_a2)==(key,code)]
            require(len(hits)==1,key)
            a=hits[0]
            ids[id]={"id":id,"code":code,"region":int(region),"ko":ko,"en":en,"ja":ja,
                     "xy":[round(a.longitude,5),round(a.latitude,5)],"ne":int(a.ne_id)}
    require(len(ids)==30 and len({c["code"] for c in ids.values()})==30,"Need 30 points")
    return ids

def coord(city,dx,dy):
    # A local equirectangular grid with an east-positive column axis
    # and south-positive rows. Pixel centres are half a cell from edges.
    lon,lat=map(math.radians,city["xy"])
    metres=np.arange(-HALF,HALF+1)*STEP
    x=lon+(metres+dx)/(R*math.cos(lat))
    y=lat-(metres+dy)/R
    return (x+math.pi)/(2*math.pi)*SCALE-.5,(1-np.arcsinh(np.tan(y))/math.pi)*SCALE*.5-.5

def coverage(city):
    x,y=coord(city,0,0)
    # Include one metre-scale margin for bilinear neighbours.
    axis=lambda a:range(int(a[0]-3)//256,int(a[-1]+3)//256+1)
    return [(i,j) for j in axis(y) for i in axis(x)]

def tile(cache,i,j,lock,allow_download):
    name=f"{Z}/{i}/{j}.png"
    f=cache/name
    require(name in lock,"Missing checksum for "+name)
    if not f.exists() and allow_download:
        f.parent.mkdir(exist_ok=True,parents=True)
        with tempfile.NamedTemporaryFile(dir=f.parent,delete=False) as w:
            tmp=Path(w.name)
        try:
            subprocess.run(["curl","--fail","--silent","--show-error","--max-time","35",
                "--retry","2","--max-filesize","400000",MAP+"/"+name,"-o",str(tmp)],check=True)
            require(digest(tmp)==lock[name],"Source changed "+name)
            tmp.replace(f)
        finally:
            tmp.unlink(missing_ok=True)
    require(f.is_file() and digest(f)==lock[name],"Unexpected input "+name)
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore",category=NotGeoreferencedWarning)
        with rasterio.open(f) as raster:
            require(raster.driver=="PNG" and raster.shape==(256,256) and raster.count==3 and
                    raster.dtypes[0]=="uint8",name)
            red,green,blue=raster.read().astype("float64")
    return red*256+green+blue/256-32768

def build(city,cache,lock,allow_download):
    blocks=coverage(city)
    left=min(x for x,y in blocks)
    top=min(y for x,y in blocks)
    grid=np.block([[tile(cache,i,j,lock,allow_download) for i in sorted({x for x,y in blocks})]
                   for j in sorted({y for x,y in blocks})])
    values=np.zeros((EDGE,EDGE))
    for dx in OFFSETS:
        for dy in OFFSETS:
            gx,gy=coord(city,dx,dy)
            x,y=np.meshgrid(gx-256*left,gy-256*top)
            xi,yi=np.floor(x).astype(int),np.floor(y).astype(int)
            require(xi.min()>=0 and yi.min()>=0 and yi.max()+1<len(grid) and xi.max()+1<grid.shape[1],"Coverage")
            u,v=x-xi,y-yi
            samples=(1-v)*((1-u)*grid[yi,xi]+u*grid[yi,xi+1])+v*((1-u)*grid[yi+1,xi]+u*grid[yi+1,xi+1])
            values+=samples/4
    require(np.isfinite(values).all() and np.max(np.abs(values))<10000,city["id"])
    return np.floor(values+.5).astype("<i2")

def encode(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(",",":"))

def render(output,cache,points,allow_download):
    table=cities(points)
    lock=json.loads(SOURCES.read_text())
    require(set(lock)=={f"{Z}/{i}/{j}.png" for v in table.values() for i,j in coverage(v)},"Source list mismatch")
    cells=[]
    for key,city in table.items():
        h=build(city,cache,lock,allow_download)
        city["lo"]=int(np.min(h))
        city["hi"]=int(np.max(h))
        city["mid"]=int(h[HALF,HALF])
        raw=h.tobytes()
        city["digest"]=hashlib.sha256(raw).hexdigest()
        cells.append(encode(key)+":"+encode(base64.b64encode(raw).decode("ascii")))
        print(key,city["lo"],city["mid"],city["hi"],len(coverage(city)),flush=True)
    output.mkdir(exist_ok=True,parents=True)
    header="// Mapzen terrain tiles, USGS and NOAA. See FESTIVAL.md for the sources and transformations.\n"
    body=",\n".join(encode(k)+":"+encode(v) for k,v in table.items())
    (output/"festival-places.js").write_text(header+f"export const edge={EDGE},step={STEP};\n"+"export const places={\n"+body+"\n};\n",encoding="utf-8")
    (output/"festival-heights.js").write_text(header+"export const cells={\n"+",\n".join(cells)+"\n};\n",encoding="utf-8")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for name in ["places","cache","output"]:
        p.add_argument(name,type=Path)
    p.add_argument("--fetch",action="store_true",help="download the small pinned tiles missing from the cache")
    args=p.parse_args()
    render(args.output,args.cache,args.places,args.fetch)
