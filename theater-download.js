'use strict';
(()=>{const D=TheaterDownloadCore,C=TheaterCore,P=OfflinePCClient,L=TheaterListCore,$=id=>document.getElementById(id),key='offline-theater-download-queue-v1',pendingKey='offline-theater-download-pending-v1',lockKey='offline-theater-import-v1';
const PUBLIC_MEDIA_ORIGIN='';
const PUBLIC_PUBLISHERS=Object.freeze([]); // Explicit, operator-verified original-file origins only. // Set only to a verified external HTTPS deployment; blank disables cloud saving.
let db=null,queueDB=null,dir=null,queue=[],busy=false,mutating=false,ac=null,ready=false,storageOK=true,page=0;const pageSize=30,selected=new Set();let pcChecked=false,pcTesting=false,currentCard=null,peerPC=null,linkSession=null,linkChannel=null,linkCreating=false,linkTimer=null,peerBusy=false,pcJobs=[],pcJobsPage=0,pcPending=0;const pcJobSelection=new Set(),pairedKey='offline-pc-trusted-v1',devicesKey='offline-pc-devices-v2';
const randomDeviceID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
let devices=[],activeDevice=null,pairing=null,deviceSessions=new Map();
try{devices=P.deviceRegistry(localStorage.getItem(devicesKey),localStorage.getItem(pairedKey),randomDeviceID);if(devices.length){localStorage.setItem(devicesKey,JSON.stringify(devices));localStorage.removeItem(pairedKey)}}catch{}
function persistDevices(){try{localStorage.setItem(devicesKey,JSON.stringify(devices));localStorage.removeItem(pairedKey);return true}catch{return false}}
const connectedDevices=()=>devices.filter(d=>deviceSessions.get(d.id)?.state==='connected'&&deviceSessions.get(d.id)?.dc?.readyState==='open');
const checkingDevices=()=>devices.filter(d=>deviceSessions.get(d.id)?.state==='checking');
const deviceNameFor=id=>devices.find(d=>d.id===id)?.name||'以前のPC';
const manualActive=()=>!!(linkSession||pcChecked||linkCreating||peerPC&&!activeDevice);
const selectedPCID=()=>activeDevice||'';
const deviceActionsLocked=()=>busy||mutating||peerBusy||pcTesting||linkCreating;

function shortSignal(ms){const a=new AbortController();setTimeout(()=>a.abort(),ms);return a.signal}const qNotice=s=>{$('queueNotice').textContent=s;$('queueFeedback').textContent=s},notice=s=>$('downloadStatus').textContent=s,uid=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function el(tag,t,cls){const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n}function button(t,fn){const b=el('button',t);b.type='button';b.onclick=fn;return b}
function req(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('保存領域エラー'))})}
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open('offline-theater-v1',1);r.onupgradeneeded=()=>{r.result.createObjectStore('items',{keyPath:'id'});r.result.createObjectStore('blobs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('別画面の保存領域が開いています'))})}
function tx(stores,fn){return new Promise((ok,no)=>{const t=db.transaction(stores,'readwrite');t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||Error('保存エラー'));try{fn(t)}catch(e){t.abort();no(e)}})}
const all=()=>req(db.transaction('items').objectStore('items').getAll());
async function getDir(){try{return await(await navigator.storage.getDirectory()).getDirectoryHandle('offline-theater-v1',{create:true})}catch{return null}}
function normalizeRow(r){try{const via=r.via==='pc'?'pc':'direct',p=via==='pc'?P.source(r.url):D.direct(r.url);return {id:String(r.id||uid()),via,url:p.url,host:p.host,title:D.normalizeTitle(r.title,p.name),cloudOnDemand:via==='direct'&&r.cloudOnDemand===true&&OfflinePublicMedia.isOnDemand(PUBLIC_MEDIA_ORIGIN,p.url),cloudSize:via==='direct'&&Number.isSafeInteger(r.cloudSize)&&r.cloudSize>0?r.cloudSize:null,pcDevice:via==='pc'&&/^[a-f0-9]{32}$/.test(r.pcDevice||'')?r.pcDevice:'',customTitle:typeof r.customTitle==='boolean'?r.customTitle:!L.oldAutoTitle(r,p.name),status:r.status==='done'?'done':r.status==='error'?'error':'queued',detail:String(r.detail||'').slice(0,500),added:Number(r.added)||Date.now(),selected:r.selected===undefined?r.status!=='done':r.selected===true}}catch{return null}}
function openQueue(){return new Promise((ok,no)=>{const r=indexedDB.open('offline-theater-queue-v2',1);r.onupgradeneeded=()=>{r.result.createObjectStore('queue',{keyPath:'id'});r.result.createObjectStore('meta')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('別画面で保存リストを使用中です'))})}
function queueTx(stores,fn){return new Promise((ok,no)=>{const t=queueDB.transaction(stores,'readwrite');t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||Error('リストの保存に失敗しました'));try{fn(t)}catch(e){t.abort();no(e)}})}
async function load(){queueDB=await openQueue();const done=await req(queueDB.transaction('meta').objectStore('meta').get('legacyImported'));if(!done){let legacy=[];const raw=localStorage.getItem(key);if(raw){const a=JSON.parse(raw);if(!Array.isArray(a))throw Error('旧保存リストの形式が不正です');legacy=a.map(normalizeRow).filter(Boolean)}await queueTx(['queue','meta'],t=>{const s=t.objectStore('queue');for(const r of legacy)s.put(r);t.objectStore('meta').put(true,'legacyImported')});try{localStorage.removeItem(key)}catch{}}queue=(await req(queueDB.transaction('queue').objectStore('queue').getAll())).map(normalizeRow).filter(Boolean).sort((a,b)=>a.added-b.added);selected.clear();for(const r of queue)if(r.selected)selected.add(r.id);storageOK=true}
async function save(changed=[],removed=[]){try{await queueTx(['queue'],t=>{const s=t.objectStore('queue');for(const r of changed)s.put(r);for(const id of removed)s.delete(id)});storageOK=true;return true}catch(e){storageOK=false;qNotice('保存リストに変更を記録できません：'+(e.message||e));return false}}
async function removeEntries(ids){if(busy||mutating||!ready||!ids.length)return;if(!confirm(ids.length+'件を保存リストから削除しますか？ 保存済みの動画本体は残ります。'))return;const set=new Set(ids);mutating=true;render();try{if(await save([],ids)){queue=queue.filter(r=>!set.has(r.id));for(const id of ids)selected.delete(id);qNotice(ids.length+'件の登録を削除しました')}}finally{mutating=false;render()}}
async function selectEntries(ids,on){if(busy||mutating||!ready)return;const set=new Set(ids),changed=queue.filter(r=>set.has(r.id)&&r.selected!==on).map(r=>({...r,selected:on}));mutating=true;render();try{if(!await save(changed))return;const map=new Map(changed.map(r=>[r.id,r]));queue=queue.map(r=>map.get(r.id)||r);for(const id of ids){if(on)selected.add(id);else selected.delete(id)}}finally{mutating=false;render()}}
function loadPending(){try{const a=JSON.parse(localStorage.getItem(pendingKey)||'[]');return Array.isArray(a)?a.filter(id=>/^dl-[a-z0-9-]+$/.test(id)):[]}catch{return []}}
function markPending(id,on){const a=loadPending().filter(x=>x!==id);if(on)a.push(id);try{localStorage.setItem(pendingKey,JSON.stringify(a))}catch{}}
async function removeBin(id){if(!dir)return;try{await dir.removeEntry(id+'.bin')}catch(e){if(e.name!=='NotFoundError')throw e}}
async function clearPending(){if(!dir||!navigator.locks?.request)return;const keep=new Set((await all()).filter(r=>r.backend==='opfs').map(r=>r.id));for(const id of loadPending()){if(keep.has(id)){markPending(id,false);continue}try{await removeBin(id);markPending(id,false)}catch{}}}
function visibleRows(){return L.filter(queue,$('queueSearch').value,$('queueFilter').value,$('queueSort').value,$('queueVia').value)}
function inputSummary(){const lines=$('urls').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),pc=lines.filter(x=>L.mode(x,$('sourceMode').value)==='pc').length; $('urlSummary').textContent=lines.length?lines.length+'件のURL・PC '+pc+'件／直接 '+(lines.length-pc)+'件':'複数のURLは改行で追加できます';$('queueAdd').disabled=!ready||busy||mutating||!lines.length||!$('rights').checked;}
function syncPC(){const b=$('pcBadge'),connected=!!(peerPC||pcChecked),n=connectedDevices().length;b.textContent=n?n+'台接続済み':connected?'接続済み':linkCreating||pcTesting||pairing||checkingDevices().length?'確認中…':devices.length?'登録済み':'未接続';b.className='tag '+(n||connected?'local':'remote');$('pcConnection').setAttribute('data-connected',String(connected));linkControls()}
function progressCard(r,message,value=null){if(r.status!=='working')return;const card=currentCard;if(!card||card.id!==r.id)return;card.detail.textContent=message;if(Number.isFinite(value)){card.progress.value=Math.max(0,Math.min(1,value))}else card.progress.removeAttribute('value')}
async function editName(r){if(busy||mutating||!ready)return;const name=prompt('動画名を変更',L.displayTitle(r));if(name===null||!name.trim())return;mutating=true;try{const next={...r,title:name.trim().slice(0,200),customTitle:true};if(await save([next]))queue=queue.map(x=>x.id===r.id?next:x)}finally{mutating=false;render()}}
async function retryRow(r){if(busy||mutating||!ready)return;mutating=true;try{const next={...r,status:'queued',detail:'',selected:true};if(await save([next])){queue=queue.map(x=>x.id===r.id?next:x);selected.add(r.id);qNotice('保存対象に戻しました')}}finally{mutating=false;render()}}
function render(){
const root=$('queueList'),stats=L.stats(queue),chosen=queue.filter(x=>x.status!=='done'&&selected.has(x.id)),shown=visibleRows(),locked=!ready||busy||mutating||peerBusy||pcTesting,hasPC=chosen.some(x=>x.via==='pc');currentCard=null;
$('cloudSave').disabled=locked||linkCreating||!PUBLIC_MEDIA_ORIGIN;$('cloudPaste').disabled=locked||!PUBLIC_MEDIA_ORIGIN;$('cloudUrl').disabled=locked||!PUBLIC_MEDIA_ORIGIN;$('cloudBadge').textContent=PUBLIC_MEDIA_ORIGIN?'外部サービス':'準備中';
$('queueCount').textContent=stats.done+' / '+stats.all+'件完了';
for(const [id,key] of [['statAll','all'],['statQueued','queued'],['statWorking','working'],['statDone','done'],['statError','error']])$(id).textContent=stats[key];
for(const b of $('queueTabs').querySelectorAll('[data-state]'))b.setAttribute('aria-pressed',String(b.dataset.state===$('queueFilter').value));
$('selectedCount').textContent=chosen.length+'件を保存対象に選択'+(selected.size>chosen.length?'・整理 '+selected.size+'件':'');
const connected=!!(peerPC||pcChecked);$('downloadAll').hidden=connected;$('downloadAll').textContent=chosen.length?chosen.length+'件を保存':'動画を保存';$('downloadAll').disabled=locked||linkCreating||!chosen.length;$('pcSync').hidden=!connected;$('pcSync').disabled=locked||linkCreating;$('pcSync').textContent=busy?'同期中…':'保存・同期';
$('pcExport').hidden=!hasPC||connected;$('pcExport').disabled=locked||!chosen.some(r=>r.via==='pc'&&!r.pcDevice);$('pcTest').disabled=busy||mutating||pcTesting||peerBusy||linkCreating||!!pairing||checkingDevices().length>0||connectedDevices().length>0||!!linkSession;
for(const id of ['pcEndpoint','pcToken','pcCleanup','sourceMode','urls','customTitle','rights','pasteUrls'])$(id).disabled=busy||mutating;
$('stopDownloads').hidden=!busy;$('clearQueue').disabled=locked||!stats.done;$('removeSelected').disabled=locked||!selected.size;
$('selectAll').disabled=locked||!shown.length;$('selectNone').disabled=locked||!selected.size;inputSummary();syncPC();
const pages=Math.max(1,Math.ceil(shown.length/pageSize));page=Math.max(0,Math.min(page,pages-1));$('previousPage').disabled=page===0;$('nextPage').disabled=page>=pages-1;$('pageCount').textContent=(page+1)+' / '+pages+' ページ・'+shown.length+'件';
const openRows=new Set(Array.from(root.querySelectorAll('details[data-row][open]'),x=>x.dataset.row));root.replaceChildren();
for(const r of shown.slice(page*pageSize,(page+1)*pageSize)){
 const y=L.yt(r.url),state=L.status(r),item=el('article',undefined,'download-item queue-card state-'+state),main=el('div',undefined,'queue-card-main'),art=el('div',y?'▶':r.via==='pc'?'PC':'↓','video-glyph'+(y?' youtube-glyph':'')),info=el('div',undefined,'queue-card-info'),head=el('div',undefined,'queue-card-heading'),h=el('h3',L.displayTitle(r)),badge=el('span',({queued:'待機中',working:'処理中',done:'完了',error:'失敗'})[state],'state-pill '+state),host=el('p',(y?'YouTube':r.host)+' ・ '+(r.via==='pc'?'PC取得'+(r.pcDevice?'・'+deviceNameFor(r.pcDevice):''):'直接取得'),'muted'),label=el('label',undefined,'queue-check'),check=el('input');
 check.type='checkbox';check.checked=selected.has(r.id);check.disabled=busy||mutating;check.setAttribute('aria-label',L.displayTitle(r)+'を選択');check.onchange=()=>selectEntries([r.id],check.checked);label.append(check);head.append(h,badge);info.append(head,host);main.append(art,info,label);item.append(main);
 const detail=el('p',r.detail||({queued:'保存開始を待っています',done:'保存処理が完了しました',error:'詳細を確認して再取得してください',working:'処理中'})[state],'queue-detail');item.append(detail);
 if(state==='working'){const bar=el('progress');bar.max=1;bar.setAttribute('aria-label','取得進捗');item.append(bar);currentCard={id:r.id,detail,progress:bar}}
 const menu=el('details',undefined,'queue-menu');menu.dataset.row=r.id;menu.open=openRows.has(r.id);menu.append(el('summary','詳細・編集'));const url=el('p',r.url,'queue-url muted');const actions=el('div',undefined,'actions');const rename=button('名前を変更',()=>editName(r)),remove=button('登録を削除',()=>removeEntries([r.id]));rename.disabled=remove.disabled=busy||mutating;remove.className='danger';actions.append(rename,remove);
 if(state==='done'||state==='error'){const retry=button('再取得',()=>retryRow(r));retry.disabled=busy||mutating;actions.append(retry)}if(r.pcDevice&&r.status!=='done'){const release=button('PCの割当を解除',async()=>{if(busy||mutating||peerBusy||!confirm('この依頼のPC割当を解除します。元のPCに取得済みファイルが残る場合があります。'))return;mutating=true;try{const next={...r,pcDevice:''};if(await save([next]))queue=queue.map(x=>x.id===r.id?next:x)}finally{mutating=false;render()}});release.disabled=busy||mutating||peerBusy;actions.append(release)}menu.append(url,actions);item.append(menu);root.append(item);
}
if(!shown.length){const empty=el('div',undefined,'empty-state');empty.append(el('div','▷','empty-icon'),el('strong',queue.length?'条件に合う動画はありません':'保存したい動画を追加しましょう'),el('p',queue.length?'検索や絞り込みを変更してください。':'上の入力欄へリンクを貼り付けてください。','muted'));root.append(empty)}
}
function maxLibrary(){try{return C.limitValue(localStorage.getItem('theater-library-limit-v1'))}catch{return Infinity}}
async function available(backend,rows){let est=null;try{est=await navigator.storage?.estimate?.()}catch{}return D.limit(maxLibrary(),rows.reduce((n,r)=>n+C.storedBytes(r),0),est,backend)}
async function capacity(){if(!ready)return;try{const rows=await all(),used=rows.reduce((n,r)=>n+C.storedBytes(r),0);let est=null;try{est=await navigator.storage?.estimate?.()}catch{}const cap=D.limit(maxLibrary(),used,est,dir?'opfs':'memory');$('capacity').textContent='保存済み '+C.fmtSize(used)+' ・ '+(cap>=Number.MAX_SAFE_INTEGER?'空き容量はブラウザ側で管理':'追加保存可能な容量の目安 '+C.fmtSize(cap))+(dir?'（保存領域の空きに応じて管理）':'（メモリ保護のため互換方式は1ファイル64 MiBまで）')}catch{$('capacity').textContent='容量を確認できません'}}
function assertRunning(signal){C.cancelCheck(signal);if(!D.allowed(navigator)||document.hidden)throw Error('許可された接続でないか、画面を離れたため中止しました')}
function rpcWorker(signal){const w=new Worker('theater-download-worker.js');let seq=0,wait=null,dead=false;const dispose=()=>{if(dead)return;dead=true;w.terminate();if(wait){clearTimeout(wait.timer);wait.reject(Error('書き込みが終了しました'));wait=null}};w.onmessage=e=>{if(!wait||e.data.id!==wait.id)return;const p=wait;wait=null;clearTimeout(p.timer);e.data.ok?p.resolve(e.data):p.reject(Error(e.data.error||'保存エラー'))};w.onerror=()=>dispose();return {call(op,body={},transfer=[]){if(dead)return Promise.reject(Error('分割保存を開始できません'));return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(dispose,30000);wait={id,resolve,reject,timer};try{w.postMessage({id,op,...body},transfer)}catch(e){clearTimeout(timer);wait=null;reject(e)}})},dispose}}
async function makeWriter(id){if(!dir){const parts=[];return {backend:'memory',write:async a=>{parts.push(a)},finish:async type=>{const b=new Blob(parts,{type});parts.length=0;return b},abort:async()=>{parts.length=0}}}markPending(id,true);let h;try{h=await dir.getFileHandle(id+'.bin',{create:true});if(typeof h.createWritable==='function'){const w=await h.createWritable();let closed=false;return {backend:'opfs',write:a=>w.write(a),finish:async type=>{await w.close();closed=true;const f=await h.getFile();return f.slice(0,f.size,type)},abort:async()=>{if(!closed)try{await w.abort()}catch{}}}}}catch{}let w;try{w=rpcWorker();await w.call('open',{name:id+'.bin'});h=await dir.getFileHandle(id+'.bin');return {backend:'opfs',write:async a=>{const b=a.byteOffset===0&&a.byteLength===a.buffer.byteLength?a.buffer:a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);await w.call('write',{bytes:b},[b])},finish:async type=>{try{await w.call('close');const f=await h.getFile();return f.slice(0,f.size,type)}finally{w.dispose()}},abort:async()=>{try{await w.call('abort')}catch{}w.dispose()}}}catch{w?.dispose();await removeBin(id);markPending(id,false);const parts=[];return {backend:'memory',write:async a=>{parts.push(a)},finish:async type=>{const b=new Blob(parts,{type});parts.length=0;return b},abort:async()=>{parts.length=0}}}}
async function readVideo(r){if(r.backend==='opfs'){if(!dir)throw Error('保存領域を利用できません');return (await dir.getFileHandle(r.id+'.bin')).getFile()}const f=await req(db.transaction('blobs').objectStore('blobs').get(r.id));if(!f)throw Error('ファイルがありません');return C.unpack(f,r)}
async function probe(blob,signal){
 const p=document.createElement('video'),url=URL.createObjectURL(blob);p.preload='metadata';p.muted=true;p.playsInline=true;let timer;
 try{
 const meta=await new Promise((ok,no)=>{let finished=false;const finish=(err,value)=>{if(finished)return;finished=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);p.onloadedmetadata=p.onerror=null;err?no(err):ok(value)};const cancel=()=>finish(new DOMException('中断しました','AbortError'));p.onloadedmetadata=()=>{if(!Number.isFinite(p.duration)||p.duration<=0||!p.videoWidth||!p.videoHeight)finish(Error('動画情報が不正、または非対応です'));else finish(null,{duration:p.duration,width:p.videoWidth,height:p.videoHeight})};p.onerror=()=>finish(Error('この端末で再生できない動画形式です'));signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)return cancel();timer=setTimeout(()=>finish(Error('動画形式の確認がタイムアウトしました')),15000);p.src=url});
 let thumb=null,cv=null;
 try{
 await new Promise((ok,no)=>{let ended=false;const finish=e=>{if(ended)return;ended=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);p.onseeked=p.onerror=null;e?no(e):ok()};const cancel=()=>finish(Error('中断'));signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)return cancel();p.onseeked=()=>finish();p.onerror=()=>finish(Error('サムネイル作成不可'));timer=setTimeout(()=>finish(Error('タイムアウト')),2200);try{p.currentTime=Math.min(1,meta.duration/3)}catch(e){finish(e)}});
 cv=document.createElement('canvas');const scale=Math.min(320/meta.width,320/meta.height,1);cv.width=Math.max(1,Math.round(meta.width*scale));cv.height=Math.max(1,Math.round(meta.height*scale));cv.getContext('2d').drawImage(p,0,0,cv.width,cv.height);thumb=await new Promise(ok=>{let done=false;const finish=b=>{if(done)return;done=true;clearTimeout(timer);ok(b||null)};timer=setTimeout(()=>finish(null),1000);try{cv.toBlob(finish,'image/jpeg',.72)}catch{finish(null)}});
 }catch{}finally{if(cv)cv.width=cv.height=1}
 C.cancelCheck(signal);return {...meta,thumb};
 }finally{clearTimeout(timer);p.onloadedmetadata=p.onseeked=p.onerror=null;p.removeAttribute('src');p.load();URL.revokeObjectURL(url)}
}
async function downloadOne(r,signal,wait,index,total,transfer=null){const p=transfer?{name:transfer.name,type:transfer.type,ext:transfer.name.split('.').pop().toLowerCase()}:D.direct(r.url),id='dl-'+uid();let writer=null,reader=null,response=null,committed=false,downloaded=0,streamDone=false;const rows=await all();let lastUpdate=0;try{assertRunning(signal);wait?.update({network:false,message:'保存領域を準備中：'+r.title,loaded:undefined,total:undefined,count:(index+1)+' / '+total+' 件'});writer=await makeWriter(id);assertRunning(signal);const cap=await available(writer.backend,rows);if(cap<1)throw Error('空き容量が不足しています');if(transfer&&transfer.size>cap)throw Error('端末の保存可能な容量を超えています（'+C.fmtSize(transfer.size)+'）');wait?.update({network:true,message:'配布元へ接続中：'+r.title,bytes:0});notice((index+1)+' / '+total+' 件：'+r.title+' を取得中');const res=response=transfer?await transfer.fetch(signal):await fetch(p.url,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});assertRunning(signal);if(!res.ok||res.status!==200||res.redirected)throw Error(r.cloudOnDemand&&res.status===422?'この動画は取得できないか、必要な保存許可が確認できません。':r.cloudOnDemand&&res.status===429?'サーバーが混雑しているか無料枠に達しました。':'配布元 HTTP '+res.status+'（転送・部分応答は非対応）');if(!transfer)D.direct(res.url||p.url);const type=D.responseType(res.headers.get('content-type'),p.type),length=D.declaredLength(res.headers.get('content-length'));if(transfer&&(!length||(transfer.size!=null&&length!==transfer.size)))throw Error('転送ファイルのサイズが一致しません');if(length&&length>cap)throw Error('保存可能な容量を超えています（'+C.fmtSize(length)+'）');if(!res.body?.getReader)throw Error('分割ダウンロードに対応していません');reader=res.body.getReader();while(true){assertRunning(signal);const {done,value}=await reader.read();if(done){streamDone=true;break}if(!value?.byteLength)continue;downloaded+=value.byteLength;if(downloaded>cap)throw Error('容量上限を超えたため中止しました');await writer.write(value);if(Date.now()-lastUpdate>120){lastUpdate=Date.now();wait?.update({bytes:downloaded,message:'動画を取得・保存中：'+r.title,meta:'取得済み '+C.fmtSize(downloaded)+(length?' ／配布元表示 '+C.fmtSize(length):'・総容量不明')});notice((index+1)+' / '+total+' 件：'+C.fmtSize(downloaded)+' 取得済み');progressCard(r,'転送 '+C.fmtSize(downloaded)+(length?' / '+C.fmtSize(length):''),length?downloaded/length:null)}}assertRunning(signal);if(!downloaded)throw Error('空の動画ファイルです');if(transfer&&downloaded!==(transfer.size??length))throw Error('転送が途中で切断されました');const encoding=res.headers.get('content-encoding');if(length&&(!encoding||encoding==='identity')&&downloaded!==length)throw Error('ファイルが途中で切断されました');wait?.update({network:false,bytes:downloaded,message:'動画の形式と保存状態を確認中',meta:'通信終了・端末内処理'});const blob=await writer.finish(type);if(blob.size!==downloaded)throw Error('保存したサイズが一致しません');C.cancelCheck(signal);const meta=await probe(blob,signal);for(const existing of rows.filter(x=>x.size===blob.size)){C.cancelCheck(signal);let old;try{old=await readVideo(existing)}catch{continue}if(await C.equal(blob,old,signal)){if(writer.backend==='opfs')await removeBin(id);markPending(id,false);return {duplicate:true,title:existing.title,size:downloaded}}}C.cancelCheck(signal);wait?.update({message:'可逆圧縮による保存容量の最適化',network:false});const packed=await C.pack(blob,signal);C.cancelCheck(signal);const record={id,title:r.title,name:transfer?transfer.name:D.fileName(p,type),type,size:downloaded,added:Date.now(),last:0,position:0,seen:false,favorite:false,tags:'',collection:'',marks:[],rate:1,...meta,encoding:packed.encoding,storedSize:packed.storedSize,backend:writer.backend==='opfs'&&packed.encoding==='raw'?'opfs':'idb'};wait?.update({message:'ライブラリに登録中'});if(record.backend==='opfs')await tx(['items'],t=>t.objectStore('items').put(record));else{try{await tx(['items','blobs'],t=>{t.objectStore('items').put(record);t.objectStore('blobs').put(packed.blob,id)})}catch(e){C.cancelCheck(signal);if(writer.backend!=='opfs'||packed.encoding!=='gzip')throw e;record.backend='opfs';record.encoding='raw';record.storedSize=downloaded;await tx(['items'],t=>t.objectStore('items').put(record))}}committed=true;if(writer.backend==='opfs'&&record.backend==='idb'){try{await removeBin(id);markPending(id,false)}catch{}}else markPending(id,false);return {duplicate:false,title:record.title,size:downloaded,storedSize:record.storedSize}}catch(e){if(signal.aborted)throw new DOMException('中止しました','AbortError');if(e instanceof TypeError)throw Error('配布元へ接続できません。CORS・URL・転送制限を確認し、必要なら配布元の公式取得機能を利用してください');throw e}finally{if(reader){if(!streamDone)try{await reader.cancel()}catch{}try{reader.releaseLock()}catch{}}else if(response?.body){try{await response.body.cancel()}catch{}}if(!committed){try{await writer?.abort()}catch{}if(dir&&writer?.backend!=='memory'){try{await removeBin(id);markPending(id,false)}catch{}}}}}
async function run(options={}){
 const sync=options.sync===true,remoteIds=options.remoteIds||null,remoteMode=sync||!!remoteIds;
 if(busy||mutating||peerBusy||pcTesting||linkCreating||!ready)return;
 const deviceID=selectedPCID(),allChosen=remoteIds?[]:queue.filter(x=>x.status!=='done'&&selected.has(x.id)&&(!options.onlyIds||options.onlyIds.includes(x.id))),chosen=P.selectedForPC(allChosen,deviceID);
 if(!remoteMode&&!chosen.length){if(allChosen.length)notice('選択した動画は別のPCに割り当て済みです。PCを切り替えてください。');return}
 if(!D.allowed(navigator))return notice('Wi-Fiに接続してください。通信は開始していません。');
 let pc=null;try{if(remoteMode||chosen.some(x=>x.via==='pc'))pc=activePC()}catch(e){$('pcConnection').scrollIntoView({block:'start',behavior:'auto'});notice('先にPCと接続してください。');if(devices.length&&!manualActive())scanDevices();return}
 const cleanupPC=$('pcCleanup').checked;
 const scope=(pc&&deviceID?deviceNameFor(deviceID)+'：':'')+(sync?'このPCの待機・取得中の動画と、iPhoneで選択した動画をまとめて保存します。':remoteIds?'選択したPC動画を保存します。':'選択した動画を保存します。')+(allChosen.length>chosen.length?'\n別のPCに割り当てた '+(allChosen.length-chosen.length)+'件はそのPCで同期してください。':'');
 if(!options.cloudConfirmed&&!confirm(scope+'\n'+(pc&&cleanupPC?'iPhoneへの保存成功後にPCの一時ファイルを削除します。\n':'')+'Wi-Fi接続・モバイルデータOFF・保存許可と配布元の利用条件を確認しましたか？'))return;
 busy=true;ac=new AbortController();const controller=ac,signal=ac.signal,c=navigator.connection||navigator.webkitConnection||navigator.mozConnection,stop=()=>{if(!D.allowed(navigator)||document.hidden)controller.abort()};
 window.addEventListener('offline',stop);document.addEventListener('visibilitychange',stop);c?.addEventListener?.('change',stop);
 $('overall').hidden=false;$('overall').value=0;render();renderPCJobs();
 let complete=0,failed=0,cleanupFailed=0;
 const wait=window.OFFLINE_WAIT?.start({kind:'download',title:sync?'動画を保存・同期':'動画を保存',message:'保存する動画を確認中',network:!!pc,cancel:()=>controller.abort()});
 try{
  if(pc)await pc.health(signal);
  let remote=[];
  if(remoteMode){const allJobs=await pc.listAll(signal);remote=remoteIds?allJobs.filter(j=>remoteIds.includes(j.id)&&j.status==='done'):allJobs;pcJobs=allJobs.filter(j=>j.status==='done');pcPending=allJobs.filter(j=>['queued','running'].includes(j.status)).length}
  const tasks=P.syncForPC(chosen,remote,queue,deviceID);
  const work=async()=>{
   await clearPending();
   for(let i=0;i<tasks.length;i++){
    if(signal.aborted)break;
    const {row:r,remote:job,tracked}=tasks[i];if(tracked&&r.via==='pc'&&deviceID)r.pcDevice=deviceID;r.status='working';r.detail='取得準備中';if(tracked&&!await save([r]))throw Error('保存リストを更新できません');render();
    const timeout=r.via==='pc'?null:setTimeout(()=>controller.abort(),30*60*1000);
    try{
     if(r.via==='pc'){
      assertRunning(signal);
      const progress=x=>{const message=x.status==='done'?'PC取得完了・転送準備中':x.status==='queued'?'PCの取得待ち':x.message;notice(message);const pct=L.progress(message);progressCard(r,message,pct===null?null:pct/100);wait?.update({network:true,message,count:(i+1)+' / '+tasks.length+' 件'})};
      const j=job?await pc.waitFor(job.id,signal,progress):await pc.prepare(r,signal,progress);
      const result=await P.transferJob(pc,j,signal,f=>downloadOne({...r,title:j.files.length===1&&r.customTitle?r.title:f.name.replace(/\.[^.]+$/,'')},signal,wait,i,tasks.length,{...f,fetch:s=>pc.file(j.id,f,s)}),cleanupPC);
      if(!r.customTitle&&j.files.length===1)r.title=j.files[0].name.replace(/\.[^.]+$/,'');
      r.detail='iPhoneに保存 '+result.saved+'件'+(result.duplicates?'・重複 '+result.duplicates+'件':'');
      if(result.disposition==='removed'){r.detail+='・PC一時ファイル削除済み';pcJobs=pcJobs.filter(x=>x.id!==j.id)}
      else if(result.disposition==='failed'){cleanupFailed++;r.detail+='・PCの削除は次回同期で再試行'}
      else r.detail+='・PCにも残しています';
      pcJobSelection.delete(j.id);
     }else{
      if(r.cloudOnDemand&&!OfflinePublicMedia.isOnDemand(PUBLIC_MEDIA_ORIGIN,r.url))throw Error('クラウド保存先が不正です');
      const transfer=r.cloudSize||r.cloudOnDemand?{name:D.direct(r.url).name,type:'video/mp4',size:r.cloudSize,fetch:s=>fetch(r.url,{method:r.cloudOnDemand?'POST':'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:s})}:null;
      const result=await downloadOne(r,signal,wait,i,tasks.length,transfer);
      r.detail=(result.duplicate?'保存済み：':'保存完了：')+result.title+' ・ '+C.fmtSize(result.storedSize??result.size)+(result.storedSize<result.size?'（可逆圧縮）':'');
     }
     r.status='done';complete++;r.selected=false;if(tracked)selected.delete(r.id);
    }catch(e){
     if(r.via==='pc'&&!job&&signal.aborted&&D.allowed(navigator)&&!document.hidden){try{await pc.cancel(r.id,shortSignal(3000))}catch{}}
     r.status=signal.aborted?'queued':'error';r.detail=signal.aborted?'中止・PCの一時ファイルは保持されます':String(e.message||e);
     if(!signal.aborted)failed++;
     if(!tracked)$('linkStatus').textContent='保存失敗：'+r.title+' ／ '+r.detail;
    }finally{
     clearTimeout(timeout);if(tracked&&!await save([r]))controller.abort();render();renderPCJobs();$('overall').value=(i+1)/tasks.length;await capacity();
    }
   }
  };
  if(navigator.locks?.request)await navigator.locks.request(lockKey,{ifAvailable:true},l=>l?work():Promise.reject(Error('別の画面で動画を保存中です')));else await work();
  if(pc&&!signal.aborted){try{const jobs=await pc.listAll(shortSignal(15000));pcJobs=jobs.filter(j=>j.status==='done');pcPending=jobs.filter(j=>['queued','running'].includes(j.status)).length;if(deviceID&&deviceSessions.has(deviceID)){const d=deviceSessions.get(deviceID);d.jobs=pcJobs;d.pending=pcPending}for(const id of [...pcJobSelection])if(!pcJobs.some(j=>j.id===id))pcJobSelection.delete(id)}catch{}}
  const summary=tasks.length?'保存 '+complete+'件・失敗 '+failed+'件'+(cleanupFailed?'・PCの削除保留 '+cleanupFailed+'件':'')+(signal.aborted?'・中止しました':''):'保存・同期する動画はありません';
  notice(summary);if(pc)$('linkStatus').textContent=summary;wait?.finish(signal.aborted||failed||cleanupFailed?'error':'success',summary);
 }catch(e){notice(e.message);if(pc)$('linkStatus').textContent=e.message;wait?.finish('error',e.message)}finally{busy=false;ac=null;window.removeEventListener('offline',stop);document.removeEventListener('visibilitychange',stop);c?.removeEventListener?.('change',stop);$('overall').hidden=true;render();renderPCJobs();await capacity()}
}

$('cloudPaste').onclick=async()=>{try{$('cloudUrl').value=(await navigator.clipboard.readText()).trim();$('cloudUrl').focus()}catch{$('cloudStatus').textContent='入力欄を長押しして貼り付けてください。';$('cloudUrl').focus()}};
$('cloudSave').onclick=async()=>{
 const status=$('cloudStatus');
 if(!PUBLIC_MEDIA_ORIGIN||!ready||deviceActionsLocked())return;
 const video=L.yt($('cloudUrl').value);
 if(!video){status.textContent='YouTubeの動画リンクを入力してください。';return}
 if(!D.allowed(navigator)){status.textContent='Wi-Fiに接続してください。';return}
 if(!confirm('この動画の保存許可・配布元の条件を確認しましたか？\nWi-Fiに接続し、モバイルデータ通信をOFFにしてください。外部サービスに動画IDを送信します。'))return;
 mutating=true;render();let row=null;
 const lookupAbort=new AbortController(),timer=setTimeout(()=>lookupAbort.abort(),15000);
 const stop=()=>{if(document.hidden||!D.allowed(navigator))lookupAbort.abort()};
 window.addEventListener('offline',stop);document.addEventListener('visibilitychange',stop);
 try{
  status.textContent='配布ファイルを確認中…';
  const data=await OfflinePublicMedia.lookup(PUBLIC_MEDIA_ORIGIN,video.id,lookupAbort.signal,globalThis.fetch,PUBLIC_PUBLISHERS);
  if(data.publisher&&!confirm('正式配布元 '+data.publisher+' から直接取得します。配布元にIPアドレス等が伝わる場合があります。続行しますか？'))throw Error('保存を中止しました。');
  if(lookupAbort.signal.aborted||document.hidden||!D.allowed(navigator))throw Error('通信を中止しました。');
  const p=D.direct(data.url),existing=queue.find(x=>x.via==='direct'&&x.url===p.url);
  if(existing?.status==='done'){status.textContent='保存リストでは完了済みです。ライブラリをご確認ください。';return}
  row=existing?{...existing,status:'queued',detail:'',selected:true,cloudSize:data.size,cloudOnDemand:data.onDemand===true}:{id:uid(),via:'direct',url:p.url,host:p.host,title:data.title,cloudSize:data.size,cloudOnDemand:data.onDemand===true,customTitle:true,status:'queued',detail:'',added:Date.now(),selected:true};
  if(!await save([row]))throw Error('保存リストに登録できません。');
  if(existing)queue=queue.map(x=>x.id===row.id?row:x);else queue.push(row);
  selected.add(row.id);status.textContent=data.onDemand?'取得許可と動画を確認中。画面を閉じないでください。':'保存中。画面を閉じないでください。';
 }catch(e){row=null;status.textContent=lookupAbort.signal.aborted?'接続が中断されました。':String(e.message||'接続に失敗しました。').slice(0,200)}
 finally{clearTimeout(timer);window.removeEventListener('offline',stop);document.removeEventListener('visibilitychange',stop);mutating=false;render()}
 if(row){
  await run({onlyIds:[row.id],cloudConfirmed:true});
  status.textContent=row.status==='done'?'保存完了。ライブラリから再生できます。':row.status==='error'?'保存できませんでした。保存リストで詳細をご確認ください。':'保存を中断しました。保存リストから再開できます。';
  if(row.status==='done')$('cloudUrl').value='';
 }
};

$('queueForm').onsubmit=async e=>{e.preventDefault();if(busy||mutating||!ready||peerBusy||!$('rights').checked)return;mutating=true;render();const lines=$('urls').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),known=new Set(queue.map(x=>(x.via||'direct')+'|'+(x.via==='pc'?(L.yt(x.url)?.url||x.url):x.url))),added=[];let duplicate=0,errors=[];try{for(const raw of lines){try{if(raw.length>8192)throw Error('個別URLが長すぎます');const via=L.mode(raw,$('sourceMode').value),y=via==='pc'?L.yt(raw):null,p=via==='pc'?P.source(y?.url||raw):D.direct(raw),k=via+'|'+p.url;if(known.has(k)){duplicate++;continue}known.add(k);added.push({id:uid(),via,url:p.url,host:p.host,title:(lines.length===1?$('customTitle').value.trim().slice(0,200):'')||L.defaultTitle(p.url,p.name),customTitle:lines.length===1&&!!$('customTitle').value.trim(),status:'queued',detail:'',added:Date.now(),selected:true})}catch(e){if(errors.length<4)errors.push(e.message)}}if(added.length&&!await save(added))return;for(const r of added)queue.push(r);for(const r of added)selected.add(r.id);page=0;if(added.length){$('queueFilter').value='all';$('queueSearch').value='';$('queueVia').value='all';$('queueSort').value='newest'}render();qNotice('追加 '+added.length+' 件・重複 '+duplicate+' 件'+(errors.length?'・追加できないURL：'+errors.join(' ／ '):''));if(!errors.length){$('urls').value='';$('customTitle').value='';$('rights').checked=false}if(added.length&&queue.length>0)$('queueSection').scrollIntoView({block:'start',behavior:'auto'})}finally{mutating=false;render()}};

function activePC(){if(peerPC&&linkChannel?.readyState==='open')return peerPC;if(!pcChecked)throw Error('先にPCに接続してください');return P.create($('pcEndpoint').value,$('pcToken').value)}
function pcJobRows(){const q=C.norm($('pcJobsSearch').value).split(/\s+/).filter(Boolean);return pcJobs.filter(j=>q.every(t=>C.norm([j.files.map(f=>f.name).join(' '),j.url].join(' ')).includes(t)))}
function renderDevices(){
 const root=$('pcDeviceList');root.replaceChildren();const n=connectedDevices().length,checking=checkingDevices().length,locked=deviceActionsLocked();
 $('pcDeviceCount').textContent=devices.length+' / '+P.MAX_DEVICES+'台登録・'+n+'台接続';
 $('rememberedPC').hidden=!devices.length;$('reconnectPC').disabled=locked||!!pairing||manualActive()||!!checking||!devices.length;
 $('reconnectPC').textContent=checking?'接続確認中…':'近くのPCを確認';
 for(const d of devices){
  const session=deviceSessions.get(d.id),state=session?.state||'idle',live=state==='connected'&&session.dc?.readyState==='open',selected=d.id===activeDevice;
  const row=el('article',undefined,'pc-device-row'+(selected?' is-active':'')),heading=el('div',undefined,'pc-device-heading'),icon=el('span',d.platform==='darwin'?'Mac':d.platform==='win32'?'Win':'PC','pc-device-icon'),info=el('div',undefined,'pc-device-info'),status=live?(selected?'使用中':'接続済み'):state==='checking'?'確認中':state==='failed'?'接続不可':'未接続';
  info.append(el('strong',d.name),el('small',status+(live?'・'+(session.jobs?.length||0)+'件同期待ち':''),live?'device-online':'muted'));heading.append(icon,info);
  const action=button(live?(selected?'選択中':'使用する'):(state==='checking'?'確認中':'接続'),()=>live?chooseDevice(d.id):connectKnown(d));
  action.disabled=locked||!!pairing||manualActive()||state==='checking'||selected&&live;heading.append(action);row.append(heading);
  const details=el('details',undefined,'pc-device-detail');details.append(el('summary','端末設定'));if(session?.error)details.append(el('p',session.error,'muted'));
  const controls=el('div',undefined,'actions'),rename=button('名前を変更',()=>{if(deviceActionsLocked())return;const name=prompt('PC名',d.name);if(name===null||!name.trim())return;devices=devices.map(v=>v.id===d.id?{...v,name:P.deviceName(name,v.name),customName:true}:v);persistDevices();render()}),remove=button('登録解除',()=>forgetDevice(d.id));rename.disabled=remove.disabled=locked||!!pairing||state==='checking';controls.append(rename,remove);
  if(live){const disconnect=button('このPCを切断',()=>disconnectDevice(d.id));disconnect.disabled=locked;controls.append(disconnect)}
  details.append(controls);row.append(details);root.append(row)
 }
 $('quickPhoneSetup').hidden=devices.length>=P.MAX_DEVICES||manualActive();if(!devices.length)$('quickPhoneSetup').open=true;
 $('pcRegisterLimit').textContent=devices.length>=P.MAX_DEVICES?'3台登録済みです。追加するには端末設定で登録解除してください。':'初回登録は各PCで1回だけ行います。';
}
function linkControls(){
 const locked=deviceActionsLocked(),checking=checkingDevices().length,connected=!!(peerPC||pcChecked),manual=manualActive();
 $('pcConnectedActions').hidden=!connected;$('quickPCShortcut').hidden=connected||linkCreating;$('pcCleanupHint').textContent=$('pcCleanup').checked?'iPhone保存後、選択したPCの一時ファイルを自動削除します。':'iPhoneと選択したPCの両方に動画を残します。';
 $('pcCancelConnect').hidden=!(pairing||checking||linkCreating||linkSession&&!peerPC);
 const count=queue.filter(x=>x.status!=='done'&&selected.has(x.id)),chosen=P.selectedForPC(count,selectedPCID());
 $('pcSyncSummary').textContent=connected?(activeDevice?deviceNameFor(activeDevice):'PC')+'：'+pcJobs.length+'件同期待ち'+(pcPending?'・'+pcPending+'件取得中':'')+' ／ 選択：'+chosen.length+'件'+(count.length>chosen.length?'（別PC '+(count.length-chosen.length)+'件）':''):'接続したPCを選ぶと同期できます。';
 $('pcSyncTop').disabled=locked||!ready||!connected;
 $('quickJoin').disabled=locked||!!pairing||manual||devices.length>=P.MAX_DEVICES||!!checking;$('quickPaste').disabled=$('quickPhoneCode').disabled=$('quickJoin').disabled;
 $('linkAnswer').disabled=locked||!!pairing||!!checking||connectedDevices().length>0||!!linkSession||!!peerPC;
 $('linkOfferInput').disabled=$('linkAnswer').disabled;$('linkCopy').disabled=!$('linkAnswerCode').value;
 $('linkDisconnect').disabled=busy||peerBusy||!connected;
 $('pcLoadJobs').disabled=locked||!ready||!connected;$('pcJobsImport').disabled=locked||!ready||!connected||!pcJobSelection.size;
 $('pcJobsAll').disabled=locked||!pcJobRows().length;$('pcJobsNone').disabled=locked||!pcJobSelection.size;$('pcJobsImport').textContent=pcJobSelection.size?pcJobSelection.size+'件をiPhoneに保存':'選択した動画を保存';
 renderDevices()
}
function renderPCJobs(){
 const root=$('pcJobsList'),rows=pcJobRows(),pages=Math.max(1,Math.ceil(rows.length/30));pcJobsPage=Math.max(0,Math.min(pcJobsPage,pages-1));root.replaceChildren();
 $('pcJobsCount').textContent=rows.length+' / '+pcJobs.length+'件';$('pcJobsPage').textContent=(pcJobsPage+1)+' / '+pages+'ページ';$('pcJobsPrev').disabled=pcJobsPage===0;$('pcJobsNext').disabled=pcJobsPage>=pages-1;
 for(const j of rows.slice(pcJobsPage*30,(pcJobsPage+1)*30)){
  const item=el('article',undefined,'download-item queue-card'),main=el('div',undefined,'queue-card-main'),art=el('div','▶','video-glyph'),info=el('div',undefined,'queue-card-info'),check=el('input'),label=el('label',undefined,'queue-check');
  const name=j.files[0].name.replace(/\.[^.]+$/,'');info.append(el('h3',name),el('p',j.files.length+'ファイル ・ '+C.fmtSize(j.files.reduce((n,f)=>n+f.size,0)),'muted'));
  check.type='checkbox';check.checked=pcJobSelection.has(j.id);check.disabled=busy||mutating||peerBusy;check.setAttribute('aria-label',name+'を選択');check.onchange=()=>{if(check.checked)pcJobSelection.add(j.id);else pcJobSelection.delete(j.id);linkControls()};label.append(check);main.append(art,info,label);item.append(main);root.append(item);
 }
 if(!rows.length)root.append(el('p',pcJobs.length?'条件に合う動画はありません':'PCに取得済み動画がありません','muted'));linkControls()
}
function clearActive(){
 activeDevice=null;peerPC=null;linkChannel=null;pcJobs=[];pcPending=0;pcJobSelection.clear();$('pcJobsPanel').hidden=true;
}
function chooseDevice(id,internal=false){
 if(!internal&&deviceActionsLocked())return;
 const d=devices.find(x=>x.id===id),session=deviceSessions.get(id);if(!d||session?.state!=='connected'||session.dc?.readyState!=='open')return;
 if(activeDevice===id)return;
 activeDevice=id;peerPC=session.client;linkChannel=session.dc;pcChecked=false;
 pcJobs=session.jobs||[];pcPending=session.pending||0;pcJobSelection.clear();pcJobsPage=0;$('pcJobsPanel').hidden=false;
 $('linkStatus').textContent=d.name+' と接続済み。保存・同期を押してください。';renderPCJobs();render()
}
function loseDevice(id,message,session){
 if(deviceSessions.get(id)!==session||session.state==='failed')return;
 session.state='failed';session.error=String(message||'接続できませんでした').slice(0,240);
 try{session.handle?.close()}catch{}session.dc=null;session.client=null;
 if(activeDevice===id){if(busy)ac?.abort();clearActive();$('linkStatus').textContent=deviceNameFor(id)+' との接続が切れました。再接続してください。'}
 render()
}
async function authenticateDevice(d,session,dc,remembered,saved){
 try{
  session.dc=dc;session.client=P.createPeer(OfflinePCLink.client(dc));
  const health=await session.client.health(shortSignal(10000));
  if(deviceSessions.get(d.id)!==session||dc.readyState!=='open')return;
  const current=devices.find(v=>v.id===d.id);
  const name=current?.customName?current.name:P.deviceName(health.deviceName,current?.name||d.name);
  devices=devices.map(v=>v.id===d.id?{...v,name,platform:['darwin','win32','linux'].includes(health.platform)?health.platform:v.platform}:v);persistDevices();
  const jobs=await session.client.listAll(shortSignal(15000));
  if(deviceSessions.get(d.id)!==session||dc.readyState!=='open')return;
  session.jobs=jobs.filter(j=>j.status==='done');session.pending=jobs.filter(j=>['queued','running'].includes(j.status)).length;session.state='connected';session.error='';
  if(!activeDevice&&!manualActive()&&!busy&&!peerBusy)chooseDevice(d.id,true);else render();
 }catch(e){loseDevice(d.id,e.message,session)}
}
function connectKnown(d){
 if(deviceActionsLocked()||manualActive()||pairing||!devices.some(v=>v.id===d.id))return;
 if(!D.allowed(navigator)){ $('linkStatus').textContent='Wi-Fiに接続してください。';return }
 const old=deviceSessions.get(d.id);if(old?.state==='checking'||old?.state==='connected'&&old.dc?.readyState==='open')return;
 try{old?.handle?.close()}catch{}
 const session={state:'checking',handle:null,client:null,dc:null,jobs:[],pending:0,error:''};deviceSessions.set(d.id,session);render();
 try{
  session.handle=OfflineQuickLink.join(d.secret,{onReady(dc){if(deviceSessions.get(d.id)!==session){session.handle?.close();return}authenticateDevice(d,session,dc,true,d.secret)},onError(message){loseDevice(d.id,message,session)}},undefined,true)
 }catch(e){loseDevice(d.id,e.message,session)}
}
function scanDevices(){
 if(deviceActionsLocked()||manualActive()||pairing||!devices.length)return;
 if(!D.allowed(navigator))return $('linkStatus').textContent='Wi-Fiに接続してください。';
 $('linkStatus').textContent='登録済みPCの直接接続を確認しています。';for(const d of devices)connectKnown(d);if(!checkingDevices().length&&connectedDevices().length)$('linkStatus').textContent='接続済みのPCを一覧から選択してください。';render()
}
function disconnectDevice(id,silent=false){
 if(!silent&&deviceActionsLocked())return;
 const session=deviceSessions.get(id);deviceSessions.delete(id);try{session?.handle?.close()}catch{}
 if(activeDevice===id){clearActive();if(!silent)$('linkStatus').textContent=deviceNameFor(id)+' を切断しました。'}
 if(!silent)render()
}
function forgetDevice(id){
 if(deviceActionsLocked()||pairing||!devices.some(d=>d.id===id)||!confirm(deviceNameFor(id)+' の登録を解除しますか？ PC側でも端末登録を解除してください。割当済みの依頼は別途割当解除できます。'))return;
 disconnectDevice(id,true);devices=devices.filter(d=>d.id!==id);persistDevices();$('linkStatus').textContent='PC登録を解除しました。';render()
}
function cancelPairing(){
 const pending=pairing;pairing=null;try{pending?.handle?.close()}catch{}
}
function closeLink(message){
 clearTimeout(linkTimer);linkTimer=null;const old=linkSession;linkSession=null;linkCreating=false;
 if(activeDevice)disconnectDevice(activeDevice,true);else clearActive();
 try{old?.pc?.close()}catch{}pcChecked=false;$('linkSetup').hidden=false;$('linkReply').hidden=true;$('linkOfferInput').value='';$('linkAnswerCode').value='';$('linkStatus').textContent=message;syncPC()
}
function closeEverything(){
 cancelPairing();for(const id of [...deviceSessions.keys()])disconnectDevice(id,true);closeLink('接続を終了しました')
}
$('quickPaste').onclick=async()=>{try{$('quickPhoneCode').value=await navigator.clipboard.readText()}catch{$('quickPhoneCode').focus();$('linkStatus').textContent='入力欄を長押ししてペーストしてください。'}};
$('quickJoin').onclick=()=>{
 if(deviceActionsLocked()||manualActive()||pairing||checkingDevices().length||devices.length>=P.MAX_DEVICES)return;
 if(!D.allowed(navigator))return $('linkStatus').textContent='Wi-Fiに接続してください。';
 try{
  const code=OfflineQuickLink.code($('quickPhoneCode').value);
  if(!confirm('このPCを登録します。同じWi-Fi・モバイルデータOFFを確認してください。接続情報交換にはPeerJS Cloudを使用します。'))return;
  const pending={handle:null};pairing=pending;$('linkStatus').textContent='PCを登録・認証中…';render();
  pending.handle=OfflineQuickLink.join(code,{
   onReady(dc,pc,saved){
    if(pairing!==pending){pending.handle?.close();return}pairing=null;
    try{
     const entry={id:randomDeviceID(),secret:saved,name:'PC '+(devices.length+1),platform:''},existing=devices.find(v=>v.secret===saved),d=existing||entry;
     devices=P.addDevice(devices,d);const stored=persistDevices();
     const old=deviceSessions.get(d.id);try{old?.handle?.close()}catch{}
     const session={state:'checking',handle:pending.handle,client:null,dc,jobs:[],pending:0,error:''};deviceSessions.set(d.id,session);
     $('quickPhoneCode').value='';$('quickPhoneSetup').open=false;$('linkStatus').textContent=stored?'登録完了・PCの情報を確認中…':'端末内に登録情報を保持できません。次回は再登録が必要です。';render();authenticateDevice(d,session,dc,false,saved);
    }catch(e){pending.handle?.close();$('linkStatus').textContent=e.message;render()}
   },
   onError(message){if(pairing===pending){pairing=null;$('linkStatus').textContent=message;render()}else{for(const [id,session] of deviceSessions)if(session.handle===pending.handle){loseDevice(id,message,session);break}}}
  });
 }catch(e){cancelPairing();$('linkStatus').textContent=e.message;render()}
};
$('reconnectPC').onclick=scanDevices;
$('quickPCShortcut').onclick=()=>{if(devices.length&&ready&&!manualActive())scanDevices()};
$('linkAnswer').onclick=async()=>{
 if(deviceActionsLocked()||pairing||checkingDevices().length||connectedDevices().length||linkSession||peerPC||pcChecked)return;
 if(!D.allowed(navigator))return $('linkStatus').textContent='同じWi-Fiに接続してください';
 if(!confirm('自分のPCと同じWi-Fiに接続し、モバイルデータ通信をオフにしましたか？ 接続コードは自分のPCのものだけを使ってください。'))return;
 linkCreating=true;syncPC();$('linkStatus').textContent='応答コードを準備中…';
 try{
  if(typeof OfflinePCLink==='undefined')throw Error('OFFLINEを最新版に更新してください');
  const session=await OfflinePCLink.answer($('linkOfferInput').value,(dc,pc)=>{
   linkChannel=dc;const transport=OfflinePCLink.client(dc);
   dc.addEventListener('open',()=>{if(linkChannel!==dc)return;clearTimeout(linkTimer);peerPC=P.createPeer(transport);$('linkSetup').hidden=true;$('linkOfferInput').value='';$('linkAnswerCode').value='';$('linkStatus').textContent='接続済み。PCの動画を確認中…';syncPC();render();loadPCJobs(true)});
   dc.addEventListener('close',()=>{if(linkChannel===dc)closeLink('PCとの接続が終了しました')});
   dc.addEventListener('error',()=>{if(linkChannel===dc)closeLink('通信エラー。再接続してください')});
   pc.addEventListener('connectionstatechange',()=>{if(['failed','closed'].includes(pc.connectionState)&&linkChannel===dc)closeLink('接続できません。同じWi-Fi・ローカルネットワーク許可を確認してください')});
  });
  if(!linkCreating){session.pc.close();return}linkSession=session;$('linkAnswerCode').value=session.code;$('linkReply').hidden=false;$('linkStatus').textContent='応答コードをPCに貼り付け、接続を確定してください。';linkTimer=setTimeout(()=>{if(!peerPC)closeLink('接続コードの有効時間が過ぎました。やり直してください。')},300000);
 }catch(e){closeLink(e.message)}finally{linkCreating=false;syncPC();render()}
};
$('linkCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('linkAnswerCode').value);$('linkStatus').textContent='コピーしました。PCの応答コード欄へ貼り付けてください。'}catch{$('linkAnswerCode').focus();$('linkAnswerCode').select();$('linkStatus').textContent='選択した応答コードをコピーしてください。'}};
$('linkDisconnect').onclick=()=>{if(!busy&&!peerBusy){if(activeDevice)disconnectDevice(activeDevice);else closeLink('接続を終了しました');render()}};$('pcCancelConnect').onclick=()=>{if(busy||peerBusy)return;cancelPairing();for(const d of checkingDevices())disconnectDevice(d.id,true);if(linkCreating||linkSession&&!peerPC)closeLink('接続確認を中止しました');$('linkStatus').textContent='接続確認を中止しました。';render()};$('pcCleanup').onchange=linkControls;
async function loadPCJobs(alreadyConfirmed=false){
 if(busy||mutating||peerBusy||pcTesting||!ready)return;
 if(!D.allowed(navigator))return $('linkStatus').textContent='同じWi-Fiに接続してください';
 if(!alreadyConfirmed&&!confirm('PCの取得済み動画の一覧を読み込みます。同じWi-Fi接続とモバイルデータ通信OFFを確認してください。'))return;
 peerBusy=true;render();try{const pc=activePC();const jobs=await pc.listAll(shortSignal(20000));pcJobs=jobs.filter(j=>j.status==='done');pcPending=jobs.filter(j=>['queued','running'].includes(j.status)).length;if(activeDevice&&deviceSessions.has(activeDevice)){const session=deviceSessions.get(activeDevice);session.jobs=pcJobs;session.pending=pcPending}pcJobSelection.clear();pcJobsPage=0;$('pcJobsPanel').hidden=false;renderPCJobs();$('linkStatus').textContent='接続済み。保存・同期でiPhoneへ取り込みます。'}catch(e){$('linkStatus').textContent=e.message}finally{peerBusy=false;renderPCJobs();render()}
}
$('pcLoadJobs').onclick=()=>loadPCJobs();
$('pcJobsSearch').oninput=()=>{pcJobsPage=0;renderPCJobs()};$('pcJobsPrev').onclick=()=>{pcJobsPage--;renderPCJobs()};$('pcJobsNext').onclick=()=>{pcJobsPage++;renderPCJobs()};
$('pcJobsAll').onclick=()=>{for(const j of pcJobRows())pcJobSelection.add(j.id);renderPCJobs()};$('pcJobsNone').onclick=()=>{pcJobSelection.clear();renderPCJobs()};
$('pcJobsImport').onclick=()=>{if(pcJobSelection.size)return run({remoteIds:[...pcJobSelection]})};
$('pcSync').onclick=$('pcSyncTop').onclick=()=>run({sync:true});
$('pcTest').onclick=async()=>{if(busy||mutating||pcTesting||peerBusy||linkCreating||pairing||checkingDevices().length||connectedDevices().length||linkSession)return;try{if(!D.allowed(navigator))throw Error('Wi-Fiに接続してください');if(!confirm('自分のPCと同じWi-Fiに接続し、モバイルデータ通信をオフにしましたか？'))return;const endpoint=$('pcEndpoint').value,token=$('pcToken').value,pc=P.create(endpoint,token);pcTesting=true;pcChecked=false;syncPC();$('pcTest').disabled=true;$('pcStatus').textContent='接続確認中';const v=await pc.health(shortSignal(10000));if(endpoint!==$('pcEndpoint').value||token!==$('pcToken').value)return;pcChecked=true;$('pcStatus').textContent='接続できました（'+(v.platform==='win32'?'Windows':v.platform==='darwin'?'Mac':v.platform)+'）';$('linkStatus').textContent='接続済み。保存・同期を押してください。'}catch(e){pcChecked=false;$('pcStatus').textContent=e.message}finally{pcTesting=false;syncPC();$('pcTest').disabled=busy||mutating||peerBusy||linkCreating;render()}};$('pcExport').onclick=()=>{if(busy||mutating)return;try{const data=P.exportRequest(queue.filter(x=>selected.has(x.id)&&!x.pcDevice));if(!data.jobs.length)return qNotice('PC取得用の登録を選択してください');const b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='offline-pc-jobs-'+Date.now()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);qNotice(data.jobs.length+'件の依頼を書き出しました。PC操作画面で読み込んでください。')}catch(e){qNotice(e.message)}};$('downloadAll').onclick=()=>run();$('stopDownloads').onclick=()=>ac?.abort();$('clearQueue').onclick=()=>removeEntries(queue.filter(x=>x.status==='done').map(x=>x.id));$('removeSelected').onclick=()=>removeEntries([...selected]);$('selectAll').onclick=()=>selectEntries(visibleRows().map(x=>x.id),true);$('selectNone').onclick=()=>selectEntries([...selected],false);$('previousPage').onclick=()=>{page--;render()};$('nextPage').onclick=()=>{page++;render()};$('queueSearch').oninput=()=>{page=0;render()};$('queueFilter').onchange=$('queueSort').onchange=$('queueVia').onchange=()=>{page=0;render()};$('queueTabs').onclick=e=>{const b=e.target.closest('[data-state]');if(!b)return;$('queueFilter').value=b.dataset.state;page=0;render()};$('urls').oninput=$('rights').onchange=$('sourceMode').onchange=inputSummary;$('pasteUrls').onclick=async()=>{try{if(!navigator.clipboard?.readText)throw Error('クリップボード非対応');const t=await navigator.clipboard.readText();if(!t.trim())throw Error('クリップボードが空です');$('urls').value=[$('urls').value.trim(),t.trim()].filter(Boolean).join('\n');inputSummary();$('urls').focus()}catch{qNotice('入力欄を長押しして「ペースト」を選択してください');$('urls').focus()}};for(const id of ['pcEndpoint','pcToken'])$(id).oninput=()=>{pcChecked=false;syncPC()};window.addEventListener('pagehide',()=>{ac?.abort();closeEverything()});window.addEventListener('offline',()=>{ac?.abort();closeEverything();render()});(navigator.connection||navigator.webkitConnection||navigator.mozConnection)?.addEventListener?.('change',()=>{if(!D.allowed(navigator)){ac?.abort();closeEverything();render()}});try{if(location.hash.startsWith('#add=')){const y=L.yt(decodeURIComponent(location.hash.slice(5)));if(y){$('urls').value=y.url;$('sourceMode').value='pc';history.replaceState(null,'',location.pathname+location.search)}}}catch{}render();(async()=>{try{db=await openDB();dir=await getDir();await load();ready=true;if(navigator.locks?.request)await navigator.locks.request(lockKey,{ifAvailable:true},l=>l?clearPending():undefined);render();await capacity();notice('保存する動画を選択し、Wi-Fi接続後に開始してください。');if(devices.length&&navigator.connection?.type==='wifi'&&!document.hidden)scanDevices()}catch(e){notice('保存領域を利用できません：'+e.message)}})();
})();
