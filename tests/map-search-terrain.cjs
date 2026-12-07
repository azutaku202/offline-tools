'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
global.pako=require('../map-inflate393.js');
const reader=require('../map-detail393.js'),Q=require('../map-quality394.js'),index=require('../map-major-index.js'),terrain=require('../map-terrain.js');
const eq=(a,b)=>assert.deepEqual(a,b);
function chunk(type,data){const b=Buffer.from(data),t=Buffer.from(type),body=Buffer.concat([t,b]);let crc=-1;for(const n of body){crc^=n;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(b.length);tail.writeUInt32BE((crc^-1)>>>0);return Buffer.concat([head,body,tail])}
function png(){const h=Buffer.alloc(13);h.writeUInt32BE(256);h.writeUInt32BE(256,4);h[8]=8;h[9]=2;const b=Buffer.alloc(256*(1+768));for(let y=0;y<256;y++){for(let x=0;x<256;x++){const i=y*769+1+x*3;b[i]=0;b[i+1]=0;b[i+2]=x}}
 b[1]=128;b[4]=255;b[5]=255;b[6]=156;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(b)),chunk('IEND',Buffer.alloc(0))])}
async function run(){
 for(let z=0;z<=5;z++)for(let x=0;x<2**z;x++)for(let y=0;y<2**z;y++)eq(reader.tileXY(z,reader.tileId(z,x,y)),[x,y]);
 for(const [z,x,y] of [[12,3640,1614],[15,29100,13000],[24,16777215,1234567]])eq(reader.tileXY(z,reader.tileId(z,x,y)),[x,y]);
 const w={};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../map-pilot-tokyo.js'),'utf8'),{window:w});
 const b=new Blob([Buffer.from(w.OFFLINE_PILOT_DATA[0].base64,'base64')]),archive=await new reader.Archive(b).init();
 let count=0;
 for(let z=14;z<=16;z++)for await(const t of reader.tileEntriesAt(archive,z)){const a=await reader.readEntry(archive,t.entry),old=await archive.tile(z,...t.xy);eq(a,old);count++}
 assert.ok(count>0);
 const fixture={datasetVersion:'fixture',name:'fixture',archive:{h:{min:0,max:15,bounds:[139,35,140,36]},metadata:{timestamp:'2026-10-11'}}};
 const q={name:'東京試験施設',kind:'施設',p:[139.7,35.6],aliases:['とうきょう'],address:'東京'};
 const mock={async *tileEntriesAt(){yield {xy:[1,2],entry:1};yield {xy:[1,3],entry:2}},readEntry:async()=>[],pointRecords:()=>[q,{...q,unnamed:true},{...q,p:[120,35]}]};
 const data=await index.build(fixture,mock,Q);assert.equal(data.zoom,11);assert.equal(data.tiles,2);assert.equal(data.rows.length,1);assert.equal(index.search(data,Q,'とうきょう',[139.5,35.5])[0].name,q.name);
 await assert.rejects(()=>index.build(fixture,mock,Q,{signal:{aborted:true}}));
 assert.throws(()=>index.validate({...data,rows:[['bad','test',NaN,0,[],'']]}));
 const raw=png(),d=terrain.decodePNG(raw,global.pako);eq([terrain.elevation(d,0,0),terrain.elevation(d,1,0),terrain.elevation(d,255,255)],[null,-1,2.55]);
 assert.equal(terrain.rgb(128,0,0),terrain.NA);assert.equal(terrain.rgb(255,255,255),-1);
 const corrupt=Buffer.from(raw);corrupt[40]^=1;assert.throws(()=>terrain.decodePNG(corrupt,global.pako));
 const grid=new Int32Array(65536);for(let y=0;y<256;y++)for(let x=0;x<256;x++)grid[y*256+x]=x*100;
 assert.ok(terrain.contours(grid).length>0);assert.equal(terrain.shade(grid,6463).length,256*256*4);
 const pos=terrain.tile([139.645,35.5]);assert.ok(pos.x>=0&&pos.y>=0&&pos.px<256);
 if(process.argv[2]){const actual=terrain.decodePNG(fs.readFileSync(process.argv[2]),global.pako);const values=[...actual].filter(n=>n!==terrain.NA);assert.ok(values.length>0);console.log('GSI real tile samples',values.length,'min/max cm',Math.min(...values),Math.max(...values))}
 console.log('archive directory enumeration',count,'pilot tiles; major search, DEM exact RGB, CRC, contour and hillshade checks passed')
}
run().catch(e=>{console.error(e);process.exitCode=1});
