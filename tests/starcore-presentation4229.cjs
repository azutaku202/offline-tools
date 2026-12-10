'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../starcore-elements428.js'),game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const part=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);};
const visual=part('// 4.2.29: elemental sword choreography.','// 4.2.30: story elemental encounters');
const pure=visual.slice(0,visual.indexOf('let sc429Bursts='));
const P=new Function('const TAU=Math.PI*2;'+pure+';return {sc429PoseAt,sc429Schedule,SC429_STYLE}')();
test('all 88 elemental and 24 original arts have finite time-synchronized weapon poses',()=>{
 const common=new Function(part('const SC_ART_PLANS=','let scArtPending')+';return SC_ART_PLANS')();
 const all=Object.values(S.kits).flatMap(k=>k.arts).concat(Object.entries(common).map(([name,plan])=>({name,plan,time:1.2})));
 assert.equal(all.length,112);
 for(const a of all){const q={plan:a.plan,duration:a.time,a:.6,age:0};for(let i=0;i<=20;i++){q.age=a.time*i/20;const v=P.sc429PoseAt(q,a.plan.jump?48:0);for(const x of Object.values(v))if(typeof x==='number')assert.ok(Number.isFinite(x),a.name);}}
 for(const kind of ['spin','wing','rise','dive'])for(let i=0;i<20;i++)assert.ok(Number.isFinite(P.sc429PoseAt({kind,age:i*.025,duration:.55,a:.5},70).angle));
 assert.equal(Object.keys(P.SC429_STYLE).length,13);assert.equal(new Set(Object.values(P.SC429_STYLE).map(s=>s[4])).size,13);
});
test('all effect primitives draw on a canvas-compatible context and restore transforms',()=>{
 let depth=0,calls=0;
 const g={globalAlpha:1,save(){depth++;},restore(){assert.ok(depth>0);depth--;},createLinearGradient(){return {addColorStop(){}};}};
 for(const k of ['beginPath','closePath','moveTo','lineTo','arc','fill','stroke','translate','rotate','scale'])g[k]=()=>{calls++;};
 const effectsLevel=1,TAU=Math.PI*2,poly=()=>{calls++;},line=()=>{calls++;},arcStroke=()=>{calls++;};
 const render=new Function('g','effectsLevel','TAU','poly','line','arcStroke',part('function sc429Path(','function sc429DrawTrace()')+';return {sc429Motif,sc429DrawBurst}')(g,effectsLevel,TAU,poly,line,arcStroke);
 for(const style of Object.values(P.SC429_STYLE)){
  render.sc429Motif(28,style);
  for(const kind of ['beam','slash','area','pull'])for(const life of [.4,.2,.01])render.sc429DrawBurst({style,kind,life,max:.4,r:130,x:400,y:300,a:.2,spread:-.3,width:20,heavy:true,hit:true});
 }
 assert.equal(depth,0);assert.ok(calls>1000);
});
test('render-only layer delegates original combat exactly once and does not write combat parameters',()=>{
 assert.ok(visual.includes('n=sc429Strike(q,r,m,kind,spread,offset)'));
 assert.ok(visual.includes('out=sc429Area(q,pt,r,power,pull,seen,air)'));
 assert.ok(visual.includes('out=sc429Beam(q,range,width,power,off,air)'));
 assert.ok(visual.includes('out=sc429Wave(q,off,power,speed,returns)'));
 assert.doesNotMatch(visual,/\bp\.(hp|damage|inv|speed|atk|jumpV|jumpZ|reach|heavyLock|dash)\s*(?:[+*/-]?=(?!=))/);
 assert.doesNotMatch(visual,/\b(?:hit|ftDamage|playerCombatMove|updateAthletics)\s*\(/);
 assert.doesNotMatch(visual,/Math\.random\s*\(/);
 for(const m of game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
});
