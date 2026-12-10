/* STAR CORE story adaptation of field gimmicks and missions. Optional, never gates story progression. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineStoryField442=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const FEATURES=['vault','gate','spring','wind','jump'];
const MISSIONS=['cargo','relay','wood','hunt','boost','air'];
const META={
 cargo:{name:'星貨物の回収',desc:'星貨物を拾って光る台座へ',goal:1,color:'#ffce85'},
 relay:{name:'光門の試練',desc:'3つの光門を順に通る',goal:3,color:'#a1f6d0'},
 wood:{name:'補給箱の試練',desc:'木箱を2つ壊す',goal:2,color:'#f5b98a'},
 hunt:{name:'魔物の討伐',desc:'通常の敵を2体倒す',goal:2,color:'#ff9da0'},
 boost:{name:'疾風の試練',desc:'加速台を2つ踏む',goal:2,color:'#8ceaff'},
 air:{name:'天空の星環',desc:'跳び上がって星環を2つ通過',goal:2,color:'#d9b7ff'}
};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const copy=p=>({...p,zone:0});
function rng(n){let s=n>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
function plan(stage,room,kind){if(kind==='boss')return {feature:'spring',mission:null};if(kind==='road')return {feature:null,mission:['cargo','relay'][((stage+room)%2)]};return {feature:FEATURES[(stage*2+room)%FEATURES.length],mission:MISSIONS[(stage+room)%MISSIONS.length]};}
function build(stage,room,kind,points,options={}){
 const r=rng(Math.imul(stage,89123)+Math.imul(room+1,7279)+(kind==='road'?117:kind==='boss'?900:0)),s={stage,room,kind,features:[],mission:null,boxes:[],pads:[],clock:0,cool:{},notice:'',noticeTime:0};
 const occupied=(options.occupied||[]).slice(),take=(radius=28,from=null,min=0)=>{let a=points.filter(p=>(p.clearance??100)>=radius&&occupied.every(q=>dist(p,q)>=radius+(q.radius||24)+14)&&(!from||dist(p,from)>=min));if(!a.length)return null;let q=copy(a[Math.floor(r()*a.length)]);q.radius=radius;occupied.push(q);return q;};
 const select=plan(stage,room,kind),feature=select.feature;
 if(feature==='vault'){const a=take(24),b=a&&take(25,a,125);if(b){s.features.push({id:1,kind:'vault',...a,boxId:1,boxX:b.x,boxY:b.y,open:false});s.boxes.push({id:1,...b,type:'wood',locked:true,dead:false,vault:true});}}
 if(feature==='gate'){const a=take(28),b=a&&take(28,a,260);if(b)s.features.push({id:1,kind:'gate',...a,a,b});}
 if(feature==='spring'){const a=take(28);if(a)s.features.push({id:1,kind:'spring',...a,charges:1,next:0});}
 if(feature==='wind'){const a=take(80);if(a)s.features.push({id:1,kind:'wind',...a,rx:75,ry:23,factor:1.24});}
 if(feature==='jump'){const a=take(25);if(a)s.features.push({id:1,kind:'jump',...a});}
 const k=select.mission;if(!k)return s;
 const m={...META[k],kind:k,progress:0,points:[],seen:[],done:false,carrying:false};
 if(k==='hunt'){if((options.enemyCount||0)<2)return s;}
 else if(k==='wood'){for(let i=0;i<2;i++){const a=take(23);if(a)s.boxes.push({id:10+i,...a,type:'wood',dead:false,objective:true});}if(s.boxes.filter(b=>b.objective).length!==2){s.boxes=s.boxes.filter(b=>!b.objective);return s;}}
 else if(k==='boost'){for(let i=0;i<2;i++){const a=take(24);if(a)s.pads.push({id:i,...a,used:false});}if(s.pads.length!==2){s.pads=[];return s;}}
 else {const count=k==='relay'?3:2;for(let i=0;i<count;i++){const a=take(k==='air'?26:24,i?m.points[i-1]:null,i?95:0);if(a)m.points.push(a);}if(m.points.length!==count)return s;}
 s.mission=m;return s;
}
function gain(s,kind,key){const m=s?.mission;if(!m||m.done||m.kind!==kind||m.seen.includes(key))return false;m.seen.push(key);m.progress=Math.min(m.goal,m.progress+1);if(m.progress===m.goal){m.done=true;return true;}return false;}
function step(s,a,air){const m=s?.mission;if(!m||m.done)return false;
 if(m.kind==='cargo'){if(!m.carrying&&dist(a,m.points[0])<=32&&air<20)m.carrying=true;else if(m.carrying&&dist(a,m.points[1])<=35&&air<20)return gain(s,'cargo','delivery');}
 if(m.kind==='relay'){const q=m.points[m.progress];if(q&&dist(a,q)<=34)return gain(s,'relay',m.progress);}
 if(m.kind==='air'&&air>=18){const i=m.points.findIndex((q,j)=>!m.seen.includes(j)&&dist(a,q)<=37);if(i>=0)return gain(s,'air',i);}
 if(m.kind==='boost')for(const q of s.pads){if(!q.used&&dist(a,q)<29&&air<12){q.used=true;return gain(s,'boost',q.id);}}
 return false;
}
function boxHit(s,b){if(!b||b.dead||b.locked)return {broken:false,complete:false};b.dead=true;return {broken:true,complete:b.objective?gain(s,'wood',b.id):false};}
return {FEATURES,MISSIONS,META,rng,plan,build,gain,step,boxHit};
});
