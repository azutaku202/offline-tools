/* STAR CORE stage workshop. Local custom stages never enter online match pools. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineStageWorkshop=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='starcore-workshop437', MAX=6, LIMIT=480000, TOTAL=2200000;
const types=new Set('warehouse lighthouse house station shop tree castle office apartment hall kura rock shrine ryokan temple farmhouse barn'.split(' '));
const themes=new Set(['sea','harbor','capital','woodland','suburb','plain']);
const ok=(v,m)=>{if(!v)throw Error(m);},num=(v,l,h)=>typeof v==='number'&&Number.isFinite(v)&&v>=l&&v<=h;
const name=(v,n=100)=>typeof v==='string'&&v.length<=n&&!/[<>\u0000-\u001f]/.test(v);
const point=(v,l=-10000,h=10000)=>Array.isArray(v)&&v.length===2&&v.every(x=>num(x,l,h));
const arr=(v,max)=>Array.isArray(v)&&v.length<=max;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const world=(i,x,y)=>[i%3*830+x-65,Math.floor(i/3)*352+y-158];
const wet=(m,x,y)=>{let n=Math.max(0,Math.min(131,Math.floor(y/8)))*312+Math.max(0,Math.min(311,Math.floor(x/8)));return !!(parseInt(m.mask[Math.floor(n/4)],16)&(1<<(n%4)));};
const bridge=(m,x,y)=>m.bridges.some(b=>{const dx=x-b.x,dy=y-b.y,c=Math.cos(b.angle),s=Math.sin(b.angle);return Math.abs(dx*c+dy*s)<=b.half&&Math.abs(-dx*s+dy*c)<=10;});
const water=(m,x,y)=>wet(m,x,y)&&!bridge(m,x,y);
function validate(m){
 ok(m&&typeof m==='object'&&typeof m.id==='string'&&/^[a-z0-9-]{1,64}$/.test(m.id)&&name(m.name,80)&&m.name.trim(),'ステージ名またはIDが不正です');
 ok(JSON.stringify(m).length<=LIMIT,'ステージ容量が上限を超えています');
 ok(Array.isArray(m.world)&&m.world.length===2&&m.world[0]===2490&&m.world[1]===1056,'ワールド寸法が違います');
 ok(Array.isArray(m.bounds)&&m.bounds.length===4&&m.bounds.every(v=>num(v,20,154))&&m.bounds[0]<m.bounds[2]&&m.bounds[1]<m.bounds[3],'地理範囲が不正です');
 ok(typeof m.mask==='string'&&/^[a-f0-9]{10296}$/.test(m.mask),'水域データが不正です');
 let count=0;
 for(const key of ['land','water','rail','roads']){ok(arr(m[key],10000),key+' の件数が不正です');for(const p of m[key]){ok(arr(p,15000)&&p.length>=(key==='land'||key==='water'?3:2)&&p.every(q=>point(q)),key+' の座標が不正です');count+=p.length;} }
 ok(count<=120000&&m.land.length>0,'陸地または地形の容量が不正です');
 for(const key of ['cities','stations']){ok(arr(m[key],2000)&&m[key].every(q=>q&&name(q.name,80)&&point(q.p,0,2490)&&point(q.geo,20,154)),key+' の座標が不正です');}
 ok(arr(m.bridges,300)&&m.bridges.every(b=>b&&num(b.x,0,2490)&&num(b.y,0,1056)&&num(b.angle,-Math.PI,Math.PI)&&num(b.half,1,60)),'橋の配置が不正です');
 ok(arr(m.docks,18)&&m.docks.every(d=>d&&num(d.x,0,2490)&&num(d.y,0,1056)&&point(d.land,-50,2540)&&num(d.angle,-Math.PI,Math.PI)&&wet(m,d.x,d.y)&&!wet(m,...d.land)),'船着き場の配置が不正です');
 ok(Array.isArray(m.zones)&&m.zones.length===9,'9地区が必要です');
 for(let i=0;i<9;i++){const z=m.zones[i],msg=(s)=>'地区 '+(i+1)+': '+s;
  ok(z&&name(z.name,80)&&name(z.model,300)&&name(z.hint,200)&&themes.has(z.theme),msg('地区情報が不正です'));
  for(const k of ['base','shade','edge','accent'])ok(typeof z[k]==='string'&&/^#[0-9a-f]{6}$/i.test(z[k]),msg('色が不正です'));
  ok(num(z.landRatio,0,100)&&arr(z.routes,30)&&z.routes.every(p=>arr(p,200)&&p.length>=2&&p.every(q=>point(q,0,1000))),msg('道路・陸地率が不正です'));
  ok(arr(z.obs,12),msg('建物は12個までです'));
  const exits=[[65,334],[895,334],[480,158],[480,510]];
  for(let j=0;j<z.obs.length;j++){const o=z.obs[j];ok(Array.isArray(o)&&o.length===4&&num(o[0],128,832)&&num(o[1],193,475)&&num(o[2],18,32)&&types.has(o[3]),msg('建物が範囲外です'));
   ok([0,1,2,3].every(k=>!water(m,...world(i,o[0]+Math.cos(k*Math.PI/2)*o[2]*.8,o[1]+Math.sin(k*Math.PI/2)*o[2]*.8)))&&!water(m,...world(i,o[0],o[1])),msg('水上の建物です'));
   ok(exits.every(e=>dist(o,e)>o[2]+38)&&z.obs.slice(0,j).every(v=>dist(o,v)>o[2]+v[2]+28),msg('建物が近すぎます'));
  }
  ok(Array.isArray(z.supply)&&z.supply.length===13,msg('強化配置は13個必要です'));
  const qty={item:0,box:0,pad:0};
  for(let j=0;j<z.supply.length;j++){const q=z.supply[j];ok(q&&['item','box','pad'].includes(q.kind)&&num(q.x,108,852)&&num(q.y,192,476)&&typeof q.floating==='boolean',msg('強化配置が不正です'));qty[q.kind]++;
   ok(q.floating===water(m,...world(i,q.x,q.y)),msg('水上判定が一致しません'));
   ok(z.obs.every(o=>dist(o,[q.x,q.y])>=o[2]+25)&&z.supply.slice(0,j).every(v=>dist([q.x,q.y],[v.x,v.y])>=38),msg('強化が重なっています'));
  }
  ok(qty.item===6&&qty.box===5&&qty.pad===2,msg('強化6・箱5・加速2を維持してください'));
 }
 return m;
}
function id(){return 'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}
function list(store){try{const raw=store.getItem(KEY)||'[]';if(raw.length>TOTAL)return [];const data=JSON.parse(raw);return Array.isArray(data)?data.slice(0,MAX).flatMap(m=>{try{validate(m);return m.id.startsWith('custom-')?[m]:[]}catch{return []}}):[]}catch{return []}}
function save(store,m){validate(m);ok(m.id.startsWith('custom-'),'作成ステージのIDが必要です');const a=list(store).filter(q=>q.id!==m.id);ok(a.length<MAX,'保存上限に達しました。不要なステージを削除してください');a.push(m);const raw=JSON.stringify(a);ok(raw.length<=TOTAL,'保存容量の上限です');store.setItem(KEY,raw);return m;}
function remove(store,id){store.setItem(KEY,JSON.stringify(list(store).filter(m=>m.id!==id)));}
function move(m,i,kind,index,x,y){const z=m.zones[i],v=kind==='obs'?z.obs[index]:z.supply[index];ok(v,'移動対象がありません');const copy=JSON.parse(JSON.stringify(m)),q=kind==='obs'?copy.zones[i].obs[index]:copy.zones[i].supply[index];x=Math.round(x*10)/10;y=Math.round(y*10)/10;if(kind==='obs'){q[0]=x;q[1]=y;}else{q.x=x;q.y=y;q.floating=water(copy,...world(i,x,y));}return validate(copy);}
return {KEY,MAX,LIMIT,TOTAL,validate,id,list,save,remove,move,world,water};
});
