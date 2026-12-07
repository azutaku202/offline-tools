'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const dl=require('../map-japan-download.js'),packApi=require('../map-pack-store.js');
const meta=require('../map-japan-download.json');
async function run(){
 const p=dl.prepare(meta,packApi);
 assert.equal(p.manifest.packs.length,316);
 assert.equal(p.manifest.packs.reduce((n,x)=>n+x.bytes,0),2644807702);
 assert.equal(new Set(p.manifest.packs.map(x=>x.sha256)).size,316);
 assert.equal(p.map.get('part-128').offset,0);
 assert.equal(p.map.get('part-128').file,'japan.pmtiles.part001');
 assert.equal(p.map.get('part-256').file,'japan.pmtiles.part002');
 assert.equal(p.map.get('part-315').offset,494927872);
 assert.equal(p.map.get('part-315').bytes,2396182);
 for(const mutate of [
  x=>x.manifest.bytes++,x=>x.manifest.chunks.pop(),x=>x.manifest.chunks[0].sha256='bad',
  x=>x.manifest.releaseParts[1].bytes++,x=>x.validation.missingCount++,x=>x.header.bounds=[]
 ]){const bad=structuredClone(meta);mutate(bad);assert.throws(()=>dl.prepare(bad,packApi))}
 await assert.rejects(()=>dl.install(meta,{packApi,lib:{},Archive:null,adapter:{}}),/配布先/);
 const item={file:'japan.pmtiles.part000',offset:0,bytes:4};
 const opt={base:'https://example.invalid/'};
 const fetcher=async(url,opts)=>{assert.equal(url,'https://example.invalid/japan.pmtiles.part000');assert.equal(opts.headers.Range,'bytes=0-3');return new Response(Uint8Array.of(1,2,3,4),{status:206,headers:{'Content-Range':'bytes 0-3/1073741824','Content-Length':'4'}})};
 const blob=await dl.fetchChunk(item,{...opt,fetcher});
 assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())],[1,2,3,4]);
 for(const response of [
  ()=>new Response('bad',{status:200}),()=>new Response(Uint8Array.of(1),{status:206}),
  ()=>new Response(Uint8Array.of(1,2,3,4,5),{status:206}),
  ()=>new Response(Uint8Array.of(1,2,3,4),{status:206,headers:{'Content-Range':'bytes 1-4/1073741824'}})
 ]) await assert.rejects(()=>dl.fetchChunk(item,{...opt,fetcher:async()=>response()}));
 const {handle}=await import('../map-distribution/worker.mjs');
 const headers={Origin:'https://azutaku202.github.io',Range:'bytes=0-8388607'};
 let calls=0;
 const r=await handle(new Request('https://example.invalid/japan.pmtiles.part000',{headers}),async(url,o)=>{calls++;assert.equal(o.headers.Range,headers.Range);assert.ok(url.startsWith(dl.RELEASE));return new Response(new Uint8Array(8388608),{status:206,headers:{'Content-Length':'8388608','Content-Range':'bytes 0-8388607/1073741824'}})});
 assert.equal(r.status,206);assert.equal(r.headers.get('Access-Control-Allow-Origin'),headers.Origin);assert.equal((await r.arrayBuffer()).byteLength,8388608);
 const badReq=[new Request('https://example.invalid/other',{headers}),new Request('https://example.invalid/japan.pmtiles.part000',{headers:{...headers,Origin:'https://evil.invalid'}}),new Request('https://example.invalid/japan.pmtiles.part000',{headers:{...headers,Range:'bytes=0-999999999'}})];
 for(const q of badReq)assert.ok((await handle(q,async()=>{calls++;throw Error('unexpected network')})).status>=400);
 assert.equal(calls,1);
 console.log('national download manifest, exact ranges, bounded response, CORS worker validation: passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
