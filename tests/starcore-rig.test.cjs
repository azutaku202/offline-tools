'use strict';
const assert=require('node:assert/strict');global.window=globalThis;require('../starcore-rig.js');require('../arcade418.js');const B=require('../online412.js');
function mockCanvas(){const calls=[],saved=[];let current={globalAlpha:1};const g=new Proxy({}, {get(o,k){if(k in current)return current[k];if(k==="save")return ()=>{saved.push({...current});calls.push(["save"])};if(k==="restore")return ()=>{if(!saved.length)throw Error("unbalanced restore");current=saved.pop();calls.push(["restore"])};if(k==="createRadialGradient"||k==="createLinearGradient")return (...a)=>{calls.push([k,...a]);return {addColorStop(...v){calls.push(["stop",...v])}}};return (...a)=>{if(a.some(x=>typeof x==="number"&&!Number.isFinite(x)))throw Error("nonfinite canvas "+String(k));calls.push([k,...a])}},set(o,k,v){current[k]=v;calls.push(["set",k,typeof v==="object"?"gradient":v]);return true}});return {g,calls,depth:()=>saved.length}}
function runRigTests(window,canvas,assert,B){
 const A=window.OfflineArcade418,R=window.StarCoreRig,oldDraw=R.draw,draws=[];
 R.draw=function(g,p,v,...rest){draws.push({p,v,rest});return oldDraw(g,p,v,...rest)};
 try{
 for(const online of [false,true])for(const reduced of [false,true])for(const dir of [[1,0],[-1,0],[0,1],[0,-1]]){const m=A.bomberModel({online,mode:online?'duel':'battle'});m.time=1.3;m.players[0].dir=dir;m.players[0].move=.4;draws.length=0;const c=canvas();A.drawOnlineFrame(c.g,m,reduced,online?1:0);assert(c.depth()===0,"balanced canvas");assert(draws.length===m.players.length,"all live fighters use rig");const local=draws.find(d=>d.p.ftPalette===R.skins[0]);assert(local&&local.v.m===(reduced?0:1),"walking and reduced motion");assert(local.rest.at(-1)===null,"sword disabled");assert(Math.abs(local.v.fx-dir[0])<1e-9&&Math.abs(local.v.fy-dir[1])<1e-9,"four-way orientation");assert(c.calls.filter(x=>x[0]==="fillText"&&x[1]==="YOU").length===1,"local marker visible");m.players[0].alive=false;draws.length=0;A.drawOnlineFrame(c.g,m,reduced,online?1:0);assert(draws.length===m.players.length-1,"KO model omitted")}
 const m=A.bomberModel({mode:'duel'}),p=m.players[0];m.time=1;
 assert(m.place(),"successful placement");assert(m.bombs.length===1&&m.bombs[0].t===2.5&&p.placeAt===1,"bomb is immediately live");m.time=1.02;assert(!m.place()&&p.placeAt===1,"failed placement does not restart motion");assert(m.move(p,1,0),"can move immediately after planting");
 function pose(age,reduced=false){m.time=1+age;draws.length=0;const c=canvas();A.drawOnlineFrame(c.g,m,reduced);assert(c.depth()===0,"balanced placement drawing");return draws.find(d=>d.p.ftPalette===R.skins[0]).v}
 const start=pose(0),bend=pose(.0784),recover=pose(.19),end=pose(.29),less=pose(.08,true);
 assert(start.place>0&&bend.place>.95&&recover.place<bend.place&&recover.place>0&&end.place===0,"anticipation, bend and recovery");assert(bend.z<start.z&&bend.sy<1&&bend.sx>1,"body lowers and squashes");assert(less.place===0&&less.m===0,"reduced motion");
 const match=B.newMatch('bomber',A);const state=match.models[0];state.time=.6;assert(state.place(1),"guest can place");const packet=B.decode(JSON.parse(JSON.stringify(B.snapshot(match,1))),'bomber');assert(packet.state.players[1].placeAt===.6,"placement state survives network serialization");draws.length=0;const c=canvas();A.drawOnlineFrame(c.g,packet.state,false,1);assert(draws.find(d=>d.p.ftPalette===R.skins[1]).v.place>0,"guest placement pose rendered");
 }finally{R.draw=oldDraw}
}
runRigTests(window,mockCanvas,assert.ok,B);
console.log('Rio model, motion and online placement regressions passed');
