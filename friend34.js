/* OFFLINE 3.4: optional direct friend matches via PeerJS Cloud signaling.
   No app-owned server required. No TURN credentials, no peer enumeration. */
(()=>{'use strict';
const legacy=window.OfflineLobby;if(!legacy)return;
const LIB='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
const PROTO='offline34-friend-1', KEY='offline-battle-nickname', PREFIX='offline-v34-';
let loading=null;
function loadPeer(){if(typeof window.Peer==='function')return Promise.resolve(window.Peer);if(loading)return loading;loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=LIB;s.crossOrigin='anonymous';s.async=true;s.referrerPolicy='no-referrer';let done=false;const finish=(err)=>{if(done)return;done=true;clearTimeout(t);if(err){s.remove();reject(Error(err))}else if(typeof window.Peer==='function')resolve(window.Peer);else reject(Error('接続ライブラリが読み込めませんでした'))};const t=setTimeout(()=>finish('接続ライブラリの取得がタイムアウトしました'),15000);s.onload=()=>finish();s.onerror=()=>finish('接続ライブラリを取得できませんでした');document.head.append(s)}).catch(e=>{loading=null;throw e});return loading}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const validNick=n=>typeof n==='string'&&[...n].length>=1&&[...n].length<=16&&!/[\x00-\x1f\x7f]/.test(n)&&n===n.trim();
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>alphabet[v&31]).join('');
const cleanCode=v=>v.trim().toUpperCase().replace(/[\s-]/g,'');
const formatCode=v=>v.match(/.{1,4}/g).join('-');
const maxPlayers=g=>g==='starcore'?4:2;
const nickRead=()=>legacy.read();
const friendMount=(container,opts)=>{
 let active=true,epoch=0,peer=null,session=null,running=false,opening=false,timer=null,links=new Map(),people=[],ownNick='',game='';
 const wrap=el('section',null,'match-lobby');container.append(wrap);
 const heading=el('h3','フレンド対戦');
 const intro=el('p','自前サーバー不要の直接通信（試験版）。両端末がオンラインで、同じアプリ版を使ってください。');
 const privacy=el('p','接続に PeerJS Cloud・CDN・STUN を利用します。相手や接続サービスにIPアドレスなどの通信情報が伝わる場合があります。ニックネームは本名・学校名にしないでください。回線によっては接続できません。');
 const label=el('label','ニックネーム（1〜16文字）'),nick=el('input');nick.value=nickRead();nick.maxLength=32;nick.autocomplete='off';label.append(nick);
 const codeLabel=el('label','合言葉（参加する人のみ）'),code=el('input');code.placeholder='XXXX-XXXX-XXXX';code.maxLength=20;code.autocapitalize='characters';code.autocomplete='off';codeLabel.append(code);
 const status=el('p','ニックネームを登録してフレンド対戦を始めてください。','match-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const info=el('div',null,'match-info'), players=el('div',null,'match-players');
 const say=s=>{status.textContent=s};const button=(t,f)=>{const b=el('button',t);b.type='button';b.onclick=f;return b};
 function registerNick(){const n=nick.value.trim();if(!validNick(n)){say('ニックネームを1〜16文字で入力してください。');nick.focus();return null}try{localStorage.setItem(KEY,n)}catch{}return n}
 const register=button('ニックネームを登録',()=>{if(registerNick())say('登録しました。')});
 const create=button('フレンドルーム作成',()=>enter(true)),join=button('合言葉で参加',()=>enter(false));
 const random=button('ランダムマッチング（未設定）',()=>{});random.disabled=true;random.title='専用対戦サーバーが必要です';
 const row=el('div',null,'match-actions');row.append(create,join,random);
 const copy=button('合言葉をコピー',async()=>{if(!session)return;const c=formatCode(session.code);try{await navigator.clipboard.writeText(c);say('合言葉をコピーしました。')}catch{say('合言葉：'+c)}});
 const start=button('対戦開始',startMatch),leave=button('退出・やり直す',()=>reset('退出しました。もう一度対戦を始められます。'));
 const note=el('p','ランダムマッチングには専用サーバーが必要です。フレンド対戦は合言葉で参加できます。');
 wrap.append(heading,intro,privacy,label,register,codeLabel,row,info,players,copy,start,leave,status,note);
 function ui(){const locked=opening||!!session;for(const b of [create,join,register])b.disabled=locked;nick.disabled=locked;code.disabled=locked;copy.hidden=!session?.host;leave.hidden=!locked;start.hidden=!session?.host;start.disabled=opening||running||people.length<2;players.replaceChildren(...people.map(p=>el('div','P'+(p.slot+1)+' '+p.nick+(p.slot===session?.slot?'（自分）':''))));}
 function reset(message){epoch++;clearTimeout(timer);timer=null;opening=false;running=false;session=null;people=[];const old=peer;peer=null;const prev=[...links.values()];links.clear();for(const l of prev){clearTimeout(l.timer);l.dc.close()}try{old?.destroy()}catch{}info.textContent='';wrap.hidden=false;if(active){ui();say(message)}}
 function destroy(){if(!active)return;active=false;reset('');opts.cancel?.();wrap.remove()}
 function failure(message){if(!active)return;if(running){opts.error?.(message);return}reset(message)}
 function safeSend(c,data){try{if(!c.open)return false;const p=c.send(data);if(p?.catch)p.catch(()=>c.close());return true}catch{return false}}
 function channel(c,slot){let closed=false;return {get readyState(){return c.open&&!closed?'open':'closed'},get bufferedAmount(){return c.dataChannel?.bufferedAmount||c.bufferSize||0},onmessage:null,onclose:null,send(data){if(!running||closed||!c.open||typeof data!=='string'||data.length>60000)return;if(!safeSend(c,{p:PROTO,t:'game',data}))this.close()},close(){if(closed)return;closed=true;try{c.close()}catch{}this.onclose?.()},lost(){if(closed)return;closed=true;this.onclose?.()}}}
 function list(){people=[{slot:0,nick:ownNick},...[...links.values()].filter(l=>l.ready).map(l=>({slot:l.slot,nick:l.nick}))].sort((a,b)=>a.slot-b.slot);ui();for(const l of links.values())if(l.ready)safeSend(l.conn,{p:PROTO,t:'players',players:people});say(people.length>=2?'参加者が揃いました。ホストが開始できます。':'参加者を待っています…')}
 function hostConnection(c,e){if(!active||epoch!==e||!session?.host||running||links.size>=maxPlayers(game)-1||c.metadata?.p!==PROTO||c.metadata?.game!==game){c.on('open',()=>c.close());if(c.open)c.close();else setTimeout(()=>{try{c.close()}catch{}},5000);return}let slot=1;while(links.has(slot))slot++;const l={slot,conn:c,dc:channel(c,slot),ready:false,nick:'',timer:null};links.set(slot,l);l.timer=setTimeout(()=>l.dc.close(),18000);
  function lost(){if(epoch!==e||links.get(slot)!==l)return;clearTimeout(l.timer);links.delete(slot);l.dc.lost();if(!running)list()}
  c.on('close',lost);c.on('error',()=>{l.dc.close();lost()});
  c.on('data',m=>{if(epoch!==e||!m||m.p!==PROTO)return;if(!l.ready){if(m.t!=='hello'||!validNick(m.nick)){l.dc.close();lost();return}clearTimeout(l.timer);l.nick=m.nick;l.ready=true;if(!safeSend(c,{p:PROTO,t:'welcome',slot,game})){l.dc.close();lost();return}list();return}if(running&&m.t==='game'&&typeof m.data==='string'&&m.data.length<=60000)l.dc.onmessage?.({data:m.data})});
 }
 function validPeople(v,slot){return Array.isArray(v)&&v.length>=2&&v.length<=maxPlayers(game)&&v.every(p=>p&&Number.isInteger(p.slot)&&p.slot>=0&&p.slot<maxPlayers(game)&&validNick(p.nick))&&new Set(v.map(p=>p.slot)).size===v.length&&v.some(p=>p.slot===0)&&v.some(p=>p.slot===slot&&p.nick===ownNick)}
 function guestConnection(c,e){const l={slot:0,conn:c,dc:channel(c,0),ready:false,nick:''};links.set(0,l);c.on('open',()=>{if(epoch===e)safeSend(c,{p:PROTO,t:'hello',nick:ownNick})});c.on('close',()=>{if(epoch!==e)return;l.dc.lost();failure('ホストとの接続が切れました。部屋・回線を確認してください。')});c.on('error',()=>{if(epoch!==e)return;l.dc.close();failure('直接通信できません。別の回線で試してください。')});c.on('data',m=>{if(epoch!==e||!m||m.p!==PROTO)return;if(m.t==='welcome'&&!l.ready&&m.game===game&&Number.isInteger(m.slot)&&m.slot>0&&m.slot<maxPlayers(game)){l.ready=true;session.slot=m.slot;opening=false;clearTimeout(timer);ui();say('ホストに接続しました。開始を待っています。');return}if(!l.ready)return;if(m.t==='players'&&validPeople(m.players,session.slot)&&!running){people=m.players;ui()}else if(m.t==='start'&&validPeople(m.players,session.slot)&&!running){people=m.players;l.nick=people.find(p=>p.slot===0).nick;begin()}else if(m.t==='game'&&running&&typeof m.data==='string'&&m.data.length<=60000)l.dc.onmessage?.({data:m.data})})}
 function begin(){if(running||!active)return;running=true;opening=false;clearTimeout(timer);const connected=[...links.values()].filter(l=>l.ready).map(l=>({slot:l.slot,nick:l.nick,dc:l.dc}));try{opts.begin({slot:session.slot,nick:ownNick,players:people.slice(),links:connected,close:destroy});wrap.hidden=true}catch(err){reset('開始できません：'+err.message);opts.error?.('ゲーム開始エラー')}}
 function startMatch(){if(!session?.host||running||people.length<2)return;start.disabled=true;for(const l of [...links.values()]){if(!l.ready){links.delete(l.slot);clearTimeout(l.timer);l.dc.close()}}for(const l of links.values())if(!safeSend(l.conn,{p:PROTO,t:'start',players:people})){failure('参加者への開始通知に失敗しました。部屋を作り直してください。');return}begin()}
 async function enter(host){if(!active||opening||session)return;const n=registerNick();if(!n)return;const room=host?newCode():cleanCode(code.value);if(!host&&!/^[A-HJ-NP-Z2-9]{12}$/.test(room)){say('合言葉を12文字で入力してください。');return}if(navigator.onLine===false){say('インターネットに接続してください。');return}if(!window.isSecureContext||typeof RTCPeerConnection!=='function'){say('HTTPSのアプリでWebRTC対応ブラウザを使用してください。');return}opening=true;ownNick=n;game=opts.game();const e=++epoch;ui();say('接続サービスに接続中…');try{const Peer=await loadPeer();if(!active||epoch!==e)return;const options={secure:true,debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],sdpSemantics:'unified-plan'}};peer=host?new Peer(PREFIX+room,options):new Peer(options);timer=setTimeout(()=>{if(epoch===e)failure('接続がタイムアウトしました。合言葉・通信環境を確認してください。')},35000);peer.on('open',()=>{if(!active||epoch!==e)return;session={host,code:room,slot:host?0:null};info.textContent='合言葉：'+formatCode(room);if(host){opening=false;clearTimeout(timer);list()}else{ui();say('ホストと直接通信を確立中…');const c=peer.connect(PREFIX+room,{reliable:true,metadata:{p:PROTO,game}});guestConnection(c,e)}});peer.on('connection',c=>hostConnection(c,e));peer.on('error',err=>{if(epoch!==e)return;const messages={'peer-unavailable':'合言葉の部屋が見つかりません。ホストがルームを開いているか確認してください。','unavailable-id':'合言葉が重複しました。ルームを作り直してください。','browser-incompatible':'このブラウザは直接通信に対応していません。','network':'接続サービスに到達できません。通信環境を確認してください。'};failure(messages[err?.type]||'接続に失敗しました。通信環境を確認してください。')});peer.on('disconnected',()=>{if(epoch===e&&!running)failure('接続サービスとの通信が切れました。もう一度お試しください。')})}catch(err){if(epoch===e)failure(err.message)}}
 ui();return {destroy,wrap};
};
window.OfflineLobby={read:legacy.read,mount(container,opts){return window.OFFLINE_MATCH_API?legacy.mount(container,opts):friendMount(container,opts)}};
})();
