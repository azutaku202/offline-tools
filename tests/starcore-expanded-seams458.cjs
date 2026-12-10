'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8'),part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const geom=new Function("ft458Grid","ft458Metric","const FT433_W=830,FT433_H=352,FT433_L=65,FT433_T=158;"+part("function ft433World(","function ft433Edge(")+";return {ft433World,ft433View,ft433Origin,ft433Visible,ft433CrossPoint}")(()=>5,()=>3*Math.sqrt(3)/5);
const neighbors=new Function("ft","ft458Grid",part("function ftNeighbors(","function ftTick(")+";return ftNeighbors")({phase:'field'},()=>5);
let seams=0;for(let i=0;i<25;i++)for(const n of neighbors(i)){const p={x:n.dx<0?65:n.dx>0?895:480,y:n.dy<0?158:n.dy>0?510:334},q=geom.ft433CrossPoint(p,n);assert.deepEqual(geom.ft433World(i,p),geom.ft433World(n.id,q));assert.deepEqual(geom.ft433View(i,p),geom.ft433View(n.id,q));assert.ok(geom.ft433Visible(geom.ft433View(i,p)).includes(n.id));seams++;}assert.equal(seams,80);
const arena=new Function("ft","ft458Grid",part("function ftNeighbors(","function ftTick(")+";return ftNeighbors")({phase:'final'},()=>5);assert.equal(arena(4).length,4);assert.ok(arena(8).every(n=>n.id<9));
console.log('80 field seams and final arena topology passed');
