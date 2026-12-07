/* Exact float32 NOAA ETOPO 2022 regional relief. All app reads are CacheStorage-only. */
(()=>{'use strict';
const W=2*Math.PI*6378137,R=6378137,DEG=Math.PI/180,MAX_RAW=2*1024*1024,MAX_ZIP=2*1024*1024;
const check=(v,m)=>{if(!v)throw Error(m)};
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',b)));
const my=lat=>R*Math.log(Math.tan(Math.PI/4+lat*DEG/2)),lat=y=>Math.atan(Math.sinh(y/R))/DEG;
function validate(m){
 check(m?.schemaVersion===1&&m.encoding==='gzip-byte-shuffled-float32-le'&&m.bounds?.join(',')==='122,20,155,47'&&m.width===1980&&m.height===1620&&Math.abs(m.step-1/60)<1e-12&&m.bandRows===180&&m.bands?.length===9,'全国地形情報が不正です');
 let row=0;
 for(let i=0;i<m.bands.length;i++){const b=m.bands[i];check(b.file==='map-relief-'+String(i).padStart(2,'0')+'.bin'&&b.startRow===row&&b.rows===Math.min(m.bandRows,m.height-row)&&b.rawBytes===b.rows*m.width*4&&b.rawBytes<=MAX_RAW&&Number.isInteger(b.bytes)&&b.bytes>0&&b.bytes<=MAX_ZIP&&/^[a-f0-9]{64}$/.test(b.sha256)&&/^[a-f0-9]{64}$/.test(b.compressedSHA256),'全国地形分割情報が不正です');row+=b.rows}
 check(row===m.height,'全国地形分割不足');return m
}
function locate(m,p){
 if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))return null;
 const [w,s,e,n]=m.bounds;if(p[0]<w||p[0]>=e||p[1]<=s||p[1]>n)return null;
 const x=Math.min(m.width-1,Math.floor((p[0]-w)/m.step)),y=Math.min(m.height-1,Math.floor((n-p[1])/m.step));
 return {x,y,i:Math.floor(y/m.bandRows),localY:y%m.bandRows}
}
async function decode(bytes,b,pako,digest=hash){
 check(bytes.byteLength===b.bytes&&await digest(bytes)===b.compressedSHA256,'全国地形圧縮ハッシュ不一致');
 const a=new Uint8Array(b.rawBytes),infl=new pako.Inflate({chunkSize:65536});let o=0;
 infl.onData=c=>{check(o+c.length<=a.length,'全国地形展開上限');a.set(c,o);o+=c.length};infl.push(bytes,true);
 check(!infl.err&&infl.ended&&o===a.length,'全国地形復元失敗');
 const out=new Uint8Array(a.length),n=a.length/4;
 for(let i=0;i<n;i++)for(let c=0;c<4;c++)out[i*4+c]=a[c*n+i];
 check(await digest(out)===b.sha256,'全国地形復元ハッシュ不一致');
 const view=new DataView(out.buffer),data=new Float32Array(n);for(let i=0;i<n;i++){const v=view.getFloat32(i*4,true);check(Number.isFinite(v),'全国地形値が不正');data[i]=v}return data
}
function shade(m,b,data){
 // Resample only the display image into Mercator; the source values remain exact.
 const step=m.step,top=m.bounds[3]-b.startRow*step,bottom=top-b.rows*step,
 width=Math.ceil(m.width/2),height=Math.ceil((my(top)-my(bottom))/(R*DEG*step*2)),dy=(my(top)-my(bottom))/height;
 check(width*height<1000000,'地形描画上限');
 const rgba=new Uint8ClampedArray(width*height*4);
 for(let j=0;j<height;j++){
  const y=Math.max(1,Math.min(b.rows-2,Math.floor((top-lat(my(top)-(j+.5)*dy))/step))),meters=R*DEG*step,dxm=meters*Math.cos((top-(y+.5)*step)*DEG);
  for(let x=0;x<width;x++){
   const ix=Math.max(1,Math.min(m.width-2,x*2+1)),i=y*m.width+ix,c=data[i],l=data[i-1],r=data[i+1],u=data[i-m.width],d=data[i+m.width];
   if(c<=0||l<=0||r<=0||u<=0||d<=0)continue;
   const sx=(r-l)/(2*dxm),sy=(d-u)/(2*meters),light=(1+.7*sx+.7*sy)/Math.sqrt(1+sx*sx+sy*sy)/Math.sqrt(1.98),a=Math.max(0,Math.min(105,Math.round((.71-light)*150))),k=(j*width+x)*4;
   rgba[k]=62;rgba[k+1]=54;rgba[k+2]=42;rgba[k+3]=a
  }
 }
 return {rgba,width,height,top,bottom}
}
let meta=null,cache=null,raw=new Map(),canvases=new Map(),pending=new Map(),failed=new Set(),hook=null,queue=[],running=false;
async function getCache(){
 if(cache)return cache;
 check(typeof caches!=='undefined','オフライン保存領域が利用できません');
 const keys=await caches.keys(),control='offline-release-control-v1';
 check(keys.includes(control),'OFFLINEアプリの保存が必要です');
 const ptr=new URL('__offline_active__',location.href).href,c=await caches.open(control),v=await (await c.match(ptr))?.json();
 check(v&&/^offline-release-v\d+\.\d+(?:\.\d+)?-[a-f0-9]+$/.test(v.cache)&&keys.includes(v.cache),'保存済みアプリ版を確認できません');
 cache=await caches.open(v.cache);return cache
}
async function band(i){
 if(raw.has(i)){const v=raw.get(i);raw.delete(i);raw.set(i,v);return v}
 if(pending.has(i))return pending.get(i);
 const q=(async()=>{const c=await getCache(),b=meta.bands[i],r=await c.match(new URL(b.file,location.href).href);check(r?.ok,'全国地形データが未保存です。アプリ更新を確認してください。');const data=await decode(new Uint8Array(await r.arrayBuffer()),b,window.pako);raw.set(i,data);while(raw.size>3)raw.delete(raw.keys().next().value);return data})();
 pending.set(i,q);try{return await q}finally{pending.delete(i)}
}
async function pump(){
 if(running)return;running=true;
 try{while(queue.length){const i=queue.shift();if(canvases.has(i)||failed.has(i))continue;
  try{const data=await band(i),s=shade(meta,meta.bands[i],data),canvas=document.createElement('canvas');canvas.width=s.width;canvas.height=s.height;canvas.getContext('2d').putImageData(new ImageData(s.rgba,s.width,s.height),0,0);canvases.set(i,{canvas,top:s.top,bottom:s.bottom});hook?.schedule()}
  catch(e){failed.add(i);const status=document.getElementById('reliefStatus');if(status)status.textContent=e.message}
 }}finally{running=false}
}
function draw(ctx,v){
 if(!meta||v.res<80||!document.getElementById('terrainToggle')?.checked)return;
 const [w,s,e,n]=meta.bounds,lx=R*DEG*w,rx=R*DEG*e;if(v.b[0]<lx||v.a[0]>rx||v.a[1]>my(n)||v.b[1]<my(s))return;
 for(let i=0;i<meta.bands.length;i++){
  const b=meta.bands[i],top=n-b.startRow*meta.step,bottom=top-b.rows*meta.step;
  if(v.a[1]>my(top)||v.b[1]<my(bottom))continue;
  const c=canvases.get(i);
  if(!c){if(!queue.includes(i)&&!failed.has(i))queue.push(i);continue}
  const p=v.screen([lx,my(top)]),q=v.screen([rx,my(bottom)]);ctx.save();ctx.globalAlpha=.6;ctx.drawImage(c.canvas,p[0],p[1],q[0]-p[0],q[1]-p[1]);ctx.restore()
 }
 void pump()
}
async function point(p,el,still){
 if(!meta||!el)return;const t=locate(meta,p);if(!t)return;
 try{const data=await band(t.i),h=data[t.localY*meta.width+t.x];if(still())el.textContent=h>0?'広域地形の参考標高：約 '+Math.round(h)+' m（ETOPO 2022、約1.85 km格子。地点の正確な標高ではありません）':'広域地形：海域・混合格子または標高0m以下。地点標高は未確定です'}
 catch(e){if(still())el.textContent='選択地点の詳細標高は未保存。広域地形：'+e.message}
}
function setup(h){hook=h;const status=document.getElementById('reliefStatus');try{meta=validate(window.OFFLINE_RELIEF_META);if(status)status.textContent='日本周辺の広域地形（60秒格子）を同梱。詳細標高とは別データです。'}catch(e){if(status)status.textContent=e.message}}
const api={validate,locate,decode,shade,setup,draw,point};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(typeof window!=='undefined')window.OFFLINE_RELIEF=api;
})();
