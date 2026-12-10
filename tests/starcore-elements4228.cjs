'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../starcore-elements428.js'),game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const part=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j)};
const base=new Function(part('const scCommandMap=','let scCommand=null;')+';return scCommandMap')();
test('11 elemental schools, 88 individually named arts and 24 recognized gestures per school',()=>{
 assert.equal(Object.keys(S.kits).length,11);const names=new Set(),ids=new Set();
 for(const [k,v] of Object.entries(S.kits)){
  assert.equal(v.arts.length,8);const map=S.commandMap(k,base);assert.equal(Object.keys(map).length,24);
  for(const [i,a] of v.arts.entries()){
   assert.ok(!names.has(a.name));names.add(a.name);const id=S.ids(k)[i];assert.ok(!ids.has(id));ids.add(id);
   assert.ok(a.time>0&&a.time<=1.2);assert.ok(a.plan.hits?.length||a.plan.land||a.plan.fx?.length);
   for(const h of [...(a.plan.hits||[]),...(a.plan.fx||[])])assert.ok(h[0]>0&&h[0]<=a.time);
   for(const m of a.plan.move||[])assert.ok(m[0]>=0&&m[1]<=a.time&&m[0]<m[1]);
   if(i>=2)assert.ok(Object.values(map).includes(id));
  }
 }
 assert.equal(ids.size,88);assert.deepEqual(S.commandMap(null,base),base);
 assert.equal(new Set(Object.keys(S.kits).map(k=>S.commandMap(k,base)['9'])).size,11);
});
test('all elemental action families have a runtime handler; return flight and gesture selection are wired',()=>{
 const effects=new Set(Object.values(S.kits).flatMap(k=>k.arts.flatMap(a=>(a.plan.fx||[]).map(e=>e[1]))));
 for(const e of ['wave','return','fan','beam','mark','detonate','blast','pull'])assert.ok(effects.has(e));
 assert.ok(game.includes('scReadGesture(q,sample.d,now,q.map||scCommandMap)'));
 assert.ok(game.includes('sc428Events(q,from,q.age)'));assert.ok(game.includes('v.turned=true;b.seen.clear()'));
 for(const m of game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
});
test('Dragoon flight: over 3x airtime, moderated airborne speed, intentional rapid dive, bounded descent',()=>{
 const F=new Function('const JUMP_GRAVITY=1150;'+part('function scFlightSword','function sc428Drag()')+';return {scFlightFactor,scFlightVelocity}')();
 const sim=(s,dive=false)=>{let z=1,v=430,n=0;while(z>0&&n<2400){if(dive&&n===75)v=-720;v=F.scFlightVelocity(s,v,1/120,dive&&n>=75);z+=v/120;n++;}return n/120};
 assert.ok(sim('drag')>sim(null)*3);assert.ok(sim('drag',true)<sim('drag')/2);
 assert.equal(F.scFlightFactor('drag',10,0),1.42);assert.equal(F.scFlightFactor('drag',0,0),1);assert.equal(F.scFlightFactor('fusion',10,0),1.26);assert.equal(F.scFlightVelocity('drag',-38,.1),-38);
 assert.ok(game.includes("dy>.62?'dive':dy<-.62"));assert.ok(game.includes('p.dragDive428=true;p.jumpV=-720'));
});
