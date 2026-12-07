'use strict';
// Build exact-coordinate source records and render-only GeoJSON from a frozen,
// bounded Overpass out geom response. Filtered responses are NOT complete maps.
const SCALE=10000000, kinds=new Set(['node','way','relation']);
function check(ok,message){if(!ok)throw new Error(message);}
function id(n){check(Number.isSafeInteger(n)&&n>0,'invalid or unsafe OSM id');return n;}
function integer(n,limit){
  check(typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=limit,'bad coordinate');
  const v=Math.round(n*SCALE);check(v/SCALE===n,'coordinate requires more than 7 decimals');return v;
}
function point(p,reverse=false){
  if(p===null)return null;
  const result={...p};
  for(const [k,limit] of [['lon',180],['lat',90]]) {
    check(Object.hasOwn(p,k),'missing coordinate');
    result[k]=reverse?(check(Number.isSafeInteger(p[k])&&Math.abs(p[k])<=limit*SCALE,'bad integer coordinate'),p[k]/SCALE):integer(p[k],limit);
  }
  return result;
}
function bounds(b,reverse){
  if(!b)return b;
  const v={...b};
  for(const [k,max] of [['minlon',180],['maxlon',180],['minlat',90],['maxlat',90]]) {
    check(Object.hasOwn(b,k),'missing bounds');
    v[k]=reverse?(check(Number.isSafeInteger(b[k])&&Math.abs(b[k])<=max*SCALE,'bad integer bounds'),b[k]/SCALE):integer(b[k],max);
  }
  check(v.minlon<=v.maxlon&&v.minlat<=v.maxlat,'reversed bounds');return v;
}
function transform(e,reverse){
  let o={...e};
  if(Object.hasOwn(e,'lat')||Object.hasOwn(e,'lon'))o=point(o,reverse);
  if(e.bounds)o.bounds=bounds(e.bounds,reverse);
  if(e.center)o.center=point(e.center,reverse);
  if(e.geometry)o.geometry=e.geometry.map(p=>point(p,reverse));
  if(e.members)o.members=e.members.map(m=>transform(m,reverse));
  return o;
}
function validate(payload){
  check(payload&&typeof payload.retrieved_at==='string'&&Array.isArray(payload.data?.elements)&&!payload.data.remark,'missing or incomplete response');
  check(payload.data.osm3s?.timestamp_osm_base&&/ODbL/.test(payload.data.osm3s?.copyright||''),'missing OSM source attribution');
  const known=new Map(),ids=new Set(),counts={node:0,way:0,relation:0},layers={},missing=[];
  let vertexCount=0,relationVertices=0;
  function remember(n,p){
    id(n);const v=point(p),prev=known.get(n);
    check(!prev||(prev.lat===v.lat&&prev.lon===v.lon),'conflicting node coordinates: '+n);
    known.set(n,v);
  }
  for(const e of payload.data.elements){
    check(kinds.has(e.type),'unknown element type');id(e.id);
    const k=e.type+'/'+e.id;check(!ids.has(k),'duplicate element '+k);ids.add(k);counts[e.type]++;
    check(e.tags&&Object.values(e.tags).every(t=>typeof t==='string'),'invalid tags');
    for(const t of ['highway','building','landuse','leisure','waterway','railway','ele'])if(Object.hasOwn(e.tags,t))layers[t]=(layers[t]||0)+1;
    transform(e,false);
    if(e.type==='node')remember(e.id,e);
    if(e.type==='way'){
      check(Array.isArray(e.nodes)&&Array.isArray(e.geometry)&&e.nodes.length>=2&&e.nodes.length===e.geometry.length,'incomplete way '+e.id);
      e.nodes.forEach((n,i)=>{check(e.geometry[i]!==null,'missing way geometry');remember(n,e.geometry[i]);vertexCount++;});
    }
    if(e.type==='relation'){
      check(Array.isArray(e.members),'missing relation members');
      for(const m of e.members){
        check(kinds.has(m.type)&&typeof m.role==='string','invalid relation member');id(m.ref);
        if(m.geometry)relationVertices+=m.geometry.filter(Boolean).length;
      }
    }
  }
  for(const e of payload.data.elements)if(e.type==='relation')for(const m of e.members)if(!ids.has(m.type+'/'+m.ref))missing.push([e.id,m.type,m.ref,m.role]);
  return {counts,layers,uniqueKnownNodes:known.size,wayVertices:vertexCount,relationGeometryVertices:relationVertices,missingRelationMembers:missing};
}
function normalize(payload){
  const report=validate(payload);
  return {schemaVersion:1,coordinateScale:SCALE,source:{license:'ODbL-1.0',attribution:'OpenStreetMap contributors',coverage:'filtered Overpass query, not exhaustive'},report,original:{...payload,data:{...payload.data,elements:payload.data.elements.map(e=>transform(e,false))}}};
}
function restore(pack){
  check(pack.schemaVersion===1&&pack.coordinateScale===SCALE,'unsupported format');
  return {...pack.original,data:{...pack.original.data,elements:pack.original.data.elements.map(e=>transform(e,true))}};
}
function geojson(pack){
  const data=restore(pack);const layers={},omitted=[];
  function add(layer,e,geometry,kind){
    const f={type:'Feature',properties:{...e.tags,osm_type:e.type,osm_id:String(e.id),kind:kind||''},geometry};
    (layers[layer]??=[]).push(f);
  }
  for(const e of data.data.elements){
    const t=e.tags;
    if(e.type==='relation'){
      omitted.push({type:e.type,id:e.id,reason:'relation geometry retained in source pack; multipolygon assembly not implemented'});
      continue;
    }
    if(e.type==='node'){
      add('pois',e,{type:'Point',coordinates:[e.lon,e.lat]},t.amenity||t.shop||t.leisure||t.place||t.tourism||t.natural||'');
      continue;
    }
    const c=e.geometry.map(p=>[p.lon,p.lat]);
    const closed=e.nodes[0]===e.nodes.at(-1);
    const poly=closed&&c.length>=4&&new Set(c.slice(0,-1).map(p=>p.join(','))).size>=3;
    const line={type:'LineString',coordinates:c},area={type:'Polygon',coordinates:[c]};
    let used=false;
    if(t.highway&&t.area!=='yes'){add('streets',e,line,t.highway);used=true;}
    if(t.railway){add('streets',e,line,t.railway);used=true;}
    if(t.waterway){add('water_lines',e,line,t.waterway);used=true;}
    if(t.building||t['building:part']){if(poly){add('buildings',e,area,t.building||t['building:part']);used=true;}}
    if(t.natural==='water'||t.water){if(poly){add('water_polygons',e,area,t.water||t.natural);used=true;}}
    if(t.landuse||t.leisure||t.natural){if(poly){add('landuse',e,area,t.landuse||t.leisure||t.natural);used=true;}}
    if(!used)omitted.push({type:e.type,id:e.id,reason:'no supported render geometry; retained in source pack'});
  }
  return {layers:Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,{type:'FeatureCollection',features:v}])),omitted};
}
if(typeof module!=='undefined'&&module.exports)module.exports={normalize,restore,validate,geojson};
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
  const [, ,input,expected,out]=process.argv;
  check(input&&/^[0-9a-f]{40}$/.test(expected||'')&&out,'usage: node scripts/map_osm_overpass.cjs input.json expected-git-blob-sha output-dir');
  const b=fs.readFileSync(input);
  check(b.length<=128*1024*1024,'input exceeds 128 MiB');
  const hash=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  check(hash===expected,'input blob SHA mismatch');
  const p=JSON.parse(b.toString('utf8')),pack=normalize(p),back=restore(pack);
  require('node:assert/strict').deepEqual(back,p);
  const g=geojson(pack);
  fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'exact.json'),JSON.stringify(pack)+'\n');
  for(const [k,v] of Object.entries(g.layers))fs.writeFileSync(path.join(out,k+'.geojson'),JSON.stringify(v)+'\n');
  const report={...pack.report,renderCounts:Object.fromEntries(Object.entries(g.layers).map(([k,v])=>[k,v.features.length])),omitted:g.omitted,sourceBlob:hash};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}
