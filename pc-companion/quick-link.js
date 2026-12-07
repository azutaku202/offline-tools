'use strict';
// Optional one-code pairing. PeerServer handles only signaling. The secret never enters signaling.
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineQuickLink=api})(globalThis,()=>{
const LABEL='offline-pc-quick-v1',TTL=300000,CONNECT=30000,AUTH=12000,enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
function code(raw){const s=String(raw||'').trim().toLowerCase().replace(/[\s-]+/g,'');if(!/^[a-f0-9]{32}$/.test(s))throw Error('PCに表示された接続コードを貼り付けてください');return s}
function newCode(){return hex(crypto.getRandomValues(new Uint8Array(16)))}
const formatted=s=>code(s).match(/.{8}/g).join('-');
async function rendezvous(s){return 'offline-pcq1-'+hex(await crypto.subtle.digest('SHA-256',enc.encode('offline-pc-rendezvous-v1:'+code(s))))}
function fingerprint(sdp){const matches=[...String(sdp||'').matchAll(/^a=fingerprint:sha-256 ((?:[0-9a-f]{2}:){31}[0-9a-f]{2})\s*$/gim)].map(m=>m[1].toLowerCase());const set=[...new Set(matches)];if(set.length!==1)throw Error('接続の暗号化情報を確認できません');return set[0]}
function transcript(pc,role){const l=fingerprint(pc.localDescription?.sdp),r=fingerprint(pc.remoteDescription?.sdp);if(l===r)throw Error('接続情報が不正です');return role==='host'?l+'|'+r:r+'|'+l}
async function key(s){return crypto.subtle.importKey('raw',bytes(code(s)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
const payload=(role,t)=>enc.encode(LABEL+'|'+role+'|'+t);
async function proof(s,role,t){return hex(await crypto.subtle.sign('HMAC',await key(s),payload(role,t)))}
async function verify(s,role,t,mac){return typeof mac==='string'&&/^[a-f0-9]{64}$/.test(mac)&&await crypto.subtle.verify('HMAC',await key(s),bytes(mac),payload(role,t))}
function verifyChannel(c){const dc=c.dataChannel,pc=c.peerConnection;if(!dc||!pc||dc.label!==LABEL||dc.readyState!=='open'||dc.ordered===false||dc.maxRetransmits!=null||dc.maxPacketLifeTime!=null)throw Error('接続方式が不正です');dc.binaryType='arraybuffer';return {dc,pc}}
async function directOnly(pc){
 const cfg=pc.getConfiguration?.();if(cfg?.iceServers?.length)throw Error('直接通信以外の接続方式は使えません');
 if(typeof pc.getStats!=='function')return;
 const stats=await pc.getStats(),values=Array.from(stats.values()),transport=values.find(s=>s.type==='transport'&&s.selectedCandidatePairId),pair=transport?stats.get(transport.selectedCandidatePairId):values.find(s=>s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded');
 if(!pair)return; // Some browsers do not expose the selected pair.
 for(const id of [pair.localCandidateId,pair.remoteCandidateId]){const c=stats.get(id);if(c?.candidateType&&c.candidateType!=='host')throw Error('LAN内の直接接続のみ対応しています')}
}
async function rememberedSecret(s){return (await proof(s,'remember','device-registration-v1')).slice(0,32)}
function authenticate(c,s,role,beforeHostProof){
 const {dc,pc}=verifyChannel(c),t=transcript(pc,role),other=role==='host'?'phone':'host';let finish;
 return new Promise((resolve,reject)=>{
  let ended=false,checking=false;
  finish=(err)=>{if(ended)return;ended=true;clearTimeout(timer);dc.removeEventListener('message',message);dc.removeEventListener('close',closed);dc.removeEventListener('error',closed);err?reject(err):resolve({dc,pc})};
  const closed=()=>finish(Error('接続が切れました'));
  const message=async e=>{if(checking)return finish(Error('接続認証が不正です'));checking=true;try{
   if(typeof e.data!=='string'||e.data.length>400)throw Error('接続認証が不正です');
   const m=JSON.parse(e.data);if(m.t!==LABEL||m.role!==other||!await verify(s,other,t,m.mac))throw Error('接続コードが一致しません');
   await directOnly(pc);if(ended)return;
   if(role==='host'){await beforeHostProof?.();if(ended)return;const mac=await proof(s,'host',t);if(ended)return;dc.send(JSON.stringify({t:LABEL,role:'host',mac}))}
   finish();
  }catch(e){finish(e)}};
  const timer=setTimeout(()=>finish(Error('接続認証がタイムアウトしました')),AUTH);
  dc.addEventListener('message',message);dc.addEventListener('close',closed);dc.addEventListener('error',closed);
  if(role==='phone')(async()=>{try{const mac=await proof(s,'phone',t);if(!ended)dc.send(JSON.stringify({t:LABEL,role:'phone',mac}))}catch(e){finish(e)}})();
 });
}
function start(role,raw,callbacks={},Ctor=globalThis.Peer,remembered=false){
 let peer=null,conn=null,timer=null,ended=false,linked=false;let secret=role==='host'&&!remembered?newCode():code(raw),saved=null;
 function stop(message,notify){if(ended)return;ended=true;secret='';saved=null;clearTimeout(timer);try{conn?.close()}catch{}try{peer?.destroy()}catch{}if(notify)callbacks.onError?.(message)}
 function fail(e){stop(String(e?.message||e||'PC接続に失敗しました').slice(0,240),true)}
 function deadline(ms,message){clearTimeout(timer);timer=setTimeout(()=>fail(Error(message)),ms)}
 function bind(c){
  if(ended||conn){try{c.close()}catch{}return}
  conn=c;deadline(CONNECT,'直接接続できません。同じWi-Fi・ローカルネットワーク許可を確認してください');
  c.on('error',fail);c.on('close',()=>{if(!ended)fail(Error('PCとの接続が切れました'))});
  let started=false;
  const opened=async()=>{if(started||ended)return;started=true;try{
   if(c.label!==LABEL)throw Error('接続方式が違います');
   const {dc,pc}=await authenticate(c,secret,role,role==='host'&&!remembered?()=>callbacks.onRegister?.(saved):undefined);if(ended)return;
   clearTimeout(timer);secret='';linked=true;try{peer.disconnect()}catch{}
   callbacks.onReady?.(dc,pc,saved);saved=null;
  }catch(e){fail(e)}};
  c.on('open',opened);if(c.open)opened();
 }
 (async()=>{try{
  if(!globalThis.isSecureContext||typeof Ctor!=='function'||typeof crypto?.subtle?.digest!=='function')throw Error('このブラウザは簡単接続に対応していません');
  saved=remembered?secret:await rememberedSecret(secret);const id=await rendezvous(secret);if(ended)return;
  peer=new Ctor(role==='host'?id:'offline-pcq1-client-'+newCode(),{host:'0.peerjs.com',port:443,path:'/',secure:true,debug:0,config:{iceServers:[],bundlePolicy:'max-bundle',sdpSemantics:'unified-plan'}});
  deadline(CONNECT,'接続仲介サービスに接続できません。詳細設定の手動接続を試してください');
  peer.on('error',e=>{if(!linked)fail(e)});
  peer.on('disconnected',()=>{if(!linked)fail(Error('接続仲介サービスとの通信が切れました'))});
  peer.on('connection',c=>{if(role==='host')bind(c);else c.close()});
  peer.on('open',()=>{if(ended)return;if(role==='host'){if(remembered){clearTimeout(timer);callbacks.onWaiting?.()}else{deadline(TTL,'接続コードの有効時間が過ぎました');callbacks.onCode?.(formatted(secret))}}else{try{bind(peer.connect(id,{label:LABEL,serialization:'raw',reliable:true}))}catch(e){fail(e)}}});
 }catch(e){fail(e)}})();
 return {close(){stop('接続を終了しました',false)}}
}
return {code,newCode,formatted,rendezvous,fingerprint,transcript,proof,verify,directOnly,authenticate,rememberedSecret,host:(cb,Ctor)=>start('host',null,cb,Ctor),listen:(s,cb,Ctor)=>start('host',s,cb,Ctor,true),join:(s,cb,Ctor,remembered=false)=>start('phone',s,cb,Ctor,remembered)};
});
