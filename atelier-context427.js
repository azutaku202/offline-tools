/* Window environment evidence. All geographic matching is local.
 * MLIT N02 corridor hints: CC BY 4.0 (MAP-SOURCES-396.txt).
 * Saved vector maps: OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright
 * Never identify an underground location solely by a missing GPS fix, low altitude,
 * a subway route name, or a negative OSM stacking layer.
 */
(function(root){
'use strict';
const finite=Number.isFinite,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const valid=p=>p&&finite(p.lat)&&finite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&finite(p.accuracy)&&p.accuracy>=0&&p.accuracy<=40;
const delta=(a,b)=>{let d=(a-b+540)%360-180;return Math.abs(d)};
function xy(p,lon,lat){return [((lon-p.lon+540)%360-180)*111320*Math.cos(p.lat*Math.PI/180),(lat-p.lat)*110540]}
function distance(p,q){return Math.hypot(...xy(p,q.lon,q.lat))}
function segment(p,a,b){
 const x=xy(p,a[0],a[1]),y=xy(p,b[0],b[1]),dx=y[0]-x[0],dy=y[1]-x[1],n=dx*dx+dy*dy;
 if(n<.01)return null;const t=clamp(-(x[0]*dx+x[1]*dy)/n,0,1),d=Math.hypot(x[0]+dx*t,x[1]+dy*t);
 const bearing=(Math.atan2(dx,dy)*180/Math.PI+360)%360,angle=finite(p.heading)?Math.min(delta(p.heading,bearing),delta(p.heading,(bearing+180)%360)):null;
 return {distance:d,angle,bearing};
}
function tags(f){
 const p=f?.props||{},k=String(p.kind||p.class||p.railway||p.highway||''),d=String(p.kind_detail||p.subclass||'');
 const rail=p.rail===true||/^(rail|railway|subway|light_rail|narrow_gauge|tram|funicular|monorail)$/.test(k)||/^(rail|subway|light_rail|tram)$/.test(d);
 const walk=/^(footway|pedestrian|path|corridor|steps|sidewalk|crossing)$/.test(k)||/^(footway|pedestrian|path|corridor|steps|sidewalk|crossing)$/.test(d);
 const road=/^(highway|major_road|minor_road|motorway(?:_link)?|trunk(?:_link)?|primary(?:_link)?|secondary(?:_link)?|tertiary(?:_link)?|residential|service|unclassified|road|minor|major|living_street)$/.test(k);
 if(!rail&&!walk&&!road)return null;
 const yes=x=>x===true||x===1||x==='yes'||x==='true'||x==='1';
 const bridge=yes(p.is_bridge)||yes(p.bridge)||p.brunnel==='bridge'||f.layer==='bridges';
 const tunnel=yes(p.is_tunnel)||yes(p.tunnel)||p.tunnel==='building_passage'||p.brunnel==='tunnel'||p.location==='underground';
 // Covered walkways / building passages alone are not proof of being below ground.
 if(bridge&&tunnel||p.tunnel==='building_passage'&&p.location!=='underground')return null;
 return {kind:rail?'rail':walk?'walk':'road',level:tunnel?'tunnel':'surface'};
}
// Floor level is different from a map stacking layer. Only explicit underground
// facilities or entirely negative floor levels are used as local hints.
function facilityKind(f){
 const p=f?.props||{},k=String(p.kind||p.class||p.amenity||p.shop||p.building||'').toLowerCase(),d=String(p.kind_detail||p.subclass||p.indoor||'').toLowerCase();
 const levels=String(p.level??'').split(';').map(s=>s.trim());
 const below=levels.length>0&&levels.every(s=>s!==''&&Number.isFinite(Number(s))&&Number(s)<0);
 if(!(p.location==='underground'||p.parking==='underground'||p.building==='underground'||below))return null;
 if(p.parking==='underground'||p.amenity==='parking'||/^(parking|parking_garage|garage|garages)$/.test(k)||d==='parking')return 'parking';
 if(/^(mall|shopping_centre|shopping_center|marketplace|retail|supermarket|shop|department_store)$/.test(k)||p.shop||/^(mall|retail|shop)$/.test(d))return 'mall';
 if(/^(corridor|footway|pedestrian|path|steps)$/.test(k)||d==='corridor')return 'walk';
 if(/^(rail|subway|station|railway_station|subway_station|railway)$/.test(k)||p.railway)return null;
 return ['buildings','building','pois','indoor','landuse','landuse_polygons','landuse_labels','transportation','streets','roads','transit'].includes(f?.layer)?'room':null;
}
function facilityDistance(p,f,point){
 let best=Infinity,inside=false;
 for(const path of f.paths){
  if(!Array.isArray(path))continue;
  const vertices=path.filter(v=>Array.isArray(v)&&v.length>=2&&finite(v[0])&&finite(v[1])).map(v=>point(v,f.extent));
  if(!vertices.length)continue;
  if(f.type===1){for(const q of vertices)best=Math.min(best,distance(p,{lon:q[0],lat:q[1]}));continue}
  for(let i=1;i<vertices.length;i++){const q=segment(p,vertices[i-1],vertices[i]);if(q)best=Math.min(best,q.distance)}
  if(f.type===3&&vertices.length>=3){
   const a=vertices.map(q=>xy(p,q[0],q[1]));let ring=false;
   for(let i=0,j=a.length-1;i<a.length;j=i++){const [x1,y1]=a[i],[x2,y2]=a[j];if((y1>0)!==(y2>0)&&0<(x2-x1)*(-y1)/(y2-y1)+x1)ring=!ring}
   if(ring)inside=!inside;const q=segment(p,vertices.at(-1),vertices[0]);if(q)best=Math.min(best,q.distance)
  }
 }
 return inside?0:best;
}
function scanFeatures(p,features,z,x,y,result={tunnel:null,surface:null,station:null,facility:null}){
 if(!valid(p)||!Array.isArray(features)||!Number.isInteger(z)||z<13||z>24)return result;
 const n=2**z,point=(v,extent)=>[(x+v[0]/extent)/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(y+v[1]/extent)/n)))*180/Math.PI];
 const limit=Math.min(55,Math.max(14,p.accuracy+12));
 for(const f of features){
  if(!f||!finite(f.extent)||f.extent<1||!Array.isArray(f.paths))continue;
  const pr=f.props||{},type=String(pr.kind||pr.railway||'');
  const fk=facilityKind(f);if(fk&&[1,2,3].includes(f.type)){const d=facilityDistance(p,f,point);if(d<=Math.min(28,p.accuracy+10)&&(!result.facility||d<result.facility.distance))result.facility={kind:fk,distance:d}}
  if(f.type===1&&['pois','public_transport','transit'].includes(f.layer)&&(/^(station|subway_station|railway_station)$/.test(type)||pr.railway==='station')){
   for(const path of f.paths){if(!path?.[0])continue;const q=point(path[0],f.extent),d=distance(p,{lon:q[0],lat:q[1]});if(d<65&&(!result.station||d<result.station.distance))result.station={distance:d}}
  }
  if(f.type!==2||!['streets','bridges','roads','transportation','transit'].includes(f.layer))continue;
  const meta=tags(f);if(!meta)continue;
  if(p.speed>=3.5&&meta.kind==='walk')continue;
  for(const path of f.paths){if(!Array.isArray(path))continue;for(let i=1;i<path.length;i++){
   const a=point(path[i-1],f.extent),b=point(path[i],f.extent),m=segment(p,a,b);
   if(!m||!finite(m.distance)||m.distance>limit||m.angle!==null&&p.speed>=2&&m.angle>42)continue;
   const key=meta.level,score=m.distance+(m.angle??0)*.12;
   if(!result[key]||score<result[key].score)result[key]={...m,...meta,score};
  }}
 }
 return result;
}
// Compact polyline corridor index: never interprets a route name as a tunnel attribute.
function decodePolyline(s){
 if(typeof s!=='string'||s.length>60000)return [];
 let i=0,x=0,y=0,out=[];
 function val(){let u=0,f=1;for(let n=0;n<7&&i<s.length;n++){const c=s.charCodeAt(i++)-63;if(c<0||c>63)throw Error('invalid corridor');u+=(c&31)*f;if(c<32)return u%2?-(u+1)/2:u/2;f*=32}throw Error('invalid corridor')}
 try{while(i<s.length){x+=val();y+=val();if(Math.abs(x)>180e5||Math.abs(y)>90e5||out.length>10000)return [];out.push([x/1e5,y/1e5])}}catch{return []}
 return out;
}
function corridor(p,data){
 if(!valid(p)||!Array.isArray(data?.sections)||data.sections.length>10000)return null;
 const pad=Math.min(60,p.accuracy+20),lat=pad/110540*1e5,lon=pad/(111320*Math.max(.1,Math.cos(p.lat*Math.PI/180)))*1e5,x=p.lon*1e5,y=p.lat*1e5;
 let best=null;
 for(const s of data.sections){if(!Array.isArray(s)||s.length!==6||x<s[1]-lon||x>s[3]+lon||y<s[2]-lat||y>s[4]+lat)continue;
  const path=decodePolyline(s[5]);for(let i=1;i<path.length;i++){const m=segment(p,path[i-1],path[i]);if(!m||m.distance>pad||m.angle!==null&&p.speed>=2&&m.angle>38)continue;if(!best||m.distance<best.distance)best={...m,kind:'rail',source:'rail-corridor'}}
 }
 return best;
}
function altitude(p){return finite(p?.altitude)&&finite(p?.altitudeAccuracy)&&p.altitudeAccuracy>=0&&p.altitudeAccuracy<=7&&Math.abs(p.altitude)<30000}
function createTracker(){
 let mode='surface',kind='walk',station=false,last=0,confirmed=0,entered=0,count=0,exitCount=0,ref=null,lastCandidate=0,lastExit=0,knownSpeed=0,lastSpeed=0,entry=null,motionTimes=[],provisional=false,candidateKind=null;
 function reset(){mode='surface';kind='walk';station=false;last=confirmed=entered=count=exitCount=lastCandidate=lastExit=knownSpeed=lastSpeed=0;ref=null;entry=null;motionTimes=[];provisional=false;candidateKind=null}
 function noteMotion(magnitude,now=Date.now()){if(!finite(magnitude)||magnitude<.18||magnitude>7||!finite(now))return;motionTimes=motionTimes.filter(t=>now-t<8000&&t<=now);if(!motionTimes.length||now-motionTimes.at(-1)>400)motionTimes.push(now);if(motionTimes.length>12)motionTimes.shift()}
 function observe(p,match={},hint=null,now=Date.now()){
  if(!valid(p)||!finite(p.time)||p.time<=last||p.time>now+1000||now-p.time>15000)return snapshot(now);
  last=p.time;
  if(finite(p.speed)&&p.speed>=0&&p.speed<=350){knownSpeed=p.speed;lastSpeed=now}
  const tunnel=match?.tunnel,surface=match?.surface,facility=match?.facility,near=!!hint||!!tunnel||!!facility;
  const relative=ref&&altitude(p)&&now-ref.time<300000&&distance(p,ref)<850?ref.altitude-p.altitude:null;
  const descended=relative!==null&&relative>Math.max(9,ref.altitudeAccuracy+p.altitudeAccuracy+4);
  const climbed=relative!==null&&Math.abs(relative)<Math.max(5,p.altitudeAccuracy+ref.altitudeAccuracy);
  const motion=finite(p.speed)&&p.speed>=2.2&&finite(p.heading);
  const competing=!!(surface&&tunnel&&surface.distance<=tunnel.distance+Math.max(8,p.accuracy*.6));
  const tunnelMatch=!!(tunnel&&tunnel.distance<=Math.max(14,p.accuracy+8)&&(motion&&(!competing||descended)||descended));
  const hintMatch=!!(!tunnel&&hint&&descended&&motion&&p.speed>=3.5&&!surface);
  // Approximate indoor scenery: precise depth is not required. Repeated low-speed
  // fixes at a mapped underground facility, or a credible local descent, suffice.
  const slow=finite(p.speed)&&p.speed<2.2||p.speed===null;
  const facilityMatch=!!(facility&&p.accuracy<=25&&facility.distance<=Math.max(12,p.accuracy+4)&&slow);
  const walkingTunnel=!!(tunnel?.kind==='walk'&&p.accuracy<=20&&tunnel.distance<=Math.max(8,p.accuracy*.8)&&slow&&(!competing||descended));
  const indoorDescent=!!(slow&&ref&&altitude(p)&&distance(p,ref)<65&&relative!==null&&relative>Math.max(5,ref.altitudeAccuracy+p.altitudeAccuracy+2));
  const indoorMatch=facilityMatch||walkingTunnel||indoorDescent;
  const nextKind=tunnelMatch?tunnel.kind:hintMatch?'rail':facilityMatch?facility.kind:walkingTunnel?'walk':indoorDescent?(mode==='underground'&&['room','mall','parking','walk'].includes(kind)?kind:'room'):null;
  const positive=tunnelMatch||hintMatch||indoorMatch;entry=tunnelMatch&&motion&&p.speed>=4&&(!competing||descended)?{time:now,kind:tunnel.kind}:null;
  if(positive){
   if(!lastCandidate||p.time-lastCandidate>30000||candidateKind!==nextKind){count=0;lastCandidate=0;candidateKind=nextKind}
   if(!lastCandidate||p.time-lastCandidate>=1200){count++;lastCandidate=p.time}
   exitCount=0;
   if(count>=(hintMatch?3:2)){
    if(mode!=='underground')entered=now;
    mode='underground';provisional=false;kind=nextKind;confirmed=now;station=kind==='rail'&&!!match.station&&match.station.distance<45&&finite(p.speed)&&p.speed<2.2;
   }
  }else if(mode==='underground'){
   const surfaceClear=!!surface&&(!tunnel||surface.distance+Math.max(12,p.accuracy)<tunnel.distance);
   const indoor=['room','mall','parking','walk'].includes(kind),returned=indoor&&climbed&&!facilityMatch&&!walkingTunnel;
   // A slow or stationary fix in an underground station must not abruptly exit.
   if(tunnel&&kind==='rail'&&match.station&&match.station.distance<45&&p.speed!==null&&p.speed<2.2){station=true;confirmed=now;exitCount=0}
   else if(returned||surfaceClear&&(motion&&(climbed||!near)||indoor&&!facility&&!tunnel)){
    if(!lastExit||p.time-lastExit>=1200){exitCount++;lastExit=p.time}
    if(exitCount>=2){mode='surface';station=false;count=0;confirmed=0;entered=0;exitCount=0;ref=altitude(p)?{...p,time:now}:null}
   }else exitCount=0;
  }else{
   if(lastCandidate&&p.time-lastCandidate>30000||match?.surface&&!positive){count=0;lastCandidate=0;}
   // Relative altitude is established only on unambiguous surface approaches.
   if(!near&&altitude(p)&&(!ref||now-ref.time>180000||distance(p,ref)>500))ref={...p,time:now};
  }
  return snapshot(now);
 }
 function snapshot(now=Date.now()){
  if(mode==='surface'&&entry&&now-entry.time>=7000&&now-entry.time<=22000&&motionTimes.filter(t=>t>=entry.time&&now-t<8000).length>=2){mode='underground';kind=entry.kind;station=false;entered=confirmed=now;provisional=true;entry=null}
  if(mode==='underground'&&now-confirmed>(provisional?45000:['room','mall','parking','walk'].includes(kind)?900000:180000)){mode='surface';station=false;count=0;confirmed=0;entered=0;exitCount=0;ref=null}
  let speed=null;
  if(mode==='underground'&&lastSpeed&&now-lastSpeed>10000&&now-lastSpeed<60000&&!station)speed=knownSpeed*clamp(1-(now-lastSpeed-10000)/50000,0,1);
  return {mode,kind,station,held:mode==='underground'&&now-last>12000,provisional:mode==='underground'&&provisional,speed};
 }
 return {observe,snapshot,reset,noteMotion};
}
const pendingScripts=new Map();
function script(name,env=root){
 if(!env.document)return Promise.resolve(false);
 if(pendingScripts.has(name))return pendingScripts.get(name);
 const promise=new Promise(resolve=>{const e=env.document.createElement('script');e.src=name;e.async=false;let done=false;
  const finish=ok=>{if(done)return;done=true;clearTimeout(timer);if(!ok)e.remove();resolve(ok)};
  const timer=setTimeout(()=>finish(false),5000);e.onload=()=>finish(true);e.onerror=()=>finish(false);env.document.head.append(e)
 });pendingScripts.set(name,promise);promise.then(ok=>{if(!ok&&pendingScripts.get(name)===promise)pendingScripts.delete(name)});return promise;
}
let libs=null;
async function library(){
 if(root.OFFLINE_DETAIL393?.Archive&&root.OFFLINE_MAP_COMPRESSION&&root.OFFLINE_LARGE_ARCHIVE&&root.OFFLINE_MAP_PACKS)return true;
 if(!libs)libs=(async()=>{
  for(const [key,file] of [['pako','map-inflate393.js'],['OFFLINE_MAP394','map-quality394.js'],['OFFLINE_MAP_PACKS','map-pack-store.js'],['OFFLINE_TILE_SCHEMA','map-tile-schema.js'],['OFFLINE_LARGE_ARCHIVE','map-large-archive.js'],['OFFLINE_MAP_COMPRESSION','map-adaptive-storage.js'],['OFFLINE_DETAIL393','map-detail393.js']])if(!root[key]&&!await script(file))return false;
  return !!root.OFFLINE_DETAIL393?.Archive;
 })();
 const ok=await libs;if(!ok)libs=null;return ok;
}
const tileCache=new Map();let cachedNational=null,noNationalUntil=0;
function wantedTiles(h,p){
 if(!h||h.max<13)return [];
 const b=h.bounds;if(p.lon<b[0]||p.lon>b[2]||p.lat<b[1]||p.lat>b[3])return [];
 return root.OFFLINE_DETAIL393.tilesFor394(h,[p.lon,p.lat],Math.min(60,p.accuracy+20),Math.min(16,h.max)).slice(0,9);
}
function cachedTile(id,z,x,y){const item=tileCache.get(id+'/'+z+'/'+x+'/'+y);return item&&Date.now()-item.at<=60000?item:null}
async function readArchive(rec,p,result){
 const a=rec?.archive;if(!a)return;
 for(const [z,x,y] of wantedTiles(a.h,p)){
  const k=rec.id+'/'+z+'/'+x+'/'+y;
  let item=cachedTile(rec.id,z,x,y);if(!item){const features=await a.tile(z,x,y);item={features:features||[],at:Date.now()};tileCache.set(k,item);while(tileCache.size>12)tileCache.delete(tileCache.keys().next().value)}
  scanFeatures(p,item.features,z,x,y,result);
 }
}
function readCachedNational(p,result){
 const info=cachedNational;if(!info||Date.now()-info.at>60000)return false;
 const tiles=wantedTiles(info.h,p),items=tiles.map(([z,x,y])=>cachedTile(info.id,z,x,y));if(items.some(x=>!x))return false;
 for(let i=0;i<tiles.length;i++)scanFeatures(p,items[i].features,...tiles[i],result);
 return true;
}
function releaseLocal(){tileCache.clear();cachedNational=null;noNationalUntil=0}
async function savedMap(p){
 const result={tunnel:null,surface:null,station:null,facility:null};
 if(!valid(p)||!root.indexedDB||!await library())return result;
 const {Archive}=root.OFFLINE_DETAIL393,packApi=root.OFFLINE_MAP_PACKS;
 if(!readCachedNational(p,result)&&Date.now()>=noNationalUntil){
  let adapter=null,rec=null;
  try{
   adapter=root.OFFLINE_MAP_COMPRESSION.wrap(await packApi.idbAdapter('offline-national-archive-v1'),packApi);
   rec=await root.OFFLINE_LARGE_ARCHIVE.open({adapter,packApi,Archive});
   if(rec){await readArchive(rec,p,result);cachedNational={id:rec.id,h:rec.archive.h,at:Date.now()}}
   else noNationalUntil=Date.now()+30000;
  }catch{noNationalUntil=Date.now()+15000}finally{try{rec?.blob?.release?.();adapter?.close?.()}catch{}}
 }
 // The two existing bundled samples are also usable without a full map download.
 for(const [file,box] of [['map-pilot-tokyo.js',[139.789,35.705,139.797,35.711]],['map-pilot-kyoto.js',[135.758,35.001,135.766,35.007]]]){
  if(p.lon<box[0]||p.lon>box[2]||p.lat<box[1]||p.lat>box[3])continue;
  try{if(!root.OFFLINE_PILOT_DATA?.some(x=>x.id===(file.includes('tokyo')?'pilot-tokyo':'pilot-kyoto')))await script(file);
   const v=root.OFFLINE_PILOT_DATA?.find(x=>x.id===(file.includes('tokyo')?'pilot-tokyo':'pilot-kyoto'));if(!v||p.lon<v.bounds[0]||p.lon>v.bounds[2]||p.lat<v.bounds[1]||p.lat>v.bounds[3])continue;
   const blob=new Blob([Uint8Array.from(atob(v.base64),c=>c.charCodeAt(0))]);if(blob.size!==v.bytes||await packApi.digest(blob)!==v.sha256)continue;
   await readArchive({id:v.id+'-'+v.sha256,archive:await new Archive(blob).init()},p,result);
  }catch{}
 }
 return result;
}
async function lookup(p){
 if(!valid(p))return {map:{},hint:null};
 const [map,hint]=await Promise.all([savedMap(p).catch(()=>({})),(async()=>{
  if(!root.OfflineAtelierRailHints&&p.lat>=24&&p.lat<=46&&p.lon>=122&&p.lon<=146)await script('atelier-rail-hints427.js');
  return corridor(p,root.OfflineAtelierRailHints)
 })().catch(()=>null)]);
 return {map,hint};
}
const api={segment,tags,facilityKind,scanFeatures,decodePolyline,corridor,createTracker,lookup,savedMap,releaseLocal};
if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineAtelierContext=api;
})(typeof window!=='undefined'?window:globalThis);
