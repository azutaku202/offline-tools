'use strict';
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make(require('./theater-download-core.js'),require('./theater-yt-prep-core.js'));else root.TheaterQuickSave=make(root.TheaterDownloadCore,root.OfflineYouTubePrep)})(globalThis,(D,Y)=>{
 function target(raw){
  const value=String(raw??'').trim();
  if(!value||value.length>8192||/\s/.test(value))throw Error('動画のHTTPSリンクを1件入力してください');
  const official=Y.parse(value);
  if(official)return {kind:'youtube',url:official.url,kindOfVideo:official.kind};
  let u;try{u=new URL(value)}catch{throw Error('有効な動画のURLを入力してください')}const host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(['youtube.com','youtu.be','googlevideo.com','youtube-nocookie.com','ytimg.com'].some(d=>host===d||host.endsWith('.'+d)))throw Error('YouTubeの動画ページまたは再生リストの公式リンクを入力してください');
  const p=D.direct(value);return {kind:'direct',...p};
 }
 function task(p,id){
  if(p?.kind!=='direct')throw Error('直接保存できる動画ファイルURLではありません');
  return {id,via:'direct',url:p.url,host:p.host,title:D.normalizeTitle('',p.name),status:'queued',detail:'',selected:false};
 }
 function prepLink(p){if(p?.kind!=='youtube')throw Error('YouTubeのリンクではありません');return 'theater-yt-prep.html#add='+encodeURIComponent(p.url)}
 // Non-public trial: leave empty until the provider and deployment are verified.
 const TRIAL_ORIGIN='';
 const MAX_TRIAL_BYTES=50*1024*1024;
 function trialOrigin(raw){
  if(typeof raw!=='string'||!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(raw))throw Error('試験用APIの接続先が不正です');
  return raw;
 }
 function trialVideoID(p){
  if(p?.kind!=='youtube'||p.kindOfVideo!=='video')throw Error('動画のURLを1本入力してください');
  const y=Y.parse(p.url);
  if(!y||y.kind!=='video'||y.url!==p.url)throw Error('動画URLが不正です');
  const id=new URL(y.url).searchParams.get('v');
  if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))throw Error('動画IDが不正です');return id;
 }
 function trialTask(p,id,endpoint){const v=trialVideoID(p),host=new URL(trialOrigin(endpoint)).hostname;return {id,via:'direct',url:p.url,host,title:'YouTube 動画 '+v,status:'queued',detail:'',selected:false}}
 function waitTrial(ms,signal){
  return new Promise((ok,no)=>{if(signal?.aborted)return no(new DOMException('中止しました','AbortError'));let timer;const abort=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);no(new DOMException('中止しました','AbortError'))};timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);ok()},ms);signal?.addEventListener('abort',abort,{once:true})});
 }
 async function trialPrepare(p,endpoint,access,signal,progress=()=>{},fetcher=fetch,delay=waitTrial){
  const origin=trialOrigin(endpoint),videoId=trialVideoID(p);
  if(!/^[a-f0-9]{64}$/.test(access||''))throw Error('試験用アクセスコードが必要です');
  const errors={TRIAL_DISABLED:'試験用APIは停止中です',FREE_PLAN_UNVERIFIED:'無料契約を確認できないため停止しました',TRIAL_EXHAUSTED:'無料試用枠を使い切りました',TRIAL_LIMIT:'試験枠の上限または間隔制限に達しました',ACCESS_DENIED:'アクセスコードが違います',VIDEO_NOT_APPROVED:'試験対象として許可された動画ではありません',PROVIDER_LIMIT:'配布元の利用上限に達しました',UNSUPPORTED_FILE:'動画の形式・容量・有効期限が試験条件に合いません',VIDEO_UNAVAILABLE:'動画を取得できません'};
  const request=async(path,body,s)=>{
   if(s?.aborted)throw new DOMException('中止しました','AbortError');
   const r=await fetcher(origin+'/v1/'+path,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(body),signal:s});
   if(r.redirected||(r.url&&new URL(r.url).origin!==origin))throw Error('APIの接続先が変更されました');return r;
  };
  const post=async(path,body)=>{
   const r=await request(path,body,signal);let j;try{const t=await r.text();if(t.length>32768)throw Error();j=JSON.parse(t)}catch{throw Error('試験用APIから正しい応答がありません')}
   if(r.status!==(path==='start'?202:200)||!j||typeof j!=='object')throw Error(errors[j?.error]||'試験用APIに接続できません');
   return j;
  };
  const created=await post('start',{videoId,permission:true});
  if(created.status!=='queued'||typeof created.job!=='string'||!/^[A-Za-z0-9_-]{1,1024}\.[a-f0-9]{64}$/.test(created.job))throw Error('取得の受付情報が不正です');
  const job=created.job;let pause=5,elapsed=0;progress('動画の取得を待っています');
  for(let i=0;i<24&&elapsed+pause<=300;i++){
   await delay(pause*1000,signal);elapsed+=pause;const r=await post('status',{job});
   if(r.status==='error')throw Error('動画を取得できません');
   if(r.status==='ready'){
    if(!Number.isSafeInteger(r.size)||r.size<1||r.size>MAX_TRIAL_BYTES)throw Error('試験用の保存容量を超えています');
    const title=D.normalizeTitle(typeof r.title==='string'?r.title.slice(0,160):'',videoId);
    return {name:videoId+'.mp4',type:'video/mp4',size:r.size,title,fetch:async s=>{const f=await request('file',{job},s);if(f.status!==200)throw Error('動画ファイルを取得できません');return f}};
   }
   if(r.status!=='working')throw Error('取得状態が不正です');
   progress(Number.isFinite(r.progress)?'動画を取得中 '+Math.floor(Math.max(0,Math.min(99,r.progress)))+'%':'動画を取得中');
   pause=Number.isFinite(r.retryAfter)?Math.max(5,Math.min(60,Math.ceil(r.retryAfter))):5;
  }
  throw Error('試験用APIの応答時間を超えました。自動で再取得はしません');
 }
 function parsePrepHash(hash){try{if(!hash.startsWith('#add=')||hash.length>24576)return null;return Y.parse(decodeURIComponent(hash.slice(5)))}catch{return null}}
 return {target,task,prepLink,parsePrepHash,TRIAL_ORIGIN,trialOrigin,trialVideoID,trialTask,trialPrepare};
});
