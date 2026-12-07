'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
if(!global.crypto)global.crypto=crypto.webcrypto;
global.pako=require('../map-inflate393.js');
const detail=require('../map-detail393.js'),Q=require('../map-quality394.js'),relief=require('../map-relief.js'),index=require('../map-detailed-index.js');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function memory(){
 let state=null;const hs=[],bs=[];
 return {checkpoint:async()=>structuredClone(state),start:async base=>structuredClone(state??=(structuredClone(base))),commit:async(prev,next,blocks)=>{assert.deepEqual(prev,state);for(const b of blocks){hs.push(b.header);bs.push(b.blob)}state=structuredClone(next)},header:async i=>hs[i],blob:async i=>bs[i],hs,bs}
}
async function run(){
 const w={};vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../map-pilot-tokyo.js'),'utf8'),{window:w});
 const archive=await new detail.Archive(new Blob([Buffer.from(w.OFFLINE_PILOT_DATA[0].base64,'base64')])).init();
 const rec={datasetVersion:'test-pilot',name:'東京試験',archive},db=memory(),result=await index.build(rec,detail,Q,db);
 assert.ok(result.complete&&result.tiles>0&&result.rows>0);
 const expected=new Map();let tiles=0;
 for await(const t of detail.tileEntriesAt(archive,Math.min(15,archive.h.max))){
  tiles++;const f=await archive.tile(t.z,...t.xy);for(const q of detail.pointRecords(f,t.z,...t.xy))if(!q.unnamed&&q.name&&q.p[0]>=archive.h.bounds[0]&&q.p[0]<=archive.h.bounds[2]&&q.p[1]>=archive.h.bounds[1]&&q.p[1]<=archive.h.bounds[3])expected.set(Q.resultKey(q),q)
 }
 assert.equal(result.tiles,tiles);
 assert.ok(result.rows>=expected.size);
 const fixtureName=[...expected.values()].find(q=>Q.key(q.name).length>=2);assert.ok(fixtureName,'pilot contains a searchable real name');
 const query=Q.key(fixtureName.name).slice(0,Math.min(4,Q.key(fixtureName.name).length));
 const found=await index.search(rec,query,[139.8,35.7],Q,db,global.pako);
 const expectedNames=[...expected.values()].filter(q=>Q.key(q.name).includes(query));
 assert.ok(expectedNames.length>0);
 assert.equal(found.complete,true);assert.ok(found.found>=expectedNames.length);
 assert.ok(found.items.every(q=>Q.key(q.name).includes(query)));
 const rows=[];for(let i=0;i<db.hs.length;i++)rows.push(...await index.decode(db.hs[i],db.bs[i],global.pako));
 assert.equal(rows.length,result.rows);
 for(const q of expected.values())assert.ok(rows.some(r=>r[0]===q.name&&r[2]===q.p[0]&&r[3]===q.p[1]));
 const header=db.hs[0],original=header.filter;header.filter=new Uint8Array(original.length);const repaired=await index.search(rec,query,[139.8,35.7],Q,db,global.pako);assert.equal(repaired.found,found.found);header.filter=original;
 const bad=new Blob([new Uint8Array(db.bs[0].size)]);await assert.rejects(()=>index.decode(header,bad,global.pako));
 const fixture={datasetVersion:'resume-test',name:'fixture',archive:{h:{min:15,max:15,bounds:[122,20,155,47]}}};
 const begin=index.initial(fixture).nextId,adapter=memory(),ac=new AbortController();
 const reader={async *tileRunsAt(a,z,start){if(start<begin+1000)yield {start,end:begin+1000,entry:'empty'};if(start<begin+1600)yield {start:Math.max(start,begin+1000),end:begin+1600,entry:'named'}},readEntry:async(a,e)=>e==='empty'?[]:[{type:1,layer:'pois',props:{name:'施設'}}],tileXY:(z,id)=>[id-begin,0],pointRecords:(f,z,x)=>[{name:'試験施設'+x,kind:'施設',p:[139+(x-1000)/100000,35],address:''}]};
 await assert.rejects(()=>index.build(fixture,reader,Q,adapter,{signal:ac.signal,onProgress:()=>ac.abort()}),/中止/);
 assert.equal((await adapter.checkpoint()).nextId,begin+1000);
 const resumed=await index.build(fixture,reader,Q,adapter);assert.equal(resumed.tiles,1600);assert.equal(resumed.rows,600);assert.ok(resumed.complete);
 const searched=await index.search(fixture,'試験施設',[139,35],Q,adapter,global.pako);assert.equal(searched.found,600);assert.equal(searched.items.length,100);
 assert.ok(index.possible(index.filter([['浅草寺','施設',139,35,'']],Q),Q.key('浅草')));
 console.log('Detailed index: pilot',result.tiles,'tiles,',result.rows,'rows; interrupted checkpoint and resumed 600 rows; corrupt filter fallback and blob rejection passed');
 const win={};vm.runInNewContext(fs.readFileSync('map-relief-meta.js','utf8'),{window:win});const m=relief.validate(win.OFFLINE_RELIEF_META);
 const total=crypto.createHash('sha256');let cells=0,packed=0;
 for(let i=0;i<m.bands.length;i++){
  const b=m.bands[i],zip=fs.readFileSync(b.file),data=await relief.decode(zip,b,global.pako);cells+=data.length;packed+=zip.length;
  const raw=Buffer.alloc(data.length*4);for(let j=0;j<data.length;j++)raw.writeFloatLE(data[j],j*4);assert.equal(sha(raw),b.sha256);total.update(raw);
  const shade=relief.shade(m,b,data);assert.equal(shade.rgba.length,shade.width*shade.height*4);
  if(i===0){const corrupt=Buffer.from(zip);corrupt[0]^=1;await assert.rejects(()=>relief.decode(corrupt,b,global.pako))}
  for(const [lon,lat,key] of [[138.727,35.361,'fuji_grid'],[139.6917,35.6895,'tokyo_grid'],[141.3545,43.0621,'sapporo_grid'],[127.6809,26.2123,'naha_grid'],[153.98,24.29,'minamitorishima_grid'],[136.08,20.42,'okinotorishima_grid']]){
   const q=relief.locate(m,[lon,lat]);assert.ok(q);if(q.i===i)assert.equal(data[q.localY*m.width+q.x],m.checks[key])
  }
 }
 assert.equal(cells,3207600);assert.equal(total.digest('hex'),'61c6f7e72bb72c9efab331df06c814d052de7f2792240abba43799c47fbe0197');
 assert.equal(relief.locate(m,[0,0]),null);
 console.log(JSON.stringify({reliefCells:cells,compressedBytes:packed,exactFloat32:true,bands:m.bands.length}));
}
run().catch(e=>{console.error(e);process.exitCode=1});
