/* OFFLINE's local achievements. Award only from completed game events or saved story clears. */
(function(root){'use strict';
const titles={online:['オンライン対戦','seal'],fall:['手とリスのパズル','blocks'],germs:['細菌撲滅','flask'],pinball:['ピンボール','ball'],breakout:['ブロック崩し','blocks'],bomber:['爆発王','bomb'],reversi:['リバーシ','stone'],shogi:['将棋','rook'],tic:['三目並べ','seal'],air:['エアホッケー','paddle'],magnet:['マグネットホッケー','paddle'],memory:['神経衰弱','book'],merge:['2048','blocks'],cards:['四色つなぎ','book'],guess:['数字当て','seal'],wolf:['人狼','seal'],dice:['サイコロ','blocks'],coin:['コイン','stone'],starcore:['STAR CORE','crystal']};
const defs=[],d=(id,g,name,metric,target,tier,description,hidden=false,derived=false)=>defs.push({id,category:titles[g][0],name,metric,target,tier,description,shape:titles[g][1],hidden,derived});
for(const g of ['fall','germs','pinball','breakout','bomber']){
 d(g+'-first',g,'初挑戦',g+'-complete',1,'bronze','練習以外のプレイを最後まで終える');
 for(const [n,t] of [[1000,'silver'],[5000,'gold'],[10000,'legend']])d(g+'-'+n,g,n.toLocaleString('ja-JP')+'点突破',g+'-score',n,t,'練習以外の完了プレイで '+n.toLocaleString('ja-JP')+'点以上');
 d(g+'-clear',g,g==='bomber'?'爆発王':'攻略完了',g+'-clear',1,'gold',g==='bomber'?'CPU戦で勝利する':'クリア条件のあるモードを達成');
}
for(const g of ['reversi','shogi','tic','air','magnet','cards']){
 d(g+'-win',g,'初勝利',g+'-win',1,'bronze','CPUとの対戦で勝利');
 d(g+'-hard',g,g==='tic'?'互角の戦い':'難敵撃破',g+'-hard',1,'gold',g==='tic'?'むずかしい以上のCPUに勝利または引き分け':'むずかしい以上のCPUに勝利');
}
d('reversi-perfect','reversi','完全制圧','reversi-perfect',1,'legend','CPUに勝利し全64マスを自分の石で埋める',true);
for(const g of ['air','magnet'])d(g+'-shutout',g,'完封勝利',g+'-shutout',1,'crystal','CPUとの対戦で無失点勝利');
d('memory-first','memory','記憶の達人','memory-clear',1,'bronze','1人モードで全ペアを発見');
d('memory-perfect','memory','完全記憶','memory-perfect',1,'legend','12ペアを12回の試行でクリア',true);
for(const n of [512,2048,4096])d('merge-'+n,'merge',n+'の結晶','merge-tile',n,n===4096?'legend':n===2048?'gold':'silver',n+'以上のタイルを完成');
d('guess-first','guess','正解！','guess-win',1,'bronze','数字当てで正解する');
d('guess-thousand','guess','千の中の一つ','guess-thousand',1,'gold','1〜1000のモードで正解する');
d('wolf-first','wolf','夜明け','wolf-complete',1,'bronze','グループで人狼を最後まで遊ぶ（個人の勝利ではない）');
d('dice-first','dice','最初の一投','dice-complete',1,'bronze','抽選結果を1回表示する（実力評価ではない）');
d('coin-first','coin','運試し','coin-complete',1,'bronze','コインの抽選結果を1回表示する（実力評価ではない）');
for(const [n,t] of [[1,'bronze'],[4,'silver'],[8,'gold'],[12,'crystal'],[16,'legend']])d('starcore-'+n,'starcore',n===16?'星核の伝説':'星の記録 '+n,'starcore-stages',n,t,'通常セーブで '+n+' 種類のステージをクリア',false,true);
for(const [g,metric,name,target,derived] of [['fall','fall-complete','パズル初挑戦',1,false],['germs','germs-clear','細菌撲滅達成',1,false],['air','air-win','ホッケー初勝利',1,false],['magnet','magnet-win','反発の達人',1,false],['reversi','reversi-win','盤上の一勝',1,false],['merge','merge-tile','合体の一歩',512,false],['starcore','starcore-stages','星の旅立ち',1,true]]){d('stamp-'+g,g,name,metric,target,'bronze','記念スタンプ：'+name,false,derived);defs.at(-1).kind='stamp';defs.at(-1).shape='seal'}
d('online-first-win','online','ネットの初勝利','online-win',1,'gold','相互確認済みのレート対戦で勝利');d('stamp-online','online','オンラインデビュー','online-first',1,'bronze','相互確認済みのレート対戦を完了');defs.at(-1).kind='stamp';defs.at(-1).shape='seal';
let book;function get(){return book||(book=root.TrophyCollection.local('offline-trophies-v1',defs))}
function starMetrics(){let n=0;try{const data=JSON.parse(root.localStorage.getItem('starcore-ascent-progress-v4')||'null');for(let i=1;i<=16;i++){const r=data?.records?.[i];if(Number.isSafeInteger(r?.clears)&&r.clears>0)n++}}catch{}return {'starcore-stages':n}}
function metrics(){const r=starMetrics();for(const m of new Set(defs.map(d=>d.metric))){if(m==='starcore-stages')continue;try{const n=Number(root.localStorage.getItem('offline-trophy-progress-v1:'+m)||0);if(Number.isSafeInteger(n)&&n>=0)r[m]=n}catch{}}return r}
function submit(values){const allowed=new Set(defs.filter(d=>!d.derived).map(d=>d.metric)),clean={};for(const [k,n] of Object.entries(values||{})){if(!allowed.has(k)||!Number.isSafeInteger(n)||n<0)continue;clean[k]=n;try{const p='offline-trophy-progress-v1:'+k,old=Number(root.localStorage.getItem(p)||0);if(!Number.isSafeInteger(old)||n>old)root.localStorage.setItem(p,String(n))}catch{}}
 return get().evaluate(clean);
}
function recordScore(id,score,clear,mode){if(!['fall','germs','pinball','breakout','bomber'].includes(id)||mode==='practice'||!Number.isSafeInteger(score)||score<0)return {fresh:[],failed:false};return submit({[id+'-complete']:1,[id+'-score']:score,[id+'-clear']:clear===true?1:0})}
function recordWin(id,difficulty,extra={}){if(!['reversi','shogi','tic','air','magnet','cards'].includes(id))return {fresh:[],failed:false};return submit({[id+'-win']:1,[id+'-hard']:['hard','very-hard','world'].includes(difficulty)?1:0,...extra})}
function renderFeatured(host){const doc=host.ownerDocument;host.replaceChildren();const earned=get().rows(metrics()).filter(d=>d.featured);const p=doc.createElement('p');p.textContent=earned.length?earned.map(d=>d.category+'・'+d.name).join(' ／ '):'お気に入りのトロフィーを最大3個展示できます。';host.append(p)}
function refreshStory(quiet=true){return get().evaluate(starMetrics(),{derived:true,quiet})}
root.OfflineTrophies=Object.freeze({get,defs,metrics,submit,recordScore,recordWin,renderFeatured,refreshStory});
})(window);
