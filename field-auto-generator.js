/* STAR CORE automatic stage engine: recrops the offline map pack, then builds and checks a fresh match. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./tools/field-map-builder.cjs'),require('./field-stage-workshop.js'));else root.OfflineAutoField=factory(root.OfflineFieldMapBuilder,root.OfflineStageWorkshop);})(typeof globalThis!=='undefined'?globalThis:this,function(B,C){
'use strict';
const KEY='starcore-auto-field438',WORLD=[2490,1056],MAX_ATTEMPTS=4;
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
const finite=n=>typeof n==='number'&&Number.isFinite(n),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function atlas(m){
 const [l,s,r,n]=m.bounds,geo=([x,y])=>[l+x/WORLD[0]*(r-l),n-y/WORLD[1]*(n-s)];
 return {land:m.land.map(p=>p.map(geo)),lakes:m.water.map(p=>p.map(geo)),tiles:{},cities:m.cities.map(({name,geo,pref})=>({name,geo,pref})),stations:m.stations.map(({name,geo})=>({name,geo})),rails:m.rail.map(p=>({p:p.map(geo)}))};
}
function crop(bounds,random,attempt){const [l,s,r,n]=bounds,w=r-l,h=n-s;if(attempt>=MAX_ATTEMPTS-1)return bounds.slice();const sx=.75+random()*.22,sy=.76+random()*.21,x=l+(1-sx)*w*random(),y=s+(1-sy)*h*random();return [x,y,x+w*sx,y+h*sy].map(v=>Math.round(v*1e5)/1e5);}
function lineClear(a,b,obs,pad=18){const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy||1;return obs.every(o=>{const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/den));return Math.hypot(a.x+t*dx-o.x,a.y+t*dy-o.y)>=o.r+pad;});}
function reachable(z){
 const obs=z.obs.map(([x,y,r])=>({x,y,r})),targets=[{x:65,y:334},{x:895,y:334},{x:480,y:158},{x:480,y:510},...z.supply.map(({x,y})=>({x,y}))],points=targets.slice();
 for(const o of obs)for(let i=0;i<8;i++){const a=i*Math.PI/4,r=o.r+33,q={x:o.x+Math.cos(a)*r,y:o.y+Math.sin(a)*r};if(q.x>=65&&q.x<=895&&q.y>=158&&q.y<=510&&obs.every(v=>dist(v,q)>=v.r+19))points.push(q);}
 const seen=new Set([0]),queue=[0];let reached=1;
 for(let k=0;k<queue.length&&reached<targets.length;k++){const i=queue[k];for(let j=1;j<points.length;j++){if(seen.has(j)||!lineClear(points[i],points[j],obs))continue;seen.add(j);queue.push(j);if(j<targets.length)reached++;}}
 return reached===targets.length;
}
function audit(map){
 C.validate(map);
 const land=map.zones.reduce((s,z)=>s+z.landRatio,0)/9,unreachable=map.zones.flatMap((z,i)=>reachable(z)?[]:[i]),spawnable=map.zones.filter(z=>z.landRatio>=18).length;
 let minSpacing=Infinity,maxGap=0;for(const z of map.zones){for(const q of z.supply){let d=Infinity;for(const v of z.supply)if(v!==q)d=Math.min(d,dist(q,v));minSpacing=Math.min(minSpacing,d);maxGap=Math.max(maxGap,d);}}
 return {pass:unreachable.length===0&&land>=42&&spawnable>=6&&map.cities.length>=6&&map.zones.every(z=>z.supply.length===13),reachable:9-unreachable.length,unreachable,land:Math.round(land*10)/10,spawnable,cities:map.cities.length,minimumSupplySpacing:Math.round(minSpacing),maximumNearestSupplyGap:Math.round(maxGap),supplies:117};
}
function create(maps,options={}){
 if(!B||!C||!Array.isArray(maps)||!maps.length)throw Error('地図生成資産がありません');
 const seed=Number(options.seed)>>>0,random=rng(seed),last=options.lastSource,choices=maps.filter(m=>m.id!==last),pool=choices.length?choices:maps,base=pool[Math.floor(random()*pool.length)],src=atlas(base),errors=[];
 const serial=Number(options.serial)>>>0;
 for(let i=0;i<MAX_ATTEMPTS;i++){try{const bounds=crop(base.bounds,random,i),density=i===MAX_ATTEMPTS-1?6:5+Math.floor(random()*6),id='auto-'+seed.toString(36)+'-'+serial.toString(36),m=B.generate(src,[id,base.name+'・探索フィールド',bounds],{density,random});m.auto={seed,serial,source:base.id,density,attempt:i+1};const quality=audit(m);if(!quality.pass)throw Error('地形品質 '+JSON.stringify(quality));return {map:m,quality,seed,source:base.id,attempts:i+1,fallback:false};}catch(e){errors.push(String(e.message||e));}}
 // A validated built-in stage is the last resort; no broken geometry ever reaches gameplay.
 const quality=audit(base);return {map:base,quality,seed,source:base.id,attempts:MAX_ATTEMPTS,fallback:true,errors};
}
function next(maps,store,entropy=Math.random){
 let prev={};try{prev=JSON.parse(store?.getItem(KEY)||'{}')||{};}catch{}
 const serial=((Number(prev.serial)||0)+1)>>>0,seed=(Math.floor(entropy()*4294967296)^Math.imul(serial,0x9e3779b1)^((Number(prev.seed)||0)>>>0))>>>0;
 const result=create(maps,{seed,serial,lastSource:prev.source});try{store?.setItem(KEY,JSON.stringify({serial,seed,source:result.source}));}catch{}
 return result;
}
return {KEY,MAX_ATTEMPTS,rng,atlas,crop,reachable,audit,create,next};
});
