'use strict';
// One-to-one, manually authenticated WebRTC connection. No STUN/TURN or signaling server.
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflinePCLink=api})(globalThis,()=>{
const PREFIX='OFFLINE-LINK-1:',LABEL='offline-pc-link-v1',CHUNK=16384,TIMEOUT=60000;
const idOK=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
function randomID(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
function localAddress(s){if(/^[a-z0-9-]+\.local\.?$/i.test(s))return true;if(/^(?:fe[89ab][0-9a-f]|f[cd][0-9a-f]{2}):[0-9a-f:%]+$/i.test(s))return true;const a=s.split('.');return a.length===4&&a.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&+x<=255)&&(+a[0]===10||(+a[0]===172&&+a[1]>=16&&+a[1]<=31)||(+a[0]===192&&+a[1]===168))}
function localSDP(s){if(typeof s!=='string'||s.length>100000||!/^v=0\r?\n/.test(s)||!/^a=fingerprint:sha-256 /m.test(s))throw Error('接続コードの形式が不正です');const lines=s.split(/\r?\n/),keep=lines.filter(l=>{if(!l.startsWith('a=candidate:'))return true;const a=l.slice(2).trim().split(/\s+/);return a[6]==='typ'&&a[7]==='host'&&localAddress(a[4]||'')});if(!keep.some(l=>l.startsWith('a=candidate:')))throw Error('LAN内の接続候補がありません。同じWi-Fi・ローカルネットワーク許可を確認してください。');return keep.join('\r\n').replace(/(?:\r\n)*$/,'\r\n')}
function encode(type,id,sdp){if(!idOK(id)||!['offer','answer'].includes(type))throw Error('接続コードが不正です');return PREFIX+btoa(JSON.stringify({type,id,sdp:localSDP(sdp)}))}
function decode(raw,type){const t=String(raw||'').trim();if(!t.startsWith(PREFIX)||t.length>160000)throw Error('接続コードを貼り付けてください');let d;try{d=JSON.parse(atob(t.slice(PREFIX.length)))}catch{throw Error('接続コードが壊れています')}if(!d||d.type!==type||!idOK(d.id))throw Error('接続コードの種類が違います');return {type,id:d.id,sdp:localSDP(d.sdp)}}
function rtc(){if(!globalThis.isSecureContext||typeof RTCPeerConnection!=='function')throw Error('WebRTC対応のブラウザで開いてください');return new RTCPeerConnection({iceServers:[],iceTransportPolicy:'all',bundlePolicy:'max-bundle'})}
async function gather(pc){if(pc.iceGatheringState!=='complete')await new Promise((ok,no)=>{const finish=e=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);e?no(e):ok()};const change=()=>{if(pc.iceGatheringState==='complete')finish()};const timer=setTimeout(()=>finish(Error('接続候補の確認がタイムアウトしました')),12000);pc.addEventListener('icegatheringstatechange',change);change()});return localSDP(pc.localDescription?.sdp)}
function channel(dc){if(!dc||dc.label!==LABEL||dc.ordered===false||dc.maxRetransmits!=null||dc.maxPacketLifeTime!=null)throw Error('接続方式が不正です');dc.binaryType='arraybuffer';return dc}
async function offer(onChannel){const pc=rtc(),id=randomID();try{const dc=channel(pc.createDataChannel(LABEL,{ordered:true}));onChannel(dc,pc);await pc.setLocalDescription(await pc.createOffer());const code=encode('offer',id,await gather(pc));return {pc,code,async accept(raw){const d=decode(raw,'answer');if(d.id!==id)throw Error('別の接続コードです');await pc.setRemoteDescription({type:'answer',sdp:d.sdp})}}}catch(e){pc.close();throw e}}
async function answer(raw,onChannel){const d=decode(raw,'offer'),pc=rtc();try{let accepted=false;pc.ondatachannel=e=>{try{if(accepted)throw Error('複数接続は非対応です');accepted=true;onChannel(channel(e.channel),pc)}catch{pc.close()}};await pc.setRemoteDescription({type:'offer',sdp:d.sdp});await pc.setLocalDescription(await pc.createAnswer());return {pc,code:encode('answer',d.id,await gather(pc))}}catch(e){pc.close();throw e}}
const routeOK=(route,method)=>typeof route==='string'&&((route==='health'||route==='jobs')&&method==='GET'||route==='jobs'&&method==='POST'||/^jobs\/(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(route)&&['GET','DELETE'].includes(method)||/^jobs\/(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/cancel$/i.test(route)&&method==='POST'||/^jobs\/(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/files\/\d+$/i.test(route)&&method==='GET');
const ridOK=id=>Number.isInteger(id)&&id>0&&id<=0xffffffff;
function frame(id,bytes){const a=new Uint8Array(4+bytes.byteLength);new DataView(a.buffer).setUint32(0,id);a.set(bytes,4);return a.buffer}
function unframe(buf){if(!(buf instanceof ArrayBuffer)||buf.byteLength<=4||buf.byteLength>CHUNK+4)throw Error('転送データの形式が不正です');return {id:new DataView(buf).getUint32(0),bytes:new Uint8Array(buf,4)}}
function send(dc,o){if(dc.readyState!=='open')throw Error('PCとの接続が切れました');dc.send(JSON.stringify(o))}
function parse(data){if(typeof data!=='string'||data.length>65536)throw Error('通信データが不正です');const v=JSON.parse(data);if(!v||!ridOK(v.id))throw Error('通信IDが不正です');return v}
function serve(dc,fetcher){
 let active=null,closed=false;
 function clear(a){if(active===a)active=null;clearTimeout(a.timer);a.ac.abort();a.reader?.cancel().catch(()=>{})}
 function timeout(a){clearTimeout(a.timer);a.timer=setTimeout(()=>{if(active===a){try{send(dc,{t:'error',id:a.id,message:'転送がタイムアウトしました'})}catch{}clear(a)}},TIMEOUT)}
 function error(a,e){if(active!==a)return;try{send(dc,{t:'error',id:a.id,message:String(e.message||e).slice(0,400)})}catch{}clear(a)}
 async function request(m){
 if(active)throw Error('別の要求を処理中です');
 if(!routeOK(m.route,m.method)||m.route==='jobs'&&m.method==='POST'&&(!m.body||m.body.permission!==true))throw Error('許可されていない要求です');
 const a={id:m.id,ac:new AbortController(),reader:null,left:null,reading:false,timer:null};active=a;timeout(a);
 try{const r=await fetcher(m.route,m.method,m.body,a.ac.signal);if(active!==a){await r.body?.cancel();return}if(r.redirected||!r.body)throw Error('PC応答が不正です');a.reader=r.body.getReader();send(dc,{t:'headers',id:a.id,status:r.status,type:r.headers.get('content-type')||'application/octet-stream',length:r.headers.get('content-length')});timeout(a)}catch(e){error(a,e)}
 }
 async function pull(a){
 if(a.reading||!a.reader)return error(a,Error('転送要求が重複しました'));a.reading=true;timeout(a);
 try{while(!a.left?.length){const r=await a.reader.read();if(active!==a)return;if(r.done){send(dc,{t:'end',id:a.id});clear(a);return}a.left=r.value}
 const b=a.left.subarray(0,CHUNK);a.left=a.left.subarray(b.length);if(active!==a)return;dc.send(frame(a.id,b));a.reading=false;timeout(a)}catch(e){error(a,e)}
 }
 const message=e=>{let m;try{m=parse(e.data);if(m.t==='request'){request(m).catch(e=>{try{send(dc,{t:'error',id:m.id,message:String(e.message||e).slice(0,400)})}catch{}})}else if(active?.id===m.id){if(m.t==='cancel')clear(active);else if(m.t==='pull')pull(active);else throw Error('不明な要求')}}catch{dc.close()}};
 const stop=()=>{if(closed)return;closed=true;if(active)clear(active);dc.removeEventListener('message',message)};
 dc.addEventListener('message',message);dc.addEventListener('close',stop);dc.addEventListener('error',stop);return stop;
}
function client(dc){
 let active=null,seq=0,closed=false;
 function clear(a){if(active===a)active=null;clearTimeout(a.timer);a.signal?.removeEventListener('abort',a.abort)}
 function stop(a,e,notify=true){if(active!==a)return;if(notify)try{send(dc,{t:'cancel',id:a.id})}catch{}clear(a);a.reject(e);try{a.controller?.error(e)}catch{}a.pullReject?.(e)}
 function timer(a){clearTimeout(a.timer);a.timer=setTimeout(()=>stop(a,Error('PCとの転送がタイムアウトしました')),TIMEOUT)}
 function message(e){let m;try{
 if(typeof e.data!=='string'){
 const b=unframe(e.data),a=active;if(!a||b.id!==a.id)return;if(!a.controller||!a.pullResolve)throw Error('予期しない転送データです');clearTimeout(a.timer);const done=a.pullResolve;a.pullResolve=a.pullReject=null;a.controller.enqueue(b.bytes);done();return;
 }
 m=parse(e.data);const a=active;if(!a||a.id!==m.id)return;
 if(m.t==='error'){stop(a,Error(String(m.message||'PC側の処理に失敗しました').slice(0,400)),false);return}
 if(m.t==='headers'){
 if(a.controller||!Number.isInteger(m.status)||m.status<200||m.status>599||typeof m.type!=='string')throw Error('PC応答が不正です');clearTimeout(a.timer);
 const headers=new Headers({'Content-Type':m.type});if(m.length!==null&&m.length!==undefined)headers.set('Content-Length',String(m.length));
 const stream=new ReadableStream({start(c){a.controller=c},pull(){if(active!==a)return;return new Promise((ok,no)=>{a.pullResolve=ok;a.pullReject=no;timer(a);try{send(dc,{t:'pull',id:a.id})}catch(e){stop(a,e,false)}})},cancel(){if(active===a){try{send(dc,{t:'cancel',id:a.id})}catch{}clear(a);a.pullResolve?.()}}},{highWaterMark:0});
 a.resolve(new Response(stream,{status:m.status,headers}));timer(a);return;
 }
 if(m.t==='end'){if(!a.controller||!a.pullResolve)throw Error('転送が途中で終了しました');const done=a.pullResolve;clear(a);a.controller.close();done();return}
 throw Error('PC応答が不正です');
 }catch(e){if(active)stop(active,e);try{dc.close()}catch{}}}
 const close=()=>{closed=true;if(active)stop(active,Error('PCとの接続が切れました'),false);dc.removeEventListener('message',message)};
 dc.addEventListener('message',message);dc.addEventListener('close',close);dc.addEventListener('error',close);
 return (route,method,body,signal)=>new Promise((resolve,reject)=>{
 if(closed||dc.readyState!=='open')return reject(Error('PCとの接続が切れました'));if(active)return reject(Error('別の転送を処理中です'));if(!routeOK(route,method))return reject(Error('許可されていない要求です'));if(signal?.aborted)return reject(Error('中止しました'));
 seq=seq===0xffffffff?1:seq+1;const a={id:seq,resolve,reject,signal,timer:null,controller:null,pullResolve:null,pullReject:null};active=a;a.abort=()=>stop(a,Error('中止しました'));signal?.addEventListener('abort',a.abort,{once:true});timer(a);try{send(dc,{t:'request',id:a.id,route,method,body})}catch(e){stop(a,e,false)}
 });
}
return {offer,answer,encode,decode,localSDP,localAddress,routeOK,frame,unframe,serve,client,CHUNK};
});
