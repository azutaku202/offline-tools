'use strict';
// Map release baseline: verify exact asset bytes and exercise the real worker
// against an in-memory Cache Storage. No browser or external network required.
// Run: node tests/map-release-baseline.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname,'..');
const bytes = p => fs.readFileSync(path.join(root,p));
const text = p => bytes(p).toString('utf8');
const hash = b => createHash('sha256').update(b).digest('hex');
function dependencies(html) {
  return [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)]
    .map(m=>m[1]).filter(x=>! /^(?:https?:|data:|#|\/\/)/i.test(x));
}
function checkManifest() {
  const m=JSON.parse(text('version.json')), l=JSON.parse(text('latest.json'));
  assert.equal(m.version,l.version);
  assert.equal(hash(bytes('version.json')),l.manifestHash);
  assert.equal(new Set(m.files).size,m.files.length);
  assert.ok(m.files.length>=5&&m.files.length<=500);
  for(const p of ['./','./version.json','./index.html','./sw.js'])assert.ok(m.files.includes(p));
  for(const p of m.files)if(p!=='./'&&p!=='./version.json'){
    assert.match(p,/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/);
    assert.match(m.sha256[p],/^[a-f0-9]{64}$/);
  }
  const assets=[...new Set(['map39.html',...dependencies(text('map39.html')),'sw.js','update.js'])];
  let mapBytes=0, mapUiBytes=0;
  for(const p of assets){
    assert.ok(m.files.includes('./'+p),p+' absent from manifest');
    const b=bytes(p);assert.equal(hash(b),m.sha256['./'+p],p+' hash mismatch');
    if(/^map/.test(p))mapBytes+=b.length;
    if(/^(map|ui41)/.test(p))mapUiBytes+=b.length;
  }
  return {version:m.version,manifestFiles:m.files.length,verifiedAssets:assets.length,mapBytes,mapUiBytes,assets};
}
// Environment is injected so the identical worker test can be run in a
// browser-independent JS harness as well as the Node command above.
async function checkWorker(source,assets,makeEnv,assert) {
  const scope='https://example.invalid/offline-tools/';
  const env=makeEnv(scope);
  const key='offline-release-v4.1.13-0123456789abcdef';
  const meta=await env.caches.open('offline-release-control-v1');
  const active=await env.caches.open(key);
  await meta.put(scope+'__offline_active__',new env.Response(JSON.stringify({cache:key,version:'4.1.13'})));
  for(const p of assets)await active.put(scope+p,new env.Response('asset:'+p));
  await active.put(scope+'index.html',new env.Response('home'));
  env.run(source);
  let count=0;
  for(const p of assets){
    const response=await env.dispatch(p,p.endsWith('.html')?'navigate':'cors');
    assert.equal(response.status,200);
    assert.equal(await response.text(),'asset:'+p);
    count++;
  }
  const q=await env.dispatch('map39.js?cachebust=1','cors');
  assert.equal(await q.text(),'asset:map39.js');
  const absent=await env.dispatch('missing-map.pmtiles','cors');
  assert.equal(absent.status,503);
  const absentPage=await env.dispatch('missing-map.html','navigate');
  assert.equal(absentPage.status,503);
  assert.equal(env.network.length,0,'normal map reads attempted a network fetch');
  // Explicit installer request is distinguished from normal reads.
  const update=await env.dispatch('map39.js?offline-install=4.1.13','cors');
  assert.equal(update.status,200);
  assert.equal(env.network.length,1);
  // Reset to test uninstalled state (no release pointer or legacy cache).
  await env.caches.delete(key);
  await env.caches.delete('offline-release-control-v1');
  const cold=await env.dispatch('map39.html','navigate');
  assert.equal(cold.status,503);
  assert.equal(env.network.length,1,'uninstalled page tried automatic fetch');
  return {cachedAssets:count,queryIgnored:true,missingAsset503:true,missingPage503:true,
    explicitInstallNetwork:1,ordinaryReadNetwork:0,coldStart503:true};
}
function nodeEnv(scope){
  const stores=new Map(),listeners=new Map(),network=[];
  const normalize=(x,ignore)=>{const u=new URL(typeof x==='string'?x:x.url,scope);if(ignore)u.search='';return u.href};
  const caches={
    async keys(){return [...stores.keys()]},
    async open(k){if(!stores.has(k))stores.set(k,new Map());const m=stores.get(k);
      return {async match(q,o={}){const r=m.get(normalize(q,o.ignoreSearch));return r?.clone()},
        async put(q,r){m.set(normalize(q,false),r.clone())}}},
    async delete(k){return stores.delete(k)}
  };
  const self={registration:{scope},location:{origin:new URL(scope).origin},
    addEventListener:(n,fn)=>listeners.set(n,fn),clients:{claim(){}},skipWaiting(){}};
  return {caches,Response,network,run(source){vm.runInNewContext(source,{self,caches,URL,Response,
    fetch:async q=>{network.push(q.url);return new Response('explicit network')}})},
    async dispatch(p,mode){const request={url:new URL(p,scope).href,method:'GET',mode,headers:new Headers()};
      let result;listeners.get('fetch')({request,respondWith:r=>{result=r}});
      assert.ok(result,'worker did not handle '+p);return await result}};
}
module.exports={checkWorker};
if(require.main===module)(async()=>{
  const report=checkManifest();
  report.worker=await checkWorker(text('sw.js'),report.assets,nodeEnv,assert);
  delete report.assets;console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
