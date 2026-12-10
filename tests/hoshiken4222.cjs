'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../new-games427.js');
test('all distinct attack poses and exact recovery',()=>{const keys=new Set();for(const [n,m] of Object.entries(A.MOVES)){const p=A.hoshikenPose(n,m.wind);assert.ok(p.every(Number.isFinite));keys.add(JSON.stringify(p));assert.deepEqual(A.hoshikenPose(n,0),A.hoshikenPose(n,m.wind+m.active+m.recover));}assert.equal(keys.size,Object.keys(A.MOVES).length)});
test('camera framing',()=>{for(let x=70;x<=730;x+=30)for(let y=x+65;y<=730;y+=30)for(const z of [-59,0,59]){const a={x,z},b={x:y,z:-z},cam=A.hoshikenCamera(a,b);for(const f of [a,b]){const p=A.hoshikenProject(cam,f.x,f.z);assert.ok(p.x>50&&p.x<750&&p.y>230&&p.y<450)}}});
test('idle guard and hit advantage',()=>{const a=A.fighter(300,0,1,0);a.guard=true;A.tickFighter(a,3);assert.equal(a.guardMeter,100);for(const m of Object.values(A.MOVES))if(!m.launch)assert.ok(m.stun>=m.active+m.recover)});
