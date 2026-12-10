'use strict';
const assert=require('node:assert/strict'),M=require('../starcore-combat-model444.js'),E=require('../field-events439.js'),A=require('../field-auto-generator.js'),maps=require('../starcore-map-pack.js');
for(const src of maps.concat(Array.from({length:12},(_,i)=>A.create(maps,{seed:Math.imul(i+1,2654435761)>>>0,serial:i+1}).map))){
 const base=M.compile(src),wide=M.compileExpanded(src);assert.equal(wide.zones.length,25);assert.ok(Math.abs(wide.physicalWorld[0]*wide.physicalWorld[1]/(2490*1056)-3)<1e-9);
 for(let y=4;y<1056;y+=28)for(let x=4;x<2490;x+=28)assert.equal(M.atlasWet460(src,x,y),M.wet(wide,x*5/3,y*5/3));
 for(const [id,z] of wide.zones.entries())for(const q of z.supply)assert.equal(M.water(wide,...M.world458(id,q.x,q.y)),false);
 for(const d of wide.docks){if(M.water(wide,...d.land)||!M.water(wide,d.x,d.y))continue;const l=d.land,s=[d.x,d.y];assert.equal(M.sweep458(wide,l,s,false,false).blocked,true);assert.equal(M.sweep458(wide,l,s,false,true).boat,true);assert.equal(M.sweep458(wide,s,l,true,true).boat,false);assert.equal(M.sweep458(wide,s,s,false,true).invalid,true);}
 const zones=wide.zones.map((z,id)=>({id,obs:z.obs.map(([x,y,r])=>({x,y,r})),eventPoints458:z.eventPoints458}));for(const id of [28,29,33]){const m=E.build(id,{zone:wide.start458,zones,actors:[{id:0,zone:wide.start458,x:480,y:334}]},()=>.3);for(const q of m.points)assert.equal(M.water(wide,...M.world458(q.zone,q.x,q.y)),false);}
}console.log('20 expanded maps, coastline, boat and land event checks passed');
