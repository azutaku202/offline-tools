'use strict';
const assert=require('node:assert/strict'),R=require('../resident87.js');
let count=0;function check(v,msg){assert.ok(v,msg);count++}let seed=7;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};const create=()=>R.model(random);
let t=create(),m=t.m;t.tap(m.x,20);check(m.vz>0,'tap jumps');t.step(.1);check(m.z>0,'airborne');t.tap(m.x,m.z+20);t.tap(m.x,m.z+20);check(m.spin>0,'triple tap flip');for(let i=0;i<240;i++)t.step(1/60);check(m.z===0,'lands');
check(t.hold('hero',100,55),'hold');t.drag(999,999);check(m.x===448&&m.z===115,'drag clamps');t.release(10000,10000);check(m.vx===390&&m.vz===290,'throw limits');for(let i=0;i<600;i++){t.step(1/60);check(m.x>=32&&m.x<=448&&m.z>=0&&m.z<=115,'bounds')}
check(t.hold('ball',190,30),'ball hold');t.release(-250,180);t.step(.1);check(m.ball.x<190&&m.ball.z>30,'ball physics');
t.start();check(m.playing&&m.score===0&&m.time===20&&!!m.star,'challenge start');m.x=m.star.x;m.target=m.x;m.z=Math.max(0,m.star.z-24);t.step(.01);check(m.score===1,'collect star');for(let i=0;i<1300;i++)t.step(1/60);check(!m.playing&&m.finished&&m.time===0,'challenge end');t.stop();check(!m.finished&&!m.star&&m.time===20,'reset');
for(let i=0;i<600;i++){t.tap(m.x,m.z+20);t.step(1/120);check(m.particles.length<=64&&m.events.length<=32,'bounded effects')}
for(const mode of ['idle','walk','dance','sleep','sit','held','thrown','flip']){m.mode=mode;const gr={addColorStop(){}};const g=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='createRadialGradient'||k==='createLinearGradient'?()=>gr:()=>{},set:(o,k,v)=>(o[k]=v,true)});R.render(g,138,m,null,null,null);R.render(g,224,m,null,null,null,{expanded:true,quiet:true});check(true,'render '+mode)}
for(const expanded of [false,true]){let clears=0,fills=0;const gr={addColorStop(){}};const g=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='clearRect'?()=>clears++:k==='fillRect'?()=>fills++:k==='createRadialGradient'||k==='createLinearGradient'?()=>gr:()=>{},set:(o,k,v)=>(o[k]=v,true)});R.render(g,expanded?224:138,m,null,null,null,{expanded});check(clears===1&&fills===0,'transparent playground '+expanded)}
console.log(count+' desk resident checks passed');
