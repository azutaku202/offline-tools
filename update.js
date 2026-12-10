(()=>{'use strict';
 const CURRENT='4.2.65', META='offline-release-control-v1', PTR=new URL('__offline_active__',location.href).href;
 const button=document.getElementById('updateCheck'),status=document.getElementById('updateStatus'),download=document.getElementById('updateDownload36');
 if(!button||!status||!download)return;
 const setup=document.body.dataset.setup36==='1', scope=new URL('./',location.href), path=f=>new URL(f,scope).href;
 const repairMode=setup&&new URL(location.href).searchParams.get('repair')==='1';
 function canInstallRelease(latest,installed,hasActive,repair){const diff=cmp(latest,installed);return diff>0||diff===0&&(!hasActive||repair)}
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const wifi=()=>navigator.onLine!==false&&conn?.type==='wifi', unknown=()=>!conn?.type||['unknown','other'].includes(conn.type);
 const later=document.getElementById('updateLater391'),autoButton=document.getElementById('updateAuto391');
 const prefKey='offline391-metadata-auto';
 // Only the small version notice is checked automatically. The full install retains its Wi-Fi gate.
 function readAutoPreference(){try{return localStorage.getItem(prefKey)!=='deny'}catch{return true}}
 let autoEnabled=readAutoPreference();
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
 let available=null,busy=false,lastCheck=0,dismissedVersion='';
 async function active(){if(!('caches'in window))return null;const keys=await caches.keys();if(keys.includes(META)){try{const m=await caches.open(META),r=await m.match(PTR),v=await r?.json();if(v&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/.test(v.cache)&&keys.includes(v.cache))return v}catch{}}
  for(const k of keys.filter(k=>/^offline-v\d+\.\d+(?:\.\d+)?$/.test(k)).sort((a,b)=>cmp(b.slice(9),a.slice(9)))){const c=await caches.open(k);if(await c.match(path('index.html')))return {cache:k,version:k.slice(9)}}return null;}
 async function activeCache(){const a=await active();return a?caches.open(a.cache):null}
 window.OFFLINE_UPDATE36={activeCache};
 function showAvailable(installed='0.0',saved=true,manual=false){const show=!!available&&(manual||available.version!==dismissedVersion);download.hidden=!show;if(later)later.hidden=!show;if(show){download.textContent=saved?'更新する':'オフライン保存する';say(saved?'最新版 Ver.'+available.version+' があります。アップデートしますか？':'Ver.'+available.version+' をオフライン保存しますか？')}else say('')}
 later?.addEventListener('click',()=>{if(busy)return;dismissedVersion=available?.version||'';download.hidden=true;later.hidden=true;say('')});
 function authorize(){if(navigator.onLine===false){say('オフラインです。');return false}if(wifi())return 'wifi';if(!unknown()){say('Wi-Fiに接続してから操作してください。');return false}return confirm('Wi-Fiに接続し、iPhoneのモバイルデータ通信をオフにしましたか？\n確認した場合だけ通信します。')?'confirmed':false}
 function networkGuard(confirmed,metadata=false,manual=false){const ac=new AbortController();const allowed=()=>metadata?metadataAllowed(navigator.onLine,autoOpt(),manual)&&(manual||!document.hidden&&!emergency()):navigator.onLine!==false&&(wifi()||(unknown()&&confirmed));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);if(metadata){document.addEventListener('visibilitychange',changed);window.addEventListener('offline-update-auto-change',changed)}return {signal:ac.signal,abort(){ac.abort()},assert(){if(!allowed()||ac.signal.aborted)throw Error('通信が中断されたか、許可された接続ではありません。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed);if(metadata){document.removeEventListener('visibilitychange',changed);window.removeEventListener('offline-update-auto-change',changed)}}}}
 async function request(file,param,value,g){g.assert();const u=new URL(file,scope);u.searchParams.set(param,value);const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:g.signal,redirect:'error'});g.assert();if(!r.ok||r.status!==200)throw Error('取得できません：'+file);return r}
 async function check(manual=false){if(busy||(!manual&&(!autoAllowed()||document.hidden||emergency()||Date.now()-lastCheck<30000)))return;
  if(!metadataAllowed(navigator.onLine,autoOpt(),manual)){if(manual)say('オフラインです。');return}busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(false,true,manual);const timer=setTimeout(()=>g.abort(),manual?12000:6000);const waiting=manual?window.OFFLINE_WAIT?.start({kind:'download',title:'更新情報を確認',message:'最新バージョンを確認しています',network:true,cancel:()=>g.abort()}):null;
  try{const r=await request('latest.json','offline-notice',String(Date.now()),g);const raw=await r.text();if(raw.length>4096)throw Error('更新情報が大きすぎます');const latest=JSON.parse(raw);g.assert();if(!validVersion(latest.version)||!hashOk(latest.manifestHash))throw Error('更新情報が不正です');const a=await active();const installed=a?.version||(!setup?CURRENT:'0.0');available=canInstallRelease(latest.version,installed,!!a,repairMode&&manual)?latest:null;showAvailable(installed,!!a,manual);if(available&&repairMode){download.textContent='保存ファイルを照合して復旧';say('Ver.'+available.version+' の正常なファイルを再利用し、不足・破損分を取得します。個人記録は削除しません。')}if(available&&!repairMode&&navigator.locks?.request&&(await caches.keys()).includes(stageName(available.version,available.manifestHash,true,''))){if(!download.hidden){download.textContent='更新を再開する';say('中断した更新があります。保存済みのファイルを検証し、続きから更新できます。')}}if(manual&&!available)say('更新データはありません。');waiting?.finish('success',available?'新しいバージョンがあります。':'最新版です。');}
  catch(e){if(manual)say(e.message||'更新情報を確認できません。');waiting?.finish('error',e.message||'確認できませんでした。');}
  finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;updateAutoButton()}
 }
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 function workerProtocol(w){return new Promise(resolve=>{if(!w)return resolve(false);const c=new MessageChannel(),t=setTimeout(()=>{c.port1.close();resolve(false)},500);c.port1.onmessage=e=>{clearTimeout(t);c.port1.close();resolve(e.data?.protocol===1)};try{w.postMessage('OFFLINE_UPDATE_PROTOCOL',[c.port2])}catch{clearTimeout(t);c.port1.close();resolve(false)}})}
 async function ensureWorker(g){g.assert();if(!navigator.serviceWorker||!window.isSecureContext)throw Error('HTTPSとサービスワーカーが必要です。');if(await workerProtocol(navigator.serviceWorker.controller))return;
  g.assert();const reg=await navigator.serviceWorker.register(path('sw.js'),{scope:scope.href,updateViaCache:'none'});g.assert();if(!await workerProtocol(navigator.serviceWorker.controller)){g.assert();await reg.update();for(let n=0;n<60;n++){g.assert();if(await workerProtocol(navigator.serviceWorker.controller))return;await new Promise(r=>setTimeout(r,250))}}if(!await workerProtocol(navigator.serviceWorker.controller))throw Error('更新システムの移行に失敗しました。');}
 function validate(m,v){if(m.version!==v||!Array.isArray(m.files)||m.files.length<5||m.files.length>500||new Set(m.files).size!==m.files.length||!m.files.includes('./')||!m.files.includes('./index.html')||!m.files.includes('./version.json')||!m.files.includes('./sw.js'))throw Error('更新ファイル一覧が不正です。');for(const f of m.files){if(f==='./'||f==='./version.json')continue;if(!/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(f)||!hashOk(m.sha256?.[f]))throw Error('更新ファイルの検証情報が不正です。')}}
 async function install(){if(busy||!available)return;if(navigator.locks?.request){try{await navigator.locks.request('offline-release-install:'+scope.href,{ifAvailable:true},lock=>lock?installLocked(!repairMode):say('別の画面で更新中です。'));}catch(e){say('更新を開始できません：'+e.message)}return}return installLocked(false)}
// BEGIN UPDATE SUPPORT 461
function stageName(v,hash,locked,token){return 'offline-release-v'+v+'-'+(locked?hash:token)}
async function runBounded(files,limit,work,stop){
 let cursor=0,failed=false,firstError;
 const worker=async()=>{while(!failed&&cursor<files.length){const f=files[cursor++];try{await work(f)}catch(e){if(!failed){failed=true;firstError=e;try{stop()}catch{}}return}}};
 await Promise.all(Array.from({length:Math.min(limit,files.length)},worker));
 if(failed)throw firstError;
}
async function retryDownload(attempt,guard,wait,onRetry){
 let last;
 for(let n=1;n<=3;n++){guard();try{return await attempt()}catch(e){last=e;guard();if(n===3)break;onRetry?.(n+1,e);await wait(n===1?700:1600)}}
 throw last;
}
async function checkedCache(cache,key,expected,digest){
 if(!cache)return null;
 try{const response=await cache.match(key);if(!response?.ok)return null;const bytes=await response.arrayBuffer();if(await digest(bytes)!==expected)return null;return {bytes,type:response.headers.get('Content-Type')||'application/octet-stream'}}catch{return null}
}
// END UPDATE SUPPORT 461
 async function downloadFile(file,param,value,g,expected,onBytes,onRetry){
  return retryDownload(async()=>{
   g.assert();const ac=new AbortController();let timer=0,timedOut=false;
   const abort=()=>ac.abort(),arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{timedOut=true;ac.abort()},60000)};
   g.signal.addEventListener('abort',abort,{once:true});if(g.signal.aborted)abort();arm();
   try{
    const r=await request(file,param,value,{signal:ac.signal,assert(){g.assert();if(ac.signal.aborted)throw Error('通信が停止しました：'+file)}});
    let bytes;
    if(r.body&&typeof TransformStream==='function'&&typeof r.body.pipeThrough==='function'){
     const stream=r.body.pipeThrough(new TransformStream({transform(chunk,controller){arm();controller.enqueue(chunk)}}));
     bytes=await new Response(stream).arrayBuffer();
    }else bytes=await r.arrayBuffer();
    g.assert();onBytes?.(bytes.byteLength);
    if(await digest(bytes)!==expected)throw Error('ファイルが一致しません：'+file);
    return {bytes,type:r.headers.get('Content-Type')||'application/octet-stream'};
   }catch(e){g.assert();if(timedOut)throw Error('60秒間通信が進みませんでした：'+file);throw e}
   finally{clearTimeout(timer);g.signal.removeEventListener('abort',abort)}
  },()=>g.assert(),ms=>new Promise(resolve=>setTimeout(resolve,ms)),onRetry)
 }
 async function prunePending(keep,previous){
  for(const name of await caches.keys())if(/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]{64}$/.test(name)&&name!==keep&&name!==previous?.cache&&name!==previous?.previous){try{await caches.delete(name)}catch{}}
 }
 async function installLocked(resumable){if(busy||!available)return;const permission=authorize();if(!permission)return;busy=true;button.disabled=true;download.disabled=true;const g=networkGuard(permission==='confirmed');let stage=null,committed=false,verified=0;if(later)later.disabled=true;
  const waiting=window.OFFLINE_WAIT?.start({kind:'update',title:'OFFLINEをアップデート',message:'更新システムを準備しています',network:true,cancel:()=>g.abort()});let transferred=0,resumed=0,reused=0,fetched=0;
  const addBytes=n=>{transferred+=n;waiting?.update({bytes:transferred})};
  const retryNote=f=>(n)=>{say('通信を再試行中（'+n+'/3）：'+f);waiting?.update({message:'再試行 '+n+'/3：'+f})};
  try{await ensureWorker(g);waiting?.update({message:'更新ファイル一覧を検証しています'});const next=available;
   const {bytes:raw}=await downloadFile('version.json','offline-install',next.version,g,next.manifestHash,addBytes,retryNote('更新情報'));
   const m=JSON.parse(new TextDecoder().decode(raw));validate(m,next.version);
   const previous=await active(),prev=previous?await caches.open(previous.cache):null;
   const token=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
   stage=stageName(m.version,next.manifestHash,resumable,token);
   if(stage===previous?.cache||stage===previous?.previous){resumable=false;stage=stageName(m.version,next.manifestHash,false,token);if(stage===previous?.cache||stage===previous?.previous){stage=null;throw Error('保存領域の識別子が重複しました。');}}
   if(resumable&&previous)await prunePending(stage,previous);
   g.assert();const c=await caches.open(stage),files=m.files.filter(f=>f!=='./'&&f!=='./version.json'),total=files.length;
   const progress=()=>{const details='再開 '+resumed+'・再利用 '+reused+'・新規 '+fetched;say('更新データ保存中 '+verified+' / '+total+'（'+details+'）');waiting?.update({loaded:verified,total,count:verified+' / '+total+' ファイル',meta:details+' / ファイル数基準'})};
   progress();
   await runBounded(files,3,async f=>{
    g.assert();const key=path(f),expected=m.sha256[f];waiting?.update({message:'保存済みファイルを照合中：'+f.slice(2)});
    let item=await checkedCache(c,key,expected,digest);g.assert();
    if(item){resumed++;verified++;progress();return}
    item=await checkedCache(prev,key,expected,digest);g.assert();
    const fromCache=!!item;
    if(!item){waiting?.update({message:'ダウンロード中：'+f.slice(2)});item=await downloadFile(f,'offline-install',m.version,g,expected,addBytes,retryNote(f.slice(2)))}
    g.assert();await c.put(key,new Response(item.bytes,{headers:{'Content-Type':item.type}}));
    if(fromCache)reused++;else fetched++;
    verified++;progress();waiting?.update({message:'保存済み：'+f.slice(2)});
   },()=>g.abort());
   waiting?.update({message:'すべてのファイルを最終確認中',network:false});await c.put(path('./version.json'),new Response(raw,{headers:{'Content-Type':'application/json'}}));const index=await c.match(path('./index.html'));if(!index)throw Error('ホーム画面が保存されていません。');await c.put(path('./'),index);for(const f of m.files){if(!(await c.match(path(f)))?.ok)throw Error('保存不足：'+f)}g.assert();waiting?.update({message:'新バージョンを有効化中',cancel:null});const meta=await caches.open(META);g.assert();await meta.put(PTR,new Response(JSON.stringify({cache:stage,version:m.version,previous:previous?.cache||null}),{headers:{'Content-Type':'application/json'}}));committed=true;if(resumable){try{const live=await active();if(live?.cache===stage)await prunePending(stage,previous)}catch{}}const obsolete=previous?.previous;if(navigator.locks?.request&&typeof obsolete==='string'&&/^offline-(?:release-)?v\d+\.\d+(?:\.\d+)?(?:-[a-f0-9]+)?$/.test(obsolete)&&obsolete!==stage&&obsolete!==previous.cache){try{const live=await active();if(live?.cache===stage)await caches.delete(obsolete)}catch{}}available=null;say('更新完了');waiting?.finish('success','アップデート完了');try{sessionStorage.setItem('offline-wait-update-complete',m.version)}catch{}download.hidden=true;if(later)later.hidden=true;location.replace(path('./'));
  }catch(e){const saved=resumable&&stage&&!committed;const detail=e.name==='QuotaExceededError'?'端末の空き容量が不足しています。':(e.message||String(e));const message='更新中止：'+detail+'。以前のデータは維持しています。'+(saved?' 次回は検証済みの保存データから再開できます。':'');say(message);if(stage&&!committed&&!saved)await caches.delete(stage).catch(()=>{});if(saved)download.textContent='更新を再開する';waiting?.finish('error',message)}
  finally{g.close();busy=false;button.disabled=false;download.disabled=false;if(later)later.disabled=false}
 }
 button.addEventListener('click',()=>check(true));download.addEventListener('click',install);
 if(!setup){const auto=()=>{updateAutoButton();if(autoAllowed()&&!document.hidden&&!emergency())check(false)};window.addEventListener('online',auto);window.addEventListener('pageshow',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);window.setInterval(auto,600000);const home=document.getElementById('home');if(home&&typeof MutationObserver!=='undefined')new MutationObserver(auto).observe(home,{attributes:true,attributeFilter:['hidden']});auto();if(typeof refreshOffline==='function')refreshOffline();}
})();
