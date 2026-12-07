'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
global.pako=require('../map-inflate393.js');const {Archive}=require('../map-detail393.js'),codec=require('../map-city-codec.js');
async function run(){
 const f=process.argv[2],fd=fs.openSync(f,'r'),size=fs.fstatSync(fd).size;
 try{
  const a=await new Archive({size,slice(start,end){return {async arrayBuffer(){const b=Buffer.alloc(end-start);let i=0;while(i<b.length){const n=fs.readSync(fd,b,i,b.length-i,start+i);assert.ok(n>0);i+=n}return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}}).init();
  assert.equal(a.schema,'protomaps');assert.equal(a.h.max,13);assert.ok(size<=650*1024*1024);
  const cities=codec.decode(require('../map-cities-data.js')),n=8192,z=13,tiles=new Map(),prefs=new Set(),missing=[];
  for(const c of cities){
   const lon=+c.lng,lat=+c.lat,x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*n/2),key=x+'/'+y;
   if(!tiles.has(key)){const v=await a.tile(z,x,y);tiles.set(key,v?.length||0)}
   if(tiles.get(key))prefs.add(c.pref);else missing.push(c.city)
  }
  assert.equal(missing.length,0,missing.join(','));assert.equal(prefs.size,47);assert.equal(cities.length,1916);
  const parts=[],full=crypto.createHash('sha256');let o=0;
  for(let i=0;o<size;i++){const b=Buffer.alloc(Math.min(8*1024*1024,size-o));let k=0;while(k<b.length){const n=fs.readSync(fd,b,k,b.length-k,o+k);assert.ok(n>0);k+=n}full.update(b);const file='map-japan-compact-20261206-'+String(i).padStart(3,'0')+'.bin';fs.writeFileSync(file,b);parts.push({id:'part-'+i,file,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex'),bounds:a.h.bounds});o+=b.length}
  const manifest={schemaVersion:1,datasetVersion:'japan-compact-20261206-z13',source:{attribution:'OpenStreetMap contributors / Protomaps / Natural Earth',license:'ODbL-1.0'},archive:{bytes:size,chunkSize:8*1024*1024,name:'日本全国軽量地図（2026-12-06、最大z13）',schema:'protomaps'},packs:parts};
  const meta={manifest,sha256:full.digest('hex'),zoom:13,validation:{municipalRecords:1916,prefectures:47,distinctTiles:tiles.size,missingCount:0}};
  fs.writeFileSync('map-japan-compact-meta.js','/* ODbL 1.0. OpenStreetMap contributors / Protomaps / Natural Earth. */\nwindow.OFFLINE_COMPACT_META='+JSON.stringify(meta)+';\n');
  fs.writeFileSync('map-samples/JAPAN-COMPACT.json',JSON.stringify(meta,null,2)+'\n');
  console.log(JSON.stringify({sha256:meta.sha256,bytes:size,chunks:parts.length,coverage:meta.validation,bounds:a.h.bounds,zoom:13}))
 }finally{fs.closeSync(fd)}
}
run().catch(e=>{console.error(e);process.exitCode=1});
