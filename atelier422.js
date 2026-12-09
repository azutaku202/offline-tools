/* OFFLINE Atelier 4.2.7 — regional climate and optional live weather. */
(function(root){
'use strict';
const home=[
 ['map','地図','場所を探す・地図を保存','map'],
 ['measure','計測','速度・方位・高さ','measure'],
 ['tools','便利ツール','画像・QR・資料','tools'],
 ['games','ゲーム','遊ぶ・対戦する','games'],
 ['disaster','防災','避難・災害への備え','disaster'],
 ['settings','設定','音・表示・更新','settings']
];
const sceneFor=(h,mode='auto')=>mode!=='auto'&&['morning','day','evening','night'].includes(mode)?mode:h<6||h>=19?'night':h<10?'morning':h<16?'day':'evening';
const sceneModes=['auto','morning','day','evening','night'];
const sceneLabels={auto:'自動',morning:'朝',day:'昼',evening:'夕方',night:'夜'};
const nextScene=mode=>sceneModes[(sceneModes.indexOf(mode)+1)%sceneModes.length];
// Offline seasonal scenery is illustrative, not a weather observation.
const seasonFor=month=>month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
const REGIONS=Object.freeze({
 auto:['現在地（許可済みの場合）',null,null,'temperate'],
 hokkaido:['北海道・札幌',43.06,141.35,'snow'],
 tohoku:['東北・仙台',38.27,140.87,'cool'],
 hokuriku:['日本海側・新潟',37.92,139.04,'snow'],
 highland:['中部山地・長野',36.65,138.18,'cold'],
 kanto:['関東・東京',35.68,139.76,'temperate'],
 kansai:['関西・大阪',34.69,135.50,'temperate'],
 kyushu:['九州・福岡',33.59,130.40,'warm'],
 okinawa:['沖縄・那覇',26.21,127.68,'subtropical'],
 singapore:['熱帯・シンガポール',1.35,103.82,'tropical'],
 sydney:['南半球・シドニー',-33.87,151.21,'warm'],
 dubai:['乾燥地・ドバイ',25.20,55.27,'dry'],
 reykjavik:['寒冷地・レイキャビク',64.15,-21.94,'cold']
});
const regionOptions=Object.entries(REGIONS).map(([id,v])=>[id,v[0]]);
function coarsePoint(coords){
 if(!coords||!Number.isFinite(coords.latitude)||!Number.isFinite(coords.longitude)||Math.abs(coords.latitude)>90||Math.abs(coords.longitude)>180)return null;
 return {lat:Math.round(coords.latitude*4)/4,lon:Math.round(coords.longitude*4)/4,alt:Number.isFinite(coords.altitude)?Math.round(coords.altitude/100)*100:0};
}
// Representative regional scenery profiles (not an authoritative climate map).
const JP_ANCHORS=[
 [43.06,141.35,'snow'],[43.77,142.37,'snow'],[42.98,144.38,'cold'],[41.77,140.73,'snow'],
 [40.82,140.74,'snow'],[39.72,140.10,'snow'],[39.70,141.15,'cool'],[38.27,140.87,'cool'],[38.26,140.34,'snow'],[37.75,140.47,'cool'],
 [37.92,139.04,'snow'],[36.70,137.21,'snow'],[36.56,136.66,'snow'],[36.06,136.22,'snow'],[36.65,138.18,'cold'],[36.24,137.97,'cold'],
 [36.39,139.06,'temperate'],[36.56,139.88,'temperate'],[36.37,140.47,'temperate'],[35.68,139.76,'temperate'],[35.44,139.64,'temperate'],[35.66,138.57,'temperate'],
 [34.98,138.38,'warm'],[35.18,136.91,'temperate'],[35.02,135.76,'temperate'],[34.69,135.50,'temperate'],[34.23,135.17,'warm'],[34.69,135.19,'temperate'],
 [35.50,134.24,'snow'],[35.47,133.05,'cool'],[34.66,133.92,'temperate'],[34.40,132.46,'temperate'],[34.18,131.47,'warm'],[34.34,134.05,'warm'],[33.84,132.77,'warm'],[33.56,133.53,'warm'],
 [33.59,130.40,'warm'],[33.24,130.30,'warm'],[32.80,130.71,'warm'],[31.60,130.56,'warm'],[31.91,131.42,'warm'],[33.24,131.61,'warm'],[26.21,127.68,'subtropical'],[24.34,124.16,'subtropical'],[28.38,129.49,'subtropical']
];
function climateFor(p){
 if(!p)return 'temperate';
 const {lat,lon,alt=0}=p,a=Math.abs(lat);
 if(a>=66)return 'polar';if(alt>=1600)return 'cold';
 if(lat>=23&&lat<=46&&lon>=122&&lon<=146){
  let best=Infinity,climate=null;
  for(const [y,x,k] of JP_ANCHORS){const d=(lat-y)**2+((lon-x)*Math.cos(lat*Math.PI/180))**2;if(d<best){best=d;climate=k}}
  if(best<1.5**2)return alt>=900?'cold':climate;
 }
 if(Math.abs(lat-25.2)<2&&Math.abs(lon-55.27)<3)return 'dry';
 if(a>=56)return 'cold';if(a>=45)return 'cool';
 if(a<15)return 'tropical';if(a<29)return 'subtropical';if(a<35)return 'warm';return 'temperate';
}
function regionalSeason(month,p,climate){
 if(climate==='tropical'||climate==='dry'||climate==='subtropical')return 'summer';
 return seasonFor(p?.lat<0?(month+5)%12+1:month);
}
function regionPoint(id){const v=REGIONS[id];if(!v||v[1]===null)return null;return {lat:v[1],lon:v[2],alt:0,climate:v[3]}}
const WMO=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99]);
function weatherKind(code){
 if(!WMO.has(code))return 'unknown';if(code>=95)return 'storm';if([71,73,75,77,85,86].includes(code))return 'snow';
 if([45,48].includes(code))return 'fog';if(code>=51)return 'rain';if(code>=2)return 'cloudy';return 'clear';
}
function readWeather(json,now=Date.now()){
 const w=json?.current;if(!w||!WMO.has(w.weather_code)||!Number.isFinite(w.time)||Math.abs(w.time*1000-now)>2*3600000)return null;
 return {kind:weatherKind(w.weather_code),isDay:w.is_day===1?true:w.is_day===0?false:null,temp:Number.isFinite(w.temperature_2m)?w.temperature_2m:null,received:now};
}
const weatherCache=new Map(),weatherPending=new Map(),weatherAttempts=new Map();
function weatherKey(p){return p.lat+','+p.lon}
function cachedWeather(p,now=Date.now()){const v=p&&weatherCache.get(weatherKey(p));return v&&now>=v.received&&now-v.received<3600000?v:null}
async function getWeather(p,env=root,now=Date.now()){
 if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||env.navigator?.onLine===false||typeof env.fetch!=='function')return null;
 const key=weatherKey(p),cached=cachedWeather(p,now);if(cached)return cached;
 if(weatherPending.has(key))return weatherPending.get(key);
 if(now-(weatherAttempts.get(key)??-Infinity)<15*60000)return null;
 weatherAttempts.set(key,now);
 const run=Promise.resolve().then(async()=>{let timer;const ctrl=typeof AbortController==='function'?new AbortController():null;
  try{if(ctrl)timer=setTimeout(()=>ctrl.abort(),8000);
   const url=new URL('https://api.open-meteo.com/v1/forecast');url.search=new URLSearchParams({latitude:String(p.lat),longitude:String(p.lon),current:'weather_code,temperature_2m,is_day',timeformat:'unixtime',timezone:'auto',forecast_days:'1'});
   const response=await env.fetch(url.toString(),{signal:ctrl?.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)return null;const result=readWeather(await response.json(),Date.now());if(result)weatherCache.set(key,result);
   if(weatherCache.size>16)weatherCache.delete(weatherCache.keys().next().value);if(weatherAttempts.size>32)weatherAttempts.delete(weatherAttempts.keys().next().value);
   return result;
  }catch{return null}finally{clearTimeout(timer);weatherPending.delete(key)}
 });weatherPending.set(key,run);return run;
}
function locateGranted(env=root){
 const geo=env.navigator?.geolocation,permissions=env.navigator?.permissions;if(!geo||!permissions?.query)return Promise.resolve(null);
 return Promise.resolve().then(()=>permissions.query({name:'geolocation'})).then(p=>p.state==='granted'?new Promise(resolve=>geo.getCurrentPosition(x=>resolve(coarsePoint(x.coords)),()=>resolve(null),{enableHighAccuracy:false,maximumAge:900000,timeout:5000})):null).catch(()=>null);
}
function locateExplicit(env=root){const geo=env.navigator?.geolocation;if(!geo)return Promise.resolve(null);return new Promise(resolve=>geo.getCurrentPosition(x=>{const p=coarsePoint(x.coords);if(p&&env===root)explicitLocationSession=true;resolve(p)},()=>resolve(null),{enableHighAccuracy:false,maximumAge:900000,timeout:8000})).catch(()=>null)}

