'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {channels,scope,eligible,argv,createWorker}=require('./ondemand-worker.cjs'),{allowed,publicIPv4}=require('./ondemand-egress.cjs');
const id='abcdefghijk',channel='UC'+'A'.repeat(22),approved=channels(JSON.stringify([channel]));
test('no arbitrary URLs, cookies, private, age-restricted, DRM or unapproved channels',()=>{
 assert.throws(()=>argv('https://localhost','/tmp',100));
 const m={id,extractor_key:'Youtube',availability:'public',channel_id:channel,live_status:'not_live',duration:10};
 assert.equal(eligible(m,id,approved),true);
 for(const patch of [{availability:'private'},{availability:'unlisted'},{has_drm:true},{channel_id:'UC'+'B'.repeat(22)},{age_limit:18},{is_live:true},{live_status:'is_upcoming'},{extractor_key:'Generic'}])assert.equal(eligible({...m,...patch},id,approved),false);
 assert.equal(channels('[]').size,0);
 assert.throws(()=>channels('["invalid"]'));
 const args=argv(id,'/tmp/job',100,channel);assert.ok(args.includes('--no-cookies'));assert.equal(args.at(-1),'https://www.youtube.com/watch?v='+id);
 assert.throws(()=>argv(id,'/tmp',100,';evil'));
});
test('proxy permits only YouTube TLS and blocks private/reserved IPv4',()=>{
 assert.equal(allowed('www.youtube.com:443'),'www.youtube.com');
 assert.equal(allowed('r1.googlevideo.com:443'),'r1.googlevideo.com');
 for(const h of ['youtube.com.evil.example:443','localhost:443','169.254.169.254:443','www.youtube.com:80','www.youtube.com:443/foo'])assert.equal(allowed(h),null);
 for(const ip of ['10.0.0.1','127.0.0.1','169.254.169.254','192.168.1.1','172.16.1.1','100.64.0.1','::1','224.0.0.1','192.0.2.1','198.18.0.1'])assert.equal(publicIPv4(ip),false);
 assert.equal(publicIPv4('8.8.8.8'),true);
});
test('worker sends file only through fixed route and removes temporary job',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'offline-ondemand-')),bytes=Buffer.from('fake MP4 fixture only');
 const s=createWorker({approved,root,maxBytes:1024*1024,fetchVideo:async(v,dir)=>{assert.equal(v,id);const file=path.join(dir,'media.mp4');fs.writeFileSync(file,bytes);return {file,size:bytes.length}}});
 await new Promise(ok=>s.listen(0,'127.0.0.1',ok));t.after(async()=>{s.closeAllConnections();await new Promise(ok=>s.close(ok));fs.rmSync(root,{recursive:true,force:true})});
 const base='http://127.0.0.1:'+s.address().port;
 assert.equal((await fetch(base+'/v1/file/'+id+'.mp4')).status,404);
 assert.equal((await fetch(base+'/v1/file/https://localhost',{method:'POST'})).status,404);
 const r=await fetch(base+'/v1/file/'+id+'.mp4',{method:'POST'});assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 for(let i=0;i<20&&fs.readdirSync(root).length;i++)await new Promise(ok=>setTimeout(ok,10));
 assert.deepEqual(fs.readdirSync(root),[]);
});

test('explicit public scope needs no per-channel registration but keeps access restrictions',()=>{
 assert.throws(()=>scope({}));
 assert.throws(()=>scope({OFFLINE_ONDEMAND_AUTHORIZED:'1'}));
 const publicScope=scope({OFFLINE_ONDEMAND_AUTHORIZED:'1',OFFLINE_ONDEMAND_SCOPE:'public'});
 assert.equal(publicScope.size,0);
 const m={id,extractor_key:'Youtube',availability:'public',channel_id:'UC'+'B'.repeat(22),live_status:'not_live',duration:10};
 assert.equal(eligible(m,id,publicScope),true);
 for(const patch of [{availability:'private'},{availability:'unlisted'},{availability:'subscriber_only'},{channel_id:''},{has_drm:true},{age_limit:18},{is_live:true},{live_status:'is_upcoming'}])assert.equal(eligible({...m,...patch},id,publicScope),false);
 assert.equal(eligible(m,id,approved),false);
 assert.throws(()=>scope({OFFLINE_ONDEMAND_AUTHORIZED:'1',OFFLINE_ONDEMAND_SCOPE:'public',OFFLINE_ONDEMAND_CHANNELS:'invalid'}));
});
