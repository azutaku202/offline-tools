(()=>{'use strict';
 const CURRENT='3.6', META='offline-release-control-v1', PTR=new URL('__offline_active__',location.href).href;
 const button=document.getElementById('updateCheck'),status=document.getElementById('updateStatus'),download=document.getElementById('updateDownload36');
 if(!button||!status||!download)return;
 const setup=document.body.dataset.setup36==='1', scope=new URL('./',location.href), path=f=>new URL(f,scope).href;
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const wifi=()=>navigator.onLine!==false&&conn?.type==='wifi', unknown=()=>!conn?.type||['unknown','other'].includes(conn.type);
 const validVersion=v=>typeof v==='string'&&/^\d+\.\d+(?:\.\d+)?$/.test(v), hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
 function cmp(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}
 function say(s){status.textContent=s}
 let available=null,busy=false,lastCheck=0;
 async function active(){if(!('caches'in window))return null;const keys=await caches.keys();if(keys.includes(META)){try{const m=await caches.open(META),r=await m.match(PTR),v=await r?.json();if(v&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/.test(v.cache)&&keys.includes(v.cache))return v}catch{}}
  for(const k of keys.filter(k=>/^offline-v\d+\.\d+(?:\.\d+)?$/.test(k)).sort((a,b)=>cmp(b.slice(9),a.slice(9)))){const c=await caches.open(k);if(await c.match(path('index.html')))return {cache:k,version:k.slice(9)}}return null;}
 async function activeCache(){const a=await active();return a?caches.open(a.cache):null}
 window.OFFLINE_UPDATE36={activeCache};
 function showAvailable(){download.hidden=!available;if(available)say('更新データがあります');else say('')}
 function authorize(){if(navigator.onLine===false){say('オフラインです。');return false}if(wifi())return 'wifi';if(!unknown()){say('Wi-Fiに接続してから操作してください。');return false}return confirm('Wi-Fiに接続し、iPhoneのモバイルデータ通信をオフにしましたか？\n確認した場合だけ通信します。')?'confirmed':false}
 function networkGuard(confirmed){const ac=new AbortController();const allowed=()=>navigator.onLine!==false&&(wifi()||(confirmed&&unknown()));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);return {signal:ac.signal,assert(){if(!allowed()||ac.signal.aborted)throw Error('Wi-Fi接続を確認できないため中止しました。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed)}}}
 async function request(file,param,value,g){g.assert();const u=new URL(file,scope);u.searchParams.set(param,value);const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:g.signal,redirect:'error'});g.assert();if(!r.ok||r.status!==200)throw Error('取得できません：'+file);return r}
 async function check(manual=false){if(busy||(!manual&&(!wifi()||document.hidden||Date.now()-lastCheck<15*60*1000)))return;
  const permission=manual?authorize():'wifi';if(!permission)return;busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(permission==='confirmed');
  try{const r=await request('latest.json','offline-notice',String(Date.now()),g);const latest=await r.json();g.assert();if(!validVersion(latest.version)||!hashOk(latest.manifestHash))throw Error('更新情報が不正です');const a=await active();const installed=a?.version||(!setup?CURRENT:'0.0');available=cmp(latest.version,installed)>0||!a?latest:null;showAvailable();if(manual&&!available)say('更新データはありません。');}
  catch(e){if(manual)say(e.message||'更新情報を確認できません。');}
  finally{g.close();busy=false;button.disabled=false}
 }
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 function workerProtocol(w){return new Promise(resolve=>{if(!w)return resolve(false);const c=new MessageChannel(),t=setTimeout(()=>{c.port1.close();resolve(false)},500);c.port1.onmessage=e=>{clearTimeout(t);c.port1.close();resolve(e.data?.protocol===1)};try{w.postMessage('OFFLINE_UPDATE_PROTOCOL',[c.port2])}catch{clearTimeout(t);c.port1.close();resolve(false)}})}
 async function ensureWorker(g){g.assert();if(!navigator.serviceWorker||!window.isSecureContext)throw Error('HTTPSとサービスワーカーが必要です。');if(await workerProtocol(navigator.serviceWorker.controller))return;
  g.assert();const reg=await navigator.serviceWorker.register(path('sw.js'),{scope:scope.href,updateViaCache:'none'});g.assert();if(!await workerProtocol(navigator.serviceWorker.controller)){g.assert();await reg.update();for(let n=0;n<60;n++){g.assert();if(await workerProtocol(navigator.serviceWorker.controller))return;await new Promise(r=>setTimeout(r,250))}}if(!await workerProtocol(navigator.serviceWorker.controller))throw Error('更新システムの移行に失敗しました。');}
 function validate(m,v){if(m.version!==v||!Array.isArray(m.files)||m.files.length<5||m.files.length>500||new Set(m.files).size!==m.files.length||!m.files.includes('./')||!m.files.includes('./index.html')||!m.files.includes('./version.json')||!m.files.includes('./sw.js'))throw Error('更新ファイル一覧が不正です。');for(const f of m.files){if(f==='./'||f==='./version.json')continue;if(!/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(f)||!hashOk(m.sha256?.[f]))throw Error('更新ファイルの検証情報が不正です。')}}
 async function install(){if(busy||!available)return;const permission=authorize();if(!permission)return;busy=true;button.disabled=true;download.disabled=true;const g=networkGuard(permission==='confirmed');let stage=null,committed=false;
  try{await ensureWorker(g);const next=available,vr=await request('version.json','offline-install',next.version,g),raw=await vr.arrayBuffer();if(await digest(raw)!==next.manifestHash)throw Error('更新情報が変わりました。もう一度確認してください。');const m=JSON.parse(new TextDecoder().decode(raw));validate(m,next.version);const prev=await activeCache();const token=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');stage='offline-release-v'+m.version+'-'+token;const c=await caches.open(stage);let n=0;
   for(const f of m.files){g.assert();if(f==='./'||f==='./version.json')continue;let r=prev?await prev.match(path(f)):null,bytes=r?.ok?await r.arrayBuffer():null;if(!bytes||await digest(bytes)!==m.sha256[f]){r=await request(f,'offline-install',m.version,g);bytes=await r.arrayBuffer();if(await digest(bytes)!==m.sha256[f])throw Error('ファイルが一致しません：'+f)}await c.put(path(f),new Response(bytes,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));say('更新データ保存中 '+(++n)+' / '+(m.files.length-2));}
   await c.put(path('./version.json'),new Response(raw,{headers:{'Content-Type':'application/json'}}));const index=await c.match(path('./index.html'));if(!index)throw Error('ホーム画面が保存されていません。');await c.put(path('./'),index);for(const f of m.files){if(!(await c.match(path(f)))?.ok)throw Error('保存不足：'+f)}g.assert();const meta=await caches.open(META);await meta.put(PTR,new Response(JSON.stringify({cache:stage,version:m.version}),{headers:{'Content-Type':'application/json'}}));committed=true;available=null;say('更新完了');download.hidden=true;location.replace(path('./'));
  }catch(e){say('更新中止：'+(e.message||e)+'。以前のデータは維持しています。');if(stage&&!committed)await caches.delete(stage).catch(()=>{})}
  finally{g.close();busy=false;button.disabled=false;download.disabled=false}
 }
 button.addEventListener('click',()=>check(true));download.addEventListener('click',install);
 if(!setup){const auto=()=>{if(wifi()&&!document.hidden&&!document.body.classList?.contains('emergency33'))check(false)};window.addEventListener('online',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);setInterval(auto,15*60*1000);auto();if(typeof refreshOffline==='function')refreshOffline();}
})();
