(()=>{'use strict';
 const CURRENT='3.9.4', META='offline-release-control-v1', PTR=new URL('__offline_active__',location.href).href;
 const button=document.getElementById('updateCheck'),status=document.getElementById('updateStatus'),download=document.getElementById('updateDownload36');
 if(!button||!status||!download)return;
 const setup=document.body.dataset.setup36==='1', scope=new URL('./',location.href), path=f=>new URL(f,scope).href;
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const wifi=()=>navigator.onLine!==false&&conn?.type==='wifi', unknown=()=>!conn?.type||['unknown','other'].includes(conn.type);
 const later=document.getElementById('updateLater391'),autoButton=document.getElementById('updateAuto391');
 const prefKey='offline391-metadata-auto';
 function autoOpt(){try{return localStorage.getItem(prefKey)==='allow'}catch{return false}}
 function updateAutoButton(){if(!autoButton)return;autoButton.hidden=!unknown()||setup;const notice=document.getElementById('updateNotice36');if(autoOpt()){if(autoButton.previousElementSibling!==button)button.after(autoButton)}else if(notice&&autoButton.parentNode!==notice)notice.append(autoButton);autoButton.textContent=autoOpt()?'自動確認の設定：ON':'自動確認の通信設定';}
 function autoAllowed(){return navigator.onLine!==false&&(wifi()||(unknown()&&autoOpt()));}
 function emergency(){return document.body.classList.contains('emergency33')||document.querySelector('#deskStage[data-zone="6"]')||(typeof page==='string'&&page!=='home');}
 function setAuto(){if(autoOpt()){try{localStorage.removeItem(prefKey)}catch{}updateAutoButton();return}if(!confirm('iPhoneではWi-Fiとモバイル通信をアプリで確実に区別できません。自動確認は小さな更新情報だけを取得します。通信量を使いたくない場合はiPhoneのモバイルデータ通信をオフにしてください。自動確認を有効にしますか？'))return;try{localStorage.setItem(prefKey,'allow')}catch{say('設定を保存できません。手動で確認してください。');return}updateAutoButton();lastCheck=0;check(false)}
 autoButton?.addEventListener('click',setAuto);
 const validVersion=v=>typeof v==='string'&&/^\d+\.\d+(?:\.\d+)?$/.test(v), hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
 function cmp(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}
 function say(s){status.textContent=s}
 let available=null,busy=false,lastCheck=0;
 async function active(){if(!('caches'in window))return null;const keys=await caches.keys();if(keys.includes(META)){try{const m=await caches.open(META),r=await m.match(PTR),v=await r?.json();if(v&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/.test(v.cache)&&keys.includes(v.cache))return v}catch{}}
  for(const k of keys.filter(k=>/^offline-v\d+\.\d+(?:\.\d+)?$/.test(k)).sort((a,b)=>cmp(b.slice(9),a.slice(9)))){const c=await caches.open(k);if(await c.match(path('index.html')))return {cache:k,version:k.slice(9)}}return null;}
 async function activeCache(){const a=await active();return a?caches.open(a.cache):null}
 window.OFFLINE_UPDATE36={activeCache};
 function showAvailable(installed='0.0',saved=true){download.hidden=!available;if(later)later.hidden=!available;if(available){download.textContent=saved?'更新する':'オフライン保存する';say(saved?'最新版 Ver.'+available.version+' があります。アップデートしますか？':'Ver.'+available.version+' をオフライン保存しますか？')}else say('')}
 later?.addEventListener('click',()=>{if(busy)return;download.hidden=true;later.hidden=true;say('')});
 function authorize(){if(navigator.onLine===false){say('オフラインです。');return false}if(wifi())return 'wifi';if(!unknown()){say('Wi-Fiに接続してから操作してください。');return false}return confirm('Wi-Fiに接続し、iPhoneのモバイルデータ通信をオフにしましたか？\n確認した場合だけ通信します。')?'confirmed':false}
 function networkGuard(confirmed,metadata=false){const ac=new AbortController();const allowed=()=>navigator.onLine!==false&&(wifi()||(unknown()&&(confirmed||metadata&&autoOpt())));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);return {signal:ac.signal,abort(){ac.abort()},assert(){if(!allowed()||ac.signal.aborted)throw Error('通信が中断されたか、許可された接続ではありません。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed)}}}
 async function request(file,param,value,g){g.assert();const u=new URL(file,scope);u.searchParams.set(param,value);const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:g.signal,redirect:'error'});g.assert();if(!r.ok||r.status!==200)throw Error('取得できません：'+file);return r}
 async function check(manual=false){if(busy||(!manual&&(!autoAllowed()||document.hidden||emergency()||Date.now()-lastCheck<5000)))return;
  const permission=manual?authorize():'auto';if(!permission)return;busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(permission==='confirmed',!manual);const timer=setTimeout(()=>g.abort(),12000);
  try{const r=await request('latest.json','offline-notice',String(Date.now()),g);const latest=await r.json();g.assert();if(!validVersion(latest.version)||!hashOk(latest.manifestHash))throw Error('更新情報が不正です');const a=await active();const installed=a?.version||(!setup?CURRENT:'0.0');available=cmp(latest.version,installed)>0||(!a&&cmp(latest.version,installed)>=0)?latest:null;showAvailable(installed,!!a);if(manual&&!available)say('更新データはありません。');}
  catch(e){if(manual)say(e.message||'更新情報を確認できません。');}
  finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;updateAutoButton()}
 }
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 function workerProtocol(w){return new Promise(resolve=>{if(!w)return resolve(false);const c=new MessageChannel(),t=setTimeout(()=>{c.port1.close();resolve(false)},500);c.port1.onmessage=e=>{clearTimeout(t);c.port1.close();resolve(e.data?.protocol===1)};try{w.postMessage('OFFLINE_UPDATE_PROTOCOL',[c.port2])}catch{clearTimeout(t);c.port1.close();resolve(false)}})}
 async function ensureWorker(g){g.assert();if(!navigator.serviceWorker||!window.isSecureContext)throw Error('HTTPSとサービスワーカーが必要です。');if(await workerProtocol(navigator.serviceWorker.controller))return;
  g.assert();const reg=await navigator.serviceWorker.register(path('sw.js'),{scope:scope.href,updateViaCache:'none'});g.assert();if(!await workerProtocol(navigator.serviceWorker.controller)){g.assert();await reg.update();for(let n=0;n<60;n++){g.assert();if(await workerProtocol(navigator.serviceWorker.controller))return;await new Promise(r=>setTimeout(r,250))}}if(!await workerProtocol(navigator.serviceWorker.controller))throw Error('更新システムの移行に失敗しました。');}
 function validate(m,v){if(m.version!==v||!Array.isArray(m.files)||m.files.length<5||m.files.length>500||new Set(m.files).size!==m.files.length||!m.files.includes('./')||!m.files.includes('./index.html')||!m.files.includes('./version.json')||!m.files.includes('./sw.js'))throw Error('更新ファイル一覧が不正です。');for(const f of m.files){if(f==='./'||f==='./version.json')continue;if(!/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(f)||!hashOk(m.sha256?.[f]))throw Error('更新ファイルの検証情報が不正です。')}}
 async function install(){if(busy||!available)return;const permission=authorize();if(!permission)return;busy=true;button.disabled=true;download.disabled=true;const g=networkGuard(permission==='confirmed');let stage=null,committed=false;const timer=setTimeout(()=>g.abort(),10*60*1000);if(later)later.disabled=true;
  try{await ensureWorker(g);const next=available,vr=await request('version.json','offline-install',next.version,g),raw=await vr.arrayBuffer();if(await digest(raw)!==next.manifestHash)throw Error('更新情報が変わりました。もう一度確認してください。');const m=JSON.parse(new TextDecoder().decode(raw));validate(m,next.version);const prev=await activeCache();const token=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');stage='offline-release-v'+m.version+'-'+token;const c=await caches.open(stage);let n=0;
   for(const f of m.files){g.assert();if(f==='./'||f==='./version.json')continue;let r=prev?await prev.match(path(f)):null,bytes=r?.ok?await r.arrayBuffer():null;if(!bytes||await digest(bytes)!==m.sha256[f]){r=await request(f,'offline-install',m.version,g);bytes=await r.arrayBuffer();if(await digest(bytes)!==m.sha256[f])throw Error('ファイルが一致しません：'+f)}await c.put(path(f),new Response(bytes,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));say('更新データ保存中 '+(++n)+' / '+(m.files.length-2));}
   await c.put(path('./version.json'),new Response(raw,{headers:{'Content-Type':'application/json'}}));const index=await c.match(path('./index.html'));if(!index)throw Error('ホーム画面が保存されていません。');await c.put(path('./'),index);for(const f of m.files){if(!(await c.match(path(f)))?.ok)throw Error('保存不足：'+f)}g.assert();const meta=await caches.open(META);await meta.put(PTR,new Response(JSON.stringify({cache:stage,version:m.version}),{headers:{'Content-Type':'application/json'}}));committed=true;available=null;say('更新完了');download.hidden=true;if(later)later.hidden=true;location.replace(path('./'));
  }catch(e){say('更新中止：'+(e.message||e)+'。以前のデータは維持しています。');if(stage&&!committed)await caches.delete(stage).catch(()=>{})}
  finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;download.disabled=false;if(later)later.disabled=false}
 }
 button.addEventListener('click',()=>check(true));download.addEventListener('click',install);
 if(!setup){const auto=()=>{updateAutoButton();if(autoAllowed()&&!document.hidden&&!emergency())check(false)};window.addEventListener('online',auto);window.addEventListener('pageshow',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);auto();if(typeof refreshOffline==='function')refreshOffline();}
})();
