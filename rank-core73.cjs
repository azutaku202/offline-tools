'use strict';
// Server-side ledger. Independent of browser storage. Results require two authenticated matching reports.
const GAMES=Object.freeze(["三目並べ","オセロ","神経衰弱","数字当て","将棋","エアホッケー","マグネットホッケー","マグネットホッケー（3球）","爆発王","ピンボール","ブロック崩し","サイコロ","コイン"]),AVATARS=Object.freeze(["star","moon","castle","leaf","gem","flame","wave","snow"]);
const validName=n=>typeof n==='string'&&n===n.trim()&&[...n].length>=1&&[...n].length<=16&&!/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u.test(n)&&/[^\s\u200d\ufe0f]/u.test(n);
const idOK=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const tokenOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const blank=()=>({rating:1500,wins:0,losses:0,draws:0,played:0});
function create(db,options){const {random,hash,clock=Date.now}=options;db.accounts=db.accounts||{};db.matches=db.matches||{};
 const fail=(message,code=400)=>{const e=new Error(message);e.status=code;throw e};
 function auth(b){const a=idOK(b.id)&&db.accounts[b.id];if(!a||!tokenOK(b.token)||hash(b.token)!==a.secret)fail('公開プロフィールを認証できません',401);return a}
 const profile=a=>({id:a.id,nick:a.nick,avatar:a.avatar,stats:a.stats});
 const board=game=>Object.values(db.accounts).filter(a=>a.stats[game]?.played>0).sort((a,b)=>b.stats[game].rating-a.stats[game].rating||b.stats[game].wins-a.stats[game].wins||a.id.localeCompare(b.id));
 function rated(a,game){return a.stats[game]||(a.stats[game]=blank())}
 function cleanup(){const t=clock();for(const [k,m] of Object.entries(db.matches))if(!m.done&&t-m.at>24*3600e3)delete db.matches[k]}
 function dispatch(op,b={}){
  if(!b||typeof b!=='object'||Array.isArray(b))fail('不正なリクエスト');
  if(op==='health')return {ok:true,protocol:1};
  if(op==='register'){if(!validName(b.nick)||!AVATARS.includes(b.avatar))fail('ニックネームまたはアイコンが不正です');if(Object.keys(db.accounts).length>=50000)fail('登録上限に達しました',503);let id=random(16);while(db.accounts[id])id=random(16);const token=random(32);db.accounts[id]={id,nick:b.nick,avatar:b.avatar,secret:hash(token),stats:{}};return {account:{...profile(db.accounts[id]),token}}}
  if(op==='update'){const a=auth(b);if(!validName(b.nick)||!AVATARS.includes(b.avatar))fail('プロフィールが不正です');a.nick=b.nick;a.avatar=b.avatar;return {profile:profile(a)}}
  if(op==='delete'){const a=auth(b);delete db.accounts[a.id];for(const [k,m] of Object.entries(db.matches))if(m.players.includes(a.id))delete db.matches[k];return {ok:true}}
  if(op==='profile'){if(!idOK(b.id)||!db.accounts[b.id])fail('公開プロフィールが見つかりません',404);const a=db.accounts[b.id],p=profile(a);return {profile:p,ranks:Object.fromEntries(GAMES.filter(g=>p.stats[g]?.played).map(g=>[g,board(g).findIndex(x=>x.id===a.id)+1]))}}
  if(op==='list'){if(!GAMES.includes(b.game))fail('ゲームが不正です');const list=board(b.game);return {game:b.game,total:list.length,rows:list.slice(0,100).map((a,i)=>({rank:i+1,id:a.id,nick:a.nick,avatar:a.avatar,...a.stats[b.game]}))}}
  if(op==='receipt'){const a=auth(b),m=idOK(b.match)&&db.matches[b.match];if(!m||!m.players.includes(a.id))fail('対戦記録がありません',404);return {status:m.done?'applied':m.conflict?'conflict':'pending',delta:m.done?m.delta[m.players.indexOf(a.id)]:null,winner:m.done?m.winner:null}}
  if(op==='report'){
   const a=auth(b);if(!idOK(b.match)||!GAMES.includes(b.game)||!Array.isArray(b.players)||b.players.length!==2||!b.players.every(x=>idOK(x)&&db.accounts[x])||b.players[0]===b.players[1]||!b.players.includes(a.id)||![-1,0,1].includes(b.winner))fail('対戦結果が不正です');
   cleanup();let m=db.matches[b.match];if(!m){if(Object.keys(db.matches).length>=200000)fail('記録上限に達しました',503);m=db.matches[b.match]={game:b.game,players:b.players.slice(),reports:[null,null],at:clock(),done:false,conflict:false}}
   if(m.game!==b.game||m.players.some((x,i)=>x!==b.players[i]))fail('対戦IDが一致しません',409);
   const i=m.players.indexOf(a.id);if(m.conflict)return {status:'conflict'};if(m.done)return {status:'applied',delta:m.delta[i],winner:m.winner};
   if(m.reports[i]!==null&&m.reports[i]!==b.winner){m.conflict=true;return {status:'conflict'}}
   m.reports[i]=b.winner;if(m.reports.some(x=>x===null))return {status:'pending'};
   if(m.reports[0]!==m.reports[1]){m.conflict=true;return {status:'conflict'}}
   const [p,q]=m.players.map(x=>rated(db.accounts[x],m.game)),winner=m.reports[0],expected=1/(1+10**((q.rating-p.rating)/400)),score=winner===-1?.5:winner===0?1:0;
   const delta=Math.round(24*(score-expected));m.delta=[delta,-delta];m.winner=winner;m.done=true;m.completed=clock();
   for(const [j,s] of [p,q].entries()){s.rating+=m.delta[j];s.played++;if(winner===-1)s.draws++;else if(winner===j)s.wins++;else s.losses++}
   return {status:'applied',delta:m.delta[i],winner};
  }
  fail('不明な操作',404)
 }
 return {dispatch};
}
module.exports={create,GAMES,AVATARS,validName};
