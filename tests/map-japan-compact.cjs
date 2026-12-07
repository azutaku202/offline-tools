'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
global.pako=require('../map-inflate393.js');if(!global.crypto)global.crypto=crypto.webcrypto;
const compact=require('../map-japan-compact.js'),pack=require('../map-pack-store.js'),lib=require('../map-large-archive.js'),{Archive}=require('../map-detail393.js');
const w={};vm.runInNewContext(fs.readFileSync('map-japan-compact-meta.js','utf8'),{window:w});
const meta=w.OFFLINE_COMPACT_META,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function run(){
 const m=compact.prepare(meta,pack,lib),total=m.archive.bytes;
 assert.equal(total,573505015);assert.equal(m.packs.length,69);assert.equal(meta.sha256,'db9da45f036d6d5ddc6d67460a8cdb1df67bd6fa2a69554f0d385ec373f586a1');
 const h=crypto.createHash('sha256'),files=new Map();
 for(const p of m.packs){const b=fs.readFileSync(p.file);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);h.update(b);files.set(p.sha256,p)}
 assert.equal(h.digest('hex'),meta.sha256);
 const base='https://azutaku202.github.io/offline-tools/map39.html',staged=new Set();
 let active=null,requests=0;
 const adapter={getActive:async()=>active,getBlob:async key=>staged.has(key)?new Blob([fs.readFileSync(files.get(key).file)]):undefined,putBlob:async(key,b)=>{assert.equal(await pack.digest(b),key);staged.add(key)},activate:async(old,next)=>{assert.deepEqual(old,active);active=next;return true}};
 const fetcher=async(url,opts)=>{
  const u=new URL(url);assert.equal(u.origin,new URL(base).origin);assert.equal(u.searchParams.get('offline-install'),compact.RELEASE);assert.equal(opts.cache,'no-store');
  const p=m.packs.find(p=>u.pathname.endsWith('/'+p.file));assert.ok(p);requests++;
  const b=fs.readFileSync(p.file);return new Response(b,{status:200,headers:{'Content-Length':String(b.length+(requests%2?44:-463)),'Content-Encoding':'gzip'}})
 };
 const opts={adapter,packApi:pack,lib,Archive,base,fetcher,estimate:async()=>({quota:2*total,usage:0})};
 const ac=new AbortController();await assert.rejects(()=>compact.install(meta,{...opts,signal:ac.signal,onProgress:p=>{if(p.phase==='download')ac.abort()}}));
 assert.equal(active,null);assert.equal(staged.size,1);assert.equal(requests,1);
 const r=await compact.install(meta,opts);assert.equal(r.reused,1);assert.equal(requests,m.packs.length);assert.equal(active.datasetVersion,compact.VERSION);
 const before=requests,rec=await lib.open({adapter,packApi:pack,Archive});
 assert.equal(rec.archive.h.max,13);
 const n=8192,lon=139.6917,lat=35.6895,x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*n/2);
 assert.ok((await rec.archive.tile(13,x,y)).length>0);assert.equal(requests,before);
 const p=m.packs[0];await assert.rejects(()=>compact.fetchPart(p,{base,fetcher:async()=>new Response('bad',{status:200,headers:{'Content-Length':String(p.bytes)}})}),/容量不一致/);
 await assert.rejects(()=>compact.fetchPart({...p,bytes:1},{base,fetcher:async()=>new Response('too big',{status:200,headers:{'Content-Encoding':'gzip','Content-Length':'1'}})}),/容量超過/);
 // Fetch has already decoded the body, but HTTP reports compressed length.
 const tiny={...p,bytes:4};const decoded=await compact.fetchPart(tiny,{base,fetcher:async()=>new Response(Uint8Array.of(1,2,3,4),{status:200,headers:{'Content-Encoding':'gzip','Content-Length':'29'}})});assert.deepEqual([...new Uint8Array(await decoded.arrayBuffer())],[1,2,3,4]);
 const bad=structuredClone(meta);bad.manifest.packs[0].file='wrong.bin';assert.throws(()=>compact.prepare(bad,pack,lib));
 const html=fs.readFileSync('map39.html','utf8'),js=fs.readFileSync('map-detail393.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.equal((html.match(/id="nationalArchiveSaveTop"/g)||[]).length,1);assert.ok(!html.includes('id="nationalArchiveOpenTop"'));assert.ok(html.indexOf('id="mapSettings"')>html.indexOf('id="map"'));assert.ok(html.indexOf('id="showDetailed395"')>html.indexOf('id="mapSettings"'));assert.ok(html.indexOf('id="nationalArchiveProgress"')<html.indexOf('id="map"'));
 assert.ok(js.includes('return openOffline()'));assert.ok(js.includes('await compact.install(compactMeta'));assert.ok(sw.includes("u.searchParams.get('offline-install')"));
 console.log(JSON.stringify({chunks:m.packs.length,bytes:total,firstInterrupted:true,resumed:true,requests,offlineRead:true,verifiedSHA256:meta.sha256}))
}
run().catch(e=>{console.error(e);process.exitCode=1});
