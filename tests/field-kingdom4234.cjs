'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8'),maps=require('../starcore-map-pack.js');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+1);assert.ok(i>=0&&j>i);return game.slice(i,j);}
const A=new Function('FT436_MAPS','FT_NAMES',part('const FT433_FIELD=','function ft433Edge(')+';return {ft436Activate,ft436Next,ft434Water,ft436Wet,ft436BoatAt,ft434WaterFactor,ft434Dry,ft434Bridge,ft433FreePoint,ft433Layout,ft433World}')(maps,[]);
test('every match changes map, all eight maps before reshuffle',()=>{
 let last=null,bag=[],ids=maps.map(m=>m.id),cycle=[];for(let k=0;k<40;k++){const n=A.ft436Next(bag,last,ids,()=>.31);assert.ok(n.id!==last);cycle.push(n.id);if(cycle.length===8){assert.equal(new Set(cycle).size,8);cycle=[];}last=n.id;bag=n.bag;}
});
test('actual atlas-derived geometry, watercraft and dock behavior',()=>{
 let floating=0,wetCount=0,docks=0,rails=0;
 for(const m of maps){A.ft436Activate(m.id);assert.deepEqual(m.world,[2490,1056]);assert.ok(m.land.length&&m.water.length&&m.rail.length&&m.cities.length&&m.stations.length);assert.equal(m.mask.length,10296);rails+=m.rail.length;
 for(const d of m.docks){assert.ok(A.ft436Wet(m,d.x,d.y));assert.ok(!A.ft436Wet(m,...d.land));docks++;}
 for(let id=0;id<9;id++){const z=m.zones[id];for(const q of z.supply){if(q.floating){assert.equal(A.ft434WaterFactor({id},q.x,q.y,0),1.14);assert.equal(A.ft434WaterFactor({id},q.x,q.y,12),1);assert.ok(A.ft436BoatAt(id,q.x,q.y));floating++;}else assert.equal(A.ft434WaterFactor({id},q.x,q.y,0),1);}
 const q=A.ft433FreePoint({id,obs:A.ft433Layout(id),items:[],boxes:[],pads:[]},()=>.5);assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y));}
 for(const b of m.bridges){assert.ok(A.ft434Bridge(b.x,b.y,m));assert.equal(A.ft434Water(b.x,b.y,m),false);}
 for(let y=10;y<1056;y+=50)for(let x=10;x<2490;x+=50)if(A.ft434Water(x,y,m))wetCount++;
 }assert.ok(floating>0&&wetCount>0&&docks>40&&rails>1000);
});
test('same generated map on host and guest, all backgrounds prepared before play',()=>{
 assert.ok(game.includes('src="starcore-map-pack.js"'));assert.ok(game.includes('ft.map436=ft436Active.id'));assert.ok(game.includes('s.map436=f.map436||ft436Active.id'));assert.ok(game.includes("if(snap.phase==='field')ft436Activate(snap.map436)"));assert.ok(game.includes('const SC09_PROTO=11;'));assert.ok(game.includes('for(let id=0;id<9;id++)ft434Ground(id)'));assert.ok(game.includes('ft434GroundCache[id]=canvas'));assert.ok(game.includes('ft436DrawBoat(x,y,a.face||0)'));assert.ok(game.includes('speed*=ft40TerrainFactor(ft.zones[ft.zone]'));assert.ok(game.includes('ft40TerrainFactor(z,a.x,a.y'));
});
