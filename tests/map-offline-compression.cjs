'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
if(!global.crypto)global.crypto=crypto.webcrypto;
const pack=require('../map-pack-store.js'),compression=require('../map-adaptive-storage.js'),dl=require('../map-japan-download.js'),meta=require('../map-japan-download.json');
async function run(){
 assert.equal(compression.supported(),true);
 const raw=new Blob([new Uint8Array(2*1024*1024).fill(42)]);
 const hash=await pack.digest(raw),compressed=await compression.choose(raw,pack.digest,hash);
 assert.equal(compressed.type,compression.TYPE);assert.ok(compressed.size<raw.size*.08);
 assert.equal(await pack.digest(await compression.unpack(compressed)),hash);
 const random=new Blob([crypto.randomBytes(1024*1024)]);
 assert.equal(await compression.choose(random,pack.digest,await pack.digest(random)),random,'keep incompressible input');
 assert.equal(await compression.choose(raw,pack.digest,hash,{canCompress:false}),raw,'fallback');
 const corrupted=new Blob([Uint8Array.of(0,1,2,3)],{type:compression.TYPE});
 await assert.rejects(()=>compression.unpack(corrupted));
 const chunks=new Map();let active=null;
 const adapter={getActive:async()=>active,getBlob:async k=>chunks.get(k),putBlob:async(k,b)=>chunks.set(k,b),activate:async(prev,next)=>{if(JSON.stringify(prev)!==JSON.stringify(active))return false;active=next;return true}};
 const wrapped=compression.wrap(adapter,pack);
 const p={id:'part-0',file:'part-0.bin',bytes:raw.size,sha256:hash,bounds:[122,20,154,46]};
 const manifest={schemaVersion:1,datasetVersion:'test',source:{attribution:'fixture',license:'test'},packs:[p]};
 let verified=0;
 await pack.store(wrapped).install(manifest,{load:async()=>raw,onVerify:v=>verified=v.bytes});
 assert.equal(verified,raw.size);assert.equal(chunks.get(hash).type,compression.TYPE);
 assert.equal(await pack.digest(await wrapped.getBlob(hash)),hash);
 assert.equal((await pack.store(wrapped).audit()).ready,true);
 assert.ok((await wrapped.stats()).stored<raw.size*.08);
 // An already stored uncompressed archive can be optimized in place.
 chunks.set(hash,raw);let reports=[];
 const result=await wrapped.optimize({onProgress:v=>reports.push(v)});
 assert.equal(result.changed,1);assert.equal(reports.length,1);assert.equal((await pack.store(wrapped).audit()).ready,true);
 await assert.rejects(()=>wrapped.optimize({signal:{aborted:true}}));
 chunks.set(hash,corrupted);assert.equal((await pack.store(wrapped).audit()).ready,false);
 const window={};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../map-japan-metadata.js'),'utf8'),{window});
 assert.equal(JSON.stringify(window.OFFLINE_JAPAN_METADATA),JSON.stringify(meta),'offline metadata identical');
 const files=meta.manifest.releaseParts.map(x=>({name:x.file,size:x.bytes}));
 assert.equal(dl.localFiles(meta,files).size,3);
 assert.throws(()=>dl.localFiles(meta,[{...files[0],size:1}]));
 assert.throws(()=>dl.localFiles(meta,[files[0],files[0]]));
 assert.throws(()=>dl.localFiles(meta,[{name:'other',size:1}]));
 const captured={};const local=await dl.openSaved({lib:{open:async x=>{Object.assign(captured,x);return 'saved archive'}},adapter,packApi:pack,Archive:class{}});
 assert.equal(local,'saved archive');assert.equal(captured.adapter,adapter);
 // Exercise whole-install orchestrator without allocating 2.64 GB or invoking fetch.
 const real=dl.prepare(meta,pack);
 assert.equal(real.manifest.packs.length,316);
 assert.equal(real.manifest.packs.reduce((n,p)=>n+p.bytes,0),dl.TOTAL);
 const sliceCalls=[],localParts=files.map(f=>({...f,slice(a,b){sliceCalls.push([f.name,a,b]);return {size:b-a}}}));
 let verifiedActivation=false,staged=0;
 const fakeApi={...pack,store:facade=>({install:async(m,opts)=>{
  assert.equal(m.packs.length,316);
  for(const p of [m.packs[0],m.packs[128],m.packs[256],m.packs[315]]){const b=await opts.load(p);assert.equal(b.size,p.bytes);staged++}
  await facade.activate(null,m);opts.onVerify({bytes:dl.TOTAL});
 }})};
 const fakeLib={sourceInfo:m=>m,virtualBlob:()=>({})};
 class Archive{async init(){this.schema='protomaps';this.h={bounds:meta.header.bounds};return this}}
 const result2=await dl.installLocal(meta,localParts,{packApi:fakeApi,lib:fakeLib,Archive,adapter:{activate:async()=>{verifiedActivation=true;return true}}});
 assert.equal(result2.datasetVersion,dl.VERSION);assert.equal(staged,4);assert.equal(verifiedActivation,true);
 assert.deepEqual(sliceCalls[3],[files[2].name,494927872,497324054]);
 console.log('offline whole archive, local parts, lossless compression, raw fallback, corruption and resume checks passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
