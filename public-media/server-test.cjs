'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {loadCatalog,makeBudget,createService,month,quotaConfig}=require('./server.cjs');
const ID='abcdefghijk',ORIGIN='https://azutaku202.github.io';
function fixture(t,cleanup=true){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-approved-'));
 if(cleanup)t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const media=path.join(dir,'media'),state=path.join(dir,'state');fs.mkdirSync(media);fs.mkdirSync(state);
 const bytes=Buffer.from('test fixture only: not a real video');
 const item={id:ID,title:'Fixture',approved:true,rightsRecord:'Synthetic test data',sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
 fs.writeFileSync(path.join(media,ID+'.mp4'),bytes);fs.writeFileSync(path.join(media,'catalog.json'),JSON.stringify([item]));fs.writeFileSync(path.join(state,'budget.json'),JSON.stringify({month:month(Date.now()),bytes:0}));
 return {dir,media,state,bytes,item};
}
test('catalog rejects unapproved, bad digest and path traversal',t=>{
 const f=fixture(t),p=path.join(f.media,'catalog.json');
 assert.equal(loadCatalog(f.media).get(ID).size,f.bytes.length);
 for(const patch of [{approved:false},{id:'../../secret'},{sha256:'0'.repeat(64)},{rightsRecord:''}]){
  fs.writeFileSync(p,JSON.stringify([{...f.item,...patch}]));assert.throws(()=>loadCatalog(f.media));
 }
});
test('budget persists across restart and rejects excess',t=>{
 const f=fixture(t);let b=makeBudget(f.state,{limit:20});assert.equal(b.reserve(12),true);assert.equal(b.reserve(9),false);assert.throws(()=>makeBudget(f.state));b.close();
 b=makeBudget(f.state,{limit:20});assert.equal(b.reserve(8),true);assert.equal(b.reserve(1),false);b.close();
});
test('public API has no arbitrary URL, upload, or user history endpoint',async t=>{
 const f=fixture(t,false),b=makeBudget(f.state,{limit:f.bytes.length});
 const s=createService({catalog:loadCatalog(f.media),budget:b});
 await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
 t.after(async()=>{s.closeAllConnections();await new Promise(ok=>s.close(ok));b.close();fs.rmSync(f.dir,{recursive:true,force:true})});
 const url='http://127.0.0.1:'+s.address().port;
 const get=(p,options={})=>fetch(url+p,{headers:{Origin:ORIGIN},...options});
 assert.equal((await get('/v1/health')).status,200);
 assert.equal((await get('/v1/catalog/'+ID)).status,200);
 assert.equal((await get('/v1/catalog/'+ID,{headers:{Origin:'https://evil.example'}})).status,403);
 for(const p of ['/v1/jobs','/v1/video/unknown0000.mp4','/v1/video/'+ID+'.mp4?url=https://localhost','/v1/video/%2e%2e%2fsecret.mp4'])assert.equal((await get(p)).status,404);
 assert.equal((await get('/v1/video/'+ID+'.mp4',{method:'POST'})).status,405);
 assert.equal((await get('/v1/video/'+ID+'.mp4',{headers:{Origin:ORIGIN,Range:'bytes=0-10'}})).status,416);
 const r=await get('/v1/video/'+ID+'.mp4');assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),ORIGIN);assert.deepEqual(Buffer.from(await r.arrayBuffer()),f.bytes);
 assert.equal((await get('/v1/video/'+ID+'.mp4')).status,429);
});