// Speed drives travel, gravity and acceleration drive bounded inertial parallax.
// Raw sensor readings are held only in memory, never persisted or sent.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function travelSample(p,previous=null,now=Date.now()){
 const v=p?.coords,t=p?.timestamp;
 if(!v||!Number.isFinite(t)||t>now+1000||now-t>12000||!Number.isFinite(v.accuracy)||v.accuracy<0||v.accuracy>100||!Number.isFinite(v.latitude)||!Number.isFinite(v.longitude)||Math.abs(v.latitude)>90||Math.abs(v.longitude)>180)return null;
 let speed=Number.isFinite(v.speed)&&v.speed>=0?v.speed:null,heading=Number.isFinite(v.heading)&&v.heading>=0&&v.heading<=360?v.heading%360:null;
 if(previous){
  const dt=(t-previous.time)/1000;if(dt>=1&&dt<=20){
   const rad=Math.PI/180,dy=(v.latitude-previous.lat)*rad,dx=((v.longitude-previous.lon+540)%360-180)*rad;
   const q=Math.sin(dy/2)**2+Math.cos(previous.lat*rad)*Math.cos(v.latitude*rad)*Math.sin(dx/2)**2,distance=12742000*Math.asin(Math.sqrt(clamp(q,0,1)));
   const moved=distance>Math.max(4,(v.accuracy+previous.accuracy)*.6);
   if(speed===null)speed=moved?distance/dt:0;
   if(heading===null&&moved)heading=(Math.atan2(Math.sin(dx)*Math.cos(v.latitude*rad),Math.cos(previous.lat*rad)*Math.sin(v.latitude*rad)-Math.sin(previous.lat*rad)*Math.cos(v.latitude*rad)*Math.cos(dx))/rad+360)%360;
  }
 }
 if(speed!==null&&speed>350)return null;
 return {lat:v.latitude,lon:v.longitude,accuracy:v.accuracy,time:t,speed:speed===null?null:speed<.65?0:speed,heading,altitude:Number.isFinite(v.altitude)?v.altitude:null,altitudeAccuracy:Number.isFinite(v.altitudeAccuracy)&&v.altitudeAccuracy>=0?v.altitudeAccuracy:null};
}
function travelRates(mps){const rate=Math.min(480,clamp(Number.isFinite(mps)?mps:0,0,350)*4.8);return [rate*.12,rate*.48,rate]}
function travelOffset(x,delta){return ((x+delta)%1520+1520)%1520}
function vector(v){return v&&['x','y','z'].every(k=>Number.isFinite(v[k]))?[v.x,v.y,v.z]:null}
function inertialSample(event,previous=null,angle=0){
 const total=vector(event?.accelerationIncludingGravity),linear=vector(event?.acceleration);
 if(!total&&!linear)return null;
 let g=total?(linear?total.map((x,i)=>x-linear[i]):previous?total.map((x,i)=>previous.gravity[i]*.92+x*.08):total.slice()):previous?.gravity||[0,0,9.81];
 if(Math.hypot(...g)>30)return null;
 const base=previous?.base||g.slice(),a=linear||total?.map((x,i)=>x-g[i])||[0,0,0];
 const rawX=(g[0]-base[0])*1.4+a[0]*.7,rawY=(g[1]-base[1])*1.05+a[1]*.55;
 const rad=(Number.isFinite(angle)?angle:0)*Math.PI/180;
 const dead=x=>Math.abs(x)<.18?0:x;return {gravity:g,base,x:dead(clamp(rawX*Math.cos(rad)+rawY*Math.sin(rad),-13,13)),y:dead(clamp(-rawX*Math.sin(rad)+rawY*Math.cos(rad),-9,9)),depth:clamp((g[2]-base[2])*.0025+a[2]*.0035,-.022,.022),force:Math.hypot(...(total||g)),linearMagnitude:linear?Math.hypot(...linear):null};
}
function wrapScenery(svg){
 for(const layer of ['far','town','near']){
  const start='<g class="at-'+layer+'-layer">',i=svg.indexOf(start);if(i<0)continue;
  let depth=1,end=i+start.length;const tags=/<\/?g\b[^>]*>/g;tags.lastIndex=end;let m;
  while(depth&&(m=tags.exec(svg))){if(m[0].startsWith('</'))depth--;else if(!m[0].endsWith('/>'))depth++;if(!depth){end=m.index;break}}
  if(depth)continue;
  const content=svg.slice(i+start.length,end),tile='at-travel-'+layer+'-tile';
  const repeated='<g class="at-travel-'+layer+'"><g id="'+tile+'">'+content+'</g><use href="#'+tile+'" transform="translate(1520 0) scale(-1 1)"/><use href="#'+tile+'" x="1520"/><use href="#'+tile+'" transform="scale(-1 1)"/></g>';
  svg=svg.slice(0,i+start.length)+repeated+svg.slice(end);
 }
 return svg;
}
let explicitLocationSession=false;
async function locationGranted(env=root){if(!env.navigator?.geolocation)return false;try{const status=await env.navigator?.permissions?.query({name:'geolocation'});if(status?.state==='denied'||status?.state==='prompt'){if(env===root)explicitLocationSession=false;return false}if(status?.state==='granted')return true}catch{}return env===root&&explicitLocationSession}
async function enableInertial(env=root){
 try{const motion=env.DeviceMotionEvent;if(!motion)return false;return typeof motion.requestPermission==='function'?(await motion.requestPermission())==='granted':true}catch{return false}
}

