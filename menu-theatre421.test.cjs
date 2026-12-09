'use strict';
// Local policy and lifecycle checks for the menu-only animation layer.
function run(source){
 const assert=(v,m)=>{if(!v)throw Error(m)},names=[];
 const test=(n,f)=>{f();names.push(n)};
 const m={exports:{}};new Function('module',source)(m);const P=m.exports;
 test('rich allows effects',()=>assert(P.policy(),'rich'));
 for(const [k,v] of [['mode','calm'],['mode','off'],['hidden',true],['urgent',true],['skip',true]])test('blocks '+k+' '+v,()=>assert(!P.policy({[k]:v}),k));
 test('cascade bounds',()=>assert(P.cascade(999).length===12&&P.cascade(999).every(x=>x<=190),'cascade'));
 test('cascade empty',()=>assert(P.cascade(0).length===0,'empty'));
 test('cascade order',()=>assert(P.cascade(5).join(',')==='0,34,68,102,136','order'));
 test('clip left/top and right/bottom',()=>{const r=P.shift({left:-30,top:-5,width:400,height:900},320,640);assert(r.x===0&&r.y===0&&r.w===320&&r.h===640,'clip')});
 test('no effect outside viewport',()=>assert(P.shift({left:330,top:0,width:20,height:20},320,640)===null,'offscreen'));
 test('reject zero size and invalid coordinates',()=>assert(!P.shift({left:0,top:0,width:0,height:20},320,640)&&!P.shift({left:NaN,top:0,width:20,height:20},320,640),'invalid'));
 // Simulate the browser runtime, including actual cleanup of the overlay and menu animations.
 let now=1000,mode='rich',urgent=false,nextId=0;
 const listeners={},windowListeners={},pending=new Map(),animations=[],children=[];
 const dummyStyle=()=>({setProperty(k,v){this[k]=v}});
 function element(tag='DIV'){
  return {tagName:tag.toUpperCase(),hidden:false,isConnected:true,children:[],style:dummyStyle(),className:'',closest(){return null},querySelector(){return null},querySelectorAll(){return []},getClientRects(){return [{}]},getBoundingClientRect(){return {left:20,top:30,width:220,height:100}},setAttribute(){},append(...xs){for(const x of xs){this.children.push(x);x.parentElement=this;x.isConnected=true}},remove(){this.isConnected=false;if(this.parentElement){const a=this.parentElement.children,i=a.indexOf(this);if(i>=0)a.splice(i,1)}},contains(e){return this.children.includes(e)},animate(f,o){const ev={};const a={f,o,cancelled:false,addEventListener(k,fn){ev[k]=fn},cancel(){this.cancelled=true;ev.cancel?.()}};animations.push(a);return a}}
 }
 const body=element('BODY'),doc={hidden:false,body,documentElement:element('HTML'),querySelector(){return urgent?{}:null},getElementById(){return null},createElement:element,addEventListener(k,f){listeners[k]=f}};
 const W={document:doc,OfflineMotion:{install(){},currentMode:()=>mode},OfflineSound:{play(){}},addEventListener(k,f){windowListeners[k]=f},matchMedia(){return {addEventListener(){}}}};
 const timer=(f,ms)=>{pending.set(++nextId,{f,ms});return nextId};
 const clear=id=>pending.delete(id),MO=class{constructor(f){this.f=f}observe(){}};
 new Function('window','document','location','performance','innerWidth','innerHeight','MutationObserver','setTimeout','clearTimeout','requestAnimationFrame',source)(W,doc,{pathname:'/index.html'},{now:()=>now},320,640,MO,timer,clear,()=>0);
 const A=W.OfflineTheatre421,stage=element(),head=element(),title=element('H2');
 stage.querySelector=q=>q==='.desk-zone-head'?head:null;head.querySelector=q=>q==='.desk-heading'?title:null;
 test('actual drawer overlay and title animation',()=>{A.drawer(stage,0);assert(body.children.length===1&&animations.length===2,'drawer');assert(body.children[0].inert===true,'not interactive')});
 test('repeat is bounded',()=>{A.drawer(stage,0);assert(body.children.length===1,'repeat');});
 test('stop cancels all visuals and timers',()=>{A.stop();assert(!body.children.length&&!pending.size&&animations.every(a=>a.cancelled),'cleanup')});
 test('urgent drawer never animated',()=>{now+=600;urgent=true;A.drawer(stage,6);assert(body.children.length===0,'emergency');urgent=false});
 test('reduced mode prevents overlay',()=>{mode='calm';A.drawer(stage,0);assert(body.children.length===0,'calm');mode='rich'});
 test('skip prevents immediate replay',()=>{A.stop(true);A.drawer(stage,0);assert(!body.children.length,'skip');now+=1000;A.drawer(stage,0);assert(body.children.length===1,'resume');A.stop()});
 test('visibility event cleans active overlays',()=>{now+=1000;A.drawer(stage,0);doc.hidden=true;listeners.visibilitychange();assert(body.children.length===0&&!pending.size,'hidden cleanup');doc.hidden=false});
 return {count:names.length,names};
}
if(typeof module!=='undefined'){module.exports={run};if(require.main===module)console.log(run(require('node:fs').readFileSync(require('node:path').join(__dirname,'menu-theatre421.js'),'utf8')))}
