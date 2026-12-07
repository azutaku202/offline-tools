/* Offline vector tile schema adapters. Never invent geometry or access tags. */
(()=>{'use strict';
const types=(meta)=>new Set((Array.isArray(meta?.vector_layers)?meta.vector_layers:[]).map(x=>x.id));
function identify(meta){
 const n=types(meta);
 if(n.has('transportation')&&n.has('building')&&n.has('place'))return 'openmaptiles';
 if(n.has('roads')&&n.has('buildings')&&n.has('places'))return 'protomaps';
 if(!n.size||n.has('streets')||n.has('pois')||n.has('public_transport'))return 'shortbread';
 throw Error('対応していないベクトル地図形式です');
}
const rail=new Set(['rail','railway','transit','subway','tram','light_rail','monorail','narrow_gauge','funicular','disused','preserved']);
const roads=new Set(['motorway','trunk','primary','secondary','tertiary','residential','service','unclassified','road','path','footway','steps','track','pedestrian','cycleway','bridleway','living_street','minor','major','highway','raceway','corridor','sidewalk','crossing']);
function road(p){
 const k=String(p.kind||p.class||''),d=String(p.kind_detail||p.subclass||''),base=d.replace(/_link$/,'');
 if(rail.has(k)||rail.has(d))return {...p,kind:rail.has(d)?d:'rail',rail:true};
 if(k==='ferry'||d==='ferry')return {...p,kind:'ferry'};
 if(k==='aerialway'||d==='aerialway')return {...p,kind:'aerialway'};
 const actual=roads.has(base)?d:roads.has(k.replace(/_link$/,''))?k:'';
 if(!actual)return null;
 return {...p,kind:actual,tunnel:p.tunnel===true||p.tunnel==='yes'||p.brunnel==='tunnel'};
}
function normalize(features,schema){
 if(schema==='shortbread')return features;
 const out=[];
 function push(f,layer,props){out.push({...f,layer,props})}
 for(const f of features){
  const l=f.layer,t=f.type,p={...f.props};
  if(!p.kind&&p.class)p.kind=p.class;
  if(!p['name:ja']&&p['name:ja-Latn']===undefined&&typeof p.name_ja==='string')p['name:ja']=p.name_ja;
  if(l==='roads'||l==='transportation'){
   const r=road(p);if(r&&t===2)push(f,r.kind==='ferry'?'ferries':r.kind==='aerialway'?'aerialways':'streets',r);
   else if(r&&t===3&&['pedestrian','footway','path'].includes(r.kind))push(f,'street_polygons',r);
   continue
  }
  if(l==='transportation_name'){if(t===1||t===2)push(f,'street_labels',p);continue}
  if(l==='building'||l==='buildings'){
   if(t===3)push(f,'buildings',p);
   else if(t===1&&(p.kind==='address'||p.addr_housenumber)){p.housenumber=p.housenumber||p.addr_housenumber;push(f,'addresses',p)}
   continue
  }
  if(l==='water'){if(t===3)push(f,p.kind==='ocean'?'ocean':'water_polygons',p);else if(t===2)push(f,'water_lines',p);else if(t===1)push(f,'water_labels',p);continue}
  if(l==='waterway'){if(t===2)push(f,'water_lines',p);continue}
  if(l==='water_name'){if(t===1||t===2)push(f,'water_labels',p);continue}
  if(l==='earth'){if(t===3)push(f,'land',p);continue}
  if(['landcover','landuse','natural','park'].includes(l)){if(t===3)push(f,l==='landcover'?'landcover':'landuse',p);continue}
  if(l==='boundary'||l==='boundaries'){if(t===2)push(f,'boundaries',p);continue}
  if(l==='place'||l==='places'){if(t===1)push(f,'place_labels',p);continue}
  if(l==='poi'||l==='pois'||l==='aerodrome_label'||l==='mountain_peak'||l==='physical_point'){if(t===1){if(p.kind==='shop'&&p.subclass)p.shop=p.subclass;if(p.subclass&&!p.kind_detail)p.kind_detail=p.subclass;if(p.kind_detail&&p.kind==='shop')p.kind=p.kind_detail;if(p.subclass&&['amenity','tourism','historic','railway','leisure'].includes(p.kind))p[p.kind]=p.subclass;push(f,'pois',p)}continue}
  if(l==='housenumber'&&t===1){push(f,'addresses',p);continue}
 }
 return out
}
const api={identify,normalize};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_TILE_SCHEMA=api;
})();
