/* OFFLINE Arcade hub: independent, local-only records and navigation. */
(function(root){
'use strict';
const catalogue={
 pinball:['ピンボール','action'],breakout:['ブロック崩し','action'],bomber:['爆発王','action'],cards:['四色つなぎ','board'],reversi:['オセロ（リバーシ）','board'],shogi:['将棋','board'],air:['エアホッケー','action'],magnet:['マグネットホッケー','action'],fall:['手とリスのパズル','puzzle'],germs:['細菌撲滅','puzzle'],merge:['2048','puzzle'],tic:['三目並べ','board'],memory:['神経衰弱','puzzle'],wolf:['人狼','party'],guess:['数字当て','puzzle'],dice:['サイコロ','party'],coin:['コイン','party'],starcore:['STAR CORE','action'],online:['オンライン対戦広場','online']
};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const counted=new Set(['pinball','breakout','bomber','cards','reversi','shogi','air','magnet','fall','germs','merge','tic','memory','guess']);
const results=new Set(['win','loss','draw','clear','complete']);
const prefix='offline-arcade-hub64:';
const localDay=t=>{const d=new Date(t+9*3600000);return d.toISOString().slice(0,10)};
function create(store,clock=Date.now){
 const read=k=>{try{return JSON.parse(store.getItem(prefix+k)||'null')}catch{return null}};
 const save=(k,v)=>{try{const s=JSON.stringify(v);store.setItem(prefix+k,s);return store.getItem(prefix+k)===s}catch{return false}};
 const remove=k=>{try{store.removeItem(prefix+k);return true}catch{return false}};
 function keyList(){const keys=[];try{for(let i=0;i<store.length;i++){const k=store.key(i);if(k&&k.startsWith(prefix+'run:'))keys.push(k.slice(prefix.length))}}catch{}return keys}
 function valid(r){return r&&counted.has(r.game)&&results.has(r.result)&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<8640000000000000&&Number.isSafeInteger(r.score)&&r.score>=0}
 function history(){return keyList().map(k=>({key:k,row:read(k)})).filter(x=>valid(x.row)).sort((a,b)=>b.row.at-a.row.at||b.key.localeCompare(a.key))}
 function record(id,game,result,score=0){
  if(typeof id!=='string'||!/^[a-z0-9-]{8,100}$/i.test(id)||!counted.has(game)||!results.has(result)||!Number.isSafeInteger(score)||score<0)return {ok:false};
  const key='run:'+id,previous=read(key);if(valid(previous))return {ok:true,duplicate:true};
  const row={game,result,score,at:clock()};if(!valid(row)||!save(key,row))return {ok:false};
  // No timed rewards, coins, login streaks or remotely trusted ratings. Keep a bounded local history.
  for(const entry of history().slice(500))remove(entry.key);
  return {ok:true,duplicate:false};
 }
 function favorite(game){return own(catalogue,game)&&read('fav:'+game)===true}
 function setFavorite(game,value){return own(catalogue,game)&&(value?save('fav:'+game,true):remove('fav:'+game))}
 function last(game){if(!own(catalogue,game))return false;return save('last',{game,at:clock()})}
 function recent(){const r=read('last');return r&&own(catalogue,r.game)?r:null}
 function stats(){
  const now=localDay(clock()),all=history().map(x=>x.row),today=all.filter(r=>localDay(r.at)===now);
  return {today:today.length,diversity:new Set(today.map(r=>r.game)).size,success:today.filter(r=>r.result==='win'||r.result==='clear').length,total:all.length,recent:all.slice(0,5)};
 }
 return {record,favorite,setFavorite,last,recent,stats};
}
let store;try{store=root.localStorage}catch{}
const book=create(store);
let current=null,hub=null;
const labels={win:'勝利',loss:'敗北',draw:'引き分け',clear:'クリア',complete:'プレイ完了'};
const el=(tag,txt,cls)=>{const n=root.document.createElement(tag);if(txt!==undefined&&txt!==null)n.textContent=txt;if(cls)n.className=cls;return n};
function button(txt,fn,cls){const b=el('button',txt,cls);b.type='button';b.addEventListener('click',fn);return b}
function start(game,mode){
 current=null;if(!own(catalogue,game))return;
 book.last(game);
 if(!counted.has(game)||mode==='practice')return;
 const id=root.LocalScorebook?.runId?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 current={id,game,done:false};
}
function finish(game,result,score=0){
 if(!current||current.game!==game||current.done)return false;
 const r=book.record(current.id,game,result,score);if(!r.ok)return false;
 current.done=true;
 const box=root.document.getElementById('hubResult64');if(box){
  const s=book.stats();box.textContent=labels[result]+' ・ 本日の記録 '+s.today+'回';
  box.hidden=false;
  if(!root.document.hidden&&root.document.documentElement.dataset.ui41Motion==='rich'&&root.document.documentElement.dataset.gameMotion46!=='off'&&!root.matchMedia('(prefers-reduced-motion: reduce)').matches)box.classList.add('hub64-stamp');
 }
 return true;
}
function reset(){current=null;const box=root.document.getElementById('hubResult64');if(box){box.hidden=true;box.classList.remove('hub64-stamp')}}
function favoriteButton(game){
 const b=button('',()=>{if(book.setFavorite(game,!book.favorite(game)))draw();hub?.refresh()},'hub64-favorite');
 function draw(){const on=book.favorite(game);b.textContent=on?'★ お気に入り登録済み':'☆ お気に入りに登録';b.setAttribute('aria-pressed',String(on))}
 draw();return b;
}
function mount(nav,host){
 if(!nav||!host)return;
 const categories=[['all','すべて'],['action','アクション'],['board','対戦・ボード'],['puzzle','パズル'],['party','パーティー'],['online','オンライン'],['fav','★ お気に入り']];
 const box=el('section',null,'hub64'),search=el('input',null,'hub64-search');search.type='search';search.placeholder='ゲームを探す';search.setAttribute('aria-label','ゲームを検索');
 const filters=el('div',null,'hub64-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','ゲームの種類');
 const status=el('p',null,'hub64-status');status.setAttribute('aria-live','polite');
 const recent=el('div',null,'hub64-recent'),details=el('details',null,'hub64-goals'),summary=el('summary','今日の目標・プレイ記録'),inside=el('div',null,'hub64-goal-body');
 details.append(summary,inside);
 const help=el('details',null,'hub64-guide');help.append(el('summary','初めて遊ぶ方へ'),el('p','ゲームを選び、モードと難易度を設定してスタート。タイトルの「ヘルプ・遊び方」から操作を確認できます。お気に入り登録すると一覧からすぐ見つかります。'),el('p','記録・目標・お気に入りはこの端末だけに保存されます。通信対戦の成績や実力レートとは別です。'));
 box.append(recent,search,filters,status,details,help);host.append(box);
 let category='all';const buttons=new Map();
 function drawFilter(){
  const q=search.value.trim().normalize('NFKC').toLocaleLowerCase('ja');let count=0;
  for(const item of nav.children){
   const game=item.dataset.hubGame,info=catalogue[game];
   if(!info){item.hidden=false;continue}
   const searchable=(info[0]+' '+item.textContent).normalize('NFKC').toLocaleLowerCase('ja');
   item.hidden=!(searchable.includes(q)&&(category==='all'||category==='fav'&&book.favorite(game)||info[1]===category));
   if(!item.hidden)count++;
  }
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(category===id));
  status.textContent=count?count+'件':'該当するゲームがありません';
 }
 for(const [id,name] of categories){const b=button(name,()=>{category=id;drawFilter()},'hub64-chip');buttons.set(id,b);filters.append(b)}
 search.addEventListener('input',drawFilter);
 function refresh(){
  drawFilter();recent.replaceChildren();const last=book.recent();
  if(last){const target=[...nav.children].find(n=>n.dataset.hubGame===last.game);if(target){recent.append(el('small','前回のゲーム'),button(catalogue[last.game][0]+' を開く',()=>target.click(),'hub64-resume'))}}
  const s=book.stats();inside.replaceChildren();
  inside.append(el('p','日本時間の今日・端末内のみ。遊ぶ目安として自由に使えます。'));
  for(const [text,n,total] of [['記録対象のゲームを最後まで遊ぶ',s.today,3],['異なるゲームを遊ぶ',s.diversity,2],['CPUに勝つ・クリアする',s.success,1]]){
   const line=el('div',null,'hub64-goal');const label=el('span',text),value=el('strong',Math.min(n,total)+' / '+total+(n>=total?' ✓':''));
   const progress=el('progress');progress.max=total;progress.value=Math.min(n,total);progress.setAttribute('aria-label',text);
   line.append(label,value,progress);inside.append(line);
  }
  inside.append(el('p','保存された直近500件まで：'+s.total+'件'));
  if(s.recent.length){const list=el('ul',null,'hub64-history');for(const r of s.recent){const row=el('li');row.append(el('span',catalogue[r.game][0]),el('strong',labels[r.result]+(r.score?'・'+r.score.toLocaleString('ja-JP')+'点':'')),el('small',new Date(r.at).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo'})));list.append(row)}inside.append(list)}
  else inside.append(el('p','対象ゲームを最後まで遊ぶと記録が表示されます。'));
 }
 hub={refresh};refresh();
 root.addEventListener('pageshow',refresh);root.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(prefix))refresh()});
 return hub;
}
root.OfflineArcadeHub=Object.freeze({create,catalogue,localDay,book,start,finish,reset,mount,favoriteButton,refresh:()=>hub?.refresh()});
})(typeof window==='undefined'?globalThis:window);
