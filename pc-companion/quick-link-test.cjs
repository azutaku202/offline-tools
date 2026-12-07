'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('./quick-link.js');
const secret='0123456789abcdef0123456789abcdef',fp=n=>Array(32).fill(n).join(':'),sdp=n=>'v=0\r\na=fingerprint:sha-256 '+fp(n)+'\r\n';
test('one-time code formatting and private rendezvous identifiers',async()=>{
 const c=Q.newCode();assert.match(c,/^[0-9a-f]{32}$/);assert.notEqual(c,Q.newCode());assert.equal(Q.code(Q.formatted(secret).toUpperCase()),secret);
 for(const invalid of ['1234','abc','a'.repeat(31),'g'.repeat(32)])assert.throws(()=>Q.code(invalid));
 const id=await Q.rendezvous(secret);assert.match(id,/^offline-pcq1-[a-f0-9]{64}$/);assert.ok(!id.includes(secret));assert.notEqual(id,await Q.rendezvous('f'.repeat(32)));
});
test('proof binds both actual DTLS fingerprints and the authentication role',async()=>{
 const host={localDescription:{sdp:sdp('ab')},remoteDescription:{sdp:sdp('cd')}},phone={localDescription:host.remoteDescription,remoteDescription:host.localDescription};const t=Q.transcript(host,'host');
 assert.equal(t,Q.transcript(phone,'phone'));assert.throws(()=>Q.fingerprint('v=0'));assert.throws(()=>Q.fingerprint(sdp('ab')+sdp('cd')));assert.throws(()=>Q.transcript({localDescription:host.localDescription,remoteDescription:host.localDescription},'host'));
 const p=await Q.proof(secret,'phone',t);assert.equal(await Q.verify(secret,'phone',t,p),true);assert.equal(await Q.verify(secret,'host',t,p),false);assert.equal(await Q.verify('f'.repeat(32),'phone',t,p),false);assert.equal(await Q.verify(secret,'phone',t.replace(fp('ab'),fp('ef')),p),false);
});
function pair(){class Channel extends EventTarget{constructor(){super();this.label='offline-pc-quick-v1';this.ordered=true;this.readyState='open';this.maxRetransmits=null;this.maxPacketLifeTime=null}send(data){queueMicrotask(()=>this.other.dispatchEvent(new MessageEvent('message',{data})))}}const a=new Channel,b=new Channel;a.other=b;b.other=a;
 const peerConnection=(local,remote)=>({localDescription:{sdp:sdp(local)},remoteDescription:{sdp:sdp(remote)},getConfiguration:()=>({iceServers:[]}),getStats:async()=>new Map()});
 return [{dataChannel:a,peerConnection:peerConnection('ab','cd')},{dataChannel:b,peerConnection:peerConnection('cd','ab')}]
}
test('both sides authenticate before exposing their data channels',async()=>{
 const [a,b]=pair();const [x,y]=await Promise.all([Q.authenticate(a,secret,'host'),Q.authenticate(b,secret,'phone')]);assert.equal(x.dc,a.dataChannel);assert.equal(y.dc,b.dataChannel);
 const [c,d]=pair();const host=Q.authenticate(c,secret,'host'),phone=Q.authenticate(d,'f'.repeat(32),'phone');const rejected=assert.rejects(host,/一致/);await rejected;d.dataChannel.dispatchEvent(new Event('close'));await assert.rejects(phone,/接続/);
});
test('relay candidates and configured relay servers are rejected',async()=>{
 await assert.rejects(Q.directOnly({getConfiguration:()=>({iceServers:[{urls:'turn:example.com'}]})}),/直接/);
 const stats=new Map([['p',{type:'candidate-pair',state:'succeeded',nominated:true,localCandidateId:'l',remoteCandidateId:'r'}],['l',{candidateType:'host'}],['r',{candidateType:'relay'}]]);
 await assert.rejects(Q.directOnly({getConfiguration:()=>({iceServers:[]}),getStats:async()=>stats}),/LAN/);
 stats.get('r').candidateType='host';await Q.directOnly({getConfiguration:()=>({iceServers:[]}),getStats:async()=>stats});
});

test('initial code rotates into an independent remembered credential',async()=>{
 const key=await Q.rememberedSecret(secret);assert.match(key,/^[a-f0-9]{32}$/);assert.notEqual(key,secret);assert.equal(key,await Q.rememberedSecret(secret));assert.notEqual(key,await Q.rememberedSecret('f'.repeat(32)));assert.notEqual(await Q.rendezvous(key),await Q.rendezvous(secret));
 const [a,b]=pair();let registered=false;const [x,y]=await Promise.all([Q.authenticate(a,secret,'host',async()=>{registered=true}),Q.authenticate(b,secret,'phone')]);assert.equal(registered,true);assert.equal(x.dc,a.dataChannel);assert.equal(y.dc,b.dataChannel);
 const [c,d]=pair();const host=Q.authenticate(c,secret,'host',async()=>{throw Error('registration failed')}),phone=Q.authenticate(d,secret,'phone');await assert.rejects(host,/registration failed/);d.dataChannel.dispatchEvent(new Event('close'));await assert.rejects(phone,/接続/);
});
test('PC launch ticket is one-time, local only, and paired device persists across restart',async()=>{
 const {startCompanion}=require('./server.cjs'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'offline-autologin-')),token='a'.repeat(64);let app;
 try{
  app=await startCompanion({dir,port:0,token});
  const request=(route,method='GET',body,key,origin=app.localURL)=>fetch(app.localURL+'/v1/'+route,{method,headers:{...(key?{Authorization:'Bearer '+key}:{}),...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const old=new URL(app.launchURL()).hash.slice(7),ticket=new URL(app.launchURL()).hash.slice(7);assert.notEqual(ticket,old);
  assert.equal((await request('local-session','POST',{ticket:old})).status,401);
  assert.equal((await request('local-session','POST',{ticket},null,'https://evil.example')).status,403);
  assert.equal((await request('local-session','POST',{ticket},null,'')).status,403);
  const auth=await request('local-session','POST',{ticket});assert.equal(auth.status,200);const {session}=await auth.json();assert.match(session,/^[a-f0-9]{64}$/);assert.notEqual(session,token);assert.equal((await request('local-session','POST',{ticket})).status,401);
  assert.equal((await request('health','GET',null,session)).status,200);assert.equal((await request('local-pair')).status,401);
  assert.equal((await request('local-pair','POST',{secret},session,'https://evil.example')).status,403);
  assert.equal((await request('local-pair','POST',{secret},session)).status,200);assert.equal((await(await request('local-pair','GET',null,session)).json()).secret,secret);
  const R=require('./pc-link.js');assert.equal(R.routeOK('local-pair','GET'),false);assert.equal(R.routeOK('local-session','POST'),false);
  await app.close();app=await startCompanion({dir,port:0,token});assert.equal((await request('health','GET',null,session)).status,401);
  assert.equal((await(await request('local-pair','GET',null,token)).json()).secret,secret);
  assert.equal((await request('local-pair','DELETE',null,token)).status,200);assert.equal((await(await request('local-pair','GET',null,token)).json()).secret,null);
 }finally{await app?.close();fs.rmSync(dir,{recursive:true,force:true})}
});
