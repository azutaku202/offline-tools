/* Offline major-place index from saved PMTiles; no network in builder or search. */
(()=>{'use strict';
const MAX_ROWS=120000,MAX_TILES=60000,MAX_JSON=24*1024*1024;
const check=(v,m)=>{if(!v)throw Error(m)};
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85.052;
function row(q){return [q.name,q.kind,q.p[0],q.p[1],q.aliases||[],String(q.address||'').slice(0,200)]}
function object(r,source,date){return {name:r[0],kind:r[1],p:[r[2],r[3]],aliases:r[4],address:r[5],source,sourceDate:date}}
function validate(data){
 check(data?.schemaVersion===1&&typeof data.version==='string'&&data.version.length<=100&&Number.isInteger(data.zoom)&&data.zoom>=0&&data.zoom<=12&&typeof data.source==='string'&&typeof data.date==='string','invalid index metadata');
 check(Array.isArray(data.rows)&&data.rows.length<=MAX_ROWS&&Number.isInteger(data.tiles)&&data.tiles>=0&&data.tiles<=MAX_TILES,'invalid index size');
 for(const r of data.rows)check(Array.isArray(r)&&r.length===6&&typeof r[0]==='string'&&r[0].length>0&&r[0].length<=200&&typeof r[1]==='string'&&r[1].length<=200&&validPoint([r[2],r[3]])&&Array.isArray(r[4])&&r[4].length<=30&&r[4].every(x=>typeof x==='string'&&x.length<=200)&&typeof r[5]==='string'&&r[5].length<=200,'invalid index row');
 return data
}
async function build(rec,reader,Q,{signal,onProgress=()=>{},yieldWork=()=>Promise.resolve()}={}){
 const z=Math.min(12,rec.archive.h.max);
 check(z>=rec.archive.h.min,'この地図には主要施設索引用の縮尺がありません');
 const bounds=rec.archive.h.bounds,rows=[],seen=new Set();let tiles=0;
 for await(const t of reader.tileEntriesAt(rec.archive,z)){
  check(!signal?.aborted,'索引作成を中止しました');
  check(++tiles<=MAX_TILES,'索引タイル上限を超えました');
  const f=await reader.readEntry(rec.archive,t.entry);
  for(const q of reader.pointRecords(f,z,...t.xy)){
   if(q.unnamed||!q.name||q.p[0]<bounds[0]||q.p[0]>bounds[2]||q.p[1]<bounds[1]||q.p[1]>bounds[3])continue;
   const k=Q.resultKey(q);if(seen.has(k))continue;seen.add(k);rows.push(row(q));
   check(rows.length<=MAX_ROWS,'索引件数上限を超えました。地図データは変更しません');
  }
  if(tiles%32===0){onProgress({tiles,rows:rows.length});await yieldWork()}
 }
 check(!signal?.aborted,'索引作成を中止しました');
 check(tiles>0,'索引の対象タイルがありません');
 const date=rec.archive.metadata?.['osm:timestamp']||rec.archive.metadata?.['osm_timestamp']||rec.archive.metadata?.timestamp||'';
 const data=validate({schemaVersion:1,version:rec.datasetVersion,zoom:z,source:rec.name,date:typeof date==='string'?date.slice(0,10):'',tiles,rows});
 check(new TextEncoder().encode(JSON.stringify(data)).length<=MAX_JSON,'索引容量上限を超えました');
 onProgress({tiles,rows:rows.length});return data
}
function search(data,Q,query,center,limit=100){
 if(!data||!String(query||'').trim())return [];
 const candidates=[];
 for(const r of data.rows){const q=object(r,data.source,data.date);if(Q.matches(q,query)!==null)candidates.push(q)}
 return Q.rank(candidates,query,center,Infinity,'match',limit).items
}
async function openDB(){
 return new Promise((ok,bad)=>{const r=indexedDB.open('offline-major-place-index-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('index');r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);r.onblocked=()=>bad(Error('index database blocked'))})
}
function tx(db,mode,fn){return new Promise((ok,bad)=>{const t=db.transaction('index',mode),r=fn(t.objectStore('index'));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>bad(t.error||Error('index storage failed'))})}
let db=null,loaded=null,controller=null,loading=null;
const $=id=>document.getElementById(id),reader=()=>window.OFFLINE_DETAIL393;
function say(s){const e=$('majorIndexStatus');if(e)e.textContent=s}
async function load(){
 const rec=reader()?.managed();if(!db||!rec)return null;
 if(loaded?.version===rec.datasetVersion)return loaded;
 if(loading)return loading;
 loading=(async()=>{const data=await tx(db,'readonly',s=>s.get('active'));if(data?.version!==rec.datasetVersion)return null;loaded=validate(data);return loaded})().finally(()=>{loading=null});
 return loading
}
async function query(q,p){if(!String(q||'').trim())return [];const data=await load();if(data?.version!==reader()?.managed()?.datasetVersion)return [];return search(data,window.OFFLINE_MAP394,q,p)}
async function setup(){
 const button=$('majorIndexBuild'),cancel=$('majorIndexCancel'),remove=$('majorIndexRemove');if(!button)return;
 try{db=await openDB();button.disabled=remove.disabled=false;const d=await load();say(d?'全国主要索引：'+d.rows.length.toLocaleString()+'件（z'+d.zoom+'）':'全国詳細地図を保存後、主要地名・施設の索引を作成できます。')}
 catch(e){say('索引保存領域を開けません：'+e.message);return}
 cancel.onclick=()=>controller?.abort();
 button.onclick=async()=>{
  if(controller)return;const rec=reader().managed();if(!rec){say('全国詳細地図を先に保存してください。');return}
  const ac=new AbortController();controller=ac;button.disabled=remove.disabled=true;cancel.hidden=false;
  const wait=window.OFFLINE_WAIT?.start({kind:'load',title:'全国主要索引の作成',message:'保存済み地図を検査中',network:false,cancel:()=>ac.abort()});
  try{
   const data=await build(rec,reader(),window.OFFLINE_MAP394,{signal:ac.signal,yieldWork:()=>new Promise(r=>setTimeout(r,0)),onProgress:v=>{say(v.tiles+'タイル／'+v.rows+'件を整理中');wait?.update({message:v.tiles+'タイル／'+v.rows+'件を整理中'})}});
   check(!ac.signal.aborted&&reader().managed()?.datasetVersion===data.version,'地図が変更されたため索引を保存しません');
   await tx(db,'readwrite',s=>s.put(data,'active'));loaded=data;say('索引作成完了：'+data.rows.length.toLocaleString()+'件（z'+data.zoom+'）。全国の主要施設・地名を通信なしで検索できます。');wait?.finish('success','主要索引を保存しました')
  }catch(e){say('索引作成未完了：'+e.message);wait?.finish('error','索引作成未完了')}
  finally{controller=null;button.disabled=remove.disabled=false;cancel.hidden=true}
 };
 remove.onclick=async()=>{if(controller||!confirm('主要施設検索索引だけを削除しますか？ 地図本体は残ります。'))return;try{await tx(db,'readwrite',s=>s.delete('active'));loaded=null;say('索引を削除しました')}catch(e){say(e.message)}}
}
const api={build,validate,search,query,setup,MAX_ROWS,MAX_TILES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_MAJOR_INDEX=api;
})();