const skyPosition=(date,mode='auto')=>{
 const h=mode==='auto'?date.getHours()+date.getMinutes()/60:({morning:7.5,day:13,evening:17.5,night:23}[mode]??12);
 const night=h<6||h>=19;const progress=night?((h+5)%24)/11:Math.max(0,Math.min(1,(h-6)/13));
 const p=Math.max(0,Math.min(1,progress)),x=Math.round(135+p*490),y=Math.round(73-Math.sin(p*Math.PI)*37);
 return {x,y,night};
};
const clockText=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
function art(id){
 const pieces={
 map:'<ellipse cx="80" cy="89" rx="58" ry="7" fill="#624e39" opacity=".14"/><g transform="translate(16 18) rotate(-7 55 35)"><path d="M2 5 37 0 73 9 110 3v62l-37 8-36-8-35 6Z" fill="#ddd5b9" stroke="#9c9579" stroke-width="1.5"/><path d="M2 5 37 0 37 65 2 71Z" fill="#f8f3d9"/><path d="M37 0 73 9v64l-36-8Z" fill="#e4e8cf"/><path d="m73 9 37-6v62l-37 8Z" fill="#f6efd8"/><path d="m4 20 33-10 36 13 35-8v13L73 40 37 30 4 40Z" fill="#a9c7a3"/><path d="m3 48 34-14 36 13 36-12M17 4l9 26-8 33M84 8l-8 26 11 32" fill="none" stroke="#fffdf1" stroke-width="5"/><path d="M3 48 37 34 73 47 109 35" fill="none" stroke="#b0a38a" stroke-width="1"/><path d="M37 0v65m36-56v64" stroke="#a6ac8c" opacity=".55"/><path d="M71 21c-10 0-14 10 0 24 14-14 10-24 0-24" fill="#c26d56" stroke="#fff8eb" stroke-width="1.5"/><circle cx="71" cy="30" r="3.5" fill="#f9f0da"/></g><g transform="translate(113 61)"><circle r="24" fill="#826449"/><circle r="22" fill="url(#metal)"/><circle r="17" fill="#f4f1e5" stroke="#776f60"/><g class="at-map-needle"><path d="M0-13 4 2 0 0-4 2Z" fill="#b76048"/><path d="M0 13-4-2 0 0 4-2Z" fill="#6d8f86"/></g><circle r="2" fill="#5f6155"/></g>',
 measure:'<ellipse cx="80" cy="90" rx="49" ry="7" fill="#644b3b" opacity=".15"/><g transform="translate(80 48) rotate(-8)"><rect x="-10" y="-44" width="20" height="13" rx="5" fill="#ac9b7e" stroke="#82755d"/><circle cy="3" r="40" fill="#6d6657"/><circle r="39" fill="url(#metal)" stroke="#f9edcf" stroke-width="1.5"/><circle r="31" fill="#f6f2e6" stroke="#827d68" stroke-width="1.4"/>'+Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return '<path d="M'+(Math.sin(a)*24).toFixed(2)+' '+(Math.cos(a)*24).toFixed(2)+'L'+(Math.sin(a)*28).toFixed(2)+' '+(Math.cos(a)*28).toFixed(2)+'" stroke="#70776c" stroke-width="'+(i%6===0?1.6:.8)+'"/>'}).join('')+'<path d="M-21 8a23 23 0 1 1 42 0" stroke="#c7d9bf" stroke-width="4" fill="none"/><g class="at-gauge-needle"><path d="M0 0 12-19" stroke="#bf664c" stroke-width="3.5" stroke-linecap="round"/><path d="M0 0-4 7" stroke="#9c5441" stroke-width="3" stroke-linecap="round"/></g><circle r="4" fill="#7a8e79"/><path d="M-10 13h20" stroke="#c0bba9" stroke-width="1.4"/><path d="M-8 17h16" stroke="#9d9e8a" stroke-width="1.4"/></g><g transform="translate(104 76) rotate(9)"><rect width="44" height="12" rx="3" fill="#e6c783" stroke="#ae925a"/><path d="M6 1v6m6-6v4m6-4v6m6-6v4m6-4v6m6-6v4" stroke="#806b4a" stroke-width="1.2"/></g>',
 tools:'<ellipse cx="80" cy="89" rx="57" ry="7" fill="#644b3b" opacity=".15"/><g transform="translate(24 23)"><rect x="37" y="0" width="38" height="19" rx="7" fill="#b88b59" stroke="#856747" stroke-width="2"/><rect x="43" y="5" width="26" height="10" rx="3" fill="#f2dfba"/><rect x="0" y="22" width="112" height="50" rx="11" fill="#987448"/><rect x="0" y="18" width="112" height="51" rx="10" fill="url(#case)" stroke="#b18d59"/><path d="M1 38h110" stroke="#95764b" stroke-width="2"/><path d="M6 24h100" stroke="#ffe5b0" stroke-width="2" opacity=".7"/><g class="at-case-latch"><rect x="48" y="32" width="16" height="14" rx="3" fill="#f9e7b4" stroke="#a68953"/><path d="M55 37v4" stroke="#947344" stroke-width="1.4"/></g></g><g transform="translate(36 26) rotate(-16 40 0)"><path d="M0 0h46a11 11 0 0 1 19-9l-7 3v10l7 3a11 11 0 0 1-19-7" fill="#c5ceca" stroke="#81948f" stroke-width="1.5"/><path d="M6 0h33" stroke="#f6f4e6" stroke-width="3" stroke-linecap="round"/></g>',
 games:'<ellipse cx="80" cy="89" rx="56" ry="7" fill="#644b3b" opacity=".15"/><g transform="translate(19 25) rotate(3 61 32)"><path d="M30 3h62q15 0 20 16l11 35q4 19-8 21-9 1-19-14L86 48H36L25 61Q14 76 5 73-7 70 0 51L10 19Q16 3 30 3Z" fill="#787c83" stroke="#68717a"/><path d="M30 0h62q15 0 20 16l11 35q4 19-8 21-9 1-19-14L86 45H36L25 58Q14 73 5 70-7 67 0 48L10 16Q16 0 30 0Z" fill="url(#cream)" stroke="#b9b8ab" stroke-width="1.4"/><path d="M17 22h9v-9h9v9h9v9h-9v9h-9v-9h-9Z" fill="#5a6867"/><g class="at-pad-buttons"><circle cx="96" cy="15" r="5" fill="#d7ad75" stroke="#ac864f" stroke-width=".7"/><circle cx="85" cy="26" r="5" fill="#8db7a4" stroke="#739f8d" stroke-width=".7"/><circle cx="107" cy="26" r="5" fill="#cc887e" stroke="#aa675f" stroke-width=".7"/><circle cx="96" cy="37" r="5" fill="#91a7c4" stroke="#6e88a8" stroke-width=".7"/></g><circle cx="45" cy="47" r="9" fill="#7e8b88" stroke="#edebe3" stroke-width="2"/><circle cx="77" cy="47" r="9" fill="#7e8b88" stroke="#edebe3" stroke-width="2"/><path d="M52 17h7m7 0h7" stroke="#9b9f99" stroke-width="3" stroke-linecap="round"/><path d="M12 15q4-9 16-10h66" stroke="#fffef6" fill="none" stroke-width="2" opacity=".8"/></g>',
 disaster:'<ellipse cx="80" cy="89" rx="50" ry="7" fill="#644b3b" opacity=".13"/><g transform="translate(23 23)"><rect x="30" y="0" width="38" height="20" rx="7" fill="#ca8b79" stroke="#aa7061" stroke-width="2"/><rect x="35" y="6" width="28" height="8" rx="3" fill="#f5ddce"/><rect x="0" y="15" width="98" height="60" rx="14" fill="#9e6658"/><rect x="0" y="12" width="98" height="60" rx="14" fill="url(#red)" stroke="#b77967"/><rect x="5" y="17" width="88" height="50" rx="10" fill="none" stroke="#f8d7c9" stroke-dasharray="2 3" opacity=".7"/><path d="M6 29h86" stroke="#ac7064" stroke-width="2"/><rect x="26" y="38" width="46" height="19" rx="8" fill="#fceee0"/><path d="M49 42v11m-5.5-5.5h11" stroke="#b96454" stroke-width="3" stroke-linecap="round"/></g><g transform="translate(116 63) rotate(14)"><rect x="0" y="0" width="26" height="26" rx="5" fill="#dbe8e4" stroke="#8ca59e"/><path d="M3 5h20M3 21h20" stroke="#fff" opacity=".8"/><path d="M6 13h14" stroke="#8ba69c" stroke-width="2"/></g>',
 settings:'<ellipse cx="80" cy="89" rx="47" ry="7" fill="#644b3b" opacity=".13"/><g transform="translate(65 48) rotate(-12)">'+'<g class="at-cog-large">'+gear(35,18,'url(#metal)')+'</g>'+'</g><g transform="translate(111 65) rotate(15)">'+'<g class="at-cog-small">'+gear(24,11,'#c7d8cc')+'</g>'+'</g>'
 };
 const content=pieces[id]||pieces.tools;
 const svg='<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><linearGradient id="metal" x2=".8" y2="1"><stop stop-color="#fff6dc"/><stop offset=".5" stop-color="#c8c5af"/><stop offset="1" stop-color="#a49a80"/></linearGradient><linearGradient id="case" x2=".2" y2="1"><stop stop-color="#f1d6a1"/><stop offset="1" stop-color="#c69b61"/></linearGradient><linearGradient id="cream" x2=".2" y2="1"><stop stop-color="#fffef6"/><stop offset="1" stop-color="#deded3"/></linearGradient><linearGradient id="red" x2=".2" y2="1"><stop stop-color="#edac96"/><stop offset="1" stop-color="#ce8370"/></linearGradient></defs>'+content+'</svg>';return svg.replace(/id="(metal|case|cream|red)"/g,(_,v)=>'id="at-'+id+'-'+v+'"').replace(/url\(#(metal|case|cream|red)\)/g,(_,v)=>'url(#at-'+id+'-'+v+')');
}
function gear(r,hole,color){
 const points=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;const n=i%4===1||i%4===2?r:r*.82;return (Math.sin(a)*n).toFixed(2)+','+(Math.cos(a)*n).toFixed(2)}).join(' ');
 return '<polygon points="'+points+'" transform="translate(0 4)" fill="#8d9789"/><polygon points="'+points+'" fill="'+color+'" stroke="#a3ab9b" stroke-width="1.5"/><circle r="'+hole+'" fill="#a0ad9b"/><circle r="'+(hole-3)+'" fill="#f7f1df" stroke="#e1dbcb"/><circle r="'+(r*.68)+'" fill="none" stroke="#f6efda" stroke-opacity=".7"/>';
}
function seasonalArt(){
 const blossoms=Array.from({length:28},(_,i)=>{const x=15+(i*37)%105,y=12+(i*19)%91;return '<circle cx="'+x+'" cy="'+y+'" r="'+(2.1+i%3*.9)+'" opacity="'+(.58+i%3*.16)+'"/>'}).join('');
 const flakes=Array.from({length:21},(_,i)=>'<circle cx="'+(12+i*97%740)+'" cy="'+(19+i*31%175)+'" r="'+(i%4===0?1.5:.75)+'" opacity="'+(.28+i%4*.12)+'"/>').join('');
 return '<g class="at-season-spring" fill="#e9b9b9">'+blossoms+'</g><g class="at-season-winter" fill="#f8f7ed"><path d="M0 188Q65 169 115 187T238 200Q309 188 330 208H0Zm760-18Q696 163 654 190T519 208H760Z" opacity=".88"/><path d="M0 141Q80 105 180 136T360 123Q464 104 530 129T760 120v4Q465 109 530 135T360 129Q80 111 180 142Z" opacity=".6"/><g class="at-snowflakes">'+flakes+'</g></g>';
}
function weatherArt(){
 const drops=Array.from({length:42},(_,i)=>{const x=(i*97+11)%760,y=(i*37)%205;return '<path d="M'+x+' '+y+'l-6 13" opacity="'+(.32+(i%4)*.16)+'"/>'}).join('');
 const palms=[47,690,735].map((x,i)=>'<g transform="translate('+x+' '+(191-i*6)+') scale('+(1+i*.12)+')"><path d="M0 0Q-6-37 3-65" fill="none" stroke="#827b58" stroke-width="4"/><g transform="translate(3 -65)" fill="#57846c"><path d="M0 0Q-25-22-45 4Q-19-6 0 0ZM0 0Q-27-8-30 24Q-10 8 0 0ZM0 0Q16-29 37-10Q13-10 0 0ZM0 0Q35-9 44 20Q23 3 0 0ZM0 0Q4-32 18-33Q13-14 0 0Z"/></g></g>').join('');
 return '<g class="at-climate-palms">'+palms+'</g><g class="at-weather-fog" fill="#e5e9e7"><rect width="760" height="208" opacity=".45"/><path d="M0 107Q200 91 400 115T760 110v18Q500 143 300 126T0 128Z" opacity=".44"/></g><g class="at-weather-cloud" fill="#c2cbd0"><path d="M0 0h760v77Q655 93 572 70T382 79Q281 96 177 68T0 79Z" opacity=".82"/></g><g class="at-weather-rain" stroke="#b6d3e1" stroke-width="1.4" stroke-linecap="round">'+drops+'</g>';
}
function undergroundArt(){
 return '<defs><linearGradient id="atUnderWall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#17272a"/><stop offset=".31" stop-color="#58615e"/><stop offset=".76" stop-color="#424b49"/><stop offset="1" stop-color="#182326"/></linearGradient><linearGradient id="atUnderConcrete" x1="0" x2="0" y2="1"><stop stop-color="#3d4848"/><stop offset=".34" stop-color="#a3a39a"/><stop offset="1" stop-color="#555d58"/></linearGradient><radialGradient id="atUnderGlow"><stop stop-color="#ffe4ab" stop-opacity=".75"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient><pattern id="atUnderRailPattern" width="190" height="208" patternUnits="userSpaceOnUse"><path d="M13 0Q29 63 29 137V208H17V137Q16 64 0 0Z" fill="#232e30" opacity=".78"/><path d="M29 0Q43 63 43 137v71" fill="none" stroke="#8e9284" stroke-opacity=".36" stroke-width="3"/><path d="M0 52H190M0 66H190M0 147H190" stroke="#202d30" stroke-width="2"/><path d="M0 69H190" stroke="#c5a97b" opacity=".5" stroke-width="1.4"/><ellipse cx="104" cy="37" rx="72" ry="49" fill="url(#atUnderGlow)"/><rect x="77" y="23" width="54" height="6" rx="2.5" fill="#f9edc6"/><rect x="83" y="30" width="42" height="2" rx="1" fill="#cfaf75"/><rect x="91" y="100" width="24" height="26" rx="2" fill="#293c39"/><path d="M99 115h8" stroke="#8caf98" stroke-width="2"/></pattern><pattern id="atUnderRoadPattern" width="190" height="208" patternUnits="userSpaceOnUse"><path d="M0 34H190M0 143H190M0 155H190M0 0V160" stroke="#6b706c" stroke-width="2"/><rect x="25" y="19" width="74" height="7" rx="2" fill="#fff0c6"/><ellipse cx="62" cy="36" rx="61" ry="29" fill="url(#atUnderGlow)"/><path d="M0 158h190v9H0" fill="#b0ab91"/><path d="M24 188h85" stroke="#e9e6d2" stroke-width="4" stroke-linecap="round"/></pattern><pattern id="atUnderWalkPattern" width="190" height="208" patternUnits="userSpaceOnUse"><path d="M0 0V208M47 0V208M95 0V208M143 0V208M0 47H190M0 91H190M0 135H190M0 175H190" stroke="#657c76" stroke-width="1" opacity=".66"/><rect x="30" y="12" width="110" height="8" rx="2" fill="#fff4d7"/><path d="M0 130H190V139H0" fill="#64877c"/><path d="M0 171H190" stroke="#d3b976" stroke-width="4"/></pattern><pattern id="atUnderStationPattern" width="190" height="208" patternUnits="userSpaceOnUse"><rect x="12" y="10" width="18" height="157" rx="2" fill="#859891"/><rect x="17" y="82" width="13" height="20" fill="#c7d3c6"/><rect x="48" y="36" width="122" height="10" rx="3" fill="#fff6d8"/><path d="M61 142h82v9H61Z" fill="#7c917d"/><path d="M69 150v17m67-17v17" stroke="#485b53" stroke-width="4"/><rect x="69" y="64" width="88" height="13" rx="2" fill="#426b59"/><path d="M81 70h64" stroke="#bed5c5" stroke-width="2"/><path d="M0 176h190" stroke="#e5cd81" stroke-width="6" stroke-dasharray="4 4"/></pattern><pattern id="atUnderRoomPattern" width="380" height="208" patternUnits="userSpaceOnUse"><rect width="380" height="208" fill="#777f78"/><path d="M0 34H380M0 42H380M0 170H380M190 43v127" stroke="#535f5b" stroke-width="2"/><path d="M0 27H380" stroke="#424e4a" stroke-width="9"/><path d="M0 24H380" stroke="#9ca49a" stroke-width="2"/><ellipse cx="190" cy="52" rx="102" ry="72" fill="url(#atUnderGlow)" opacity=".65"/><rect x="139" y="36" width="102" height="8" rx="4" fill="#fff0ca"/><rect x="53" y="65" width="54" height="83" rx="3" fill="#44524e" stroke="#9ba398" stroke-width="2"/><rect x="98" y="105" width="3" height="12" rx="1" fill="#d8cdb1"/><path d="M260 77h85m-85 34h85m-85 34h85" stroke="#4d5d55" stroke-width="5"/><rect x="275" y="57" width="30" height="18" rx="2" fill="#b3a68b"/><rect x="316" y="89" width="22" height="21" rx="2" fill="#9fbaa6"/><rect y="171" width="380" height="37" fill="#4e5a56"/></pattern><pattern id="atUnderMallPattern" width="253.3333333333" height="208" patternUnits="userSpaceOnUse"><rect width="254" height="208" fill="#dad5c9"/><rect x="8" y="40" width="237" height="119" rx="3" fill="#6e8983"/><rect x="17" y="47" width="219" height="25" rx="2" fill="#dcc39a"/><path d="M73 77v77m55-77v77m55-77v77" stroke="#bfcebf" stroke-width="3"/><rect x="25" y="120" width="41" height="27" rx="2" fill="#d8b89a"/><rect x="137" y="108" width="39" height="39" rx="3" fill="#b9c9ae"/><rect x="188" y="98" width="31" height="49" rx="2" fill="#c9b19b"/><path d="M0 0h254v29H0Z" fill="#a9aaa0"/><rect x="73" y="11" width="108" height="6" rx="3" fill="#fff5dc"/><rect x="0" y="29" width="8" height="136" fill="#a4aaa0"/><rect y="165" width="254" height="43" fill="#a2aba1"/><path d="M0 181h254M0 197h254M50 165v43m80-43v43m80-43v43" stroke="#c2c8b9" stroke-width="1.2"/></pattern><pattern id="atUnderParkingPattern" width="380" height="208" patternUnits="userSpaceOnUse"><rect width="380" height="208" fill="#8a9691"/><rect y="0" width="380" height="40" fill="#596a65"/><rect x="120" y="18" width="140" height="7" rx="3" fill="#fff2d0"/><path d="M0 40h380M0 149h380" stroke="#52615d" stroke-width="3"/><rect x="15" y="42" width="31" height="136" fill="#b7b9ab"/><rect x="15" y="127" width="31" height="20" fill="#c6a96c"/><rect x="337" y="42" width="27" height="136" fill="#b7b9ab"/><rect x="337" y="127" width="27" height="20" fill="#c6a96c"/><rect y="165" width="380" height="43" fill="#4c5a58"/><path d="M59 169h272M102 169l-29 39m207-39 29 39" stroke="#e1d7b8" stroke-width="3"/><g transform="translate(87 102)"><ellipse cx="102" cy="57" rx="100" ry="8" fill="#364644" opacity=".5"/><path d="M7 31l16-9 23-21h92l28 22 24 8v20H7Z" fill="#879e99" stroke="#495d59" stroke-width="2"/><path d="M51 6h83l17 17H34Z" fill="#405b59"/><circle cx="38" cy="51" r="13" fill="#303f3f"/><circle cx="158" cy="51" r="13" fill="#303f3f"/><circle cx="38" cy="51" r="6" fill="#aab9b2"/><circle cx="158" cy="51" r="6" fill="#aab9b2"/><rect x="10" y="33" width="15" height="6" rx="2" fill="#e9bda3"/><rect x="173" y="33" width="14" height="6" rx="2" fill="#fff3ce"/></g></pattern></defs><g class="at-underground" aria-hidden="true"><rect width="760" height="208" fill="#253334"/><g class="at-under-rail"><rect width="760" height="208" fill="url(#atUnderWall)"/><rect width="760" height="208" fill="url(#atUnderRailPattern)"/><path d="M0 169H760V208H0Z" fill="#263436"/><path d="M0 184H760M0 199H760" stroke="#adb4a4" stroke-width="2.4" opacity=".76"/></g><g class="at-under-road"><rect width="760" height="170" fill="url(#atUnderConcrete)"/><rect y="169" width="760" height="39" fill="#414b4d"/><rect width="760" height="208" fill="url(#atUnderRoadPattern)"/></g><g class="at-under-walk"><rect width="760" height="208" fill="#bbc7ba"/><rect width="760" height="208" fill="url(#atUnderWalkPattern)"/><rect y="180" width="760" height="28" fill="#8d9e91"/></g><g class="at-under-station"><rect width="760" height="180" fill="#bfcabd"/><rect y="180" width="760" height="28" fill="#3a4849"/><rect width="760" height="208" fill="url(#atUnderStationPattern)"/></g><g class="at-under-room"><rect width="760" height="208" fill="url(#atUnderRoomPattern)"/></g><g class="at-under-mall"><rect width="760" height="208" fill="url(#atUnderMallPattern)"/></g><g class="at-under-parking"><rect width="760" height="208" fill="url(#atUnderParkingPattern)"/></g></g>';
}

