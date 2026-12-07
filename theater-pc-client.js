'use strict';
(function(root,make){const a=make();if(typeof module==='object'&&module.exports)module.exports=a;else root.OfflinePCClient=a})(globalThis,()=>{
const TYPES={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg'};
const ID=/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
function privateIP(s){const a=String(s).split('.');return a.length===4&&a.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&+x<=255)&&(+a[0]===10||(+a[0]===172&&+a[1]>=16&&+a[1]<=31)||(+a[0]===192&&+a[1]===168))}
function source(raw){let u;try{u=new URL(String(raw).trim())}catch{throw Error('公開HTTPS URLを入力してください')}const host=u.hostname.toLowerCase().replace(/\.$/,'');if(String(raw).length>8192||u.protocol!=='https:'||u.username||u.password||u.port||! /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)||/^\d+(?:\.\d+)+$/.test(host)||/\.(?:local|localhost|internal|lan|test|invalid)$/.test(host))throw Error('認証情報を含まない公開HTTPS URLを入力してください');u.hash='';let name=u.pathname.split('/').filter(Boolean).pop()||host;try{name=decodeURIComponent(name)}catch{}return {url:u.href,host,name:name.slice(0,180)}}
function endpoint(raw){let u;try{u=new URL(String(raw).trim())}catch{throw Error('PCのHTTPS接続先を入力してください')}if(u.protocol!=='https:'||!privateIP(u.hostname)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('自宅LANのプライベートIPv4 HTTPS接続先を指定してください');return u.origin}
function validated(j,id){if(!j||j.id!==id||!['queued','running','done','error','cancelled'].includes(j.status)||typeof j.message!=='string')throw Error('PCの応答形式が不正です');if(j.status==='done'){const seen=new Set();if(!Array.isArray(j.files)||!j.files.length)throw Error('PCに完成動画がありません');for(const f of j.files){const ext=String(f?.name||'').split('.').pop().toLowerCase();if(!Number.isSafeInteger(f?.index)||f.index<0||seen.has(f.index)||typeof f.name!=='string'||!f.name||/[\\/\x00-\x1f]/.test(f.name)||TYPES[ext]!==f.type||!Number.isSafeInteger(f.size)||f.size<=0)throw Error('PCの動画情報が不正です');seen.add(f.index)}}return j}
function pause(ms,signal){return new Promise((ok,no)=>{if(signal?.aborted)return no(Error('中止しました'));let t;const abort=()=>{clearTimeout(t);no(Error('中止しました'))};signal?.addEventListener('abort',abort,{once:true});t=setTimeout(()=>{signal?.removeEventListener('abort',abort);ok()},ms)})}
function create(raw,key,fetcher=globalThis.fetch){const base=endpoint(raw),token=String(key).trim();if(!/^[a-f0-9]{64}$/i.test(token))throw Error('PCに表示された64桁の接続キーを入力してください');
 return buildClient(base,async(route,method,body,signal)=>{const url=base+'/v1/'+route;let r;try{r=await fetcher(url,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal})}catch(e){if(signal?.aborted)throw e;throw Error('PCに接続できません。PC起動・同じWi-Fi・証明書・ローカルネットワーク許可を確認してください。')}
 if(r.redirected||(r.url&&r.url!==url)){try{await r.body?.cancel()}catch{}throw Error('PCの応答先が一致しません')}return r});}
function createPeer(transport){if(typeof transport!=='function')throw Error('PC連携が開始されていません');return buildClient('webrtc',transport)}
function buildClient(base,transport){
 async function request(route,method,body,signal,file=false){const r=await transport(route,method,body,signal);if(file&&r.ok&&r.status===200)return r;
 let j;try{j=await r.json()}catch{throw Error('PCの応答を読み取れません')};if(!r.ok)throw Error(String(j?.error||'PCの処理に失敗しました').slice(0,400));return j}
 function jobRoute(id){if(!ID.test(id))throw Error('PC処理IDが不正です');return 'jobs/'+id}
 return {base,async list(signal){const j=await request('jobs','GET',null,signal);if(!Array.isArray(j.jobs))throw Error('PCの取得リストが不正です');return j.jobs.filter(r=>r&&ID.test(r.id)&&r.status==='done').map(r=>validated(r,r.id))},async get(id,signal){return validated(await request(jobRoute(id),'GET',null,signal),id)},async health(signal){const j=await request('health','GET',null,signal);if(j.protocol!==1)throw Error('PCプログラムのバージョンが合いません');return j},
 async prepare(row,signal,onStatus=()=>{}){const id=row.id,route=jobRoute(id);let j=validated(await request('jobs','POST',{id,url:source(row.url).url,permission:true,retry:true},signal),id);while(true){onStatus(j);if(j.status==='done')return j;if(j.status==='error'||j.status==='cancelled')throw Error(j.message);await pause(1000,signal);j=validated(await request(route,'GET',null,signal),id)}},
 file(id,f,signal){return request(jobRoute(id)+'/files/'+f.index,'GET',null,signal,true)},
 cancel(id,signal){return request(jobRoute(id)+'/cancel','POST',null,signal)},
 remove(id,signal){return request(jobRoute(id),'DELETE',null,signal)}};
}
function exportRequest(rows){const jobs=rows.filter(r=>r.via==='pc'&&r.status!=='done').map(r=>{if(!ID.test(r.id))throw Error('処理IDが不正です');return {id:r.id,url:source(r.url).url,permission:true}});return {version:1,kind:'offline-pc-jobs',jobs}}
return {source,endpoint,privateIP,validated,create,createPeer,exportRequest};
});
