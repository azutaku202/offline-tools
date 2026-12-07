/* Verified, offline bundled map pilots. OSM-derived data: ODbL 1.0. */
(()=>{'use strict';
const VERSION='pilot-20261011-v1';
const expected={'pilot-tokyo':'7999996f36f88e984269d925c00c03452df6fff60242a3a5b85f1674103821c6','pilot-kyoto':'7a1a93cbcf5346f479a74444f7cc952d63376fa65ac1bbe1e60d2702e1d8d618'};
const must=(v,m)=>{if(!v)throw Error(m)};
async function load(data,{Archive,packApi,makeBlob,decode,openAdapter,estimate}){
 const list=Array.isArray(data)?data:[],records=[],blobs=new Map();
 must(list.length===Object.keys(expected).length,'同梱地図が不足しています');
 for(const p of list){
  must(p&&Object.hasOwn(expected,p.id)&&expected[p.id]===p.sha256&&!blobs.has(p.id),'同梱地図の識別情報が不正です');
  must(typeof p.base64==='string'&&p.base64.length<=2000000,'同梱地図のサイズが不正です');
  const blob=makeBlob(decode(p.base64));
  must(blob.size===p.bytes&&await packApi.digest(blob)===expected[p.id],'同梱地図のSHA-256が一致しません');
  const archive=await new Archive(blob).init();
  must(archive.h.min===14&&archive.h.max===16&&Array.isArray(p.bounds)&&p.bounds.length===4&&archive.h.bounds.every((v,i)=>v===p.bounds[i]),'同梱地図の範囲が一致しません');
  must(archive.metadata['osm:timestamp']===p.osmBase&&String(archive.metadata.attribution).includes('OpenStreetMap'),'出典情報が不正です');
  const rec={id:p.id,name:p.name,blob,archive,bundled:true,saved:Date.parse(p.osmBase),sourceURL:p.sourceURL,sha256:p.sha256};
  records.push(rec);blobs.set(p.id,blob);
 }
 let persistent=false,storageError='';
 if(openAdapter){
  let adapter;
  try{
   adapter=await openAdapter();
   const store=packApi.store(adapter,{estimate:estimate||(()=>Promise.resolve(null))});
   const m={schemaVersion:1,datasetVersion:VERSION,source:{attribution:'OpenStreetMap contributors',license:'ODbL-1.0'},packs:list.map(p=>({id:p.id,file:p.file,sha256:p.sha256,bytes:p.bytes,bounds:p.bounds}))};
   await store.install(m,{load:async p=>blobs.get(p.id)});
   const audit=await store.audit();
   must(audit.ready&&audit.version===VERSION,'保存した同梱地図の検証に失敗しました');
   persistent=true;
  }catch(e){storageError=e?.message||String(e)}
  finally{try{adapter?.close()}catch{}}
 }
 return {records,persistent,storageError};
}
function browserLoad(Archive){
 const p=window.OFFLINE_MAP_PACKS;
 return load(window.OFFLINE_PILOT_DATA,{Archive,packApi:p,makeBlob:b=>new Blob([b],{type:'application/octet-stream'}),decode:s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),openAdapter:()=>p.idbAdapter('offline-detail-pilot-v1'),estimate:async()=>navigator.storage?.estimate?.()});
}
const api={load,browserLoad};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_BUNDLED_DETAIL=api;
})();
