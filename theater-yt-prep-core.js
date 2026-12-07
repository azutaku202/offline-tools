'use strict';
(function(root,make){const api=make();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineYouTubePrep=api})(globalThis,()=>{
const videoId=/^[A-Za-z0-9_-]{11}$/,playlistId=/^[A-Za-z0-9_-]{2,150}$/;
function parse(raw){let u;try{u=new URL(String(raw).trim())}catch{return null}if(u.protocol!=='https:'||u.username||u.password||u.port)return null;const host=u.hostname.toLowerCase().replace(/\.$/,'');if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(host))return null;const parts=u.pathname.split('/').filter(Boolean);let id=null,list=null;if(host==='youtu.be'&&parts.length===1)id=parts[0];else if(host!=='youtu.be'){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(parts.length===2&&['shorts','live','embed'].includes(parts[0]))id=parts[1];else if(u.pathname==='/playlist')list=u.searchParams.get('list')}if(videoId.test(id||''))return {key:'v:'+id,kind:'video',id,url:'https://www.youtube.com/watch?v='+id};if(playlistId.test(list||''))return {key:'p:'+list,kind:'playlist',id:list,url:'https://www.youtube.com/playlist?list='+list};return null}
function title(value,parsed){return String(value||'').trim().slice(0,200)||(parsed.kind==='playlist'?'再生リスト ':'動画 ')+parsed.id}
function normalize(row){const p=parse(row?.url);if(!p)return null;return {...p,title:title(row.title,p),added:Number(row.added)||Date.now(),checkedAt:Number.isFinite(row.checkedAt)&&row.checkedAt>0?row.checkedAt:0}}
function filter(rows,q,state){q=String(q||'').normalize('NFKC').trim().toLowerCase();return rows.filter(r=>(state==='all'||(state==='checked')===!!r.checkedAt)&&(!q||[r.title,r.id].some(s=>String(s).normalize('NFKC').toLowerCase().includes(q))))}
return {parse,title,normalize,filter};
});
