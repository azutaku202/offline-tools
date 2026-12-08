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

 // Station label hierarchy shared with Castle 10.1.3. Route count is a display
 // heuristic, not passenger count. Preserve route-level search records.
 const railKey=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s・･‐‑−–—-]/g,'');
 const RAIL_LABEL_SCALE={major:1800,regional:5500,local:14000,minor:30000};
 const stationScale=res=>W/360/res,stationKey=s=>railKey(String(s||'').replace(/駅$/,''));
 const railMajorKeys=new Set(['東京','新宿','渋谷','池袋','上野','品川','横浜','川崎','大宮','千葉','札幌','仙台','盛岡','秋田','山形','福島','水戸','宇都宮','前橋','新潟','金沢','富山','長野','松本','甲府','静岡','浜松','名古屋','岐阜','津','京都','大阪','新大阪','天王寺','神戸','三ノ宮','姫路','奈良','和歌山','岡山','広島','福山','山口','下関','鳥取','松江','米子','高松','松山','徳島','高知','博多','小倉','長崎','佐賀','熊本','大分','宮崎','鹿児島中央','那覇空港'].map(railKey));
 let stationNames=new Map();
 function stationDistance(a,b){const x=(b[1]-a[1])*RAD,y=(b[0]-a[0])*RAD,h=Math.sin(x/2)**2+Math.cos(a[1]*RAD)*Math.cos(b[1]*RAD)*Math.sin(y/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))}
 function rankStations(rows){
  const groups=new Map(),byName=new Map();
  for(const q of rows){const k=railKey(q.rawName),n=stationKey(q.name);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q);if(!byName.has(n))byName.set(n,[]);byName.get(n).push(q)}
  for(const q of rows){const key=railKey(q.rawName),unique=new Map();for(const s of groups.get(key))if(stationDistance(q.p,s.p)<=.7)unique.set(s.operator+'｜'+s.line,s);
   const main=[...unique.values()].filter(s=>s.type===11||s.type===12||s.type===null),shinkansen=main.some(s=>/新幹線/.test(s.line)),operators=new Set(main.map(s=>s.operator)).size;
   const major=main.length>=4||shinkansen&&main.length>=3||main.length>=2&&operators>=2&&railMajorKeys.has(key),regional=shinkansen||main.length>=2||railMajorKeys.has(key)&&main.length>=1;
   const tier=major?'major':regional?'regional':main.length?'local':'minor';q.station={tier,rank:major?0:regional?1:tier==='local'?2:3,routes:main.length,operators,shinkansen,minScale:RAIL_LABEL_SCALE[tier]}
  }return byName
 }
 function matchingStation(name,p){if(!good(p))return null;let best=null,d=.7;for(const q of stationNames.get(stationKey(name))||[]){const n=stationDistance(q.p,p);if(n<=d){best=q;d=n}}return best}
 function stationKind(p,info){const tags=[p.kind,p.kind_detail,p.class,p.subclass,p.railway,p.public_transport,p.highway].map(x=>String(x||'').toLowerCase());
  if(tags.some(x=>/^(subway_entrance|entrance|tram_stop|bus_stop|bus_station|stop_position|platform|aerialway_station)$/.test(x))||['地下鉄入口','停留所','バス停','バスターミナル','索道駅'].includes(info?.kind))return 'minor';
  if(tags.some(x=>/^(station|halt|train_station|railway_station|subway_station|railway)$/.test(x))||info?.kind==='駅')return 'station';return ''
 }
 function showStationFeature(tags,info,p,v){const kind=stationKind(tags,info);if(!kind)return true;if(!v.layers.rail||!v.layers.places)return false;if(kind==='station'&&matchingStation(info?.name||tags['name:ja']||tags.name_ja||tags.name,p))return false;return stationScale(v.res)>=(kind==='minor'?RAIL_LABEL_SCALE.minor:RAIL_LABEL_SCALE.local)}
 function stationVisible(q,res){return !!q.station&&stationScale(res)>=q.station.minScale}

