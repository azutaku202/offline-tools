'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
global.pako=require('../map-inflate393.js');
const {Archive}=require('../map-detail393.js');
const codec=require('../map-city-codec.js');
const cities=codec.decode(require('../map-cities-data.js'));
async function run(file,reportFile){
 const fd=fs.openSync(file,'r');
 try{
  const size=fs.fstatSync(fd).size;
  const blob={size,slice(start,end){return{async arrayBuffer(){const b=Buffer.alloc(end-start);let o=0;while(o<b.length){const n=fs.readSync(fd,b,o,b.length-o,start+o);assert.ok(n>0,'short file read');o+=n}return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}};
  const archive=await new Archive(blob).init();
  assert.equal(archive.schema,'protomaps');
  assert.ok(archive.h.max>=15,'source maximum zoom missing');
  const z=15,n=2**z,results=[],tiles=new Map();
  for(const c of cities){
   const lon=Number(c.lng),lat=Number(c.lat),x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*n/2),key=x+'/'+y;
   if(!tiles.has(key)){
    try{
     const f=await archive.tile(z,x,y);
     tiles.set(key,{features:f?.length||0,roads:f?.filter(v=>v.layer==='streets').length||0,buildings:f?.filter(v=>v.layer==='buildings').length||0});
    }catch(e){tiles.set(key,{features:0,error:String(e.message||e)})}
   }
   const data=tiles.get(key);results.push({pref:c.pref,city:c.city,lon,lat,x,y,...data});
  }
  const missing=results.filter(r=>!r.features),prefectures=new Set(results.filter(r=>r.features).map(r=>r.pref));
  const report={schemaVersion:1,archiveBytes:size,zoom:z,municipalRecords:results.length,prefecturesChecked:new Set(cities.map(c=>c.pref)).size,prefecturesWithTiles:prefectures.size,distinctTiles:tiles.size,missingCount:missing.length,missing,checks:results,scope:'municipality office coordinate tile samples only; not proof of complete nationwide feature coverage or road connectivity'};
  fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,checks:undefined,missing:missing.slice(0,25)}));
  assert.equal(missing.length,0,'some municipality tile samples could not be read');
  assert.equal(prefectures.size,47);
 }finally{fs.closeSync(fd)}
}
run(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1});
