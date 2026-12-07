/* Resumable name index from already saved vector tiles. No network requests. */
(()=>{'use strict';
const ROWS=2048,RAW=2*1024*1024,FILTER=16384,MAX_ROWS=10000000,MAX_BLOCKS=12000,MAX_TILES=10000000,MAX_BYTES=1024**3;
const check=(x,m)=>{if(!x)throw Error(m)};
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',b)));
function bitsFor(s,bits,write=false){
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x85ebca6b)}
 b|=1;
 for(let i=0;i<3;i++){const n=(a+Math.imul(i,b))>>>0,k=n%(FILTER*8),j=k>>>3,m=1<<(k&7);if(write)bits[j]|=m;else if(!(bits[j]&m))return false}
 return true
}
function filter(rows,Q){
 const bits=new Uint8Array(FILTER);
 for(const r of rows){const s=Q.key(r[0]);for(const n of [2,3])for(let i=0;i+n<=s.length;i++)bitsFor(s.slice(i,i+n),bits,true)}
 return bits
}
function possible(bits,q){
 if(!bits||bits.length!==FILTER)return true;
 const n=Math.min(3,q.length);if(n<2)return true;
 for(let i=0;i+n<=q.length;i++)if(!bitsFor(q.slice(i,i+n),bits))return false;
 return true
}
function validateRows(rows){
 check(Array.isArray(rows)&&rows.length<=ROWS,'詳細索引の件数が不正です');
 for(const r of rows)check(Array.isArray(r)&&r.length===5&&typeof r[0]==='string'&&r[0].length>0&&r[0].length<=200&&typeof r[1]==='string'&&r[1].length<=200&&Number.isFinite(r[2])&&Number.isFinite(r[3])&&Math.abs(r[2])<=180&&Math.abs(r[3])<=85.052&&typeof r[4]==='string'&&r[4].length<=200,'詳細索引の行が不正です');
 return rows
}
async function encode(rows,Q){
 validateRows(rows);
 const raw=new TextEncoder().encode(JSON.stringify(rows));check(raw.length<=RAW,'詳細索引の分割上限');
 let blob=new Blob([raw]),codec='raw';
 try{
  if(typeof CompressionStream!=='undefined'){
   const packed=await new Response(blob.stream().pipeThrough(new CompressionStream('gzip'))).blob();
   if(packed.size<blob.size){blob=packed;codec='gzip'}
  }
 }catch{}
 const bits=filter(rows,Q);return {header:{count:rows.length,codec,rawBytes:raw.length,storedBytes:blob.size,sha256:await hash(raw),filter:bits,filterSHA256:await hash(bits)},blob}
}
async function decode(h,blob,pako){
 check(h&&Number.isInteger(h.count)&&h.count>=1&&h.count<=ROWS&&Number.isInteger(h.rawBytes)&&h.rawBytes>0&&h.rawBytes<=RAW&&blob?.size===h.storedBytes&&blob.size<=RAW&&/^[a-f0-9]{64}$/.test(h.sha256),'詳細索引分割が不正です');
 const bytes=new Uint8Array(await blob.arrayBuffer());let raw=bytes;
 if(h.codec==='gzip'){
  raw=new Uint8Array(h.rawBytes);let o=0;const z=new pako.Inflate({chunkSize:65536});
  z.onData=c=>{check(o+c.length<=raw.length,'詳細索引の展開上限');raw.set(c,o);o+=c.length};z.push(bytes,true);
  check(!z.err&&z.ended&&o===raw.length,'詳細索引の復元失敗')
 }else check(h.codec==='raw','詳細索引形式が不正です');
 check(raw.length===h.rawBytes&&await hash(raw)===h.sha256,'詳細索引のハッシュ不一致');
 const rows=validateRows(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));
 check(rows.length===h.count,'詳細索引の件数不一致');return rows
}
function initial(rec){
 const z=Math.min(15,rec.archive.h.max),n=2**z;
 check(z>=rec.archive.h.min&&z>=0,'詳細索引用の縮尺がありません');
 return {schemaVersion:1,version:rec.datasetVersion,zoom:z,nextId:(n*n-1)/3,tiles:0,rows:0,blocks:0,bytes:0,complete:false}
}
function verifyState(s,rec){
 const base=initial(rec),end=base.nextId+2**(2*base.zoom);
 check(s?.schemaVersion===1&&s.version===base.version&&s.zoom===base.zoom&&Number.isSafeInteger(s.nextId)&&s.nextId>=base.nextId&&s.nextId<=end&&Number.isSafeInteger(s.tiles)&&s.tiles>=0&&s.tiles<=MAX_TILES&&Number.isSafeInteger(s.rows)&&s.rows>=0&&s.rows<=MAX_ROWS&&Number.isSafeInteger(s.blocks)&&s.blocks>=0&&s.blocks<=MAX_BLOCKS&&Number.isSafeInteger(s.bytes)&&s.bytes>=0&&s.bytes<=MAX_BYTES&&typeof s.complete==='boolean','詳細索引の進捗情報が不正です');
 return s
}
async function build(rec,reader,Q,adapter,{signal,onProgress=()=>{},yieldWork=()=>Promise.resolve()}={}){
 let state=verifyState(await adapter.start(initial(rec)),rec);if(state.complete)return state;
 let rows=[],tiles=state.tiles,nextId=state.nextId,lastYield=tiles,seen=new Set();
 const stop=()=>check(!signal?.aborted,'詳細索引作成を中止しました');
 const bounds=rec.archive.h.bounds;
 async function commit(complete=false){
  stop();const blocks=[];
  async function pack(part){try{blocks.push(await encode(part,Q))}catch(e){if(part.length<=1||!String(e.message).includes('分割上限'))throw e;const n=Math.floor(part.length/2);await pack(part.slice(0,n));await pack(part.slice(n))}}
  for(let i=0;i<rows.length;i+=ROWS)await pack(rows.slice(i,i+ROWS));
  const next={...state,nextId,tiles,rows:state.rows+rows.length,blocks:state.blocks+blocks.length,bytes:state.bytes+blocks.reduce((n,b)=>n+b.blob.size+FILTER,0),complete};
  // The checkpoint and its blocks are stored in the same atomic transaction.
  verifyState(next,rec);stop();await adapter.commit(state,next,blocks);state=next;rows=[];seen.clear();onProgress(state);await yieldWork();stop()
 }
 // Each source run is decoded once; empty/ocean runs can be skipped in constant time.
 for await(const run of reader.tileRunsAt(rec.archive,state.zoom,state.nextId)){
  stop();const f=await reader.readEntry(rec.archive,run.entry),has=f.some(q=>q.type===1&&['pois','public_transport','place_labels','addresses'].includes(q.layer)&&String(q.props?.['name:ja']||q.props?.name_ja||q.props?.name||'').trim());
  if(!has){tiles+=run.end-run.start;nextId=run.end;if(tiles-state.tiles>=512)await commit();continue}
  for(let id=run.start;id<run.end;id++){
   stop();const pts=reader.pointRecords(f,state.zoom,...reader.tileXY(state.zoom,id));check(pts.length<=20000,'単一地図タイルの施設数上限');
   for(const q of pts){
    if(q.unnamed||!q.name||q.p[0]<bounds[0]||q.p[0]>bounds[2]||q.p[1]<bounds[1]||q.p[1]>bounds[3])continue;
    const key=Q.resultKey(q);if(seen.has(key))continue;seen.add(key);rows.push([q.name.slice(0,200),String(q.kind||'施設').slice(0,200),q.p[0],q.p[1],String(q.address||'').slice(0,200)])
   }
   tiles++;nextId=id+1;check(tiles<=MAX_TILES&&state.rows+rows.length<=MAX_ROWS,'端末向け詳細索引の上限');
   if(rows.length>=ROWS||tiles-state.tiles>=512)await commit();
   if(tiles-lastYield>=32){lastYield=tiles;await yieldWork()}
  }
 }
 await commit(true);return state
}
async function search(rec,query,center,Q,adapter,pako,{signal,onProgress=()=>{},yieldWork=()=>Promise.resolve()}={}){
 const q=Q.key(query);check(q.length>=2,'施設名を2文字以上入力してください');
 const state=await adapter.checkpoint();check(state?.version===rec.datasetVersion,'この地図の詳細索引を先に作成してください');verifyState(state,rec);
 let found=0,best=[],read=0;
 const score=r=>{const s=Q.key(r[0]);return s===q?0:s.startsWith(q)?1:2};
 for(let i=0;i<state.blocks;i++){
  check(!signal?.aborted,'検索を中止しました');
  const h=await adapter.header(i);check(h,'詳細索引の一部が欠損しています。作成し直してください');
  const verifiedFilter=h.filter instanceof Uint8Array&&h.filter.length===FILTER&&await hash(h.filter)===h.filterSHA256;
  if(!verifiedFilter||possible(h.filter,q)){
   const rows=await decode(h,await adapter.blob(i),pako);read++;
   for(const r of rows){if(!Q.key(r[0]).includes(q))continue;found++;best.push({name:r[0],kind:r[1],p:[r[2],r[3]],address:r[4],source:rec.name,rank:score(r),d:Q.distance(center,[r[2],r[3]])})}
   best.sort((a,b)=>a.rank-b.rank||a.d-b.d);
   const seen=new Set();best=best.filter(v=>{const k=Q.resultKey(v);if(seen.has(k))return false;seen.add(k);return true}).slice(0,100)
  }
  if(i%16===0){onProgress({blocks:i+1,total:state.blocks,found});await yieldWork()}
 }
 check(!signal?.aborted,'検索を中止しました');
 return {items:best,found,complete:state.complete,indexedRows:state.rows,tiles:state.tiles,blocksRead:read}
}
async function openDB(){
 const db=await new Promise((ok,bad)=>{const r=indexedDB.open('offline-detailed-name-index-v1',1);r.onupgradeneeded=()=>{for(const s of ['meta','headers','blocks'])r.result.createObjectStore(s)};r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);r.onblocked=()=>bad(Error('詳細索引の保存領域が使用中です'))});
 function tx(names,mode,fn){return new Promise((ok,bad)=>{const t=db.transaction(names,mode);let result,err;try{fn(t,x=>result=x,e=>{err=e;try{t.abort()}catch{}})}catch(e){err=e;t.abort()}t.oncomplete=()=>ok(result);t.onabort=t.onerror=()=>bad(err||t.error||Error('詳細索引の保存に失敗しました'))})}
 const get=(s,k)=>tx([s],'readonly',(t,set)=>{const r=t.objectStore(s).get(k);r.onsuccess=()=>set(r.result)});
 return {checkpoint:()=>get('meta','active'),header:i=>get('headers',i),blob:i=>get('blocks',i),
  start:base=>tx(['meta','headers','blocks'],'readwrite',(t,set)=>{const m=t.objectStore('meta'),r=m.get('active');r.onsuccess=()=>{const old=r.result;if(old?.version===base.version&&old.zoom===base.zoom){set(old);return}t.objectStore('headers').clear();t.objectStore('blocks').clear();m.put(base,'active');set(base)}}),
  commit:(prev,next,blocks)=>tx(['meta','headers','blocks'],'readwrite',(t,set,abort)=>{const m=t.objectStore('meta'),r=m.get('active');r.onsuccess=()=>{if(JSON.stringify(r.result)!==JSON.stringify(prev)){abort(Error('別画面で詳細索引が変更されました'));return}for(let i=0;i<blocks.length;i++){t.objectStore('headers').put(blocks[i].header,prev.blocks+i);t.objectStore('blocks').put(blocks[i].blob,prev.blocks+i)}m.put(next,'active');set(next)}}),
  clear:()=>tx(['meta','headers','blocks'],'readwrite',t=>{for(const s of ['meta','headers','blocks'])t.objectStore(s).clear()})
 }
}
const api={filter,possible,encode,decode,initial,verifyState,build,search,openDB};
let db=null,controller=null;
async function setup(h){
 const $=id=>document.getElementById(id),start=$('detailIndexBuild'),go=$('detailIndexSearch'),cancel=$('detailIndexCancel'),clear=$('detailIndexRemove'),status=$('detailIndexStatus');if(!start)return;
 const say=s=>status.textContent=s,reader=()=>window.OFFLINE_DETAIL393,Q=window.OFFLINE_MAP394;
 const busy=v=>{start.disabled=go.disabled=clear.disabled=v;cancel.hidden=!v};
 const fmt=s=>s.rows.toLocaleString()+'件／'+s.tiles.toLocaleString()+'タイル／'+(s.bytes/1e6).toFixed(1)+'MB'+(s.complete?'（作成完了）':'（途中・再開可能）');
 const yieldWork=()=>new Promise(r=>setTimeout(r,0));
 try{db=await openDB();busy(false);const s=await db.checkpoint();say(s?fmt(s):'全国詳細地図を保存後、施設名索引を作成できます。')}catch(e){say(e.message);return}
 cancel.onclick=()=>controller?.abort();
 start.onclick=async()=>{
  if(controller)return;const rec=reader().managed();if(!rec){say('詳細地図を先に保存してください');return}
  if(!confirm('保存済み地図の施設名を端末内で索引化します。通信不要ですが、大きな地図では時間・追加容量が必要です。別版の索引は置き換わります。'))return;
  const ac=new AbortController();controller=ac;busy(true);
  try{const s=await build(rec,reader(),Q,db,{signal:ac.signal,yieldWork,onProgress:s=>say(fmt(s))});say(fmt(s))}
  catch(e){say(e.message+'。保存済み索引部分は再利用できます。')}
  finally{controller=null;busy(false)}
 };
 go.onclick=async()=>{
  if(controller)return;const rec=reader().managed(),q=h.query();if(!rec){say('詳細地図を先に保存してください');return}
  const ac=new AbortController();controller=ac;busy(true);
  try{const r=await search(rec,q,h.center(),Q,db,window.pako,{signal:ac.signal,yieldWork,onProgress:s=>say('検索中 '+s.blocks+'/'+s.total+'分割・一致 '+s.found+'件')});check(reader().managed()?.datasetVersion===rec.datasetVersion,'検索中に地図が変更されました');h.results(r.items,q);say('一致 '+r.found.toLocaleString()+'件（最大100件を表示）'+(r.complete?'':'・索引作成途中の範囲のみ')+'／収録施設名の検索です。全店舗の網羅は保証しません。')}
  catch(e){say(e.message)}finally{controller=null;busy(false)}
 };
 clear.onclick=async()=>{if(controller||!confirm('詳細施設索引のみ削除しますか？地図本体・同梱主要索引は残ります。'))return;busy(true);try{await db.clear();say('詳細索引を削除しました')}catch(e){say(e.message)}finally{busy(false)}}
}
api.setup=setup;if(typeof module!=='undefined'&&module.exports)module.exports=api;if(typeof window!=='undefined')window.OFFLINE_DETAILED_INDEX=api;
})();
