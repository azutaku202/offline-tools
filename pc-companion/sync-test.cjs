'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
const P=require('../theater-pc-client.js'),{startCompanion}=require('./server.cjs');
const id=n=>String(n).padStart(32,'0'),url=n=>'https://media.example.org/video'+n,file=(index,size=3)=>({index,size,name:'video'+index+'.mp4',type:'video/mp4'}),job=(n,status='done')=>({id:id(n),url:url(n),status,message:status,created:n,files:status==='done'?[file(0),file(1)]:[]}),row=n=>({id:id(n),url:url(n),via:'pc',title:'video'+n,status:'queued'});
test('sync plans ready files first, includes unfinished PC tasks and selected phone tasks once',()=>{
 const q=[row(1),row(3),row(5)],r=[job(2,'queued'),job(1),job(4,'error'),job(3,'running')],tasks=P.syncPlan(q,r,q);
 assert.deepEqual(tasks.map(t=>t.row.id),[id(1),id(3),id(2),id(5)]);
 assert.equal(tasks[0].row,q[0]);assert.equal(tasks[2].tracked,false);assert.equal(tasks[3].remote,null);
 assert.throws(()=>P.syncPlan([row(1)],[{...job(1),url:url(8)}],[row(1)]),/一致/);
 assert.equal(P.syncPlan([], [job(1,'error'),job(2,'cancelled')],[]).length,0);
});
test('temporary PC copies are removed only after all local saves or verified duplicates',async()=>{
 const calls=[],j=job(1),pc={remove:async()=>calls.push('delete')};
 const result=await P.transferJob(pc,j,undefined,async f=>{calls.push('saved-'+f.index);return {size:f.size,duplicate:f.index===1}});
 assert.deepEqual(calls,['saved-0','saved-1','delete']);assert.deepEqual(result,{saved:1,duplicates:1,disposition:'removed'});
 calls.length=0;
 await assert.rejects(P.transferJob(pc,j,undefined,async f=>{if(f.index===1)throw Error('quota');return {size:f.size}}),/quota/);assert.deepEqual(calls,[]);
 await assert.rejects(P.transferJob(pc,j,undefined,async f=>({size:f.size-1})),/保存完了/);assert.deepEqual(calls,[]);
 const ac=new AbortController();await assert.rejects(P.transferJob(pc,j,ac.signal,async f=>{ac.abort();return {size:f.size}}),/中止/);assert.deepEqual(calls,[]);
 const kept=await P.transferJob(pc,j,undefined,async f=>({size:f.size}),false);assert.equal(kept.disposition,'kept');assert.deepEqual(calls,[]);
 const retry=await P.transferJob({remove:async()=>{throw Error('network')}},j,undefined,async f=>({size:f.size}));assert.equal(retry.disposition,'failed');
});
test('actual PC worker: sync reads exact file bytes and deletes only its managed copy after save',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-sync-')),token='a'.repeat(64),data=crypto.randomBytes(32001);let app;
 try{app=await startCompanion({dir,port:0,token,acquire:async(j,folder)=>fs.writeFileSync(path.join(folder,'video.mp4'),data),verify:async()=>{}});
 const pc=P.createPeer((route,method,body,signal)=>fetch(app.localURL+'/v1/'+route,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal}));
 const j=await pc.prepare(row(1));assert.equal((await pc.listAll()).length,1);
 const location=path.join(app.exportsDir,j.id,j.files[0].name);assert.ok(fs.existsSync(location));
 await assert.rejects(P.transferJob(pc,j,undefined,async f=>{throw Error('phone storage failed')}),/storage failed/);
 assert.ok(fs.existsSync(location));assert.equal((await pc.list()).length,1);
 const saved=await P.transferJob(pc,j,undefined,async f=>{const res=await pc.file(j.id,f);const out=Buffer.from(await res.arrayBuffer());assert.deepEqual(out,data);assert.ok(fs.existsSync(location));return {size:out.length}});
 assert.equal(saved.disposition,'removed');assert.equal(fs.existsSync(location),false);assert.equal((await pc.listAll()).length,0);
 }finally{await app?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('cloud save entry, existing PC connection-first workflow and two-column title grid',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),h=read('theater-download.html'),css=read('ui41.css');
 const cloud=h.indexOf('id="cloudSavePanel"'),pc=h.indexOf('id="pcConnection"'),local=h.indexOf('<section class="download-hero">');assert.ok(cloud>=0&&cloud<pc&&pc<local);assert.match(h,/id="cloudSave"[^>]*disabled/);assert.match(h,/src="theater-public-media\.js"/);assert.match(h,/id="pcSyncTop"[^>]*>↓ 保存・同期/);assert.match(h,/id="pcSync"[^>]*hidden/);assert.match(h,/id="pcCleanup" type="checkbox" checked/);assert.match(css,/#deskStage \.desk-grid\{display:grid!important;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
});
