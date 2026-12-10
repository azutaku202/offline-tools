'use strict';
const assert=require('node:assert/strict'),M=require('../starcore-combat-model444.js'),G=require('../field-gimmicks440.js'),maps=require('../starcore-map-pack.js');
function reference(src,x,y){function inside(p){let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])v=!v;}return v;}return src.water.some(inside)||!src.land.some(inside);}
for(const src of maps){const m=M.compileExpanded(src);assert.equal(m.expanded458.base,src);assert.equal(m.atlasDirect460,true);assert.equal(m.zones.length,25);assert.ok(Math.abs(m.physicalWorld[0]*m.physicalWorld[1]/(2490*1056)-3)<1e-9);
 for(const key of ['land','water','roads','rail'])assert.deepEqual(m[key],src[key].map(p=>p.map(([x,y])=>[x*5/3,y*5/3])).map((p,i)=>p.map((q,j)=>src[key][i][j].map(v=>v*(5/3)))));
 for(let y=3.41;y<1056;y+=21.7)for(let x=3.63;x<2490;x+=28.3){const expected=reference(src,x,y);assert.equal(M.atlasWet460(src,x,y),expected);assert.equal(M.wet(m,x*(5/3),y*(5/3)),expected);}
 for(const [id,z] of m.zones.entries())for(const q of [...z.supply,...z.eventPoints458])assert.equal(M.water(m,...M.world458(id,q.x,q.y)),false);
 let depth=0;const ctx={save(){depth++},restore(){assert.ok(depth>0);depth--;}};for(const k of ['translate','fillRect','beginPath','lineTo','moveTo','stroke','rotate','closePath','clip','fill'])ctx[k]=()=>{};for(let i=0;i<25;i++){M.drawGround(m,i,ctx);assert.equal(depth,0);}
}
console.log('Direct source atlas geometry, collision and 25-zone rendering passed');
