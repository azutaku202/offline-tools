/* Local archive: Japanese normalization and ranked search adapted from castle-map-300. */
const VaultCore=(()=>{'use strict';
const MiB=1048576, MAX_FILE=24*MiB, MAX_RECORDS=500, MAX_BACKUP=64*MiB, TEXT_LIMIT=256*1024, categories=['生活・手続き','学習・参考資料','機器・説明書','防災・備え','メモ・控え','その他'];
const types={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',txt:'text/plain',csv:'text/csv',md:'text/plain',json:'application/json',log:'text/plain'};
const mime=n=>typeof n==='string'&&Object.hasOwn(types,n.split('.').pop().toLowerCase())?types[n.split('.').pop().toLowerCase()]:null;
const isText=t=>typeof t==='string'&&(t.startsWith('text/')||t==='application/json');
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/\s+/g,' ').trim();
const words=s=>[...new Set(norm(s).split(/[\s,、]+/).filter(Boolean))];
const tags=s=>[...new Set(String(s??'').split(/[,、]/).map(x=>x.trim()).filter(Boolean))].slice(0,20);
const str=(s,n)=>typeof s==='string'&&s.length<=n;
function date(s){if(s==='')return true;if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'0001-01-01'||s>'9999-12-31')return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s}
function today(d=new Date()){return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function freshness(r,now=today()){if(r.review&&r.review<=now)return 'due';if(r.review){const days=(Date.parse(r.review+'T00:00:00Z')-Date.parse(now+'T00:00:00Z'))/86400000;if(days<=7)return 'soon'}return r.checked?'ok':'unknown'}
function validURL(s){if(s==='')return true;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
const hashOK=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h);
function valid(r){return r&&str(r.id,100)&&r.id.length>0&&str(r.title,120)&&r.title.trim()&&categories.includes(r.category)&&str(r.tags,200)&&str(r.body,60000)&&str(r.source,160)&&str(r.url,1000)&&validURL(r.url)&&date(r.checked)&&date(r.review)&&(!r.checked||!r.review||r.review>=r.checked)&&Number.isFinite(r.created)&&Number.isFinite(r.updated)&&r.updated>=r.created&&str(r.text,TEXT_LIMIT)&&(!r.file?(r.text===''):(str(r.file.name,255)&&!!mime(r.file.name)&&r.file.type===mime(r.file.name)&&Number.isInteger(r.file.size)&&r.file.size>=0&&r.file.size<=MAX_FILE&&hashOK(r.file.hash)&&(!r.text||isText(r.file.type))))}
function index(r){return {r,title:norm(r.title),tags:norm(r.tags),source:norm(r.source+' '+r.url),body:norm(r.body),file:norm(r.file?.name),text:norm(r.text)}}
function rank(x,query){const ws=words(query);if(!ws.length)return 0;let n=0;for(const w of ws){if(x.title===w)n+=100;else if(x.title.startsWith(w))n+=60;else if(x.title.includes(w))n+=40;else if(x.tags.includes(w))n+=25;else if(x.source.includes(w)||x.file.includes(w))n+=15;else if(x.body.includes(w)||x.text.includes(w))n+=5;else return -1}return n}
function snippet(r,q){const ws=words(q);for(const raw of [r.body,r.text]){if(!raw)continue;const n=norm(raw);for(const w of ws){const i=n.indexOf(w);if(i>=0){const start=Math.max(0,i-45);return (start?'…':'')+n.slice(start,i+w.length+85)+(n.length>i+w.length+85?'…':'')}}}return r.body.slice(0,120)}
function sorted(indexes,query,category,state,now=today()){return indexes.map(x=>({r:x.r,rank:rank(x,query)})).filter(x=>x.rank>=0&&(!category||x.r.category===category)&&(!state||freshness(x.r,now)===state)).sort((a,b)=>b.rank-a.rank||b.r.updated-a.r.updated||a.r.title.localeCompare(b.r.title,'ja')).map(x=>x.r)}
return Object.freeze({MiB,MAX_FILE,MAX_RECORDS,MAX_BACKUP,TEXT_LIMIT,categories,mime,isText,norm,words,tags,date,today,freshness,validURL,hashOK,valid,index,rank,snippet,sorted})
})();
