/* Optional local-only game background music. No third-party audio is distributed. */
(()=>{'use strict';
const tracks=[
 {id:'garden',title:'garden',author:'稿屋 隆',url:'https://opentracks.com/bgm/detail/146',use:'各ゲームのタイトル'},
 {id:'trick',title:'Trick style',author:'まんぼう二等兵',url:'https://opentracks.com/bgm/detail/10367',use:'通常プレイ',start:12,end:223.862},
 {id:'pursuit',title:'追跡者',author:'まんぼう二等兵',url:'https://opentracks.com/bgm/detail/5160',use:'爆発王・夜の緊張場面',start:15.428,end:139.714}
];
const roles=(game,scene)=>scene==='title'?'garden':scene==='night'||(scene==='play'&&game==='bomber')?'pursuit':['play','day','vote'].includes(scene)?'trick':null;
const maxSize=32*1024*1024, level=.10, fade=.8;
let dbPromise,items=new Map(),current=null,pending=null,wanted=null,revision=0,refreshRun=()=>{},panel,agreement,status;
const rows=new Map();
function db(){if(!dbPromise)dbPromise=new Promise((ok,no)=>{try{const r=indexedDB.open('offline-game-bgm52',1);r.onupgradeneeded=()=>{r.result.createObjectStore('tracks',{keyPath:'id'})};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('保存領域が使用中'))}catch(e){no(e)}}).catch(e=>{dbPromise=null;throw e});return dbPromise}
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('tracks',mode);let r;try{r=fn(t.objectStore('tracks'))}catch(e){t.abort();no(e);return}t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('保存中断'))})}
function eligible(file){return !!file&&file.size>0&&file.size<=maxSize&&(/\.mp3$/i.test(file.name)||file.type==='audio/mpeg')}
function syncUI(){for(const [id,row] of rows){const entry=items.get(id);row.info.textContent=entry?'端末に保存済み・'+(entry.blob.size/1048576).toFixed(1)+' MB':'未設定（オリジナルBGMを使用）';row.remove.disabled=!entry;row.file.disabled=!agreement?.checked}}
function message(s){if(status)status.textContent=s}
async function refresh(){try{const list=await tx('readonly',s=>s.getAll());items=new Map(list.filter(x=>tracks.some(t=>t.id===x.id)&&x.blob instanceof Blob).map(x=>[x.id,x]));syncUI();refreshRun()}catch{message('端末の音源保存領域を開けません。既存BGMで動作します。')}}
function ramp(g,v,ctx,seconds){const t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+seconds)}
function cleanup(x){if(!x||x.closed)return;x.closed=true;clearTimeout(x.timer);x.audio.pause();x.audio.removeAttribute('src');x.audio.load();try{x.source.disconnect();x.gain.disconnect()}catch{}URL.revokeObjectURL(x.url)}
function retire(x,immediate){if(!x)return;if(immediate){cleanup(x);return}ramp(x.gain.gain,0,x.ctx,fade);x.timer=setTimeout(()=>cleanup(x),(fade+.1)*1000)}
function cancelPending(){if(pending){cleanup(pending);pending=null}}
function stop(immediate=false){revision++;wanted=null;cancelPending();if(current){ramp(current.bus.gain,.10,current.ctx,immediate?0:.15);retire(current,immediate);current=null}}
function start(ctx,dest,bus,game,scene,enabled){if(panel)panel.hidden=scene!=='list';const id=enabled&&!document.hidden?roles(game,scene):null;const entry=id&&items.get(id);if(!entry){stop();ramp(bus.gain,.10,ctx,.15);return}
 if(current?.entry===entry&&current.ctx===ctx&&!current.closed){wanted={ctx,dest,bus,game,scene,enabled};return}
 wanted={ctx,dest,bus,game,scene,enabled};if(pending?.entry===entry&&pending.ctx===ctx)return;
 const tag=++revision;cancelPending();const old=current;let x;
 try{const audio=new Audio();audio.preload='metadata';audio.loop=true;const url=URL.createObjectURL(entry.blob);const gain=ctx.createGain();gain.gain.value=0;gain.connect(dest);const source=ctx.createMediaElementSource(audio);source.connect(gain);x={audio,url,gain,source,ctx,bus,entry,id,closed:false,timer:0};pending=x;
 const meta=tracks.find(t=>t.id===id);audio.addEventListener('timeupdate',()=>{if(meta.end&&audio.duration>=meta.end&&audio.currentTime>=meta.end)audio.currentTime=meta.start});
 audio.addEventListener('error',()=>{if(pending===x){pending=null;cleanup(x)}if(current===x){current=null;cleanup(x);ramp(bus.gain,.10,ctx,.15)}});
 audio.src=url;Promise.resolve(audio.play()).then(()=>{if(tag!==revision||pending!==x||document.hidden){cleanup(x);return}pending=null;current=x;if(old&&old!==x)retire(old,false);ramp(bus.gain,0,ctx,.25);ramp(gain.gain,level,ctx,fade)},()=>{if(pending===x)pending=null;cleanup(x);if(!current)ramp(bus.gain,.10,ctx,.15)});
 }catch{if(x)cleanup(x);pending=null;if(!current)ramp(bus.gain,.10,ctx,.15)}
}
function retry(){if(wanted&&!pending&&!current){const w=wanted;start(w.ctx,w.dest,w.bus,w.game,w.scene,w.enabled)}}
function duck(){if(!current)return;const x=current,t=x.ctx.currentTime,g=x.gain.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(level*.6,t+.04);g.linearRampToValueAtTime(level,t+.4)}
function node(tag,txt){const e=document.createElement(tag);if(txt)e.textContent=txt;return e}
function mount(){const anchor=document.getElementById('intro37');if(!anchor)return;panel=node('details');panel.id='localBgm52';panel.style.cssText='margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px;line-height:1.5;';panel.append(node('summary','ゲームBGM・楽曲クレジット'));
 panel.append(node('p','公式配布元から自分で入手したMP3を端末内に保存します。未設定時は既存BGMが流れます。通信・アップロード・公開リポジトリへの音源保存は行いません。保存後はオフラインで再生できます。'));
 const terms=node('p','利用条件：楽曲はゲーム内BGMとしてのみ使用してください。抽出・複製してゲーム外で利用すること、再配布・販売することは禁止します。違反が確認された場合、対象音源の提供停止など適切な措置を行います。');
 const license=node('a','OpenTracks 音源利用ライセンス');license.href='https://opentracks.com/help/articles/license/';license.target='_blank';license.rel='noopener noreferrer';terms.append(' ',license);panel.append(terms);
 const label=node('label');agreement=node('input');agreement.type='checkbox';label.append(agreement,' 利用条件に同意し、公式配布元で取得した指定の音源だけを登録する');panel.append(label);agreement.onchange=syncUI;
 for(const t of tracks){const row=node('section');row.style.cssText='margin-top:12px;padding-top:10px;border-top:1px solid currentColor;';const a=node('a',t.title+' / '+t.author);a.href=t.url;a.target='_blank';a.rel='noopener noreferrer';row.append(a,node('p','使用場面：'+t.use));const info=node('p'),file=node('input'),remove=node('button','端末から削除');file.type='file';file.accept='.mp3,audio/mpeg';file.disabled=true;file.setAttribute('aria-label',t.title+' のMP3を登録');remove.type='button';remove.disabled=true;row.append(info,file,remove);rows.set(t.id,{info,file,remove});panel.append(row);
 file.onchange=async()=>{const f=file.files?.[0];file.value='';if(!agreement.checked||!f)return;if(!eligible(f)){message('MP3（32MB以下）を選んでください。');return}try{await tx('readwrite',s=>s.put({id:t.id,blob:f}));message(t.title+' を端末に保存しました。');await refresh()}catch{message('保存できません。空き容量やブラウザの設定を確認してください。')}};
 remove.onclick=async()=>{try{await tx('readwrite',s=>s.delete(t.id));message(t.title+' を削除しました。');await refresh()}catch{message('削除できませんでした。')}};
 }
 status=node('p');status.setAttribute('role','status');panel.append(status);anchor.after(panel);syncUI();void refresh();
}
window.OfflineGameBgm52={start,stop,retry,duck,roles,eligible,playing:()=>!!current&&!current.closed,registerRefresh:fn=>{refreshRun=fn}};
mount();
})();