test('publisher originals do not require a hosted file and origins must be approved',t=>{
 const f=fixture(t),origin='https://creator.example.com',p=path.join(f.media,'catalog.json');
 const item={id:ID,title:'Publisher original',approved:true,rightsRecord:'Verified source permission',publisher:origin,size:32};
 fs.writeFileSync(p,JSON.stringify([item]));
 assert.throws(()=>loadCatalog(f.media));
 const got=loadCatalog(f.media,{publishers:[origin]}).get(ID);
 assert.equal(got.publisher,origin);assert.equal(got.file,undefined);
 assert.throws(()=>loadCatalog(f.media,{publishers:['https://www.youtube.com']}));
 assert.throws(()=>loadCatalog(f.media,{publishers:['http://creator.example.com']}));
});
test('daily budget persists and does not consume entire monthly budget in one day',t=>{
 const f=fixture(t);let now=Date.UTC(2026,11,8);
 fs.writeFileSync(path.join(f.state,'budget.json'),JSON.stringify({month:month(now),bytes:0}));
 let b=makeBudget(f.state,{now:()=>now,limit:100,dailyLimit:20});
 assert.equal(b.reserve(20),true);assert.equal(b.reserve(1),false);b.close();
 b=makeBudget(f.state,{now:()=>now,limit:100,dailyLimit:20});
 assert.equal(b.reserve(1),false);now+=86400000;assert.equal(b.reserve(20),true);assert.equal(b.reserve(1),false);b.close();
});

test('verified deployment quotas replace fixed 500 GiB ceiling and daily cap',t=>{
 const GiB=1024**3;
 assert.throws(()=>quotaConfig({}));
 assert.throws(()=>quotaConfig({OFFLINE_MONTHLY_GIB:'0',OFFLINE_STORAGE_GIB:'1'}));
 assert.throws(()=>quotaConfig({OFFLINE_MONTHLY_GIB:'9007199254740991',OFFLINE_STORAGE_GIB:'1'}));
 const q=quotaConfig({OFFLINE_MONTHLY_GIB:'1000',OFFLINE_STORAGE_GIB:'20'});
 assert.deepEqual(q,{limit:1000*GiB,dailyLimit:1000*GiB,storageBytes:20*GiB});
 const f=fixture(t),b=makeBudget(f.state,q);
 assert.equal(b.reserve(501*GiB),true);
 assert.equal(b.reserve(500*GiB),false);
 b.close();
});
test('publisher file size follows metadata and hosted file size follows configured storage',t=>{
 const f=fixture(t),p=path.join(f.media,'catalog.json'),publisher='https://creator.example.com';
 assert.throws(()=>loadCatalog(f.media,{storageBytes:12}));
 fs.writeFileSync(p,JSON.stringify([{id:ID,title:'Large original',approved:true,rightsRecord:'Verified',publisher,size:1024**3}]));
 assert.equal(loadCatalog(f.media,{publishers:[publisher]}).get(ID).size,1024**3);
});

test('on-demand is opt-in, fixed route, Origin checked, transfer accounted before output',async t=>{
 const f=fixture(t,false),b=makeBudget(f.state,{limit:32});
 const calls=[],bytes=Buffer.from('synthetic video');
 const s=createService({catalog:new Map(),budget:b,ondemand:true,workerFetch:async(url,options)=>{calls.push([url,options.method,options.headers['X-Max-Bytes']]);return new Response(bytes,{headers:{'Content-Type':'video/mp4','Content-Length':String(bytes.length)}})}});
 await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
 t.after(async()=>{s.closeAllConnections();await new Promise(ok=>s.close(ok));b.close();fs.rmSync(f.dir,{recursive:true,force:true})});
 const base='http://127.0.0.1:'+s.address().port,p='/v1/ondemand/'+ID+'.mp4';
 assert.deepEqual(await (await fetch(base+'/v1/catalog/'+ID)).json(),{id:ID,title:'YouTube '+ID,onDemand:true,size:null});
 assert.equal((await fetch(base+p)).status,405);
 assert.equal((await fetch(base+p,{method:'POST'})).status,403);
 assert.equal((await fetch(base+p+'?url=https://localhost',{method:'POST',headers:{Origin:ORIGIN}})).status,405);
 const r=await fetch(base+p,{method:'POST',headers:{Origin:ORIGIN}});assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 assert.deepEqual(calls,[['http://ondemand:8081/v1/file/'+ID+'.mp4','POST','32']]);
 assert.equal(b.remaining(),32-bytes.length);
});
