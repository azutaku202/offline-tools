'use strict';
(function(root,make){const a=make();if(typeof module==='object'&&module.exports)module.exports=a;else root.TheaterDownloadCore=a})(globalThis,()=>{
const MiB=1048576,GiB=1024*MiB,formats={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg'};
// A generic public HTTPS file downloader: no platform-specific extraction or host-based service rules.
function direct(raw){let u;try{u=new URL(String(raw).trim())}catch{throw Error('HTTPSの直接動画URLを入力してください')}const host=u.hostname.toLowerCase().replace(/\.$/,'');if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('HTTPSの公開ファイルURLのみ対応します');if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)||/^\d+(?:\.\d+)+$/.test(host)||/\.(?:local|localhost|internal|lan|test|invalid)$/.test(host))throw Error('公開ドメインの動画URLを入力してください');const m=u.pathname.match(/\.([a-z0-9]+)$/i),ext=m?.[1].toLowerCase();if(['m3u8','mpd','m3u','html','htm'].includes(ext))throw Error('配信リストや視聴ページではなく、動画ファイルを直接返すURLを入力してください');u.hash='';const type=formats[ext]||null;return {url:u.href,host,ext:type?ext:null,type,name:decodeName(u.pathname.split('/').pop()||'video',ext||'mp4')}}
function decodeName(s,ext){try{s=decodeURIComponent(s)}catch{}s=String(s||'video.'+ext).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,180);return s||'video.'+ext}
function responseType(header,expected){let t=String(header||'').split(';')[0].trim().toLowerCase();if(t==='video/x-m4v')t='video/mp4';if(t==='application/octet-stream'&&expected)return expected;if(!Object.values(formats).includes(t))throw Error('対応する動画ファイルが直接返されませんでした。視聴ページからの動画抽出には対応しません');if(expected&&t!==expected)throw Error('URLの拡張子と配布元の動画形式が一致しません');return t}
function fileName(p,type){if(p.ext)return p.name;const ext=Object.keys(formats).find(k=>formats[k]===type)||'mp4';return p.name.replace(/\.[a-zA-Z0-9]{1,12}$/,'').slice(0,170)+'.'+ext}
function limit(max,used,estimate,backend){let free=max-used;if(estimate&&Number.isFinite(estimate.quota)&&Number.isFinite(estimate.usage)){const reserve=Math.min(GiB,Math.max(128*MiB,estimate.quota*.1));free=Math.min(free,estimate.quota-estimate.usage-reserve)}return Math.max(0,Math.floor(Math.min(free,backend==='memory'?64*MiB:Number.MAX_SAFE_INTEGER)))}
function allowed(n){if(n.onLine===false)return false;const t=(n.connection||n.webkitConnection||n.mozConnection)?.type;return !t||t==='wifi'||t==='unknown'||t==='other'}
function declaredLength(value){if(value===null||value===undefined||value==='')return null;const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:null}
function normalizeTitle(title,fallback){return String(title||'').trim().slice(0,200)||fallback.replace(/\.[^.]+$/,'')}
return {MiB,GiB,direct,responseType,fileName,limit,allowed,declaredLength,normalizeTitle};
});
