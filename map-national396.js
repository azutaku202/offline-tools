/* National offline data, independent of the local OSM walking graph. */
(()=>{'use strict';
const W=2*Math.PI*6371008.8,R=W/(2*Math.PI),RAD=Math.PI/180,M=1024*1024;
const specs={stations:{url:'https://raw.githubusercontent.com/antfu/mlit-json/8e19627dc5db492ea4a3d9fd8501d5ccb862ef28/data/stations.json',sha:'d1ae554ae4b907867981323a955042c4741a8e69',count:10235,cap:3*M,label:'全国の駅',date:'2024-12-31'},cities:{url:'https://raw.githubusercontent.com/code4fukui/localgovjp/232edc3ae7b6e58d7cc931df6ee09dc7ce2c2257/localgovjp.json',sha:'ca805dfb60fa9481cb76013cbbad89a5d3211e43',count:1916,cap:3*M,label:'全国の自治体',date:'位置の基準日不明'},sections:{url:'https://raw.githubusercontent.com/antfu/mlit-json/8e19627dc5db492ea4a3d9fd8501d5ccb862ef28/data/sections.json',sha:'d953afbd6382f2accc904ce0780e38ba4f9dca4b',count:21932,cap:30*M,label:'全国の鉄道線形',date:'2024-12-31'}};
const sourceRail='国土交通省 国土数値情報 N02（2024年版・加工）',sourceCity='code4fukui/localgovjp（庁舎位置・CC0）';
const good=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=122&&p[0]<=154&&p[1]>=20&&p[1]<=46;
const str=x=>typeof x==='string'?x.trim().slice(0,240):'';
const merc=p=>[R*p[0]*RAD,R*Math.log(Math.tan(Math.PI/4+p[1]*RAD/2))];
const inv=p=>[p[0]/R/RAD,(2*Math.atan(Math.exp(p[1]/R))-Math.PI/2)/RAD];
const key=(a,b)=>a+','+b;
function seedRows(data,k){return String(data?.[k]||'').split('\n').filter(Boolean).map(l=>{const [name,lng,lat,a,b]=l.split('|');return k==='stations'?{name,lng:+lng,lat:+lat,operator:a,line:b}:{city:name,lng:+lng,lat:+lat,pref:a,citykana:b}})}
function pointRows(k,rows){if(!Array.isArray(rows))throw Error('データ形式が不正');return rows.map(r=>{const p=[Number(r.lng),Number(r.lat)],city=k==='cities',name=str(city?r.city:r.name);if(!good(p)||!name)throw Error('座標・名称が不正');return {p,name:city?name:name+'駅',kind:city?'自治体・庁舎':'駅',aliases:city?[str(r.pref),str(r.citykana),name]:[name,str(r.line),str(r.operator),'railway','station'],source:city?sourceCity:sourceRail,sourceDate:specs[k].date,address:city?str(r.pref):'',national:k,details:city?'自治体の庁舎代表点（境界や住所の中心ではありません）':str(r.operator)+' · '+str(r.line)+'（路線別レコード）',xy:merc(p)}})}
// A 100 km cell index; long sections are indexed into all intersecting cells.
function indexRows(rows,cell=100000){const grid=new Map(),overflow=[];for(const r of rows){const b=r.b||[...r.xy,...r.xy],x0=Math.floor(b[0]/cell),x1=Math.floor(b[2]/cell),y0=Math.floor(b[1]/cell),y1=Math.floor(b[3]/cell);if((x1-x0+1)*(y1-y0+1)>256){overflow.push(r);continue}for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(r)}}return {grid,cell,rows,overflow}}
function visible(index,a,b){if(!index)return [];const {grid,cell,rows,overflow}=index,x0=Math.floor(a[0]/cell),x1=Math.floor(b[0]/cell),y0=Math.floor(a[1]/cell),y1=Math.floor(b[1]/cell);let candidates;if((x1-x0+1)*(y1-y0+1)>1500)candidates=rows;else{const s=new Set(overflow);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(const r of grid.get(key(x,y))||[])s.add(r);candidates=[...s]}return candidates.filter(r=>{const q=r.b||[...r.xy,...r.xy];return q[0]<=b[0]&&q[2]>=a[0]&&q[1]<=b[1]&&q[3]>=a[1]})}
function railRows(rows){if(!Array.isArray(rows)||rows.length>30000)throw Error('鉄道線形が不正');let size=0;return rows.map(r=>{if(!Array.isArray(r.coordinates)||r.coordinates.length<2||r.coordinates.length>50000||!r.coordinates.every(good)||!str(r.line))throw Error('鉄道線形が不正');size+=r.coordinates.length;if(size>1600000)throw Error('鉄道線形が大きすぎます');const xy=new Float64Array(r.coordinates.length*2),b=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<r.coordinates.length;i++){const [x,y]=merc(r.coordinates[i]);xy[i*2]=x;xy[i*2+1]=y;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}return {xy,b,line:str(r.line),operator:str(r.operator),type:r.type}})}
function allowed(nav){const c=nav.connection||nav.webkitConnection||nav.mozConnection;return nav.onLine!==false&&(!c?.type||['wifi','unknown','other'].includes(c.type))}
async function verify(k,buffer,subtle){const s=specs[k];if(buffer.byteLength>s.cap)throw Error('サイズ上限超過');const h=new TextEncoder().encode('blob '+buffer.byteLength+'\0'),a=new Uint8Array(h.length+buffer.byteLength);a.set(h);a.set(new Uint8Array(buffer),h.length);const hash=[...new Uint8Array(await subtle.digest('SHA-1',a))].map(n=>n.toString(16).padStart(2,'0')).join('');if(hash!==s.sha)throw Error('配布元ファイルの照合に失敗');const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));if(!Array.isArray(rows)||rows.length!==s.count)throw Error('収録件数が不正');return rows}
let stations=[],cities=[],rail=[],stationIndex,cityIndex,railIndex,db,hook,ready=new Set(),busy=false,controller,bundled=new Set();
function setRows(k,rows){if(k==='stations'){const next=pointRows(k,rows);stationIndex=indexRows(next);stations=next}else if(k==='cities'){const next=pointRows(k,rows);cityIndex=indexRows(next);cities=next}else {const next=railRows(rows);railIndex=indexRows(next,10000);rail=next}}
function reset(k){
 bundled.delete(k);
 if(k==='sections'){
  rail=[];railIndex=null;
  try{
   const codec=window.OFFLINE_RAIL_CODEC,packs=window.OFFLINE_RAIL_PACKS;
   if(codec&&codec.SHA===specs.sections.sha&&codec.COUNT===specs.sections.count){
    const next=[];
    const counts=codec.visit(packs,rows=>{for(const r of railRows(rows))next.push(r)});
    if(counts.count!==specs.sections.count||counts.vertices!==codec.VERTICES||next.length!==counts.count)throw Error('同梱鉄道の件数が不正');
    const idx=indexRows(next,10000);
    rail=next;railIndex=idx;bundled.add(k);
   }
  }catch(e){/* No partial railway coverage is reported as nationwide. */}
  return;
 }
 try{
  const codec=k==='stations'?window.OFFLINE_STATION_CODEC:window.OFFLINE_CITY_CODEC;
  const pack=k==='stations'?window.OFFLINE_STATIONS_PACK:window.OFFLINE_CITIES_PACK;
  if(codec&&pack&&pack.sourceSha===specs[k].sha&&pack.count===specs[k].count){
   const rows=codec.decode(pack);
   if(rows.length!==specs[k].count)throw Error('同梱データの件数が不正');
   setRows(k,rows);bundled.add(k);return;
  }
 }catch(e){/* Fall back independently for each dataset. */}
 setRows(k,seedRows(window.OFFLINE_SEED396,k))
}
const available=k=>ready.has(k)||bundled.has(k);
const missingPoints=()=>['stations','cities'].filter(k=>!available(k));
function points(){return [...cities,...stations]}
function within(a,b){return [...visible(cityIndex,a,b),...visible(stationIndex,a,b)]}
function railWithin(a,b){return visible(railIndex,a,b)}
function draw(ctx,v,raster){if(raster)return;const {a,b,res,screen,layers}=v;if(layers.rail&&railIndex&&res<2400){ctx.save();ctx.lineCap='round';ctx.strokeStyle='#4b7187';ctx.lineWidth=res<15?1.5:1;ctx.beginPath();for(const r of railWithin(a,b)){const p=r.xy;let last=null;for(let i=0;i<p.length;i+=2){const [x,y]=screen([p[i],p[i+1]]);if(i===0){ctx.moveTo(x,y);last=[x,y]}else if(i===p.length-2||Math.hypot(x-last[0],y-last[1])>Math.max(.8,res>150?2:0.8)){ctx.lineTo(x,y);last=[x,y]}}}ctx.stroke();ctx.restore()}}
function labels(ctx,v,raster,occupied=new Set()){if(raster||!v.layers.places)return;ctx.save();const list=within(v.a,v.b).filter(q=>q.national==='cities'||(v.layers.rail&&v.res<450));list.sort((a,b)=>Number(a.national==='stations')-Number(b.national==='stations'));for(const q of list){const [x,y]=v.screen(q.xy),k=Math.floor(x/100)+':'+Math.floor(y/25);if(occupied.has(k))continue;occupied.add(k);ctx.fillStyle=q.national==='stations'?'#245879':'#536457';ctx.beginPath();ctx.arc(x,y,q.national==='stations'?3.5:2.5,0,Math.PI*2);ctx.fill();if(v.res<1700||q.national==='cities'){ctx.font=q.national==='cities'?'bold 12px sans-serif':'11px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#fffffff2';ctx.strokeText(q.name,x+5,y-5);ctx.fillText(q.name,x+5,y-5)}}ctx.restore()}
const $=id=>document.getElementById(id);function say(s){if($('nationalStatus396'))$('nationalStatus396').textContent=s}
function controls(){
 const d=$('nationalDownload396'),keys=missingPoints();
 if(d){d.disabled=busy||!db||!keys.length;d.textContent=keys.length?keys.map(k=>specs[k].label).join('・')+'を保存':'駅・自治体データ収録済み'}
 if($('railDownload396')){$('railDownload396').disabled=busy||!db||available('sections');$('railDownload396').textContent=available('sections')?'全国鉄道線形収録済み':'全国の鉄道路線を再取得（約24MB）'}
 if($('nationalCancel396'))$('nationalCancel396').hidden=!busy;
 if($('nationalClear396'))$('nationalClear396').disabled=busy||!db;
}
function display(){
 say('駅 '+stations.length.toLocaleString()+' 路線別件'+(bundled.has('stations')?'（全国データ同梱・通信不要）':ready.has('stations')?'（保存済み全国データ）':'（同梱主要駅のみ・全国駅未読込）')+' / 自治体 '+cities.length.toLocaleString()+' 件'+(bundled.has('cities')?'（全国データ同梱・通信不要）':ready.has('cities')?'（保存済み全国データ）':'（同梱代表点のみ・全国自治体未読込）')+' / 鉄道区間 '+rail.length.toLocaleString()+' 件'+(bundled.has('sections')?'（全国データ同梱・通信不要）':ready.has('sections')?'（保存済み全国データ）':'（鉄道線形未読込）')+'。鉄道基準日 2024-12-31。');
 controls();hook?.schedule()
}
function open(){return new Promise((ok,bad)=>{const r=indexedDB.open('offline-national396',1);r.onupgradeneeded=()=>r.result.createObjectStore('datasets',{keyPath:'k'});r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)})}
function tx(mode,fn){return new Promise((ok,bad)=>{const t=db.transaction('datasets',mode),r=fn(t.objectStore('datasets'));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=()=>bad(t.error||Error('保存失敗'))})}
async function fetchData(k,signal,waiting,received=0){const s=specs[k],r=await fetch(s.url,{signal,credentials:'omit',cache:'no-store',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('配布元 HTTP '+r.status);if(Number(r.headers.get('content-length'))>s.cap||!r.body?.getReader)throw Error('サイズまたはブラウザ非対応');const reader=r.body.getReader(),parts=[];let size=0;while(true){const {value,done}=await reader.read();if(done)break;if(!allowed(navigator)||signal.aborted)throw Error('通信中断');size+=value.byteLength;if(size>s.cap){await reader.cancel();throw Error('サイズ上限超過')}parts.push(value);waiting?.update({bytes:received+size,message:s.label+' を取得中'});say(s.label+' '+(size/M).toFixed(1)+' MB 取得中')}waiting?.update({message:s.label+' を検証中'});const buffer=await new Blob(parts).arrayBuffer();return {k,buffer,rows:await verify(k,buffer,crypto.subtle)}}
async function download(keys){if(busy||!db)return;keys=keys.filter(k=>!available(k));if(!keys.length){display();return}if(!allowed(navigator))return say('Wi-Fiに接続してください');if(!confirm(keys.map(k=>specs[k].label).join('・')+'を保存します。Wi-Fi接続・モバイルデータOFFを確認しましたか？'+(keys.includes('sections')?'（約24MB、鉄道2024年版）':'')))return;busy=true;controller=new AbortController();const ac=controller,c=navigator.connection||navigator.webkitConnection||navigator.mozConnection,stop=()=>{if(!allowed(navigator)||document.hidden)ac.abort()},timer=setTimeout(()=>ac.abort(),150000);window.addEventListener('offline',stop);document.addEventListener('visibilitychange',stop);c?.addEventListener?.('change',stop);display();let completed=0,received=0;const waiting=window.OFFLINE_WAIT?.start({kind:'download',title:'全国地図データを保存',message:'地図データを取得中',network:true,cancel:()=>ac.abort(),loaded:0,total:keys.length});try{for(const k of keys){if(ac.signal.aborted||!allowed(navigator))throw Error('中断');if(available(k))continue;const v=await fetchData(k,ac.signal,waiting,received);received+=v.buffer.byteLength;if(ac.signal.aborted||!allowed(navigator))throw Error('中断'); // Validate before committing, preserve existing records on error.
const old=k==='stations'?stations:k==='cities'?cities:rail;try{setRows(k,v.rows);await tx('readwrite',s=>s.put({k,buffer:v.buffer,sha:specs[k].sha}));ready.add(k)}catch(e){if(k==='stations'){stations=old;stationIndex=indexRows(old)}else if(k==='cities'){cities=old;cityIndex=indexRows(old)}else{rail=old;railIndex=indexRows(old,10000)}throw e}completed++;waiting?.update({loaded:completed,total:keys.length,count:completed+' / '+keys.length+' データ',bytes:received,message:'地図データを保存しました'});display()}display();waiting?.finish('success','全国データを保存しました')}catch(e){waiting?.finish('error','保存を完了できませんでした');display();say('保存を完了できません：'+e.message+'。保存済みデータは維持しています。')}finally{clearTimeout(timer);window.removeEventListener('offline',stop);document.removeEventListener('visibilitychange',stop);c?.removeEventListener?.('change',stop);busy=false;controller=null;controls()}}
function setup(h){hook=h;reset('stations');reset('cities');reset('sections');if(!$('nationalDownload396'))return;display();$('nationalDownload396').onclick=()=>download(missingPoints());$('railDownload396').onclick=()=>download(['sections']);$('nationalCancel396').onclick=()=>controller?.abort();$('nationalClear396').onclick=async()=>{if(busy||!db||!confirm('追加保存した全国データだけを削除しますか？同梱地図は残ります。'))return;try{await tx('readwrite',s=>s.clear());ready.clear();for(const k of Object.keys(specs))if(!bundled.has(k))reset(k);display()}catch(e){say('削除失敗：'+e.message)}};return (async()=>{try{db=await open();if(Object.keys(specs).every(k=>bundled.has(k))){display();return}const all=await tx('readonly',s=>s.getAll());for(const v of all){if(!Object.hasOwn(specs,v.k)||v.sha!==specs[v.k].sha||bundled.has(v.k))continue;try{setRows(v.k,await verify(v.k,v.buffer,crypto.subtle));ready.add(v.k)}catch{}}display()}catch(e){say('全国データ保存領域を開けません。同梱データのみ利用できます。'+e.message)}})()}
const api={setup,draw,labels,points,within,railWithin,allowed,seedRows,pointRows,railRows,indexRows,visible,verify,specs,merc,inv,good};if(typeof window!=='undefined')window.OFFLINE_NATIONAL396=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
