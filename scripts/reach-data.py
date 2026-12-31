#!/usr/bin/env python3
"""Prepare fixed, labelled 1.2 km × 1.2 km street studies. See REACH.md."""
from pathlib import Path
from collections import defaultdict
import argparse
import gzip
import hashlib
import json
import math
import subprocess
import zipfile

from shapely.geometry import LineString, Polygon, box, shape
from shapely import affinity

ROOT = Path(__file__).resolve().parent.parent
SOURCES = {
    "nairobi.dat": [
        "https://ckan.tdc.prod.datopian.com/dataset/40a2b5c4-04af-45ab-9932-e9e4785eb1a4/resource/5446ac90-19ac-4278-bb19-8c3db1bab93c/download/nairobi_geo_basedata.zip",
        "1e4a7ee8acf9d84dd60066c734598d7af192cbe1f14345fa5c119e44f9ed347a"
    ],
    "addis.dat": [
        "https://ckan.tdc.prod.datopian.com/dataset/5c050d01-0674-4246-96ce-809d808e039b/resource/81d3782f-7267-45aa-932f-b0679474fc1e/download/addis_ababa_geo_basedata.zip",
        "480b5639dd8f4837d29d290de76dd3b2a5e64cff0012c3df251bb1f18e985d18"
    ],
    "yaounde.dat": [
        "https://ckan.tdc.prod.datopian.com/dataset/70c09561-be61-4c89-8588-a97b8921019c/resource/72feb4ce-74d6-4c0f-bd79-8960d5320974/download/yaounde_geo_basedata.zip",
        "b90bf71d0d1777983fe3e80cf785d154b31e66417dc699a6778832cc7bbb23c2"
    ],
    "yaounde.geojson.gz": [
        "https://bfppub.z5.web.core.windows.net/2026-11-12/global-buildings.geojsonl/RegionName=Cameroon/quadkey=122232020/part-00119-4b4e6876-7466-49a9-940f-834dab87ccde.c000.csv.gz",
        "51e543238750fcbbb5feb989b82beed701218600d67974961162c0a9815bbd51"
    ]
}
CENTRES = {
    "nairobi": (36.823, -1.285),
    "yaounde": (11.521, 3.869),
    "addis": (38.78, 9.02),
}
HALF = 600
SQUARE = box(-HALF,-HALF,HALF,HALF)
TILES = ("tokyo","london","paris","newyork","dubai")


def members(archive, name):
    # Stream single-feature lines, retaining geometry and no POI attributes.
    with archive.open(name) as stream:
        for line in stream:
            if line.startswith(b'{ "type": "Feature"'):
                yield json.loads(line.strip().rstrip(b','))


def pieces(geom, kind):
    if geom.is_empty:
        return
    if geom.geom_type == kind:
        yield geom
    elif hasattr(geom, "geoms"):
        for piece in geom.geoms:
            yield from pieces(piece,kind)


def pair(values):
    return list(zip(values[::2], values[1::2]))


def flat(coords):
    return [round(c) for pt in coords for c in pt[:2]]


def patches(geom, target, minimum=24):
    if not geom.is_valid:
        geom = geom.buffer(0)
    for poly in pieces(geom.intersection(SQUARE),"Polygon"):
        if poly.area < minimum:
            continue
        poly = poly.simplify(1.2)
        coords = flat(poly.exterior.coords[:-1])
        if len(coords) >= 6 and abs(Polygon(pair(coords)).area)>=minimum*.85:
            target.append(coords)


def basemap(values, minimum=24):
    out = []
    for coords in values:
        if len(coords)>=6:
            patches(Polygon(pair(coords)),out,minimum)
    return out


class Network:
    # Store decimetre coordinates for measurement and preserve graph topology.
    def __init__(self):
        self.points = {}
        self.edges = set()
        self.off = []

    def add(self, a, b, c, d):
        if a == b or math.dist(c,d)<.15:
            return
        if any(abs(x)>HALF for v in [c,d] for x in v):
            line = LineString([c,d]).intersection(SQUARE)
            for seg in pieces(line,"LineString"):
                if seg.length>1:
                    self.off.append(flat(seg.coords))
            return
        for key,xy in [(a,c),(b,d)]:
            pt = tuple(round(v*10) for v in xy)
            if key in self.points and math.dist(pt,self.points[key])>3:
                raise ValueError("edge endpoint mismatch")
            self.points[key] = pt
        self.edges.add((min(a,b),max(a,b)))

    def close(self):
        adj = defaultdict(list)
        for a,b in sorted(self.edges):
            if self.points[a] == self.points[b]:
                continue
            adj[a].append(b)
            adj[b].append(a)
        unseen = set(adj)
        components = []
        while unseen:
            origin = min(unseen)
            unseen.remove(origin)
            todo = [origin]
            for key in todo:
                for target in adj[key]:
                    if target in unseen:
                        unseen.remove(target)
                        todo.append(target)
            components.append(todo)
        largest = sorted(max(components,key=len))
        index = {k:i for i,k in enumerate(largest)}
        nodes = [list(self.points[k]) for k in largest]
        edges = []
        for a,b in sorted(self.edges):
            if self.points[a] == self.points[b]:
                continue
            if a in index:
                edges.extend([index[a],index[b]])
            else:
                self.off.append([round(c/10) for k in [a,b] for c in self.points[k]])
        return dict(nodes=nodes,edges=edges,other=self.off)


