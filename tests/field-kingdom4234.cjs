'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const A=new Function(part('const FT433_FIELD=','function ft433Edge(')+';return {FT433_FIELD,ft433Layout,ft433SeedPlan,ft433World,ft434Water,ft434Dry,ft434WaterFactor,ft434RiverDistance,FT434_RIVER,FT435_ARA,FT435_LAKE,FT435_SEAS,FT434_ROADS,FT435_RAILS,FT434_BRIDGES}')();
test('Kanto-inspired rivers, bay, lake, roads and bridge geometry',()=>{
 assert.equal(A.FT434_BRIDGES.length,6);
 for(const b of A.FT434_BRIDGES){assert.equal(A.ft434RiverDistance(b.x,b.y),0);assert.equal(A.ft434Water(b.x,b.y),false);assert.ok(A.FT434_ROADS.some(r=>r.points.some(([x,y])=>x===b.x&&y===b.y)));}
 assert.equal(A.ft434Water(410,65),true);assert.equal(A.ft434Water(1510,900),true);assert.equal(A.ft434Water(2450,150),true);assert.equal(A.ft434Water(A.FT435_LAKE.x,A.FT435_LAKE.y),true);assert.equal(A.ft434WaterFactor({id:0},475,223,0),.86);assert.equal(A.ft434WaterFactor({id:0},475,223,12),1);
 assert.equal(A.FT434_RIVER.at(-1)[0],2490);assert.equal(A.FT435_ARA.at(-1)[1],862);assert.ok(A.FT435_RAILS.length>=3);
});
test('regional character and dry supply placement',()=>{
 assert.equal(A.FT433_FIELD[7].name,'星環都心');assert.ok(A.ft433Layout(7).length>=6);assert.ok(new Set(A.ft433Layout(7).map(o=>o.kind)).size>=4);
 for(const [id,k] of [[0,'shrine'],[1,'farmhouse'],[2,'castle'],[4,'kura'],[4,'station'],[6,'castle'],[7,'office'],[8,'lighthouse']])assert.ok(A.ft433Layout(id).some(o=>o.kind===k),'missing '+id+' '+k);
 for(let id=0;id<9;id++){assert.ok(A.ft433Layout(id).length>=5);for(const o of A.ft433Layout(id))assert.ok(A.ft434Dry(id,o));for(const q of A.ft433SeedPlan(id))assert.ok(A.ft434Dry(id,q));}
});
test('cached geography and sorted structures shared by local and remote rendering',()=>{
 assert.ok(game.includes('ft434GroundCache[id]=canvas'));assert.ok(game.includes('for(let id=0;id<9;id++)ft434Ground(id)'));assert.ok(game.includes('g.drawImage(c,65,158)'));assert.ok(game.includes('actors.push({y:o.y,cover433:o})'));assert.ok(game.includes('snap.room.obs.map(o=>({y:o.y,cover433:o}))'));assert.ok(game.includes('z.obs.map(o=>({y:o.y,cover433:o}))'));assert.ok(game.includes('ft434WaterFactor(z,x,y,air)'));assert.ok(game.includes('window.__fieldTrial.geography='));
});
