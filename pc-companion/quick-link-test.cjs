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
