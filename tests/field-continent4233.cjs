'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8'),maps=require('../starcore-map-pack.js');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const names=[],A=new Function('FT436_MAPS','FT_NAMES',part('const FT433_FIELD=','function ft433Edge(')+';return {ft433Layout,ft433SeedPlan,ft433FreePoint,ft433World,ft433View,ft433Origin,ft433Visible,ft433CrossPoint,ft436Activate,ft436Next,ft434Water,ft436Wet,ft436BoatAt,ft434WaterFactor,ft434Dry,ft434Bridge,ft433Field}')(maps,names);
const P=new Function(part('function ft40Distance(','function ft40PickupValue(')+';return {ft40Path,ft40LineClear}')();
const neighbors=i=>[{dx:-1,dy:0,id:i-1},{dx:1,dy:0,id:i+1},{dx:0,dy:-1,id:i-3},{dx:0,dy:1,id:i+3}].filter(n=>n.id>=0&&n.id<9&&(n.dy||Math.floor(n.id/3)===Math.floor(i/3)));
test('all generated maps retain 9 districts, equal supply and reachable placements',()=>{
 assert.equal(maps.length,8);assert.equal(new Set(maps.map(m=>m.id)).size,8);
 for(const m of maps){A.ft436Activate(m.id);assert.equal(m.zones.length,9);assert.deepEqual(names,m.zones.map(z=>z.name));
 for(let i=0;i<9;i++){const obs=A.ft433Layout(i),seed=A.ft433SeedPlan(i);assert.equal(seed.length,13);assert.equal(seed.filter(q=>q.kind==='item').length,6);assert.equal(seed.filter(q=>q.kind==='box').length,5);assert.equal(seed.filter(q=>q.kind==='pad').length,2);
 for(const q of seed){assert.ok(obs.every(o=>Math.hypot(q.x-o.x,q.y-o.y)>=o.r+25));assert.ok(seed.every(v=>v===q||Math.hypot(q.x-v.x,q.y-v.y)>=38));assert.equal(q.floating,!A.ft434Dry(i,q));}
 const exits=[{x:65,y:334},{x:895,y:334},{x:480,y:158},{x:480,y:510}];for(const a of exits)for(const b of [...exits,...seed])assert.ok(P.ft40Path(a,b,obs).length>0);}
 }
});
test('all 24 directional seams preserve world position and camera',()=>{
 let count=0;for(let i=0;i<9;i++)for(const n of neighbors(i)){const p={x:n.dx<0?65:n.dx>0?895:480,y:n.dy<0?158:n.dy>0?510:334},q=A.ft433CrossPoint(p,n);assert.deepEqual(A.ft433World(i,p),A.ft433World(n.id,q));assert.deepEqual(A.ft433View(i,p),A.ft433View(n.id,q));assert.ok(A.ft433Visible(A.ft433View(i,p)).includes(n.id));count++;}assert.equal(count,24);
});
test('field crossing keeps momentum and combat effects; final stadium remains separate',()=>{
 const cross=part('function ft433Cross(n){','function ft433Preload(');assert.ok(!/clearBattle\(|ftEnter\(/.test(cross));assert.ok(!/p\.v[xy]=|p\.jumpZ=|p\.dash=/.test(cross));assert.ok(cross.includes('ft433Shift(list,dx,dy,from,n.id,wave)'));assert.ok(game.includes("if(f.phase==='field')ft433Cross(n);else ftEnter"));assert.ok(game.includes("ft433Preload(ft);for(const id of ft433Visible(ft433ViewNow(),80))ft434Ground(id)"));assert.ok(game.includes('s.near433=ft433Visible'));
 const shift=new Function(part('function ft433Shift(','function ft433Cross(')+';return ft433Shift')(),q={x:892,y:320,tipX:895,tipY:325,x2:910,y2:330,sc428Return:{zone:4,stage:1}};shift([q],830,0,4,5,2);assert.equal(q.x,62);assert.equal(q.x2,80);assert.equal(q.tipX,65);assert.equal(q.y,320);assert.equal(q.sc428Return.zone,5);assert.equal(q.sc428Return.stage,2);
 for(const q of game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(q[1].trim())new vm.Script(q[1]);
});
test('all 72 map floors and boat/cover artwork have balanced canvas state',()=>{
 let depth=0,calls=0;const g={save(){depth++},restore(){assert.ok(depth>0);depth--},createLinearGradient(){return {addColorStop(){}}},createRadialGradient(){return {addColorStop(){}}}};for(const k of ['beginPath','rect','clip','fillRect','stroke','ellipse','translate','scale','rotate','strokeRect','moveTo','lineTo','closePath','fill'])g[k]=()=>calls++;
 const noop=()=>calls++;const art=part('function ft433Cover(','function ft436FloatSupports(');
 const R=new Function('FT436_MAPS','FT_NAMES','g','TAU','ellipse','poly','line','arcStroke','txt',part('const FT433_FIELD=','function ft433Edge(')+art+';return {ft433Floor,ft433Cover,ft433Layout,ft433Field,ft436Activate,ft436DrawBoat}')(maps,[],g,Math.PI*2,noop,noop,noop,noop,noop);
 for(const m of maps){R.ft436Activate(m.id);for(let i=0;i<9;i++){R.ft433Floor(i);for(const o of R.ft433Layout(i))R.ft433Cover(o,R.ft433Field(i));}R.ft436DrawBoat(100,100,0);}
 assert.equal(depth,0);assert.ok(calls>500);
});
