'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {startCompanion,source,privateIPv4}=require('./server.cjs'),P=require('../theater-pc-client.js');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
test('source and private HTTPS endpoint validation',()=>{
 for(const url of ['https://media.example.org/movie.mp4','https://media.example.org/watch?v=1'])assert.equal(source(url),P.source(url).url);
 for(const url of ['http://example.org/a','https://user:pass@example.org/a','https://127.0.0.1/a','https://host.local/a','https://example.org:1234/a']){assert.throws(()=>source(url));assert.throws(()=>P.source(url))}
 for(const ip of ['10.1.2.3','172.16.1.2','172.31.1.2','192.168.1.4']){assert.ok(privateIPv4(ip));assert.equal(P.endpoint('https://'+ip+':17845'),'https://'+ip+':17845')}
 for(const ip of ['127.0.0.1','8.8.8.8','172.32.1.2','192.169.1.2','0.0.0.0','192.168.1.256']){assert.ok(!privateIPv4(ip));assert.throws(()=>P.endpoint('https://'+ip+':17845'))}
 assert.throws(()=>P.endpoint('http://192.168.1.4:17845'));assert.throws(()=>P.endpoint('https://192.168.1.4:17845/path'));assert.throws(()=>P.create('https://192.168.1.4:17845','short'));
});
test('owner-only PC API, worker, file transfer, cancellation, persistence and retry',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-pc-test-'));const token='a'.repeat(64),bytes=Buffer.from('local test fixture - not a video'),id=crypto.randomUUID(),slowId=crypto.randomUUID(),badId=crypto.randomUUID();let app,calls=0;
 const acquire=async(j,folder,signal,report)=>{calls++;report('test');if(j.url.includes('slow')){await new Promise((ok,no)=>{if(signal.aborted)return no(Error('abort'));signal.addEventListener('abort',()=>no(Error('abort')),{once:true});});return}if(j.url.includes('fail'))throw Error('fixture failure');fs.writeFileSync(path.join(folder,'fixture.mp4'),bytes);fs.writeFileSync(path.join(folder,'unused.part'),'x')};
 const opts={dir,port:0,token,acquire,verify:async()=>{}};
 const open=async()=>{app=await startCompanion(opts)};
 const req=async(route,{method='GET',body,key=token,origin,headers={}}={})=>fetch(app.localURL+'/v1/'+route,{method,headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{}),...headers},body:body?JSON.stringify(body):undefined});
 const waitFor=async(id,status)=>{for(let i=0;i<400;i++){const j=await(await req('jobs/'+id)).json();if(j.status===status)return j;await pause(10)}throw Error('job did not reach '+status)};
 try{
 await open();assert.equal((await req('health',{key:'wrong'})).status,401);assert.equal((await req('health',{origin:'https://evil.example'})).status,403);assert.equal(await new Promise((ok,no)=>{const r=require('node:http').get(app.localURL+'/v1/health',{headers:{Host:'evil.example',Authorization:'Bearer '+token}},res=>{res.resume();res.on('end',()=>ok(res.statusCode))});r.on('error',no)}),403);assert.equal((await(await req('health')).json()).protocol,1);
 assert.equal((await fetch(app.localURL+'/')).status,200);assert.equal((await fetch(app.localURL+'/app.js')).status,200);
 assert.equal((await req('jobs',{method:'POST',body:{id,url:'https://media.example.org/ok',permission:false}})).status,400);
 const a=await req('jobs',{method:'POST',body:{id,url:'https://media.example.org/ok',permission:true}});assert.equal(a.status,200);const done=await waitFor(id,'done');assert.equal(done.files.length,1);assert.equal(done.files[0].size,bytes.length);
 const r=await req('jobs/'+id+'/files/0');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'video/mp4');assert.equal(Number(r.headers.get('content-length')),bytes.length);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 assert.equal(fs.existsSync(path.join(app.exportsDir,id,'unused.part')),false);
 const dupe=await(await req('jobs',{method:'POST',body:{id,url:'https://media.example.org/ok',permission:true,retry:true}})).json();assert.equal(dupe.status,'done');assert.equal(calls,1);
 assert.equal((await req('jobs',{method:'POST',body:{id,url:'https://media.example.org/other',permission:true}})).status,409);
 await req('jobs',{method:'POST',body:{id:slowId,url:'https://media.example.org/slow',permission:true}});await waitFor(slowId,'running');assert.equal((await req('jobs/'+slowId,{method:'DELETE'})).status,409);await req('jobs/'+slowId+'/cancel',{method:'POST'});await waitFor(slowId,'cancelled');
 await req('jobs',{method:'POST',body:{id:badId,url:'https://media.example.org/fail',permission:true}});await waitFor(badId,'error');await req('jobs',{method:'POST',body:{id:badId,url:'https://media.example.org/fail',permission:true,retry:true}});await waitFor(badId,'error');assert.equal(calls,4);
 await app.close();app=null;await open();const restored=await(await req('jobs/'+id)).json();assert.equal(restored.status,'done');assert.equal(restored.files.length,1);
 assert.equal((await req('jobs/'+id,{method:'DELETE'})).status,200);assert.equal((await req('jobs/'+id)).status,404);assert.equal(fs.existsSync(path.join(app.exportsDir,id)),false);
 }finally{await app?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('PWA transport uses only the configured private HTTPS endpoint; job export and response validation',async()=>{
 const id=crypto.randomUUID(),row={id,via:'pc',status:'queued',url:'https://media.example.org/video'},key='b'.repeat(64),base='https://192.168.1.10:17845',requests=[];
 const ready={id,status:'done',message:'1 file',files:[{index:0,name:'movie.mp4',size:3,type:'video/mp4'}]};
 const fake=async(url,opts)=>{requests.push([url,opts]);assert.ok(url.startsWith(base+'/v1/'));assert.equal(opts.headers.Authorization,'Bearer '+key);assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');if(url.endsWith('/health'))return {ok:true,status:200,url,json:async()=>({protocol:1})};if(url.endsWith('/files/0'))return {ok:true,status:200,url};return {ok:true,status:200,url,json:async()=>ready}};
 const client=P.create(base,key,fake);await client.health();const j=await client.prepare(row,undefined);assert.equal(j.files[0].name,'movie.mp4');assert.equal(JSON.parse(requests[1][1].body).permission,true);await client.file(id,j.files[0]);assert.equal(requests.length,3);
 assert.deepEqual(P.exportRequest([row,{...row,via:'direct'},{...row,status:'done'}]).jobs,[{id,url:row.url,permission:true}]);
 assert.throws(()=>P.validated({...ready,files:[{...ready.files[0],name:'../bad.mp4'}]},id));assert.throws(()=>P.validated({...ready,files:[{...ready.files[0],size:-1}]},id));assert.throws(()=>P.validated({...ready,files:[{...ready.files[0],type:'text/html'}]},id));
 const bad=P.create(base,key,async()=>({ok:true,status:200,url:'https://evil.example/',body:{cancel:async()=>{}}}));await assert.rejects(()=>bad.health());
});
