'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createRegistry}=require('./public-registry.cjs');
test('ownership and quotas',()=>{const r=createRegistry({maxSessions:2,maxJobs:1});const a=r.issue(),b=r.issue();
 assert.throws(()=>r.issue());assert.throws(()=>r.submit(a,'https://localhost',true));assert.throws(()=>r.submit(a,'abcdefghijk',false));
 const j=r.submit(a,'abcdefghijk',true);assert.throws(()=>r.finish(b,j.id));assert.throws(()=>r.submit(b,'abcdefghijk',true));r.finish(a,j.id);assert.equal(j.signal.aborted,true);r.stop();assert.throws(()=>r.issue());});
test('expiry revokes jobs and secrets',()=>{let t=0;const r=createRegistry({now:()=>t,ttl:1000});const a=r.issue(),j=r.submit(a,'abcdefghijk',true);t=1000;r.sweep();assert.equal(j.signal.aborted,true);assert.throws(()=>r.submit(a,'abcdefghijk',true));});
