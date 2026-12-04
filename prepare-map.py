#!/usr/bin/env python3
"""Make an importable JSON of real OpenStreetMap data, no invented geometry.
Requires pyosmium: python3 -m pip install osmium (prefer virtualenv).
"""
import argparse, json, math, pathlib, sys
try:
    import osmium
except ImportError:
    sys.exit('Install pyosmium: python3 -m pip install osmium')

p=argparse.ArgumentParser(description='Extract real OSM data for OFFLINE')
p.add_argument('input',help='Geofabrik .osm.pbf file')
p.add_argument('output',help='Output .json')
p.add_argument('--bbox',nargs=4,type=float,required=True,metavar=('WEST','SOUTH','EAST','NORTH'))
p.add_argument('--source-date',default='',help='Dataset publication date, if known')
a=p.parse_args(); w,s,e,n=a.bbox
if not (-180<=w<e<=180 and -85<s<n<85):p.error('Invalid bbox')
if e-w>2 or n-s>2:p.error('Extract smaller regions (each dimension <= 2 degrees).')
if not pathlib.Path(a.input).is_file():p.error('PBF file not found')
keys={'name','name:ja','ref','highway','railway','building','natural','water','waterway','landuse','leisure','amenity','shop','tourism','historic','place','public_transport','boundary','admin_level','access','foot','foot:forward','foot:backward','oneway:foot','construction','area','surface','barrier','bridge','tunnel','route','man_made'}
def tags(o):return {t.k:t.v for t in o.tags if t.k in keys}
def inside(x,y):return w<=x<=e and s<=y<=n
class Reader(osmium.SimpleHandler):
    def __init__(self):super().__init__();self.elements=[]
    def node(self,o):
        t=tags(o)
        if not t or not o.location.valid():return
        x,y=o.location.lon,o.location.lat
        if inside(x,y):self.elements.append(dict(type='node',id=o.id,lon=x,lat=y,tags=t))
    def way(self,o):
        t=tags(o)
        if not any(k in t for k in ('highway','railway','building','natural','water','waterway','landuse','leisure','amenity','shop','tourism','historic','boundary','name','name:ja')):return
        if len(o.nodes)<2 or any(not v.location.valid() for v in o.nodes):return
        g=[dict(lon=v.location.lon,lat=v.location.lat) for v in o.nodes]
        if not any(inside(v['lon'],v['lat']) for v in g):
            # Include ways crossing the rectangle even if no vertex is inside.
            if not any(max(u['lon'],v['lon'])>=w and min(u['lon'],v['lon'])<=e and max(u['lat'],v['lat'])>=s and min(u['lat'],v['lat'])<=n for u,v in zip(g,g[1:])):return
        self.elements.append(dict(type='way',id=o.id,tags=t,nodes=[v.ref for v in o.nodes],geometry=g))
reader=Reader();reader.apply_file(a.input,locations=True,idx='flex_mem')
if not reader.elements:sys.exit('No matching map data. Check the bounding box and input extract.')
if len(reader.elements)>800000:sys.exit('Too many elements. Use a smaller bounding box.')
raw=dict(version=0.6,sourceDate=a.source_date,osm3s=dict(copyright='OpenStreetMap contributors, ODbL 1.0'),elements=reader.elements)
if a.source_date:raw['osm3s']['timestamp_osm_base']=a.source_date
encoded=json.dumps(raw,ensure_ascii=False,separators=(',',':')).encode()
if len(encoded)>100*1024*1024:sys.exit('Over 100 MB. Use a smaller bounding box.')
pathlib.Path(a.output).write_bytes(encoded);print(f'{len(reader.elements):,} elements, {len(encoded)/1024/1024:.1f} MiB: {a.output}')
print('OSM data: https://www.openstreetmap.org/copyright ; relation-based multipolygons are not assembled.')
