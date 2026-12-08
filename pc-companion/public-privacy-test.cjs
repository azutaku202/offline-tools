'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {relayConfig,assertRelay}=require('./public-privacy.cjs');
const ticket={expiresAt:2000,username:'temporary',credential:'temporary-secret',urls:['turns:relay.example.com:5349?transport=tcp']};
test('relay only, short-lived TLS TURN',()=>{
  assert.equal(relayConfig(ticket,1000).iceTransportPolicy,'relay');
  for(const patch of [{expiresAt:1000},{expiresAt:9999999},{urls:['stun:example.com']},{urls:['turn:example.com?transport=tcp']},{urls:[]},{credential:''}]) assert.throws(()=>relayConfig({...ticket,...patch},1000));
});
function pc(local='relay',remote='relay',policy='relay',pair=true){
  return {getConfiguration:()=>({iceTransportPolicy:policy}),getStats:async()=>new Map([
    ['t',{type:'transport',selectedCandidatePairId:pair?'p':undefined}],
    ['p',{state:'succeeded',localCandidateId:'l',remoteCandidateId:'r'}],
    ['l',{candidateType:local}],['r',{candidateType:remote}]
  ])};
}
test('reject direct, unknown, missing statistics and fallback',async()=>{
  await assertRelay(pc());
  for(const p of [pc('host'),pc('relay','srflx'),pc('relay','relay','all'),pc('relay','relay','relay',false),{getConfiguration:()=>({iceTransportPolicy:'relay'})}]) await assert.rejects(assertRelay(p));
});
