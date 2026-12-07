'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const compact=require('../map-japan-compact.js'),w={};vm.runInNewContext(fs.readFileSync('map-japan-compact-meta.js','utf8'),{window:w});
(async()=>{
 const packs=w.OFFLINE_COMPACT_META.manifest.packs;
 for(const i of [0,34,68]){
  const p=packs[i],blob=await compact.fetchPart(p,{base:'https://azutaku202.github.io/offline-tools/map39.html',fetcher:async(url,opts)=>{
   const r=await fetch(url,opts);console.log(p.id,'status',r.status,'wire-length',r.headers.get('content-length'),'encoding',r.headers.get('content-encoding'),'decoded-expected',p.bytes);return r
  }});
  assert.equal(blob.size,p.bytes);assert.equal(crypto.createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex'),p.sha256);
 }
 console.log('Real compressed delivery: all three decoded samples matched exact SHA-256');
})().catch(e=>{console.error(e);process.exitCode=1});
