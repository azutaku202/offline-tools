/* Same-origin Japan atlas: explicit one-button install, immutable 8MiB parts.
   Ordinary app update and all saved-map reads remain network-free. */
(()=>{'use strict';
const VERSION='japan-compact-20261206-z13',RELEASE='4.1.37',CHUNK=8*1024*1024,MAX=650*1024*1024;
const check=(x,m)=>{if(!x)throw Error(m)};
function prepare(meta,packApi,lib){
 const m=lib.sourceInfo(meta?.manifest,packApi);
 check(meta.zoom===13&&meta.validation?.municipalRecords===1916&&meta.validation.prefectures===47&&meta.validation.missingCount===0&&/^[a-f0-9]{64}$/.test(meta.sha256),'全国地図の検証情報が不正です');
 check(m.datasetVersion===VERSION&&m.archive.schema==='protomaps'&&m.archive.bytes<=MAX&&m.archive.chunkSize===CHUNK&&m.source.license==='ODbL-1.0','全国地図の配布版が不正です');
 const bounds=m.packs[0].bounds;
 for(let i=0;i<m.packs.length;i++)check(m.packs[i].file==='map-japan-compact-20261206-'+String(i).padStart(3,'0')+'.bin'&&m.packs[i].bounds.every((v,j)=>v===bounds[j]),'全国地図の分割情報が不正です');
 return m
}
async function fetchPart(p,{fetcher=fetch,base=location.href,signal}={}){
 const url=new URL(p.file,base);check(url.protocol==='https:'&&url.origin===new URL(base).origin,'地図配布URLが不正です');
 // Protocol 1 worker explicitly permits this URL only for user-initiated acquisition.
 url.searchParams.set('offline-install',RELEASE);
 const r=await fetcher(url.href,{signal,cache:'no-store',credentials:'same-origin',redirect:'error'});
 if(r.status!==200||!r.body?.getReader){try{await r.body?.cancel()}catch{}throw Error('全国地図を取得できません（HTTP '+r.status+'）')}
 // Content-Length describes the encoded HTTP representation, not the decoded
 // Fetch body. GitHub Pages sends gzip (including incompressible chunks).
 // The bounded decoded-byte count and SHA-256 are authoritative.
 const rd=r.body.getReader(),parts=[];let received=0;
 try{for(;;){const x=await rd.read();if(x.done)break;received+=x.value.byteLength;check(received<=p.bytes,'展開後の地図データ容量超過：'+p.id);parts.push(x.value)}}
 finally{try{await rd.cancel()}catch{}}
 check(received===p.bytes,'地図データ容量不一致：'+p.id+'（受信 '+received+' / 必要 '+p.bytes+' バイト）');
 return new Blob(parts,{type:'application/octet-stream'})
}
async function install(meta,{adapter,packApi,lib,Archive,estimate,signal,onProgress=()=>{},allowed=()=>true,fetcher,base}){
 const m=prepare(meta,packApi,lib),total=m.archive.bytes;
 const stop=()=>check(!signal?.aborted&&allowed(),'通信を中止しました。再度ボタンを押すと再開できます');
 let reused=0;
 // Validate the complete stored archive before atomically replacing the active pointer.
 const facade={...adapter,activate:async(old,next)=>{
  stop();const blob=lib.virtualBlob(next,adapter,packApi);
  try{const a=await new Archive(blob).init();check(a.schema==='protomaps'&&a.h.max===13&&a.h.bounds.every((v,i)=>Math.abs(v-next.packs[0].bounds[i])<=1e-7),'保存した全国地図の範囲または形式が違います');stop();return await adapter.activate(old,next)}
  finally{blob.release()}
 }};
 stop();onProgress({phase:'check',loaded:0,total});
 const result=await packApi.store(facade,{estimate}).install(m,{signal,
 onInspect:v=>{stop();reused=v.reusedBytes;onProgress({phase:'check',loaded:reused,total})},
 load:async p=>{stop();const b=await fetchPart(p,{signal,fetcher,base});stop();return b},
 onProgress:v=>onProgress({phase:'download',loaded:Math.min(total,reused+v.downloaded),total}),
 onVerify:v=>onProgress({phase:'verify',loaded:v.bytes,total})});
 onProgress({phase:'complete',loaded:total,total});
 return result
}
function isKnown(version){return version===VERSION||version==='japan-20261206'}
const api={VERSION,RELEASE,prepare,fetchPart,install,isKnown};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_COMPACT_MAP=api;
})();
