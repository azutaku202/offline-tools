'use strict';
// Test the production storage core using an in-memory adapter and real hashes.
async function run(api,hash,makeBlob){
 const check=(v,m)=>{if(!v)throw Error(m)};
 let active=null,failWrite=false,failActivation=false,net=0,reads=0,quota=Infinity;
 const blobs=new Map(),adapter={
  async getActive(){return active?JSON.parse(JSON.stringify(active)):null},
  async getBlob(k){return blobs.get(k)},
  async putBlob(k,v){if(failWrite)throw Error('quota write failed');blobs.set(k,v)},
  async activate(old,next){if(failActivation||JSON.stringify(old)!==JSON.stringify(active))return false;active=next;return true}
 };
 const s=api.store(adapter,{hash,estimate:async()=>({quota,usage:0})});
 const data=[makeBlob([1,2,3,4]),makeBlob([5,6,7,8,9]),makeBlob([10,11,12]),makeBlob([21,22,23])];
 const rows=[];
 for(let i=0;i<data.length;i++)rows.push({id:'p'+i,file:'p'+i+'.pmtiles',bytes:data[i].size,sha256:await hash(data[i]),bounds:[139,35,140,36]});
 const manifest=(v,packs)=>({schemaVersion:1,datasetVersion:v,source:{attribution:'test fixtures',license:'test'},packs});
 const load=async p=>{net++;return data[Number(p.id.slice(1))]};
 async function rejects(f,m){let no=false;try{await f()}catch{no=true}check(no,m)}
 let tests=0;const pass=(v,m)=>{check(v,m);tests++};
 pass(!(await s.audit()).ready,'cold start');
 let r=await s.install(manifest('v1',[rows[0],rows[1]]),{load});
 pass(r.downloaded===9&&net===2&&(await s.audit()).ready,'initial installation');
 const h=await s.open('p0'),b=await h.slice(1,3).arrayBuffer();pass(String(new Uint8Array(b))==='2,3'&&net===2,'range read offline');
 await rejects(()=>h.slice(-1,3),'invalid range');tests++;
 await rejects(()=>s.install(manifest('v2',[rows[0],rows[2],rows[3]]),{load:async p=>{if(p.id==='p3')throw Error('network lost');return load(p)}}),'interruption');tests++;
 pass(active.datasetVersion==='v1'&&blobs.has(rows[2].sha256),'old version and staged chunk preserved');
 const oldNet=net;r=await s.install(manifest('v2',[rows[0],rows[2],rows[3]]),{load});
 pass(r.downloaded===3&&r.reused===2&&net===oldNet+1&&active.datasetVersion==='v2','resume and reuse');
 await rejects(()=>s.install(manifest('bad',[{...rows[1],sha256:'0'.repeat(64)}]),{load}),'hash mismatch');tests++;
 pass(active.datasetVersion==='v2','bad hash preserves old version');
 quota=0;await rejects(()=>s.install(manifest('quota',[{...rows[1],sha256:'1'.repeat(64)}]),{load}),'quota preflight');tests++;quota=Infinity;
 blobs.delete(rows[1].sha256);failWrite=true;let writeAttempted=false;await rejects(()=>s.install(manifest('write',[rows[1]]),{load:async p=>{writeAttempted=true;return load(p)}}),'write error');tests++;pass(writeAttempted&&active.datasetVersion==='v2'&&!blobs.has(rows[1].sha256),'write failure preserves active version');failWrite=false;
 failActivation=true;await rejects(()=>s.install(manifest('race',[rows[0]]),{load}),'activation conflict');tests++;failActivation=false;
 pass(active.datasetVersion==='v2','conflict preserves old version');
 await rejects(()=>s.install(manifest('cancel',[rows[0]]),{load,signal:{aborted:true}}),'cancel');tests++;
 blobs.delete(rows[2].sha256);let a=await s.audit();pass(!a.ready&&a.missing.includes('p2'),'missing data detected');
 await rejects(()=>s.open('p2'),'missing pack open');tests++;
 await s.install(manifest('v2',[rows[0],rows[2],rows[3]]),{load});pass((await s.audit()).ready,'repair');
 blobs.set(rows[2].sha256,makeBlob([0,0,0]));a=await s.audit();pass(!a.ready&&a.missing.includes('p2'),'same-size corruption detected');
 await rejects(()=>s.install(manifest('duplicate',[rows[0],rows[0]]),{load}),'duplicate IDs');tests++;
 return {tests,networkCalls:net,finalVersion:active.datasetVersion};
}
module.exports={run};
if(typeof require!=='undefined'&&require.main===module){
 const {createHash}=require('node:crypto'),api=require('../map-pack-store.js');
 const hash=async b=>createHash('sha256').update(Buffer.from(await b.arrayBuffer())).digest('hex');
 run(api,hash,a=>new Blob([Uint8Array.from(a)])).then(console.log).catch(e=>{console.error(e);process.exitCode=1})
}
