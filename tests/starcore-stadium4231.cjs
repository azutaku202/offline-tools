'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const A=new Function(part('const FT431_MAPS=','function ft431Setup(')+';return {FT431_MAPS,ft431Layout,ft431Clear,ft431Spawns,ft431FreePoint,ft431Pads,ft431Room}')();
const P=new Function(part('function ft40Distance(','function ft40PickupValue(')+';return ft40Path')();
test('all nine current rules have their own named map and different collision geometry',()=>{
 const rules=Object.keys(A.FT431_MAPS);assert.equal(rules.length,9);assert.equal(new Set(Object.values(A.FT431_MAPS).map(m=>m.name)).size,9);
 assert.equal(new Set(rules.map(k=>JSON.stringify(A.ft431Layout(k,4).map(({x,y,r})=>[x,y,r])))).size,9);
 for(const k of rules)if(k!=='race')assert.equal(new Set(A.FT431_MAPS[k].rooms).size,9);
 assert.ok(game.includes('ft431Setup(f);\n for(const z of f.zones)'));assert.ok(game.includes('ft08Covers(f.zones[f.zone])'));assert.ok(game.includes("if(ft.phase==='final'){for(const o of ft.zones[ft.zone].obs)ft431DrawCover"));
});
test('all real arena exits remain connected and all spawn sites clear of obstacles',()=>{
 let seed=31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),gates=[{x:105,y:335},{x:855,y:335},{x:480,y:185},{x:480,y:485}];
 for(const k of Object.keys(A.FT431_MAPS)){
  for(let z=0;z<9;z++){const obs=A.ft431Layout(k,z);
   for(const o of obs)assert.ok(o.x-o.r>=170&&o.x+o.r<=790&&o.y-o.r>=195&&o.y+o.r<=475,k+':'+z);
   for(const a of gates){assert.ok(A.ft431Clear(a,obs,23));for(const b of gates)assert.ok(P(a,b,obs).length>0,k+' disconnected '+z);}
   for(let n=0;n<100;n++)assert.ok(A.ft431Clear(A.ft431FreePoint(obs,gates,random),obs,44),k+' unsafe pickup');
  }
  for(let n=1;n<=4;n++)for(let i=0;i<n;i++)for(const p of A.ft431Spawns(k,n,k==='gigan'?i:null))assert.ok(A.ft431Clear(p,A.ft431Layout(k,4),k==='gigan'?48:24));
 }
 assert.ok(A.ft431Clear({x:480,y:335},A.ft431Layout('hill',4),80));assert.equal(A.ft431Layout('race',4).length,0);
});
test('equal distance boost opportunities in all four lanes of the 13500m course',()=>{
 const pads=A.ft431Pads();assert.equal(pads.length,188);
 for(let j=0;j<47;j++){const row=pads.slice(j*4,j*4+4);assert.equal(new Set(row.map(p=>p.wx)).size,1);for(let i=0;i<4;i++)assert.ok(Math.abs(row[i].y-(200+i*85))<=12);assert.equal(row[0].wx,210+j*285);}
 assert.ok(pads.every(p=>p.wx<13500-60));assert.equal(A.ft431Pads(4500).length,60);assert.equal(A.ft431Pads(200).length,0);assert.ok(game.includes("f.time=f.rule==='race'?100:75"));assert.ok(game.includes('length:13500,offset:0'));assert.ok(game.includes('z.pads=ft431Pads(f.race.length)'));assert.ok(game.includes('ft431RaceBG(ft)'));
});
test('stadium floor, race and cover art use valid canvas operations and balanced transforms',()=>{
 const g={globalAlpha:1,save(){depth++;},restore(){assert.ok(depth>0);depth--;},createLinearGradient(){return {addColorStop(){}};}};let depth=0,calls=0;
 for(const k of ['beginPath','closePath','moveTo','lineTo','arc','fill','stroke','translate','rotate','scale','rect','clip','strokeRect','fillRect'])g[k]=()=>{calls++};
 const noop=()=>{calls++},TAU=Math.PI*2,ftNeighbors=i=>[{dx:-1,dy:0,id:0},{dx:1,dy:0,id:2},{dx:0,dy:-1,id:1},{dx:0,dy:1,id:7}];
 const R=new Function('g','TAU','W','H','poly','line','ellipse','arcStroke','txt','ftNeighbors',part('const FT431_MAPS=','function ft431Setup(')+part('function ft431Outline(','const ft431BG=')+';return {ft431ArenaBG,ft431RaceBG,ft431DrawCover,ft431Map,ft431Layout}')(g,TAU,960,560,noop,noop,noop,noop,noop,ftNeighbors);
 for(const rule of Object.keys(A.FT431_MAPS)){if(rule==='race'){for(const off of [0,450,4400,9000,12850])R.ft431RaceBG({race:{length:13500,offset:off}});}else for(let zone=0;zone<9;zone++){R.ft431ArenaBG({rule,zone});for(const o of R.ft431Layout(rule,zone))R.ft431DrawCover(o,R.ft431Map(rule));}}
 assert.equal(depth,0);assert.ok(calls>1000);
 for(const m of game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
});
