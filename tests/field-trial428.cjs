'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../new-games427.js');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
function section(a,b){const i=game.indexOf(a),j=game.indexOf(b,i);assert.ok(i>=0&&j>i);return game.slice(i,j)}
test('finite field mission completion and local notification priority',()=>{
 const finish=new Function('ft08MusicSync','let musicLastCheck=0;'+section('function ft33FinishMission','const ft33MobRewardBase')+';return ft33FinishMission')(()=>{});
 const f={phase:'field',event:7,eventCount:2,eventTime:30,eventZone:2,eventCue:'x',eventClock:0,hazards29:[{}],mission33:{event:7,serial:2,targets:[{hp:1},{hp:0}]}};assert.equal(finish(f),false);f.mission33.targets[0].hp=0;assert.equal(finish(f),true);assert.equal(f.eventTime,0);assert.equal(f.eventZone,null);assert.equal(f.eventCue,null);assert.equal(f.hazards29.length,0);assert.equal(finish(f),false);
 const notify=new Function(section('function ft33SetNotice','\nft06Feed=function')+';return ft33SetNotice')();const p={elapsed:1};notify(p,0,'legend','gold',3);notify(p,0,'kill','green',2);notify(p,1,'kill','green',2);assert.equal(p.notices33[0].text,'legend');assert.equal(p.notices33[1].text,'kill');p.elapsed=4;notify(p,0,'kill','green',2);assert.equal(p.notices33[0].text,'kill');
});
test('Hoshiken guard, duck, tracking, throw, punishment, star charge',()=>{function duel(move,opts={},z=0){const a=A.fighter(300,0,1,0),b=A.fighter(385,z,-1,1),events=[];Object.assign(b,opts);assert.ok(A.startMove(a,move));A.stepAttack(a,b,A.MOVES[move].wind+.001,events);if(!events.length)A.stepAttack(a,b,A.MOVES[move].active+.001,events);return {a,b,result:events[0].result}}
 assert.equal(duel('jab',{guard:true,lowGuard:true}).result,'miss');assert.ok(duel('kick',{guard:true,lowGuard:true}).b.hp<100);assert.equal(duel('low',{guard:true,lowGuard:true}).b.hp,100);assert.equal(duel('kick',{},50).result,'miss');assert.ok(duel('hook',{},50).b.hp<100);assert.equal(duel('throw',{guard:true}).b.hp,81);assert.equal(duel('jab',{attack:{name:'kick',age:.5}}).result,'punish');const a=A.fighter(300,0,1,0);assert.equal(A.startMove(a,'star'),false);a.star=100;assert.ok(A.startMove(a,'star'));a.attack=null;assert.equal(A.startMove(a,'star'),false);
});
