(()=>{
 const button=document.getElementById('updateCheck'), status=document.getElementById('updateStatus');if(!button||!status)return;
 const say=s=>status.textContent=s, delay=ms=>new Promise(r=>setTimeout(r,ms));
 const workerVersion=()=>new Promise(resolve=>{const w=navigator.serviceWorker.controller;if(!w)return resolve(null);const channel=new MessageChannel(),t=setTimeout(()=>{channel.port1.close();resolve(null)},1000);channel.port1.onmessage=e=>{clearTimeout(t);channel.port1.close();resolve(e.data?.version||null)};try{w.postMessage('OFFLINE_VERSION',[channel.port2])}catch{clearTimeout(t);resolve(null)}});
 button.addEventListener('click',async()=>{button.disabled=true;try{
 if(!navigator.onLine)throw Error('Wi-Fiなどに接続してください。');if(!('serviceWorker'in navigator)||!('caches'in window))throw Error('このブラウザでは更新機能を利用できません。');
 say('公開バージョンを確認中…');const r=await fetch('./version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('公開バージョンを取得できません。公開設定を確認してください。');const latest=await r.json();if(!/^\d+\.\d+$/.test(latest.version)||!Array.isArray(latest.files)||latest.cache!=='offline-v'+latest.version)throw Error('更新情報が不正です。');
 const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});await reg.update();
 for(let i=0;i<150;i++){const active=await workerVersion();let n=0;if(await caches.has(latest.cache)){const c=await caches.open(latest.cache);const keys=new Set((await c.keys()).map(k=>k.url));n=latest.files.filter(f=>keys.has(new URL(f,location.href).href)).length}say('Ver.'+latest.version+' 保存済み '+n+'/'+latest.files.length+' ファイル');if(active===latest.version&&n===latest.files.length){say('Ver.'+latest.version+' 更新完了。');if(location.pathname.endsWith('/update.html'))location.replace('./');else if(!document.querySelector('header')?.textContent.includes('/ '+latest.version))location.reload();return}await delay(1000)}
 throw Error('更新完了を確認できませんでした。通信状態を確認して再試行してください。');
 }catch(err){say('更新確認：'+(err.message||err)+' 保存済みの記録は削除していません。')}finally{button.disabled=false}});
})();