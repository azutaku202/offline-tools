'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const A=new Function(part('const FT433_FIELD=','function ft433Edge(')+';return {FT433_FIELD,ft433Layout,ft433SeedPlan,ft433World,ft434Water,ft434Dry,ft434WaterFactor,ft434RiverDistance,FT434_RIVER,FT434_ROADS,FT434_BRIDGES}')();
test('world road network spans the kingdom and named bridges actually cross the river',()=>{
 assert.equal(A.FT434_BRIDGES.length,3);
 for(const b of A.FT434_BRIDGES){assert.equal(A.ft434RiverDistance(b.x,b.y),0);assert.equal(A.ft434Water(b.x,b.y),false);assert.ok(A.FT434_ROADS.some(r=>r.points.some(([x,y])=>x===b.x&&y===b.y)));}
 assert.equal(A.ft434Water(1245,352),true);assert.equal(A.ft434WaterFactor({id:4},480,158,0),.86);assert.equal(A.ft434WaterFactor({id:4},480,158,12),1);
 const roadEnds=A.FT434_ROADS.slice(0,3);for(const r of roadEnds){assert.equal(r.points[0][0],0);assert.equal(r.points.at(-1)[0],2490);}
});
test('capital, port, farm village and industrial settlement have real varied obstacles; every pickup is on dry ground',()=>{
 assert.equal(A.FT433_FIELD[4].name,'星環王都');assert.ok(A.ft433Layout(4).length>=8);assert.ok(new Set(A.ft433Layout(4).map(o=>o.kind)).size>=4);
 for(const k of ['house','shop','inn','hall'])assert.ok(A.ft433Layout(4).some(o=>o.kind===k));
 assert.ok(A.ft433Layout(6).some(o=>o.kind==='lighthouse'));assert.ok(A.ft433Layout(0).some(o=>o.kind==='mill'));assert.ok(A.ft433Layout(5).some(o=>o.kind==='furnace'));assert.ok(A.ft433Layout(8).some(o=>o.kind==='mine'));
 for(let id=0;id<9;id++)for(const q of A.ft433SeedPlan(id))assert.ok(A.ft434Dry(id,q));
});
test('cached geography and sorted structures are shared by local and remote rendering',()=>{
 assert.ok(game.includes('ft434GroundCache[id]=canvas'));assert.ok(game.includes('for(let id=0;id<9;id++)ft434Ground(id)'));assert.ok(game.includes('g.drawImage(c,65,158)'));assert.ok(game.includes('actors.push({y:o.y,cover433:o})'));assert.ok(game.includes('snap.room.obs.map(o=>({y:o.y,cover433:o}))'));assert.ok(game.includes('z.obs.map(o=>({y:o.y,cover433:o}))'));
 assert.ok(game.includes('ft434WaterFactor(z,x,y,air)'));assert.ok(game.includes('window.__fieldTrial.geography='));
});
