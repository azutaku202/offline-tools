/* Independently implemented device-only scorebook. No network, identity or telemetry. */
(function(root){
'use strict';
const LIMIT=10;
const safeGroup=g=>typeof g==='string'&&/^[a-z0-9-]{1,100}$/.test(g);
const safeId=id=>typeof id==='string'&&/^[a-z0-9-]{8,100}$/.test(id);
function create(storage,prefix){
 const base=g=>prefix+':'+g+':';
 const order=(a,b)=>Number(b.clear)-Number(a.clear)||b.score-a.score||a.at-b.at||a.id.localeCompare(b.id);
 function scan(group){
  if(!safeGroup(group))throw Error('Invalid category');
  const p=base(group),keys=[];
  for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith(p))keys.push(k)}
  const rows=[];
  for(const k of keys){try{const r=JSON.parse(storage.getItem(k)),id=k.slice(p.length);if(r&&safeId(id)&&r.id===id&&Number.isSafeInteger(r.score)&&r.score>=0&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<=8640000000000000&&typeof r.clear==='boolean')rows.push(r)}catch{}}
  return rows.sort(order);
 }
 function read(group){try{return {ok:true,rows:scan(group).slice(0,LIMIT)}}catch{return {ok:false,rows:[]}}}
 function record(group,id,score,clear=false){
  if(!safeGroup(group)||!safeId(id)||!Number.isSafeInteger(score)||score<0||typeof clear!=='boolean')return {ok:false};
  const k=base(group)+id;
  try{
   const before=scan(group);
   const existing=storage.getItem(k);
   if(existing!==null){
    let saved;try{saved=JSON.parse(existing)}catch{}
    if(saved&&saved.id===id&&saved.score===score&&saved.clear===clear&&Number.isSafeInteger(saved.at)&&saved.at>=0&&saved.at<=8640000000000000)return {ok:true,duplicate:true,rank:null,best:false};
    return {ok:false,conflict:true};
   }
   const r={id,score,clear,at:Date.now()};storage.setItem(k,JSON.stringify(r));
   if(storage.getItem(k)!==JSON.stringify(r))return {ok:false};
   const rows=scan(group),rank=rows.findIndex(x=>x.id===id)+1;
   // Each completed game is its own key. Concurrent tabs never overwrite another result.
   // Entries outside the top ten cannot outrank the retained ten.
   for(const old of rows.slice(LIMIT)){try{storage.removeItem(base(group)+old.id)}catch{}}
   return {ok:true,rank:rank>0&&rank<=LIMIT?rank:null,best:rank===1&&(!before.length||Number(clear)>Number(before[0].clear)||clear===before[0].clear&&score>before[0].score)};
  }catch{return {ok:false}}
 }
 return {read,record};
}
function runId(){try{return root.crypto.randomUUID().toLowerCase()}catch{return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2)}}
function local(prefix){try{return create(root.localStorage,prefix)}catch{return create(null,prefix)}}
function panel(book,parent,group,label,opts={}){
 const d=parent.ownerDocument,make=(tag,txt,cls)=>{const e=d.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
 const box=make('details',null,'scorebook-panel');box.open=!!opts.open;
 box.append(make('summary','端末内ランキング TOP 10'),make('p',label,'scorebook-label'));
 const list=make('ol',null,'scorebook-list'),empty=make('p',null,'scorebook-empty');box.append(list,empty);
 function refresh(){
  const r=book.read(group);list.replaceChildren();empty.hidden=r.ok&&r.rows.length>0;empty.textContent=r.ok?'完了したプレイの記録はまだありません。':'端末の記録を読み込めません。';
  r.rows.forEach((row,i)=>{const li=make('li',null,'scorebook-row');li.dataset.rank=String(i+1);const place=make('b',String(i+1),'scorebook-place'),value=make('strong',row.score.toLocaleString('ja-JP')+' 点'),meta=make('small',(opts.showClear?(row.clear?'クリア・':'終了・'):'')+new Date(row.at).toLocaleDateString('ja-JP'));li.append(place,value,meta);list.append(li)});
 }
 box.addEventListener('toggle',()=>{if(box.open)refresh()});parent.append(box);refresh();return {box,refresh};
}
root.LocalScorebook=Object.freeze({create,local,runId,panel});
})(typeof window==='undefined'?globalThis:window);
