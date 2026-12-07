'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TheaterListCore=api})(globalThis,()=>{
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).trim();
function yt(raw){try{const u=new URL(String(raw).trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return null;const host=u.hostname.toLowerCase(),a=u.pathname.split('/').filter(Boolean);let id;if(host==='youtu.be'&&a.length===1)id=a[0];else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(host)){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(a.length===2&&['shorts','embed','live'].includes(a[0]))id=a[1]}return /^[A-Za-z0-9_-]{11}$/.test(id||'')?{id,url:'https://www.youtube.com/watch?v='+id}:null}catch{return null}}
function mode(raw,choice){return choice==='pc'||choice==='auto'&&yt(raw)?'pc':'direct'}
function defaultTitle(url,name){const y=yt(url);return y?'YouTube 動画 '+y.id:String(name||'動画').replace(/\.[a-zA-Z0-9]{1,12}$/,'')}
function oldAutoTitle(r,name){const t=String(r.title||'').trim();return !t||t===String(name||'')||t===String(name||'').replace(/\.[^.]+$/,'')||t===defaultTitle(r.url,name)}
function displayTitle(r){const y=yt(r.url);return y&&(!r.title||r.title==='watch'||r.title===y.id||r.title==='watch.mp4')?'YouTube 動画 '+y.id:String(r.title||defaultTitle(r.url,r.name))}
function status(r){return ['queued','working','done','error'].includes(r.status)?r.status:'queued'}
function stats(rows){const s={all:rows.length,queued:0,working:0,done:0,error:0,pending:0};for(const r of rows)s[status(r)]++;s.pending=s.all-s.done;return s}
function filter(rows,q,kind='all',sort='newest',via='all'){const terms=norm(q).split(/\s+/).filter(Boolean);let a=rows.filter(r=>(kind==='all'||kind==='pending'&&status(r)!=='done'||kind===status(r))&&(via==='all'||(r.via||'direct')===via)&&terms.every(t=>norm([displayTitle(r),r.host,r.url,r.detail].join(' ')).includes(t)));return a.sort((x,y)=>sort==='title'?displayTitle(x).localeCompare(displayTitle(y),'ja'):sort==='oldest'?(x.added||0)-(y.added||0):sort==='status'?({working:0,error:1,queued:2,done:3}[status(x)]-({working:0,error:1,queued:2,done:3}[status(y)]))||(y.added||0)-(x.added||0):(y.added||0)-(x.added||0))}
function progress(message){const m=String(message||'').match(/(?:^|\s)(\d+(?:\.\d+)?)%/);return m?Math.max(0,Math.min(100,Number(m[1]))):null}
return {norm,yt,mode,defaultTitle,oldAutoTitle,displayTitle,status,stats,filter,progress};
});
