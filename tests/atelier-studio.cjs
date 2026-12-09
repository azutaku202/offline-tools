'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const at=require('../atelier422.js'),core=require('../home-launcher.js');
let doc;
class Node{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentElement=null;this.className='';this.textContent='';this.dataset={};this.attrs={};this.listeners={};this.style={props:{},setProperty:(k,v)=>{this.style.props[k]=v},removeProperty:k=>{delete this.style.props[k]}}}
 get ownerDocument(){return doc}
 append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n)}}
 prepend(...nodes){for(const n of nodes.reverse()){n.remove();n.parentElement=this;this.children.unshift(n)}}
 remove(){if(this.parentElement){const p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null}}
 setAttribute(k,v){this.attrs[k]=String(v)}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 fire(k,e={}){for(const f of this.listeners[k]||[])f(e)}
 click(){this.fire('click')}
 matches(q){if(q.startsWith('.'))return this.className.split(/\s+/).includes(q.slice(1));if(q.startsWith('[data-'))return Object.hasOwn(this.dataset,q.slice(6,-1).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()));return this.tagName===q.toUpperCase()}
 querySelectorAll(q){return this.children.flatMap(n=>[...(n.matches(q)?[n]:[]),...n.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 getBoundingClientRect(){return {left:0,top:0,width:390,height:844}}
}
doc={createElement:t=>new Node(t)};
function fixture(){const host=new Node('div'),launches=[],scenes=[],lamps=[],sounds=[];let search=0,reduced=false;const view=at.mount(host,{scene:'auto',lamp:true,launch:id=>launches.push(id),search:()=>search++,setLamp:x=>lamps.push(x),setScene:x=>scenes.push(x),sound:x=>sounds.push(x),reduced:()=>reduced});return {host,view,launches,scenes,lamps,sounds,q:s=>host.querySelector(s),searches:()=>search,reduce:()=>{reduced=true;view.refresh()}}}
test('six categories and four primary tools; no redundant descriptions',()=>{const f=fixture();assert.equal(f.q('.at-grid').children.length,4);assert.equal(f.q('.at-utility').children.length,2);assert.equal(f.host.querySelectorAll('[data-at-tile]').length,6);assert.equal(f.host.querySelectorAll('.at-tile-sub').length,0);assert.equal(f.q('.at-root').className,'at-root at-studio');assert.equal(f.host.querySelectorAll('.at-contact-shadow').length,6)});
test('each tool opens its original route once, including direct emergency',()=>{const f=fixture();for(const x of f.host.querySelectorAll('[data-at-tile]'))x.click();assert.deepEqual(f.launches,core.compactHome);assert.equal(f.host.querySelectorAll('[data-at-tile]').find(x=>x.dataset.atTile==='disaster').dataset.deskCategory,'6')});
test('clock and search are actual controls',()=>{const f=fixture();f.q('.at-clock').click();f.q('.at-search').click();assert.deepEqual(f.launches,['date']);assert.equal(f.searches(),1);assert.match(f.q('.at-clock-value').textContent,/^\d\d:\d\d$/)});
test('lamp remains selectable, clock shows digits only, scene has no switch or labels',()=>{const f=fixture();f.q('.at-lamp').click();assert.deepEqual(f.lamps,[false]);assert.equal(f.view.root.dataset.lamp,'off');assert.ok(!f.q('.at-scene-switch'));assert.ok(!f.q('.at-clock-label'));assert.equal(f.q('.at-lamp').textContent,'');assert.equal(f.q('.at-lamp').attrs['aria-pressed'],'false');assert.equal(core.normalize({atelierLamp:false,atelierScene:'night'}).atelierScene,'auto')});
test('scene boundaries and manual preference',()=>{for(const [h,v] of [[0,'night'],[5,'night'],[6,'morning'],[9,'morning'],[10,'day'],[15,'day'],[16,'evening'],[18,'evening'],[19,'night']])assert.equal(at.sceneFor(h),v);assert.equal(at.sceneFor(12,'night'),'night');assert.equal(at.sceneFor(8,'bad'),'morning')});
test('four layered scenery groups, unique gradient IDs, and articulated objects',()=>{const svg=at.windowArt();for(const k of ['at-sky-layer','at-far-layer','at-town-layer','at-near-layer','at-house-windows','at-stars'])assert.ok(svg.includes(k),k);const all=at.home.map(x=>at.art(x[3])).join('')+svg;const ids=[...all.matchAll(/id="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);for(const k of ['at-map-needle','at-gauge-needle','at-case-latch','at-pad-buttons','at-cog-large','at-cog-small'])assert.ok(all.includes(k),k);assert.ok(!/<image\b|<foreignObject\b|<script\b/i.test(all))});
test('pointer parallax is bounded, ignores touch and resets',()=>{const f=fixture();f.view.root.fire('pointermove',{pointerType:'touch',buttons:0,clientX:390,clientY:844});assert.equal(f.view.root.style.props['--at-pan-x'],undefined);f.view.root.fire('pointermove',{pointerType:'mouse',buttons:0,clientX:900,clientY:900});assert.equal(f.view.root.style.props['--at-pan-x'],'7.0px');assert.equal(f.view.root.style.props['--at-pan-y'],'4.0px');f.view.root.fire('pointerleave');assert.equal(f.view.root.style.props['--at-pan-x'],undefined)});
test('reduced motion and cleanup',()=>{const f=fixture();f.reduce();assert.equal(f.view.root.dataset.motion,'off');f.view.root.fire('pointermove',{pointerType:'mouse',buttons:0,clientX:390,clientY:844});assert.equal(f.view.root.style.props['--at-pan-x'],undefined);f.view.cleanup();assert.equal(f.host.children.length,0)});
test('existing layout preferences and search stay compatible',()=>{const s=core.normalize({atelier422:true,layout:'full',favorites:['star'],atelierScene:'evening'});assert.equal(s.layout,'full');assert.equal(s.atelierScene,'auto');assert.ok(s.favorites.includes('star'));assert.ok(core.results('ＱＲ',core.C).includes('qr'));assert.ok(core.results('テトリス',core.C).includes('fall'))});
test('national atlas progress stays above map and original single download button retained',()=>{const html=fs.readFileSync(path.join(__dirname,'../map39.html'),'utf8');assert.ok(html.indexOf('id="nationalArchiveProgress"')<html.indexOf('id="map"'));assert.equal((html.match(/id="nationalArchiveSaveTop"/g)||[]).length,1)});

test('calendar seasons and deterministic sky progression',()=>{
 assert.deepEqual([1,3,5,6,8,9,11,12].map(at.seasonFor),['winter','spring','spring','summer','summer','autumn','autumn','winter']);
 const early=at.skyPosition(new Date(2026,11,9,7,0)),late=at.skyPosition(new Date(2026,11,9,17,0));
 assert.ok(!early.night&&!late.night&&early.x<late.x);
 assert.equal(at.skyPosition(new Date(2026,11,9,2,0)).night,true);
 for(const mode of at.sceneModes){const p=at.skyPosition(new Date(2026,11,9,12,30),mode);assert.ok(p.x>=135&&p.x<=625&&p.y>=36&&p.y<=73)}
 assert.equal(at.skyPosition(new Date(2026,11,9,12,0),'night').night,true);
 for(const key of ['at-celestial','at-moon','at-season-spring','at-season-winter','at-birds','at-river-glints'])assert.ok(at.windowArt().includes(key),key);
});
test('press feedback never activates a route before native click',()=>{
 const f=fixture(),b=f.q('.at-grid').children[0];b.fire('pointerdown',{isPrimary:true,button:0});assert.equal(b.dataset.pressed,'true');assert.deepEqual(f.launches,[]);
 b.fire('pointercancel');assert.equal(b.dataset.pressed,undefined);assert.deepEqual(f.launches,[]);
 b.fire('pointerdown',{isPrimary:true,button:0});b.click();assert.equal(b.dataset.pressed,undefined);assert.deepEqual(f.launches,['map']);
 b.fire('pointerdown',{isPrimary:true,button:2});assert.equal(b.dataset.pressed,undefined);
});
test('suspended studio clears pointer state and resumes with current calendar',()=>{
 const f=fixture(),b=f.q('.at-grid').children[0];b.fire('pointerdown',{isPrimary:true,button:0});f.view.suspend();assert.equal(f.view.root.dataset.paused,'true');assert.equal(b.dataset.pressed,undefined);
 f.view.resume();assert.equal(f.view.root.dataset.paused,'false');assert.equal(f.view.root.dataset.season,at.seasonFor(new Date().getMonth()+1));
 f.reduce();b.fire('pointerdown',{isPrimary:true,button:0});assert.equal(b.dataset.pressed,undefined);
});

test('regional climate and reversed southern seasons',()=>{
 assert.equal(at.climateFor({lat:43,lon:141.25}),'snow');assert.equal(at.climateFor({lat:35.75,lon:139.75}),'temperate');assert.equal(at.climateFor({lat:35,lon:135.75}),'temperate');assert.equal(at.climateFor({lat:26.25,lon:127.75}),'subtropical');
 assert.equal(at.regionalSeason(12,at.regionPoint('okinawa'),'subtropical'),'summer');assert.equal(at.regionalSeason(12,at.regionPoint('hokkaido'),'snow'),'winter');assert.equal(at.regionalSeason(12,at.regionPoint('sydney'),'warm'),'summer');assert.equal(at.regionalSeason(7,at.regionPoint('sydney'),'warm'),'winter');
 assert.equal(at.regionPoint('auto'),null);assert.equal(at.regionPoint('invalid'),null);assert.equal(at.coarsePoint({latitude:35.681,longitude:139.767,altitude:83}).lat,35.75);assert.equal(at.coarsePoint({latitude:91,longitude:0}),null);
});
test('WMO weather types and stale or invalid model data',()=>{
 for(const [code,kind] of [[0,'clear'],[2,'cloudy'],[45,'fog'],[51,'rain'],[65,'rain'],[71,'snow'],[85,'snow'],[95,'storm'],[99,'storm'],[999,'unknown'],[null,'unknown']])assert.equal(at.weatherKind(code),kind);
 const now=Date.now(),current={weather_code:73,temperature_2m:-3,is_day:0,time:Math.floor(now/1000)};
 assert.equal(at.readWeather({current},now).kind,'snow');assert.equal(at.readWeather({current},now).isDay,false);assert.equal(at.readWeather({current:{...current,time:current.time-10800}},now),null);assert.equal(at.readWeather({current:{...current,weather_code:999}},now),null);
 for(const k of ['at-weather-rain','at-weather-cloud','at-weather-fog','at-climate-palms'])assert.ok(at.windowArt().includes(k));
});
test('weather fetch only when connected; deduplication, cache and failed request cooldown',async()=>{
 const p={lat:1.25,lon:103.75},now=Date.now();let calls=0;const env={navigator:{onLine:true},fetch:async(u,opts)=>{calls++;const q=new URL(u);assert.equal(q.hostname,'api.open-meteo.com');assert.equal(q.searchParams.get('latitude'),'1.25');assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>({current:{weather_code:61,temperature_2m:28,is_day:1,time:Math.floor(Date.now()/1000)}})}}};
 assert.equal(await at.getWeather(p,{...env,navigator:{onLine:false}}),null);assert.equal(calls,0);
 const v=await Promise.all([at.getWeather(p,env,now),at.getWeather(p,env,now)]);assert.equal(v[0].kind,'rain');assert.equal(v[1].kind,'rain');assert.equal(calls,1);assert.equal((await at.getWeather(p,env,Date.now())).kind,'rain');assert.equal(calls,1);
 const bad={lat:10,lon:10};let failures=0;const failed={navigator:{onLine:true},fetch:async()=>{failures++;throw Error('network')}};
 assert.equal(await at.getWeather(bad,failed,now),null);assert.equal(await at.getWeather(bad,failed,now+30000),null);assert.equal(failures,1);
});
test('location is not requested until browser permission is granted',async()=>{
 let requests=0;const env={navigator:{permissions:{query:async()=>({state:'prompt'})},geolocation:{getCurrentPosition:ok=>{requests++;ok({coords:{latitude:35.681,longitude:139.767,altitude:null}})}}}};
 assert.equal(await at.locateGranted(env),null);assert.equal(requests,0);env.navigator.permissions.query=async()=>({state:'granted'});assert.deepEqual(await at.locateGranted(env),{lat:35.75,lon:139.75,alt:0});assert.equal(requests,1);
 const st=core.normalize({atelierRegion:'sydney',atelierWeather:true,atelierLocation:{lat:-33.87,lon:151.21,alt:20,at:Date.now()}});
 assert.equal(st.atelierRegion,'sydney');assert.equal(st.atelierWeather,true);assert.equal(st.atelierLocation.lat,-33.75);assert.equal(core.normalize({atelierRegion:'bad'}).atelierRegion,'auto');assert.equal(core.normalize({}).atelierWeather,false);
});

test('GPS speed and relative movement reject stale and inaccurate fixes',()=>{
 const now=Date.now(),sample=(speed,lat=35.75,time=now,accuracy=5)=>({timestamp:time,coords:{latitude:lat,longitude:139.75,accuracy,speed}});
 const prev=at.travelSample(sample(null,35.75,now-5000),null,now);assert.equal(prev.speed,null);
 assert.equal(at.travelSample(sample(22),prev,now).speed,22);assert.equal(at.travelSample(sample(.4),prev,now).speed,0);
 assert.equal(at.travelSample(sample(20,35.75,now-20000),prev,now),null);
 assert.equal(at.travelSample(sample(20,35.75,now,200),prev,now),null);
 assert.equal(at.travelSample(sample(null,35.75),prev,now).speed,0);
 assert.ok(at.travelSample(sample(null,35.751),prev,now).speed>15);
 const rates=at.travelRates(30);assert.ok(rates[0]<rates[1]&&rates[1]<rates[2]);assert.deepEqual(at.travelRates(0),[0,0,0]);assert.equal(at.travelOffset(1518,5),3);
 for(const k of ['far','town','near'])assert.ok(at.windowArt().includes('id="at-travel-'+k+'-tile"'));
});
test('gravity contributes tilt and depth without permanent movement from 1 g',()=>{
 const make=(x,y,z,ax=0,ay=0,az=0)=>({accelerationIncludingGravity:{x,y,z},acceleration:{x:ax,y:ay,z:az}});
 const base=at.inertialSample(make(0,0,9.81));assert.equal(base.x,0);assert.equal(base.y,0);assert.equal(base.depth,0);
 const tilt=at.inertialSample(make(5,0,8.4),base);assert.ok(tilt.x>0);assert.ok(tilt.depth<0);
 const brake=at.inertialSample(make(-3,0,9.81,-3,0,0),base);assert.ok(brake.x<0);
 const vertical=at.inertialSample(make(0,0,12.81,0,0,3),base);assert.ok(vertical.depth>0);
 const flat=at.inertialSample(make(0,0,9.81),base);assert.equal(flat.x,0);assert.equal(flat.depth,0);
 assert.ok(Math.abs(at.inertialSample(make(100,0,9.81,100,0,0),base).x)<=13);
 assert.equal(at.inertialSample({accelerationIncludingGravity:{x:null,y:null,z:null}}),null);
 assert.equal(core.normalize({}).atelierTravel,true);assert.equal(core.normalize({}).atelierInertial,false);
});
test('motion permission is requested only by explicit control',async()=>{
 assert.equal(await at.enableInertial({}),false);
 assert.equal(await at.enableInertial({DeviceMotionEvent:{requestPermission:async()=> 'denied'}}),false);
 assert.equal(await at.enableInertial({DeviceMotionEvent:{requestPermission:async()=> 'granted'}}),true);
});

const sceneContext=require('../atelier-context427.js'),railHints=require('../atelier-rail-hints427.js');
test('derived national corridor hints retain source, geometry and scope',()=>{
 assert.equal(railHints.routes.length,53);assert.equal(railHints.sections.length,1627);assert.match(railHints.source,/CC BY 4.0/);assert.match(railHints.source,/No tunnel/);
 for(const s of railHints.sections){const p=sceneContext.decodePolyline(s[5]);assert.ok(p.length>=2);assert.ok(p.every(q=>q[0]>=122&&q[0]<=154&&q[1]>=20&&q[1]<=46))}
 const q=sceneContext.decodePolyline(railHints.sections[0][5]),a=q[0],b=q[1];assert.ok(sceneContext.corridor({lat:(a[1]+b[1])/2,lon:(a[0]+b[0])/2,accuracy:8,speed:0,heading:null},railHints));
 assert.equal(sceneContext.corridor({lat:0,lon:0,accuracy:8,speed:3},railHints),null);
});
test('only explicit underground transport tags qualify, not subway name or layer alone',()=>{
 const f=props=>({layer:'streets',props});
 assert.deepEqual(sceneContext.tags(f({kind:'subway',is_tunnel:true})),{kind:'rail',level:'tunnel'});
 assert.deepEqual(sceneContext.tags(f({kind:'rail',layer:-1})),{kind:'rail',level:'surface'});
 assert.deepEqual(sceneContext.tags(f({kind:'subway',is_bridge:true})),{kind:'rail',level:'surface'});
 assert.deepEqual(sceneContext.tags(f({kind:'road',brunnel:'tunnel'})),{kind:'road',level:'tunnel'});
 assert.deepEqual(sceneContext.tags(f({kind:'footway',location:'underground'})),{kind:'walk',level:'tunnel'});
 assert.equal(sceneContext.tags(f({kind:'footway',tunnel:'building_passage'})),null);
 assert.equal(sceneContext.tags(f({kind:'road',is_tunnel:true,is_bridge:true})),null);
});
test('local MVT line geometry matches a nearby tunnel and rejects perpendicular travel',()=>{
 const z=16,n=2**z,x=58000,y=25800,extent=4096,cx=2100,cy=2100;
 const ll=(a,b)=>({lon:(x+a/extent)/n*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*(y+b/extent)/n)))*180/Math.PI});
 const p={...ll(cx,cy),accuracy:7,speed:12,heading:90};
 const f={layer:'streets',type:2,extent,paths:[[[cx-500,cy],[cx+500,cy]]],props:{kind:'rail',is_tunnel:true}};
 const m=sceneContext.scanFeatures(p,[f],z,x,y);
 assert.ok(m.tunnel.distance<.01);assert.equal(m.tunnel.kind,'rail');
 assert.equal(sceneContext.scanFeatures({...p,heading:0},[f],z,x,y).tunnel,null);
 const overlap={...f,props:{kind:'road',is_tunnel:false}};
 assert.ok(sceneContext.scanFeatures(p,[f,overlap],z,x,y).surface.distance<.01);
});
test('missing GPS or a nearby metro corridor alone cannot trigger underground',()=>{
 const t=sceneContext.createTracker(),base=1700000000000;
 const p=time=>({lat:35.7,lon:139.7,accuracy:9,heading:90,speed:18,altitude:null,altitudeAccuracy:null,time});
 const hint={distance:2,kind:'rail'};
 assert.equal(t.observe(p(base),{},hint,base).mode,'surface');assert.equal(t.observe(p(base+3000),{},hint,base+3000).mode,'surface');
 t.noteMotion(1,base+6000);t.noteMotion(1,base+7000);
 assert.equal(t.snapshot(base+18000).mode,'surface');
 assert.equal(t.observe({...p(base+20000),accuracy:100},{tunnel:{distance:0,kind:'rail'}},null,base+20000).mode,'surface');
});
test('two reliable tunnel matches hold scenery through a GPS gap and return on surface evidence',()=>{
 const t=sceneContext.createTracker(),base=1700000000000,p=(dt,extra={})=>({lat:35.7,lon:139.7,accuracy:8,heading:90,speed:15,altitude:null,altitudeAccuracy:null,time:base+dt,...extra}),tunnel={distance:2,kind:'rail'};
 assert.equal(t.observe(p(0),{tunnel},null,base).mode,'surface');
 assert.equal(t.observe(p(3000),{tunnel},null,base+3000).mode,'underground');
 const hold=t.snapshot(base+19000);assert.equal(hold.mode,'underground');assert.ok(hold.held&&hold.speed>0&&hold.speed<15);
 assert.equal(t.observe(p(22000,{speed:0,heading:null}),{tunnel,station:{distance:15}},null,base+22000).station,true);
 assert.equal(t.observe(p(25000),{surface:{distance:1,kind:'rail'}},null,base+25000).mode,'underground');
 assert.equal(t.observe(p(28000),{surface:{distance:1,kind:'rail'}},null,base+28000).mode,'surface');
});
test('conflicting surface line needs reliable relative descent, not sea level',()=>{
 const t=sceneContext.createTracker(),base=1700000000000,p=(dt,altitude)=>({lat:35.7,lon:139.7,accuracy:6,heading:90,speed:8,altitude,altitudeAccuracy:2,time:base+dt});
 const both={tunnel:{distance:1,kind:'road'},surface:{distance:1,kind:'road'}};
 t.observe(p(0,60),{surface:{distance:2,kind:'road'}},null,base);
 assert.equal(t.observe(p(3000,59),both,null,base+3000).mode,'surface');
 assert.equal(t.observe(p(6000,58),both,null,base+6000).mode,'surface');
 assert.equal(t.observe(p(9000,39),both,null,base+9000).mode,'surface');
 assert.equal(t.observe(p(12000,39),both,null,base+12000).mode,'underground');
 assert.equal(t.snapshot(base+200000).mode,'surface');
});
test('entry inference needs actual mapped tunnel and independent linear motion',()=>{
 const t=sceneContext.createTracker(),base=1700000000000,p={lat:35.7,lon:139.7,accuracy:6,heading:90,speed:12,time:base};
 t.observe(p,{tunnel:{distance:1,kind:'road'}},null,base);
 assert.equal(t.snapshot(base+8000).mode,'surface');
 t.noteMotion(.8,base+7500);t.noteMotion(1.2,base+8100);
 const v=t.snapshot(base+8500);assert.ok(v.provisional);assert.equal(v.mode,'underground');
 assert.equal(t.snapshot(base+60000).mode,'surface');
 t.reset();assert.equal(t.snapshot(base+70000).mode,'surface');
});
test('all seven underground art modes use unique repeating pattern identifiers',()=>{
 const art=at.windowArt(),ids=[...art.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
 for(const name of ['Rail','Road','Walk','Station','Room','Mall','Parking'])assert.ok(ids.includes('atUnder'+name+'Pattern'));
 for(const kind of ['rail','road','walk','station','room','mall','parking'])assert.ok(art.includes('at-under-'+kind));
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(core.normalize({}).atelierEnvironment,true);
 assert.equal(core.normalize({atelierEnvironment:false}).atelierEnvironment,false);
});

test('general underground facilities use explicit location or floor evidence, not railway identity',()=>{
 const p=props=>({layer:'pois',props});
 assert.equal(sceneContext.facilityKind(p({amenity:'parking',parking:'underground'})),'parking');
 assert.equal(sceneContext.facilityKind(p({kind:'mall',level:'-1;-2'})),'mall');
 assert.equal(sceneContext.facilityKind(p({kind:'room',location:'underground'})),'room');
 assert.equal(sceneContext.facilityKind(p({kind:'mall',level:'-1;0'})),null);
 assert.equal(sceneContext.facilityKind(p({kind:'mall',layer:-1})),null);
 assert.equal(sceneContext.facilityKind(p({kind:'subway_station',location:'underground'})),null);
});
test('nearby underground mall point and parking polygon can be matched while stopped',()=>{
 const z=16,n=2**z,x=58000,y=25800,extent=4096,cx=2100,cy=2100;
 const p={lon:(x+cx/extent)/n*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*(y+cy/extent)/n)))*180/Math.PI,accuracy:6,speed:0};
 const mall={layer:'pois',type:1,extent,paths:[[[cx,cy]]],props:{kind:'mall',level:'-1'}};
 const parking={layer:'buildings',type:3,extent,paths:[[[cx-100,cy-100],[cx+100,cy-100],[cx+100,cy+100],[cx-100,cy+100],[cx-100,cy-100]]],props:{parking:'underground'}};
 assert.equal(sceneContext.scanFeatures(p,[mall],z,x,y).facility.kind,'mall');
 assert.equal(sceneContext.scanFeatures(p,[parking],z,x,y).facility.kind,'parking');
 assert.equal(sceneContext.scanFeatures({...p,lon:p.lon+.01},[parking],z,x,y).facility,null);
});
test('stationary basement descent and ascent need no railway or tunnel match',()=>{
 const base=1700000000000,t=sceneContext.createTracker(),p=(dt,alt)=>({lat:35.7,lon:139.7,accuracy:6,speed:0,heading:null,altitude:alt,altitudeAccuracy:2,time:base+dt});
 t.observe(p(0,40),{},null,base);
 assert.equal(t.observe(p(3000,31),{},null,base+3000).mode,'surface');
 const b=t.observe(p(6000,31),{},null,base+6000);assert.equal(b.mode,'underground');assert.equal(b.kind,'room');
 assert.equal(t.snapshot(base+240000).mode,'underground');
 assert.equal(t.observe(p(9000,40),{},null,base+9000).mode,'underground');
 assert.equal(t.observe(p(12000,40),{},null,base+12000).mode,'surface');
});
test('approximate stationary underground facility persists on repeated observations',()=>{
 const base=1700000000000,t=sceneContext.createTracker(),p=dt=>({lat:35.7,lon:139.7,accuracy:9,speed:0,heading:null,time:base+dt});
 for(const [i,kind] of ['mall','parking','room'].entries()){const dt=i*9000,m={facility:{kind,distance:2}};
  t.observe(p(dt),m,null,base+dt);const v=t.observe(p(dt+3000),m,null,base+dt+3000);
  assert.equal(v.mode,'underground');assert.equal(v.kind,kind);
 }
 assert.equal(t.snapshot(base+30000).mode,'underground');
});
