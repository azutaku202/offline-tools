'use strict';
const assert=require('node:assert/strict');global.window=globalThis;require('../starcore-rig.js');require('../arcade418.js');const B=require('../online412.js');
function mockCanvas(){const calls=[],saved=[];let current={globalAlpha:1};const g=new Proxy({}, {get(o,k){if(k in current)return current[k];if(k==="save")return ()=>{saved.push({...current});calls.push(["save"])};if(k==="restore")return ()=>{if(!saved.length)throw Error("unbalanced restore");current=saved.pop();calls.push(["restore"])};if(k==="createRadialGradient"||k==="createLinearGradient")return (...a)=>{calls.push([k,...a]);return {addColorStop(...v){calls.push(["stop",...v])}}};return (...a)=>{if(a.some(x=>typeof x==="number"&&!Number.isFinite(x)))throw Error("nonfinite canvas "+String(k));calls.push([k,...a])}},set(o,k,v){current[k]=v;calls.push(["set",k,typeof v==="object"?"gradient":v]);return true}});return {g,calls,depth:()=>saved.length}}
function runRigTests(window,canvas,assert,B){
 const A=window.OfflineArcade418,R=window.StarCoreRig,oldDraw=R.draw,draws=[];
 R.draw=function(g,p,v,...rest){draws.push({p,v,rest});return oldDraw(g,p,v,...rest)};
 try{
 for(const online of [false,true])for(const reduced of [false,true])for(const dir of [[1,0],[-1,0],[0,1],[0,-1]]){const m=A.bomberModel({online,mode:online?'duel':'battle'});m.time=1.3;m.players[0].dir=dir;m.players[0].prevDir=dir;m.players[0].move=.4;draws.length=0;const c=canvas();A.drawOnlineFrame(c.g,m,reduced,online?1:0);assert(c.depth()===0,"balanced canvas");assert(draws.length===m.players.length,"all live fighters use rig");const local=draws.find(d=>d.p.ftPalette===R.skins[0]);assert(local&&local.v.m===(reduced?0:1),"walking and reduced motion");assert(local.rest.at(-1)===null,"sword disabled");assert(Math.abs(local.v.fx-dir[0])<1e-9&&Math.abs(local.v.fy-dir[1])<1e-9,"four-way orientation");assert(c.calls.filter(x=>x[0]==="fillText"&&x[1]==="YOU").length===1,"local marker visible");m.players[0].alive=false;draws.length=0;A.drawOnlineFrame(c.g,m,reduced,online?1:0);assert(draws.length===m.players.length-1,"KO model omitted")}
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

function runReactionTests(window,B,canvas,assert){
 const A=window.OfflineArcade418,R=window.StarCoreRig,original=R.draw,draws=[];
 R.draw=function(g,p,v,...rest){draws.push({p,v});return original(g,p,v,...rest)};
 const fixture=()=>{const m=A.bomberModel({mode:'duel',online:true});m.board.fill(0);m.time=1;const [p,q]=m.players;Object.assign(p,{x:4,y:4,px:4,py:4,fromX:4,fromY:4,move:1,dir:[1,0],prevDir:[1,0]});Object.assign(q,{x:5,y:6,px:5,py:6,fromX:5,fromY:6,move:1,dir:[0,-1],prevDir:[0,-1]});return m};
 function render(m,options={},reduced=false){draws.length=0;const c=canvas(),before=JSON.stringify(m.players);A.drawOnlineFrame(c.g,m,reduced,0,null,null,options);assert(c.depth()===0,'balanced canvas');assert(before===JSON.stringify(m.players),'render never mutates game state');return {c,poses:[...draws]}}
 try{
  const m=fixture(),[p,q]=m.players;assert(m.place(1),'place');m.bombs[0].t=0;m.explode();
  assert(p.alive&&p.fearAt===1&&p.fearPower>0,'safe adjacent character startled');assert(q.fearAt<0,'lethal cell not classified as fear');
  const beforeMove=p.move;assert(m.move(p,-1,0),'fear does not block movement');assert(p.move===0&&beforeMove===1,'movement state unchanged');
  m.step(.05);assert(p.px<4&&p.alive,'movement proceeds during fear');
  const first=render(m),live=first.poses.find(d=>d.p.ftPalette===R.skins[0]);assert(live.v.fear>0&&live.v.m>0,'fear and gait coexist');
  const reduce=render(m,{},true).poses.find(d=>d.p.ftPalette===R.skins[0]);assert(reduce.v.fear===0&&reduce.v.m===0,'reduce motion');
  assert(!q.alive&&q.koAt>=0,'actual lethal hit resolves immediately');
  const packet=B.decode(JSON.parse(JSON.stringify(B.snapshot({kind:'bomber',models:[m],rev:1,phase:'playing',countdown:0,remaining:m.clock,winner:null,act:[0,0],history:[[]]},1))),'bomber');
  assert(packet.state.players[0].fearAt===p.fearAt&&packet.state.players[1].koAt===q.koAt,'reaction timestamps reach guest');
  const ko=first.poses.find(d=>d.p.ftPalette===R.skins[1]);assert(ko?.v.ko===true,'KO model remains visible');
  const later=render(m,{after:.55});assert(later.poses.find(d=>d.p.ftPalette===R.skins[1]).v.land>.8,'collapse follows blast');
  const end=render(m,{after:1.1});assert(!end.poses.some(d=>d.p.ftPalette===R.skins[1]),'KO disappears after fade');
  const blocked=fixture();blocked.board[5*blocked.C+5]=1;blocked.board[6*blocked.C+4]=1;blocked.board[4*blocked.C+5]=1;blocked.board[5*blocked.C+4]=1;blocked.place(1);blocked.bombs[0].t=0;blocked.explode();assert(blocked.players[0].fearAt<0,'solid walls block diagonal scare');
  const smooth=fixture();assert(smooth.move(smooth.players[0],-1,0),'turn movement');smooth.step(.02);const a=render(smooth),b=render(smooth,{ahead:.03}),c=render(smooth,{ahead:.075});const x=r=>r.poses.find(d=>d.p.ftPalette===R.skins[0]).p.x;assert(x(a)>x(b)&&x(b)>x(c),'smooth guest projection');assert(x(c)>=(3*27+13.5),'projection cannot cross next tile');assert(Math.abs(a.poses.find(d=>d.p.ftPalette===R.skins[0]).v.yaw-b.poses.find(d=>d.p.ftPalette===R.skins[0]).v.yaw)>0,'eased facing');
  const distant=fixture();Object.assign(distant.players[0],{x:1,y:1,px:1,py:1,fromX:1,fromY:1});distant.place(1);distant.bombs[0].t=0;distant.explode();assert(distant.players[0].fearAt<0,'distant blasts do not scare');
 }finally{R.draw=original}
}
runReactionTests(window,B,mockCanvas,assert.ok);
console.log('Blast fear, KO and smooth movement regressions passed');
