/* OFFLINE optional game BGM. Only approvedPack entries can be saved or played. */
(function(){'use strict';
// Research candidates only; no sound files or distribution permissions implied.
const tracks=[
  {
    "id": "garden",
    "title": "garden",
    "author": "稿屋 隆",
    "url": "https://opentracks.com/bgm/detail/146",
    "group": "menu"
  },
  {
    "id": "trick",
    "title": "Trick style",
    "author": "まんぼう二等兵",
    "url": "https://opentracks.com/bgm/detail/10367",
    "group": "play"
  },
  {
    "id": "pursuit",
    "title": "追跡者",
    "author": "まんぼう二等兵",
    "url": "https://opentracks.com/bgm/detail/5160",
    "group": "boss"
  },
  {
    "id": "clap",
    "title": "CLAP!",
    "author": "稿屋 隆",
    "url": "https://dova-s.jp/bgm/detail/182",
    "group": "menu"
  },
  {
    "id": "factory",
    "title": "秘密の兵器工場",
    "author": "ハヤシユウ",
    "url": "https://opentracks.com/bgm/detail/1302",
    "group": "boss"
  },
  {
    "id": "japan",
    "title": "和テイスト",
    "author": "G-MIYA",
    "url": "https://opentracks.com/bgm/detail/1840",
    "group": "play"
  },
  {
    "id": "wild",
    "title": "野生の証明",
    "author": "OK-Sounds",
    "url": "https://opentracks.com/bgm/detail/3611",
    "group": "boss"
  },
  {
    "id": "walk",
    "title": "TALK and WALK",
    "author": "かずち",
    "url": "https://opentracks.com/bgm/detail/2196",
    "group": "menu"
  },
  {
    "id": "light",
    "title": "Into the light",
    "author": "GT-K",
    "url": "https://opentracks.com/bgm/detail/2476",
    "group": "play"
  },
  {
    "id": "thief",
    "title": "良心が強すぎる泥棒的なBGM",
    "author": "鷹尾まさき",
    "url": "https://opentracks.com/bgm/detail/3292",
    "group": "play"
  },
  {
    "id": "traveler",
    "title": "Traveler",
    "author": "MagaMaga",
    "url": "https://opentracks.com/bgm/detail/18352",
    "group": "play"
  },
  {
    "id": "burning",
    "title": "Burning Heart",
    "author": "森田交一 / KEI",
    "url": "https://maou.audio/08_burning_heart/",
    "group": "boss"
  }
];
const approvedPack=Object.freeze([{"id":"burning","file":"bgm-pack-burning.bin","size":6249399,"audioSize":6249384,"sha256":"3beec64f987397f33c5abca0bde9740927171cdc5f6fc8798f87029a18f05001","authorization":"CC BY 4.0 as stated at https://maou.audio/rule/ ; license https://creativecommons.org/licenses/by/4.0/ ; source https://maou.audio/08_burning_heart/ ; attributed copy https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3 ; no audio modifications by OFFLINE, game package header only."}]);
const packVersion='4.1.58';
const choiceKey='offline-bgm-consent-2026-12-v2-'+(approvedPack.length?approvedPack.map(p=>p.id+'-'+p.sha256.slice(0,12)).join('_'):'empty');
const musicAllowed=x=>x==='accepted'||x==='original';
function packHeader(id){return Uint8Array.from(('OFBGM1\0'+id+'\0').split(''),c=>c.charCodeAt(0))}
function validPack(pack){
 if(!Array.isArray(pack)||pack.length>tracks.length)return false;
 const ids=new Set();let total=0;
 for(const p of pack){
  if(!p||!tracks.some(t=>t.id===p.id)||ids.has(p.id)||p.file!=='bgm-pack-'+p.id+'.bin'||!Number.isSafeInteger(p.audioSize)||p.audioSize<1||p.audioSize>32*1024*1024||(!Number.isSafeInteger(p.size)||p.size<1||!['none','gzip'].includes(p.compression||'none')||(p.compression==='gzip'?p.size>=p.audioSize+packHeader(p.id).length:p.size!==p.audioSize+packHeader(p.id).length))||!/^[a-f0-9]{64}$/.test(p.sha256)||typeof p.authorization!=='string'||!p.authorization.trim())return false;
  ids.add(p.id);total+=p.audioSize;
 }
 return total<=96*1024*1024
}
function unpackAudio(data,p){
 const packed=new Uint8Array(data),header=packHeader(p.id);
 if(packed.length!==p.size)throw Error('ゲーム用音源データが不正です');
 let bytes=packed;
 if(p.compression==='gzip'){
  const inflater=typeof module==='object'&&module.exports?require('./map-inflate393.js'):window.pako;
  if(!inflater?.Inflate)throw Error('音源の展開機能が読み込まれていません');
  const stream=new inflater.Inflate({chunkSize:65536}),result=new Uint8Array(p.audioSize+header.length);let n=0;
  stream.onData=chunk=>{if(n+chunk.length>result.length)throw Error('音源展開サイズが不正です');result.set(chunk,n);n+=chunk.length};
  if(!stream.push(packed,true)||stream.err||n!==result.length)throw Error('音源展開に失敗しました');bytes=result;
 }
 if(header.some((x,i)=>bytes[i]!==x)||bytes.length-header.length!==p.audioSize)throw Error('ゲーム用音源データが不正です');
 return bytes.slice(header.length)
}
function pickTrack(base,entries,seed=0){const t=tracks.find(x=>x.id===base);if(!t)return null;const pool=tracks.filter(x=>x.group===t.group&&entries.has(x.id));return pool.length?pool[Math.abs(seed|0)%pool.length].id:null}
function roleFor(game,scene){if(['title','list','menu'].includes(scene))return 'garden';if(scene==='boss'||scene==='night'||(scene==='play'&&game==='bomber'))return 'pursuit';return ['play','day','vote','field','practice'].includes(scene)?'trick':null}
function starRole(cue,state){if(['musiclab','soundlab'].includes(state)||!cue||['13:field','16:boss','win','lose','clear'].includes(cue))return null;if(cue==='menu')return 'garden';if(cue==='practice'||/^\d+:field$/.test(cue))return 'trick';return /^\d+:boss$/.test(cue)?'pursuit':null}
function createRouter(){let previous=null,chosen=null;const counts=new Map();return (key,base,entries)=>{const t=tracks.find(x=>x.id===base);if(!t){previous=null;chosen=null;return null}const k=key+'|'+base;if(k===previous&&entries.has(chosen))return chosen;const count=counts.get(t.group)||0;chosen=pickTrack(base,entries,count);previous=k;if(chosen)counts.set(t.group,count+1);return chosen||base}}
function eligible(f){return !!f&&f.size>0&&f.size<=32*1024*1024&&(/\.mp3$/i.test(f.name||'')||f.type==='audio/mpeg')}
function decode(ctx,entry){return entry.blob.arrayBuffer().then(data=>{if(entry.compression==='gzip'){const p=approvedPack.find(x=>x.id===entry.id&&x.sha256===entry.packHash);if(!p)throw Error('音源情報が一致しません');return unpackAudio(data,p).buffer}return data}).then(data=>new Promise((ok,no)=>{try{const p=ctx.decodeAudioData(data,ok,no);if(p&&p.then)p.then(ok,no)}catch(e){no(e)}}))}
function valid(b){return b&&Number.isFinite(b.duration)&&b.duration>=1&&b.duration<=600}
function createPlayer(loader=decode,changed=()=>{},hidden=()=>false){
 let request=null,current=null;
 const retiring=new Set(),clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
 function ramp(x,v,dt){const g=x.gain.gain,t=x.ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+dt);x.level=v}
 function dispose(x,stop=true){if(!x||x.dead)return;x.dead=true;retiring.delete(x);if(current===x)current=null;try{if(stop)x.source.stop()}catch{}try{x.source.disconnect();x.gain.disconnect()}catch{}}
 function retire(x,immediate){if(!x||x.dead)return;if(current===x)current=null;if(immediate||x.ctx.state!=='running'){dispose(x);return}retiring.add(x);try{ramp(x,0,.8);x.source.stop(x.ctx.currentTime+.82)}catch{dispose(x)}}
 function stop(immediate=false){const had=!!request||!!current;request=null;retire(current,immediate);if(immediate)for(const x of [...retiring])dispose(x);if(had)changed()}
 function fail(r){if(request!==r)return;r.failed=true;r.buffer=null;retire(current,false);changed()}
 function begin(r){
  if(request!==r||r.failed||!r.buffer||hidden()||r.ctx.state!=='running')return;
  if(current&&current.entry===r.entry&&current.ctx===r.ctx&&current.dest===r.dest)return;
  let source,gain;
  try{
   source=r.ctx.createBufferSource();gain=r.ctx.createGain();source.buffer=r.buffer;source.loop=true;source.loopStart=0;source.loopEnd=r.buffer.duration;gain.gain.value=0;source.connect(gain);gain.connect(r.dest);
   const x={ctx:r.ctx,dest:r.dest,entry:r.entry,source,gain,level:0,dead:false};
   source.onended=()=>{const was=current===x;dispose(x,false);if(was){if(request===r)r.failed=true;changed()}};
   source.start(r.ctx.currentTime+.015);const previous=current;current=x;r.buffer=null;retire(previous,false);ramp(x,r.volume,.8);changed();
  }catch(e){try{if(source){source.stop();source.disconnect()}if(gain)gain.disconnect()}catch{}fail(r)}
 }
 function select(ctx,dest,entry,volume){
  if(!ctx||!dest||!entry||hidden()||volume<=0){stop(hidden()||volume<=0);return false}
  if(request&&request.ctx===ctx&&request.dest===dest&&request.entry===entry){
   request.volume=clamp(volume);
   if(current&&current.entry===entry&&current.ctx===ctx&&current.dest===dest){if(Math.abs(current.level-request.volume)>.003)ramp(current,request.volume,.12)}
   else if(request.buffer)begin(request);
   return !!current&&current.ctx===ctx&&ctx.state==='running'
  }
  const r={ctx,dest,entry,volume:clamp(volume),buffer:null,failed:false};request=r;
  if(current&&(current.ctx!==ctx||current.dest!==dest))retire(current,true);
  Promise.resolve().then(()=>loader(ctx,entry)).then(b=>{if(request!==r)return;if(!valid(b)){fail(r);return}r.buffer=b;begin(r)},()=>fail(r));
  return !!current&&current.ctx===ctx&&ctx.state==='running'
 }
 function duck(){if(!current||current.ctx.state!=='running')return;const x=current,g=x.gain.gain,t=x.ctx.currentTime,v=x.level;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v*.6,t+.04);g.linearRampToValueAtTime(v,t+.4)}
 return {select,stop,duck,active:()=>current&&!current.dead&&current.ctx.state==='running'?current.entry.id:null,failed:()=>!!(request&&request.failed)}
}
if(typeof module==='object'&&module.exports)module.exports={roleFor,starRole,eligible,createPlayer,validPack,musicAllowed,pickTrack,tracks,approvedPack,packHeader,unpackAudio,createRouter};
if(typeof window==='undefined'||typeof document==='undefined')return;
let dbPromise,items=new Map(),panel,status,loaded=false,storageError=false,panelVisible=true,queued=false,choice='pending',dialog,accept,original,info,job,off,closeBtn,removeBtn,settingsMode=false,actionBusy=false;
try{const x=localStorage.getItem(choiceKey);if(['accepted','declined','original'].includes(x))choice=x}catch{}
const listeners=new Set();
function notify(){if(queued)return;queued=true;Promise.resolve().then(()=>{queued=false;syncUI();for(const fn of listeners){try{fn()}catch(e){console.warn('BGM observer',e)}}})}
const player=createPlayer(decode,notify,()=>document.hidden);
function db(){
 if(!dbPromise)dbPromise=new Promise((ok,no)=>{try{const r=indexedDB.open('offline-game-bgm52',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('tracks'))r.result.createObjectStore('tracks',{keyPath:'id'})};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('保存領域が使用中'))}catch(e){no(e)}}).catch(e=>{dbPromise=null;throw e});
 return dbPromise
}
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('tracks',mode);let r;try{r=fn(t.objectStore('tracks'))}catch(e){t.abort();no(e);return}t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('保存中断'))})}
async function refresh(){
 try{const list=await tx('readonly',s=>s.getAll()),next=new Map();
 for(const x of list){const p=approvedPack.find(t=>t.id===x.id&&t.sha256===x.packHash);if(!p||!x.blob||typeof x.blob.arrayBuffer!=='function')continue;if(p.compression==='gzip'?(x.compression!=='gzip'||x.blob.size!==p.size):(!eligible(x.blob)||x.blob.size!==p.audioSize))continue;const before=items.get(x.id);next.set(x.id,before&&before.packHash===x.packHash?before:x)}
 items=next;storageError=false
 }catch{storageError=true}finally{loaded=true;notify()}
}
function allowed(){return musicAllowed(choice)}
function allSaved(){return loaded&&!storageError&&approvedPack.length>0&&approvedPack.every(p=>items.has(p.id))}
function syncUI(){if(status){const active=tracks.find(t=>t.id===player.active());status.textContent=!allowed()?'BGM：オフ':choice==='original'?'BGM：オリジナル':storageError?'BGM：保存領域を開けません':active?'再生中：'+active.title:allSaved()?'追加BGM：保存済み':'追加BGM：未保存'}if(dialog?.open)update()}
function node(tag,txt){const e=document.createElement(tag);if(txt)e.textContent=txt;return e}
function link(text,href){const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function button(text,fn){const x=node('button',text);x.type='button';x.onclick=fn;return x}
function setChoice(x){choice=x;try{localStorage.setItem(choiceKey,x);localStorage.setItem('offline-desk-bgm31',allowed()?'on':'off');localStorage.setItem('offline-game-music392',allowed()?'yes':'no');localStorage.setItem('starcore-bgm-muted',allowed()?'0':'1')}catch{}if(choice!=='accepted')player.stop(true);notify();window.dispatchEvent(new Event('offline-bgm-choice'))}
function close(){if(dialog?.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')}}
function cancelJob(){if(job){job.abort();job=null}}
function decline(){cancelJob();setChoice('declined');close();update()}
function dismiss(){cancelJob();if(choice==='pending')setChoice('declined');close();update()}
function update(){if(!accept)return;const busy=!!job||actionBusy;accept.disabled=busy||!approvedPack.length||!validPack(approvedPack);accept.textContent=job?'保存中…':allSaved()?'追加BGMを使用':'同意してダウンロード';original.disabled=busy;off.hidden=!settingsMode||!allowed();off.disabled=busy;removeBtn.hidden=!settingsMode||!items.size;removeBtn.disabled=busy;closeBtn.setAttribute('aria-label',choice==='pending'?'BGMなしで閉じる':'設定を閉じる')}
async function download(){
 if(job||actionBusy||!approvedPack.length||!validPack(approvedPack))return;
 const controller=new AbortController();job=controller;update();
 const guard=()=>{if(controller.signal.aborted||job!==controller)throw Error('中止')};
 try{
  if(!loaded)await refresh();guard();
  if(allSaved()){setChoice('accepted');close();return}
  if(!navigator.onLine)throw Error('Wi-Fiに接続してください');
  if(!globalThis.crypto?.subtle)throw Error('ハッシュ検証に対応していません');
  const entries=[];
  for(const p of approvedPack){
   guard();if(items.has(p.id))continue;info.textContent='保存中 '+(items.size+1)+' / '+approvedPack.length+' 曲：'+tracks.find(t=>t.id===p.id)?.title;
   const u=new URL(p.file,location.href);u.searchParams.set('offline-install',packVersion);
   const res=await fetch(u,{cache:'no-store',redirect:'error',signal:controller.signal});if(!res.ok)throw Error('配布ファイルを取得できません');
   const data=await res.arrayBuffer();guard();if(data.byteLength!==p.size)throw Error('配布データ容量が一致しません');
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==p.sha256)throw Error('ハッシュが一致しません');
   const file=new File([unpackAudio(data,p)],p.id+'.mp3',{type:'audio/mpeg'}),AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   if(!AC||!valid(await decode(new AC(1,1,24000),{blob:file})))throw Error('音源を再生できません');
   guard();const saved={id:p.id,blob:p.compression==='gzip'?new Blob([data],{type:'application/octet-stream'}):file,compression:p.compression||'none',packHash:p.sha256,savedAt:Date.now()};await tx('readwrite',s=>s.put(saved));guard();await refresh();guard();if(!items.has(p.id))throw Error('保存を確認できません');entries.push(p.id)
  }
  guard();await refresh();guard();if(!allSaved())throw Error('保存を確認できません');
  setChoice('accepted');close()
 }catch(e){if(!controller.signal.aborted)info.textContent='保存できません：'+String(e.message||e)+'。もう一度お試しください。'}finally{if(job===controller){job=null;update()}}
}
async function removeSaved(){
 if(job||actionBusy||!items.size||!window.confirm('追加BGMの端末内データを削除しますか？'))return;
 actionBusy=true;update();
 try{await tx('readwrite',s=>s.clear());await refresh();if(storageError||items.size)throw Error('削除を確認できません');if(choice==='accepted')setChoice('original');info.textContent='追加BGMを削除しました。'}
 catch{info.textContent='削除できませんでした。'}finally{actionBusy=false;update()}
}
function openConsent(settings=false){
 if(!dialog){
  dialog=node('dialog');dialog.id='bgmConsent55';dialog.setAttribute('aria-labelledby','bgmConsentTitle55');dialog.style.cssText='box-sizing:border-box;width:min(92vw,420px);max-height:85vh;max-height:85dvh;overflow:auto;background:var(--panel,#fff9ed);color:var(--ink,#282f2a);border:1px solid var(--line,#8b7254);border-radius:18px;padding:20px;font:16px/1.5 system-ui,sans-serif;z-index:10001;';
  closeBtn=button('×',dismiss);closeBtn.style.cssText='float:right;font:24px system-ui;min-width:44px;min-height:44px;border:0;background:transparent;color:inherit;'; 
  const h=node('h2','ゲームBGM');h.id='bgmConsentTitle55';h.style.cssText='margin:6px 0 14px;font-size:22px;';
  dialog.append(closeBtn,h,node('p','追加BGMは一度保存すれば、通信なしで再生できます。'));
  const available=node('div');available.style.cssText='padding:12px;border:1px solid var(--line,#b9b1a4);border-radius:12px;margin:12px 0;';
  available.append(node('strong','追加ゲームBGM '+approvedPack.length+' 曲'),node('div','ゲーム内で自動選曲します。'))
  dialog.append(available);
  const rules=node('p','OpenTracksの収録音源を抽出してゲーム外に転用すること、素材として再配布・販売すること、AI学習に使うことを禁止します。規約を守ってご利用ください。違反確認時は提供停止・削除要請等の適切な対応を行います。魔王魂のCC BY 4.0に基づく権利は制限しません。');rules.style.fontSize='14px';rules.append(' ',link('OpenTracks利用規約','https://opentracks.com/help/articles/license/'),' ／ ',link('ゲーム利用条件','https://opentracks.com/help/articles/game_trpg/'),' ／ ',link('魔王魂','https://maou.audio/rule/'),' ／ ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));dialog.append(rules);
  info=node('p');info.setAttribute('role','status');info.setAttribute('aria-live','polite');info.style.cssText='font-size:14px;margin:12px 0;';dialog.append(info);
  accept=button('同意してダウンロード',()=>void download());accept.style.cssText='display:block;width:100%;min-height:48px;margin:8px 0;background:#315a43;color:white;border:0;border-radius:10px;font:700 16px system-ui;';dialog.append(accept);
  original=button('オリジナルBGMで続ける',()=>{if(!job&&!actionBusy){setChoice('original');close()}});original.style.cssText='display:block;width:100%;min-height:44px;margin:8px 0;font:16px system-ui;';dialog.append(original);
  off=button('BGMをオフにする',decline);off.style.cssText='width:100%;min-height:44px;margin:4px 0;font:15px system-ui;';dialog.append(off);
  removeBtn=button('追加BGMの保存データを削除',()=>void removeSaved());removeBtn.style.cssText='width:100%;min-height:44px;margin:4px 0;font:14px system-ui;';dialog.append(removeBtn);
  const details=node('details');details.style.cssText='font-size:13px;margin-top:12px';details.append(node('summary','楽曲クレジット・出典'));for(const p of approvedPack){const t=tracks.find(t=>t.id===p.id);if(!t)continue;const row=node('p');row.append(link(t.title+' / '+t.author,t.url));details.append(row)}details.append(node('p','音楽：魔王魂／Burning Heart／作詞作曲：森田交一、歌：KEI。CC BY 4.0。既存音源は公開ゲームから取得、公式ファイルとの完全一致は未確認。'),link('取得元','https://github.com/toukanno/rhythm-game-001/blob/450a5d5b377e76a1bed4488b6775acc07bdb243a/public/songs/maou_08_burning_heart.mp3'));dialog.append(details);
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});document.body.append(dialog)
 }
 if(dialog.open)return;settingsMode=settings;info.textContent=allSaved()?'保存済み・通信不要':approvedPack.length?approvedPack.length+' 曲・約 '+(approvedPack.reduce((n,p)=>n+p.size,0)/1048576).toFixed(1)+' MB（初回のみ通信）':'追加BGMはありません。';update();if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')
}
function mount(){
 const anchor=document.getElementById('intro37');
 if(anchor&&!panel){panel=node('details');panel.id='localBgm52';panel.hidden=!panelVisible;panel.style.cssText='margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px;line-height:1.55';panel.open=location.hash==='#localBgm52';panel.append(node('summary','BGM設定'));status=node('p');status.setAttribute('role','status');panel.append(status,button('BGM設定',()=>openConsent(true)));anchor.after(panel);syncUI()}
 const a=document.querySelector('[data-bgm-settings55]');if(a)a.onclick=e=>{e.preventDefault();openConsent(true)};
 if(choice==='pending')openConsent(false);else if(location.hash==='#localBgm52'&&anchor)openConsent(true)
}
function select(ctx,dest,id,volume){if(!/\/(?:game|games)\.html$/.test(location.pathname)||choice!=='accepted'){player.stop(true);return false}return player.select(ctx,dest,items.get(id),volume)}
const arcadeRouter=createRouter(),starRouter=createRouter();
function chooseRole(game,scene){return arcadeRouter(game+':'+scene,roleFor(game,scene),items)}
function chooseStarRole(cue,state){return starRouter(String(cue),starRole(cue,state),items)}
window.OfflineGameBgm52={select,stop:player.stop,duck:player.duck,playing:()=>!!player.active(),roleFor:chooseRole,starRole:chooseStarRole,allowed,openConsent,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},setPanelVisible:v=>{panelVisible=!!v;if(panel)panel.hidden=!panelVisible},refresh};
document.addEventListener('visibilitychange',()=>{if(document.hidden)player.stop(true);else void refresh()});
window.addEventListener('pagehide',()=>player.stop(true));window.addEventListener('pageshow',e=>{if(e.persisted)void refresh()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
void refresh()
})();
