'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function run(html,assert){
 const source=html.slice(html.indexOf("function puzzleStickDirection39("),html.indexOf("function germBoard39("));
 assert(source.startsWith("function puzzleStickDirection39("),"actual puzzle controller exists");
 let seq=0;const timers=new Map(),clean=[],window={},document={};function timer(f){const id=++seq;timers.set(id,f);return id}function clear(id){timers.delete(id)}
 function el(tag,label='',cls=''){return {tag,label,cls,children:[],dataset:{},style:{},attrs:{},handlers:{},classList:{add(){}},append(...a){this.children.push(...a)},setAttribute(k,v){this.attrs[k]=v},getBoundingClientRect(){return {left:0,top:0,width:100,height:100}},setPointerCapture(id){this.captured=id}}}
 function listen(n,t,f){(n.handlers??={})[t]=f}function btn(label,fn,parent){const b=el('button',label);b.click=fn;parent.append(b);return b}
 const controller=new Function("el","listen","btn","clean","window","document","animate42","setTimeout","setInterval","clearTimeout","clearInterval",source+";return stick39;")(el,listen,btn,clean,window,document,()=>{},timer,timer,clear,clear);
 const actions=[];const callbacks=Object.fromEntries(["left","right","down","up","rotate","drop","stop"].map(k=>[k,()=>actions.push(k)]));
 const root=el("div");const right=controller(root,callbacks,{puzzle:true});const base=root.children[0];
 function event(type,x=50,y=50,id=1){base.handlers[type]({pointerId:id,clientX:x,clientY:y,preventDefault(){}})}
 function equal(x,y,m){assert(JSON.stringify(x)===JSON.stringify(y),m+': '+JSON.stringify(x))}
 function clearActions(){actions.length=0}
 assert(base.children.every(n=>n.label!=='▲'),"no misleading up arrow");
 event("pointerdown",20,50);event("pointermove",20,34);event("pointermove",20,23);event("pointermove",20,77);event("pointermove",80,43);event("pointerup");equal(actions.filter(x=>x!=="stop"),["left","right"],"horizontal sweep, jitter and reversal without rotation");assert(timers.size===0,"release stops repeat");
 clearActions();event("pointerdown",50,8);event("pointermove",53,10);event("pointermove",43,11);event("pointerup");equal(actions.filter(x=>x!=="stop"),[],"up and near-up never rotate");
 clearActions();event("pointerdown",80,50);event("pointermove",77,77);event("pointermove",70,80);event("pointermove",52,88);event("pointerup");equal(actions.filter(x=>x!=="stop"),["right","down"],"deliberate down after horizontal");
 clearActions();event("pointerdown",85,50);assert(base.captured===1,"captures pointer");event("pointermove",50,10,2);const first=[...timers.keys()][0],pending=timers.get(first);timers.delete(first);pending();[...timers.values()].forEach(f=>f());equal(actions.filter(x=>x!=="stop"),["right","right"],"held horizontal repeats and ignores secondary touch");event("pointercancel");assert(timers.size===0,"cancel stops repeat");event("pointermove",20,50);equal(actions.filter(x=>x!=="stop"),["right","right"],"cancel ignores subsequent move");
 clearActions();right.children.find(n=>n.label==="回転").click();right.children.find(n=>n.label==="一気に落下").click();equal(actions,["rotate","drop"],"explicit buttons only");
 const other=el("div");controller(other,callbacks,{continuous:true,repeatUp:true,buttons:[["爆弾を置く","drop"]]});clearActions();other.children[0].handlers.pointerdown({pointerId:1,clientX:50,clientY:10,preventDefault(){}});equal(actions,["up"],"non-puzzle four-way controls preserved");other.children[0].handlers.pointerup({pointerId:1});
 assert(html.includes("},{puzzle:true,buttons:[['右回転','rotate'],['一気に落下','drop']]});"),"falling puzzle uses safe stick");assert(html.includes("rotate,down:()=>lower(),drop:()=>lower(true)},{puzzle:true});"),"germ puzzle uses safe stick");
}
run(fs.readFileSync(path.join(__dirname,'../games.html'),'utf8'),assert.ok);
console.log('Puzzle input regressions passed');
