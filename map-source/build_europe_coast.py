"""GSHHG 2.3.6 / basemap-data 2.0.0, LGPL-3.0-or-later.
Clip intermediate-resolution shoreline to the European map area, repair,
combine land and lakes, simplify at 0.003 degrees, then round coordinates.
"""
from pathlib import Path
from importlib.metadata import distribution
import json, struct
from shapely.geometry import Polygon, box, Point
from shapely import make_valid, unary_union
root=Path(__file__).resolve().parent
src=Path(distribution('basemap-data').locate_file('mpl_toolkits/basemap_data'))
west,south,east,north=-16,29,57,73
clip=box(west,south,east,north); levels={i:[] for i in range(1,5)}
with (src/'gshhs_i.dat').open('rb') as f:
 for line in (src/'gshhsmeta_i.dat').read_text().splitlines():
  lev,area,n,lo,hi,off,size,*_=line.split();lev=int(lev);n=int(n)
  if lev not in levels or float(hi)<south or float(lo)>north or n<3:continue
  f.seek(int(off));pts=list(struct.iter_unpack('<ff',f.read(int(size))))
  if max(x for x,y in pts)<west or min(x for x,y in pts)>east:continue
  p=Polygon(pts);p=make_valid(p) if not p.is_valid else p;p=p.intersection(clip)
  if not p.is_empty:levels[lev].append(p)
land=unary_union(levels[1]).difference(unary_union(levels[2])).union(unary_union(levels[3])).difference(unary_union(levels[4])).simplify(.003,preserve_topology=True)
def polys(g):
 if g.geom_type=='Polygon':yield g
 elif hasattr(g,'geoms'):
  for h in g.geoms:yield from polys(h)
eu=[[[[round(x,5),round(y,5)] for x,y in r.coords] for r in [p.exterior,*p.interiors]] for p in polys(land) if p.area>0]
f=root/'main/coast.js';s=f.read_text();data=json.loads(s[s.index('{'):s.rindex('}')+1]);data['eu']=eu
f.write_text('"use strict";\n// GSHHG 2.3.6 / basemap-data 2.0.0, adapted, LGPL-3.0-or-later. See MAP-LICENSE.txt.\nwindow.COAST='+json.dumps(data,separators=(',',':'))+';\n')
print('Europe polygons',len(eu),'vertices',sum(len(r) for p in eu for r in p),'Valletta on land',land.covers(Point(14.513,35.899)))
