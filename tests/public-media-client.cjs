'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../theater-public-media.js');
const base='https://media.example.com',id='abcdefghijk';
test('strict HTTPS endpoint and disabled default',()=>{assert.equal(C.endpoint(''),null);for(const v of ['http://example.com','https://127.0.0.1','https://x.local','https://user@domain.com','https://domain.com/a'])assert.throws(()=>C.endpoint(v));});
test('catalog never controls the download destination',async()=>{
 const j={id,title:'Test',size:12,url:'https://attacker.example/file'};
 const f=async(url,options)=>{assert.equal(url,base+'/v1/catalog/'+id);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');return Response.json(j)};
 assert.deepEqual(await C.lookup(base,id,undefined,f),{url:base+'/v1/video/'+id+'.mp4',title:'Test',size:12});
 await assert.rejects(C.lookup(base,id,undefined,async()=>Response.json({...j,size:Number.MAX_SAFE_INTEGER+1})));
 await assert.rejects(C.lookup(base,id,undefined,async()=>new Response('x'.repeat(5000))));
 await assert.rejects(C.lookup(base,id,undefined,async()=>new Response(null,{status:404})));
});

test('publisher direct downloads require a separately configured trusted origin',async()=>{
 const publisher='https://creator.example.com',f=async()=>Response.json({id,title:'Original',size:32,publisher,url:'https://untrusted.example/file'});
 await assert.rejects(C.lookup(base,id,undefined,f,[]));
 assert.deepEqual(await C.lookup(base,id,undefined,f,[publisher]),{url:publisher+'/offline-media/'+id+'.mp4',title:'Original',size:32,publisher});
});

test('large approved originals are accepted; storage limits are enforced by the downloader',async()=>{
 const publisher='https://creator.example.com',size=1024**3;
 const data=await C.lookup(base,id,undefined,async()=>Response.json({id,title:'Large original',size,publisher}),[publisher]);
 assert.equal(data.size,size);
});

test('unregistered video can use only the configured on-demand route',async()=>{
 const result=await C.lookup(base,id,undefined,async()=>Response.json({id,title:'YouTube '+id,size:null,onDemand:true,url:'https://evil.example'}));
 assert.equal(result.url,base+'/v1/ondemand/'+id+'.mp4');assert.equal(result.onDemand,true);assert.equal(result.size,null);
 assert.equal(C.isOnDemand(base,result.url),true);
 for(const u of ['https://evil.example/v1/ondemand/'+id+'.mp4',result.url+'?url=x',result.url+'/x'])assert.equal(C.isOnDemand(base,u),false);
 await assert.rejects(C.lookup(base,id,undefined,async()=>Response.json({id,title:'Test',size:10,onDemand:true})));
});
