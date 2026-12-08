/* OFFLINE 3.9.8: four-digit friend rooms and 0000 quick matching.
 * PeerJS Cloud is signaling only; no peer enumeration or application server.
 */
(()=>{'use strict';
const legacy=window.OfflineLobby,profileAPI=window.OfflineBattleProfile;if(!legacy||!profileAPI)return;
const LIB='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
const PROTO='offline473-match-1',KEY='offline-battle-nickname',PREFIX='offline-tools-v473-';
const GAME_IDS=new Map([['starcore','starcore'],['三目並べ','ttt'],['オセロ','reversi'],['神経衰弱','memory'],['数字当て','guess'],['サイコロ','dice'],['コイン','coin'],['将棋','shogi411'],['エアホッケー','air411'],['マグネットホッケー','magnet411'],['マグネットホッケー（3球）','magnet3411'],['爆発王','bomber412'],['ピンボール','pinball412'],['ブロック崩し','breakout412']]);
const RANDOM='0000', WAIT_MS=120000, CONNECT_MS=20000, FILL_MS=5000, MAX_COLLISIONS=12;
let loading=null;
function loadPeer(){
 if(window.OfflinePeerTransport75)return window.OfflinePeerTransport75.load();
 if(typeof window.Peer==='function')return Promise.resolve(window.Peer);
 if(loading)return loading;
 loading=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=LIB;s.crossOrigin='anonymous';s.async=true;s.referrerPolicy='no-referrer';let done=false;
  const finish=err=>{if(done)return;done=true;clearTimeout(t);if(err||typeof window.Peer!=='function'){s.remove();reject(Error(err||'接続ライブラリが読み込めませんでした'));}else resolve(window.Peer)};
  const t=setTimeout(()=>finish('接続ライブラリの取得がタイムアウトしました'),15000);
  s.onload=()=>finish();s.onerror=()=>finish('接続ライブラリを取得できませんでした');document.head.append(s);
 }).catch(e=>{loading=null;throw e});return loading;
}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const validNick=profileAPI.validName;
const cleanCode=v=>String(v).normalize('NFKC').trim();
const validCode=v=>/^\d{4}$/.test(v);
function newCode(){const v=new Uint16Array(1);let x;do{x=crypto.getRandomValues(v)[0]}while(x>=59994);return String(1+x%9999).padStart(4,'0')}
const maxPlayers=g=>g==='starcore'?4:2;
const friendId=c=>PREFIX+'friend-'+c;
const randomId=g=>PREFIX+'random-'+GAME_IDS.get(g);
function friendMount(container,opts){
 let active=true,epoch=0,attempt=0,peer=null,session=null,running=false,opening=false,mode='',timer=null,retryTimer=null,fillTimer=null,waitTimer=null,deadline=0,links=new Map(),people=[],ownNick='',game='',PeerCtor=null,collisions=0;
 const wrap=el('section',null,'match-lobby');container.append(wrap);
 const heading=el('h3','対戦メニュー');
 const intro=el('p','オンライン対戦には通信が必要です。');
 const privacy=el('p','PeerJS Cloud・CDN・STUNを利用します。相手や外部サービスにIPアドレスなどの通信情報が伝わる場合があります。ニックネームに本名・学校名は使わないでください。4桁の合言葉は秘密情報ではなく、第三者が参加する可能性があります。回線によっては接続できません。');
 const profile=profileAPI.control(()=>ui());
 const codeLabel=el('label','合言葉（4桁の数字）'),code=el('input');code.type='text';code.inputMode='numeric';code.pattern='[0-9]{4}';code.placeholder='例：1234 / 0000';code.maxLength=4;code.autocomplete='off';code.spellcheck=false;codeLabel.append(code);
 const status=el('p','対戦方法を選択してください。','match-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const info=el('div',null,'match-info'),players=el('div',null,'match-players');
 const say=s=>{status.textContent=s};const button=(t,f)=>{const b=el('button',t);b.type='button';b.onclick=f;return b};
 function registerNick(){const n=profile.name();if(!n){say('ニックネームを登録してください。');return null}return n}
 
 const create=button('ルームを作る',()=>enter('create'));
 const join=button('合言葉で参加',()=>enter('join'));
 const random=button('相手を探す',()=>{code.value=RANDOM;enter('random')});
 const modeBox=profileAPI.modeMenu(create,join,random,codeLabel);
 const copy=button('合言葉をコピー',async()=>{if(!session||mode==='random')return;const c=session.code;try{await navigator.clipboard.writeText(c);if(session?.code===c)say('合言葉をコピーしました。')}catch{if(session?.code===c)say('合言葉：'+c)}});
 const start=button('対戦開始',startMatch);
 const leave=button('退出・やり直す',()=>reset('退出しました。もう一度対戦を始められます。'));
 const note=el('p','0000はフレンドルームに使用できません。ランダムマッチは同じゲームで待機中の参加者と自動開始します。STAR COREは最大4人、他のゲームは2人です。');
 wrap.append(heading,profile.root,modeBox,status,info,players,copy,start,leave,profileAPI.disclosure(intro.textContent+' '+privacy.textContent+' '+note.textContent));
 function ui(){const locked=opening||!!session;profile.lock(locked);const ready=!!profile.name();for(const b of [create,join,random])b.disabled=locked||!ready;code.disabled=locked||!ready;modeBox.hidden=locked||!ready;status.hidden=!locked&&!ready;copy.hidden=!session?.host||mode==='random';leave.hidden=!locked;start.hidden=!session?.host||mode==='random';start.disabled=opening||running||people.length<2;players.replaceChildren(...people.map(p=>el('div','P'+(p.slot+1)+' '+p.nick+(p.slot===session?.slot?'（自分）':''))))}
 function clearTimers(){for(const t of [timer,retryTimer,fillTimer,waitTimer])clearTimeout(t);timer=retryTimer=fillTimer=waitTimer=null}
 function dropAttempt(){attempt++;clearTimeout(timer);clearTimeout(fillTimer);timer=fillTimer=null;const old=peer;peer=null;session=null;people=[];const prev=[...links.values()];links.clear();for(const l of prev){clearTimeout(l.timer);try{l.dc.close()}catch{}}try{old?.destroy()}catch{}info.textContent=''}
 let rankMatchId=null;const ownRankId=()=>mode==='random'&&window.OfflineRank73?.games.includes(game)?window.OfflineRank73.account()?.id||null:null;
 function reset(message){rankMatchId=null;epoch++;clearTimers();opening=false;running=false;mode='';dropAttempt();wrap.hidden=false;if(active){ui();say(message)}}
 function destroy(){if(!active)return;active=false;window.removeEventListener?.('pagehide',pageHide);reset('');opts.cancel?.();wrap.remove()}
 function pageHide(e){if(e?.persisted){if(opening||session){reset('画面を離れたため対戦を終了しました。もう一度接続できます。');opts.cancel?.()}}else destroy()}
 window.addEventListener?.('pagehide',pageHide);
 function failure(message){if(!active)return;if(running){opts.error?.(message);return}reset(message)}
 function safeSend(c,data){try{if(!c.open)return false;const p=c.send(data);if(p?.catch)p.catch(()=>{try{c.close()}catch{}});return true}catch{return false}}
 function channel(c){let closed=false;return {get readyState(){return c.open&&!closed?'open':'closed'},get bufferedAmount(){return c.dataChannel?.bufferedAmount||c.bufferSize||0},onmessage:null,onclose:null,send(data){if(!running||closed||!c.open||typeof data!=='string'||data.length>60000)return;if(!safeSend(c,{p:PROTO,t:'game',data}))this.close()},close(){if(closed)return;closed=true;try{c.close()}catch{}this.onclose?.()},lost(){if(closed)return;closed=true;this.onclose?.()}}}
 function current(e,a){return active&&epoch===e&&attempt===a}
 function retryRandom(message){if(!active||running||mode!=='random')return;dropAttempt();opening=true;ui();if(Date.now()>=deadline){failure('マッチングがタイムアウトしました。もう一度お試しください。');return}say(message||'相手を探しています…');const e=epoch;clearTimeout(retryTimer);retryTimer=setTimeout(()=>{if(active&&epoch===e)openAttempt(true,RANDOM)},500+Math.floor(Math.random()*500))}
 function list(){if(!session?.host||running)return;people=[{slot:0,nick:ownNick,rankId:ownRankId()},...[...links.values()].filter(l=>l.ready).map(l=>({slot:l.slot,nick:l.nick,rankId:mode==='random'?l.rankId||null:null}))].sort((a,b)=>a.slot-b.slot);ui();for(const l of links.values())if(l.ready)safeSend(l.conn,{p:PROTO,t:'players',players:people});
  if(mode!=='random'){say(people.length>=2?'参加者が揃いました。ホストが開始できます。':'参加者を待っています…');return}
  if(people.length<2){clearTimeout(fillTimer);fillTimer=null;say('ランダムマッチ：対戦相手を待っています…');return}
  if(people.length===maxPlayers(game)){clearTimeout(fillTimer);fillTimer=null;startMatch();return}
  if(fillTimer===null){const e=epoch,a=attempt;fillTimer=setTimeout(()=>{fillTimer=null;if(current(e,a)&&people.length>=2)startMatch()},FILL_MS)}
  say('ランダムマッチ：'+people.length+' / '+maxPlayers(game)+'人。追加参加を待って自動開始します。');
 }
 function reject(c,reason){const send=()=>{safeSend(c,{p:PROTO,t:'reject',reason});setTimeout(()=>{try{c.close()}catch{}},250)};if(c.open)send();else{c.on('open',send);setTimeout(()=>{if(!c.open){try{c.close()}catch{}}},5000)}}
 function hostConnection(c,e,a){
  if(!current(e,a)||!session?.host){try{c.close()}catch{}return}
  if(c.metadata?.p!==PROTO||c.metadata?.game!==game||c.metadata?.mode!==mode){reject(c,'different');return}
  if(running||links.size>=maxPlayers(game)-1){reject(c,'busy');return}
  let slot=1;while(links.has(slot))slot++;
  const l={slot,conn:c,dc:channel(c),ready:false,nick:'',timer:null};links.set(slot,l);
  function lost(){if(!current(e,a)||links.get(slot)!==l)return;clearTimeout(l.timer);links.delete(slot);l.dc.lost();if(!running)list()}
  l.timer=setTimeout(()=>{l.dc.close();lost()},CONNECT_MS);
  c.on('close',lost);c.on('error',()=>{l.dc.close();lost()});
  c.on('data',m=>{if(!current(e,a)||links.get(slot)!==l||!m||m.p!==PROTO)return;
   if(!l.ready){if(running||m.t!=='hello'||!validNick(m.nick)){l.dc.close();lost();return}clearTimeout(l.timer);l.nick=m.nick;l.rankId=mode==='random'&&window.OfflineRank73?.validId(m.rankId)?m.rankId:null;l.ready=true;if(!safeSend(c,{p:PROTO,t:'welcome',slot,game})){l.dc.close();lost();return}list();return}
   if(running&&m.t==='game'&&typeof m.data==='string'&&m.data.length<=60000)l.dc.onmessage?.({data:m.data});
  });
 }
 function validPeople(v,slot){return Array.isArray(v)&&v.length>=2&&v.length<=maxPlayers(game)&&v.every(p=>p&&Number.isInteger(p.slot)&&p.slot>=0&&p.slot<maxPlayers(game)&&validNick(p.nick))&&new Set(v.map(p=>p.slot)).size===v.length&&v.some(p=>p.slot===0)&&v.some(p=>p.slot===slot&&p.nick===ownNick)}
 function guestConnection(c,e,a){
  const l={slot:0,conn:c,dc:channel(c),ready:false,nick:''};links.set(0,l);
  let failed=false;const fail=message=>{if(!current(e,a)||failed)return;failed=true;if(running){l.dc.lost();failure(message)}else if(mode==='random')retryRandom('相手の待機状態が変わりました。再検索中…');else failure(message)};
  c.on('open',()=>{if(current(e,a)&&!safeSend(c,{p:PROTO,t:'hello',nick:ownNick,rankId:ownRankId()}))fail('接続に失敗しました。')});
  c.on('close',()=>fail('ホストとの接続が切れました。部屋・回線を確認してください。'));
  c.on('error',()=>fail('直接通信できません。別の回線で試してください。'));
  c.on('data',m=>{if(!current(e,a)||!m||m.p!==PROTO)return;
   if(m.t==='reject'&&!l.ready){fail(m.reason==='different'?'ゲームまたはアプリの版が異なります。':'この部屋は満員または対戦中です。');return}
   if(m.t==='welcome'&&!l.ready&&m.game===game&&Number.isInteger(m.slot)&&m.slot>0&&m.slot<maxPlayers(game)){l.ready=true;session.slot=m.slot;opening=false;clearTimeout(timer);timer=null;ui();say(mode==='random'?'マッチしました。自動開始を待っています…':'ホストに接続しました。開始を待っています。');return}
   if(!l.ready)return;
   if(m.t==='players'&&validPeople(m.players,session.slot)&&!running){people=m.players;ui()}
   else if(m.t==='start'&&validPeople(m.players,session.slot)&&!running){people=m.players;rankMatchId=mode==='random'&&window.OfflineRank73?.validId(m.rankMatchId)?m.rankMatchId:null;l.nick=people.find(p=>p.slot===0).nick;begin()}
   else if(m.t==='game'&&running&&typeof m.data==='string'&&m.data.length<=60000)l.dc.onmessage?.({data:m.data});
  });
 }
 function begin(){if(running||!active||!session)return;running=true;opening=false;clearTimers();const connected=[...links.values()].filter(l=>l.ready).map(l=>({slot:l.slot,nick:l.nick,dc:l.dc}));const rank=mode==='random'?window.OfflineRank73?.match(game,people,session.slot,rankMatchId,t=>opts.rankStatus?.(t)):null;try{opts.begin({slot:session.slot,nick:ownNick,players:people.slice(),links:connected,close:destroy,rank});if(!active)return;wrap.hidden=true;
  // PeerJS disconnect forfeits the signaling ID but preserves established data channels.
  // Only a random host relinquishes its rendezvous ID so the next match can form.
  if(mode==='random'&&session.host){try{peer.disconnect()}catch{}}
 }catch(err){reset('開始できません：'+err.message);opts.error?.('ゲーム開始エラー')}}
 function startMatch(){if(!session?.host||running||people.length<2)return;start.disabled=true;clearTimeout(fillTimer);fillTimer=null;
  for(const l of [...links.values()])if(!l.ready){links.delete(l.slot);clearTimeout(l.timer);l.dc.close()}
  rankMatchId=mode==='random'&&people.length===2&&people.every(p=>window.OfflineRank73?.validId(p.rankId))&&people[0].rankId!==people[1].rankId?window.OfflineRank73.randomMatch():null;
  for(const l of links.values())if(!safeSend(l.conn,{p:PROTO,t:'start',players:people,rankMatchId})){failure('参加者への開始通知に失敗しました。もう一度お試しください。');return}
  begin();
 }
 function openAttempt(host,room){
  if(!active||running)return;dropAttempt();opening=true;ui();const e=epoch,a=attempt;
  const id=mode==='random'?randomId(game):friendId(room);
  const options=window.OfflinePeerTransport75?.options()||{secure:true,debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],sdpSemantics:'unified-plan'}};
  try{peer=host?new PeerCtor(id,options):new PeerCtor(options)}catch(err){failure('接続を開始できません：'+err.message);return}
  const p=peer;
  timer=setTimeout(()=>{if(!current(e,a))return;if(mode==='random')retryRandom('接続応答がないため再検索中…');else failure('接続がタイムアウトしました。合言葉・通信環境を確認してください。')},CONNECT_MS);
  p.on('open',()=>{if(!current(e,a))return;session={host,code:room,slot:host?0:null};info.textContent=(mode==='random'?'ランダムマッチ：':'合言葉：')+room;
   if(host){opening=false;clearTimeout(timer);timer=null;list()}
   else{ui();say(mode==='random'?'待機中の相手に接続しています…':'ホストと直接通信を確立中…');try{const c=p.connect(id,{reliable:true,metadata:{p:PROTO,game,mode}});if(!c)throw Error('接続先なし');guestConnection(c,e,a)}catch{if(mode==='random')retryRandom();else failure('直接通信の開始に失敗しました。')}}
  });
  p.on('connection',c=>hostConnection(c,e,a));
  p.on('error',err=>{if(!current(e,a))return;
   if(running){if([...links.values()].some(l=>l.conn.open))return;opts.error?.('接続サービスでエラーが発生しました。');return}
   if(host&&err?.type==='unavailable-id'&&!session){
    if(mode==='random'){say('待機中の相手を発見しました…');openAttempt(false,RANDOM);return}
    if(mode==='friend'&&++collisions<MAX_COLLISIONS){openAttempt(true,newCode());return}
   }
   if(mode==='random'&&err?.type==='peer-unavailable'){retryRandom('相手が移動したため再検索中…');return}
   const messages={'peer-unavailable':'合言葉の部屋が見つかりません。ホストがルームを開いているか確認してください。','unavailable-id':'空き合言葉を確保できませんでした。もう一度お試しください。','browser-incompatible':'このブラウザは直接通信に対応していません。','network':'接続サービスに到達できません。通信環境を確認してください。'};
   failure(messages[err?.type]||'接続に失敗しました。通信環境を確認してください。');
  });
  p.on('disconnected',()=>{if(current(e,a)&&!running){if(mode==='random')retryRandom('接続サービスが切断されました。再検索中…');else failure('接続サービスとの通信が切れました。もう一度お試しください。')}});
  p.on('close',()=>{if(current(e,a)&&!running){if(mode==='random')retryRandom();else failure('接続サービスが終了しました。')}});
 }
 async function enter(kind){
  if(!active||opening||session)return;const n=registerNick();if(!n)return;
  let room=kind==='create'?newCode():kind==='random'?RANDOM:cleanCode(code.value);
  if(!validCode(room)){say('合言葉を4桁の数字で入力してください。');code.focus();return}
  if(navigator.onLine===false){say('インターネットに接続してください。');return}
  if(!window.isSecureContext||typeof RTCPeerConnection!=='function'){say('HTTPSのアプリでWebRTC対応ブラウザを使用してください。');return}
  game=opts.game();if(!GAME_IDS.has(game)){say('このゲームはオンライン対戦に対応していません。');return}
  mode=room===RANDOM?'random':'friend';opening=true;ownNick=n;collisions=0;const e=++epoch;ui();say('接続サービスに接続中…');
  if(mode==='random'){deadline=Date.now()+WAIT_MS;waitTimer=setTimeout(()=>{if(active&&epoch===e&&!running)failure('マッチングがタイムアウトしました。もう一度お試しください。')},WAIT_MS)}
  try{PeerCtor=await loadPeer();if(!active||epoch!==e)return;openAttempt(kind==='create'||mode==='random',room)}catch(err){if(active&&epoch===e)failure(err.message)}
 }
 ui();return {destroy,wrap};
}
window.OfflineLobby={read:legacy.read,mount(container,opts){return window.OFFLINE_MATCH_API?legacy.mount(container,opts):friendMount(container,opts)}};
})();
