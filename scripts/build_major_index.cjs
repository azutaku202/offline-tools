'use strict';
// Reads only the necessary, verified 8MiB ranges from the published national archive.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
if(!global.crypto)global.crypto=crypto.webcrypto;
global.pako=require('../map-inflate393.js');
const pack=require('../map-pack-store.js'),lib=require('../map-large-archive.js'),dl=require('../map-japan-download.js'),meta=require('../map-japan-download.json'),reader=require('../map-detail393.js'),Q=require('../map-quality394.js'),idx=require('../map-major-index.js');
async function main(){
 const {manifest,map}=dl.prepare(meta,pack),byHash=new Map(manifest.packs.map(p=>[p.sha256,map.get(p.id)]));let bytes=0,requests=0;
 const adapter={getBlob:async h=>{
  const item=byHash.get(h);assert.ok(item);const b=await dl.fetchChunk(item,{base:dl.RELEASE});assert.equal(await pack.digest(b),h);bytes+=b.size;requests++;return b;
 }};
 const archive=await new reader.Archive(lib.virtualBlob(manifest,adapter,pack)).init();
 const data=await idx.build({archive,datasetVersion:dl.VERSION,name:'日本全国詳細地図（2026-12-06版）'},reader,Q,{onProgress:v=>{if(v.tiles%512===0)console.log('index',v.tiles,v.rows,bytes)}});
 data.date='2026-12-06';
 const output=JSON.stringify(data)+'\n';fs.writeFileSync(process.argv[2],output);const sample=idx.search(data,Q,'東京',[139.7,35.6]);assert.ok(sample.length>0);
 console.log(JSON.stringify({tiles:data.tiles,rows:data.rows.length,zoom:data.zoom,bytes:Buffer.byteLength(output),gzipBytes:require('node:zlib').gzipSync(output).length,sourceBytes:bytes,requests,sha256:crypto.createHash('sha256').update(output).digest('hex')}));
}
main().catch(e=>{console.error(e);process.exitCode=1});
