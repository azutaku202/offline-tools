/* STAR CORE: distinct field activities. Pure, deterministic mission state machine. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineFieldEvents439=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const CATALOG=Object.freeze([
 {id:28,kind:'cargo',name:'星貨物争奪戦',desc:'貨物を奪い、指定の搬送先に届けろ',goal:1,seconds:44,min:48,color:'#ffce85',icon:'crate'},
 {id:29,kind:'relay',name:'三つの光門',desc:'順番に3つの光門を通過せよ',goal:3,seconds:42,min:45,color:'#a1f6d0',icon:'survey'},
 {id:30,kind:'wood',name:'木箱クラッシュ',desc:'普通の木箱を4個破壊せよ',goal:4,seconds:34,min:38,color:'#f5b98a',icon:'crate'},
 {id:31,kind:'hunt',name:'魔物討伐競争',desc:'通常の敵を3体倒せ',goal:3,seconds:38,min:42,color:'#ff9da0',icon:'sword'},
 {id:32,kind:'boost',name:'疾風パネルラリー',desc:'異なる加速パネルを4か所踏め',goal:4,seconds:36,min:40,color:'#8ceaff',icon:'survey'},
 {id:33,kind:'air',name:'天空の星環',desc:'ジャンプして3つの星環をくぐれ',goal:3,seconds:38,min:42,color:'#d9b7ff',icon:'hold'}
]);
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),grid=(a,b,n=3)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n)),live=a=>a&&!a.death&&a.sword!=='gigan',near=(a,p,r)=>a.zone===p.zone&&d(a,p)<=r;
const choose=(a,r)=>a[Math.min(a.length-1,Math.max(0,Math.floor(r()*a.length)))];
const validWood=b=>b&&!b.dead&&b.type==='wood'&&!b.ft440Locked&&!b.loot&&!b.ftCrystal&&!b.ftCluster&&!b.rewardCrate42;
const validMob=e=>e&&e.ftMob&&!e.ftActor&&!e.ftRewarded&&e.hp>0&&!e.ftWild&&!e.ftGold&&!e.ftBounty&&!e.ft29Guardian&&e.type!=='boss';
function select(time,previous,used,legacy,newReady,random=Math.random){
 const pool=legacy.filter(q=>q.min<=time&&q.id!==previous&&!used.includes(q.id)&&q.ready!==false).concat(CATALOG.filter(q=>q.min<=time&&q.id!==previous&&!used.includes(q.id)&&newReady(q)));
 if(!pool.length)return null;
 // Rare crate rain is deliberately less likely than other activities.
 const total=pool.reduce((s,q)=>s+(q.id===3?.40:1),0);let n=random()*total;for(const q of pool){n-=q.id===3?.40:1;if(n<0)return q.id;}return pool.at(-1).id;
}
function points(z){if(Array.isArray(z.eventPoints458))return z.eventPoints458.filter(q=>(z.obs||[]).every(o=>d(o,q)>o.r+36));const out=[];for(let y=212;y<=458;y+=41)for(let x=138;x<=822;x+=57){const q={zone:z.id,x,y};if((z.obs||[]).every(o=>d(o,q)>o.r+36))out.push(q);}return out;}
function pickPoint(z,used,random){const pool=points(z).filter(q=>used.every(v=>v.zone!==q.zone||d(q,v)>=115));if(!pool.length)throw Error('No safe event location');return choose(pool,random);}
function home(f,random){const actors=f.actors.filter(live);if(!actors.length)return f.zones.find(z=>points(z).length>=6)?.id??f.zone;const n=Math.round(Math.sqrt(f.zones.length)),score=i=>Math.max(...actors.map(a=>grid(a.zone,i,n)))*3+actors.reduce((s,a)=>s+grid(a.zone,i,n),0)/actors.length;const ranked=f.zones.filter(z=>points(z).length>=6).map(z=>({id:z.id,v:score(z.id)})).sort((a,b)=>a.v-b.v);return choose(ranked.filter(q=>q.v<=ranked[0].v+.75),random).id;}
function build(id,f,random=Math.random){
 const meta=CATALOG.find(q=>q.id===id);if(!meta)throw Error('Unknown event');
 const m={...meta,index:id,serial:(f.eventCount||0)+1,progress:Object.fromEntries(f.actors.map(a=>[a.id,0])),seen:Object.fromEntries(f.actors.map(a=>[a.id,[]])),winner:null,points:[],carrier:null,cargo:null};
 if(meta.kind==='cargo'||meta.kind==='relay'||meta.kind==='air'){
  const start=home(f,random),ids=[start];if(meta.kind!=='air'){const n=Math.round(Math.sqrt(f.zones.length)),nearby=(from,exclude)=>{const zs=f.zones.filter(z=>!exclude.includes(z.id)&&points(z).length>=6).sort((a,b)=>grid(a.id,from,n)-grid(b.id,from,n));return zs.filter(z=>grid(z.id,from,n)===grid(zs[0]?.id,from,n));};const neighbors=nearby(start,[start]);if(!neighbors.length)throw Error('No dry relay district');ids.push(choose(neighbors,random).id);if(meta.kind==='relay'){const next=nearby(ids[1],ids);if(!next.length)throw Error('No third district');ids.push(choose(next,random).id);}}
  else ids.push(start,start);
  for(const i of ids)m.points.push(pickPoint(f.zones[i],m.points,random));if(meta.kind==='cargo')m.cargo={...m.points[0]};
 }
 return m;
}
function gain(m,a,kind,key=null){
 if(!m||m.winner!==null||!live(a)||m.kind!==kind||!Object.hasOwn(m.progress,a.id))return false;
 if(key!==null){if(m.seen[a.id].includes(key))return false;m.seen[a.id].push(key);}
 m.progress[a.id]=Math.min(m.goal,m.progress[a.id]+1);if(m.progress[a.id]===m.goal){m.winner=a.id;return true;}return false;
}
// Transfer on a confirmed damaging hit; a short grace period prevents instant ping-pong.
function steal(m,victim,attacker,now){
 if(!m||m.kind!=='cargo'||m.winner!==null||!victim||m.carrier!==victim.id||!live(attacker)||attacker.id===victim.id||attacker.zone!==victim.zone||!Object.hasOwn(m.progress,attacker.id)||!Number.isFinite(now)||now<(m.transferAfter||0))return false;
 m.carrier=attacker.id;m.transferAfter=now+1.0;return true;
}
function step(m,actors){
 if(!m||m.winner!==null)return null;
 if(m.kind==='cargo'){
  const holder=actors.find(a=>a.id===m.carrier);if(m.carrier!==null&&!live(holder)){m.carrier=null;m.cargo={...m.points[0]};}
  if(m.carrier===null){const eligible=actors.filter(a=>live(a)&&near(a,m.cargo,36)).sort((a,b)=>d(a,m.cargo)-d(b,m.cargo)||a.id-b.id);if(eligible.length)m.carrier=eligible[0].id;}
  const a=actors.find(a=>a.id===m.carrier);if(live(a)&&near(a,m.points[1],40)&&gain(m,a,'cargo'))return a.id;
 }else if(m.kind==='relay'||m.kind==='air'){
  for(const a of actors){if(!live(a))continue;const i=m.progress[a.id];if(m.kind==='relay'){const p=m.points[i];if(p&&near(a,p,40)&&gain(m,a,'relay',i))return a.id;}
   else{const j=m.points.findIndex((p,j)=>!m.seen[a.id].includes(j)&&near(a,p,42)&&(a.air||0)>=18);if(j>=0&&gain(m,a,'air',j))return a.id;}}
 }
 return null;
}
function target(m,a,actors){if(!m||!live(a)||m.winner!==null)return null;
 if(m.kind==='cargo'){if(m.carrier===a.id)return {...m.points[1],action:'deliver'};if(m.carrier===null)return {...m.cargo,action:'pickup'};const holder=actors.find(v=>v.id===m.carrier);return live(holder)?{zone:holder.zone,x:holder.x,y:holder.y,actor:holder.id,action:'chase'}:{...m.points[0],action:'pickup'};}
 if(m.kind==='relay')return m.points[m.progress[a.id]]||null;
 if(m.kind==='air')return m.points.map((p,j)=>({...p,j})).filter(p=>!m.seen[a.id].includes(p.j)).sort((b,c)=>grid(a.zone,b.zone)*400+d(a,b)-grid(a.zone,c.zone)*400-d(a,c))[0]||null;
 return null;
}
return {CATALOG,select,build,gain,step,steal,target,validWood,validMob,grid,live,points};
});
