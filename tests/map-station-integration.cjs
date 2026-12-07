'use strict';
// M03-B integration regression: execute the actual browser scripts, with
// in-memory DOM/IndexedDB and explicitly forbidden network access.
// Usage: node tests/map-station-integration.cjs stations.json localgovjp.json
const check=(ok,m)=>{if(!ok)throw Error(m)};
const order=['map-seed396.js','map-station-codec.js','map-stations-data.js','map-city-codec.js','map-cities-data.js','map-quality394.js','map-national396.js'];
async function run(files,source,env){
 const html=files['map39.html'];
 const pos=order.filter(n=>n!=='map-quality394.js').map(n=>html.indexOf('src="'+n+'"'));
 check(pos.every((p,i)=>p>=0&&(i===0||p>pos[i-1])),'script order');
 check(html.indexOf('src="map-quality394.js"')<html.indexOf('src="map-national396.js"'),'quality module order');
 async function boot({mode='full',saved=[],dbError=false}={}){
  const window={},elements=new Map(),dbRows=new Map(saved.map(r=>[r.k,r]));
  const document={getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}};
  const defer=fn=>Promise.resolve().then(fn);
  const db={transaction(){const tx={};tx.objectStore=()=>({
   getAll(){return {result:[...dbRows.values()]}},clear(){dbRows.clear();return{}},
   put(row){dbRows.set(row.k,row);return{}}
  });defer(()=>tx.oncomplete());return tx}};
  const indexedDB={open(){const r={result:db,error:new Error('mock storage unavailable')};defer(()=>dbError?r.onerror():r.onsuccess());return r}};
  let requests=0,digests=0;
  const crypto={subtle:{digest(...args){digests++;return env.digest(...args)}}};
  const globals={window,document,indexedDB,crypto,TextEncoder:env.TextEncoder,TextDecoder:env.TextDecoder,
    navigator:{onLine:false},confirm:()=>true,fetch(){requests++;throw Error('network forbidden')}};
  for(const p of order){
   if((mode==='missing'&&p==='map-stations-data.js')||(mode==='cityMissing'&&p==='map-cities-data.js'))continue;
   env.evaluate(files[p],globals,p);
   if(mode==='corrupt'&&p==='map-stations-data.js')window.OFFLINE_STATIONS_PACK={...window.OFFLINE_STATIONS_PACK,data:'!'};
   if(mode==='cityCorrupt'&&p==='map-cities-data.js')window.OFFLINE_CITIES_PACK={...window.OFFLINE_CITIES_PACK,data:'!'};
  }
  const api=window.OFFLINE_NATIONAL396;
  await api.setup({schedule(){}});
  return {api,window,dbRows,requests:()=>requests,digests:()=>digests,el:id=>document.getElementById(id)};
 }
 const full=await boot(),pts=full.api.points().filter(p=>p.national==='stations');
 check(pts.length===10235&&full.api.points().length===12151,'fresh install count');
 check(full.el('nationalStatus396').textContent.includes('全国データ同梱・通信不要'),'full status');
 check(full.el('nationalDownload396').disabled&&full.el('nationalDownload396').textContent==='駅・自治体データ収録済み','station redundant download');
 check(full.requests()===0,'fresh network');
 const rows=full.window.OFFLINE_STATION_CODEC.decode(full.window.OFFLINE_STATIONS_PACK);
 const original=JSON.parse(source.stations.text);
 full.window.OFFLINE_STATION_CODEC.compare(original,rows);
 for(let i=0;i<rows.length;i++){
  const p=pts[i],r=rows[i];
  check(p.p[0]===r.lng&&p.p[1]===r.lat&&p.name===r.name+'駅','station position/name '+i);
  check(full.api.within(p.xy,p.xy).includes(p),'spatial miss '+i);
 }
 const seed=new Set(full.api.seedRows(full.window.OFFLINE_SEED396,'stations').map(r=>r.name));
 const newStation=rows.find(r=>!seed.has(r.name));
 const result=full.window.OFFLINE_MAP394.rank(full.api.points(),newStation.name+'駅',[newStation.lng,newStation.lat],Infinity);
 check(result.items.some(p=>p.p[0]===newStation.lng&&p.p[1]===newStation.lat),'offline search');
 const center=full.api.merc([newStation.lng,newStation.lat]),res=12,extent=1000,labels=[];
 const ctx={save(){},restore(){},beginPath(){},arc(){},fill(){},strokeText(){},fillText(s){labels.push(s)}};
 full.api.labels(ctx,{a:[center[0]-extent,center[1]-extent],b:[center[0]+extent,center[1]+extent],res,layers:{places:true,rail:true},
  screen:xy=>[(xy[0]-center[0])/res+100,(center[1]-xy[1])/res+100]},false);
 check(labels.length>0,'no labels in local viewport');
 const stored=(k)=>({k,sha:source[k].sha,buffer:source[k].buffer});
 const old=await boot({saved:[stored('stations'),stored('cities')]});
 check(old.api.points().length===12151,'existing cities or stations lost');
 check(old.digests()===0,'legacy point data unnecessarily decoded');
 check(old.dbRows.size===2,'old records deleted during initialization');
 check(old.el('nationalDownload396').disabled,'all point data should be available');
 await old.el('nationalDownload396').onclick();
 check(old.requests()===0,'duplicate download');
 await old.el('nationalClear396').onclick();
 check(old.dbRows.size===0&&old.api.points().length===12151,'clear removed bundled data');
 check(old.el('nationalDownload396').disabled,'clear status');
 const corrupt=await boot({mode:'corrupt'}),missing=await boot({mode:'missing'});
 for(const b of [corrupt,missing]){
  check(b.api.points().length===2090,'fallback count');
  check(b.el('nationalStatus396').textContent.includes('全国駅未読込'),'fallback status');
  check(b.el('nationalDownload396').textContent.includes('全国の駅'),'fallback download');
 }
 const recovered=await boot({mode:'corrupt',saved:[stored('stations')]});
 check(recovered.api.points().length===12151&&recovered.digests()===1,'old station fallback');
 check(recovered.el('nationalStatus396').textContent.includes('保存済み全国データ'),'recovered status');
 const unavailable=await boot({dbError:true});
 check(unavailable.api.points().length===12151,'storage failure lost bundled map');
 const cityRows=full.window.OFFLINE_CITY_CODEC.decode(full.window.OFFLINE_CITIES_PACK);
 full.window.OFFLINE_CITY_CODEC.compare(JSON.parse(source.cities.text),cityRows);
 const cityPoints=full.api.points().filter(p=>p.national==='cities');
 for(let i=0;i<cityRows.length;i++){const p=cityPoints[i],r=cityRows[i];
  check(p.p[0]===+r.lng&&p.p[1]===+r.lat&&p.name===r.city&&p.aliases.includes(r.citykana),'city attributes '+i);
  check(full.api.within(p.xy,p.xy).includes(p),'city spatial miss '+i);}
 const citySeed=new Set(full.api.seedRows(full.window.OFFLINE_SEED396,'cities').map(r=>r.city));
 const c=cityRows.find(r=>!citySeed.has(r.city));
 const cSearch=full.window.OFFLINE_MAP394.rank(full.api.points(),c.citykana,[+c.lng,+c.lat],Infinity);
 check(cSearch.items.some(p=>p.name===c.city&&p.p[0]===+c.lng&&p.p[1]===+c.lat),'city kana search');
 const cityBad=await boot({mode:'cityCorrupt'}),cityMissing=await boot({mode:'cityMissing'});
 for(const b of [cityBad,cityMissing]){
  check(b.api.points().length===10282,'city fallback count');
  check(b.el('nationalStatus396').textContent.includes('全国自治体未読込'),'city fallback status');
  check(b.el('nationalDownload396').textContent==='全国の自治体を保存','city fallback button');}
 const cityRecovered=await boot({mode:'cityCorrupt',saved:[stored('cities')]});
 check(cityRecovered.api.points().length===12151&&cityRecovered.digests()===1,'legacy city recovery');
 for(const b of [full,old,corrupt,missing,recovered,unavailable,cityBad,cityMissing,cityRecovered])check(b.requests()===0,'unexpected network');
 return {freshStations:pts.length,freshCities:cityPoints.length,cityKanaSearch:c.city,cityFallback:47,legacyCityRecovery:1916,legacySavedCities:1916,legacySavedStationSkipped:true,clearPreservesBundle:true,
   missingPackFallback:174,corruptPackFallback:174,legacyStationRecovery:10235,storageErrorPreservesBundle:true,
   pointIndexMisses:0,searchExample:newStation.name,labels:labels.length,networkRequests:0};
}
module.exports={run};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHash,webcrypto}=require('node:crypto');
 if(process.argv.length!==4)throw Error('Usage: node tests/map-station-integration.cjs stations.json localgovjp.json');
 const files=Object.fromEntries([...order,'map39.html'].map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')]));
 const source={};
 for(const [i,k] of ['stations','cities'].entries()){
  const b=fs.readFileSync(process.argv[i+2]),sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  const expected=k==='stations'?'d1ae554ae4b907867981323a955042c4741a8e69':'ca805dfb60fa9481cb76013cbbad89a5d3211e43';
  check(sha===expected,'source hash mismatch');
  source[k]={sha,text:b.toString('utf8'),buffer:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
 }
 const contexts=new WeakMap();
 run(files,source,{TextEncoder,TextDecoder,digest:webcrypto.subtle.digest.bind(webcrypto.subtle),
  evaluate(s,g,p){if(!contexts.has(g))contexts.set(g,vm.createContext(g));vm.runInContext(s,contexts.get(g),{filename:p})}})
 .then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1});
}
