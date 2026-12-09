'use strict';
// Exercise the real controls74 binding with the current games.html stick wrapper.
function run(html,controls){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)},equal=(a,b,msg)=>assert(JSON.stringify(a)===JSON.stringify(b),msg+': '+JSON.stringify(a));
 let now=0,seq=0;const frames=new Map(),clean=[],actions=[];
 function target(){const handlers=new Map();return {handlers,addEventListener(t,f){if(!handlers.has(t))handlers.set(t,new Set());handlers.get(t).add(f)},removeEventListener(t,f){handlers.get(t)?.delete(f)},emit(t,e={}){for(const f of [...(handlers.get(t)||[])])f(e)}}}
 const win=target(),doc=Object.assign(target(),{hidden:false});
 const raf=f=>{const id=++seq;frames.set(id,f);return id},caf=id=>frames.delete(id),clock={now:()=>now};
 function tick(ms){now+=ms;for(const [id,f] of [...frames])if(frames.delete(id))f(now)}
 function el(tag,label='',cls=''){return Object.assign(target(),{tag,label,cls,children:[],dataset:{},style:{},attrs:{},isConnected:true,classList:{add(){}},append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},setAttribute(k,v){this.attrs[k]=v},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},setPointerCapture(id){this.captured=id},hasPointerCapture(id){return this.captured===id},releasePointerCapture(){this.captured=null}})}
 const ctlModule={exports:{}};new Function('window','document','performance','requestAnimationFrame','cancelAnimationFrame','module',controls)(win,doc,clock,raf,caf,ctlModule);
 const API=ctlModule.exports;assert(typeof API.bind==='function','load real controller');
 const start=html.indexOf('function stick39('),end=html.indexOf('function germBoard39(',start);assert(start>=0&&end>start,'current wrapper exists');
 function btn(label,fn,parent){const b=el('button',label);b.click=fn;parent.append(b);return b}
 const controller=new Function('el','btn','clean','OfflineControls74','phase38',html.slice(start,end)+';return stick39;')(el,btn,clean,API,'play');
 const callbacks=Object.fromEntries(['left','right','down','up','rotate','drop','stop'].map(k=>[k,()=>actions.push(k)]));
 const root=el('div'),right=controller(root,callbacks,{puzzle:true,active:()=>true}),base=root.children[0].children.find(n=>n.cls==='stick39');assert(base,'wrapped stick');
 function event(t,x=50,y=50,id=1){const e={pointerId:id,pointerType:'touch',button:0,buttons:1,clientX:x,clientY:y,preventDefault(){}};(t==='pointerdown'||t==='lostpointercapture'?base:win).emit(t,e)}
 function acts(){return actions.filter(x=>x!=='stop')}
 assert(base.children.every(n=>n.label!=='▲'),'no up arrow');
 event('pointerdown',20,50);event('pointermove',20,34);event('pointermove',20,23);event('pointermove',20,77);event('pointermove',80,43);event('pointerup');equal(acts(),['left','right'],'horizontal jitter and reversal');assert(frames.size===0,'release stops repeat');
 actions.length=0;event('pointerdown',50,8);event('pointermove',53,10);event('pointermove',43,11);event('pointerup');equal(acts(),[],'up never rotates');
 actions.length=0;event('pointerdown',80,50);event('pointermove',77,77);event('pointermove',70,80);event('pointermove',52,88);event('pointerup');equal(acts(),['right','down'],'deliberate down');
 actions.length=0;event('pointerdown',85,50);assert(base.captured===1,'pointer captured');event('pointermove',50,10,2);tick(200);equal(acts(),['right','right'],'repeat ignores second pointer');event('pointercancel');assert(frames.size===0,'cancel stops repeat');event('pointermove',20,50);equal(acts(),['right','right'],'cancel ignores moves');
 actions.length=0;right.children.find(n=>n.attrs['aria-label']==='回転').click();right.children.find(n=>n.attrs['aria-label']==='一気に落とす').click();equal(actions,['rotate','drop'],'explicit actions');
 right.resetStick();clean.splice(0).forEach(f=>f());
 const other=el('div');controller(other,callbacks,{continuous:true,active:()=>true,buttons:[['爆弾を置く','drop']]});const b=other.children[0].children.find(n=>n.cls==='stick39');actions.length=0;b.emit('pointerdown',{pointerId:1,button:0,clientX:50,clientY:10,preventDefault(){}});equal(acts(),['up'],'non-puzzle four-way');win.emit('pointerup',{pointerId:1});assert(frames.size===0,'non-puzzle release');
 assert((html.match(/\{puzzle:true,active:\(\)=>!done&&!paused,buttons:\[\['回転','rotate','A'\],\['一気に落とす','drop','X'\]\]\}/g)||[]).length>=2,'both puzzles use current safe wrapper');
 return 'Puzzle input regressions passed';
}
if(typeof module!=='undefined'){module.exports={run};if(require.main===module){const fs=require('node:fs'),path=require('node:path');console.log(run(fs.readFileSync(path.join(__dirname,'../games.html'),'utf8'),fs.readFileSync(path.join(__dirname,'../controls74.js'),'utf8')))}}
