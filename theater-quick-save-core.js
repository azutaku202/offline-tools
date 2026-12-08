'use strict';
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make(require('./theater-download-core.js'),require('./theater-yt-prep-core.js'));else root.TheaterQuickSave=make(root.TheaterDownloadCore,root.OfflineYouTubePrep)})(globalThis,(D,Y)=>{
 function target(raw){
  const value=String(raw??'').trim();
  if(!value||value.length>8192||/\s/.test(value))throw Error('動画のHTTPSリンクを1件入力してください');
  const official=Y.parse(value);
  if(official)return {kind:'youtube',url:official.url,kindOfVideo:official.kind};
  let u;try{u=new URL(value)}catch{throw Error('有効な動画のURLを入力してください')}const host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(['youtube.com','youtu.be','googlevideo.com','youtube-nocookie.com','ytimg.com'].some(d=>host===d||host.endsWith('.'+d)))throw Error('YouTubeの動画ページまたは再生リストの公式リンクを入力してください');
  const p=D.direct(value);return {kind:'direct',...p};
 }
 function task(p,id){
  if(p?.kind!=='direct')throw Error('直接保存できる動画ファイルURLではありません');
  return {id,via:'direct',url:p.url,host:p.host,title:D.normalizeTitle('',p.name),status:'queued',detail:'',selected:false};
 }
 function prepLink(p){if(p?.kind!=='youtube')throw Error('YouTubeのリンクではありません');return 'theater-yt-prep.html#add='+encodeURIComponent(p.url)}
 function nativeLink(p){
  if(p?.kind!=='youtube'||p.kindOfVideo!=='video')throw Error('YouTubeの動画リンクを入力してください');
  const y=Y.parse(p.url);
  if(!y||y.kind!=='video'||y.url!==p.url)throw Error('動画URLが不正です');
  return 'palladium://download?url='+encodeURIComponent(y.url);
 }
 function parsePrepHash(hash){try{if(!hash.startsWith('#add=')||hash.length>24576)return null;return Y.parse(decodeURIComponent(hash.slice(5)))}catch{return null}}
 return {target,task,prepLink,nativeLink,parsePrepHash};
});
