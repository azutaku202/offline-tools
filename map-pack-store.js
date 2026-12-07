'use strict';
// Independent map-pack storage core. No network access during reads.
// Adapter contract: immutable content-addressed blobs; atomic activation CAS.
const MAX=64*1024*1024, check=(v,m)=>{if(!v)throw Error(m)};
function validate(m){
 check(m?.schemaVersion===1&&typeof m.datasetVersion==='string'&&/^[a-zA-Z0-9_.-]{1,80}$/.test(m.datasetVersion),'invalid dataset version');
 check(m.source&&typeof m.source.attribution==='string'&&m.source.attribution.length&&typeof m.source.license==='string'&&m.source.license.length,'missing attribution');
 check(Array.isArray(m.packs)&&m.packs.length>0&&m.packs.length<=100000,'invalid pack count');
 const seen=new Set();
 for(const p of m.packs){
  check(/^[a-zA-Z0-9_-]{1,100}$/.test(p.id)&&!seen.has(p.id),'invalid or duplicate pack ID');seen.add(p.id);
  check(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,150}$/.test(p.file)&&p.file!=='.'&&p.file!=='..','invalid pack path');
  check(/^[a-f0-9]{64}$/.test(p.sha256)&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=MAX,'invalid pack hash or length');
  const b=p.bounds;check(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]>=-180&&b[2]<=180&&b[1]>=-90&&b[3]<=90&&b[0]<b[2]&&b[1]<b[3],'invalid pack bounds');
 }
 return JSON.parse(JSON.stringify(m));
}
async function digest(blob){
 const b=await blob.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);
 return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('');
}
async function valid(blob,p,hash){
 return !!blob&&blob.size===p.bytes&&await hash(blob)===p.sha256
}
function store(adapter,{hash=digest,estimate=async()=>null}={}){
 let busy=false;
 async function install(manifest,{load,signal,onProgress=()=>{},onInspect=()=>{},onVerify=()=>{}}={}){
  check(!busy,'install already running');check(typeof load==='function','missing explicit loader');busy=true;
  const stop=()=>check(!signal?.aborted,'installation cancelled');
  try{
   const m=validate(manifest),previous=await adapter.getActive(),unique=new Map(),missing=[];
   for(const p of m.packs){const old=unique.get(p.sha256);check(!old||old.bytes===p.bytes,'conflicting content length');if(!old)unique.set(p.sha256,p)}
   let pendingBytes=0,reusedBytes=0,inspected=0;for(const p of unique.values()){stop();if(!await valid(await adapter.getBlob(p.sha256),p,hash)){missing.push(p);pendingBytes+=p.bytes}else reusedBytes+=p.bytes;onInspect({inspected:++inspected,total:unique.size,reusedBytes,pendingBytes})}
   check(Number.isSafeInteger(pendingBytes),'size overflow');
   const e=await estimate();if(e&&Number.isFinite(e.quota)&&Number.isFinite(e.usage))check(pendingBytes<=Math.max(0,e.quota-e.usage),'insufficient storage');
   let downloaded=0;
   for(const p of missing){
    stop();const blob=await load(p,signal);stop();check(await valid(blob,p,hash),'pack hash or length mismatch: '+p.id);
    await adapter.putBlob(p.sha256,blob);stop();downloaded+=p.bytes;onProgress({downloaded,total:pendingBytes,id:p.id});
   }
   // Keep old active manifest on cancellation, quota failure or corrupt data.
   let verifiedBytes=0;for(const p of unique.values()){stop();check(await valid(await adapter.getBlob(p.sha256),p,hash),'stored pack failed verification: '+p.id);verifiedBytes+=p.bytes;onVerify({bytes:verifiedBytes,id:p.id})}
   stop();check(await adapter.activate(previous,m),'active dataset changed during installation');
   return {datasetVersion:m.datasetVersion,downloaded,reused:unique.size-missing.length,packs:m.packs.length};
  }finally{busy=false}
 }
 async function audit(){
  const m=await adapter.getActive();if(!m)return {ready:false,missing:[],version:null};
  const manifest=validate(m),missing=[];
  for(const p of manifest.packs){try{if(!await valid(await adapter.getBlob(p.sha256),p,hash))missing.push(p.id)}catch{missing.push(p.id)}}
  return {ready:!missing.length,missing,version:manifest.datasetVersion};
 }
 async function open(id){
  const m=await adapter.getActive();check(m,'no active dataset');const p=validate(m).packs.find(p=>p.id===id);check(p,'pack not in active dataset');
  const blob=await adapter.getBlob(p.sha256);check(blob&&blob.size===p.bytes,'pack missing or wrong length; repair required');
  // Read-only handles are released by callers; audit verifies content hashes.
  return {size:blob.size,slice(start,end){check(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&end<=blob.size,'range out of bounds');return blob.slice(start,end)}}
 }
 return {install,audit,open};
}
async function idbAdapter(name='offline-map-packs-v1'){
 const db=await new Promise((ok,bad)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{r.result.createObjectStore('blobs');r.result.createObjectStore('control')};r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);r.onblocked=()=>bad(Error('database upgrade blocked'))});
 function tx(table,mode,fn){return new Promise((ok,bad)=>{const t=db.transaction(table,mode),r=fn(t.objectStore(table));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>bad(t.error||Error('storage transaction failed'))})}
 return {
  getActive:()=>tx('control','readonly',s=>s.get('active')).then(v=>v||null),
  getBlob:k=>tx('blobs','readonly',s=>s.get(k)),
  putBlob:(k,v)=>tx('blobs','readwrite',s=>s.put(v,k)),
  activate:(previous,next)=>new Promise((ok,bad)=>{
   const t=db.transaction(['control','blobs'],'readwrite'),s=t.objectStore('control'),b=t.objectStore('blobs'),r=s.get('active');let success=false;
   r.onsuccess=()=>{
    if(JSON.stringify(r.result||null)!==JSON.stringify(previous))return;
    const keys=[...new Set((next?.packs||[]).map(p=>p.sha256))];let left=keys.length,missing=false;
    const finish=()=>{if(!missing){s.put(next,'active');success=true}};
    if(!left){finish();return}
    for(const k of keys){const q=b.getKey(k);q.onsuccess=()=>{if(q.result===undefined)missing=true;if(--left===0)finish()}}
   };
   t.oncomplete=()=>ok(success);t.onabort=t.onerror=()=>bad(t.error||Error('activation failed'))
  }),
  clearAll:()=>new Promise((ok,bad)=>{const t=db.transaction(['control','blobs'],'readwrite');t.objectStore('control').clear();t.objectStore('blobs').clear();t.oncomplete=()=>ok();t.onabort=t.onerror=()=>bad(t.error||Error('clear failed'))}),
  close:()=>db.close()
 }
}
const api={validate,store,idbAdapter,digest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_MAP_PACKS=api;
