/* One-touch, resumable verified nationwide map installation.
 * No network on import/startup/read. The caller initiates a transfer explicitly.
 */
(()=>{'use strict';
const TOTAL=2644807702, HASH='dddeba171fbd947d0703de14e3e5b4fee8e7b5b7449b8ca842782e83d579d15e';
const CHUNK=8*1024*1024, VERSION='japan-20261206', RELEASE='https://github.com/azutaku202/offline-tools/releases/download/map-japan-20261206/';
const check=(v,m)=>{if(!v)throw Error(m)};
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function prepare(meta,packApi){
 const m=meta?.manifest, h=meta?.header, v=meta?.validation;
 check(m?.bytes===TOTAL&&m.sha256===HASH&&m.chunkBytes===CHUNK&&m.license==='ODbL-1.0','全国地図の版・容量・出典が一致しません');
 check(v?.municipalRecords===1916&&v.prefectures===47&&v.missingCount===0,'全国地図の検証情報が不足しています');
 check(Array.isArray(m.chunks)&&m.chunks.length===Math.ceil(TOTAL/CHUNK)&&Array.isArray(m.releaseParts)&&m.releaseParts.length===3,'分割一覧が不正です');
 const bounds=Array.isArray(h?.bounds)?h.bounds.slice():[];
 // Bounds are read again from the independently verified PMTiles header before activation.
 check(bounds.length===4&&bounds.every(Number.isFinite)&&bounds[0]<bounds[2]&&bounds[1]<bounds[3],'配布範囲が不正です');
 let pos=0,part=0,offset=0;const map=new Map();
 for(let i=0;i<m.releaseParts.length;i++){
  const p=m.releaseParts[i];check(p.file==='japan.pmtiles.part'+String(i).padStart(3,'0')&&hex(p.sha256)&&p.bytes===Math.min(1024**3,TOTAL-i*1024**3),'配布ファイル一覧が不正です')
 }
 const packs=m.chunks.map((p,i)=>{
  check(p.bytes===Math.min(CHUNK,TOTAL-pos)&&hex(p.sha256),'分割ハッシュが不正です');
  const f=m.releaseParts[part];check(f&&offset+p.bytes<=f.bytes,'分割位置が不正です');
  const id='part-'+i;
  map.set(id,{file:f.file,offset,bytes:p.bytes,sha256:p.sha256});
  offset+=p.bytes;pos+=p.bytes;if(offset===f.bytes){part++;offset=0}
  return {id,file:'part-'+i+'.bin',bytes:p.bytes,sha256:p.sha256,bounds};
 });
 check(pos===TOTAL&&part===3&&offset===0,'分割容量が一致しません');
 const manifest={schemaVersion:1,datasetVersion:VERSION,source:{attribution:'OpenStreetMap contributors / Protomaps / Natural Earth',license:'ODbL-1.0'},archive:{bytes:TOTAL,chunkSize:CHUNK,name:'日本全国詳細地図（2026-12-06版）',schema:'protomaps'},packs};
 return {manifest:packApi.validate(manifest),map};
}
async function fetchChunk(item,{fetcher=fetch,base=RELEASE,signal}={}){
 const url=new URL(item.file,base);
 check(url.protocol==='https:','配布URLが不正です');
 const end=item.offset+item.bytes-1;
 const r=await fetcher(url.href,{signal,credentials:'omit',cache:'no-store',headers:{Range:'bytes='+item.offset+'-'+end}});
 if(r.status!==206){try{await r.body?.cancel()}catch{};throw Error('配布先が分割取得に対応していません (HTTP '+r.status+')')}
 const range=r.headers.get('Content-Range');
 if(range)check(range.startsWith('bytes '+item.offset+'-'+end+'/'),'配布先の取得範囲が不正です');
 const size=r.headers.get('Content-Length');
 if(size!==null)check(Number(size)===item.bytes,'配布先の取得容量が不正です');
 check(r.body?.getReader,'ストリーム取得に非対応です');
 const rd=r.body.getReader(),parts=[];let n=0;
 try{while(true){const {value,done}=await rd.read();if(done)break;n+=value.byteLength;check(n<=item.bytes,'配布先から余分なデータが返りました');parts.push(value)}}
 finally{try{await rd.cancel()}catch{}}
 check(n===item.bytes,'地図データが途中で切れました');
 return new Blob(parts,{type:'application/octet-stream'});
}
async function installFrom(meta,{packApi,lib,Archive,adapter,estimate,signal,onProgress=()=>{},loadChunk,allowed=()=>true}){
 const {manifest,map}=prepare(meta,packApi);
 check(typeof loadChunk==='function','missing local or remote chunk loader');
 lib.sourceInfo(manifest,packApi);
 const stop=()=>check(!signal?.aborted&&allowed(),'通信を中止しました。Wi-Fi接続後に再開してください');
 stop();
 let completed=0;
 onProgress({phase:'check',loaded:0,total:TOTAL});
 // Verify the real PMTiles directory from the first downloaded chunk(s)
 // before activating a newly staged dataset, not after switching the pointer.
 const facade={...adapter,activate:async(previous,next)=>{
  stop();const blob=lib.virtualBlob(next,adapter,packApi),a=await new Archive(blob).init();
  check(a.schema==='protomaps'&&a.h.bounds.every((n,i)=>Math.abs(n-next.packs[0].bounds[i])<=1e-7),'全国地図の形式・範囲が一致しません');
  stop();return adapter.activate(previous,next);
 }};
 const verified=packApi.store(facade,{estimate});
 await verified.install(manifest,{signal,onInspect:v=>{stop();completed=v.reusedBytes;onProgress({phase:'check',loaded:completed,total:TOTAL})},load:async p=>{
  stop();let b;
  b=await loadChunk(map.get(p.id),signal);
  stop();return b
 },onProgress:p=>onProgress({phase:'download',loaded:Math.min(TOTAL,completed+p.downloaded),total:TOTAL}),onVerify:p=>onProgress({phase:'verify',loaded:p.bytes,total:TOTAL})});
 onProgress({phase:'complete',loaded:TOTAL,total:TOTAL});
 return manifest;
}
async function install(meta,options){
 const base=options.base||meta.distribution?.base;
 check(typeof base==='string'&&/^https:\/\/[^\s?#]+\/$/.test(base),'全国地図のWeb配布先は未接続です。GitHub Releasesの直接取得はCORS制限があります');
 return installFrom(meta,{...options,loadChunk:async(item,signal)=>{
  try{return await fetchChunk(item,{fetcher:options.fetcher,base,signal})}
  catch(e){throw Error('地図配布先から取得できません。通信・配布先のCORS制限を確認してください。'+(e.message||''))}
 }})
}
function localFiles(meta,files){
 const byName=new Map();
 for(const file of Array.from(files||[])){
  check(!byName.has(file.name),'同名ファイルが複数あります');
  byName.set(file.name,file);
 }
 for(const part of meta.manifest.releaseParts){
  const file=byName.get(part.file);
  if(file)check(file.size===part.bytes,'ファイル容量が一致しません：'+part.file);
 }
 check(byName.size>0&&[...byName.keys()].every(name=>meta.manifest.releaseParts.some(p=>p.file===name)),'公開ファイルの part000〜002 を選択してください');
 return byName
}
async function installLocal(meta,files,options){
 prepare(meta,options.packApi);
 const local=localFiles(meta,files);
 return installFrom(meta,{...options,allowed:()=>true,loadChunk:async(item)=>{
  const file=local.get(item.file);
  check(file,'未保存の分割ファイルが必要です：'+item.file);
  return file.slice(item.offset,item.offset+item.bytes)
 }})
}
async function openSaved({lib,adapter,packApi,Archive}){
 return lib.open({adapter,packApi,Archive})
}
const api={TOTAL,HASH,CHUNK,VERSION,RELEASE,prepare,fetchChunk,install,installLocal,localFiles,openSaved};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_JAPAN_DOWNLOAD=api;
})();
