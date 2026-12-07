'use strict';
// Line-clipped development pilot; polygons remain whole across tiles.
// Source coordinates remain separate from the render tiles.
const clip=require('./map_tile_clip.cjs');
const E=4096,check=(v,m)=>{if(!v)throw Error(m)};
const cat=(...a)=>{const o=new Uint8Array(a.reduce((s,b)=>s+b.length,0));let p=0;for(const b of a){o.set(b,p);p+=b.length}return o};
const vi=n=>{check(Number.isSafeInteger(n)&&n>=0,'invalid varint');const a=[];while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n);return Uint8Array.from(a)};
const seq=a=>cat(...a.map(vi)),zz=n=>n<0?-2*n-1:2*n;
const f=(n,b)=>cat(vi(n*8+2),vi(b.length),b),u=(n,v)=>seq([n*8,v]),utf=s=>new TextEncoder().encode(s);
const xy=(p,z)=>{const n=2**z*E;return [(p[0]+180)/360*n,(1-Math.asinh(Math.tan(p[1]*Math.PI/180))/Math.PI)*n/2]};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function tileId(z,x,y){let n=2**z,d=(n*n-1)/3;for(let s=n/2;s>=1;s/=2){const rx=(x&s)?1:0,ry=(y&s)?1:0;d+=s*s*((3*rx)^ry);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}}return d}
const key=(layer,p)=>layer+'/'+p.osm_type+'/'+p.osm_id+'/'+p.kind;
function project(feature,z){
 const type={Point:1,LineString:2,Polygon:3}[feature.geometry.type];check(type,'unsupported geometry');
 const c=type===1?[feature.geometry.coordinates]:type===2?feature.geometry.coordinates:feature.geometry.coordinates[0];
 const g=c.map(p=>xy(p,z)),q=[];let error=0;
 for(const p of g){const v=p.map(Math.round);error=Math.max(error,Math.hypot(v[0]-p[0],v[1]-p[1]));if(!q.length||!same(q[q.length-1],v))q.push(v)}
 if(type===3){check(same(g[0],g[g.length-1]),'unclosed ring');if(q.length>1&&same(q[0],q[q.length-1]))q.pop();
  if(q.length<3||new Set(q.map(p=>p.join(','))).size<3)return {collapsed:true,error};
  let a=0;const b=q[0];for(let i=0;i<q.length;i++){const p=q[i],r=q[(i+1)%q.length];a+=(p[0]-b[0])*(r[1]-b[1])-(r[0]-b[0])*(p[1]-b[1])}
  if(!a)return {collapsed:true,error};if(a<0)q.reverse();
 }else if(type===2&&q.length<2)return {collapsed:true,error};
 return {type,q,error,box:[Math.min(...g.map(p=>p[0])),Math.min(...g.map(p=>p[1])),Math.max(...g.map(p=>p[0])),Math.max(...g.map(p=>p[1]))]};
}
function geom(type,q){
 let x=0,y=0;const a=[9],step=p=>{a.push(zz(p[0]-x),zz(p[1]-y));x=p[0];y=p[1]};
 step(q[0]);if(type!==1){a.push((q.length-1)*8+2);for(const p of q.slice(1))step(p);if(type===3)a.push(15)}return seq(a);
}
function mvt(layers){
 const out=[];
 for(const [name,features] of layers){
  const keys=new Map(),vals=new Map(),rows=[];
  for(const q of features){const tags=[];for(const k of Object.keys(q.props).sort()){
   const v=q.props[k];check(typeof v==='string','non-string tag');if(!keys.has(k))keys.set(k,keys.size);if(!vals.has(v))vals.set(v,vals.size);tags.push(keys.get(k),vals.get(v));
  }rows.push(f(2,cat(f(2,seq(tags)),u(3,q.type),f(4,geom(q.type,q.q)))))}
  out.push(f(3,cat(f(1,utf(name)),...rows,...[...keys.keys()].map(k=>f(3,utf(k))),...[...vals.keys()].map(v=>f(4,f(1,utf(v)))),u(5,E),u(15,2))));
 }return cat(...out);
}
function build(rendered,spec,compress){
 const enc=compress||((b)=>b),tiles=[],stats=[];
 for(let z=14;z<=16;z++){
  const b=spec.queryBounds,box=[...xy([b[0],b[3]],z),...xy([b[2],b[1]],z)],index=new Map(),collapsed=[],outside=[];let error=0,total=0;
  for(const [layer,fc] of Object.entries(rendered.layers))for(const feature of fc.features){
   const id=key(layer,feature.properties),p=project(feature,z);error=Math.max(error,p.error);
   if(p.collapsed){collapsed.push(id);continue}
   const a=[Math.max(p.box[0],box[0]),Math.max(p.box[1],box[1]),Math.min(p.box[2],box[2]),Math.min(p.box[3],box[3])];
   if(a[0]>a[2]||a[1]>a[3]){outside.push(id);continue}
   total++;const [x0,y0,x1,y1]=a.map(n=>Math.floor(n/E));check((x1-x0+1)*(y1-y0+1)<=256,'feature exceeds pilot');
   for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
    const k=x+'/'+y;if(!index.has(k))index.set(k,{x,y,layers:new Map()});const t=index.get(k);
    if(!t.layers.has(layer))t.layers.set(layer,[]);
    const pieces=clip.tileParts(p.type,p.q,x,y,E,8);
    for(const q of pieces)t.layers.get(layer).push({type:p.type,props:feature.properties,q});
   }
  }
  check(index.size<=256,'too many pilot tiles');
  for(const t of index.values()){for(const [k,v] of t.layers)if(!v.length)t.layers.delete(k);if(!t.layers.size)continue;const raw=mvt(t.layers);check(raw.length<=16*1024*1024,'oversized tile');tiles.push({...t,z,id:tileId(z,t.x,t.y),raw,data:enc(raw)})}
  stats.push({z,features:total,tiles:tiles.filter(t=>t.z===z).length,collapsed,outside,maxProjectedQuantizationMetres:error*2*Math.PI*6371008.8/(2**z*E)});
 }
 tiles.sort((a,b)=>a.id-b.id);check(tiles.length>0,'empty archive');let off=0,last=0;
 const dir=enc(seq([tiles.length,...tiles.map(t=>{const d=t.id-last;last=t.id;return d}),...tiles.map(()=>1),...tiles.map(t=>t.data.length),...tiles.map((t,i)=>{const d=i===0?off+1:0;off+=t.data.length;return d})]));
 const meta=enc(utf(JSON.stringify({name:'Filtered OSM development sample: '+spec.name,attribution:'OpenStreetMap contributors (ODbL 1.0)',description:'Filtered sample, not complete coverage or routing data','osm:timestamp':spec.osmBase,vector_layers:Object.keys(rendered.layers).map(id=>({id,fields:{}}))})));
 const h=new Uint8Array(127),v=new DataView(h.buffer);h.set(utf('PMTiles'));h[7]=3;
 const ro=127,mo=ro+dir.length,to=mo+meta.length;check(mo<=16384,'root too large');
 for(const [i,n] of [[8,ro],[16,dir.length],[24,mo],[32,meta.length],[40,to],[48,0],[56,to],[64,off],[72,tiles.length],[80,tiles.length],[88,tiles.length]]){check(n<2**32,'archive too large');v.setUint32(i,n,true)}
 h[96]=1;h[97]=h[98]=compress?2:1;h[99]=1;h[100]=14;h[101]=16;
 spec.queryBounds.forEach((n,i)=>v.setInt32(102+4*i,Math.round(n*1e7),true));h[118]=16;
 v.setInt32(119,Math.round((spec.queryBounds[0]+spec.queryBounds[2])*5e6),true);v.setInt32(123,Math.round((spec.queryBounds[1]+spec.queryBounds[3])*5e6),true);
 return {bytes:cat(h,dir,meta,...tiles.map(t=>t.data)),tiles,stats,to};
}
async function verify(api,pilot){
 const reads=[],raw=pilot.bytes,blob={size:raw.length,slice(s,e){reads.push([s,e]);return{async arrayBuffer(){return raw.slice(s,e).buffer}}}};
 const a=await new api.Archive(blob).init();check(reads.every(r=>r[1]<=pilot.to),'eager tile loading');const initReads=reads.length;
 let copies=0,vertices=0;
 for(const t of pilot.tiles){
  check(api.tileId(t.z,t.x,t.y)===t.id,'tile ID mismatch');
  const before=reads.length,out=await a.tile(t.z,t.x,t.y);check(reads.length===before+1&&reads[before][1]-reads[before][0]===t.data.length,'not range loaded');
  const expected=[...t.layers].flatMap(([layer,fs])=>fs.map(q=>({...q,layer})));
  check(out.length===expected.length,'feature count mismatch');
  for(let i=0;i<out.length;i++){const q=out[i],e=expected[i];check(q.layer===e.layer&&q.type===e.type&&q.extent===E,'layer/type mismatch');
   check(Object.keys(e.props).length===Object.keys(q.props).length&&Object.keys(e.props).every(k=>e.props[k]===q.props[k]),'attribute mismatch');
   const g=e.type===3?[...e.q,e.q[0]]:e.q;check(JSON.stringify(q.paths)===JSON.stringify([g]),'geometry mismatch');copies++;vertices+=g.length;
  }
 }
 const prev=reads.length;check(await a.tile(0,0,0)===null&&reads.length===prev,'missing tile read');
 return {initReads,tiles:pilot.tiles.length,copies,vertices,rangeReadChecks:pilot.tiles.length};
}
module.exports={build,verify,tileId};
if(typeof require!=='undefined'&&require.main===module){
 const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),zlib=require('node:zlib');
 const {normalize,restore,geojson}=require('./map_osm_overpass.cjs'),manifest=require('../map-samples/OSM-20261011.json');
 global.pako=require('../map-inflate393.js');const reader=require('../map-detail393.js');
 const [region,input,out]=process.argv.slice(2),spec=manifest.reports.find(x=>x.name===region);
 check(spec&&input&&out&&!fs.existsSync(out),'usage: node scripts/map_pmtiles_pilot.cjs tokyo|kyoto frozen.json new-output-dir');
 const raw=fs.readFileSync(input);check(raw.length<=128*1024*1024,'input too large');
 check(crypto.createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex')===spec.sourceBlob,'source hash mismatch');
 const original=JSON.parse(raw.toString('utf8')),pack=normalize(original);require('node:assert/strict').deepEqual(restore(pack),original);
 const rendered=geojson(pack),plain=build(rendered,spec),gzip=build(rendered,spec,b=>zlib.gzipSync(b,{level:6}));
 (async()=>{const verification=await verify(reader,gzip);await verify(reader,plain);
  const report={region,sourceBlob:spec.sourceBlob,sourceURL:spec.sourceURL,osmBase:spec.osmBase,license:'ODbL-1.0',attribution:'OpenStreetMap contributors',coverage:'filtered sample only',sourceBytes:raw.length,plainBytes:plain.bytes.length,gzipBytes:gzip.bytes.length,stats:gzip.stats,verification,renderOmissions:rendered.omitted,sha256:crypto.createHash('sha256').update(gzip.bytes).digest('hex')};
  fs.mkdirSync(out);fs.writeFileSync(path.join(out,'sample.pmtiles'),gzip.bytes);fs.writeFileSync(path.join(out,'exact.json'),JSON.stringify(pack)+'\n');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 })().catch(e=>{console.error(e);process.exitCode=1});
}
