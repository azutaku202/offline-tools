'use strict';
// Synthetic fixtures only. They are never shipped as geographic data.
// Run with Node: node tests/map-detail-baseline.cjs
const assert = (v,m)=>{if(!v)throw Error(m)};
const same=(a,b,m)=>assert(JSON.stringify(a)===JSON.stringify(b),m);
const cat=(...parts)=>{const b=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){b.set(p,i);i+=p.length}return b};
const vi=n=>{assert(Number.isSafeInteger(n)&&n>=0,'fixture varint');const a=[];while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n);return Uint8Array.from(a)};
const seq=(...n)=>cat(...n.map(vi));
const field=(n,b)=>cat(vi(n*8+2),vi(b.length),b);
const num=(n,v)=>seq(n*8,v);
const zz=n=>n<0?-2*n-1:2*n;
const utf8=s=>Uint8Array.from([...encodeURIComponent(s).replace(/%([0-9A-F]{2})/g,(_,x)=>String.fromCharCode(parseInt(x,16)))].map(c=>c.charCodeAt(0)));
function crc(b){let c=-1;for(const n of b){c^=n;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function gzip(b){assert(b.length<65536,'fixture gzip length');const t=new Uint8Array(8),v=new DataView(t.buffer);v.setUint32(0,crc(b),true);v.setUint32(4,b.length,true);const n=b.length;return cat(Uint8Array.of(31,139,8,0,0,0,0,0,0,255,1,n&255,n>>>8,(~n)&255,((~n)>>>8)&255),b,t)}
function feature(type,coords){return cat(field(2,seq(0,0)),num(3,type),field(4,seq(...coords)))}
function layer(name,key,value,feat){return field(3,cat(field(1,utf8(name)),field(2,feat),field(3,utf8(key)),field(4,field(1,utf8(value))),num(5,4096),num(15,2)))}
function tile(label){return cat(
  layer('pois','name',label,feature(1,[9,zz(2048),zz(2048)])),
  layer('streets','kind','residential',feature(2,[9,zz(512),zz(1024),10,zz(3072),0])),
  layer('buildings','kind','building',feature(3,[9,zz(1000),zz(1000),26,zz(500),0,0,zz(500),zz(-500),0,15]))
)}
// PMTiles header and directory are built without using the reader's encoder.
function fixture(api,gz){
  const z=14,x=14550,y=6500,id=api.tileId(z,x,y),id2=api.tileId(z,x+1,y);
  const first=tile('検証点A'),second=tile('検証点B'),enc=gz?gzip:b=>b;
  const a=enc(first),b=enc(second);
  const rows=[{id,run:1,len:a.length,off:0},{id:id2,run:1,len:b.length,off:a.length}].sort((u,v)=>u.id-v.id);
  const dir=enc(seq(2,rows[0].id,rows[1].id-rows[0].id,1,1,rows[0].len,rows[1].len,rows[0].off+1,rows[1].off+1));
  const meta=enc(utf8(JSON.stringify({vector_layers:[{id:'pois'},{id:'streets'},{id:'buildings'}],timestamp:'2026-01-01'})));
  const h=new Uint8Array(127),v=new DataView(h.buffer);h.set(utf8('PMTiles'));h[7]=3;
  const ro=127,mo=ro+dir.length,lo=mo+meta.length,to=lo;
  for(const [o,n] of [[8,ro],[16,dir.length],[24,mo],[32,meta.length],[40,lo],[48,0],[56,to],[64,a.length+b.length],[72,2],[80,2],[88,2]])v.setUint32(o,n,true);
  h[96]=1;h[97]=gz?2:1;h[98]=gz?2:1;h[99]=1;h[100]=h[101]=z;
  const n=2**z,lon=i=>i/n*360-180,lat=i=>Math.atan(Math.sinh(Math.PI*(1-2*i/n)))*180/Math.PI;
  const bounds=[lon(x),lat(y+1),lon(x+2),lat(y)];bounds.forEach((p,i)=>v.setInt32(102+4*i,Math.round(p*1e7),true));
  h[118]=z;v.setInt32(119,Math.round(lon(x+.5)*1e7),true);v.setInt32(123,Math.round(lat(y+.5)*1e7),true);
  return {raw:cat(h,dir,meta,a,b),z,x,y,to,a,b,expected:[lon(x+.5),lat(y+.5)]};
}
function tracked(raw){const reads=[];return {reads,blob:{size:raw.length,slice(s,e){reads.push([s,e]);return{async arrayBuffer(){return raw.slice(s,e).buffer}}}}}}
async function rejects(fn,m){let rejected=false;try{await fn()}catch{rejected=true}assert(rejected,m)}
async function run(api){
  same([api.tileId(0,0,0),api.tileId(1,0,0),api.tileId(1,0,1),api.tileId(1,1,1),api.tileId(1,1,0)],[0,1,2,3,4],'known Hilbert IDs');
  const report=[];
  for(const gz of [false,true]){
    const f=fixture(api,gz),t=tracked(f.raw),a=await new api.Archive(t.blob).init();
    assert(t.reads.every(([s,e])=>e<=f.to),'initialization fetched tile data');
    const initReads=t.reads.length;
    const features=await a.tile(f.z,f.x,f.y);
    same(features.map(q=>q.layer),['pois','streets','buildings'],'decoded layers');
    same(features[0].paths,[[[2048,2048]]],'point geometry');
    same(features[1].paths,[[[512,1024],[3584,1024]]],'line geometry');
    same(features[2].paths,[[[1000,1000],[1500,1000],[1500,1500],[1000,1500],[1000,1000]]],'polygon geometry');
    same(t.reads.slice(initReads),[[f.to,f.to+f.a.length]],'first tile must not read second');
    const pts=api.pointRecords(features,f.z,f.x,f.y);
    assert(pts.length===1&&pts[0].name==='検証点A','point record');
    const err=Math.max(...pts[0].p.map((p,i)=>Math.abs(p-f.expected[i])));
    assert(err<1e-10,'projected point coordinate');
    const layers=api.groupLayers394(features);
    assert(layers.get('streets').length===1&&layers.get('buildings').length===1,'drawing layer grouping');
    assert(api.groupLayers394(features)===layers,'grouping cache');
    const other=await a.tile(f.z,f.x+1,f.y);
    same(other[0].props.name,'検証点B','second tile');
    same(t.reads.at(-1),[f.to+f.a.length,f.to+f.a.length+f.b.length],'second byte range');
    const before=t.reads.length;
    assert(await a.tile(f.z,0,0)===null,'missing tile is null');
    assert(t.reads.length===before,'missing tile read bytes');
    const scan=await api.scan394([{id:gz?'gzip':'plain',archive:a,name:'synthetic'}],f.expected,100,{query:'検証点A'});
    assert(scan.items.length===1&&scan.items[0].name==='検証点A'&&scan.errors===0,'offline nearby search');
    const cancelled=await api.scan394([{id:'cancel',archive:a,name:'synthetic'}],f.expected,100,{cancel:()=>true});
    assert(cancelled.cancelled===true&&cancelled.items.length===0,'cancel scan');
    const short=tracked(f.raw.slice(0,f.raw.length-1));
    await rejects(()=>new api.Archive(short.blob).init(),'truncated archive accepted');
    const bad=f.raw.slice();bad[7]=2;await rejects(()=>new api.Archive(tracked(bad).blob).init(),'bad version accepted');
    const badOffset=f.raw.slice();new DataView(badOffset.buffer).setUint32(56,0xffffffff,true);
    await rejects(()=>new api.Archive(tracked(badOffset).blob).init(),'bad offset accepted');
    if(gz){const corrupt=f.raw.slice();corrupt[f.to+f.a.length-8]^=1;const ca=await new api.Archive(tracked(corrupt).blob).init();await rejects(()=>ca.tile(f.z,f.x,f.y),'bad gzip checksum accepted')}
    report.push({compression:gz?'gzip':'none',bytes:f.raw.length,initReads,firstTileBytes:f.a.length,features:features.length,pointErrorDeg:err,searchMatches:scan.items.length,missingTileNoRead:true,invalidArchivesRejected:gz?4:3});
  }
  await rejects(async()=>api.decodeTile(Uint8Array.of(26,99,1)),'truncated protobuf accepted');
  return report;
}
module.exports={run};
if(require.main===module){
  global.pako=require('../map-inflate393.js');
  run(require('../map-detail393.js')).then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e);process.exitCode=1});
}
