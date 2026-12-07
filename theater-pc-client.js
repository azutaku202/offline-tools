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
 async function listAll(signal){const j=await request('jobs','GET',null,signal);if(!Array.isArray(j.jobs))throw Error('PCの取得リストが不正です');return j.jobs.map(r=>{if(!r||!ID.test(r.id)||typeof r.url!=='string')throw Error('PCの取得情報が不正です');return validated(r,r.id)})}
 async function waitFor(id,signal,onStatus=()=>{},initial=null){let j=initial||validated(await request(jobRoute(id),'GET',null,signal),id);while(true){if(signal?.aborted)throw Error('中止しました');onStatus(j);if(j.status==='done')return j;if(j.status==='error'||j.status==='cancelled')throw Error(j.message);await pause(1000,signal);j=validated(await request(jobRoute(id),'GET',null,signal),id)}}
 return {base,listAll,waitFor,async list(signal){return (await listAll(signal)).filter(r=>r.status==='done')},async get(id,signal){return validated(await request(jobRoute(id),'GET',null,signal),id)},async health(signal){const j=await request('health','GET',null,signal);if(j.protocol!==1)throw Error('PCプログラムのバージョンが合いません');return j},
 async prepare(row,signal,onStatus=()=>{}){const id=row.id,route=jobRoute(id);const j=validated(await request('jobs','POST',{id,url:source(row.url).url,permission:true,retry:true},signal),id);return waitFor(id,signal,onStatus,j)},
 file(id,f,signal){return request(jobRoute(id)+'/files/'+f.index,'GET',null,signal,true)},
 cancel(id,signal){return request(jobRoute(id)+'/cancel','POST',null,signal)},
 remove(id,signal){return request(jobRoute(id),'DELETE',null,signal)}};
}
function exportRequest(rows){const jobs=rows.filter(r=>r.via==='pc'&&r.status!=='done').map(r=>{if(!ID.test(r.id))throw Error('処理IDが不正です');return {id:r.id,url:source(r.url).url,permission:true}});return {version:1,kind:'offline-pc-jobs',jobs}}
// Synchronization is additive: remote deletion is restricted to managed PC files
// and is attempted only after every local save callback has completed.
function syncPlan(chosen,remote,queue){
 const pending=new Map(chosen.map(r=>[r.id,r])),known=new Map(queue.map(r=>[r.id,r])),tasks=[];
 const order={done:0,running:1,queued:2};for(const job of [...remote].sort((a,b)=>(order[a.status]??3)-(order[b.status]??3)||(a.created||0)-(b.created||0))){
  if(!['done','queued','running'].includes(job.status))continue;
  const existing=known.get(job.id);
  if(existing&&(existing.via!=='pc'||existing.url!==job.url))throw Error('PCとiPhoneの登録IDが一致しません。同期を中止しました。');
  const row=existing||{id:job.id,url:job.url,via:'pc',title:job.files?.[0]?.name?.replace(/\.[^.]+$/,'')||source(job.url).name,status:'queued'};
  tasks.push({row,remote:job,tracked:!!existing});pending.delete(job.id);
 }
 for(const row of pending.values())tasks.push({row,remote:null,tracked:true});
 return tasks;
}
async function transferJob(pc,job,signal,saveFile,cleanup=true){
 validated(job,job.id);if(job.status!=='done')throw Error('PCでの取得が完了していません');
 let saved=0,duplicates=0;for(const file of job.files){
  if(signal?.aborted)throw Error('中止しました');
  const result=await saveFile(file);if(!result||result.size!==file.size)throw Error('iPhone側の保存完了を確認できません');if(result.duplicate)duplicates++;else saved++;
 }
 let disposition='kept';
 if(cleanup&&!signal?.aborted){try{await pc.remove(job.id,signal);disposition='removed'}catch{disposition='failed'}}
 return {saved,duplicates,disposition};
}
const MAX_DEVICES=3,DEVICE_ID=/^[a-f0-9]{32}$/;
function deviceName(value,fallback='PC'){const n=String(value||'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,80);return n||fallback}
function deviceRegistry(raw,legacy,newID){
 let entries=[];try{const parsed=JSON.parse(raw||'null');if(Array.isArray(parsed))entries=parsed}catch{}
 const result=[],ids=new Set(),secrets=new Set();
 for(const r of entries){if(result.length>=MAX_DEVICES)break;if(!r||!DEVICE_ID.test(r.id||'')||!DEVICE_ID.test(r.secret||'')||ids.has(r.id)||secrets.has(r.secret))continue;ids.add(r.id);secrets.add(r.secret);result.push({id:r.id,secret:r.secret,name:deviceName(r.name,'PC '+(result.length+1)),platform:['win32','darwin','linux'].includes(r.platform)?r.platform:'',customName:r.customName===true})}
 if(!result.length&&typeof legacy==='string'&&DEVICE_ID.test(legacy)){const id=newID();if(DEVICE_ID.test(id))result.push({id,secret:legacy,name:'登録済みPC',platform:''})}
 return result
}
function addDevice(entries,entry){
 if(!entry||!DEVICE_ID.test(entry.id||'')||!DEVICE_ID.test(entry.secret||''))throw Error('PC登録情報が不正です');
 const old=entries.find(r=>r.secret===entry.secret);
 if(old)return entries.map(r=>r.id===old.id?{...r,name:deviceName(entry.name,r.name),platform:entry.platform||r.platform}:r);
 if(entries.length>=MAX_DEVICES)throw Error('PCは最大3台まで登録できます');
 if(entries.some(r=>r.id===entry.id))throw Error('PC登録IDが重複しています');
 return [...entries,{id:entry.id,secret:entry.secret,name:deviceName(entry.name,'PC '+(entries.length+1)),platform:entry.platform||'',customName:entry.customName===true}]
}
function selectedForPC(rows,deviceID){return rows.filter(r=>r.via!=='pc'||!r.pcDevice||r.pcDevice===deviceID)}
function syncForPC(chosen,remote,queue,deviceID){
 // Never attach another PC's job to the selected PC's tracked queue record.
 const allowed=selectedForPC(queue,deviceID),ids=new Set(allowed.map(r=>r.id));
 const blocked=new Set(queue.filter(r=>!ids.has(r.id)).map(r=>r.id));
 if(remote.some(j=>blocked.has(j.id)&&['done','queued','running'].includes(j.status)))throw Error('別のPCに割り当て済みの依頼が見つかりました。PCを切り替えて同期してください。');
 return syncPlan(selectedForPC(chosen,deviceID),remote,allowed)
}
return {source,endpoint,privateIP,validated,create,createPeer,exportRequest,syncPlan,transferJob,MAX_DEVICES,deviceRegistry,addDevice,deviceName,selectedForPC,syncForPC};
});