function pointRows(k,rows){if(!Array.isArray(rows))throw Error('データ形式が不正');return rows.map(r=>{const p=[Number(r.lng),Number(r.lat)],city=k==='cities',name=str(city?r.city:r.name);if(!good(p)||!name)throw Error('座標・名称が不正');return {p,name:city?name:name.endsWith('駅')?name:name+'駅',rawName:name,operator:city?'':str(r.operator),line:city?'':str(r.line),type:city||!Number.isInteger(r.type)?null:r.type,kind:city?'自治体・庁舎':'駅',aliases:city?[str(r.pref),str(r.citykana),name]:[name,str(r.line),str(r.operator),'railway','station'],source:city?sourceCity:sourceRail,sourceDate:specs[k].date,address:city?str(r.pref):'',national:k,details:city?'自治体の庁舎代表点（境界や住所の中心ではありません）':str(r.operator)+' · '+str(r.line)+'（路線別レコード）',xy:merc(p)}})}
// A 100 km cell index; long sections are indexed into all intersecting cells.
function indexRows(rows,cell=100000){const grid=new Map(),overflow=[];for(const r of rows){const b=r.b||[...r.xy,...r.xy],x0=Math.floor(b[0]/cell),x1=Math.floor(b[2]/cell),y0=Math.floor(b[1]/cell),y1=Math.floor(b[3]/cell);if((x1-x0+1)*(y1-y0+1)>256){overflow.push(r);continue}for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(r)}}return {grid,cell,rows,overflow}}
function visible(index,a,b){if(!index)return [];const {grid,cell,rows,overflow}=index,x0=Math.floor(a[0]/cell),x1=Math.floor(b[0]/cell),y0=Math.floor(a[1]/cell),y1=Math.floor(b[1]/cell);let candidates;if((x1-x0+1)*(y1-y0+1)>1500)candidates=rows;else{const s=new Set(overflow);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(const r of grid.get(key(x,y))||[])s.add(r);candidates=[...s]}return candidates.filter(r=>{const q=r.b||[...r.xy,...r.xy];return q[0]<=b[0]&&q[2]>=a[0]&&q[1]<=b[1]&&q[3]>=a[1]})}
function railRows(rows){if(!Array.isArray(rows)||rows.length>30000)throw Error('鉄道線形が不正');let size=0;return rows.map(r=>{if(!Array.isArray(r.coordinates)||r.coordinates.length<2||r.coordinates.length>50000||!r.coordinates.every(good)||!str(r.line))throw Error('鉄道線形が不正');size+=r.coordinates.length;if(size>1600000)throw Error('鉄道線形が大きすぎます');const xy=new Float64Array(r.coordinates.length*2),b=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<r.coordinates.length;i++){const [x,y]=merc(r.coordinates[i]);xy[i*2]=x;xy[i*2+1]=y;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}return {xy,b,line:str(r.line),operator:str(r.operator),type:r.type}})}
function allowed(nav){const c=nav.connection||nav.webkitConnection||nav.mozConnection;return nav.onLine!==false&&(!c?.type||['wifi','unknown','other'].includes(c.type))}
async function verify(k,buffer,subtle){const s=specs[k];if(buffer.byteLength>s.cap)throw Error('サイズ上限超過');const h=new TextEncoder().encode('blob '+buffer.byteLength+'\0'),a=new Uint8Array(h.length+buffer.byteLength);a.set(h);a.set(new Uint8Array(buffer),h.length);const hash=[...new Uint8Array(await subtle.digest('SHA-1',a))].map(n=>n.toString(16).padStart(2,'0')).join('');if(hash!==s.sha)throw Error('配布元ファイルの照合に失敗');const rows=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer));if(!Array.isArray(rows)||rows.length!==s.count)throw Error('収録件数が不正');return rows}
let stations=[],cities=[],rail=[],stationIndex,cityIndex,railIndex,db,hook,ready=new Set(),busy=false,controller,bundled=new Set();
function setRows(k,rows){if(k==='stations'){const next=pointRows(k,rows);stationNames=rankStations(next);stationIndex=indexRows(next);stations=next}else if(k==='cities'){const next=pointRows(k,rows);cityIndex=indexRows(next);cities=next}else {const next=railRows(rows);railIndex=indexRows(next,10000);rail=next}}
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

