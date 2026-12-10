'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8'),S=require('../starcore-elements428.js');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const story=new Function(part('function sc430StoryKind(','function sc430StorySeed(')+';return sc430StoryKind')();
const picks=new Function(part('const FT37_CATALOG=',' function ft37OccupiedZone(')+';return ft37Pick')();
const rain=new Function(part(' const FT42_RAIN=',' const ft42EventBase=')+';return {ft42RainStep,FT42_RAIN}')();
const cues=new Function(part('const FT430_EVENT=','function ft430Audio(')+';return {FT430_EVENT,FT430_FINAL,ft430Cue}')();
test('story distribution includes all eleven elements, and pickup hooks operate in actual story rooms',()=>{
 const keys=Object.keys(S.kits),seen=new Set();for(let stage=1;stage<=16;stage++)for(let room=0;room<6;room+=2)seen.add(story(stage,room,keys));
 assert.equal(seen.size,11);assert.ok(game.includes('sc430LaunchGroup(...args);sc430StorySeed()'));assert.ok(game.includes('sc430BossStart(...args);sc430StorySeed()'));assert.ok(game.includes('p.storyElement430=null;pickupElement(q)'));
});
test('all six events exhaust permanently; wild sword is not substituted with duplicate rare rain',()=>{
 for(let seed=0;seed<1000;seed++){const used=[];let previous=-1;for(let i=0;i<6;i++){const k=picks(100,previous,used,true,()=>((seed+i*37)%1000)/1000);assert.notEqual(k,null);assert.ok(!used.includes(k));used.push(k);previous=k;}assert.equal(picks(100,previous,used,true),null);}
 assert.ok(game.includes('(ft.usedMissions37||[]).includes(i)'));assert.ok(!game.includes('if(used.includes(f.event))used.length=0'));
});
test('rare event has six total, three simultaneously, ordinary boxes are preserved, no replenishment after cap',()=>{
 for(const instant of [false,true]){const z={id:4,obs:[],boxes:[{id:-1,x:120,y:220,type:'wood'},{id:-2,x:320,y:430,type:'wood',loot:{sword:'drag'}}]},f={phase:'field',event:3,eventCount:1,eventTime:32,elapsed:0,zones:Array(9).fill(null),rain42:{zone:4,serial:1,end:32,next:0,landed:0,falling:[]}};f.zones[4]=z;let n=0,id=0,seed=23;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<=1921;i++){f.elapsed=i/60;f.eventTime=Math.max(0,32-f.elapsed);rain.ft42RainStep(f,random,()=>++id,()=>n++);const live=z.boxes.filter(b=>b.event38===1);assert.ok(live.length+(f.rain42?.falling.length||0)<=3);assert.ok(n<=6);assert.ok(z.boxes.some(b=>b.id===-1)&&z.boxes.some(b=>b.id===-2));if(instant)z.boxes=z.boxes.filter(b=>b.id<0);}
 assert.equal(n,instant?6:3);assert.equal(f.rain42,null);}
 assert.equal(rain.FT42_RAIN.total,6);assert.equal(rain.FT42_RAIN.active,3);
});
test('all 88 elemental arts retain timings and bounded melee and ranged reach',()=>{
 let n=0;for(const [key,kit] of Object.entries(S.kits)){const cap=['blade','light'].includes(key)?245:210;for(const a of kit.arts){n++;for(const h of a.plan.hits||[])assert.ok(h[1]<=(key==='stone'?42:34));if(a.plan.land)assert.ok(a.plan.land[0]<=(key==='stone'?42:34));for(const e of a.plan.fx||[]){if(e[1]==='beam')assert.ok(e[2]<=cap);if(['mark','blast','pull'].includes(e[1]))assert.ok(e[2]+e[3]<=cap);}}}
 assert.equal(n,88);assert.ok(game.includes('range=far?285:225'));assert.ok(game.includes('life:returns?Math.min(.88,turnAt*2+.24):range/speed'));
});
test('event cues and final staging are differentiated without changing match timers',()=>{
 assert.equal(Object.keys(cues.FT430_EVENT).length,6);assert.equal(new Set(Object.values(cues.FT430_EVENT).map(e=>e.icon)).size,6);assert.equal(Object.keys(cues.FT430_FINAL).length,11);
 assert.equal(cues.ft430Cue({phase:'field',event:3,eventCount:2,eventTime:30}),'event:2:3');assert.equal(cues.ft430Cue({intro:{title:'final',left:7}}),'showcase');assert.equal(cues.ft430Cue({intro:{title:'final',left:4}}),'stadium');assert.equal(cues.ft430Cue({intro:{title:'final',left:2.6}}),'count:3');assert.equal(cues.ft430Cue({phase:'final',goFlash:.8}),'go:final');assert.equal(cues.ft430Cue({finishSeq:{kind:'result'}}),'finish:result');
 for(const m of game.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
});