def streets_from_snapshot(key):
    obj = json.loads((ROOT/(key+".json")).read_bytes())
    n = Network()
    for i,pt in enumerate(obj["nodes"]):
        for j in pt[2:]:
            if i<j:
                n.add(i,j,pt[:2],obj["nodes"][j][:2])
    data = n.close()
    data["green"] = basemap(obj["parks"],90)
    data["water"] = basemap(obj["water"],70)
    data["blocks"] = basemap([row[3] for row in obj["buildings"]])
    return data


def streets_from_archive(key,cache):
    lon,lat = CENTRES[key]
    sx,sy = 111320*math.cos(math.radians(lat)),111320
    def local(pt):
        return ((pt[0]-lon)*sx,(lat-pt[1])*sy)
    def near(pt):
        return abs(pt[0]-lon)<.012 and abs(pt[1]-lat)<.012

    def projected(g):
        return affinity.affine_transform(g,(sx,0,0,-sy,-sx*lon,sy*lat))

    def outlines(items):
        out = []
        for f in items:
            g = f["geometry"]
            if not g or g["type"]!="Polygon":
                continue
            if not near(g["coordinates"][0][0]):
                continue
            poly = shape(g)
            patches(projected(poly),out)
        return out

    archive = zipfile.ZipFile(cache/(key+".dat"))
    n = Network()
    vertex = -1
    for item in members(archive,"Streets/street_edges.geojson"):
        p = item["properties"]
        g = item["geometry"]
        if g["type"]!="LineString" or not any(near(q) for q in g["coordinates"]):
            continue
        geom = LineString([local(q) for q in g["coordinates"]]).simplify(1.2)
        coords = list(geom.coords)
        ids = [int(p["u"])]
        for _ in coords[1:-1]:
            ids.append(vertex)
            vertex -= 1
        ids.append(int(p["v"]))
        for a,b,c,d in zip(ids,ids[1:],coords,coords[1:]):
            n.add(a,b,c,d)
    data = n.close()
    data["centre"] = [lon,lat]
    for dst,name in [("green","green_spaces"),("water","water_bodies")]:
        out = []
        for item in members(archive,"Environment/"+name+".geojson"):
            g = item["geometry"]
            if not g or g["type"] not in ["Polygon","MultiPolygon"]:
                continue
            if g["type"]=="Polygon" and not near(g["coordinates"][0][0]):
                continue
            geom = projected(shape(g))
            patches(geom,out,180)
        data[dst] = out
    if key=="yaounde":
        with gzip.open(cache/"yaounde.geojson.gz") as stream:
            data["blocks"] = outlines(json.loads(line) for line in stream)
    else:
        data["blocks"] = outlines(members(archive,"Buildings/building_footprints.geojson"))
    return data


def install(name,text,check):
    p = ROOT/name
    if check:
        if p.read_bytes()!=text.encode():
            raise ValueError("content changed in "+name)
    else:
        p.write_bytes(text.encode())
    print(name,len(text),hashlib.sha256(text.encode()).hexdigest())


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("cache", type=Path)
    ap.add_argument("--check",action="store_true")
    ap.add_argument("--fetch",action="store_true")
    args = ap.parse_args()
    cache = args.cache.resolve()
    if cache == ROOT or ROOT in cache.parents:
        ap.error("Keep full archives outside the checkout")
    cache.mkdir(exist_ok=True,parents=True,mode=0o700)
    for name,(url,digest) in SOURCES.items():
        file = cache/name
        if not file.is_file() and args.fetch:
            subprocess.run(["curl","-fLsS","--proto","=https","--max-time","360","-o",file,url],check=True)
        if hashlib.sha256(file.read_bytes()).hexdigest()!=digest:
            raise ValueError(name+" checksum mismatch")
    db = {}
    for key in list(CENTRES)+list(TILES):
        values = streets_from_snapshot(key) if key in TILES else streets_from_archive(key,cache)
        print(key,{k:len(v) for k,v in values.items()},flush=True)
        if len(values["nodes"])<80 or len(values["blocks"])<30:
            raise ValueError(key+" insufficient coverage")
        db[key]=values
    encode=lambda data:json.dumps(data,separators=(",",":"))
    separate = db["yaounde"].pop("blocks")
    install("reach-roofs.js",
            "// Yaoundé building footprints © Microsoft, CDLA Permissive 2.0. See CDLA-Permissive-2.0.txt.\n"
            "export const roofs = "+encode(separate)+";\n",args.check)
    install("reach-grid.js",
            "// © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright\n"
            "// Derived street and footprint databases. See REACH.md for origins and modifications.\n"
            "export const grid = {\n"+"".join(encode(k)+":"+encode(v)+",\n" for k,v in db.items())+"};\n",args.check)
if __name__=="__main__":
    main()
