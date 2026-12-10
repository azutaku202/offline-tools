/* STAR CORE persistent field gimmicks. Pure geometry and state transitions. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./starcore-combat-model444.js'):root.OfflineCombatModel444);if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineFieldGimmicks440=api;})(typeof globalThis!=='undefined'?globalThis:this,function(model){
'use strict';
const INFO={vault:{name:'封印補給庫',color:'#f4d378'},gate:{name:'転送門',color:'#c7b2ff'},spring:{name:'回復の泉',color:'#a7f4d4'},wind:{name:'疾風街道',color:'#a6e9fb'},jump:{name:'星の大ジャンプ台',color:'#ffb4d6'}};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const world=(i,q)=>[i%3*830+q.x-65,Math.floor(i/3)*352+q.y-158];
function dry(map,i,q){if(map.atlasDirect460){const n=map.grid||5;return !model.water(map,i%n*830+q.x-65,Math.floor(i/n)*352+q.y-158);}if(map.expanded458){const s=map.expanded458.scale,x=(i%5*830+q.x-65)/s+1e-8,y=(Math.floor(i/5)*352+q.y-158)/s+1e-8,b=map.expanded458.base,n=clamp(Math.floor(y/8),0,131)*312+clamp(Math.floor(x/8),0,311);return !(parseInt(b.mask[Math.floor(n/4)],16)&(1<<(n%4)));}const [x,y]=world(i,q),n=clamp(Math.floor(y/8),0,131)*312+clamp(Math.floor(x/8),0,311);return !(parseInt(map.mask[Math.floor(n/4)],16)&(1<<(n%4)));}
const normalBox=b=>b&&!b.dead&&b.type==='wood'&&!b.loot&&!b.ftCrystal&&!b.ftCluster&&!b.rewardCrate42&&!b.ft440Vault;
function points(map,z,occupied,rx=36,ry=36){
 const obs=z.obs,objects=[...z.items,...z.boxes,...z.pads].filter(q=>!q.dead),out=[];
 for(let y=210;y<=458;y+=31)for(let x=145;x<=815;x+=40){const q={zone:z.id,x,y,rx,ry};if(x-rx<95||x+rx>865||y-ry<177||y+ry>491)continue;
  if(obs.some(o=>Math.abs(o.x-x)<rx+o.r+14&&Math.abs(o.y-y)<ry+o.r+14))continue;
  if(objects.some(v=>Math.abs(v.x-x)<rx+25&&Math.abs(v.y-y)<ry+25))continue;
  if(occupied.some(v=>v.zone===z.id&&d(v,q)<Math.max(v.rx||36,v.ry||36)+Math.max(rx,ry)+30))continue;
  if(![[0,0],[rx*.9,0],[-rx*.9,0],[0,ry*.9],[0,-ry*.9],[rx*.7,ry*.7],[-rx*.7,ry*.7],[rx*.7,-ry*.7],[-rx*.7,-ry*.7]].every(([dx,dy])=>dry(map,z.id,{x:x+dx,y:y+dy})))continue;
  out.push(q);
 }return out;
}
function build(map,zones,random=Math.random){
 const features=[],occupied=[],used=new Map(),pick=a=>a[Math.min(a.length-1,Math.floor(random()*a.length))],cost=z=>(used.get(z.id)||0)*100+random()*30;
 function add(kind,z,extra,locs){const id=features.length+1,feature={id,kind,zone:z.id,...extra};features.push(feature);occupied.push(...locs);used.set(z.id,(used.get(z.id)||0)+1);return feature;}
 function ranked(){return zones.map(z=>({z,score:cost(z)})).sort((a,b)=>a.score-b.score).map(v=>v.z);}
 for(let k=0;k<2;k++){let done=false;for(const z of ranked()){if(features.some(q=>q.kind==='vault'&&q.zone===z.id))continue;
  const boxes=z.boxes.filter(b=>normalBox(b)&&dry(map,z.id,b)&&occupied.every(q=>q.zone!==z.id||d(q,b)>100));if(!boxes.length)continue;
  const ps=points(map,z,occupied,25,25),pairs=boxes.flatMap(b=>ps.filter(p=>d(p,b)>=135&&d(p,b)<=400).map(p=>({p,b})));if(!pairs.length)continue;
  const {p,b}=pick(pairs);add('vault',z,{...p,boxId:b.id,boxX:b.x,boxY:b.y,open:false},[p,{zone:z.id,x:b.x,y:b.y,rx:24,ry:24}]);done=true;break;
 }if(!done)break;}
 // Paired gates are placed far apart within one district; jumping is deliberate activation.
 for(const z of ranked()){const ps=points(map,z,occupied,29,29),pairs=[];for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++)if(d(ps[i],ps[j])>=370)pairs.push([ps[i],ps[j]]);if(!pairs.length)continue;const [a,b]=pick(pairs);add('gate',z,{x:a.x,y:a.y,a,b},[a,b]);break;}
 for(const [kind,count,rx,ry] of [['spring',2,28,28],['wind',1,90,25],['jump',1,25,25]]){
  for(let k=0;k<count;k++){let done=false;for(const z of ranked()){if(features.some(q=>q.kind===kind&&q.zone===z.id))continue;const ps=points(map,z,occupied,rx,ry);if(!ps.length)continue;const p=pick(ps);add(kind,z,{...p,...(kind==='spring'?{charges:2,next:0}:kind==='wind'?{factor:1.32}:{})},[p]);done=true;break;}if(!done)break;}
 }
 return features;
}
function activate(list,a,now,air,options={}){
 if(!a||a.death||a.sword==='gigan'||options.locked)return null;
 const cd=a.cool440??={};for(const q of list){if(q.zone!==a.zone)continue;
  if(q.kind==='vault'&&!q.open&&air<12&&d(a,q)<30){q.open=true;return {kind:'vault',feature:q};}
  if(q.kind==='spring'&&q.charges>0&&q.next<=now&&air<12&&a.hp<a.max*.83&&d(a,q)<34){q.charges--;q.next=now+8;return {kind:'spring',feature:q,heal:Math.min(a.max-a.hp,a.max*.32)};}
  if(q.kind==='gate'&&air>=18&&!options.cargo&&(cd.gate||0)<=now){const from=d(a,q.a)<29?q.a:d(a,q.b)<29?q.b:null;if(from){cd.gate=now+9;const to=from===q.a?q.b:q.a;return {kind:'gate',feature:q,x:to.x,y:to.y};}}
  if(q.kind==='jump'&&a.sword!=='leo'&&air<8&&(cd.jump||0)<=now&&d(a,q)<29){cd.jump=now+9;return {kind:'jump',feature:q,velocity:360};}
 }return null;
}
function factor(list,zone,x,y,air){if(air>8)return 1;const q=list.find(q=>q.kind==='wind'&&q.zone===zone&&((x-q.x)/q.rx)**2+((y-q.y)/q.ry)**2<=1);return q?q.factor:1;}
function target(list,a,z,now){
 if(!a||a.death||a.sword==='gigan')return null;
 const spring=list.filter(q=>q.kind==='spring'&&q.zone===z.id&&q.charges>0&&q.next<=now&&a.hp/a.max<.62&&d(a,q)<330).sort((x,y)=>d(a,x)-d(a,y))[0];if(spring)return spring;
 return list.filter(q=>q.kind==='vault'&&q.zone===z.id&&!q.open&&a.hp/a.max>.55&&d(a,q)<230&&z.boxes.some(b=>b.id===q.boxId&&!b.dead)).sort((x,y)=>d(a,x)-d(a,y))[0]||null;
}
return {INFO,build,activate,factor,target,points,dry,normalBox};
});
