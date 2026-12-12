/* OFFLINE optional game BGM. Only approvedPack entries can be saved or played. */
(function(){'use strict';
// Game tracks; only entries in approvedPack are enabled.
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
    "url": "https://opentracks.com/bgm/detail/182",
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
    "id": "morning",
    "title": "Morning",
    "author": "しゃろう",
    "url": "https://opentracks.com/bgm/detail/2445",
    "group": "menu"
  },
  {
    "id": "summer",
    "title": "SUMMER TRIANGLE",
    "author": "しゃろう",
    "url": "https://opentracks.com/bgm/detail/12983",
    "group": "play"
  },
  {
    "id": "pastel",
    "title": "パステルハウス",
    "author": "かずち",
    "url": "https://opentracks.com/bgm/detail/1021",
    "group": "menu"
  },
  {
    "id": "tenseness",
    "title": "Tenseness",
    "author": "山口 壮",
    "url": "https://opentracks.com/bgm/detail/2064",
    "group": "boss"
  },
  {
    "id": "irish",
    "title": "爽やかなアイリッシュ的なBGM",
    "author": "鷹尾まさき",
    "url": "https://opentracks.com/bgm/detail/1836",
    "group": "play"
  },
  {
    "id": "afternoon",
    "title": "昼下がりのお遊戯的なBGM",
    "author": "鷹尾まさき",
    "url": "https://opentracks.com/bgm/detail/3442",
    "group": "menu"
  },
  {
    "id": "nighttrain",
    "title": "夜行列車を待つ",
    "author": "かずち",
    "url": "https://opentracks.com/bgm/detail/3545",
    "group": "menu"
  },
  {
    "id": "south",
    "title": "South Wind",
    "author": "FLASH☆BEAT",
    "url": "https://opentracks.com/bgm/detail/9297",
    "group": "play"
  }
];
const approvedPack=Object.freeze([{"id":"garden","file":"bgm-pack-garden.bin","size":1347234,"audioSize":1348996,"sha256":"942091855e7eee53633df70bfb4f59fc8ecd62ab6450ecb30c47661fcd080545","sourceSha256":"ab26060c5dda09c0ad5263d3995e646666d797a6714f7868db380ac43c854875","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"trick","file":"bgm-pack-trick.bin","size":10205681,"audioSize":10388312,"sha256":"79a95d4997a7a136aedaa3ee6316328d1a3c403a093120c78ba8873e9d36505b","sourceSha256":"caf6631e8994950ede09440802831c59cab2ead838f2b4b8a170b992668c998f","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"pursuit","file":"bgm-pack-pursuit.bin","size":7057322,"audioSize":7421072,"sha256":"8ee3025fac435b2616d413fe2b9c4f2e8e68bb03b12f60e71141adbf5773890e","sourceSha256":"669c87c955c70b648913d1de9700ef1184b8bb37e6fffc44ede385422249df07","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"clap","file":"bgm-pack-clap.bin","size":5056958,"audioSize":5083056,"sha256":"0cbf150c870733f1faf925b813d580eecb8718ecb414f120a278a1ce7168130a","sourceSha256":"0d76cb6cecd0652a38e347ecf2a4a915837a31a04267766ba773b3fc980390ef","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"factory","file":"bgm-pack-factory.bin","size":4761034,"audioSize":4924299,"sha256":"01bb91330de35afe5992a4f9345df64f1c081f9f2a6fadcc6dc0dda2339ca382","sourceSha256":"a5efe4edc2977450142bf22dc89f17bfc73f93645f2847a87d8be59556dc207d","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"japan","file":"bgm-pack-japan.bin","size":3874804,"audioSize":3902332,"sha256":"ca62092d4179ad26f4e5d43a3267457a8b1bd8f90747a8020db2e9c39ac93f0c","sourceSha256":"2b49c34db1b08c5d10d714ce40428df92e601d88d76cca5016996ab6c36ed9db","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"walk","file":"bgm-pack-walk.bin","size":3330239,"audioSize":3629056,"sha256":"a1ae191cb8ef3571f31019315832787bc16321ba8b000edfe65a5c2986c718a3","sourceSha256":"795b29166a69159bbe271deea62044c92fa4d25b9faef73fb5a44ac0df8b26e9","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"light","file":"bgm-pack-light.bin","size":3986490,"audioSize":4129020,"sha256":"a4c03ad6323a627556746225de9b25fda63ae2fe0cd3a06fa02c4d71f5ed352b","sourceSha256":"1b5fcee12d74841e2ffdba1096758dcb66e41c601d259d69296d52dad530ce5e","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"thief","file":"bgm-pack-thief.bin","size":3125003,"audioSize":3409785,"sha256":"c3004164b15321e979162d5ac606bcd63cd1c24fa5ff3fc6eb793cf71edd51db","sourceSha256":"e06cdec50b3fe7e7a0c99fe2446283fbbda50258c9e8e62c85e7cdb88ffc2205","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"traveler","file":"bgm-pack-traveler.bin","size":3721378,"audioSize":3743816,"sha256":"e4160708814fede2315c101a3a40a71181520509803edb9e3f5480509e2278c3","sourceSha256":"1c2ec539642a7162988f4e959e4451fd4f89a7375ce4fed76610e8d503cd9dd9","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"morning","file":"bgm-pack-morning.bin","size":5838878,"audioSize":6611648,"sha256":"099f56ed17c2abb53405fd073215060a200091f1989a552579a44861700ee80b","sourceSha256":"bd0b4b68c754f85a2091c352bd7273d4a108d7a65f144135d92d9aaa1e84b437","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"summer","file":"bgm-pack-summer.bin","size":4117341,"audioSize":5131258,"sha256":"8d8dd0aaca2a1511afc52b581865435d5305694ca47c3162d867dec4c8a2a9b3","sourceSha256":"2b821aa301e4867856bcbc994af83a52652b38dd59e4fc5b0704e0e81f4459fe","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"pastel","file":"bgm-pack-pastel.bin","size":5089486,"audioSize":5125888,"sha256":"a7c91a49fc79796067da82e32d88a2bd424cf01f5a8ec5195ddbc5a7f8818d54","sourceSha256":"4ea51334aae039354e4d288a0a2b3123c28747b65fee1914b8c0fd560ebe71ea","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"tenseness","file":"bgm-pack-tenseness.bin","size":3735664,"audioSize":4528421,"sha256":"d1e419c4219db89171d61af1291aafdf45d6c7c2dba1ed4e735f239751d9179d","sourceSha256":"fcc17c61a9b6fe132015e151d31e2ddcc293a5b10b1f4812fb78965c779ffa50","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"irish","file":"bgm-pack-irish.bin","size":3199502,"audioSize":3458897,"sha256":"cdc2eca20af5369ec8da046b9d5279b72b380d8513fde3b5075c28684ce78d1a","sourceSha256":"32ea63d5681cf0f5e2d70c7e27ade6d4bfb5fc5d4e3b4b21ded71f639c850023","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"afternoon","file":"bgm-pack-afternoon.bin","size":3504840,"audioSize":3824607,"sha256":"aa9afff8ef9d5bd81bbb7288794ec88242194cf677392f1341d213fcd3170784","sourceSha256":"dd0d50df5ed054c92e83ef9c7c33cfd70a4b94c8b515e926843563432f8e00ed","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"nighttrain","file":"bgm-pack-nighttrain.bin","size":2213748,"audioSize":2406016,"sha256":"adaca39a071cf121a2ac8665af6cfa47fa89fe5a6a5c1644eba57dc379744782","sourceSha256":"f98a5d1ac925d09046480e8d336ea941dd062718520156bc1656c92775d03735","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"},{"id":"south","file":"bgm-pack-south.bin","size":3595736,"audioSize":3604064,"sha256":"6ff8f2738199d1813c8bb08f317f61fd4dc2265c51d574af940df03791ca93fa","sourceSha256":"95b2dd3bc00eae771badfdff79b65c812c1346d43b719a0df62c99424ce1ead8","authorization":"User-supplied copy; game integration only under OpenTracks terms. Official byte-for-byte match not independently confirmed.","compression":"gzip"}]);
const packVersion='4.1.68';
const choiceKey='offline-bgm-consent-2026-12-v2-'+(approvedPack.length?approvedPack.map(p=>p.id+'-'+p.sha256.slice(0,12)).join('_'):'empty');
const musicAllowed=x=>x==='accepted';
const defaultOn=(value,off)=>value!==off;
// One shared BGM-only attenuation, independent of SE and individual game sliders.
function bgmLevel(value){return value===null||value===''||!Number.isFinite(Number(value))?40:Math.max(0,Math.min(100,Number(value)))}
function bgmOutput(volume,id,level=40){const v=Math.max(0,Math.min(1,Number(volume)||0));return (calmTrackIds.has(id)?Math.min(v,.15):v)*bgmLevel(level)/100}
const preferenceOn=(choice,value,off)=>choice!=='declined'&&defaultOn(value,off);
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
const gameTracks=Object.freeze({"mine":"nighttrain","hoshiken":"factory","pinball":"trick","breakout":"traveler","bomber":"factory","cards":"afternoon","reversi":"nighttrain","shogi":"nighttrain","air":"summer","magnet":"south","fall":"nighttrain","germs":"afternoon","merge":"nighttrain","tic":"nighttrain","memory":"afternoon","wolf":"thief","guess":"nighttrain","dice":"afternoon","coin":"afternoon"});
const titleTracks=Object.freeze({...gameTracks,pinball:'clap',breakout:'light',bomber:'pursuit'});
const calmGames=new Set(["mine","cards","reversi","shogi","fall","germs","merge","tic","memory","guess","dice","coin","wolf"]);
const calmTrackIds=new Set(["nighttrain","afternoon","thief"]);
const calmScenes=new Set(["lobby","title","menu","play","day","night","vote","win","lose","result","boss","field","practice"]);
// Slow game scenes may only select non-urgent tracks. Missing audio stays silent.
const starFields=['light','trick','south','irish','japan','traveler','summer','light','trick','south','summer','traveler','south','japan','light','pursuit'];
const starBosses=['pursuit','factory','tenseness','pursuit','factory','trick','pursuit','light','tenseness','factory','pursuit','trick','factory','tenseness','pursuit','pursuit'];
function pickTrack(base,entries){return entries.has(base)?base:null}
function menuPick(base,entries){return [base,'garden','afternoon','nighttrain','morning','pastel','walk'].find(id=>entries.has(id))||null}
function roleFor(game,scene){if(scene==='home')return 'garden';if(scene==='list')return 'pastel';if(calmGames.has(game)){if(!calmScenes.has(scene))return null;if(scene==='lobby')return 'afternoon';const id=game==='wolf'&&['night','vote','win','lose','result'].includes(scene)?'nighttrain':gameTracks[game];return calmTrackIds.has(id)?id:null}if(scene==='lobby')return 'morning';if(scene==='title'||scene==='menu')return titleTracks[game]||'garden';if(['win','lose','result'].includes(scene))return scene==='win'?'clap':scene==='lose'?'nighttrain':'pastel';if(scene==='boss')return 'pursuit';if(scene==='night'||scene==='vote')return 'tenseness';if(scene==='day')return gameTracks[game]||'pastel';return ['play','field','practice'].includes(scene)?gameTracks[game]||'pastel':null}
function starRole(cue,state){if(!cue||['musiclab','soundlab'].includes(state))return null;if(cue==='menu')return 'walk';if(cue==='practice')return 'garden';if(cue==='win')return 'clap';if(cue==='lose')return 'nighttrain';if(cue==='clear')return 'morning';if(cue==='suite')return null;const m=/^(\d+):(field|boss)$/.exec(cue);if(!m)return null;return (m[2]==='boss'?starBosses:starFields)[Math.max(0,Number(m[1])-1)%16]}
function createRouter(){return (_key,base,entries)=>pickTrack(base,entries)}
function eligible(f){return !!f&&f.size>0&&f.size<=32*1024*1024&&(/\.mp3$/i.test(f.name||'')||f.type==='audio/mpeg')}
function audioSession(nav,on){try{if(nav?.audioSession)nav.audioSession.type=on?'playback':'auto'}catch{}}
function decode(ctx,entry){return entry.blob.arrayBuffer().then(data=>{if(entry.compression==='gzip'){const p=approvedPack.find(x=>x.id===entry.id&&x.sha256===entry.packHash);if(!p)throw Error('音源情報が一致しません');return unpackAudio(data,p).buffer}return data}).then(async data=>{const decodeWith=(c,bytes)=>new Promise((ok,no)=>{try{const p=c.decodeAudioData(bytes,ok,no);if(p&&p.then)p.then(ok,no)}catch(e){no(e)}});try{return await decodeWith(ctx,data.slice(0))}catch(e){const AC=typeof window!=='undefined'&&(window.OfflineAudioContext||window.webkitOfflineAudioContext);if(!AC)throw e;return decodeWith(new AC(1,1,24000),data)}})}
function valid(b){return b&&Number.isFinite(b.duration)&&b.duration>=1&&b.duration<=600}
function createPlayer(loader=decode,changed=()=>{},hidden=()=>false){
 let request=null,current=null;
 const retiring=new Set(),clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
 function ramp(x,v,dt){const g=x.gain.gain,t=x.ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+dt);x.level=v}
 function dispose(x,stop=true){if(!x||x.dead)return;x.dead=true;retiring.delete(x);if(current===x)current=null;try{if(stop)x.source.stop()}catch{}try{x.source.disconnect();x.gain.disconnect()}catch{}}
 function retire(x,immediate){if(!x||x.dead)return;if(current===x)current=null;if(immediate||x.ctx.state!=='running'){dispose(x);return}retiring.add(x);try{ramp(x,0,.8);x.source.stop(x.ctx.currentTime+.82)}catch{dispose(x)}}
 function stop(immediate=false){const had=!!request||!!current;request=null;retire(current,immediate);if(immediate)for(const x of [...retiring])dispose(x);if(had)changed()}
 function fail(r,error){if(request!==r)return;r.failed=true;r.error=String(error?.message||error||'音源デコード失敗').slice(0,160);r.buffer=null;retire(current,false);changed()}
 function begin(r){
  if(request!==r||r.failed||!r.buffer||hidden()||r.ctx.state!=='running')return;
  if(current&&current.entry===r.entry&&current.ctx===r.ctx&&current.dest===r.dest)return;
  let source,gain;
  try{
   source=r.ctx.createBufferSource();gain=r.ctx.createGain();source.buffer=r.buffer;source.loop=true;source.loopStart=0;source.loopEnd=r.buffer.duration;gain.gain.value=0;source.connect(gain);gain.connect(r.dest);
   const x={ctx:r.ctx,dest:r.dest,entry:r.entry,source,gain,level:0,dead:false};
   source.onended=()=>{const was=current===x;dispose(x,false);if(was){if(request===r)r.failed=true;changed()}};
   source.start(r.ctx.currentTime+.015);const previous=current;current=x;r.buffer=null;retire(previous,false);ramp(x,r.volume,.8);changed();
  }catch(e){try{if(source){source.stop();source.disconnect()}if(gain)gain.disconnect()}catch{}fail(r,e)}
 }
 function select(ctx,dest,entry,volume){
  if(!ctx||!dest||!entry||hidden()||volume<=0){stop(true);return false}
  if(request&&request.ctx===ctx&&request.dest===dest&&request.entry===entry){
   request.volume=clamp(volume);
   if(current&&current.entry===entry&&current.ctx===ctx&&current.dest===dest){if(Math.abs(current.level-request.volume)>.003)ramp(current,request.volume,.12)}
   else if(request.buffer)begin(request);
   return !!current&&current.ctx===ctx&&ctx.state==='running'
  }
  const r={ctx,dest,entry,volume:clamp(volume),buffer:null,failed:false};request=r;
  if(current&&(current.ctx!==ctx||current.dest!==dest||calmTrackIds.has(entry.id)&&!calmTrackIds.has(current.entry.id)))retire(current,true);
  if(calmTrackIds.has(entry.id))for(const x of [...retiring])if(!calmTrackIds.has(x.entry.id))dispose(x);
  Promise.resolve().then(()=>loader(ctx,entry)).then(b=>{if(request!==r)return;if(!valid(b)){fail(r,'音源の長さが不正');return}r.buffer=b;begin(r)},error=>fail(r,error));
  return !!current&&current.ctx===ctx&&ctx.state==='running'
 }
 function duck(){if(!current||current.ctx.state!=='running')return;const x=current,g=x.gain.gain,t=x.ctx.currentTime,v=x.level;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v*.6,t+.04);g.linearRampToValueAtTime(v,t+.4)}
 return {select,stop,duck,active:()=>current&&!current.dead&&current.ctx.state==='running'?current.entry.id:null,failed:()=>!!(request&&request.failed),failure:()=>request?.failed?{id:request.entry.id,error:request.error||'再生停止'}:null}
}
if(typeof module==='object'&&module.exports)module.exports={roleFor,starRole,eligible,createPlayer,validPack,musicAllowed,pickTrack,tracks,approvedPack,packHeader,unpackAudio,createRouter,defaultOn,preferenceOn,menuPick,audioSession,bgmLevel,bgmOutput};
if(typeof window==='undefined'||typeof document==='undefined')return;
let dbPromise,items=new Map(),panel,status,loaded=false,storageError=false,panelVisible=true,queued=false,choice='pending',dialog,accept,original,info,job,off,closeBtn,removeBtn,saveTarget,saveTargetHelp,settingsMode=false,actionBusy=false;
try{const x=localStorage.getItem(choiceKey)||localStorage.getItem("offline-bgm-consent-2026-12-v2-burning-3beec64f9873_garden-942091855e7e_trick-79a95d4997a7_pursuit-8ee3025fac43_clap-0cbf150c8707_factory-01bb91330de3_japan-ca62092d4179_walk-a1ae191cb8ef_light-a4c03ad6323a_thief-c3004164b153_traveler-e4160708814f_morning-099f56ed17c2_summer-8d8dd0aaca2a_pastel-a7c91a49fc79_tenseness-d1e419c4219d_irish-cdc2eca20af5_afternoon-aa9afff8ef9d_nighttrain-adaca39a071c_south-6ff8f2738199");if(['accepted','declined'].includes(x)){choice=x;localStorage.setItem(choiceKey,x)}}catch{}
const listeners=new Set();let musicLevel=40;try{musicLevel=bgmLevel(localStorage.getItem('offline-bgm-master-volume'))}catch{}
const levelControls=new Set();
function setBgmLevel(value){musicLevel=bgmLevel(value);try{localStorage.setItem('offline-bgm-master-volume',String(musicLevel))}catch{}for(const c of levelControls){c.input.value=String(musicLevel);c.out.textContent=musicLevel+'%'}notify();return musicLevel}
function volumeControl(){const label=node('label','共通BGM音量 '),input=node('input'),out=node('output',musicLevel+'%');input.type='range';input.min='0';input.max='100';input.step='5';input.value=String(musicLevel);input.setAttribute('aria-label','共通BGM音量');input.style.cssText='width:100%;display:block;';label.style.cssText='display:block;margin:12px 0;';label.append(out,input);input.oninput=()=>setBgmLevel(input.value);levelControls.add({input,out});return label}
function notify(){if(queued)return;queued=true;Promise.resolve().then(()=>{queued=false;syncUI();for(const fn of listeners){try{fn()}catch(e){console.warn('BGM observer',e)}}})}
const badMenuTracks=new Set();let sessionReset=false,sessionTimer=null,lastError='';
const player=createPlayer(decode,notify,()=>document.hidden);
function sessionOn(){if(!sessionReset&&allowed()&&!document.hidden)audioSession(navigator,true)}
function stopMusic(immediate=true){player.stop(immediate);if(immediate)audioSession(navigator,false)}
function retryMusic(){badMenuTracks.clear();lastError='';player.stop(true);sessionReset=true;try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}clearTimeout(sessionTimer);sessionTimer=setTimeout(()=>{sessionReset=false;sessionOn();notify()},0);notify()}
function db(){
 if(!dbPromise)dbPromise=new Promise((ok,no)=>{try{const r=indexedDB.open('offline-game-bgm52',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('tracks'))r.result.createObjectStore('tracks',{keyPath:'id'})};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbPromise=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('保存領域が使用中'))}catch(e){no(e)}}).catch(e=>{dbPromise=null;throw e});
 return dbPromise
}
async function tx(mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('tracks',mode);let r;try{r=fn(t.objectStore('tracks'))}catch(e){t.abort();no(e);return}t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('保存中断'))})}
async function refresh(){
 try{await tx('readwrite',s=>s.delete('burning'));const list=await tx('readonly',s=>s.getAll()),next=new Map();
 for(const x of list){const p=approvedPack.find(t=>t.id===x.id&&t.sha256===x.packHash);if(!p||!x.blob||typeof x.blob.arrayBuffer!=='function')continue;if(p.compression==='gzip'?(x.compression!=='gzip'||x.blob.size!==p.size):(!eligible(x.blob)||x.blob.size!==p.audioSize))continue;const before=items.get(x.id);next.set(x.id,before&&before.packHash===x.packHash?before:x)}
 items=next;storageError=false
 }catch{storageError=true}finally{loaded=true;notify()}
}
function allowed(){return musicAllowed(choice)}
function preferred(key,off){let value=null;try{value=localStorage.getItem(key)}catch{}return preferenceOn(choice,value,off)}
function allSaved(){return loaded&&!storageError&&approvedPack.length>0&&approvedPack.every(p=>items.has(p.id))}
function syncUI(){if(status){const active=tracks.find(t=>t.id===player.active());status.textContent=choice==='pending'?'BGM：ON（初回利用同意・保存が必要）':!allowed()?'BGM：オフ':storageError?'BGM：保存領域を開けません':active?'再生中：'+active.title:lastError?'再生エラー：'+lastError:!loaded?'保存音源を確認中':items.size?'追加BGM：'+items.size+'曲保存済み（再生準備中）':'追加BGM：未保存'}if(dialog?.open)update()}
function node(tag,txt){const e=document.createElement(tag);if(txt)e.textContent=txt;return e}
function link(text,href){const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function button(text,fn){const x=node('button',text);x.type='button';x.onclick=fn;return x}
function setChoice(x){choice=x;try{localStorage.setItem(choiceKey,x);localStorage.setItem('offline-desk-bgm31',allowed()?'on':'off');localStorage.setItem('offline-game-music392',allowed()?'yes':'no');localStorage.setItem('starcore-bgm-muted',allowed()?'0':'1')}catch{}if(choice!=='accepted')player.stop(true);notify();window.dispatchEvent(new Event('offline-bgm-choice'))}
function close(){if(dialog?.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')}}
function cancelJob(){if(job){job.abort();job=null}}
function decline(){cancelJob();setChoice('declined');close();update()}
function dismiss(){cancelJob();if(choice==='pending')setChoice('declined');close();update()}
function update(){if(!accept)return;const busy=!!job||actionBusy,target=saveTarget?.value||'bgm',withBgm=target!=='map',withMap=target!=='bgm';if(saveTarget)saveTarget.disabled=busy;if(saveTargetHelp)saveTargetHelp.textContent=withMap?(withBgm?'BGMと全国地図を順番に保存します。':'BGMの同意や設定は変更せず、全国地図を保存・表示します。')+' 地図は約574 MB。Wi-Fi接続・モバイルデータ通信OFFを確認してください。':'BGMだけを保存します。';accept.disabled=busy||(withBgm&&(!approvedPack.length||!validPack(approvedPack)));accept.textContent=job?'BGMを保存中…':target==='map'?'全国地図を保存・開く':target==='both'?'同意してBGMと地図を保存':allSaved()?'追加BGMを使用':'同意してBGMを保存';off.hidden=!settingsMode||!allowed();off.disabled=busy;removeBtn.hidden=!settingsMode||!items.size;removeBtn.disabled=busy;closeBtn.setAttribute('aria-label',choice==='pending'?'BGMなしで閉じる':'設定を閉じる')}
function openMapSave(){
 // Only an explicit action in this tab authorizes the map-page handoff.
 let hash='#mapLaunch395';try{sessionStorage.setItem('offline-national-save-request',String(Date.now()));hash='#save-national-map'}catch{}close();location.href=new URL('map39.html'+hash,location.href).href;
}
function saveSelected(){
 if(job||actionBusy)return;const target=saveTarget?.value||'bgm',withMap=target!=='bgm';
 if(withMap&&!window.confirm('日本全国の地図（約574 MB）を保存します。保存済みなら通信せず開きます。未保存の場合はWi-Fiに接続し、モバイルデータ通信をOFFにしてください。続けますか？'))return;
 if(target==='map'){openMapSave();return}void download(withMap)
}
async function download(withMap=false){
 if(job||actionBusy||!approvedPack.length||!validPack(approvedPack))return;
 const controller=new AbortController();job=controller;update();
 const guard=()=>{if(controller.signal.aborted||job!==controller)throw Error('中止')};
 try{
  if(!loaded)await refresh();guard();
  if(allSaved()){setChoice('accepted');if(withMap)openMapSave();else close();return}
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
  setChoice('accepted');if(withMap)openMapSave();else close()
 }catch(e){if(!controller.signal.aborted)info.textContent='保存できません：'+String(e.message||e)+'。もう一度お試しください。'}finally{if(job===controller){job=null;update()}}
}
async function removeSaved(){
 if(job||actionBusy||!items.size||!window.confirm('追加BGMの端末内データを削除しますか？'))return;
 actionBusy=true;update();
 try{await tx('readwrite',s=>s.clear());await refresh();if(storageError||items.size)throw Error('削除を確認できません');if(choice==='accepted')setChoice('declined');info.textContent='追加BGMを削除しました。'}
 catch{info.textContent='削除できませんでした。'}finally{actionBusy=false;update()}
}
function openConsent(settings=false){
 if(!dialog){
  dialog=node('dialog');dialog.id='bgmConsent55';dialog.setAttribute('aria-labelledby','bgmConsentTitle55');dialog.style.cssText='box-sizing:border-box;width:min(92vw,420px);max-height:85vh;max-height:85dvh;overflow:auto;background:var(--panel,#fff9ed);color:var(--ink,#282f2a);border:1px solid var(--line,#8b7254);border-radius:18px;padding:20px;font:16px/1.5 system-ui,sans-serif;z-index:10001;';
  closeBtn=button('×',dismiss);closeBtn.style.cssText='float:right;font:24px system-ui;min-width:44px;min-height:44px;border:0;background:transparent;color:inherit;'; 
  const h=node('h2','オフライン保存・BGM設定');h.id='bgmConsentTitle55';h.style.cssText='margin:6px 0 14px;font-size:22px;';
  dialog.append(closeBtn,h,node('p','BGM・効果音は初期設定でONです。追加BGMは初回だけ利用条件に同意して保存してください。以後、最初の画面操作でメニューやゲームに合わせて通信なしで再生します。'));
  const available=node('div');available.style.cssText='padding:12px;border:1px solid var(--line,#b9b1a4);border-radius:12px;margin:12px 0;';
  available.append(node('strong','追加ゲームBGM '+approvedPack.length+' 曲'),node('div','メニュー・ゲーム・オンライン対戦の場面別に自動選曲します。'))
  dialog.append(available,volumeControl());
  const rules=node('p','OpenTracksの収録音源を抽出して本アプリ外に転用すること、素材として再配布・販売すること、AI学習に使うことを禁止します。規約を守ってご利用ください。違反確認時は提供停止・削除要請等の適切な対応を行います。魔王魂のCC BY 4.0に基づく権利は制限しません。');rules.style.fontSize='14px';rules.append(' ',link('OpenTracks利用規約','https://opentracks.com/help/articles/license/'),' ／ ',link('ゲーム利用条件','https://opentracks.com/help/articles/game_trpg/'),' ／ ',link('魔王魂','https://maou.audio/rule/'),' ／ ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));dialog.append(rules);
  info=node('p');info.setAttribute('role','status');info.setAttribute('aria-live','polite');info.style.cssText='font-size:14px;margin:12px 0;';dialog.append(info);
  const targetLabel=node('label','保存するデータ');targetLabel.style.cssText='display:block;font-weight:700;margin-top:12px;';targetLabel.htmlFor='offlineSaveTarget';saveTarget=node('select');saveTarget.id='offlineSaveTarget';saveTarget.style.cssText='display:block;width:100%;min-height:44px;margin:6px 0;font:16px system-ui;';for(const [value,label] of [['bgm','BGMのみ'],['map','日本全国の地図のみ（約574 MB）'],['both','BGMと日本全国の地図']]){const option=node('option',label);option.value=value;saveTarget.append(option)}saveTarget.onchange=update;saveTargetHelp=node('p');saveTargetHelp.style.cssText='font-size:14px;';dialog.append(targetLabel,saveTarget,saveTargetHelp);
  accept=button('同意してBGMを保存',saveSelected);accept.style.cssText='display:block;width:100%;min-height:48px;margin:8px 0;background:#315a43;color:white;border:0;border-radius:10px;font:700 16px system-ui;';dialog.append(accept);
  const silent=button('BGMなしで続ける',decline);silent.style.cssText='display:block;width:100%;min-height:44px;margin:8px 0;font:16px system-ui;';dialog.append(silent);
  off=button('BGMをオフにする',decline);off.style.cssText='width:100%;min-height:44px;margin:4px 0;font:15px system-ui;';dialog.append(off);
  removeBtn=button('追加BGMの保存データを削除',()=>void removeSaved());removeBtn.style.cssText='width:100%;min-height:44px;margin:4px 0;font:14px system-ui;';dialog.append(removeBtn);
  const details=node('details');details.style.cssText='font-size:13px;margin-top:12px';details.append(node('summary','楽曲クレジット・出典'));for(const p of approvedPack){const t=tracks.find(t=>t.id===p.id);if(!t)continue;const row=node('p');row.append(link(t.title+' / '+t.author,t.url));details.append(row)}dialog.append(details);
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});document.body.append(dialog)
 }
 if(dialog.open)return;settingsMode=settings;saveTarget.value='bgm';info.textContent=allSaved()?'保存済み・通信不要':approvedPack.length?approvedPack.length+' 曲・約 '+(approvedPack.reduce((n,p)=>n+p.size,0)/1048576).toFixed(1)+' MB（初回のみ通信）':'追加BGMはありません。';update();if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')
}
function mount(){
 const anchor=document.getElementById('intro37');
 if(anchor&&!panel){panel=node('details');panel.id='localBgm52';panel.hidden=!panelVisible;panel.style.cssText='margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px;line-height:1.55';panel.open=location.hash==='#localBgm52';panel.append(node('summary','BGM設定'));status=node('p');status.setAttribute('role','status');panel.append(status,volumeControl(),button('BGM設定',()=>openConsent(true)));anchor.after(panel);syncUI()}
 for(const a of document.querySelectorAll('[data-bgm-settings55]'))a.onclick=e=>{e.preventDefault();openConsent(true)};
 if(choice==='pending')openConsent(false);else if(location.hash==='#localBgm52'&&anchor)openConsent(true)
}
function select(ctx,dest,id,volume){if(!/(?:\/(?:index|game|games|versus)\.html|\/)$/.test(location.pathname)||choice!=='accepted'||!id){stopMusic(true);return false}const output=bgmOutput(volume,id,musicLevel);if(!output){stopMusic(true);return false}sessionOn();return player.select(ctx,dest,items.get(id),output)}
const arcadeRouter=createRouter(),starRouter=createRouter();
function menuChoice(id){const error=player.failure();if(error){badMenuTracks.add(error.id);lastError=error.error}return menuPick(id,new Map([...items].filter(([k])=>!badMenuTracks.has(k))))}
function chooseRole(game,scene){const id=roleFor(game,scene);return ['home','list'].includes(scene)||scene==='lobby'&&!calmGames.has(game)?menuChoice(id):arcadeRouter(game+':'+scene,id,items)}
function chooseStarRole(cue,state){const id=starRole(cue,state);return cue==='menu'&&id?menuChoice(id):starRouter(String(cue),id,items)}
window.OfflineGameBgm52={select,menuTrack:()=>chooseRole('','home'),stop:stopMusic,duck:player.duck,playing:()=>!!player.active(),retry:retryMusic,sessionOn,setVolume:setBgmLevel,volume:()=>musicLevel,diagnostic:()=>({loaded,count:items.size,error:lastError||player.failure()?.error||'',track:player.active(),choice}),roleFor:chooseRole,starRole:chooseStarRole,allowed,preferred,openConsent,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},setPanelVisible:v=>{panelVisible=!!v;if(panel)panel.hidden=!panelVisible},refresh};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(sessionTimer);sessionReset=false;stopMusic(true)}else{badMenuTracks.clear();lastError='';void refresh()}});
window.addEventListener('pagehide',()=>{clearTimeout(sessionTimer);sessionReset=false;stopMusic(true)});window.addEventListener('pageshow',e=>{if(e.persisted)void refresh()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
void refresh();
async function pruneLegacyMusic(){try{if(!('caches' in window))return;const keys=await caches.keys();if(!keys.includes('offline-release-control-v1'))return;const meta=await caches.open('offline-release-control-v1'),r=await meta.match(new URL('__offline_active__',location.href).href),a=await r?.json();if(!a||!/^\d+\.\d+\.\d+$/.test(a.version||''))return;const [ma,mi,pa]=a.version.split('.').map(Number);if(ma<4||ma===4&&(mi<1||mi===1&&pa<61))return;for(const k of keys){if(k===a.cache||!/^offline-(?:release-)?v\d+\.\d+(?:\.\d+)?(?:-[a-f0-9]+)?$/.test(k))continue;const c=await caches.open(k);for(const q of await c.keys()){const name=new URL(q.url).pathname.split('/').pop();if(/^(?:music-\d{2}\.mp3|desk-title-piano\.mp3)$/.test(name))await c.delete(q)}}}catch(e){console.warn('Retired BGM cache cleanup',e)}}
void pruneLegacyMusic()
})();
