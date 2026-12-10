(()=>{'use strict';
 const CURRENT='4.2.61', META='offline-release-control-v1', PTR=new URL('__offline_active__',location.href).href;
 const button=document.getElementById('updateCheck'),status=document.getElementById('updateStatus'),download=document.getElementById('updateDownload36');
 if(!button||!status||!download)return;
 const setup=document.body.dataset.setup36==='1', scope=new URL('./',location.href), path=f=>new URL(f,scope).href;
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const wifi=()=>navigator.onLine!==false&&conn?.type==='wifi', unknown=()=>!conn?.type||['unknown','other'].includes(conn.type);
 const later=document.getElementById('updateLater391'),autoButton=document.getElementById('updateAuto391');
 const prefKey='offline391-metadata-auto';
 // Only the small version notice is checked automatically. The full install retains its Wi-Fi gate.
 function readAutoPreference(store){try{return store.getItem(prefKey)!=='deny'}catch{return true}}
 let autoEnabled=true;try{autoEnabled=readAutoPreference(localStorage)}catch{}
 function autoOpt(){return autoEnabled}
 function updateAutoButton(){if(!autoButton)return;autoButton.hidden=setup;const target=button.parentNode;if(target&&autoButton.parentNode!==target)button.after(autoButton);autoButton.textContent='自動更新確認：'+(autoOpt()?'ON':'OFF');autoButton.setAttribute('aria-pressed',String(autoOpt()));autoButton.title='更新情報のみ自動確認。本体は確認後に手動でダウンロードします。'}
 function metadataAllowed(online,enabled,manual){return online!==false&&(manual||enabled)}
 function autoAllowed(){return metadataAllowed(navigator.onLine,autoOpt(),false);}
 function emergency(){return document.body.classList.contains('emergency33')||document.querySelector('#deskStage[data-zone="6"]')||(typeof page==='string'&&page!=='home');}
 function setAuto(){autoEnabled=!autoEnabled;try{localStorage.setItem(prefKey,autoEnabled?'allow':'deny')}catch{}updateAutoButton();window.dispatchEvent(new Event('offline-update-auto-change'));if(autoEnabled){lastCheck=0;check(false)}}
 autoButton?.addEventListener('click',setAuto);
 const validVersion=v=>typeof v==='string'&&/^\d+\.\d+(?:\.\d+)?$/.test(v), hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
 function cmp(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}
 function say(s){status.textContent=s}
 let available=null,busy=false,lastCheck=0,dismissedVersion='',repairNeeded=false,volatilePending=null;const pendingURL=new URL('__offline_pending__',scope).href,pendingKey='offline-update-pending:'+scope.href;
 async function active(){if(!('caches'in window))return null;const keys=await caches.keys();if(keys.includes(META)){try{const m=await caches.open(META),r=await m.match(PTR),v=await r?.json();if(v&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/.test(v.cache)&&keys.includes(v.cache))return v}catch{}}
  for(const k of keys.filter(k=>/^offline-v\d+\.\d+(?:\.\d+)?$/.test(k)).sort((a,b)=>cmp(b.slice(9),a.slice(9)))){const c=await caches.open(k);if(await c.match(path('index.html')))return {cache:k,version:k.slice(9)}}return null;}
 async function activeCache(){const a=await active();return a?caches.open(a.cache):null}
 // Readiness checks do not read or hash every large body. Exact file hashes are checked during installation.
 async function auditCache(c,version){
  const r=await c.match(path('version.json'));if(!r?.ok)return {ready:false,version,total:0,missing:['version.json']};
  const m=await r.json();validate(m,version);
  const keys=new Set((await c.keys()).map(q=>q.url));
  const missing=m.files.filter(f=>!keys.has(path(f)));
  return {ready:missing.length===0,version,total:m.files.length,missing};
 }
 async function diagnose(){try{if(!navigator.serviceWorker?.controller)return {ready:false,reason:'worker'};const a=await active();if(!a)return {ready:false,reason:'unsaved'};return await auditCache(await caches.open(a.cache),a.version)}catch{return {ready:false,reason:'invalid'}}}
 window.OFFLINE_UPDATE36={activeCache,diagnose,version:CURRENT};
 function showAvailable(installed='0.0',saved=true,manual=false){const show=!!available&&(manual||available.version!==dismissedVersion);download.hidden=!show;if(later)later.hidden=!show;if(show){download.textContent=repairNeeded?'保存を修復する':saved?'更新する':'オフライン保存する';say(repairNeeded?'Ver.'+available.version+' の保存が不完全です。保存済みデータを再利用して修復できます。':saved?'最新版 Ver.'+available.version+' があります。アップデートしますか？':'Ver.'+available.version+' をオフライン保存しますか？')}else say('')}
 later?.addEventListener('click',()=>{if(busy)return;dismissedVersion=available?.version||'';download.hidden=true;later.hidden=true;say('')});
 function authorize(){if(navigator.onLine===false){say('オフラインです。');return false}if(wifi())return 'wifi';if(!unknown()){say('Wi-Fiに接続してから操作してください。');return false}return confirm('Wi-Fiに接続し、iPhoneのモバイルデータ通信をオフにしましたか？\n確認した場合だけ通信します。')?'confirmed':false}
 function networkGuard(confirmed,metadata=false,manual=false){const ac=new AbortController();const allowed=()=>metadata?metadataAllowed(navigator.onLine,autoOpt(),manual)&&(manual||!document.hidden&&!emergency()):navigator.onLine!==false&&(wifi()||(unknown()&&confirmed));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);if(metadata){document.addEventListener('visibilitychange',changed);window.addEventListener('offline-update-auto-change',changed)}return {signal:ac.signal,abort(){ac.abort()},assert(){if(!allowed()||ac.signal.aborted)throw Error('通信が中断されたか、許可された接続ではありません。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed);if(metadata){document.removeEventListener('visibilitychange',changed);window.removeEventListener('offline-update-auto-change',changed)}}}}
 async function request(file,param,value,g){g.assert();const u=new URL(file,scope);u.searchParams.set(param,value);const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:g.signal,redirect:'error'});g.assert();if(!r.ok||r.status!==200)throw Error('取得できません：'+file);return r}
 async function check(manual=false){if(busy||(!manual&&(!autoAllowed()||document.hidden||emergency()||Date.now()-lastCheck<30000)))return;
  if(!metadataAllowed(navigator.onLine,autoOpt(),manual)){if(manual)say('オフラインです。');return}busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(false,true,manual);const timer=setTimeout(()=>g.abort(),manual?12000:6000);const waiting=manual?window.OFFLINE_WAIT?.start({kind:'download',title:'更新情報を確認',message:'最新バージョンを確認しています',network:true,cancel:()=>g.abort()}):null;
  try{const r=await request('latest.json','offline-notice',String(Date.now()),g);const raw=await r.text();if(raw.length>4096)throw Error('更新情報が大きすぎます');const latest=JSON.parse(raw);g.assert();if(!validVersion(latest.version)||!hashOk(latest.manifestHash))throw Error('更新情報が不正です');const a=await active();const installed=a?.version||(!setup?CURRENT:'0.0');let incomplete=false;if(a&&cmp(latest.version,installed)===0){try{incomplete=!(await auditCache(await caches.open(a.cache),a.version)).ready}catch{incomplete=true}}g.assert();repairNeeded=incomplete;available=cmp(latest.version,installed)>0||(!a&&cmp(latest.version,installed)>=0)||incomplete?latest:null;showAvailable(installed,!!a,manual);if(manual&&!available)say('Ver.'+installed+' が最新です。');waiting?.finish('success',available?'新しいバージョンがあります。':'最新版です。');}
  catch(e){if(manual){available=null;repairNeeded=false;download.hidden=true;if(later)later.hidden=true;say(e.message||'更新情報を確認できません。')}waiting?.finish('error',e.message||'確認できませんでした。');}
  finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;updateAutoButton()}
 }
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 function workerProtocol(w){return new Promise(resolve=>{if(!w)return resolve(false);const c=new MessageChannel(),t=setTimeout(()=>{c.port1.close();resolve(false)},500);c.port1.onmessage=e=>{clearTimeout(t);c.port1.close();resolve(e.data?.protocol===1)};try{w.postMessage('OFFLINE_UPDATE_PROTOCOL',[c.port2])}catch{clearTimeout(t);c.port1.close();resolve(false)}})}
 async function ensureWorker(g){g.assert();if(!navigator.serviceWorker||!window.isSecureContext)throw Error('HTTPSとサービスワーカーが必要です。');if(await workerProtocol(navigator.serviceWorker.controller))return;
  g.assert();const reg=await navigator.serviceWorker.register(path('sw.js'),{scope:scope.href,updateViaCache:'none'});g.assert();if(!await workerProtocol(navigator.serviceWorker.controller)){g.assert();await reg.update();for(let n=0;n<60;n++){g.assert();if(await workerProtocol(navigator.serviceWorker.controller))return;await new Promise(r=>setTimeout(r,250))}}if(!await workerProtocol(navigator.serviceWorker.controller))throw Error('更新システムの移行に失敗しました。');}
 function validate(m,v){if(m.version!==v||!Array.isArray(m.files)||m.files.length<5||m.files.length>500||new Set(m.files).size!==m.files.length||!m.files.includes('./')||!m.files.includes('./index.html')||!m.files.includes('./version.json')||!m.files.includes('./sw.js'))throw Error('更新ファイル一覧が不正です。');for(const f of m.files){if(f==='./'||f==='./version.json')continue;if(!/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(f)||!hashOk(m.sha256?.[f]))throw Error('更新ファイルの検証情報が不正です。')}}
 async function install(){if(busy||!available)return;if(navigator.locks?.request){try{await navigator.locks.request('offline-release-install:'+scope.href,{ifAvailable:true},lock=>lock?installLocked(true):say('別の画面で更新中です。'));}catch(e){say('更新を開始できません：'+e.message)}return}return installLocked(false)}
 async function runBounded(files,limit,work,stop){
  let cursor=0,failed=false;
  const worker=async()=>{while(!failed&&cursor<files.length){const f=files[cursor++];try{await work(f)}catch(e){if(!failed){failed=true;try{stop()}catch{}}throw e}}};
  const results=await Promise.allSettled(Array.from({length:Math.min(limit,files.length)},worker)),error=results.find(x=>x.status==='rejected');if(error)throw error.reason;
 }
// Unpublished stage records are isolated from the active release pointer.
 function safeStageName(name,version){return typeof name==='string'&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]{16}$/.test(name)&&name.startsWith('offline-release-v'+version+'-')}
 function resumeStage(record,next,previous,keys){return !!record&&record.version===next.version&&record.hash===next.manifestHash&&safeStageName(record.cache,next.version)&&record.cache!==previous?.cache&&record.cache!==previous?.previous&&keys.includes(record.cache)}
 async function pendingRead(shared){try{if(shared){const meta=await caches.open(META);return await (await meta.match(pendingURL))?.json()}return JSON.parse(sessionStorage.getItem(pendingKey)||'null')||volatilePending}catch{return shared?null:volatilePending}}
 async function pendingWrite(shared,value){if(shared){const meta=await caches.open(META);if(value)await meta.put(pendingURL,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));else await meta.delete(pendingURL)}else{volatilePending=value;try{if(value)sessionStorage.setItem(pendingKey,JSON.stringify(value));else sessionStorage.removeItem(pendingKey)}catch{}}}
 async function prepareStage(next,previous,shared){
  const record=await pendingRead(shared),keys=await caches.keys();
  if(resumeStage(record,next,previous,keys))return {cache:record.cache,resumed:true};
  // Never remove the active release, its rollback copy, or another tab's session-specific stage.
  if(record&&validVersion(record.version)&&safeStageName(record.cache,record.version)&&record.cache!==previous?.cache&&record.cache!==previous?.previous&&keys.includes(record.cache))await caches.delete(record.cache).catch(()=>{});
  const token=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
  const cache='offline-release-v'+next.version+'-'+token;await caches.open(cache);
  try{await pendingWrite(shared,{cache,version:next.version,hash:next.manifestHash})}catch{await caches.delete(cache).catch(()=>{});throw Error('再開情報を保存できません。端末の保存設定を確認してください。')}
  return {cache,resumed:false};
 }
 async function cachedVerified(c,f,expected){if(!c)return null;try{const r=await c.match(path(f));if(!r?.ok)return null;const bytes=await r.arrayBuffer();return await digest(bytes)===expected?{bytes,type:r.headers.get('Content-Type')||'application/octet-stream'}:null}catch{return null}}
 function retryable(e){return e?.name==='TimeoutError'||e?.name==='TypeError'||e?.status===408||e?.status===429||e?.status>=500&&e?.status<=599||e?.integrity===true}
 async function retryVerified(work,g,onRetry=()=>{},sleep=ms=>new Promise(r=>setTimeout(r,ms))){for(let i=0;i<3;i++){g.assert();try{return await work()}catch(e){g.assert();if(i===2||!retryable(e))throw e;onRetry(i+1);await sleep(500*2**i)}}}
 async function fileResponse(f,v,expected,g){
  const ac=new AbortController(),abort=()=>ac.abort(),timer=setTimeout(abort,90000);g.signal.addEventListener('abort',abort,{once:true});if(g.signal.aborted)abort();
  try{g.assert();const u=new URL(f,scope);u.searchParams.set('offline-install',v);const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:ac.signal,redirect:'error'});
   if(!r.ok||r.status!==200){const e=Error('取得できません：'+f+' (HTTP '+r.status+')');e.status=r.status;throw e}
   const bytes=await r.arrayBuffer();g.assert();if(await digest(bytes)!==expected){const e=Error('ファイルが一致しません：'+f);e.integrity=true;throw e}return {bytes,type:r.headers.get('Content-Type')||'application/octet-stream'};
  }catch(e){g.assert();if(ac.signal.aborted){const t=Error('取得がタイムアウトしました：'+f);t.name='TimeoutError';throw t}throw e}
  finally{clearTimeout(timer);g.signal.removeEventListener('abort',abort)}
 }
 async function installLocked(shared=false){if(busy||!available)return;const permission=authorize();if(!permission)return;busy=true;button.disabled=true;download.disabled=true;const g=networkGuard(permission==='confirmed');let stage=null,committed=false;const timer=setTimeout(()=>g.abort(),30*60*1000);if(later)later.disabled=true;
  const waiting=window.OFFLINE_WAIT?.start({kind:'update',title:'OFFLINEをアップデート',message:'更新システムを準備しています',network:true,cancel:()=>g.abort()});let transferred=0;
  try{await ensureWorker(g);waiting?.update({message:'更新ファイル一覧を検証しています'});const next=available,vr=await request('version.json','offline-install',next.version,g),raw=await vr.arrayBuffer();transferred+=raw.byteLength;waiting?.update({bytes:transferred});if(await digest(raw)!==next.manifestHash)throw Error('更新情報が変わりました。もう一度確認してください。');const m=JSON.parse(new TextDecoder().decode(raw));validate(m,next.version);const previous=await active(),prev=previous?await caches.open(previous.cache):null;const pending=await prepareStage(next,previous,shared);stage=pending.cache;const c=await caches.open(stage);let n=0,reused=0,resumed=0;waiting?.update({loaded:0,total:m.files.length-2,count:'0 / '+(m.files.length-2)+' ファイル',message:pending.resumed?'中断した更新を再開しています':'保存済みファイルを照合中'});
   await runBounded(m.files.filter(f=>f!=='./'&&f!=='./version.json'),3,async f=>{
    g.assert();waiting?.update({message:'照合中：'+f.slice(2)});
    let found=await cachedVerified(c,f,m.sha256[f]);g.assert();
    if(found)resumed++;
    else{
     found=await cachedVerified(prev,f,m.sha256[f]);g.assert();
     if(found)reused++;
     else{waiting?.update({message:'ダウンロード中：'+f.slice(2)});found=await retryVerified(()=>fileResponse(f,m.version,m.sha256[f],g),g,k=>waiting?.update({message:'再試行 '+k+'/2：'+f.slice(2)}));transferred+=found.bytes.byteLength}
     g.assert();await c.put(path(f),new Response(found.bytes,{headers:{'Content-Type':found.type}}));
    }
    say('更新データ保存中 '+(++n)+' / '+(m.files.length-2));
    waiting?.update({loaded:n,total:m.files.length-2,count:n+' / '+(m.files.length-2)+' ファイル',bytes:transferred,message:'保存済み：'+f.slice(2),meta:'再開 '+resumed+'件 / 旧版再利用 '+reused+'件'});
   },()=>g.abort());
   waiting?.update({message:'すべてのファイルを最終確認中',network:false});await c.put(path('./version.json'),new Response(raw,{headers:{'Content-Type':'application/json'}}));const index=await c.match(path('./index.html'));if(!index)throw Error('ホーム画面が保存されていません。');await c.put(path('./'),index);for(const f of m.files){if(!(await c.match(path(f)))?.ok)throw Error('保存不足：'+f)}g.assert();waiting?.update({message:'新バージョンを有効化中',cancel:null});const meta=await caches.open(META);g.assert();await meta.put(PTR,new Response(JSON.stringify({cache:stage,version:m.version,previous:previous?.cache||null}),{headers:{'Content-Type':'application/json'}}));committed=true;try{await pendingWrite(shared,null)}catch{}const obsolete=previous?.previous;if(navigator.locks?.request&&typeof obsolete==='string'&&/^offline-(?:release-)?v\d+\.\d+(?:\.\d+)?(?:-[a-f0-9]+)?$/.test(obsolete)&&obsolete!==stage&&obsolete!==previous.cache){try{const live=await active();if(live?.cache===stage)await caches.delete(obsolete)}catch{}}available=null;repairNeeded=false;say('更新完了');waiting?.finish('success','アップデート完了');try{sessionStorage.setItem('offline-wait-update-complete',m.version)}catch{}download.hidden=true;if(later)later.hidden=true;location.replace(path('./'));
  }catch(e){const paused=!!stage&&!committed;const detail=paused?'検証済みの途中データを保持しました。同じ更新を押すと再開します。':'以前のデータは維持しています。';say('更新中止：'+(e.message||e)+'。'+detail);waiting?.finish('error',detail);if(paused)download.textContent='更新を再開する'}
  finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;download.disabled=false;if(later)later.disabled=false}
 }
 button.addEventListener('click',()=>check(true));download.addEventListener('click',install);
 if(!setup){const auto=()=>{updateAutoButton();if(autoAllowed()&&!document.hidden&&!emergency())check(false)};window.addEventListener('online',auto);window.addEventListener('pageshow',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);window.setInterval(auto,600000);const home=document.getElementById('home');if(home&&typeof MutationObserver!=='undefined')new MutationObserver(auto).observe(home,{attributes:true,attributeFilter:['hidden']});auto();if(typeof refreshOffline==='function')refreshOffline();}
})();
