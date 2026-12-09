'use strict';
async function run({lib,schema,packApi,reader,blob,source}){
 const check=(v,m)=>{if(!v)throw Error(m)};let n=0;const pass=(v,m)=>{check(v,m);n++};
 const reject=async(fn,m)=>{let r=false;try{await fn()}catch(e){r=true}pass(r,m)};
 const chunks=new Map();let active=null,writes=0,reads=0,quota=Infinity,fail=false;
 const adapter={getActive:async()=>active,getBlob:async k=>{reads++;return chunks.get(k)},putBlob:async(k,b)=>{if(fail)throw Error('write failure');chunks.set(k,b);writes++},activate:async(old,next)=>{if(JSON.stringify(old)!==JSON.stringify(active))return false;active=next;return true}};
 const opts={adapter,packApi,Archive:reader.Archive,estimate:async()=>({quota,usage:0})};
 const original=blob([source]);original.name='pilot.pmtiles';
 const a=await new reader.Archive(original).init();
 pass(a.schema==='shortbread','old archive schema');
 const padded=blob([source,new Uint8Array(lib.CHUNK-source.length),Uint8Array.of(7,8,9,10)]);padded.name='two-chunk.pmtiles';
 const manifest=await lib.installFile(padded,opts);
 pass(manifest.packs.length===2&&writes===2,'two chunks installed');
 const rec=await lib.open(opts);pass(rec.managed&&rec.blob.size===padded.size,'reopen active');
 pass(String(new Uint8Array(await rec.blob.slice(lib.CHUNK-2,lib.CHUNK+4).arrayBuffer()))==='0,0,7,8,9,10','cross chunk exact');
 const [lon,lat]=a.h.center,z=16,x=Math.floor((lon+180)/360*2**z),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*2**z/2);
 const t=await rec.archive.tile(z,x,y),oldTile=await a.tile(z,x,y);pass(t?.length>0&&JSON.stringify(t)===JSON.stringify(oldTile),'real pilot tile roundtrip');
 // A shared in-flight read must touch each chunk only once and preserve boundary bytes.
 const readGate=[],gateAdapter={getBlob:k=>new Promise(resolve=>readGate.push(()=>resolve(chunks.get(k))))},fast=lib.virtualBlob(manifest,gateAdapter,packApi);
 const cross=fast.slice(lib.CHUNK-2,lib.CHUNK+4).arrayBuffer(),overlap=fast.slice(lib.CHUNK-1,lib.CHUNK+2).arrayBuffer();
 pass(readGate.length===2,'parallel cross-chunk reads with duplicate work eliminated');readGate.splice(0).forEach(fn=>fn());
 pass(String(new Uint8Array(await cross))==='0,0,7,8,9,10','parallel exact bytes');pass(String(new Uint8Array(await overlap))==='0,7,8','overlap exact bytes');
 pass((await fast.slice(0,0).arrayBuffer()).byteLength===0,'zero-length read');
 fast.release();const after=fast.slice(0,1).arrayBuffer();pass(readGate.length===1,'release discards cached chunks');readGate.splice(0).forEach(fn=>fn());await after;
 const priorWrites=writes;await lib.installFile(padded,opts);pass(writes===priorWrites,'reuse');
 const changed=blob([source,new Uint8Array(lib.CHUNK-source.length),Uint8Array.of(7,8,9,11)]);changed.name='changed.pmtiles';
 quota=0;await reject(()=>lib.installFile(changed,opts),'quota refusal');quota=Infinity;pass(active.datasetVersion===manifest.datasetVersion,'old version intact');
 fail=true;await reject(()=>lib.installFile(changed,opts),'write failure');fail=false;pass(active.datasetVersion===manifest.datasetVersion,'failed write old version');
 await reject(()=>lib.installFile(changed,{...opts,signal:{aborted:true}}),'cancel');
 const newer=await lib.installFile(changed,opts);pass(newer.datasetVersion!==manifest.datasetVersion,'identity includes later chunks');
 pass(writes===priorWrites+1,'unchanged chunk reused');
 const next=await lib.open(opts);pass(String(new Uint8Array(await next.blob.slice(lib.CHUNK,lib.CHUNK+4).arrayBuffer()))==='7,8,9,11','updated chunk');
 const second=newer.packs[1];chunks.set(second.sha256,blob([Uint8Array.of(0,0,0,0)]));const corrupt=await lib.open(opts);
 await reject(()=>corrupt.blob.slice(lib.CHUNK,lib.CHUNK+4).arrayBuffer(),'same-length corruption');
 chunks.delete(second.sha256);const missing=await lib.open(opts);
 await reject(()=>missing.blob.slice(lib.CHUNK,lib.CHUNK+4).arrayBuffer(),'missing chunk');
 await reject(()=>missing.blob.slice(-1,1),'negative range');
 await reject(()=>missing.blob.slice(0,missing.blob.size+1),'oversize range');
 await lib.installFile(changed,opts);pass((await packApi.store(adapter).audit()).ready,'repair');
 // Validate addressing beyond the former 256 MiB limit without allocating a national dataset.
 const many={...newer,archive:{...newer.archive,bytes:lib.CHUNK*34+4},packs:Array.from({length:35},(_,i)=>({...newer.packs[i===34?1:0],id:'part-'+i,file:'part-'+i+'.bin'}))};
 const huge=lib.virtualBlob(many,adapter,packApi);pass(huge.size>256*1024*1024,'large address space');
 pass(String(new Uint8Array(await huge.slice(34*lib.CHUNK,34*lib.CHUNK+4).arrayBuffer()))==='7,8,9,11','read past 256 MiB');
 for(const [kind,ids] of [['openmaptiles',['transportation','building','place']],['protomaps',['roads','buildings','places']],['shortbread',['streets','pois']]])pass(schema.identify({vector_layers:ids.map(id=>({id}))})===kind,'identify '+kind);
 await reject(()=>schema.identify({vector_layers:[{id:'unknown'}]}),'unknown schema');
 const feat=(layer,type,props)=>({layer,type,props,paths:[[[1,2],[3,4]]],extent:4096});
 const om=schema.normalize([feat('transportation',2,{class:'path',subclass:'footway'}),feat('transportation',2,{class:'rail'}),feat('building',3,{}),feat('water',3,{class:'lake'}),feat('poi',1,{class:'shop',subclass:'supermarket',name_ja:'店'}),feat('place',1,{name:'町'}),feat('mountain_peak',1,{ele:100})],'openmaptiles');
 pass(om.map(f=>f.layer).join(',')==='streets,streets,buildings,water_polygons,pois,place_labels,pois'&&om[0].props.kind==='footway'&&om[1].props.rail===true&&om[4].props['name:ja']==='店','OpenMapTiles translation');
 const pm=schema.normalize([feat('roads',2,{kind:'major_road',kind_detail:'primary'}),feat('roads',2,{kind:'rail',kind_detail:'subway'}),feat('buildings',3,{}),feat('water',2,{kind:'water'}),feat('places',1,{name:'町'})],'protomaps');
 pass(pm.length===5&&pm[0].props.kind==='primary'&&pm[1].props.rail&&pm[3].layer==='water_lines','Protomaps translation');
 return {checks:n,realTileFeatures:t.length,writes,adapterReads:reads,largeAddressBytes:huge.size};
}
module.exports={run};
if(typeof require!=='undefined'&&require.main===module){
 const lib=require('../map-large-archive.js'),schema=require('../map-tile-schema.js'),packApi=require('../map-pack-store.js');
 if(!global.crypto)global.crypto=require('node:crypto').webcrypto;global.pako=require('../map-inflate393.js');
 const reader=require('../map-detail393.js'),fs=require('node:fs'),vm=require('node:vm'),window={};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../map-pilot-tokyo.js'),'utf8'),{window});
 run({lib,schema,packApi,reader,blob:parts=>new Blob(parts),source:Buffer.from(window.OFFLINE_PILOT_DATA[0].base64,'base64')}).then(console.log).catch(e=>{console.error(e);process.exitCode=1});
}
