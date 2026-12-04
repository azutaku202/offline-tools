/* OFFLINE stable worker protocol 1. Do not change this file for normal releases.
   Installing the worker never downloads any application assets. */
const SCOPE=self.registration.scope;
const META='offline-release-control-v1';
const PTR=new URL('__offline_active__',SCOPE).href;
const url=f=>new URL(f,SCOPE).href;
const legacy=/^offline-v\d+\.\d+(?:\.\d+)?$/;
const released=/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/;
function cmp(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}
async function current(){
 const keys=await caches.keys();
 if(keys.includes(META)){try{const m=await caches.open(META),r=await m.match(PTR),v=await r?.json();if(v&&released.test(v.cache)&&keys.includes(v.cache))return v}catch{}}
 for(const k of keys.filter(k=>legacy.test(k)).sort((a,b)=>cmp(b.slice(9),a.slice(9)))){const c=await caches.open(k);if(await c.match(url('index.html')))return {cache:k,version:k.slice(9)}}
 return null;
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='OFFLINE_UPDATE_PROTOCOL')e.ports[0]?.postMessage({protocol:1});if(e.data==='OFFLINE_VERSION')e.waitUntil((async()=>{const a=await current();e.ports[0]?.postMessage(a?{version:a.version,cache:a.cache}:null)})());});
function sliceAudio(r,range){return (async()=>{const data=await r.arrayBuffer(),n=data.byteLength,m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':`bytes */${n}`}});let a=m[1]?Number(m[1]):Math.max(0,n-Number(m[2])),b=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;if(a>b||a>=n)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${n}`}});return new Response(data.slice(a,b+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${b}/${n}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}})})()}
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(SCOPE))return;
 const name=u.pathname.slice(new URL(SCOPE).pathname.length);
 // Network access for updates is only reached through explicit, separate request URLs.
 if((name==='latest.json'&&u.searchParams.has('offline-notice'))||(name==='install.html'&&q.mode==='navigate'&&u.searchParams.get('setup')==='1')||(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(name)&&/^\d+\.\d+(?:\.\d+)?$/.test(u.searchParams.get('offline-install')||''))){e.respondWith(fetch(q,{cache:'no-store'}));return;}
 e.respondWith((async()=>{
  const a=await current();if(a){
   // Legacy cached pages can reach the migration page without deleting their saved data.
   if(legacy.test(a.cache)&&name==='update.js')return new Response(`(()=>{const b=document.getElementById('updateCheck'),s=document.getElementById('updateStatus');if(!b||!s)return;s.textContent='更新データがあります';b.addEventListener('click',()=>{if(confirm('Wi-Fiに接続し、モバイルデータ通信をオフにしてから更新しますか？'))location.href='install.html?setup=1'})})();`,{headers:{'Content-Type':'application/javascript; charset=utf-8'}});
   const c=await caches.open(a.cache);const r=await c.match(q,{ignoreSearch:true});if(r){const range=q.headers.get('range');return range&&/\.mp3$/i.test(name)?sliceAudio(r,range):r;}}
  // Explicit online API calls are not app-update traffic.
  if(name.startsWith('api/match/'))return fetch(q);
  if(q.mode==='navigate')return new Response('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OFFLINE</title><p>OFFLINE の保存が完了していません。Wi-Fiに接続し、モバイルデータ通信をオフにしてから<a href="install.html?setup=1">手動更新ページ</a>を開いてください。</p></html>',{headers:{'Content-Type':'text/html; charset=utf-8'},status:503});
  return new Response('Not saved offline',{status:503});
 })());
});
