/* Device-local, optional BGM shared by OFFLINE. No external audio distributed. */
(function(){'use strict';
const tracks=[
{id:'garden',title:'garden',author:'稿屋 隆',url:'https://opentracks.com/bgm/detail/146',use:'机・タイトル'},
{id:'trick',title:'Trick style',author:'まんぼう二等兵',url:'https://opentracks.com/bgm/detail/10367',use:'通常プレイ'},
{id:'pursuit',title:'追跡者',author:'まんぼう二等兵',url:'https://opentracks.com/bgm/detail/5160',use:'爆発王・ボス・夜'}
];
function roleFor(game,scene){if(['title','list','menu'].includes(scene))return 'garden';if(scene==='boss'||scene==='night'||(scene==='play'&&game==='bomber'))return 'pursuit';return ['play','day','vote','field','practice'].includes(scene)?'trick':null}
function starRole(cue,state){if(['musiclab','soundlab'].includes(state)||!cue||['13:field','16:boss','win','lose','clear'].includes(cue))return null;if(cue==='menu')return 'garden';if(cue==='practice'||/^\d+:field$/.test(cue))return 'trick';return /^\d+:boss$/.test(cue)?'pursuit':null}
function eligible(f){return !!f&&f.size>0&&f.size<=32*1024*1024&&(/\.mp3$/i.test(f.name||'')||f.type==='audio/mpeg')}
function decode(ctx,entry){return entry.blob.arrayBuffer().then(data=>new Promise((ok,no)=>{try{const p=ctx.decodeAudioData(data,ok,no);if(p&&p.then)p.then(ok,no)}catch(e){no(e)}}))}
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
if(typeof module==='object'&&module.exports)module.exports={roleFor,starRole,eligible,createPlayer};
if(typeof window==='undefined'||typeof document==='undefined')return;
let dbPromise,items=new Map(),panel,agreement,status,loaded=false,storageError=false,panelVisible=true,operation='',queued=false;
const rows=new Map(),listeners=new Set();
function notify(){if(queued)return;queued=true;Promise.resolve().then(()=>{queued=false;syncUI();for(const fn of listeners){try{fn()}catch(e){console.warn('BGM observer',e)}}})}
const player=createPlayer(decode,notify,()=>document.hidden);
function db(){
 if(!dbPromise)dbPromise=new Promise((ok,no)=>{try{const r=indexedDB.open('offline-game-bgm52',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('tracks'))r.result.createObjectStore('tracks',{keyPath:'id'})};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('保存領域が使用中'))}catch(e){no(e)}}).catch(e=>{dbPromise=null;throw e});
 return dbPromise
}
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('tracks',mode);let r;try{r=fn(t.objectStore('tracks'))}catch(e){t.abort();no(e);return}t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('保存中断'))})}
async function refresh(){
 try{const list=await tx('readonly',s=>s.getAll()),next=new Map();
 for(const x of list){if(!tracks.some(t=>t.id===x.id)||!x.blob||typeof x.blob.arrayBuffer!=='function'||!eligible(x.blob))continue;const before=items.get(x.id);next.set(x.id,before&&before.savedAt===x.savedAt&&before.blob.size===x.blob.size&&before.blob.name===x.blob.name?before:x)}
 items=next;storageError=false
 }catch{storageError=true}finally{loaded=true;notify()}
}
function syncUI(){
 for(const [id,row] of rows){const x=items.get(id);row.info.textContent=x?'端末に保存済み・'+(x.blob.size/1048576).toFixed(1)+' MB':loaded?'未登録（既存BGMを使用）':'確認中';row.file.disabled=!agreement.checked;row.remove.disabled=!x}
 if(status){const active=tracks.find(t=>t.id===player.active());const state=storageError?'保存領域を開けません。既存BGMを使用します。':active?'再生中：'+active.title+' / '+active.author:player.failed()?'登録音源の再生に失敗。既存BGMに戻しました。':loaded?'登録済み '+items.size+' / '+tracks.length+' 曲。未登録の場面は既存BGMです。':'端末内音源を確認中。';status.textContent=[operation,state].filter(Boolean).join(' ')}
}
function node(tag,txt){const e=document.createElement(tag);if(txt)e.textContent=txt;return e}
async function validate(file){if(!eligible(file))throw Error('MP3（32MB以下）を選んでください。');const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext,AC=window.AudioContext||window.webkitAudioContext;let ctx;try{ctx=Offline?new Offline(1,1,24000):AC?new AC():null;if(!ctx)throw Error('音声形式を確認できません');const b=await decode(ctx,{blob:file});if(!valid(b))throw Error('1秒〜10分の音声を選んでください。')}finally{if(ctx&&ctx.close)await ctx.close().catch(()=>{})}}
function mount(){
 if(panel)return;const anchor=document.getElementById('intro37');if(!anchor)return;
 panel=node('details');panel.id='localBgm52';panel.hidden=!panelVisible;panel.style.cssText='margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px;line-height:1.55';panel.open=location.hash==='#localBgm52';panel.append(node('summary','BGMの設定・クレジット'));
 panel.append(node('p','公式配布元から取得した指定MP3を一度だけ登録すると、机・ミニゲーム・STAR COREで共通利用できます。音源は端末内にだけ保存し、ネットへの送信や素材の再配布は行いません。未登録でも既存のオリジナルBGMが鳴ります。'));
 const terms=node('p','利用規約：ゲーム・アプリ内のBGMとしてだけ使用してください。音源の抽出、別用途への転用、再配布・販売は禁止します。違反時は利用停止・対象音源の削除などの対応を行います。');
 const license=node('a','OpenTracks のゲーム利用条件（公式）');license.href='https://opentracks.com/help/articles/game_trpg/';license.target='_blank';license.rel='noopener noreferrer';terms.append(' ',license);panel.append(terms);
 const label=node('label');agreement=node('input');agreement.type='checkbox';label.append(agreement,' 利用条件に同意し、公式配布元から取得した指定曲のみ登録する');panel.append(label);agreement.onchange=syncUI;
 for(const t of tracks){
  const row=node('section');row.style.cssText='margin-top:12px;padding-top:10px;border-top:1px solid currentColor';
  const a=node('a',t.title+' / '+t.author+' — 公式ダウンロード');a.href=t.url+'/download';a.target='_blank';a.rel='noopener noreferrer';row.append(a,node('p','使用場面：'+t.use));
  const info=node('p'),file=node('input'),remove=node('button','端末から削除');file.type='file';file.accept='.mp3,audio/mpeg';file.setAttribute('aria-label',t.title+' のMP3を登録');remove.type='button';row.append(info,file,remove);rows.set(t.id,{info,file,remove});panel.append(row);
  file.onchange=async()=>{const f=file.files&&file.files[0];file.value='';if(!agreement.checked||!f)return;operation='音源を検証しています。';syncUI();try{await validate(f);if(!agreement.checked)throw Error('登録には同意が必要です');await tx('readwrite',s=>s.put({id:t.id,blob:f,savedAt:Date.now()}));operation=t.title+' を保存しました。';await refresh()}catch(e){operation='登録できません：'+String(e.message||e);syncUI()}};
  remove.onclick=async()=>{try{await tx('readwrite',s=>s.delete(t.id));operation=t.title+' を削除しました。';await refresh()}catch{operation='削除できませんでした。';syncUI()}};
 }
 status=node('p');status.setAttribute('role','status');panel.append(status);anchor.after(panel);syncUI();if(panel.open&&panel.scrollIntoView)panel.scrollIntoView({block:'nearest'})
}
window.OfflineGameBgm52={select:(ctx,dest,id,volume)=>player.select(ctx,dest,items.get(id),volume),stop:player.stop,duck:player.duck,playing:()=>!!player.active(),roleFor,starRole,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},setPanelVisible:v=>{panelVisible=!!v;if(panel)panel.hidden=!panelVisible},refresh};
document.addEventListener('visibilitychange',()=>{if(document.hidden)player.stop(true);else void refresh()});
window.addEventListener('pagehide',()=>player.stop(true));window.addEventListener('pageshow',e=>{if(e.persisted)void refresh()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
void refresh()
})();
