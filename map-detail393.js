/* Local PMTiles v3 / MVT reader. No map requests during drawing. */
(()=>{'use strict';
const Schema=typeof window!=='undefined'?window.OFFLINE_TILE_SCHEMA:require('./map-tile-schema.js');
const M=1024*1024,MAX=256*M,MAXZIP=100*M,PI=Math.PI,WORLD=2*PI*6371008.8,decoder=new TextDecoder(),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const fail=s=>{throw Error(s)};const assert=(ok,s)=>{if(!ok)fail(s)};
async function bytes(b,o,n){assert(Number.isSafeInteger(o)&&Number.isSafeInteger(n)&&o>=0&&n>=0&&o+n<=b.size,'地図ファイルが壊れています');return new Uint8Array(await b.slice(o,o+n).arrayBuffer())}
function dv(b){return new DataView(b.buffer,b.byteOffset,b.byteLength)}
function inflate(b,kind,limit){if(kind===1){assert(b.length<=limit,'データが大きすぎます');return b}assert(kind===2||kind===-1,'非対応の圧縮形式');const i=new pako.Inflate({raw:kind===-1,chunkSize:65536});let size=0,chunks=[];i.onData=c=>{size+=c.length;assert(size<=limit,'展開サイズの上限を超えました');chunks.push(c)};i.push(b,true);assert(!i.err&&i.ended,'圧縮データが不正です');const out=new Uint8Array(size);let o=0;for(const c of chunks){out.set(c,o);o+=c.length}return out}
function crc32(b){let c=-1;for(const n of b){c^=n;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
async function unarchive(blob){assert(blob.size<=MAX,'1ファイル256MB以下にしてください');const sig=await bytes(blob,0,Math.min(8,blob.size));if(decoder.decode(sig.slice(0,7))==='PMTiles')return blob;assert(sig[0]===80&&sig[1]===75&&blob.size<=MAXZIP,'PMTiles v3 または100MB以下のZIPを選んでください');const last=await bytes(blob,Math.max(0,blob.size-65557),Math.min(blob.size,65557)),d=dv(last);let e=last.length-22;for(;e>=0;e--)if(d.getUint32(e,true)===0x06054b50&&e+22+d.getUint16(e+20,true)===last.length)break;assert(e>=0,'ZIP末尾が見つかりません');const count=d.getUint16(e+10,true),len=d.getUint32(e+12,true),off=d.getUint32(e+16,true);assert(d.getUint16(e+4,true)===0&&d.getUint16(e+6,true)===0&&count<1000&&len<4*M,'分割ZIP/ZIP64は非対応です');const c=await bytes(blob,off,len),v=dv(c);let p=0,found=null;for(let i=0;i<count;i++){assert(p+46<=c.length&&v.getUint32(p,true)===0x02014b50,'ZIP目次が不正です');const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),size=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),local=v.getUint32(p+42,true);assert(p+46+nl+el+cl<=c.length,'ZIP目次が不正です');const name=decoder.decode(c.slice(p+46,p+46+nl));p+=46+nl+el+cl;if(!/\.pmtiles$/i.test(name))continue;assert(!found,'ZIPにはPMTilesを1つだけ入れてください');assert(!(flags&1)&&(method===0||method===8)&&size<=MAX&&compressed<=MAXZIP,'暗号化または非対応のZIPです');found={method,crc,compressed,size,local}}
assert(found,'ZIPにPMTilesがありません');const h=dv(await bytes(blob,found.local,30));assert(h.getUint32(0,true)===0x04034b50,'ZIPヘッダーが不正です');const start=found.local+30+h.getUint16(26,true)+h.getUint16(28,true),packed=await bytes(blob,start,found.compressed),out=inflate(packed,found.method===0?1:-1,MAX);assert(out.length===found.size&&crc32(out)===found.crc,'ZIPの検査に失敗しました');return new Blob([out])}
class Reader{constructor(b){this.b=b;this.p=0}var(){let x=0,f=1;for(let i=0;i<10;i++){assert(this.p<this.b.length,'途中で切れたデータ');const n=this.b[this.p++];x+=(n&127)*f;if(n<128)return x;f*=128}fail('整数が不正です')}take(n){assert(Number.isSafeInteger(n)&&n>=0&&this.p+n<=this.b.length,'途中で切れたデータ');const v=this.b.subarray(this.p,this.p+n);this.p+=n;return v}block(){return this.take(this.var())}fields(fn){while(this.p<this.b.length){const t=this.var(),wire=t&7,num=Math.floor(t/8);assert(num>0,'protobuf field');let val;if(wire===0)val=this.var();else if(wire===2)val=this.block();else if(wire===1)val=this.take(8);else if(wire===5)val=this.take(4);else fail('protobuf wire');fn(num,wire,val)}}}
function directory(b){const r=new Reader(b),n=r.var();assert(n<=500000,'目次が大きすぎます');let a=[],last=0;for(let i=0;i<n;i++){last+=r.var();assert(Number.isSafeInteger(last),'tile id');a.push({id:last})}for(const e of a)e.run=r.var();for(const e of a){e.len=r.var();assert(e.len>0,'tile length')}let end=0;for(let i=0;i<n;i++){let o=r.var();assert(i||o>0,'tile offset');a[i].off=o?o-1:end;end=a[i].off+a[i].len}assert(r.p===b.length,'directory size');return a}
function tileId(z,x,y){let n=2**z,d=(n*n-1)/3;for(let s=n/2;s>=1;s/=2){const rx=(x&s)?1:0,ry=(y&s)?1:0;d+=s*s*((3*rx)^ry);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}}return d}
function entry(a,id){let lo=0,hi=a.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(a[m].id<=id)lo=m+1;else hi=m-1}const e=a[hi];return e&&(!e.run||id-e.id<e.run)?e:null}
function value(b){let v='';new Reader(b).fields((n,w,x)=>{if(n===1&&w===2)v=decoder.decode(x);else if(n===2&&w===5)v=dv(x).getFloat32(0,true);else if(n===3&&w===1)v=dv(x).getFloat64(0,true);else if((n===4||n===5)&&w===0)v=x;else if(n===6&&w===0)v=x%2?-(x+1)/2:x/2;else if(n===7&&w===0)v=!!x});return v}
function ints(b){const r=new Reader(b),out=[];while(r.p<b.length){out.push(r.var());assert(out.length<=2000000,'geometry too large')}return out}
function geom(b,type){const r=new Reader(b),paths=[];let x=0,y=0,path=null,count=0;const zz=v=>v%2?-(v+1)/2:v/2;while(r.p<b.length){const c=r.var(),n=Math.floor(c/8),cmd=c&7;assert(n>0&&n<=1000000,'geometry command');if(cmd===7){assert(path&&type===3,'polygon command');if(path.length)path.push(path[0]);continue}assert(cmd===1||cmd===2,'geometry command');for(let i=0;i<n;i++){assert(++count<=500000,'geometry too large');x+=zz(r.var());y+=zz(r.var());assert(Math.abs(x)<1e7&&Math.abs(y)<1e7,'coordinate range');if(cmd===1){path=[];paths.push(path)}assert(path,'geometry path');path.push([x,y]);if(type===1)path=null}}return paths}
function decodeTile(b){const out=[];let total=0;new Reader(b).fields((n,w,x)=>{if(n!==3||w!==2)return;let name='',extent=4096,keys=[],values=[],raw=[];new Reader(x).fields((f,w,v)=>{if(f===1&&w===2)name=decoder.decode(v);if(f===2&&w===2)raw.push(v);if(f===3&&w===2)keys.push(decoder.decode(v));if(f===4&&w===2)values.push(value(v));if(f===5&&w===0)extent=v});assert(extent>=1&&extent<=65536,'extent');for(const f of raw){assert(++total<=60000,'tile feature count');let tags=[],type=0,g=null;new Reader(f).fields((n,w,v)=>{if(n===2&&w===2)tags=ints(v);if(n===3&&w===0)type=v;if(n===4&&w===2)g=v});if(!g||type<1||type>3)continue;const props=Object.create(null);for(let j=0;j+1<tags.length;j+=2){const k=keys[tags[j]];if(k!==undefined)props[k]=values[tags[j+1]]}out.push({layer:name,type,props,paths:geom(g,type),extent})}});return out}
class Archive{constructor(blob){this.blob=blob;this.leaves=new Map();this.leafPending=new Map()}async init(){const b=await bytes(this.blob,0,127),v=dv(b),u=o=>{const n=v.getUint32(o,true)+4294967296*v.getUint32(o+4,true);assert(Number.isSafeInteger(n),'file offset');return n};assert(decoder.decode(b.slice(0,7))==='PMTiles'&&b[7]===3,'PMTiles v3 が必要です');this.h={ro:u(8),rl:u(16),mo:u(24),ml:u(32),lo:u(40),ll:u(48),to:u(56),tl:u(64),ic:b[97],tc:b[98],type:b[99],min:b[100],max:b[101],bounds:[102,106,110,114].map(o=>v.getInt32(o,true)/1e7),center:[119,123].map(o=>v.getInt32(o,true)/1e7)};const h=this.h;assert(h.type===1&&[1,2].includes(h.ic)&&[1,2].includes(h.tc)&&h.min<=h.max&&h.max<=24,'MVT・gzip/無圧縮のPMTiles v3に対応しています');for(const [o,n] of [[h.ro,h.rl],[h.mo,h.ml],[h.lo,h.ll],[h.to,h.tl]])assert(o+n<=this.blob.size,'file section');assert(h.ro+h.rl<=16384&&h.rl>0&&h.ml<=4*M,'PMTiles header');assert(h.bounds.every(Number.isFinite)&&h.bounds[0]<h.bounds[2]&&h.bounds[1]<h.bounds[3]&&Math.abs(h.bounds[0])<=180&&Math.abs(h.bounds[2])<=180&&Math.abs(h.bounds[1])<=85.052&&Math.abs(h.bounds[3])<=85.052,'地図範囲が不正です');const [rootBytes,metaBytes]=await Promise.all([bytes(this.blob,h.ro,h.rl),h.ml?bytes(this.blob,h.mo,h.ml):Promise.resolve(null)]);this.root=directory(inflate(rootBytes,h.ic,16*M));let metadata={};if(metaBytes)metadata=JSON.parse(decoder.decode(inflate(metaBytes,h.ic,8*M)));this.metadata=metadata;this.schema=Schema.identify(metadata);return this}
async leaf(e){const h=this.h,k=e.off+':'+e.len;assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');if(this.leaves.has(k)){const a=this.leaves.get(k);this.leaves.delete(k);this.leaves.set(k,a);return a}if(this.leafPending.has(k))return this.leafPending.get(k);const q=(async()=>{const a=directory(inflate(await bytes(this.blob,h.lo+e.off,e.len),h.ic,16*M));this.leaves.set(k,a);while(this.leaves.size>24)this.leaves.delete(this.leaves.keys().next().value);return a})();this.leafPending.set(k,q);try{return await q}finally{if(this.leafPending.get(k)===q)this.leafPending.delete(k)}}
 async tile(z,x,y){const h=this.h,id=tileId(z,x,y);let a=this.root;for(let i=0;i<5;i++){const e=entry(a,id);if(!e)return null;if(e.run){assert(e.off+e.len<=h.tl&&e.len<=8*M,'tile bounds');return Schema.normalize(decodeTile(inflate(await bytes(this.blob,h.to+e.off,e.len),h.tc,16*M)),this.schema)}assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');a=await this.leaf(e)}fail('directory depth')}
}

function tileXY(z,id){
 const n=2**z,base=(n*n-1)/3;let t=id-base,x=0,y=0;
 assert(Number.isSafeInteger(t)&&t>=0&&t<n*n,'invalid tile ID');
 for(let s=1;s<n;s*=2){const rx=1&(Math.floor(t/2)),ry=1&(t^rx);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}x+=s*rx;y+=s*ry;t=Math.floor(t/4)}
 return [x,y]
}
async function* tileRunsAt(archive,z,fromId=0){
 const h=archive.h,n=2**z,first=(n*n-1)/3,last=first+n*n,start=Math.max(first,fromId);
 assert(Number.isInteger(z)&&z>=h.min&&z<=h.max&&Number.isSafeInteger(fromId)&&fromId>=0,'zoom or resume ID out of range');
 let previous=start;
 async function* walk(entries,depth,limit){
  assert(depth<=4,'directory depth');
  for(let i=0;i<entries.length;i++){
   const e=entries[i],next=Math.min(limit,entries[i+1]?.id??limit);
   if(e.id>=last)break;
   if(e.run){
    const lo=Math.max(e.id,start),end=Math.min(last,e.id+e.run,next);
    if(end<=lo)continue;
    assert(e.off+e.len<=h.tl&&e.len<=8*M&&lo>=previous,'tile bounds or order');previous=end;
    yield {z,start:lo,end,entry:e};
   }else if(next>start){
    assert(e.off+e.len<=h.ll&&e.len<=8*M,'leaf bounds');
    const key=e.off+':'+e.len;let leaf=archive.leaves.get(key);
    if(!leaf){leaf=directory(inflate(await bytes(archive.blob,h.lo+e.off,e.len),h.ic,16*M));if(archive.leaves.size>=24)archive.leaves.delete(archive.leaves.keys().next().value);archive.leaves.set(key,leaf)}
    yield* walk(leaf,depth+1,next)
   }
  }
 }
 yield* walk(archive.root,0,Infinity)
}
async function* tileEntriesAt(archive,z,fromId=0){for await(const t of tileRunsAt(archive,z,fromId))for(let id=t.start;id<t.end;id++)yield {z,id,xy:tileXY(z,id),entry:t.entry}}
async function readEntry(archive,e){const h=archive.h;assert(e.run&&e.off+e.len<=h.tl&&e.len<=8*M,'tile bounds');return Schema.normalize(decodeTile(inflate(await bytes(archive.blob,h.to+e.off,e.len),h.tc,16*M)),archive.schema)}

function merc(p){return [p[0]/360*WORLD,Math.log(Math.tan(PI/4+clamp(p[1],-85.051128,85.051128)*PI/360))*WORLD/(2*PI)]}function inv(p){return [p[0]/WORLD*360,(2*Math.atan(Math.exp(p[1]/WORLD*2*PI))-PI/2)*180/PI]}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('offline-detail393',1);r.onupgradeneeded=()=>r.result.createObjectStore('archives',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}function tx(db,mode,fn){return new Promise((resolve,reject)=>{const t=db.transaction('archives',mode),r=fn(t.objectStore('archives'));t.oncomplete=()=>resolve(r?.result);t.onabort=t.onerror=()=>reject(t.error||Error('地図を保存できません'))})}
const TOKYO='https://download.bbbike.org/osm/bbbike/Tokyo/Tokyo.osm.pmtiles-shortbread.zip';
const legacyCategory=p=>p.shop?({supermarket:'スーパー',convenience:'コンビニ',department_store:'百貨店',mall:'商業施設',chemist:'ドラッグストア'}[p.shop]||'店舗'):p.amenity?({restaurant:'飲食店',cafe:'カフェ',hospital:'病院',pharmacy:'薬局',school:'学校',toilets:'トイレ',bank:'銀行',fuel:'ガソリンスタンド'}[p.amenity]||'施設'):p.tourism?({museum:'博物館',hotel:'ホテル',attraction:'観光施設',information:'案内所',viewpoint:'展望地点'}[p.tourism]||'観光施設'):p.leisure?({park:'公園',playground:'遊び場',sports_centre:'スポーツ施設'}[p.leisure]||'施設'):({station:'駅',halt:'駅',bus_stop:'バス停',bus_station:'バスターミナル'}[p.kind]||'施設');
const Q=typeof window!=='undefined'?window.OFFLINE_MAP394:require('./map-quality394.js'),category=p=>Q.category(p);
let db=null,records=[],archives=new Map(),active=null,cache=new Map(),pending=new Set(),queue=[],running=0,visiblePoints=[],hitPoints394=[],wanted=new Set(),hooks=null,controller=null,busy=false;
const $=id=>document.getElementById(id),say=s=>{if($('detailStatus393'))$('detailStatus393').textContent=s};const text=(tag,s)=>{let e=document.createElement(tag);e.textContent=s;return e};
function activate(rec,focus=true){active=rec;cache.clear();queue=[];pending.clear();visiblePoints=[];try{localStorage.setItem('offline-detail393-active',rec.id)}catch{}if(focus)hooks?.focus(rec.archive.h.center,rec.managed?Math.min(20000,Math.max(6,(rec.archive.h.bounds[2]-rec.archive.h.bounds[0])*WORLD/360/500)):6);renderList();hooks?.schedule()}
function dataDate(rec){const m=rec.archive.metadata||{};const d=m['planetiler:osm:osmosisreplicationtime']||m['osm:timestamp']||m['osm_timestamp']||m['timestamp']||m['data_timestamp'];return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}/.test(d)?d.slice(0,10):'不明'}
function renderList(){const e=$('detailList393');if(!e)return;e.replaceChildren();for(const rec of records){const row=text('div','');const b=text('button',rec.name+(active?.id===rec.id?'（表示中）':''));b.type='button';b.onclick=()=>activate(rec);const d=text('button',rec.managed?'全国地図・専用管理':rec.bundled?'同梱・削除不可':'削除');d.type='button';d.disabled=!!(rec.bundled||rec.managed);d.onclick=async()=>{if(rec.bundled||rec.managed||!confirm('保存した地図を削除しますか？'))return;try{await tx(db,'readwrite',s=>s.delete(rec.id));records=records.filter(r=>r.id!==rec.id);archives.delete(rec.id);for(const k of poiCache394.keys())if(k.startsWith(rec.id+'/'))poiCache394.delete(k);if(active?.id===rec.id){active=null;cache.clear();queue=[];visiblePoints=[];if(records.length)activate(records[0],false)}renderList();hooks?.schedule()}catch(e){say(e.message)}};const exp=text('button','地図を書き出す');exp.type='button';exp.disabled=!!rec.managed;exp.onclick=()=>{if(rec.managed)return;const a=text('a','');const u=URL.createObjectURL(rec.blob);a.href=u;a.download=rec.name.replace(/[\/\\:*?"<>|]/g,'_')+'.pmtiles';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};row.append(b,d,exp,text('small',(rec.blob.size/M).toFixed(1)+' MB / データ時点 '+dataDate(rec)+' / 保存 '+new Date(rec.saved).toLocaleDateString()));e.append(row)}if(!records.length)e.append(text('small','詳細地図を準備中、または未保存です。'));const info=$('storageInfo394');if(info)info.textContent='保存地図 '+records.length+'地域・'+(records.reduce((a,r)=>a+r.blob.size,0)/M).toFixed(1)+' MB（地図ファイル本体のみ）'}
async function store(blob,name){assert(db,'保存領域が利用できません');say('地図ファイルを検証中…');const raw=await unarchive(blob),archive=await new Archive(raw).init();const estimate=await navigator.storage?.estimate?.().catch(()=>null);if(estimate?.quota&&estimate.usage!==undefined&&estimate.quota-estimate.usage<raw.size)fail('端末の保存容量が不足しています。不要な地図を削除してください');const id=crypto.randomUUID?.()||String(Date.now())+Math.random(),record={id,name:name.replace(/\.osm\.pmtiles-shortbread\.zip$|\.pmtiles$|\.zip$/i,'').slice(0,80)||'詳細地図',blob:raw,saved:Date.now()};await tx(db,'readwrite',s=>s.put(record));const r={...record,archive};records.push(r);archives.set(id,r);activate(r);say('詳細地図の保存完了。通信なしで利用できます。')}
function setup(h){hooks=h;if(!$('detailPanel393'))return;const file=$('detailFile393'),download=$('tokyoDownload393');$('detailOpen393').onclick=()=>{$('detailPanel393').open=true;$('detailPanel393').scrollIntoView({block:'start'})};file.onchange=async()=>{if(!file.files[0]||busy)return;busy=true;file.disabled=download.disabled=true;const waiting=window.OFFLINE_WAIT?.start({kind:'load',title:'詳細地図を取り込む',message:'地図ファイルを検証・保存中',network:false});try{await store(file.files[0],file.files[0].name);waiting?.finish('success','詳細地図を保存しました')}catch(e){waiting?.finish('error','詳細地図を保存できませんでした');say('保存できません：'+e.message)}finally{busy=false;file.disabled=download.disabled=false;file.value=''}};
download.onclick=async()=>{if(busy||!db)return;const conn=navigator.connection||navigator.webkitConnection||navigator.mozConnection;const type=()=>conn?.type;const allowed=()=>navigator.onLine!==false&&(!type()||['wifi','unknown','other'].includes(type()));if(!allowed()){say('Wi-Fiに接続してください。');return}if(!confirm('東京の詳細地図を取得します。数十MBの通信が発生します。Wi-Fi接続・モバイルデータ通信OFFを確認しましたか？'))return;busy=true;file.disabled=download.disabled=true;const ac=new AbortController();controller=ac;const stop=()=>{if(!allowed())ac.abort()};window.addEventListener('offline',stop);conn?.addEventListener?.('change',stop);const timer=setTimeout(()=>ac.abort(),180000);$('cancelDetail393').hidden=false;const waiting=window.OFFLINE_WAIT?.start({kind:'download',title:'詳細地図をダウンロード',message:'東京の詳細地図を取得中',network:true,cancel:()=>ac.abort()});try{say('東京の詳細地図をダウンロード中…');const r=await fetch(TOKYO,{signal:ac.signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});assert(r.ok,'配布元 HTTP '+r.status);assert(allowed(),'通信が切り替わりました');const limit=MAXZIP,n=Number(r.headers.get('content-length'));assert(!n||n<=limit,'100MBを超えるためファイル取り込みを使用してください');assert(r.body?.getReader,'このブラウザでは直接保存できません');let total=0,parts=[];const reader=r.body.getReader();while(true){const {value,done}=await reader.read();if(done)break;assert(allowed(),'通信が切り替わりました');total+=value.byteLength;if(total>limit){ac.abort();fail('100MBを超えました')}parts.push(value);waiting?.update({loaded:total,total:n||undefined,bytes:total,message:'東京の詳細地図を取得中'});say('ダウンロード中 '+(total/M).toFixed(1)+' MB'+(n?' / '+(n/M).toFixed(1)+' MB':''))}assert(total>0,'空ファイル');waiting?.update({message:'地図ファイルを検証・保存中',network:false,cancel:null,loaded:undefined,total:undefined});await store(new Blob(parts),'東京（BBBike）');waiting?.finish('success','詳細地図を保存しました')}catch(e){waiting?.finish('error','詳細地図を保存できませんでした');say('直接保存できませんでした。下の配布元リンクからZIPを保存し、ファイルを選択してください。 '+(e.message||''))}finally{clearTimeout(timer);window.removeEventListener('offline',stop);conn?.removeEventListener?.('change',stop);controller=null;busy=false;file.disabled=download.disabled=false;$('cancelDetail393').hidden=true}};
$('cancelDetail393').onclick=()=>controller?.abort();$('storage394').onclick=async()=>{const i=$('storageInfo394');try{const e=await navigator.storage?.estimate?.();const pers=await navigator.storage?.persisted?.();i.textContent='保存済み詳細地図 '+(records.reduce((a,r)=>a+r.blob.size,0)/M).toFixed(1)+' MB'+(e?.quota?'／アプリ全体の使用量 約'+(e.usage/M).toFixed(1)+' MB／ブラウザの割当目安 約'+(e.quota/M).toFixed(1)+' MB':'／割当容量は取得できません')+'／永続保存 '+(pers===true?'許可済み':pers===false?'未許可':'不明')+'。OSの設定やブラウザの操作で消える可能性があります。'}catch(e){i.textContent='容量を取得できません：'+e.message}};$('persist394').onclick=async()=>{try{const ok=await navigator.storage?.persist?.();say(ok?'永続保存が許可されました（手動消去を防ぐものではありません）':'このブラウザでは永続保存が許可されませんでした。地図ZIPを別途保管してください。')}catch(e){say('設定できません：'+e.message)}$('storage394').click()};renderList();(async()=>{let previous;try{previous=localStorage.getItem('offline-detail393-active')}catch{}try{db=await openDB();for(const r of await tx(db,'readonly',s=>s.getAll())){try{const rec={...r,archive:await new Archive(r.blob).init()};if(window.OFFLINE_JP_SCOPE?.foreignOnly(rec.archive.h.bounds)){await tx(db,'readwrite',s=>s.delete(rec.id));continue}records.push(rec);archives.set(rec.id,rec)}catch(e){say('一部の保存済み地図を読めません：'+e.message)}}if(records.length&&!active?.managed){activate(records.find(r=>r.id===previous)||records[0],false)}renderList()}catch(e){say('地図の保存領域を開けません：'+e.message);file.disabled=download.disabled=true}void setupLargeArchive(previous);const status=$('bundledStatus393');try{const result=await window.OFFLINE_BUNDLED_DETAIL.browserLoad(Archive);for(const rec of result.records){if(records.some(r=>r.id===rec.id))continue;records.push(rec);archives.set(rec.id,rec)}if(!active&&result.records.length)activate(result.records.find(r=>r.id===previous)||result.records[0],false);if(status)status.textContent='同梱試験地図 '+result.records.length+'区画・検証済み・追加通信不要'+(result.persistent?'':'（専用保存領域を使えないため、同梱ファイルから読み込み）');renderList();hooks?.schedule()}catch(e){if(status)status.textContent='同梱試験地図を読み込めません：'+e.message;hooks?.schedule()}})();}

let largeAdapter=null,largeController=null;
async function setupLargeArchive(previous){
 const input=$('nationalArchiveFile'),status=$('nationalArchiveStatus'),audit=$('nationalArchiveAudit'),cancel=$('nationalArchiveCancel'),remove=$('nationalArchiveRemove'),download=$('nationalArchiveDownload'),bar=$('nationalArchiveProgress'),open=$('nationalArchiveOpen'),topOpen=$('nationalArchiveOpenTop'),topSave=$('nationalArchiveSaveTop'),summary=$('nationalArchiveSummary'),parts=$('nationalArchiveParts'),optimize=$('nationalArchiveOptimize');
 if(!input||!status)return;
 // Consume the one-time request from the shared save dialog, not arbitrary links.
 let requested=false;if(location.hash==='#save-national-map'){try{const t=Number(sessionStorage.getItem('offline-national-save-request'));sessionStorage.removeItem('offline-national-save-request');requested=t>0&&Date.now()>=t&&Date.now()-t<120000}catch{}try{history.replaceState(history.state,'',location.pathname+location.search+'#mapLaunch395')}catch{}}
 const lib=window.OFFLINE_LARGE_ARCHIVE,packApi=window.OFFLINE_MAP_PACKS,compact=window.OFFLINE_COMPACT_MAP,compactMeta=window.OFFLINE_COMPACT_META;
 const set=s=>{status.textContent=s;if(summary)summary.textContent=s};
 const state=$('nationalArchiveState'),topCancel=$('nationalArchiveCancelTop');
 const setState=(kind,label)=>{if(state){state.textContent=label;state.dataset.state=kind}if(topSave)topSave.dataset.state=kind};
 const options=()=>({adapter:largeAdapter,packApi,Archive,estimate:async()=>navigator.storage?.estimate?.()});
 let needsRepair=false;
 function register(rec,focus=false){
  if(!rec)return false;
  const stale=records.filter(r=>r.managed);
  for(const r of stale){archives.delete(r.id);for(const k of poiCache394.keys())if(k.startsWith(r.id+'/'))poiCache394.delete(k);r.blob.release?.()}
  records=records.filter(r=>!r.managed);records.unshift(rec);archives.set(rec.id,rec);
  needsRepair=false;
  if(topSave&&rec.managed){topSave.textContent='日本全国の地図を開く';setState('ready','保存済み・オフライン')}
  if(focus||!active||active.managed||active.bundled||rec.id===previous||rec.managed)activate(rec,focus);
  else{renderList();hooks?.schedule()}
  return true
 }
 try{
  largeAdapter=window.OFFLINE_MAP_COMPRESSION.wrap(await packApi.idbAdapter('offline-national-archive-v1'),packApi);
  const existing=await lib.open(options());
  if(register(existing))set(compact?.isKnown(existing.datasetVersion)?'端末に保存済み・'+(existing.blob.size/1e6).toFixed(0)+' MB':'取り込み済み：'+existing.name+' / '+(existing.blob.size/M).toFixed(1)+' MiB');
  else{set('初回だけWi-Fiで保存します。');setState('idle','未保存')}
 }catch(e){needsRepair=true;setState('error','読み込み失敗');set('全国地図を開けません：'+e.message)}
 if(!largeAdapter){for(const el of [input,audit,remove,download,open,topOpen,topSave,parts,optimize])if(el)el.disabled=true;return}
 for(const el of [input,audit,remove,download,open,topOpen,topSave,parts,optimize])if(el)el.disabled=false;
 cancel.onclick=()=>largeController?.abort();if(topCancel)topCancel.onclick=()=>largeController?.abort();
 let onlineAvailable=false,compactManifest=null;
 try{compactManifest=compact.prepare(compactMeta,packApi,lib);onlineAvailable=true}catch(e){set('全国地図の配布情報を確認できません：'+e.message)}
 const controls=busy=>{for(const el of [input,audit,remove,download,open,topOpen,topSave,parts,optimize])if(el)el.disabled=busy||(el===download&&!onlineAvailable);if(topCancel)topCancel.hidden=!(busy&&largeController);const x=$('nationalArchiveTransfer');if(x)x.disabled=busy;for(const id of ['castleAtlasImport','castleAtlasRecheck']){const el=$(id);if(el)el.disabled=busy}for(const b of $('nationalTransferPanel')?.querySelectorAll('button')||[])b.disabled=busy};
 controls(false);

 /* Export the existing verified archive, never contact a server. Keep one 64 MiB
    part at a time in memory; actual files are written only at an explicit tap. */
 const transferOpen=$('nationalArchiveTransfer'),transferPanel=$('nationalTransferPanel'),transferMeta=$('nationalTransferMeta'),transferParts=$('nationalTransferParts'),transferStatus=$('nationalTransferStatus'),transferClose=$('nationalTransferClose');
 let transferSnapshot=null,exporting=false,exportURL=null,exportTimer=null;
 function revokeExport(){if(exportTimer){clearTimeout(exportTimer);exportTimer=null}if(exportURL){URL.revokeObjectURL(exportURL);exportURL=null}}
 function transferMessage(s){if(transferStatus)transferStatus.textContent=s}
 async function transferCurrent(){
  if(!transferSnapshot)throw Error('まず書き出す地図を選択してください');
  const active=await largeAdapter.getActive();
  if(!active||JSON.stringify(active)!==JSON.stringify(transferSnapshot.manifest))throw Error('保存地図が変わりました。書き出しを開き直してください');
  return active
 }
 function saveTransferBlob(blob,name){
  revokeExport();
  exportURL=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=exportURL;a.download=name;a.textContent=name+' を保存';a.className='transfer-file-link';
  const out=$('nationalTransferReady');out.replaceChildren(a);
  exportTimer=setTimeout(()=>{revokeExport();out.replaceChildren();transferMessage('保存リンクの期限が切れました。必要なファイルを再準備してください。')},180000);
  transferMessage('準備完了。下のファイル名をタップして「ファイル」に保存してください。');
 }
 async function transferPrepare(){
  if(exporting||largeController||!largeAdapter)return;
  exporting=true;controls(true);
  try{
   revokeExport();$('nationalTransferReady').replaceChildren();
   const active=await largeAdapter.getActive();
   if(!active)throw Error('全国地図が未保存です。');
   const manifest=lib.sourceInfo(active,packApi);
   // Confirm the stored header and schema before offering any transfer.
   const rec=await lib.open(options());if(!rec)throw Error('全国地図を開けません');rec.blob.release?.();
   const id=(await packApi.digest(new Blob([manifest.packs.map(p=>p.sha256).join('')]))).slice(0,24),group=8,count=Math.ceil(manifest.packs.length/group);
   transferSnapshot={format:'offline-map-transfer-v1',id,group,manifest};
   transferPanel.hidden=false;transferMeta.disabled=false;transferParts.replaceChildren();
   transferMessage('転送用JSONと '+count+' 個の分割ファイルを同じフォルダに保存します。通信は不要です。');
   for(let i=0;i<count;i++){
    const button=document.createElement('button');button.type='button';button.textContent='地図 '+(i+1)+' / '+count+' を準備';
    button.onclick=()=>exportPart(i);transferParts.append(button)
   }
  }catch(e){transferMessage('準備できません：'+e.message)}
  finally{exporting=false;controls(false)}
 }
 async function exportPart(i){
  if(exporting||largeController)return;exporting=true;controls(true);
  try{
   const m=await transferCurrent();const chunks=m.packs.slice(i*8,(i+1)*8),out=[];
   for(let j=0;j<chunks.length;j++){
    transferMessage('分割 '+(i+1)+' を確認中 '+(j+1)+' / '+chunks.length);
    const p=chunks[j],b=await largeAdapter.getBlob(p.sha256);
    if(!b||b.size!==p.bytes||await packApi.digest(b)!==p.sha256)throw Error('地図データの不足・破損。元の地図を修復してください');
    out.push(b);
   }
   await transferCurrent();
   saveTransferBlob(new Blob(out,{type:'application/octet-stream'}),'offline-map-'+transferSnapshot.id+'-'+String(i+1).padStart(3,'0')+'.bin')
  }catch(e){transferMessage('書き出せません：'+e.message)}
  finally{exporting=false;controls(false)}
 }
 if(transferOpen)transferOpen.onclick=transferPrepare;
 if(transferMeta)transferMeta.onclick=async()=>{if(exporting||largeController)return;try{await transferCurrent();saveTransferBlob(new Blob([JSON.stringify(transferSnapshot)],{type:'application/json'}),'offline-map-'+transferSnapshot.id+'.json')}catch(e){transferMessage(e.message)}};
 if(transferClose)transferClose.onclick=()=>{if(exporting)return;revokeExport();$('nationalTransferReady').replaceChildren();transferSnapshot=null;transferPanel.hidden=true};
 window.addEventListener('pagehide',revokeExport);

 if(download)download.textContent=onlineAvailable?'軽量版を再取得・修復（'+(compactManifest.archive.bytes/1e6).toFixed(0)+' MB）':'全国地図の配布情報がありません';
 if(topSave){const known=records.find(r=>r.managed);topSave.textContent=needsRepair?'日本全国を修復・再開':known?'日本全国の地図を開く':onlineAvailable?'日本全国を保存':'日本全国を保存（配布準備中）';topSave.onclick=async()=>{if(input.disabled||largeController)return;try{const current=await largeAdapter.getActive();if(current&&!(needsRepair&&onlineAvailable&&current.datasetVersion===compact.VERSION))return openOffline()}catch(e){set('保存領域を確認できません：'+e.message);return}if(!onlineAvailable){set('全国地図の配布情報がありません');return}download.click()}}
 const update=v=>{
  const mb=n=>(n/1e6).toFixed(0)+' MB';
  if(bar){bar.hidden=false;bar.max=v.total;bar.value=v.loaded}
  if(v.phase==='check'){setState('busy','確認中');set('保存済みデータを確認中：'+mb(v.loaded)+' / '+mb(v.total))}
  else if(v.phase==='download'||v.phase==='verify'){setState('busy',v.phase==='verify'?'検証中':'保存中');set(mb(v.loaded)+' / '+mb(v.total)+'（'+Math.floor(v.loaded/v.total*100)+'%）')}
  else set('地図を切り替えています…');
 };
 async function openOffline(){
  if(largeController||input.disabled)return;
  controls(true);if(bar)bar.hidden=true;
  set('端末内の全国地図を読み込み中…');
  const waiting=window.OFFLINE_WAIT?.start({kind:'load',title:'全国地図を開く',message:'端末の保存領域から読み込み中',network:false});
  try{
   const rec=await window.OFFLINE_JAPAN_DOWNLOAD.openSaved(options());
   if(!rec){$('detailPanel393').open=true;set('保存済みの全国地図がありません。初回は通信で取得、または保存済みの配布ファイルを取り込んでください。');waiting?.finish('error','全国地図が未保存です');return}
   window.OFFLINE_RASTER395?.useVector();register(rec,false);activate(rec,false);setState('ready','保存済み・オフライン');set('通信なしで表示中');$('map').scrollIntoView({block:'nearest'});waiting?.finish('success','保存済み地図を開きました')
  }catch(e){needsRepair=true;setState('error','修復が必要');if(topSave)topSave.textContent='日本全国を修復・再開';$('detailPanel393').open=true;set('保存済み地図を開けません：'+e.message+'。軽量版は上のボタンから不足分だけ修復できます。');waiting?.finish('error','地図を開けません')}
  finally{controls(false)}
 }
 if(open)open.onclick=openOffline;if(topOpen)topOpen.onclick=openOffline;

 // The castle app writes the same validated transfer format. Nothing here
 // fetches the network; verify every chunk before atomic activation.
 const castleImport=$('castleAtlasImport'),castleImportStatus=$('castleAtlasImportStatus'),castleRecheck=$('castleAtlasRecheck');
 if(castleRecheck)castleRecheck.onclick=openOffline;
 if(castleImport)castleImport.onchange=async()=>{
  const files=Array.from(castleImport.files||[]);castleImport.value='';
  if(!files.length||largeController||input.disabled||exporting)return;
  const status=s=>{set(s);if(castleImportStatus)castleImportStatus.textContent=s};
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  let meta,man,groups;
  try{
   const json=files.filter(f=>f.name.toLowerCase().endsWith('.json'));
   check(json.length===1&&json[0].size<4*1024*1024,'転送用JSONを1個と全分割ファイルを選択してください');
   meta=JSON.parse(await json[0].text());man=lib.sourceInfo(meta.manifest,packApi);
   check(meta.format==='offline-map-transfer-v1'&&meta.group===8&&typeof meta.id==='string'&&/^[a-f0-9]{24}$/.test(meta.id),'転送情報が不正です');
   const id=(await packApi.digest(new Blob([man.packs.map(p=>p.sha256).join('')]))).slice(0,24);
   check(id===meta.id,'地図転送IDが一致しません');
   const count=Math.ceil(man.packs.length/8);check(files.length===count+1,'必要な分割ファイルを全て選択してください');
   groups=[];
   for(let i=0;i<count;i++){
    const name='offline-map-'+id+'-'+String(i+1).padStart(3,'0')+'.bin',file=files.find(f=>f.name===name),bytes=man.packs.slice(i*8,(i+1)*8).reduce((a,p)=>a+p.bytes,0);
    check(file&&file.size===bytes,'分割ファイル '+(i+1)+' の容量・名前が一致しません');groups.push(file);
   }
  }catch(e){status('読み込みできません：'+e.message);return}
  if(!confirm('端末内の城アプリ用地図 '+(man.archive.bytes/1e6).toFixed(0)+' MB を検証・保存します。別の全国地図がある場合は切り替えます。通信は発生しません。続けますか？'))return;
  const ctl=new AbortController();largeController=ctl;controls(true);cancel.hidden=false;
  const before=await largeAdapter.getActive().catch(()=>null);
  try{
   const verified={...largeAdapter,activate:async(old,next)=>{
    check(JSON.stringify(old)===JSON.stringify(before),'別の操作で保存地図が変更されました');
    const blob=lib.virtualBlob(next,largeAdapter,packApi);
    try{const archive=await new Archive(blob).init();check(archive.schema===next.archive.schema,'地図形式が一致しません');return await largeAdapter.activate(old,next)}finally{blob.release()}
   }};
   await packApi.store(verified,{estimate:()=>navigator.storage?.estimate?.()}).install(man,{signal:ctl.signal,
    load:p=>{const i=Number(p.id.slice(5)),o=(i%8)*lib.CHUNK;return groups[Math.floor(i/8)].slice(o,o+p.bytes)},
    onInspect:v=>status('保存済み分割を確認 '+v.inspected+' / '+v.total),
    onProgress:v=>status('保存中 '+(v.downloaded/1e6).toFixed(0)+' / '+(v.total/1e6).toFixed(0)+' MB'),
    onVerify:v=>status('整合性を検証中 '+(v.bytes/1e6).toFixed(0)+' / '+(man.archive.bytes/1e6).toFixed(0)+' MB')
   });
   const rec=await lib.open(options());check(rec&&rec.datasetVersion===man.datasetVersion,'保存済み地図を開けません');
   window.OFFLINE_RASTER395?.useVector();register(rec,false);activate(rec,false);setState('ready','保存済み・オフライン');
   if(topSave)topSave.textContent='保存済み全国地図を開く';status('城アプリからの地図の取り込み完了。通信なしで使えます。');
  }catch(e){status('取り込みできません：'+e.message+'。旧版は保持します。再選択で検証済み分割を再利用できます。')}
  finally{largeController=null;controls(false);cancel.hidden=true}
 };

 if(parts)parts.onchange=async()=>{
  const files=Array.from(parts.files||[]);if(!files.length||largeController||input.disabled)return;
  const ac=new AbortController();largeController=ac;controls(true);cancel.hidden=false;
  const wait=window.OFFLINE_WAIT?.start({kind:'load',title:'全国地図を取り込む',message:'端末内ファイルを照合中',network:false,cancel:()=>ac.abort()});
  try{
   await window.OFFLINE_JAPAN_DOWNLOAD.installLocal(window.OFFLINE_JAPAN_METADATA,files,{...options(),signal:ac.signal,onProgress:v=>{update(v);wait?.update({loaded:v.loaded,total:v.total,message:v.phase==='verify'?'最終検証中':'ローカル地図の保存中'})}});
   const rec=await lib.open(options());window.OFFLINE_RASTER395?.useVector();register(rec,false);activate(rec,false);
   const result=await largeAdapter.stats();set('日本全国の地図を保存しました（通信なし）。実保存量 '+(result.stored/1e9).toFixed(3)+' GB。');wait?.finish('success','全国地図を保存しました');
  }catch(e){set('取り込みを完了できません：'+e.message+'。検証済み分割は再利用します。');wait?.finish('error','取り込み未完了')}
  finally{largeController=null;controls(false);cancel.hidden=true;parts.value=''}
 };
 if(optimize)optimize.onclick=async()=>{
  if(largeController||input.disabled)return;
  if(!largeAdapter.compressionSupported){set('このブラウザの追加圧縮機能は非対応です。元のgzip地図を維持します。');return}
  if(!confirm('保存済み地図を可逆圧縮で最適化します。情報は削除しません。画面を開いたまま実行しますか？'))return;
  const ac=new AbortController();largeController=ac;controls(true);cancel.hidden=false;
  try{
   const result=await largeAdapter.optimize({signal:ac.signal,onProgress:v=>{if(bar){bar.hidden=false;bar.max=v.total;bar.value=v.done}set('可逆圧縮の検証：'+v.done+' / '+v.total+'分割、削減 '+(v.saved/M).toFixed(1)+' MiB')}});
   const stats=await largeAdapter.stats();set('最適化完了：'+result.changed+'分割を圧縮、削減 '+(result.saved/M).toFixed(1)+' MiB、要修復 '+result.failed+'分割。実保存量 '+(stats.stored/1e9).toFixed(3)+' GB。');
  }catch(e){set('圧縮を完了できません：'+e.message+'。既存データは維持します。')}
  finally{largeController=null;controls(false);cancel.hidden=true}
 };
 if(download)download.onclick=async()=>{
  if(largeController||input.disabled||!onlineAvailable)return;
  const conn=navigator.connection||navigator.webkitConnection||navigator.mozConnection;
  const allowed=()=>navigator.onLine!==false&&(!conn?.type||['wifi','ethernet','unknown','other'].includes(conn.type));
  if(!allowed()){set('初回保存にはWi-Fi接続が必要です。保存後は通信なしで開けます。');return}
  const ac=new AbortController();largeController=ac;controls(true);cancel.hidden=false;
  const stop=()=>{if(!allowed())ac.abort()};
  window.addEventListener('offline',stop);conn?.addEventListener?.('change',stop);
  const wait=window.OFFLINE_WAIT?.start({kind:'download',title:'日本全国の地図を保存',message:'保存済み分割を確認中',network:true,cancel:()=>ac.abort()});
  try{
   const current=await largeAdapter.getActive();
   if(current?.datasetVersion==='japan-20261206')throw Error('詳細版が保存済みです。軽量版に置き換えません。保存済み地図を開いてください');
   if(current&&!compact.isKnown(current.datasetVersion))throw Error('別の全国向けファイルが保存されています。置き換える場合は専用管理から削除してください');
   try{await navigator.storage?.persist?.()}catch{}
   await compact.install(compactMeta,{...options(),lib,signal:ac.signal,allowed,onProgress:v=>{update(v);wait?.update({loaded:v.loaded,total:v.total,message:v.phase==='check'?'保存済み分割を確認中':v.phase==='verify'?'全分割の整合性を検証中':'全国地図を取得・圧縮保存中'})}});
   const rec=await lib.open(options());window.OFFLINE_RASTER395?.useVector();register(rec,false);activate(rec,false);
   const stats=await largeAdapter.stats();setState('ready','保存済み・オフライン');set('保存完了・'+(stats.stored/1e6).toFixed(0)+' MB');if(bar){bar.value=bar.max;bar.hidden=true}$('map').scrollIntoView({block:'nearest'});
   wait?.finish('success','全国地図の保存完了');
  }catch(e){
   wait?.finish('error',ac.signal.aborted?'保存を中止しました':'全国地図の保存に失敗しました');
   setState('error',ac.signal.aborted?'一時停止':'保存失敗');set((ac.signal.aborted?'保存を中断しました。':'保存できません：'+e.message+'。')+'もう一度ボタンを押すと再開します。');if(topSave)topSave.textContent='日本全国を保存・再開';
  }finally{
   window.removeEventListener('offline',stop);conn?.removeEventListener?.('change',stop);largeController=null;controls(false);cancel.hidden=true;
  }
 };

 input.onchange=async()=>{
  const file=input.files?.[0];if(!file||largeController)return;
  if(!/\.pmtiles$/i.test(file.name)){set('展開済みのPMTilesファイルを選択してください。');input.value='';return}
  if(!confirm('このファイルを端末に保存します。サイズ '+(file.size/M).toFixed(1)+' MiB。元ファイルの保存容量とは別に必要です。開始しますか？')){input.value='';return}
  largeController=new AbortController();controls(true);cancel.hidden=false;
  const progress=v=>{set((v.phase==='hash'?'分割・SHA-256検証中 ':'保存中 ')+(v.loaded/M).toFixed(1)+' / '+(v.total/M).toFixed(1)+' MiB')};
  try{await lib.installFile(file,{...options(),signal:largeController.signal,onProgress:progress});const rec=await lib.open(options());register(rec,true);set('取り込み完了：'+rec.name+'。通信なしで表示できます。地図の内容・範囲は元ファイルによります。')}
  catch(e){set('取り込みできません：'+e.message+'。旧版の地図は維持します。再選択すると検証済み部分を再利用できます。')}
  finally{largeController=null;controls(false);cancel.hidden=true;input.value=''}
 };
 audit.onclick=async()=>{
  if(largeController||input.disabled)return;controls(true);set('全分割データを検証中…');
  try{const r=await packApi.store(largeAdapter).audit();set(r.ready?'全分割データのSHA-256検証に合格しました。':r.version?'破損または不足 '+r.missing.length+'分割。元ファイルを再選択してください。':'全国向けファイルは未導入です。')}
  catch(e){set('検証できません：'+e.message)}finally{controls(false)}
 };
 if(remove)remove.onclick=async()=>{if(largeController||input.disabled||!confirm('他のタブを閉じてください。全国向け地図の取り込み済みデータ・旧版・途中データをすべて削除します。従来の地域地図と試験地図は削除しません。続けますか？'))return;controls(true);try{await largeAdapter.clearAll();const old=records.filter(r=>r.managed);for(const r of old){archives.delete(r.id);r.blob.release?.();for(const k of poiCache394.keys())if(k.startsWith(r.id+'/'))poiCache394.delete(k)}records=records.filter(r=>!r.managed);if(active?.managed){active=null;cache.clear();pending.clear();queue=[];wanted=new Set();if(records.length)activate(records[0],false)}renderList();hooks?.schedule();needsRepair=false;if(topSave)topSave.textContent=onlineAvailable?'日本全国を保存':'日本全国を保存（配布準備中）';setState('idle','未保存');if(bar)bar.hidden=true;set('初回だけWi-Fiで保存します。')}catch(e){set('削除できません：'+e.message)}finally{controls(false)}};
 if(requested&&topSave&&!topSave.disabled){topSave.scrollIntoView({block:'nearest'});topSave.click()}
}

function requestTile(rec,z,x,y,k){if(cache.has(k)||pending.has(k))return;pending.add(k);queue.push({rec,z,x,y,k});pump()}
function pump(){while(running<3&&queue.length){const t=queue.shift();if(t.rec!==active||!wanted.has(t.k)){pending.delete(t.k);continue}running++;t.rec.archive.tile(t.z,t.x,t.y).then(v=>{if(t.rec===active){cache.set(t.k,v);while(cache.size>64)cache.delete(cache.keys().next().value)}}).catch(e=>{if(t.rec===active){cache.set(t.k,null);say('一部の詳細地図を読み込めません：'+e.message)}}).finally(()=>{running--;pending.delete(t.k);hooks?.schedule();pump()})}}
const LAYERS=['land','landuse','landcover','sites','ocean','water_polygons','buildings','street_polygons','water_lines','dam_polygons','pier_polygons','dam_lines','pier_lines','boundaries','streets','bridges','ferries','aerialways','street_labels','place_labels','places','water_labels','water_lines_labels','water_polygons_labels','boundary_labels','street_labels_points','streets_polygons_labels','public_transport','pois','addresses'];
const layerCache394=new WeakMap();function groupLayers394(features){let grouped=layerCache394.get(features);if(!grouped){grouped=new Map();for(const f of features){if(!grouped.has(f.layer))grouped.set(f.layer,[]);grouped.get(f.layer).push(f)}layerCache394.set(features,grouped)}return grouped}
function poiGroup395(info,p){const k=info?.kind||'';if(p.shop||['スーパー','コンビニ','商業施設','百貨店','店舗','ドラッグストア'].includes(k))return 'shop';if(['駅','地下鉄入口','停留所','バス停','バスターミナル','空港','フェリー乗り場','索道駅'].includes(k))return 'transport';if(['飲食店','カフェ'].includes(k))return 'food';if(['病院','診療所','歯科','薬局','AED','トイレ','警察','消防署','飲料水'].includes(k))return 'essential';if(['城','遺跡','博物館','美術館','公園','観光施設','展望地点','記念碑','史跡'].includes(k))return 'sight';return 'other'}
function poiFilter395(info,p,mode){return mode==='all'||mode===poiGroup395(info,p)}

function mapLabelRank(p,layer,info,res){
 const H=window.MAP_CARTOGRAPHY,kind=String(p.kind||p.class||'').toLowerCase(),detail=String(p.kind_detail||p.subclass||'').toLowerCase(),group=poiGroup395(info,p),z=H.zoom(res);
 const tags=[kind,detail,p.historic,p.tourism,p.amenity].map(x=>String(x||'').toLowerCase());
 const historical=tags.some(x=>/^(castle|ruins|archaeological_site|museum|monument|historic|memorial|fort|fortress)$/.test(x))||['城','遺跡','博物館','史跡','記念碑'].includes(info?.kind);
 const poi=layer==='pois'||layer==='public_transport',name=H.cleanName(p);
 if(Number.isFinite(p.min_zoom)&&z+0.35<p.min_zoom)return null;
 if(layer==='public_transport'||group==='transport'&&poi)return res<=85?1:null;
 if(layer==='place_labels'||layer==='places'){
  const type=kind==='locality'?detail:kind;
  if(/^(country|state|province|region)$/.test(type))return res>180?0:null;
  if(type==='city')return H.cityAllowed(name,res)?0:null;
  if(/^(town|municipality|borough|suburb|quarter)$/.test(type))return res<=100?2:null;
  if(/^(village|hamlet|neighbourhood|isolated_dwelling)$/.test(type))return res<=22?5:null;
  if(/^(island|islet)$/.test(type))return res<=200?4:null;
  return res<=35?5:null;
 }
 if(/^water.*labels/.test(layer))return res<=350?2:null;
 if(poi){if(group==='essential')return res<=24?2:null;if(historical||group==='sight')return res<=18?3:null;if(group==='shop'||group==='food')return res<=6?6:null;return res<=4?7:null;}
 if(layer==='addresses')return res<=1.5?9:null;
 if(/^street/.test(layer))return res<=(/motorway|trunk|primary/.test(detail||kind)?20:4)?6:null;
 return res<=18?7:null;
}

function drawPoi395(ctx,x,y,g,res){const spec={shop:['#b86d26','店'],transport:['#2465a0','駅'],food:['#ad553d','食'],essential:['#b64c64','＋'],sight:['#7353a0','観'],other:['#527b59','・']}[g]||['#527b59','・'];const r=res<=3?7:4.5;ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=spec[0];ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.3;ctx.stroke();if(res<=3){ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(spec[1],x,y+.5)}ctx.restore()}
let ferryFrame=null;
 function isFerry(q){return q.type===2&&(q.layer==='ferries'||q.props?.kind==='ferry'||q.props?.class==='ferry'||q.props?.route==='ferry')}
 function traceFerry(ctx,paths,px){
  for(const path of paths||[]){if(path.length<2)continue;for(let j=0;j<path.length;j++){const p=px(path[j]);if(j)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1])}}
 }

 // Refine only loaded high-resolution coastline tiles. Unavailable tiles
 // retain the overview mask; do not fabricate missing water geometry.
 function paintFerryWater(ctx,frame=ferryFrame){
  if(!frame?.precise)return;
  const {tiles,step,view,lo,hi}=frame,width=step/view.res;
  ctx.save();ctx.fillStyle='#fff';ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const lower=view.screen(lo),upper=view.screen(hi);
  ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();
  for(const t of tiles){
   const f=cache.get(t.k);if(!f)continue;const grouped=groupLayers394(f);
   const land=(grouped.get('land')||[]).filter(q=>q.type===3&&q.extent>0),ocean=(grouped.get('ocean')||[]).filter(q=>q.type===3&&q.extent>0),water=(grouped.get('water_polygons')||[]).filter(q=>q.type===3&&q.extent>0);
   if(!land.length&&!ocean.length&&!water.length)continue;
   const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);
   ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width,width);ctx.clip();
   if(land.length||ocean.length){ctx.globalCompositeOperation='source-over';ctx.fillRect(xy[0],xy[1],width,width)}
   const fill=features=>{for(const q of features){ctx.beginPath();for(const path of q.paths||[]){if(path.length<3)continue;for(let i=0;i<path.length;i++){const p=path[i],x=xy[0]+p[0]/q.extent*width,y=xy[1]+p[1]/q.extent*width;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}ctx.fill('nonzero')}};
   ctx.globalCompositeOperation='destination-out';fill(land);
   ctx.globalCompositeOperation='source-over';fill(ocean);fill(water);
   ctx.restore()
  }
  ctx.restore()
 }
 function paintFerries(ctx,frame=ferryFrame){
  if(!frame||!frame.view.layers.rail)return;
  const {tiles,step,view,lo,hi}=frame,width=step/view.res;
  ctx.save();ctx.strokeStyle='#537e9a';ctx.lineWidth=1.35;ctx.lineCap='butt';ctx.lineJoin='round';ctx.setLineDash([]);
  const lower=view.screen(lo),upper=view.screen(hi);ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();
  for(const t of tiles){
   const f=cache.get(t.k);if(!f)continue;
   const grouped=groupLayers394(f),lines=[...(grouped.get('ferries')||[]),...(grouped.get('streets')||[]).filter(isFerry),...(grouped.get('bridges')||[]).filter(isFerry)];
   if(!lines.length)continue;
   const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);
   ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width,width);ctx.clip();ctx.beginPath();
   for(const q of lines)if(isFerry(q)&&q.extent>0)traceFerry(ctx,q.paths,p=>[xy[0]+p[0]/q.extent*width,xy[1]+p[1]/q.extent*width]);
   ctx.stroke();ctx.restore()
  }ctx.restore()
 }


function draw(ctx,view){ferryFrame=null;visiblePoints=[];hitPoints394=[];if(!active){if($('coverage393'))$('coverage393').textContent='全国海岸線・湖・航路を同梱表示中 · 道路の詳細地図は未保存';return}const cp=inv([(view.a[0]+view.b[0])/2,(view.a[1]+view.b[1])/2]);const contains=r=>{const b=r.archive.h.bounds;return cp[0]>=b[0]&&cp[0]<=b[2]&&cp[1]>=b[1]&&cp[1]<=b[3]};if(!contains(active)||active.bundled){const next=records.filter(r=>r!==active&&contains(r)).sort((a,b)=>Number(b.managed)-Number(a.managed)||Number(a.bundled)-Number(b.bundled))[0];if(next){activate(next,false);return}}const rec=active,h=rec.archive.h,a=view.a,b=view.b,lo=merc(h.bounds.slice(0,2)),hi=merc(h.bounds.slice(2));if(a[0]>hi[0]||b[0]<lo[0]||a[1]>hi[1]||b[1]<lo[1]){const other=records.find(r=>{if(r===rec)return false;const l=merc(r.archive.h.bounds.slice(0,2)),u=merc(r.archive.h.bounds.slice(2));return !(a[0]>u[0]||b[0]<l[0]||a[1]>u[1]||b[1]<l[1])});if(other){activate(other,false);return}$('coverage393').textContent='この範囲の詳細地図は未保存';wanted=new Set();return}let z=clamp(Math.round(Math.log2(WORLD/(256*view.res))),h.min,h.max),n,step,x0,x1,y0,y1;for(;;){n=2**z;step=WORLD/n;const xf=v=>clamp(Math.floor((v+WORLD/2)/step),0,n-1),yf=v=>clamp(Math.floor((WORLD/2-v)/step),0,n-1);x0=xf(Math.max(a[0],lo[0]));x1=xf(Math.min(b[0],hi[0]));y0=yf(Math.min(b[1],hi[1]));y1=yf(Math.max(a[1],lo[1]));if((x1-x0+1)*(y1-y0+1)<=48||z<=h.min)break;z--}if((x1-x0+1)*(y1-y0+1)>48){$('coverage393').textContent='全国海岸線・湖・航路を表示中';return}wanted=new Set();let tiles=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=rec.id+'/'+z+'/'+x+'/'+y;wanted.add(k);tiles.push({k,x,y})}for(const t of tiles)requestTile(rec,z,t.x,t.y,t.k);
ferryFrame={tiles,step,view,lo,hi,precise:rec.archive.schema==='protomaps'&&z>=10&&view.nativeCoast};let loaded=0,loading=0,labels=[],width=step/view.res;const layers=view.layers;ctx.save();for(const t of tiles){if(!cache.has(t.k)){loading++;continue}const f=cache.get(t.k);if(!f)continue;loaded++;const xy=view.screen([t.x*step-WORLD/2,WORLD/2-t.y*step]);ctx.save();ctx.beginPath();ctx.rect(xy[0],xy[1],width+.4,width+.4);ctx.clip();const lower=view.screen(lo),upper=view.screen(hi);ctx.beginPath();ctx.rect(lower[0],upper[1],upper[0]-lower[0],lower[1]-upper[1]);ctx.clip();const grouped=groupLayers394(f);const preciseBase=rec.archive.schema==='protomaps'&&z>=10&&view.nativeCoast&&(grouped.has('land')||grouped.has('ocean'));if(preciseBase){ctx.fillStyle='#bad8e8';ctx.fillRect(xy[0],xy[1],width,width)}for(const layer of LAYERS){if(!window.MAP_CARTOGRAPHY.allowAdministrativeLayer(layer,view.region||'jp'))continue;for(const q of grouped.get(layer)||[]){if(isFerry(q))continue;const p=q.props,kind=String(p.kind||''),rail=p.rail===true||/^(rail|subway|tram|light_rail|monorail|narrow_gauge|funicular)$/.test(kind);const px=v=>[xy[0]+v[0]/q.extent*width,xy[1]+v[1]/q.extent*width];if(q.type===3){let color=null;if((layer==='land'||layer==='ocean'||layer==='water_polygons')&&rec.archive.schema==='protomaps'&&(!view.nativeCoast||z<10))continue;if((layer==='ocean'||layer==='water_polygons')&&layers.water)color='#bad8e8';if(['land','landuse','landcover','sites'].includes(layer)&&layers.land&&(layer==='land'||view.res<=350))color=/wood|forest|park|grass|garden|recreation/.test(kind)?'#d6e5c9':'#edf0e5';if(layer==='buildings'&&layers.buildings&&view.res<=5)color='#d8cdc2';if((layer==='dam_polygons'||layer==='pier_polygons')&&layers.water)color='#c5c0af';if(layer==='street_polygons'&&layers.roads)color='#fefbf4';if(!color)continue;ctx.beginPath();for(const path of q.paths){for(let j=0;j<path.length;j++){const [x,y]=px(path[j]);j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}ctx.fillStyle=color;ctx.fill('nonzero');if(layer==='buildings'&&view.res<=2.5){ctx.strokeStyle='#b4a79b';ctx.lineWidth=.65;ctx.stroke()}}else if(q.type===2&&!/labels/.test(layer)){let color=null,w=1;if(['streets','bridges'].includes(layer)){if(rail&&layers.rail){color='#697b7b';w=1.6}else if(!rail&&layers.roads){const big=/motorway|trunk|primary|secondary/.test(kind);color=big?(kind==='motorway'?'#eec980':'#f7dfa9'):'#fffdf8';w=big?clamp(18/view.res,2,10):clamp(7/view.res,1,6)}}if(layer==='water_lines'&&layers.water){color='#a6cde5';w=2}if(['dam_lines','pier_lines'].includes(layer)&&layers.water){color='#989486';w=2}if(layer==='boundaries'&&layers.boundaries){color='#ae91b7';w=1}if(layer==='aerialways'&&layers.rail){color='#778f9f';w=1.3}if(!color)continue;ctx.beginPath();for(const path of q.paths)for(let j=0;j<path.length;j++){const [x,y]=px(path[j]);j?ctx.lineTo(x,y):ctx.moveTo(x,y)}if(['streets','bridges'].includes(layer)&&!rail&&view.res<10){ctx.strokeStyle='#bbb9ae';ctx.lineWidth=w+1.4;ctx.stroke()}ctx.strokeStyle=color;ctx.lineWidth=w;if(rail||p.tunnel)ctx.setLineDash(rail?[6,3]:[4,4]);ctx.stroke();ctx.setLineDash([])}if(!layers.places||window.MAP_CARTOGRAPHY.isOverview(view))continue;const poi=layer==='pois'||layer==='public_transport',address=layer==='addresses';const info=(poi||address)?Q.place(p,address?'住所番号':null,poi):null;if(poi&&!poiFilter395(info,p,$('poiMode395')?.value||'all'))continue;const name=window.MAP_CARTOGRAPHY.cleanName(p,/street|addresses/.test(layer))||(address&&!info?.unnamed?info?.name:'');if(!name||poi&&info?.unnamed)continue;if(!poi&&!address&&!/labels|places/.test(layer))continue;if(address&&view.res>1.5)continue;const priority=mapLabelRank(p,layer,info,view.res);if(priority===null)continue;if(!q.paths.length||!q.paths[0].length)continue;const g=q.paths[0][Math.floor(q.paths[0].length/2)],s=px(g);if(s[0]<xy[0]||s[0]>=xy[0]+width||s[1]<xy[1]||s[1]>=xy[1]+width||s[0]<0||s[1]<0||s[0]>view.w||s[1]>view.h)continue;const ll=inv([t.x*step-WORLD/2+g[0]/q.extent*step,WORLD/2-t.y*step-g[1]/q.extent*step]);if(window.OFFLINE_NATIONAL396?.showStationFeature(p,info,ll,view)===false)continue;labels.push({...info,name,p:ll,s,poi,kind:info?.kind||'地名',priority,shop:!!p.shop,group:poi?poiGroup395(info,p):'',source:rec.name,sourceDate:dataDate(rec)})}}ctx.restore()}
ctx.font='12px '+window.MAP_CARTOGRAPHY.font;ctx.textAlign='left';ctx.textBaseline='alphabetic';labels.sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,'ja'));const used=new Map(),markerCells=new Map(),seenLabels=new Set();for(const l of labels){const [x,y]=l.s;const id=l.name+'|'+Math.round(x/12)+'|'+Math.round(y/12);if(seenLabels.has(id))continue;seenLabels.add(id);if(l.poi)visiblePoints.push(l);const tw=Math.min(180,ctx.measureText(l.name).width),box=[x-2,y-20,x+tw+12,y+3];if(view.stationLabels?.some(t=>box[0]<t.box[2]&&box[2]>t.box[0]&&box[1]<t.box[3]&&box[3]>t.box[1]))continue;const cells=[];for(let i=Math.floor(box[0]/96);i<=Math.floor(box[2]/96);i++)for(let j=Math.floor(box[1]/32);j<=Math.floor(box[3]/32);j++)cells.push(i+':'+j);if(cells.some(k=>(used.get(k)||[]).some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1])))continue;for(const k of cells){if(!used.has(k))used.set(k,[]);used.get(k).push(box)}if(l.poi&&l.unnamed&&view.res>2.5)continue;if(l.poi){const mk=Math.floor(x/14)+':'+Math.floor(y/14);if(!markerCells.has(mk)){markerCells.set(mk,l);hitPoints394.push(l);drawPoi395(ctx,x,y,l.group,view.res)}}ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.strokeText(l.name,x+9,y-6,180);ctx.fillStyle='#273d34';ctx.fillText(l.name,x+9,y-6,180)}ctx.restore();$('coverage393').textContent=loaded?rec.name+(rec.bundled?' · 限定収録・通信なし':rec.datasetVersion==='japan-compact-20261206-z13'?' · 全国軽量版・通信なし（最大z13）':' · 保存済み詳細地図（通信なし）')+' · データ時点 '+dataDate(rec)+(loading?' · 表示準備中':'')+(rec.bundled||rec.datasetVersion==='japan-compact-20261206-z13'?' · 一部の施設・地物は未収録':view.res>12?' · 店舗を見るには拡大':' · 地図上の施設 '+visiblePoints.length+'件'):loading?'保存済み詳細地図を展開中…':'この範囲の詳細タイルはありません';}
function distance(a,b){const r=Math.PI/180,d=(b[1]-a[1])*r,l=(b[0]-a[0])*r,h=Math.sin(d/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(l/2)**2;return 6371008.8*2*Math.asin(Math.sqrt(clamp(h,0,1)))}
function pointRecords(tile,z,x,y){const step=WORLD/2**z,out=[];for(const f of tile||[]){if(!['pois','public_transport','place_labels','addresses'].includes(f.layer)||f.type!==1)continue;const info=Q.place(f.props,f.layer==='place_labels'?'地名':f.layer==='addresses'?'住所番号':null,['pois','public_transport'].includes(f.layer));if(!info)continue;for(const path of f.paths){const g=path[0];if(!g||g[0]<0||g[1]<0||g[0]>=f.extent||g[1]>=f.extent)continue;const ll=inv([x*step-WORLD/2+g[0]/f.extent*step,WORLD/2-y*step-g[1]/f.extent*step]);out.push({...info,p:ll})}}return out}
const poiCache394=new Map();
function tilesFor394(h,p,radius,preferred=14){const z=clamp(preferred,h.min,h.max);const center=merc(p),delta=radius/Math.max(.1,Math.cos(p[1]*Math.PI/180)),step=WORLD/2**z,n=2**z,xf=v=>clamp(Math.floor((v+WORLD/2)/step),0,n-1),yf=v=>clamp(Math.floor((WORLD/2-v)/step),0,n-1),lo=merc(h.bounds.slice(0,2)),hi=merc(h.bounds.slice(2));const left=Math.max(center[0]-delta,lo[0]),right=Math.min(center[0]+delta,hi[0]),bottom=Math.max(center[1]-delta,lo[1]),top=Math.min(center[1]+delta,hi[1]);if(left>right||bottom>top)return [];const out=[];assert((xf(right)-xf(left)+1)*(yf(bottom)-yf(top)+1)<=180,'検索範囲を狭くしてください');for(let x=xf(left);x<=xf(right);x++)for(let y=yf(top);y<=yf(bottom);y++)out.push([z,x,y]);return out}
async function scan394(regions,p,radius,{cancel=()=>false,maxTiles=180,query=''}={}){assert(Number.isFinite(radius)&&radius>0&&radius<=5000,'検索範囲は5km以下です');let tasks=[],out=[],errors=0,missing=0,scanned=0,used=new Set();for(const r of regions){for(const [z,x,y] of tilesFor394(r.archive.h,p,radius,r.archive.schema==='protomaps'?15:14)){tasks.push({r,z,x,y});used.add(r.id)}}assert(tasks.length<=maxTiles,'対象地域が多いため検索半径を小さくしてください');for(const {r,z,x,y} of tasks){if(cancel())return {cancelled:true,items:[]};const k=r.id+'/'+z+'/'+x+'/'+y;try{let pts=poiCache394.get(k);if(!pts){const tile=cache.has(k)?cache.get(k):await r.archive.tile(z,x,y);if(tile===null){missing++;continue}pts=pointRecords(tile,z,x,y);poiCache394.set(k,pts);while(poiCache394.size>48)poiCache394.delete(poiCache394.keys().next().value)}scanned++;for(const q of pts){if(globalThis.OFFLINE_JP_SCOPE?.foreignOnly([...q.p,...q.p]))continue;if(q.p[0]>=r.archive.h.bounds[0]&&q.p[0]<=r.archive.h.bounds[2]&&q.p[1]>=r.archive.h.bounds[1]&&q.p[1]<=r.archive.h.bounds[3]&&distance(q.p,p)<=radius&&Q.matches(q,query)!==null)out.push({...q,source:r.name,sourceDate:dataDate(r)})}if(out.length>150000)fail('検索結果が多すぎます。範囲を狭くしてください')}catch(e){if(out.length>150000)throw e;errors++}}return {items:out,regions:used.size,tiles:scanned,missing,errors,requested:tasks.length}}
async function nearbyDetailed(p,radius,options){return scan394([...records],p,radius,options)}
async function nearby(p,radius){return (await nearbyDetailed(p,radius)).items}
if(typeof window!=='undefined')window.OFFLINE_DETAIL393={Archive,tilesFor394,setup,draw,nearby,nearbyDetailed,points:()=>visiblePoints,hitPoints:()=>hitPoints394,managed:()=>records.find(r=>r.managed)||null,paintFerries,paintFerryWater,tileXY,tileRunsAt,tileEntriesAt,readEntry,pointRecords,storage:()=>records.map(r=>({name:r.name,bytes:r.blob.size,dataDate:dataDate(r),bounds:r.archive.h.bounds}))};if(typeof module!=='undefined'&&module.exports)module.exports={Reader,Archive,tileXY,tileRunsAt,tileEntriesAt,readEntry,decodeTile,directory,tileId,entry,unarchive,crc32,merc,inv,category,pointRecords,distance,tilesFor394,scan394,groupLayers394,poiGroup395,poiFilter395};
})();