function windowArt(){
 // Deterministic, layered landscape. No fetches, randomness, raster textures or canvas loop.
 const stars=Array.from({length:34},(_,i)=>'<circle cx="'+(12+(i*157)%735)+'" cy="'+(8+(i*41)%99)+'" r="'+(i%7===0?1.6:.8)+'" opacity="'+(.45+(i%4)*.16)+'"/>').join('');
 const trees=Array.from({length:30},(_,i)=>{const x=(i*83+19)%754,y=144+(i*11)%32,s=.35+(i%7)*.09;return '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M0 0v22" stroke="#5b6955" stroke-width="2"/><path class="at-tree at-tree-'+i%3+'" d="M0-26 -11 6 -5 4 -14 16 14 16 5 4 11 6Z" fill="'+['#638b72','#729b7d','#537962'][i%3]+'"/></g>'}).join('');
 const houses=Array.from({length:14},(_,i)=>{const x=92+i*41+(i%3)*5,y=119+(i*13)%20,w=14+(i%4)*3,h=12+(i%5)*2;return '<g transform="translate('+x+' '+y+')"><path d="M0 0h'+w+'v'+h+'H0Z" fill="'+['#e4d6bc','#f2e4ca','#d7cdb6','#e3c6aa'][i%4]+'" stroke="#a99b86" stroke-width=".5"/><path d="m-3 0 '+(w/2+3)+' -'+(7+i%4)+' '+(w/2+3)+' '+(7+i%4)+'Z" fill="'+['#a87860','#788985','#a89176'][i%3]+'"/><rect class="at-house-windows" x="3" y="4" width="3.8" height="4.7" rx=".6" fill="#9aa99c"/><rect class="at-house-windows" x="'+(w-7)+'" y="4" width="3.8" height="4.7" rx=".6" fill="#9aa99c"/><rect x="'+(w/2-2)+'" y="'+(h-6)+'" width="4" height="6" fill="#b29d86"/></g>'}).join('');
 return wrapScenery('<svg class="at-landscape" viewBox="0 0 760 208" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="atStudioSky" x2="0" y2="1"><stop stop-color="var(--at-sky-top)"/><stop offset="1" stop-color="var(--at-sky-bottom)"/></linearGradient><linearGradient id="atStudioFar" x2="0" y2="1"><stop stop-color="#c7d3c9"/><stop offset="1" stop-color="#91abac"/></linearGradient><linearGradient id="atStudioNear" x2="0" y2="1"><stop stop-color="#b9c9a6"/><stop offset="1" stop-color="#729a7a"/></linearGradient><linearGradient id="atStudioWater" x2=".6" y2="1"><stop stop-color="#c2dbd7"/><stop offset="1" stop-color="#7faeac"/></linearGradient><radialGradient id="atStudioGlow"><stop stop-color="#fff1c4" stop-opacity=".65"/><stop offset="1" stop-color="#fff1c4" stop-opacity="0"/></radialGradient></defs><rect width="760" height="208" fill="url(#atStudioSky)"/><g class="at-sky-layer"><g class="at-celestial" transform="translate(566 53)"><circle class="at-sun-halo" r="66" fill="url(#atStudioGlow)"/><circle class="at-sun" r="23"/><path class="at-moon" d="M8-22A23 23 0 1 0 17 16 20 20 0 0 1 8-22Z" fill="#f7f0ce"/></g><g class="at-stars" fill="#fff6dc">'+stars+'</g><g class="at-clouds" fill="#fff9ec" opacity=".72"><path d="M40 46q8-9 25-8 5-13 23-13 20 1 24 14 28-3 37 7 5 6-9 8H54Q33 53 40 46Z"/><path d="M284 33q10-7 25-6 9-15 28-13 12 2 20 12 23-1 31 7 6 6-10 7h-78q-21 0-16-7Z"/><path d="M644 74q5-8 17-9 8-13 24-11 13 1 17 12 28 0 29 7t-17 7h-55q-19-1-15-6Z"/></g><g class="at-birds" fill="none" stroke="#647b79" stroke-width="1.1" stroke-linecap="round"><path d="M180 37q4-5 8 0 4-5 8 0m10-7q3-4 7 0 4-4 7 0m-8 17q3-4 6 0 3-4 6 0"/></g></g><g class="at-far-layer"><path d="M0 115 48 83 83 97 145 46 188 83 222 62 260 96 315 53 364 80 423 44 471 92 533 65 587 101 646 56 700 85 760 62v146H0Z" fill="url(#atStudioFar)"/><path d="m105 79 40-33 28 24-29-8-9 9-11-1Zm285-10 33-25 25 25-24-9-7 5-9-4Z" fill="#e8e8db" opacity=".6"/><path d="M0 125Q86 92 160 120T315 114Q398 83 486 116T650 109Q708 87 760 100V208H0Z" fill="#9eb6a1"/><path d="M0 141Q80 105 180 136T360 123Q464 104 530 129T760 120V208H0Z" fill="url(#atStudioNear)"/></g><g class="at-town-layer">'+houses+'<path d="M0 166Q136 143 229 159T425 154Q565 141 760 157V208H0Z" fill="#88aa84"/><path d="M338 148Q291 166 395 178T304 208H456Q485 187 408 176T369 148Z" fill="url(#atStudioWater)"/><path class="at-river-glints" d="M359 157q28 8 55 12m-41 17 50 9m-83 6 40-2" stroke="#e2ebdf" stroke-width="1.3" stroke-linecap="round" opacity=".65"/><path d="M115 173Q211 156 318 181M427 179Q570 151 705 172" fill="none" stroke="#d7d4b4" stroke-width="3" opacity=".75"/>'+trees+'</g><g class="at-near-layer"><path d="M0 183Q64 161 113 183T238 196Q307 185 330 208H0Zm760-21Q696 155 654 182T519 208H760Z" fill="#77987b"/><g class="at-leaves"><path d="M-8 4Q51 25 91 119M10 22Q49 37 64 76M34 46 4 68" fill="none" stroke="#658363" stroke-width="3.1"/><ellipse cx="20" cy="28" rx="19" ry="8" transform="rotate(29 20 28)" fill="#7d9f74"/><ellipse cx="48" cy="46" rx="17" ry="8" transform="rotate(-31 48 46)" fill="#a8bd85"/><ellipse cx="60" cy="82" rx="20" ry="8" transform="rotate(36 60 82)" fill="#8eae7d"/><ellipse cx="79" cy="93" rx="16" ry="7" transform="rotate(-34 79 93)" fill="#adc395"/><ellipse cx="13" cy="61" rx="15" ry="7" transform="rotate(-24 13 61)" fill="#9bb482"/></g>'+seasonalArt()+'</g>'+weatherArt()+undergroundArt()+'</svg>')
}
function lampArt(){return '<svg viewBox="0 0 70 90" aria-hidden="true"><ellipse cx="35" cy="89" rx="27" ry="3" fill="#65513a" opacity=".32"/><rect class="at-lamp-foot" x="9" y="81" width="52" height="8" rx="3" fill="#ac9472"/><rect x="9" y="79" width="52" height="6" rx="3" fill="#e2cba2"/><path d="M35 81V27Q35 15 47 15" stroke="#a88b60" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M35 80V27Q35 15 47 15" stroke="#e4cda6" stroke-width="1.5" fill="none"/><path d="M47 11Q27 11 20 37h50Q66 11 47 11Z" fill="#e2c9a1" stroke="#b6a080" stroke-width="1.4"/><path d="M22 37h46" stroke="#fcf2d6" stroke-width="4" stroke-linecap="round"/><ellipse class="at-lamp-bulb" cx="45" cy="37" rx="19" ry="4" fill="#fff3c4"/></svg>'}
function plantArt(){return '<svg viewBox="0 0 84 100" aria-hidden="true"><ellipse cx="43" cy="94" rx="27" ry="4" fill="#67533c" opacity=".17"/><g class="at-plant-foliage"><path d="M42 72Q39 48 29 17M42 72Q50 39 63 12M42 71Q31 52 11 42M42 72Q58 56 73 42" fill="none" stroke="#608468" stroke-width="2.5" stroke-linecap="round"/><g fill="#92b08a" stroke="#6f946d" stroke-width=".6"><path d="M29 30Q6 26 13 10Q34 9 29 30Z"/><path d="M38 45Q15 44 20 31Q43 26 38 45Z"/><path d="M54 35Q50 12 69 8Q78 26 54 35Z"/><path d="M50 50Q75 32 80 46Q79 61 50 50Z"/><path d="M32 60Q8 61 5 42Q27 38 32 60Z"/></g><path d="M29 30 18 17M54 35 66 16M32 60 12 47" fill="none" stroke="#c6d4a5" stroke-width="1.1"/></g><path d="M20 71h44l-7 20q-16 7-30 0Z" fill="#c89473" stroke="#a97d62"/><path d="M19 69q24-7 46 0v7H19Z" fill="#e1b498" stroke="#b78970"/><path d="M28 79l4 10m8-10v12m8-12-1 11m8-11-3 10" stroke="#b38166" opacity=".5"/></svg>'}
function mount(host,api){
 const d=host.ownerDocument;const el=(tag,cls,t)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n};
 const button=(cls,label,fn)=>{const n=el('button',cls);n.type='button';n.setAttribute('aria-label',label);
 // Pointer state is only visual. Native click remains the sole activation path.
 const release=()=>{delete n.dataset.pressed};
 n.addEventListener('pointerdown',e=>{if(e.isPrimary===false||e.button!==0||api.reduced?.())return;n.dataset.pressed='true'});
 for(const event of ['pointerup','pointercancel','pointerleave','lostpointercapture','blur'])n.addEventListener(event,release);
 n.addEventListener('click',()=>{release();fn()});return n};
 let lamp=api.lamp!==false,locationPoint=regionPoint(api.region||'auto'),live=null,closed=false,paused=false,locating=false,fetching=false,nextLocate=0;
 const region=Object.hasOwn(REGIONS,api.region)?api.region:'auto',useWeather=api.weather===true;
 if(region==='auto'&&api.location&&Number.isFinite(api.location.at)&&Date.now()>=api.location.at&&Date.now()-api.location.at<86400000)locationPoint=coarsePoint({latitude:api.location.lat,longitude:api.location.lon,altitude:api.location.alt});
 const scene='auto';
 async function syncRegion(){
  if(closed||paused)return;
  if(region==='auto'&&!locating&&Date.now()>=nextLocate){locating=true;nextLocate=Date.now()+30*60000;try{const p=await locateGranted();if(!closed&&p){if(!locationPoint||weatherKey(locationPoint)!==weatherKey(p))live=null;locationPoint=p;api.setLocation?.({...p,at:Date.now()});tick()}}finally{locating=false}}
  if(closed||paused||!useWeather||!locationPoint||fetching)return;
  fetching=true;const selected=locationPoint;
  try{const result=await getWeather(selected);if(!closed&&locationPoint&&weatherKey(locationPoint)===weatherKey(selected)){live=result||cachedWeather(selected);tick()}}finally{fetching=false}
 }
 const wrap=el('div','at-root at-studio');wrap.dataset.lamp=lamp?'on':'off';wrap.dataset.scene=sceneFor(new Date().getHours(),scene);
 const top=el('header','at-brand'),brand=el('div','at-wordmark');brand.append(el('strong','','OFFLINE'));top.append(brand);const search=button('at-search','機能を検索',()=>api.search());search.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15 15 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>検索</span>';top.append(search);wrap.append(top);
 const alcove=el('div','at-alcove');const win=el('div','at-window');win.innerHTML=windowArt()+'<span class="at-window-cross"></span><span class="at-window-glass"></span>';const recess=el('div','at-window-recess');recess.append(win);alcove.append(recess);const curtains=el('div','at-curtains');curtains.setAttribute('aria-hidden','true');curtains.innerHTML='<span></span><span></span>';alcove.append(curtains);
 const sill=el('div','at-sill');const light=button('at-lamp','机の照明を切り替える',()=>{lamp=!lamp;wrap.dataset.lamp=lamp?'on':'off';light.setAttribute('aria-pressed',String(lamp));api.setLamp(lamp);api.sound?.(lamp?'toggleOn':'toggleOff')});light.setAttribute('aria-pressed',String(lamp));light.innerHTML=lampArt();
 const clock=button('at-clock','時計・日数計算',()=>api.launch('date',clock));const clockValue=el('span','at-clock-value',clockText(new Date()));clock.append(clockValue);const plant=el('span','at-plant');plant.setAttribute('aria-hidden','true');plant.innerHTML=plantArt();sill.append(light,plant,clock);alcove.append(sill);wrap.append(alcove);
 const desk=el('div','at-desk'),mat=el('div','at-desk-mat');const beam=el('span','at-light-beam');beam.setAttribute('aria-hidden','true');desk.append(beam);const grid=el('nav','at-grid'),utility=el('nav','at-utility');grid.setAttribute('aria-label','道具');utility.setAttribute('aria-label','防災と設定');
 for(const [id,label,desc,artId] of home){
  const b=button('at-tile',label,()=>api.launch(id,b));b.dataset.olId=id;b.dataset.olWhere='compact';b.dataset.atTile=id;if(id==='disaster')b.dataset.deskCategory='6';
  const obj=el('span','at-object');obj.innerHTML=art(artId);const shadow=el('span','at-contact-shadow');shadow.setAttribute('aria-hidden','true');obj.prepend(shadow);const name=el('span','at-tile-name',label);b.append(obj,name);(id==='disaster'||id==='settings'?utility:grid).append(b);
 }
 mat.append(grid);desk.append(mat,utility);wrap.append(desk);const edge=el('div','at-desk-edge');edge.setAttribute('aria-hidden','true');wrap.append(edge);
 // Coalesced pointer work; mouse only, no gyroscope permissions, no permanent RAF.
 let frame=0,point=null,travelFrame=0,watch=null,starting=false,watchEpoch=0,travelLast=null,targetSpeed=0,visualSpeed=0,lastFrame=0,lastSample=0,offsets=[0,0,0],sensor=null,sensorAt=0,sensorListening=false,tiltX=0,tiltY=0,depth=0,lastRegionUpdate=0;
 const contextApi=api.context||root.OfflineAtelierContext,contextTracker=api.environment!==false?contextApi?.createTracker?.():null;
 let contextBusy=false,contextQueued=null,lastContextQuery=0,contextEpoch=0;
 const resetTilt=()=>{if(frame&&root.cancelAnimationFrame)root.cancelAnimationFrame(frame);frame=0;point=null;wrap.style.removeProperty('--at-pan-x');wrap.style.removeProperty('--at-pan-y')};
 const paintTilt=()=>{frame=0;if(!point||api.reduced?.())return;const box=wrap.getBoundingClientRect();if(!box.width||!box.height)return;const x=(point.x-box.left)/box.width-.5,y=(point.y-box.top)/box.height-.5;wrap.style.setProperty('--at-pan-x',Math.max(-7,Math.min(7,x*14)).toFixed(1)+'px');wrap.style.setProperty('--at-pan-y',Math.max(-4,Math.min(4,y*8)).toFixed(1)+'px')};
 wrap.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||api.reduced?.()||e.buttons)return;point={x:e.clientX,y:e.clientY};if(!frame){if(root.requestAnimationFrame)frame=root.requestAnimationFrame(paintTilt);else paintTilt()}},{passive:true});
 wrap.addEventListener('pointerleave',resetTilt);wrap.addEventListener('pointercancel',resetTilt);

 const tracks=['far','town','near'].map(k=>win.querySelector('.at-travel-'+k));
 const tunnelPatterns=['Rail','Road','Walk','Station','Room','Mall','Parking'].map(k=>win.querySelector('#atUnder'+k+'Pattern'));
 const drawEnvironment=()=>{
  const e=contextTracker?.snapshot()||{mode:'surface',kind:'walk',station:false,held:false};
  if(wrap.dataset.environment!==e.mode)wrap.dataset.environment=e.mode;if(wrap.dataset.tunnelKind!==e.kind)wrap.dataset.tunnelKind=e.kind;const station=e.station?'yes':'no';if(wrap.dataset.undergroundStation!==station)wrap.dataset.undergroundStation=station;
  return e;
 };
 function requestContext(sample){
  if(!contextTracker||!contextApi?.lookup||!sensingActive())return;
  if(sample.accuracy>40)return;
  contextQueued=sample;
  if(contextBusy||Date.now()-lastContextQuery<2200)return;
  contextBusy=true;const epoch=contextEpoch,selected=contextQueued;contextQueued=null;lastContextQuery=Date.now();
  Promise.resolve().then(()=>contextApi.lookup(selected)).then(value=>{
   if(epoch!==contextEpoch||!sensingActive())return;
   contextTracker.observe(selected,value?.map,value?.hint);drawEnvironment();schedule();
  }).catch(()=>{}).finally(()=>{contextBusy=false;if(contextQueued&&sensingActive()&&Date.now()-lastContextQuery>=2200)requestContext(contextQueued)});
 }
 const drawTravel=()=>{
  for(let i=0;i<tracks.length;i++)tracks[i]?.setAttribute('transform','translate('+(-offsets[i]).toFixed(2)+' 0)');
  wrap.dataset.travel=visualSpeed>=.15?'moving':'still';for(const pattern of tunnelPatterns)if(pattern){const width=Number(pattern.getAttribute('width'))||190;pattern.setAttribute('patternTransform','translate('+(-(offsets[2]%width)).toFixed(2)+' 0)')}drawEnvironment();
  wrap.style.setProperty('--at-gravity-x',tiltX.toFixed(2)+'px');wrap.style.setProperty('--at-gravity-y',tiltY.toFixed(2)+'px');wrap.style.setProperty('--at-gravity-depth',depth.toFixed(4));
 };
 const sensingActive=()=>!closed&&!paused&&!d.hidden;
 const active=()=>sensingActive()&&!api.reduced?.();
 const schedule=()=>{if(!travelFrame&&active()&&root.requestAnimationFrame)travelFrame=root.requestAnimationFrame(animateTravel)};
 function animateTravel(stamp){
  travelFrame=0;if(!active()){lastFrame=0;return}
  const dt=lastFrame?Math.min(.1,Math.max(0,(stamp-lastFrame)/1000)):1/60;lastFrame=stamp;
  if(Date.now()-lastSample>10000)targetSpeed=api.travel===false?0:contextTracker?.snapshot()?.speed||0;
  const k=1-Math.exp(-dt*4);visualSpeed+=(targetSpeed-visualSpeed)*k;
  if(Math.abs(visualSpeed)<.035&&targetSpeed===0)visualSpeed=0;
  const rates=travelRates(visualSpeed);offsets=offsets.map((x,i)=>travelOffset(x,dt*rates[i]));
  const fresh=sensor&&Date.now()-sensorAt<800?sensor:null;
  tiltX+=((fresh?.x||0)-tiltX)*k;tiltY+=((fresh?.y||0)-tiltY)*k;depth+=((fresh?.depth||0)-depth)*k;if(!fresh&&Math.abs(depth)<.0001)depth=0;
  if(!fresh&&Math.abs(tiltX)<.03&&Math.abs(tiltY)<.03){tiltX=0;tiltY=0}
  drawTravel();
  if(visualSpeed||targetSpeed||Math.abs(tiltX-(fresh?.x||0))>.03||Math.abs(tiltY-(fresh?.y||0))>.03||fresh&&(Math.abs(tiltX)>.03||Math.abs(tiltY)>.03)||tiltX||tiltY||depth)schedule();else lastFrame=0;
 }
 const onMotion=e=>{if(!active())return;const now=Date.now();if(now-sensorAt<30)return;const next=inertialSample(e,sensor,root.screen?.orientation?.angle??root.orientation??0);if(next){sensor=next;sensorAt=now;contextTracker?.noteMotion?.(next.linearMagnitude,now);drawEnvironment();schedule()}};
 async function startSensors(){
  if(!sensingActive())return;
  if(active()&&api.inertial===true&&!sensorListening&&root.addEventListener){sensorListening=true;root.addEventListener('devicemotion',onMotion,{passive:true})}
  if((api.travel===false||api.reduced?.())&&!contextTracker||watch!==null||starting||!root.navigator?.geolocation?.watchPosition)return;
  starting=true;const epoch=watchEpoch;
  try{
   if(!await locationGranted()||epoch!==watchEpoch||!sensingActive())return;
   watch=root.navigator.geolocation.watchPosition(p=>{
    if(epoch!==watchEpoch||!sensingActive())return;const s=travelSample(p,travelLast);if(!s)return;
    if(travelLast&&s.time<=travelLast.time)return;
    travelLast=s;requestContext(s);if(s.speed!==null){targetSpeed=api.travel===false?0:s.speed;lastSample=s.time;schedule()}if(region==='auto'&&Date.now()-lastRegionUpdate>=5*60000){lastRegionUpdate=Date.now();const coarse=coarsePoint({latitude:s.lat,longitude:s.lon,altitude:p.coords.altitude});if(coarse){if(!locationPoint||weatherKey(coarse)!==weatherKey(locationPoint)){live=null;locationPoint=coarse;api.setLocation?.({...coarse,at:Date.now()});tick();void syncRegion().catch(()=>{})}}}
   },error=>{if(epoch===watchEpoch){if(error?.code===1){targetSpeed=0;contextEpoch++;contextQueued=null;contextTracker?.reset();drawEnvironment();explicitLocationSession=false;try{root.navigator.geolocation.clearWatch(watch)}catch{}watch=null}else if(contextTracker?.snapshot()?.mode!=='underground'){targetSpeed=0}schedule()}},{enableHighAccuracy:true,maximumAge:3000,timeout:15000});
  }catch{}finally{starting=false}
 }
 function stopSensors(){
  watchEpoch++;contextEpoch++;contextQueued=null;lastContextQuery=0;contextApi?.releaseLocal?.();if(watch!==null){try{root.navigator?.geolocation?.clearWatch(watch)}catch{}watch=null}
  if(sensorListening){root.removeEventListener?.('devicemotion',onMotion);sensorListening=false}
  if(travelFrame)root.cancelAnimationFrame?.(travelFrame);travelFrame=0;lastFrame=0;targetSpeed=0;visualSpeed=0;lastSample=0;travelLast=null;sensor=null;sensorAt=0;tiltX=0;tiltY=0;depth=0;drawTravel();
 }
 const tick=()=>{
  const now=new Date(),climate=locationPoint?.climate||climateFor(locationPoint),fresh=useWeather&&live&&now.getTime()>=live.received&&now.getTime()-live.received<3600000?live:null;
  let phase=sceneFor(now.getHours(),scene);if(fresh?.isDay===false)phase='night';else if(fresh?.isDay===true&&phase==='night')phase='day';
  const sky=skyPosition(now,phase===sceneFor(now.getHours())?'auto':phase);
  clockValue.textContent=clockText(now);wrap.dataset.scene=phase;wrap.dataset.climate=climate;wrap.dataset.season=regionalSeason(now.getMonth()+1,locationPoint,climate);wrap.dataset.weather=fresh?.kind||'unknown';wrap.dataset.weatherSource=fresh?'model':'seasonal';wrap.dataset.groundSnow=fresh?.kind==='snow'||(['snow','cold','polar'].includes(climate)&&wrap.dataset.season==='winter'&&(fresh?.temp==null||fresh.temp<5))?'yes':'no';
  wrap.dataset.motion=api.reduced?.()?'off':'on';drawEnvironment();win.querySelector('.at-celestial')?.setAttribute('transform','translate('+sky.x+' '+sky.y+')');
  if(api.reduced?.()){resetTilt();for(const b of wrap.querySelectorAll('button'))delete b.dataset.pressed}
 };
 const refresh=()=>{tick();if(api.reduced?.()){if(sensorListening){root.removeEventListener?.('devicemotion',onMotion);sensorListening=false}if(travelFrame)root.cancelAnimationFrame?.(travelFrame);travelFrame=0;lastFrame=0;targetSpeed=visualSpeed=tiltX=tiltY=depth=0;sensor=null;drawTravel()}void startSensors();void syncRegion().catch(()=>{})};
 const resume=()=>{paused=false;wrap.dataset.paused='false';refresh()};
 const suspend=()=>{paused=true;wrap.dataset.paused='true';stopSensors();resetTilt();for(const b of wrap.querySelectorAll('button'))delete b.dataset.pressed};
 tick();host.append(wrap);
 return {root:wrap,refresh,resume,suspend,cleanup:()=>{closed=true;suspend();contextTracker?.reset();wrap.remove()}};
}
const api={home,sceneFor,sceneModes,sceneLabels,nextScene,seasonFor,skyPosition,clockText,art,windowArt,plantArt,undergroundArt,mount,REGIONS,regionOptions,coarsePoint,climateFor,regionalSeason,regionPoint,weatherKind,readWeather,getWeather,locateGranted,locateExplicit,travelSample,travelRates,travelOffset,inertialSample,wrapScenery,enableInertial,locationGranted};
if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineAtelier=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
