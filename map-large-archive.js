/* Chunked local PMTiles archive. No network calls. */
(()=>{'use strict';
const CHUNK=8*1024*1024,MAX=16*1024*1024*1024,READ=16*1024*1024;
const check=(v,m)=>{if(!v)throw Error(m)};
function sourceInfo(manifest,packApi){
 const m=packApi.validate(manifest),a=m.archive;
 check(a&&Number.isSafeInteger(a.bytes)&&a.bytes>127&&a.bytes<=MAX&&a.chunkSize===CHUNK,'invalid national archive size');
 check(typeof a.name==='string'&&a.name.length<=160&&typeof a.schema==='string','invalid national archive metadata');
 check(m.packs.length===Math.ceil(a.bytes/CHUNK),'invalid archive chunk count');
 for(let i=0;i<m.packs.length;i++){const p=m.packs[i];check(p.id==='part-'+i&&p.bytes===Math.min(CHUNK,a.bytes-i*CHUNK),'invalid archive chunk sequence')}
 return m
}
function virtualBlob(m,adapter,packApi){
 m=sourceInfo(m,packApi);const size=m.archive.bytes,cache=new Map(),pending=new Map();let epoch=0;
 async function chunk(i){
  if(cache.has(i)){const b=cache.get(i);cache.delete(i);cache.set(i,b);return b}
  if(pending.has(i))return pending.get(i);
  const p=m.packs[i];check(p,'chunk out of range');const current=epoch;
  const q=(async()=>{const blob=await adapter.getBlob(p.sha256);check(blob&&blob.size===p.bytes,'地図データが不足しています');const raw=await blob.arrayBuffer();const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');check(digest===p.sha256,'地図データが破損しています');const bytes=new Uint8Array(raw);if(epoch===current){cache.set(i,bytes);while(cache.size>3)cache.delete(cache.keys().next().value)}return bytes})();
  pending.set(i,q);try{return await q}finally{if(pending.get(i)===q)pending.delete(i)}
 }
 return {size,slice(start,end){
  check(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&end<=size&&end-start<=READ,'invalid archive read range');
  return {size:end-start,async arrayBuffer(){
   if(start===end)return new ArrayBuffer(0);
   const first=Math.floor(start/CHUNK),last=Math.floor((end-1)/CHUNK);
   if(first===last){const b=await chunk(first),local=start-first*CHUNK;check(local+end-start<=b.length,'chunk read failed');return b.slice(local,local+end-start).buffer}
   const parts=await Promise.all(Array.from({length:last-first+1},(_,j)=>chunk(first+j)));
   const out=new Uint8Array(end-start);let offset=start;
   for(let j=0;j<parts.length;j++){const b=parts[j],local=offset-(first+j)*CHUNK,n=Math.min(b.length-local,end-offset);check(n>0,'chunk read failed');out.set(b.subarray(local,local+n),offset-start);offset+=n}
   check(offset===end,'chunk read incomplete');return out.buffer
  }}
 },release(){epoch++;cache.clear();pending.clear()}};
}
async function installFile(file,{adapter,packApi,Archive,estimate,signal,onProgress=()=>{}}){
 check(file&&Number.isSafeInteger(file.size)&&file.size>127&&file.size<=MAX,'PMTilesは16GiB以下にしてください');
 const stop=()=>check(!signal?.aborted,'取り込みを中止しました');stop();
 const archive=await new Archive(file).init();
 const parts=[],bounds=archive.h.bounds;let hashed=0;
 for(let i=0,o=0;o<file.size;i++,o+=CHUNK){stop();const blob=file.slice(o,Math.min(file.size,o+CHUNK));const sha256=await packApi.digest(blob);parts.push({id:'part-'+i,file:'part-'+i+'.bin',bytes:blob.size,sha256,bounds});hashed+=blob.size;onProgress({phase:'hash',loaded:hashed,total:file.size})}
 stop();
 const identity=await packApi.digest(new Blob([parts.map(p=>p.sha256).join('')],{type:'text/plain'}));const name=String(file.name||'日本地図.pmtiles').slice(0,160),manifest={schemaVersion:1,datasetVersion:'archive-'+identity.slice(0,40),source:{attribution:String(archive.metadata.attribution||'OpenStreetMap contributors').slice(0,2000),license:'元ファイルの利用条件を確認'},archive:{bytes:file.size,chunkSize:CHUNK,name,schema:archive.schema},packs:parts};
 sourceInfo(manifest,packApi);
 const store=packApi.store(adapter,{estimate:estimate||(()=>Promise.resolve(null))});
 await store.install(manifest,{signal,load:async p=>{const i=Number(p.id.slice(5));return file.slice(i*CHUNK,i*CHUNK+p.bytes)},onProgress:v=>onProgress({phase:'save',loaded:v.downloaded,total:v.total})});
 return manifest
}
async function open({adapter,packApi,Archive}){
 const manifest=await adapter.getActive();if(!manifest)return null;const m=sourceInfo(manifest,packApi),blob=virtualBlob(m,adapter,packApi),archive=await new Archive(blob).init();
 check(archive.schema===m.archive.schema,'archive schema mismatch');
 return {id:'national-local-'+m.datasetVersion,name:m.archive.name,blob,archive,managed:true,saved:Date.now(),datasetVersion:m.datasetVersion}
}
const api={CHUNK,MAX,sourceInfo,virtualBlob,installFile,open};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_LARGE_ARCHIVE=api;
})();
