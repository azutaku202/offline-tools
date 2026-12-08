/* Shared PeerJS transport used by games and the community leaderboard. */
(()=>{'use strict';let loading=null;
const options=()=>({secure:true,debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],sdpSemantics:'unified-plan'}});
function load(){if(typeof window.Peer==='function')return Promise.resolve(window.Peer);if(loading)return loading;
loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='theater-peerjs-1.5.5.min.js';s.async=true;let done=false;const finish=err=>{if(done)return;done=true;clearTimeout(timer);if(err||typeof window.Peer!=='function'){s.remove();reject(Error(err||'通信ライブラリの読み込み失敗'))}else resolve(window.Peer)};const timer=setTimeout(()=>finish('通信ライブラリの読み込みがタイムアウトしました'),10000);s.onload=()=>finish();s.onerror=()=>finish('通信ライブラリの読み込み失敗');document.head.append(s)}).catch(err=>{loading=null;throw err});return loading}
window.OfflinePeerTransport75=Object.freeze({load,options});
})();
