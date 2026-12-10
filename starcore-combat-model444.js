/* STAR CORE 4.2.44: atlas -> independent combat terrain model. Source attribution: FIELD-MAP-SOURCES.txt. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineCombatModel444=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const W=2490,H=1056,CW=830,CH=352,CELL=32,COLS=78,ROWS=33,MW=312,MH=132,cache=new WeakMap();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const world=(id,x,y)=>[id%3*CW+x-65,Math.floor(id/3)*CH+y-158],sector=(x,y)=>clamp(Math.floor(x/CW),0,2)+3*clamp(Math.floor(y/CH),0,2);
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function rnd(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function sourceWet(src,x,y){const n=clamp(Math.floor(y/8),0,MH-1)*MW+clamp(Math.floor(x/8),0,MW-1);return !!(parseInt(src.mask[n>>2],16)&(1<<(n&3)));}
function terrain(src){let cells=Array(COLS*ROWS).fill(0);for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)n+=+sourceWet(src,x*CELL+i*8+4,y*CELL+j*8+4);cells[y*COLS+x]=n>=9?1:0;}
 for(let pass=0;pass<2;pass++){const next=cells.slice();for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)n+=cells[(y+dy)*COLS+x+dx];if(n>=6)next[y*COLS+x]=1;else if(n<=2)next[y*COLS+x]=0;}cells=next;}if(cells.every(Boolean))for(let y=13;y<=19;y++)for(let x=32;x<=44;x++)cells[y*COLS+x]=0;return cells;}

// Direct atlas terrain: no majority voting, smoothing, synthetic coastline or crop.
// Exact source polygon membership, accelerated by bounded spatial buckets and row edge lists.
const ATLAS_BIN460=64,ATLAS_COL460=Math.ceil(W/ATLAS_BIN460),ATLAS_ROW460=Math.ceil(H/ATLAS_BIN460),atlasIndexCache460=new WeakMap(),drawBounds460=new WeakMap();
function atlasIndex460(src){
 if(atlasIndexCache460.has(src))return atlasIndexCache460.get(src);
 function layer(polys){
  const bins=Array.from({length:ATLAS_COL460*ATLAS_ROW460},()=>[]);
  for(const p of polys||[]){
   if(!Array.isArray(p)||p.length<3)continue;
   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
   for(const [x,y] of p){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
   if(r<0||b<0||l>W||t>H)continue;
   const row0=clamp(Math.floor(t/ATLAS_BIN460),0,ATLAS_ROW460-1),row1=clamp(Math.floor(b/ATLAS_BIN460),0,ATLAS_ROW460-1),col0=clamp(Math.floor(l/ATLAS_BIN460),0,ATLAS_COL460-1),col1=clamp(Math.floor(r/ATLAS_BIN460),0,ATLAS_COL460-1),edges=Array.from({length:row1-row0+1},()=>[]);
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [ax,ay]=p[i],[bx,by]=p[j];if(ay===by)continue;
    const lo=clamp(Math.floor(Math.min(ay,by)/ATLAS_BIN460),row0,row1),hi=clamp(Math.floor(Math.max(ay,by)/ATLAS_BIN460),row0,row1),e=[ax,ay,bx,by];
    for(let row=lo;row<=hi;row++)edges[row-row0].push(e);
   }
   const q={l,t,r,b,row0,edges};for(let y=row0;y<=row1;y++)for(let x=col0;x<=col1;x++)bins[y*ATLAS_COL460+x].push(q);
  }
  return bins;
 }
 const result={land:layer(src.land),water:layer(src.water)};atlasIndexCache460.set(src,result);return result;
}
function atlasWet460(src,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return true;
 // Normalize sub-nanounit roundoff on an exact source edge, not the polygons.
 x=clamp(Math.round(x*1e9)/1e9,0,W-1e-7);y=clamp(Math.round(y*1e9)/1e9,0,H-1e-7);
 const data=atlasIndex460(src),row=Math.floor(y/ATLAS_BIN460),col=Math.floor(x/ATLAS_BIN460),i=row*ATLAS_COL460+col;
 function inside(list){for(const p of list){if(x<p.l||x>p.r||y<p.t||y>p.b)continue;let on=false;for(const [ax,ay,bx,by] of p.edges[row-p.row0])if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)on=!on;if(on)return true;}return false;}
 return inside(data.water[i])||!inside(data.land[i]);
}
function drawNearby460(list,x,y,w,h,pad=0){
 let bounds=drawBounds460.get(list);
 if(!bounds){bounds=list.map(p=>{let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(const q of p){l=Math.min(l,q[0]);t=Math.min(t,q[1]);r=Math.max(r,q[0]);b=Math.max(b,q[1]);}return [l,t,r,b];});drawBounds460.set(list,bounds);}
 return list.filter((_,i)=>{const [l,t,r,b]=bounds[i];return l<=x+w+pad&&r>=x-pad&&t<=y+h+pad&&b>=y-pad;});
}
function drawAtlas460(m,g,x=0,y=0,w=m.world[0],h=m.world[1],detail=false){
 const land=drawNearby460(m.land,x,y,w,h),water=drawNearby460(m.water,x,y,w,h),paths=drawNearby460(m.roads||[],x,y,w,h,20);
 const path=(p,close)=>{for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],p[i][1]):g.moveTo(p[i][0],p[i][1]);if(close)g.closePath();};
 const fill=(ps,color)=>{g.fillStyle=color;for(const p of ps){g.beginPath();path(p,true);g.fill('evenodd');}};
 g.save();try{
  g.fillStyle='#6399b3';g.fillRect(x,y,w+.25,h+.25);
  fill(land,'#91aa7c');
  // Roads are the atlas's existing game routes, not a newly generated square grid.
  // Limit them to land, then repaint all original inland water on top.
  if(land.length&&paths.length){g.save();try{g.beginPath();for(const p of land)path(p,true);g.clip();g.beginPath();for(const p of paths)path(p,false);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#b6bda2';g.lineWidth=detail?11:9;g.stroke();if(detail){g.strokeStyle='#e0dbc2';g.lineWidth=5;g.stroke();}}finally{g.restore();}}
  fill(water,'#6399b3');
  if(detail)for(const b of m.bridges||[])if(b.x>=x-110&&b.x<=x+w+110&&b.y>=y-110&&b.y<=y+h+110){g.save();try{g.translate(b.x,b.y);g.rotate(b.angle);g.fillStyle='#53616b';g.fillRect(-b.half,-b.width,b.half*2,b.width*2);g.fillStyle='#e7dabb';g.fillRect(-b.half,-b.width+3,b.half*2,b.width*2-6);}finally{g.restore();}}
 }finally{g.restore();}
}

function wet(m,x,y){if(m.expanded458){const b=m.expanded458.base,s=m.expanded458.scale;return m.atlasDirect460?atlasWet460(b,x/s,y/s):wet(b,x/s+1e-8,y/s+1e-8);}return !!m.combatModel444.cells[clamp(Math.floor(y/CELL),0,ROWS-1)*COLS+clamp(Math.floor(x/CELL),0,COLS-1)];}
function bridge(m,x,y){return m.bridges.some(b=>{const dx=x-b.x,dy=y-b.y,c=Math.cos(b.angle),s=Math.sin(b.angle);return Math.abs(dx*c+dy*s)<=b.half&&Math.abs(-dx*s+dy*c)<=(b.width||10);});}
function water(m,x,y){return wet(m,x,y)&&!bridge(m,x,y);}
function mask(cells){let out='';for(let y=0;y<MH;y++)for(let x=0;x<MW;x+=4){let n=0;for(let i=0;i<4;i++)n|=cells[Math.floor(y/4)*COLS+Math.floor((x+i)/4)]<<i;out+=n.toString(16);}return out;}
function polygons(cells,value){const out=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;){if(cells[y*COLS+x]!==value){x++;continue;}let b=x+1;while(b<COLS&&cells[y*COLS+b]===value)b++;const l=x*CELL,r=Math.min(W,b*CELL),t=y*CELL,d=Math.min(H,(y+1)*CELL);out.push([[l,t],[r,t],[r,d],[l,d]]);x=b;}return out;}
const themes={
capital:['星都広場','大通り・中央広場・ビル街',['#a9b3b4','#697c87'],['office','shop','office','apartment','station','hall','office','kura','apartment','shop'],['#a3afb0','#aab6b5','#99a6a9']],
suburb:['街道集落','街道・住宅・商店街',['#8fa67d','#6e816b'],['house','shop','kura','station','house','temple','farmhouse','house'],['#94a77d','#a0b38a','#8da17b']],
woodland:['山林の砦','山道・樹林・岩場',['#799665','#4c7456'],['tree','rock','tree','shrine','rock','tree','ryokan','tree'],['#77946a','#6f8d61','#829e6f']],
plain:['風の草原','田園・風の道・開放戦闘区',['#a4b87a','#809759'],['farmhouse','barn','tree','shrine','farmhouse','barn','tree','house'],['#a0b77b','#97ae73','#b1bd85']],
harbor:['潮風港','桟橋・倉庫・海上ショートカット',['#acb6a1','#829c91'],['warehouse','lighthouse','shop','warehouse','house','station','tree','kura'],['#b9b8a0','#aab2a0','#c1bca7']],
sea:['群青の海','船で探索・海上の強化台',['#6fa6c2','#497e9d'],['lighthouse','warehouse','rock','tree'],['#91aa82','#a3b28c','#91a68b']]
};
function roads(){const out=[];for(let i=0;i<3;i++){out.push([[0,i*CH+176],[W,i*CH+176]],[[i*CW+415,0],[i*CW+415,H]]);}return out;}
function bridges(m){for(const [a,b] of m.roads){const len=dist(a,b),steps=Math.ceil(len/4);let start=-1;for(let i=0;i<=steps;i++){const t=i/steps,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(wet(m,x,y)){if(start<0)start=i;}else if(start>=0){const l=(i-start)*len/steps;if(start>0&&i<steps&&l>=8&&l<=62){const f=(i+start-1)/(2*steps),xx=a[0]+(b[0]-a[0])*f,yy=a[1]+(b[1]-a[1])*f;if(m.bridges.every(q=>dist([xx,yy],[q.x,q.y])>54))m.bridges.push({x:xx,y:yy,half:l/2+12,angle:Math.atan2(b[1]-a[1],b[0]-a[0])});}start=-1;}}}}
const exits=[[65,334],[895,334],[480,158],[480,510]],kinds=['item','box','item','pad','box','item','box','item','box','pad','item','box','item'];
function lineClear(a,b,obs,pad=18){const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy||1;return obs.every(o=>{const t=clamp(((o[0]-a[0])*dx+(o[1]-a[1])*dy)/den,0,1);return Math.hypot(a[0]+t*dx-o[0],a[1]+t*dy-o[1])>=o[2]+pad;});}
function reachable(z){const targets=[...exits,...z.supply.map(q=>[q.x,q.y])],points=targets.slice();for(const o of z.obs)for(let i=0;i<8;i++){const a=i*Math.PI/4,p=[o[0]+Math.cos(a)*(o[2]+33),o[1]+Math.sin(a)*(o[2]+33)];if(p[0]>=65&&p[0]<=895&&p[1]>=158&&p[1]<=510&&z.obs.every(v=>dist(v,p)>=v[2]+19))points.push(p);}const seen=new Set([0]),queue=[0];for(let i=0;i<queue.length;i++)for(let j=1;j<points.length;j++)if(!seen.has(j)&&lineClear(points[queue[i]],points[j],z.obs)){seen.add(j);queue.push(j);}return targets.every((_,i)=>seen.has(i));}
function zone(m,src,id){
 const random=rnd(hash(src.id+':'+id+':'+src.mask.slice(id*100,id*100+100))),grid=[];
 for(let y=196;y<=476;y+=28)for(let x=112;x<=852;x+=28)grid.push([x,y]);
 const dry=p=>!water(m,...world(id,...p)),ratio=Math.round(grid.filter(dry).length/grid.length*100),old=src.zones[id],theme=ratio<25?'sea':ratio<72?'harbor':['capital','woodland','suburb','plain'].includes(old.theme)?old.theme:'plain',d=themes[theme],obs=[],supply=[],custom=src.id.startsWith('custom-'),anchors=[];
 for(const y of [218,266,404,452])for(const x of [164,252,340,622,710,798])anchors.push([Math.round(x+(random()-.5)*18),Math.round(y+(random()-.5)*10)]);
 const candidates=anchors.concat(grid.slice().sort((a,b)=>hash(a.join(':')+id)%1000-hash(b.join(':')+id)%1000));
 const good=(q,r)=>q[0]>=128&&q[0]<=832&&q[1]>=193&&q[1]<=475&&Math.abs(q[0]-480)>=r+36&&Math.abs(q[1]-334)>=r+30&&dry(q)&&[0,1,2,3].every(i=>dry([q[0]+Math.cos(i*Math.PI/2)*r*.8,q[1]+Math.sin(i*Math.PI/2)*r*.8]))&&obs.every(o=>dist(o,q)>o[2]+r+28)&&exits.every(e=>dist(e,q)>r+38);
 for(let i=0;i<d[3].length;i++){const orig=custom?old.obs[i]:null,k=orig?.[3]||d[3][i],r=orig?.[2]||(k==='office'?30:k==='tree'?25:27),q=orig&&good(orig,r)?orig:candidates.find(v=>good(v,r));if(q)obs.push([q[0],q[1],r,k]);}
 for(let i=0;i<kinds.length;i++){const orig=custom?old.supply[i]:null,target=orig?[orig.x,orig.y]:[125+i%5*174+(random()-.5)*56,212+Math.floor(i/5)*120+(random()-.5)*32],safe=(q,pad,spacing)=>obs.every(o=>dist(o,q)>=o[2]+pad)&&supply.every(v=>dist([v.x,v.y],q)>=spacing);
 let q=grid.filter(v=>safe(v,40,50)).sort((a,b)=>dist(a,target)-dist(b,target)+(dry(a)?0:105)-(dry(b)?0:105))[0];if(!q)q=grid.filter(v=>safe(v,25,38)).sort((a,b)=>dist(a,target)-dist(b,target))[0];if(!q)throw Error('combat supply '+id);supply.push({x:q[0],y:q[1],kind:kinds[i],floating:!dry(q)});}
 const z={name:old.name+'・'+d[0],theme,model:d[0],hint:d[1],base:d[2][0],shade:d[2][1],edge:'#e2e8d2',accent:'#c3d5cc',obs,supply,landRatio:ratio,routes:[[[65,334],[480,334],[895,334]],[[480,158],[480,510]]]};
 while(!reachable(z)&&obs.length)obs.pop();if(!reachable(z))throw Error('unreachable combat sector '+id);
 for(const p of grid){const a=world(id,...p);if(!wet(m,...a)||bridge(m,...a))continue;let shore=null;for(const r of [18,32,48]){for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r]]){const b=[a[0]+dx,a[1]+dy];if(b[0]>=0&&b[0]<=W&&b[1]>=0&&b[1]<=H&&!wet(m,...b)){shore=b;break;}}if(shore)break;}if(shore&&m.docks.every(v=>dist([v.x,v.y],a)>190)){m.docks.push({x:a[0],y:a[1],land:shore,angle:Math.atan2(a[1]-shore[1],a[0]-shore[0])});if(m.docks.filter(v=>sector(v.x,v.y)===id).length>=2)break;}}
 return z;
}
function dryRoads(m){const lines=[];for(const [a,b] of m.roads){const n=Math.ceil(dist(a,b)/8);let line=[];for(let i=0;i<=n;i++){const t=i/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!water(m,...q))line.push(q);else{if(line.length>=2)lines.push(line);line=[];}}if(line.length>=2)lines.push(line);}return lines;}
function compile(src){if(src?.combatModel444?.schema===1)return src;if(cache.has(src))return cache.get(src);if(!src||typeof src.mask!=='string'||src.mask.length!==10296||src.zones?.length!==9)throw Error('Invalid stage atlas');
 const cells=terrain(src),m={id:src.id,name:src.name,bounds:src.bounds.slice(),world:[W,H],mask:mask(cells),land:polygons(cells,0),water:polygons(cells,1),roads:roads(),rail:[],cities:[],stations:[],bridges:[],docks:[],zones:[],combatModel444:{schema:1,source:src.id,cellSize:CELL,cells}};
 bridges(m);for(let id=0;id<9;id++)m.zones.push(zone(m,src,id));m.combatModel444.dryRoads=dryRoads(m);m.combatModel444.landmarks=m.zones.flatMap((z,id)=>z.obs.map(([x,y,r,kind])=>({kind,sector:id,position:world(id,x,y),radius:r})));cache.set(src,m);return m;}
function drawGround(m,id,g){if(m.expanded458)return drawExpanded458(m,id,g);const ox=id%3*CW,oy=Math.floor(id/3)*CH,cells=m.combatModel444.cells;g.save();try{g.translate(65-ox,158-oy);g.fillStyle='#5d94b2';g.fillRect(ox,oy,831,353);
 for(let y=Math.max(0,Math.floor(oy/CELL));y<Math.min(ROWS,Math.ceil((oy+CH)/CELL));y++)for(let x=Math.max(0,Math.floor(ox/CELL));x<Math.min(COLS,Math.ceil((ox+CW)/CELL));x++){const xx=x*CELL,yy=y*CELL,i=y*COLS+x,n=hash(x+':'+y+':'+m.id),z=m.zones[sector(xx+16,yy+16)],d=themes[z.theme];g.fillStyle=cells[i]?['#5b97b8','#629fbb','#6ba9c3'][n%3]:d[4][n%3];g.fillRect(xx,yy,CELL+.25,CELL+.25);if(cells[i]){g.fillStyle='#d0eaf22a';g.fillRect(xx+5+n%9,yy+10,12,1.5);g.fillRect(xx+15,yy+23,8,1);}else{g.fillStyle='#d8cda0';if(x>0&&cells[i-1])g.fillRect(xx,yy,5,CELL);if(x<COLS-1&&cells[i+1])g.fillRect(xx+27,yy,5,CELL);if(y>0&&cells[i-COLS])g.fillRect(xx,yy,CELL,5);if(y<ROWS-1&&cells[i+COLS])g.fillRect(xx,yy+27,CELL,5);if(z.theme==='capital'){g.fillStyle='#d9e2d328';g.fillRect(xx+3,yy+3,26,26);}else if(z.theme==='plain'&&n%5===0){g.fillStyle='#5c84512a';for(let j=0;j<4;j++)g.fillRect(xx+3,yy+5+j*6,26,2);}else if(n%3===0){g.fillStyle='#4c755a48';g.fillRect(xx+9,yy+12,4,2);g.fillRect(xx+21,yy+21,3,2);}}}
 function path(p,col,width){g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.strokeStyle=col;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();}
 for(const p of m.combatModel444.dryRoads){path(p,'#53695f',28);path(p,'#d7d2b4',24);path(p,'#b0b5a5',17);}
 for(let i=0;i<9;i++){const x=i%3*CW+415,y=Math.floor(i/3)*CH+176;if(x<ox-45||x>ox+CW+45||y<oy-45||y>oy+CH+45)continue;if([[0,0],[-24,-24],[24,24],[-24,24],[24,-24]].every(([dx,dy])=>!wet(m,x+dx,y+dy))){g.fillStyle='#e2d9b7';g.fillRect(x-27,y-27,54,54);g.strokeStyle='#aaa98c';g.lineWidth=2;g.strokeRect(x-23,y-23,46,46);g.fillStyle='#f1e9cd';g.fillRect(x-5,y-5,10,10);}}
 for(const b of m.bridges)if(b.x>=ox-70&&b.x<=ox+CW+70&&b.y>=oy-70&&b.y<=oy+CH+70){g.save();g.translate(b.x,b.y);g.rotate(b.angle);g.fillStyle='#52636b';g.fillRect(-b.half,-10,b.half*2,20);g.fillStyle='#e7dabb';g.fillRect(-b.half,-7,b.half*2,14);g.restore();}
 }finally{g.restore();}}
function jumpWindow(v,gravity=1150){return Math.max(0,Number.isFinite(v)?v/(2*gravity):0);}
function arm(t,v){t.jumpGuard444=jumpWindow(v);t.jumpGuardPending444=true;}
function tick(t,dt,z,v){if(t.jumpGuardPending444){t.jumpGuard444=jumpWindow(v);t.jumpGuardPending444=false;}t.jumpGuard444=z>0&&v>0?Math.max(0,(t.jumpGuard444||0)-dt):0;}
function guard(z,v,left){return z>0&&v>0&&left>0;}

// Wide field: scale the existing geography uniformly, without any coastline editing.
const FACTOR458=5/3,METRIC458=Math.sqrt(3)/FACTOR458,WW458=CW*5,HH458=CH*5,expandedCache458=new WeakMap();
function world458(id,x,y){return [id%5*CW+x-65,Math.floor(id/5)*CH+y-158];}
const scalePoly458=list=>list.map(p=>p.map(([x,y])=>[x*FACTOR458,y*FACTOR458]));
function dry458(m,id,x,y,pad=0){return [[0,0],[pad,0],[-pad,0],[0,pad],[0,-pad]].every(([dx,dy])=>!water(m,...world458(id,x+dx,y+dy)));}
function zone458(m,base,id){
 const ox=id%5*CW,oy=Math.floor(id/5)*CH,source=sector((ox+CW/2)/FACTOR458,(oy+CH/2)/FACTOR458),old=base.zones[source],random=rnd(hash(base.id+':wide:'+id)),obs=[],supply=[],grid=[];
 for(let y=178;y<=494;y+=16)for(let x=81;x<=879;x+=16)if(dry458(m,id,x,y,14))grid.push([x,y]);
 const ratio=Math.min(100,Math.round(grid.length/10)),theme=ratio<6?'sea':ratio<70?'harbor':old.theme==='sea'?'plain':old.theme,k=themes[theme]||themes.plain;
 for(const kind of k[3].slice(0,theme==='capital'?5:4)){
  const r=kind==='office'?29:kind==='tree'?22:24,points=grid.filter(p=>p[0]>125&&p[0]<835&&p[1]>205&&p[1]<465&&Math.abs(p[0]-480)>90&&Math.abs(p[1]-334)>65&&dry458(m,id,...p,r+16)&&obs.every(o=>dist(o,p)>o[2]+r+45)&&m.docks.every(d=>dist([d.x,d.y],world458(id,...p))>100));
  if(points.length)obs.push([...points[Math.floor(random()*points.length)],r,kind]);
 }
 const clean=grid.filter(q=>obs.every(o=>dist(o,q)>o[2]+30)),targetCount=Math.min(13,Math.floor(clean.length/9));
 for(let i=0;i<targetCount;i++){const target=[125+i%5*174+(random()-.5)*60,212+Math.floor(i/5)*120+(random()-.5)*30],q=clean.filter(v=>supply.every(o=>dist([o.x,o.y],v)>42)).sort((a,b)=>dist(a,target)-dist(b,target))[0];if(!q)break;supply.push({x:q[0],y:q[1],kind:kinds[i],floating:false});}
 const eventPoints=clean.filter(p=>p[0]>=130&&p[0]<=830&&p[1]>=210&&p[1]<=460&&dry458(m,id,...p,32)).map(([x,y])=>({zone:id,x,y}));
 return {...old,name:ratio<3?'沖合 '+(id+1):old.name+' '+(id+1),theme,model:k[0],hint:ratio<3?'船専用の海域':'陸上探索・海岸で乗船',base:k[2][0],shade:k[2][1],obs,supply,landRatio:ratio,spawnPoints458:clean.map(([x,y])=>({x,y})),eventPoints458:eventPoints};
}
function compileExpanded(src){
 if(src?.expanded458)return src;if(expandedCache458.has(src))return expandedCache458.get(src);
 if(!src||typeof src.mask!=='string'||src.mask.length!==10296||src.zones?.length!==9||!Array.isArray(src.land)||!Array.isArray(src.water))throw Error('Invalid stage atlas');
 const base=src,scale=FACTOR458,scalePoint=p=>p.map(v=>v*scale),m={...base,grid:5,world:[WW458,HH458],physicalWorld:[WW458*METRIC458,HH458*METRIC458],unit458:METRIC458,expanded458:{base,scale},atlasDirect460:true,combatModel444:{schema:1,source:src.id,atlasDirect460:true},land:scalePoly458(base.land),water:scalePoly458(base.water),roads:scalePoly458(base.roads||[]),rail:scalePoly458(base.rail||[]),cities:(base.cities||[]).map(c=>({...c,p:scalePoint(c.p)})),stations:(base.stations||[]).map(c=>({...c,p:scalePoint(c.p)})),bridges:(base.bridges||[]).map(b=>({...b,x:b.x*scale,y:b.y*scale,half:b.half*scale,width:10*scale})),docks:(base.docks||[]).map(d=>({...d,x:d.x*scale,y:d.y*scale,land:d.land.map(v=>v*scale)})),zones:[]};
 for(let i=0;i<25;i++)m.zones.push(zone458(m,base,i));
 m.start458=m.zones.map((z,id)=>({id,z,score:Math.abs(id%5-2)+Math.abs(Math.floor(id/5)-2)+(100-z.landRatio)/40})).filter(q=>q.z.spawnPoints458.length>=20).sort((a,b)=>a.score-b.score)[0]?.id??12;
 expandedCache458.set(src,m);return m;
}
function sweep458(m,from,to,boat=false,grounded=true,allowBoat=true){
 if(![...from,...to].every(Number.isFinite))return {x:from[0],y:from[1],boat:!!boat,blocked:true};
 const dx=to[0]-from[0],dy=to[1]-from[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));let x=from[0],y=from[1],aboard=!!boat;
 if(water(m,x,y)&&!aboard)return {x,y,boat:false,blocked:true,invalid:true};
 if(!water(m,x,y))aboard=false;
 for(let i=1;i<=n;i++){const a=from[0]+dx*i/n,b=from[1]+dy*i/n,open=water(m,a,b);if(open&&!aboard){if(!grounded||!allowBoat)return {x,y,boat:aboard,blocked:true};aboard=true;}else if(!open)aboard=false;x=a;y=b;}
 return {x,y,boat:aboard,blocked:false};
}
function dryLine458(m,a,b){const n=Math.max(1,Math.ceil(dist(a,b)/4));for(let i=0;i<=n;i++){const t=i/n;if(water(m,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;}return true;}
function drawExpanded458(m,id,g){
 const ox=id%5*CW,oy=Math.floor(id/5)*CH;if(m.atlasDirect460){g.save();try{g.translate(65-ox,158-oy);drawAtlas460(m,g,ox,oy,CW,CH,true);}finally{g.restore();}return;}
 const z=m.zones[id],theme=themes[z.theme]||themes.plain,scale=m.expanded458.scale,cells=m.expanded458.base.combatModel444.cells,cell=CELL*scale;
 g.save();try{g.translate(65-ox,158-oy);g.fillStyle='#5d94b2';g.fillRect(ox,oy,CW+.5,CH+.5);
 for(let y=Math.max(0,Math.floor(oy/cell));y<Math.min(ROWS,Math.ceil((oy+CH)/cell));y++)for(let x=Math.max(0,Math.floor(ox/cell));x<Math.min(COLS,Math.ceil((ox+CW)/cell));x++){const xx=x*cell,yy=y*cell,i=y*COLS+x,n=hash(x+':'+y+':'+m.id);g.fillStyle=cells[i]?['#5b97b8','#629fbb','#6ba9c3'][n%3]:theme[4][n%3];g.fillRect(xx,yy,cell+.2,cell+.2);if(cells[i]){g.fillStyle='#d0eaf23a';g.fillRect(xx+6+n%12,yy+12,15,1.5);g.fillRect(xx+20,yy+32,11,1);}else{g.fillStyle='#d8cda0';if(x>0&&cells[i-1])g.fillRect(xx,yy,5,cell);if(x<COLS-1&&cells[i+1])g.fillRect(xx+cell-5,yy,5,cell);if(y>0&&cells[i-COLS])g.fillRect(xx,yy,cell,5);if(y<ROWS-1&&cells[i+COLS])g.fillRect(xx,yy+cell-5,cell,5);}}
 for(const p of m.roads){if(p.length<2)continue;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.strokeStyle='#53695f';g.lineWidth=30;g.lineCap='round';g.lineJoin='round';g.stroke();g.strokeStyle='#d7d2b4';g.lineWidth=24;g.stroke();g.strokeStyle='#b0b5a5';g.lineWidth=17;g.stroke();}
 for(const b of m.bridges)if(b.x>=ox-110&&b.x<=ox+CW+110&&b.y>=oy-110&&b.y<=oy+CH+110){g.save();g.translate(b.x,b.y);g.rotate(b.angle);g.fillStyle='#52636b';g.fillRect(-b.half,-b.width,b.half*2,b.width*2);g.fillStyle='#e7dabb';g.fillRect(-b.half,-b.width+4,b.half*2,b.width*2-8);g.restore();}
 }finally{g.restore();}
}

return {compile,compileExpanded,drawGround,drawAtlas460,atlasWet460,wet,water,reachable,jumpWindow,arm,tick,guard,sweep458,dryLine458,world458};
});
