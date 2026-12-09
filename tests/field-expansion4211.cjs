'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const section=source.slice(source.indexOf('const FT36_MISSIONS='),source.indexOf(' function ft36Active('));
const ctx={FT_EVENTS:Array(26).fill('old')};vm.createContext(ctx);vm.runInContext(section+';globalThis.helpers={ft36BuildMission,ft36Progress,FT36_MISSIONS,FT36_FIRST}',ctx);
const {ft36BuildMission,ft36Progress,FT36_MISSIONS,FT36_FIRST}=ctx.helpers;
test('two retained objective missions: finite positive goals, correct type, independent actor scores, unique first winner',()=>{
 assert.equal(FT36_MISSIONS.length,2);
 for(let j=0;j<2;j++){const m=ft36BuildMission(FT36_FIRST+j,[{id:0,zone:4},{id:1,zone:1}],3);assert.ok(m.goal>0&&m.seconds>=24);assert.equal(ft36Progress(m,0,'wrong',10),false);assert.equal(ft36Progress(m,99,m.kind,10),false);assert.equal(ft36Progress(m,0,m.kind,NaN),false);assert.equal(ft36Progress(m,0,m.kind,m.goal/2),false);assert.equal(m.progress[1],0);assert.equal(ft36Progress(m,1,m.kind,m.goal),true);assert.equal(m.winner,1);assert.equal(ft36Progress(m,0,m.kind,m.goal),false);assert.equal(m.progress[0],m.goal/2);}
});
test('new green-container pickups are registered and the original capacity is unchanged',()=>{
 for(const k of ['regen','fury','anchor','frostOrb','blastOrb','purify','starprism'])assert.ok(source.includes(k+':{name:'),k);
 assert.ok(source.includes('FT04_POOL.push(...Object.keys(FT36_ITEMS))'));assert.ok(source.includes('const FT06_CAP={items:24,boxes:12,pads:6}'));assert.ok(source.includes('ft36SnapshotBase(slot)'));assert.ok(source.includes('ft36Draw(q.snap,q.snap.slot)'));
});
