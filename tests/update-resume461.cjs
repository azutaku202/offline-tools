// Regression tests for the exact helpers embedded in update.js.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const src=fs.readFileSync(require('node:path').join(__dirname,'../update.js'),'utf8');
const code=src.split('// BEGIN UPDATE SUPPORT 461')[1].split('// END UPDATE SUPPORT 461')[0];
const {stageName,runBounded,retryDownload,checkedCache}=vm.runInNewContext(code+';({stageName,runBounded,retryDownload,checkedCache})');
(async()=>{
 assert.equal(stageName('4.2.61','a'.repeat(64),true,'b'.repeat(16)),'offline-release-v4.2.61-'+'a'.repeat(64));
 assert.equal(stageName('4.2.61','a'.repeat(64),false,'b'.repeat(16)),'offline-release-v4.2.61-'+'b'.repeat(16));
 let tries=0;assert.equal(await retryDownload(async()=>{if(++tries<3)throw Error('temporary');return 7},()=>{},async()=>{}),7);assert.equal(tries,3);
 tries=0;let canceled=false;await assert.rejects(retryDownload(async()=>{tries++;canceled=true;throw Error('network')},()=>{if(canceled)throw Error('cancel')},async()=>{}),/cancel/);assert.equal(tries,1);
 tries=0;await assert.rejects(retryDownload(async()=>{tries++;throw Error('bad')},()=>{},async()=>{}),/bad/);assert.equal(tries,3);
 const hash=async b=>crypto.createHash('sha256').update(b).digest('hex'),data=Buffer.from('abc'),cache={match:async()=>({ok:true,arrayBuffer:async()=>data,headers:{get:()=> 'text/plain'}})};
 assert.equal((await checkedCache(cache,'x',await hash(data),hash)).bytes,data);assert.equal(await checkedCache(cache,'x','0'.repeat(64),hash),null);
 let release;const gate=new Promise(r=>release=r);await assert.rejects(runBounded([0,1,2],2,async f=>{if(f===0){await gate;throw Error('abort')}throw Error('root cause')},()=>release()),/root cause/);
 const root=require('node:path').join(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(root+'/version.json','utf8')),latest=JSON.parse(fs.readFileSync(root+'/latest.json','utf8'));
 assert.equal(latest.manifestHash,await hash(fs.readFileSync(root+'/version.json')));
 for(const f of ['update.js','install.html'])assert.equal(manifest.sha256['./'+f],await hash(fs.readFileSync(root+'/'+f)));
 assert.ok(fs.readFileSync(root+'/install.html','utf8').includes(src));
 console.log('OFFLINE updater resume regression passed');
})().catch(e=>{console.error(e);process.exitCode=1});
