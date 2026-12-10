'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),vm=require('node:vm');
const U=require('../offline-utility463.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let a=[];assert.ok(U.appendSample(a,1000,10));assert.equal(U.appendSample(a,1100,20),false);assert.ok(U.appendSample(a,1200,null));assert.equal(U.appendSample(a,1300,null),false);assert.ok(U.appendSample(a,1400,30));assert.equal(U.appendSample(a,1000,4),false);assert.equal(U.measurementStats(a).mean,20);assert.equal(U.graphRuns(a,1500,1000).runs.length,2);assert.equal(U.graphRuns([{t:0,v:10},{t:25000,v:20}],30000,60000,20000).runs.length,2);
let cap=[];for(let i=0;i<2000;i++)U.appendSample(cap,i*250,i,250,1200);assert.equal(cap.length,1200);assert.equal(cap[0].v,800);
for(const h of [0,1,45,90,179,180,181,270,359])for(const t of [0,1,45,90,179,180,181,270,359]){const v=U.headingDelta(h,t);assert.ok(v>=-180&&v<180);assert.equal((h+v+360)%360,t)}
assert.throws(()=>U.headingDelta(-1,0));
const r={id:'1',name:'水',qty:2,target:5,unit:'L',expiry:'2026-12-10',note:''};
for(const [day,state,days] of [['2026-12-10','today',0],['2026-12-11','past',-1],['2026-11-10','soon',30],['2026-11-09','later',31]]){const z=U.stockStatus(r,day);assert.equal(z.expiry,state);assert.equal(z.days,days);assert.equal(z.shortage,3)}
for(const bad of [{qty:-1},{qty:NaN},{target:Infinity},{name:' '},{unit:''},{expiry:'2026-02-29'},{expiry:'2024-02-30'},{note:'x'.repeat(301)}])assert.equal(U.validStock({...r,...bad}),false);
const list=[r,{...r,id:'2',qty:5,expiry:''},{...r,id:'3',qty:0,expiry:'2026-12-09'}];assert.deepEqual(U.stockRows(list,'2026-12-10','shortage').map(x=>x.r.id),['3','1']);assert.equal(U.stockRows(list,'2026-12-10','none').length,1);assert.equal(U.stockRows(list,'2026-12-10','expiry').length,2);
const g=U.diagSummary([{path:'./map39.js',status:'verified'},{path:'./map-base.js',status:'missing'},{path:'./map-rail.js',status:'corrupt'},{path:'./tools.html',status:'present'}]);assert.equal(g[0].verified,1);assert.equal(g[0].missing,1);assert.equal(g[0].corrupt,1);assert.equal(g[1].unverified,1);
const latest=JSON.parse(read('latest.json')),manifest=JSON.parse(read('version.json'));assert.equal(latest.version,manifest.version);assert.equal(latest.manifestHash,hash(read('version.json')));
for(const p of ['app.js','index.html','offline-utility463.js','measurement465.js','workshop33.js','workshop33.css','desk35.js','update.js','install.html'])assert.equal(manifest.sha256['./'+p],hash(read(p)));
assert.ok(read('desk35.js').includes('#e33contact,#e33people,#em31note,#stock465rows'));assert.ok(read('workshop33.js').includes('v.inventory.every(U463.validStock)'));assert.ok(read('install.html').includes(read('update.js')));
for(const p of ['app.js','offline-utility463.js','measurement465.js','workshop33.js','desk35.js','update.js'])new vm.Script(read(p),{filename:p});
console.log('Measurement, stock and diagnostics regression checks passed.');
