/* Node.js regression suite. No npm dependencies, no network, no personal data. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const ctx=vm.createContext({window:{}});
const loadGlobal=(p,key)=>{delete ctx.module;vm.runInContext(read(p),ctx);return ctx.window[key]};
const loadModule=p=>{ctx.module={exports:{}};vm.runInContext(read(p),ctx);const value=ctx.module.exports;delete ctx.module;return value};
const A=loadGlobal('arcade418.js','OfflineArcade418'),O=loadModule('online412.js'),L=loadGlobal('local-scorebook.js','LocalScorebook'),C=loadModule('controls74.js');
let count=0;
function check(v,label){assert.ok(v,label);count++}
for(const kind of ['pinball','breakout','bomber'])for(let seed=1;seed<=8;seed++){
 const cfg={seed,mode:kind==='bomber'?'duel':kind==='pinball'?'score':'endless',difficulty:'normal'},m=A.model78(kind,cfg),j=A.journal78(kind,cfg,m);
 for(let t=0;t<1200&&!m.done;t++){
  if(kind==='pinball'){if(t%50===0)m.left=!m.left;if(t%73===0)m.right=!m.right;if(m.ready){m.plunger=true;if(t%90===0)m.launch()}}
  else if(kind==='breakout'){if(t%20===0)m.target=(t*3)%360;if(m.ready)m.launch()}
  else{if(t%40===0){m.control=[[1,0],[0,1],[-1,0],[0,-1]][Math.floor(t/40)%4];m.move(m.players[0],...m.control)}if(t%240===0)m.place()}
  m.step(1/180);m.events.length=0;
 }
 check(A.replay78(j.snapshot()).ok,kind+' replay '+seed)
}
for(const kind of ['bomber','pinball','breakout']){
 const g=O.newMatch(kind,A,78);let seq=0;const packet=(slot,t,visible=true,act=0)=>O.input(g,slot,{t:'arc-input',seq:++seq,act,visible,control:{x:1,left:true}},t);
 for(let i=0;i<32;i++){const t=i/10;packet(0,t);packet(1,t);O.advance(g,.1,t)}
 check(g.phase==='playing',kind+' begins');
 const remaining=g.remaining;packet(0,3.2,true,1);packet(1,3.2,false);O.advance(g,.1,3.2);
 check(g.phase==='paused'&&g.remaining===remaining&&g.queued.every(v=>!v),kind+' pause');
 for(let i=33;i<=39;i++){const t=i/10;packet(0,t,true,1);packet(1,t,true,1);O.advance(g,.1,t)}
 check(g.phase==='paused'&&g.remaining===remaining,kind+' resume delay');
 for(let i=40;i<=43;i++){const t=i/10;packet(0,t,true,1);packet(1,t,true,1);O.advance(g,.1,t)}
 check(g.phase==='playing'&&g.remaining<remaining,kind+' resumed');
 check(!O.input(g,0,{t:'arc-input',seq:1,act:1,visible:true,control:{}},4.3),kind+' stale rejected');
 check(!!O.decode(JSON.parse(JSON.stringify(O.snapshot(g,1))),kind),kind+' decode');
 O.advance(g,.1,7);check(g.phase==='paused',kind+' timeout')
}
const mem=()=>{const m=new Map();return{get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const st=mem(),book=L.create(st,'offline-scorebook-v1'),g='fall-mode-normal';
st.setItem('offline-scorebook-v1:'+g+':legacy-id',JSON.stringify({id:'legacy-id',score:91,clear:true,at:123}));
check(book.read(g).rows[0].score===91,'legacy record');check(book.record(g,'new-run-1',100,true).ok,'save');check(book.record(g,'new-run-1',100,true).duplicate,'duplicate');check(book.record(g,'new-run-1',101,true).conflict,'conflict');check(book.read(g).rows[0].score===100,'preserve');st.setItem('offline-scorebook-v1:'+g+':bad-data','{');check(book.read(g).rows.length===2,'corrupt isolated');check(!L.create({...st,setItem(){throw Error('quota')}},'offline-scorebook-v1').record(g,'failed-id',200,true).ok,'quota');check(book.read(g).rows.some(x=>x.id==='legacy-id'),'old retained');
const fx=A.effects418(()=>false);for(let i=0;i<40;i++){fx.emit(100,60,'#fff',60,48,200,2);fx.label(100,60,'+1000')}check(fx.counts()[0]<=420&&fx.counts()[1]<=72&&fx.counts()[2]<=36,'FX limits');for(let i=0;i<60;i++)fx.step(1/60);check(!fx.active()&&!fx.counts().some(Boolean),'FX cleanup');
for(const [w,h] of [[320,568],[360,640],[375,667],[390,844],[393,852],[412,915],[430,932],[480,800],[600,960],[568,320],[667,375],[844,390],[932,430],[1024,768]]){const p=C.layout(w,h,{top:h>w?24:0,bottom:21,left:w>h?44:0,right:w>h?44:0});check(p.action>=44&&p.stick>=76&&p.fire>=56&&p.stick+2*p.action+3*p.gap<=p.width&&(!p.landscape||2*p.side<p.width),'layout '+w+'x'+h)}
console.log(count+' regression checks passed');
if(process.argv.includes('--cpu')){
 const levels=['very-easy','easy','normal','hard','very-hard','world'],result=[];
 for(let j=0;j<5;j++){let wins=0,losses=0,draws=0;for(let seed=1;seed<=4;seed++)for(const swap of [false,true]){const cpuLevels=swap?[levels[j+1],levels[j]]:[levels[j],levels[j+1]],m=A.model78('bomber',{seed,mode:'duel',time:60,cpuAll:true,cpuLevels});for(let t=0;t<10810&&!m.done;t++){m.step(1/180);m.events.length=0}assert.ok(m.done,'unfinished');const victor=m.wins[0]===m.wins[1]?-1:m.wins[0]>m.wins[1]?0:1;const strong=swap?0:1;if(victor===-1)draws++;else if(victor===strong)wins++;else losses++}result.push({lower:levels[j],higher:levels[j+1],wins,losses,draws})}
 console.table(result);if(result.some(r=>r.wins<=r.losses))process.exitCode=1;
}
