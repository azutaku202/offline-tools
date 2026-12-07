'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const L=require('./pc-link.js'),P=require('../theater-pc-client.js'),{startCompanion}=require('./server.cjs');
const id='a'.repeat(32),sample='v=0\r\na=fingerprint:sha-256 00:11\r\na=candidate:1 1 udp 123 192.168.1.5 7777 typ host\r\na=candidate:2 1 udp 123 203.0.113.1 7778 typ srflx\r\n';
test('private-only pairing codes, invalid addresses and explicit API routes',()=>{
 const code=L.encode('offer',id,sample),d=L.decode(code,'offer');assert.equal(d.id,id);assert.match(d.sdp,/192\.168\.1\.5/);assert.doesNotMatch(d.sdp,/203\.0\.113\.1/);
 assert.throws(()=>L.decode(code,'answer'));assert.throws(()=>L.decode('bad','offer'));assert.throws(()=>L.encode('offer',id,sample.replace('192.168.1.5','8.8.8.8')));
 for(const x of ['192.168.1.5','172.16.2.5','10.0.0.1','a-b-c.local','fe80::1','fd00::1'])assert.equal(L.localAddress(x),true,x);
 for(const x of ['8.8.8.8','127.0.0.1','169.254.1.2','2001:db8::1','evil.example','192.168.01.2'])assert.equal(L.localAddress(x),false,x);
 assert.equal(L.routeOK('jobs','GET'),true);assert.equal(L.routeOK('jobs','POST'),true);assert.equal(L.routeOK('jobs/'+id+'/files/0','GET'),true);assert.equal(L.routeOK('jobs/'+id+'/cancel','POST'),true);
 for(const x of ['https://example.com','jobs/../token','jobs/'+id+'/files/../token','/v1/jobs','jobs?x=1','../app.js'])assert.equal(L.routeOK(x,'GET'),false,x);
});
function pair(){class Channel extends EventTarget{constructor(){super();this.readyState='open';this.maxSent=0}send(data){if(this.readyState!=='open')throw Error('closed');if(data instanceof ArrayBuffer)this.maxSent=Math.max(this.maxSent,data.byteLength);const target=this.other;queueMicrotask(()=>{if(target.readyState==='open')target.dispatchEvent(new MessageEvent('message',{data}))})}close(){if(this.readyState==='closed')return;this.readyState='closed';this.other.readyState='closed';for(const dc of [this,this.other])queueMicrotask(()=>dc.dispatchEvent(new Event('close')))}}const a=new Channel,b=new Channel;a.other=b;b.other=a;return [a,b]}
test('app-to-app PC API and byte-for-byte streaming with bounded chunks, cancel and reuse',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-link-test-')),token='b'.repeat(64),bytes=crypto.randomBytes(3*1024*1024+137);let app;const [a,b]=pair();
 try{
 app=await startCompanion({dir,port:0,token,acquire:async(j,folder)=>{fs.writeFileSync(path.join(folder,'sample.mp4'),bytes)},verify:async()=>{}});
 const script=await fetch(app.localURL+'/pc-link.js');assert.equal(script.status,200);assert.match(await script.text(),/OfflinePCLink/);
 const seen=[];L.serve(a,(route,method,body,signal)=>{seen.push(route);return fetch(app.localURL+'/v1/'+route,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal})});
 const rpc=L.client(b),pc=P.createPeer(rpc),health=await pc.health();assert.equal(health.protocol,1);assert.equal((await pc.list()).length,0);
 await assert.rejects(rpc('jobs','POST',{id,url:'https://media.example.org/sample',permission:false}),/許可/);
 await assert.rejects(rpc('../token','GET'),/許可/);
 const job=await pc.prepare({id,url:'https://media.example.org/sample'});assert.equal(job.status,'done');assert.equal((await pc.list())[0].id,id);
 let response=await pc.file(id,job.files[0]);assert.equal(response.headers.get('content-length'),String(bytes.length));assert.equal(response.headers.get('content-type'),'video/mp4');const out=Buffer.from(await response.arrayBuffer());assert.deepEqual(out,bytes);assert.ok(a.maxSent<=L.CHUNK+4);
 response=await pc.file(id,job.files[0]);await response.body.cancel();assert.equal((await pc.health()).protocol,1);
 const ac=new AbortController();response=await pc.file(id,job.files[0],ac.signal);const reader=response.body.getReader();assert.ok((await reader.read()).value.length);ac.abort();await assert.rejects(reader.read());assert.equal((await pc.health()).protocol,1);
 assert.equal((await pc.get(id)).files[0].size,bytes.length);await pc.remove(id);assert.equal((await pc.list()).length,0);assert.ok(seen.every(x=>!x.includes('token')));
 }finally{a.close();await app?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('pairing transport closes pending requests on disconnect',async()=>{const [a,b]=pair();L.serve(a,async(route,method,body,signal)=>new Promise((ok,no)=>signal.addEventListener('abort',()=>no(Error('abort')),{once:true})));const rpc=L.client(b);const request=rpc('health','GET');await Promise.resolve();a.close();await assert.rejects(request,/接続/);await assert.rejects(rpc('health','GET'),/接続/)});