function stationLayout(v){
 if(!v.layers.rail||!v.layers.places||window.MAP_CARTOGRAPHY.isOverview(v)||stationScale(v.res)<RAIL_LABEL_SCALE.major)return [];
 const scale=stationScale(v.res),list=visible(stationIndex,v.a,v.b).filter(q=>stationVisible(q,v.res));
 list.sort((a,b)=>a.station.rank-b.station.rank||Number(b.station.shinkansen)-Number(a.station.shinkansen)||b.station.routes-a.station.routes||b.station.operators-a.station.operators||a.name.localeCompare(b.name,'ja')||a.p[0]-b.p[0]||a.p[1]-b.p[1]);
 const dots=new Set(),occupied=[],seen=new Map(),result=[],spacing=scale>=RAIL_LABEL_SCALE.minor?18:scale>=RAIL_LABEL_SCALE.local?32:scale>=RAIL_LABEL_SCALE.regional?52:82;
 for(const q of list){const [x,y]=v.screen(q.xy),k=stationKey(q.name),near=seen.get(k)||[],rank=q.station.rank;if(x<0||y<0||x>v.w||y>v.h||near.some(s=>stationDistance(s.p,q.p)<=.7))continue;
  const cell=Math.floor(x/spacing)+','+Math.floor(y/spacing);if(dots.has(cell))continue;
  const size=rank===0?12:rank===1?11:10,r=rank===0?3.5:rank===1?2.75:2.25,box=[x-r-2,y-20,x+Array.from(q.name).length*size+22,y+r+4];
  if(occupied.some(b=>box[0]<b[2]+5&&box[2]>b[0]-5&&box[1]<b[3]+4&&box[3]>b[1]-4))continue;
  dots.add(cell);occupied.push(box);near.push(q);seen.set(k,near);result.push({q,x,y,r,size,box});
  if(result.length>=Math.min(100,Math.max(12,Math.floor(v.w*v.h/3300))))break
 }return result
}
function reserveStationCells(v,occupied){const items=stationLayout(v);for(const {box} of items){for(let x=Math.floor(box[0]/110);x<=Math.floor(box[2]/110);x++)for(let y=Math.floor(box[1]/25);y<=Math.floor(box[3]/25);y++)occupied.add(x+':'+y)}return items}
function labels(ctx,v,raster,occupied=new Set(),prepared){if(raster||!v.layers.places||window.MAP_CARTOGRAPHY.isOverview(v))return;ctx.save();const items=prepared||reserveStationCells(v,occupied);
 for(const {q,x,y,r,size} of items){ctx.fillStyle='#245879';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();ctx.font=(q.station.rank===0?'bold ':'')+size+'px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#fffffff2';ctx.strokeText(q.name,x+r+4,y-5);ctx.fillText(q.name,x+r+4,y-5)}
 for(const q of visible(cityIndex,v.a,v.b).filter(q=>window.MAP_CARTOGRAPHY.cityAllowed(q.name,v.res))){const [x,y]=v.screen(q.xy),k=Math.floor(x/110)+':'+Math.floor(y/25);if(occupied.has(k))continue;occupied.add(k);ctx.fillStyle='#536457';ctx.beginPath();ctx.arc(x,y,2.5,0,2*Math.PI);ctx.fill();ctx.font='bold 12px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#fffffff2';ctx.strokeText(q.name,x+5,y-5);ctx.fillText(q.name,x+5,y-5)}ctx.restore()
}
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
const api={setup,draw,labels,rankStations,stationVisible,stationKind,showStationFeature,matchingStation,reserveStationCells,stationScale,labelScales:RAIL_LABEL_SCALE,points,within,railWithin,allowed,seedRows,pointRows,railRows,indexRows,visible,verify,specs,merc,inv,good};if(typeof window!=='undefined')window.OFFLINE_NATIONAL396=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
