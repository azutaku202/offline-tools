/* GSI DEM10B PNG, 0.01m encoded heights. Personal on-demand tile cache only. */
(()=>{'use strict';
const Z=14,N=2**Z,W=2*Math.PI*6378137,S=W/N,MAX=512*1024,MAX_TILES=128,NA=-8388608;
const check=(v,m)=>{if(!v)throw Error(m)};
function tile(p){check(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=-180&&p[0]<180&&Math.abs(p[1])<85.051129,'座標が範囲外');const a=(p[0]+180)/360*N,b=(1-Math.asinh(Math.tan(p[1]*Math.PI/180))/Math.PI)/2*N;return {x:Math.floor(a),y:Math.floor(b),px:Math.min(255,Math.floor((a-Math.floor(a))*256)),py:Math.min(255,Math.floor((b-Math.floor(b))*256))}}
const key=(x,y)=>x+'/'+y;
function rgb(r,g,b){const n=r*65536+g*256+b;return n===8388608?NA:n>8388608?n-16777216:n}
function crc(a){let c=-1;for(const n of a){c^=n;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^-1)>>>0}
function decodePNG(input,pako){
 const b=new Uint8Array(input),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
 check(b.length>=45&&b.length<=MAX&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n),'標高PNG形式が不正です');
 let off=8,header=null,palette=null,idat=[],ended=false;
 while(off+12<=b.length){
  const len=d.getUint32(off),start=off+8,end=start+len;check(end+4<=b.length,'PNGが途中で切れています');
  const type=String.fromCharCode(...b.subarray(off+4,start));check(crc(b.subarray(off+4,end))===d.getUint32(end),'PNG CRC不一致');
  if(type==='IHDR'){check(!header&&off===8&&len===13,'PNGヘッダー');header={w:d.getUint32(start),h:d.getUint32(start+4),depth:b[start+8],color:b[start+9],comp:b[start+10],filter:b[start+11],interlace:b[start+12]};check(header.w===256&&header.h===256&&header.depth===8&&[2,3,6].includes(header.color)&&header.comp===0&&header.filter===0&&header.interlace===0,'非対応の標高PNG')}
  else if(type==='PLTE'){check(header&&len>0&&len<=768&&len%3===0,'PNG palette');palette=b.slice(start,end)}
  else if(type==='IDAT'){check(header,'missing PNG header');idat.push(b.subarray(start,end))}
  else if(type==='IEND'){check(len===0&&end+4===b.length,'PNG end');ended=true;break}
  else if(type[0]===type[0].toUpperCase())throw Error('未知のPNGチャンク');
  off=end+4
 }
 check(ended&&header&&idat.length,'標高PNGの構造が不正');
 const channels=header.color===2?3:header.color===6?4:1,stride=256*channels,limit=256*(stride+1),len=idat.reduce((n,a)=>n+a.length,0),compressed=new Uint8Array(len);let o=0;
 for(const a of idat){compressed.set(a,o);o+=a.length}
 const inflator=new pako.Inflate({chunkSize:65536});let size=0,parts=[];inflator.onData=c=>{size+=c.length;check(size<=limit,'PNG展開上限超過');parts.push(c)};inflator.push(compressed,true);check(!inflator.err&&inflator.ended&&size===limit,'標高PNG展開失敗');
 const raw=new Uint8Array(size);o=0;for(const a of parts){raw.set(a,o);o+=a.length}
 const decoded=new Uint8Array(stride*256),out=new Int32Array(65536);
 const paeth=(a,b,c)=>{const p=a+b-c,A=Math.abs(p-a),B=Math.abs(p-b),C=Math.abs(p-c);return A<=B&&A<=C?a:B<=C?b:c};
 for(let y=0;y<256;y++){
  const f=raw[y*(stride+1)];check(f<=4,'PNG filter');
  for(let i=0;i<stride;i++){
   const p=y*stride+i,left=i>=channels?decoded[p-channels]:0,up=y?decoded[p-stride]:0,ul=y&&i>=channels?decoded[p-stride-channels]:0;
   decoded[p]=raw[y*(stride+1)+1+i]+(f===0?0:f===1?left:f===2?up:f===3?Math.floor((left+up)/2):paeth(left,up,ul))
  }
  for(let x=0;x<256;x++){
   const i=y*stride+x*channels;
   if(header.color===3){const p=decoded[i]*3;check(palette&&p+2<palette.length,'invalid palette index');out[y*256+x]=rgb(palette[p],palette[p+1],palette[p+2])}
   else out[y*256+x]=header.color===6&&decoded[i+3]!==255?NA:rgb(decoded[i],decoded[i+1],decoded[i+2])
  }
 }
 return out
}
function elevation(data,px,py){if(!data||!Number.isInteger(px)||!Number.isInteger(py)||px<0||py<0||px>=256||py>=256)return null;const n=data[py*256+px];return n===NA||!Number.isFinite(n)?null:n/100}
function shade(data,y){
 const lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/N))),metres=S*Math.cos(lat)/256,rgba=new Uint8ClampedArray(256*256*4);
 for(let j=1;j<255;j++)for(let i=1;i<255;i++){
  const p=j*256+i,c=data[p],l=data[p-1],r=data[p+1],u=data[p-256],d=data[p+256];if([c,l,r,u,d].includes(NA))continue;
  const dx=(r-l)/200/metres,dy=(d-u)/200/metres;
  const light=(1+dx*.7+dy*.7)/Math.sqrt(1+dx*dx+dy*dy)/Math.sqrt(1.98);
  const darkness=Math.max(0,Math.min(1,.71-light)),idx=p*4;rgba[idx]=65;rgba[idx+1]=65;rgba[idx+2]=55;rgba[idx+3]=Math.round(125*darkness);
 }
 return rgba
}
function contours(data,step=4,interval=20){
 check([10,20,50,100].includes(interval),'invalid contour interval');
 const segments=[];
 for(let y=0;y<256-step;y+=step)for(let x=0;x<256-step;x+=step){
  const p=[[x,y],[x+step,y],[x+step,y+step],[x,y+step]],h=p.map(([a,b])=>elevation(data,a,b));if(h.includes(null))continue;
  for(let level=Math.ceil(Math.min(...h)/interval)*interval;level<=Math.max(...h);level+=interval){
   const edges=[];
   for(let i=0;i<4;i++){const j=(i+1)%4;if((h[i]>=level)===(h[j]>=level))continue;const t=(level-h[i])/(h[j]-h[i]);edges.push([p[i][0]+t*(p[j][0]-p[i][0]),p[i][1]+t*(p[j][1]-p[i][1])])}
   if(edges.length===2)segments.push([level,edges[0],edges[1]]);
   // Ambiguous saddle cells are omitted rather than inventing connections.
   if(segments.length>30000)return segments
  }
 }
 return segments
}
let db=null,hook=null,cache=new Map(),saved=new Set(),pending=new Set(),busy=false,on=false,lastKey='',lastPoint=null,frame=0;
const $=id=>document.getElementById(id),say=s=>{if($('terrainStatus'))$('terrainStatus').textContent=s};
function openDB(){return new Promise((ok,bad)=>{const r=indexedDB.open('offline-gsi-dem-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('dem',{keyPath:'key'});r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);r.onblocked=()=>bad(Error('標高保存領域が使用中です'))})}
function tx(mode,fn){return new Promise((ok,bad)=>{const t=db.transaction('dem',mode),r=fn(t.objectStore('dem'));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>bad(t.error||Error('標高保存失敗'))})}
async function load(x,y){
 const k=key(x,y);if(cache.has(k)){const q=cache.get(k);cache.delete(k);cache.set(k,q);return q}
 if(!saved.has(k)||pending.has(k))return null;pending.add(k);
 const epoch=frame;
 try{const r=await tx('readonly',s=>s.get(k));if(!r||epoch!==frame)return null;
  const data=decodePNG(await r.blob.arrayBuffer(),window.pako),rgba=shade(data,y),canvas=document.createElement('canvas');canvas.width=canvas.height=256;canvas.getContext('2d').putImageData(new ImageData(rgba,256,256),0,0);
  const v={data,canvas,date:r.date,contours:null};cache.set(k,v);while(cache.size>12)cache.delete(cache.keys().next().value);if(lastPoint){const p=tile(lastPoint);if(key(p.x,p.y)===k)point(lastPoint)}hook?.schedule();return v
 }catch(e){saved.delete(k);say('保存済み標高の破損：'+e.message);return null}finally{pending.delete(k)}
}
function point(p){
 if(!p)return;lastPoint=p;
 let t;try{t=tile(p)}catch{return}
 const v=cache.get(key(t.x,t.y)),h=v?elevation(v.data,t.px,t.py):null,e=$('terrainElevation');
 if(e)e.textContent=h===null?'選択地点の標高：未保存・欠損':'選択地点の標高：約 '+h.toFixed(1)+' m（DEM10B、地表の標高）';
 if(!v&&saved.has(key(t.x,t.y)))void load(t.x,t.y);
 if(h===null)void window.OFFLINE_RELIEF?.point(p,e,()=>lastPoint===p&&elevation(cache.get(key(t.x,t.y))?.data,t.px,t.py)===null)
}
function draw(ctx,v){
 if(!on||!db||v.res>80)return;
 const x0=Math.max(0,Math.floor((v.a[0]+W/2)/S)),x1=Math.min(N-1,Math.floor((v.b[0]+W/2)/S)),y0=Math.max(0,Math.floor((W/2-v.b[1])/S)),y1=Math.min(N-1,Math.floor((W/2-v.a[1])/S));
 if((x1-x0+1)*(y1-y0+1)>12)return;
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
  const k=key(x,y),c=cache.get(k);if(!c){if(saved.has(k))void load(x,y);continue}
  const p=v.screen([x*S-W/2,W/2-y*S]),width=S/v.res;
  ctx.save();ctx.globalAlpha=.55;ctx.drawImage(c.canvas,p[0],p[1],width,width);ctx.globalAlpha=1;
  if($('terrainContours')?.checked&&v.res<=15){if(!c.contours)c.contours=contours(c.data);ctx.beginPath();for(const [,a,b] of c.contours){ctx.moveTo(p[0]+a[0]*width/256,p[1]+a[1]*width/256);ctx.lineTo(p[0]+b[0]*width/256,p[1]+b[1]*width/256)}ctx.strokeStyle='#7c654b88';ctx.lineWidth=.65;ctx.stroke()}
  ctx.restore()
 }
}
async function setup(h){
 hook=h;const save=$('terrainSave'),toggle=$('terrainToggle'),clear=$('terrainClear');if(!save)return;
 try{db=await openDB();saved=new Set(await tx('readonly',s=>s.getAllKeys()));save.disabled=clear.disabled=toggle.disabled=false;say('保存済み標高タイル '+saved.size+'枚（地理院 DEM10B）')}
 catch(e){say('詳細標高保存領域を開けません：'+e.message);toggle.disabled=false;toggle.onchange=()=>{on=toggle.checked;hook.schedule()};return}
 toggle.onchange=()=>{on=toggle.checked;hook.schedule()};$('terrainContours').onchange=hook.schedule;
 save.onclick=async()=>{
  if(busy)return;let t;try{t=tile(hook.center())}catch(e){say(e.message);return}const k=key(t.x,t.y);
  if(saved.has(k)){on=toggle.checked=true;await load(t.x,t.y);hook.schedule();say('この範囲の標高は保存済みです');return}
  if(saved.size>=MAX_TILES){say('個人利用キャッシュ上限128枚。不要な標高を削除してください');return}
  const c=navigator.connection||navigator.webkitConnection||navigator.mozConnection;if(navigator.onLine===false||(c?.type&&!['wifi','ethernet','unknown','other'].includes(c.type))){say('Wi-Fi接続が必要です');return}
  if(!confirm('地図中心を含む標高タイル1枚（約数km四方）を個人利用用に取得・保存します。座標とIPアドレスが国土地理院へ送信されます。Wi-Fiを確認しましたか？'))return;
  busy=true;save.disabled=clear.disabled=true;const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),20000),stop=()=>{if(navigator.onLine===false||(c?.type&&!['wifi','ethernet','unknown','other'].includes(c.type)))ac.abort()},wait=window.OFFLINE_WAIT?.start({kind:'download',title:'標高を保存',message:'地理院DEM取得中',network:true,cancel:()=>ac.abort()});
  window.addEventListener('offline',stop);c?.addEventListener?.('change',stop);
  try{
   const r=await fetch('https://cyberjapandata.gsi.go.jp/xyz/dem_png/'+Z+'/'+t.x+'/'+t.y+'.png',{signal:ac.signal,credentials:'omit'});
   check(r.ok&&r.body?.getReader,'標高データを取得できません (HTTP '+r.status+')');
   const rd=r.body.getReader();let len=0,parts=[];try{for(;;){const q=await rd.read();if(q.done)break;len+=q.value.byteLength;check(len<=MAX,'標高データ容量上限');parts.push(q.value)}}finally{try{await rd.cancel()}catch{}}
   const blob=new Blob(parts,{type:'image/png'});decodePNG(await blob.arrayBuffer(),window.pako);
   await tx('readwrite',s=>s.put({key:k,blob,date:new Date().toISOString()}));saved.add(k);on=toggle.checked=true;await load(t.x,t.y);hook.schedule();say('標高データを保存しました。以後は通信なしで表示できます（'+saved.size+'枚）');wait?.finish('success','標高を保存しました')
  }catch(e){say('標高を保存できません：'+e.message);wait?.finish('error','標高保存未完了')}
  finally{clearTimeout(timer);window.removeEventListener('offline',stop);c?.removeEventListener?.('change',stop);busy=false;save.disabled=clear.disabled=false}
 };
 clear.onclick=async()=>{if(busy||!confirm('端末に保存した標高タイルだけを削除しますか？'))return;try{frame++;await tx('readwrite',s=>s.clear());saved.clear();cache.clear();say('保存済み標高を削除しました');hook.schedule();if(lastPoint)point(lastPoint)}catch(e){say(e.message)}};
}
const api={tile,rgb,decodePNG,elevation,shade,contours,NA,setup,draw,point};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_TERRAIN=api;
})();
