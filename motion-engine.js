/* OFFLINE Motion Engine: opt-in, visual-only, zero network dependencies. */
(function(global){
'use strict';
const frames={
slideLeft:[{"opacity":0,"translate":"18px 0"},{"opacity":1,"translate":"0 0"}],
slideRight:[{"opacity":0,"translate":"-18px 0"},{"opacity":1,"translate":"0 0"}],
slideUp:[{"opacity":0,"translate":"0 18px"},{"opacity":1,"translate":"0 0"}],
unfold:[{"opacity":0,"scale":".96 .84","transformOrigin":"top"},{"opacity":1,"scale":"1 1","transformOrigin":"top"}],
pageTurn:[{"rotate":"y -20deg","opacity":0.4,"transformOrigin":"left"},{"rotate":"y 0deg","opacity":1,"transformOrigin":"left"}],
settle:[{"translate":"0 -9px","scale":"1.02"},{"translate":"0 2px","scale":".99","offset":0.65},{"translate":"0 0","scale":"1"}],
badge:[{"scale":".5","rotate":"-12deg","opacity":0},{"scale":"1.12","rotate":"4deg","opacity":1,"offset":0.65},{"scale":"1","rotate":"0deg","opacity":1}],
seal:[{"scale":"1.3","rotate":"-7deg","opacity":0},{"scale":".98","rotate":"1deg","opacity":1,"offset":0.6},{"scale":"1","rotate":"0deg","opacity":1}],
glint:[{"opacity":0.7},{"opacity":1}],
check:[{"scale":".6","opacity":0},{"scale":"1.15","opacity":1,"offset":0.7},{"scale":"1","opacity":1}],
nod:[{"rotate":"0deg"},{"rotate":"6deg","offset":0.35},{"rotate":"-3deg","offset":0.65},{"rotate":"0deg"}],
cheer:[{"translate":"0 0"},{"translate":"0 -11px","scale":"1.04","offset":0.4},{"translate":"0 0","scale":"1"}],
blink:[{"scale":"1 1"},{"scale":"1 .2","offset":0.5},{"scale":"1 1"}],
breathe:[{"scale":"1"},{"scale":"1.02","offset":0.5},{"scale":"1"}],
dodge:[{"translate":"0 0"},{"translate":"8px -3px","offset":0.4},{"translate":"0 0"}],
hit:[{"translate":"0 0","scale":"1"},{"translate":"-6px 0","scale":".95 1.04","offset":0.25},{"translate":"0 0","scale":"1"}],
land:[{"translate":"0 -6px","scale":"1"},{"translate":"0 0","scale":"1.07 .91","offset":0.55},{"translate":"0 0","scale":"1"}],
clearLine:[{"opacity":1,"scale":"1"},{"opacity":0.5,"scale":"1.03 .85","offset":0.6},{"opacity":0,"scale":"1 .15"}],
goal:[{"scale":".88","opacity":0},{"scale":"1.08","opacity":1,"offset":0.45},{"scale":"1","opacity":1}],
countdown:[{"scale":"1.25","opacity":0},{"scale":"1","opacity":1,"offset":0.3},{"scale":".94","opacity":1}],
finish:[{"translate":"0 -8px","opacity":0},{"translate":"0 0","opacity":1}],
record:[{"scale":".95","opacity":0.65},{"scale":"1.04","opacity":1,"offset":0.5},{"scale":"1","opacity":1}],
rankUp:[{"translate":"0 8px","scale":".96"},{"translate":"0 -4px","scale":"1.04","offset":0.7},{"translate":"0 0","scale":"1"}],
mapPin:[{"translate":"0 -16px","opacity":0},{"translate":"0 2px","opacity":1,"offset":0.72},{"translate":"0 0","opacity":1}],
softPulse:[{"opacity":1},{"opacity":0.75,"offset":0.5},{"opacity":1}],
unlock:[{"rotate":"-8deg","scale":".9","opacity":0.6},{"rotate":"4deg","scale":"1.07","opacity":1,"offset":0.65},{"rotate":"0deg","scale":"1"}],
numberIn:[{"translate":"0 5px","opacity":0.5},{"translate":"0 0","opacity":1}],
logoIn:[{"opacity":0,"scale":".94"},{"opacity":1,"scale":"1"}],

 press:[{scale:'1'},{scale:'.96',offset:.35},{scale:'1'}],
 deal:[{opacity:0,translate:'0 -18px',rotate:'-3deg'},{opacity:1,translate:'0 3px',rotate:'1deg',offset:.72},{opacity:1,translate:'0 0',rotate:'0deg'}],
 paper:[{opacity:0,translate:'12px 0'},{opacity:1,translate:'0 0'}],
 stamp:[{scale:'1.2',opacity:.5},{scale:'.94',opacity:1,offset:.6},{scale:'1',opacity:1}],
 flip:[{rotate:'y 0deg'},{rotate:'y 75deg',offset:.45},{rotate:'y 0deg'}],
 shake:[{translate:'0 0'},{translate:'-4px 0',offset:.25},{translate:'4px 0',offset:.5},{translate:'-2px 0',offset:.75},{translate:'0 0'}],
 pop:[{scale:'.86',opacity:0},{scale:'1.04',opacity:1,offset:.75},{scale:'1',opacity:1}],
 rise:[{translate:'0 10px',opacity:0},{translate:'0 0',opacity:1}],
 crown:[{translate:'0 -16px',scale:'.85',opacity:0},{translate:'0 2px',scale:'1.06',opacity:1,offset:.7},{translate:'0 0',scale:'1',opacity:1}],
 pulse:[{scale:'1'},{scale:'1.06',offset:.5},{scale:'1'}],
 flipStone:[{rotate:'y 0deg'},{rotate:'y 90deg',offset:.5},{rotate:'y 0deg'}],
 recoil:[{translate:'0 0'},{translate:'-5px 0',offset:.2},{translate:'0 0'}],
 squash:[{scale:'1'},{scale:'1.1 .9',offset:.3},{scale:'1'}],
 fade:[{opacity:0},{opacity:1}]
};
const durations={slideLeft:220,slideRight:220,slideUp:230,unfold:260,pageTurn:300,settle:280,badge:470,seal:400,glint:250,check:240,nod:320,cheer:400,blink:140,breathe:800,dodge:160,hit:140,land:220,clearLine:220,goal:460,countdown:320,finish:300,record:480,rankUp:420,mapPin:280,softPulse:400,unlock:420,numberIn:180,logoIn:420,press:120,deal:360,paper:220,stamp:360,flip:380,shake:180,pop:320,rise:240,crown:550,pulse:260,flipStone:320,recoil:160,squash:180,fade:160};
const running=new Map();let installed=false,media=null,doc=null,observer=null;
function mode(input={}){return input.hidden||input.emergency||input.reduced||input.motion==='off'?'off':input.motion==='calm'||input.low?'calm':'rich'}
function currentMode(){if(!doc)return 'off';const r=doc.documentElement;let pref={},power=null,style=null,intensity=100;try{pref=JSON.parse(global.localStorage?.getItem('offline19-options')||'{}')||{};power=global.localStorage?.getItem('offline19-power');style=global.localStorage?.getItem('offline-ui41-style');intensity=Number(global.localStorage?.getItem('offline-motion-intensity')??100)}catch{}const motion=r.dataset.motion19==='off'||r.dataset.ui41Motion==='off'||r.dataset.gameMotion46==='off'||pref.motion==='off'||intensity===0?'off':r.dataset.ui41Motion||style;return mode({hidden:doc.hidden,reduced:media?.matches,motion,emergency:!!doc.querySelector('body.emergency33,#deskStage[data-zone="6"]'),low:power==='low'||pref.power==='low'||r.dataset.ui41Motion==='calm'||intensity>0&&intensity<=25})}
function cancel(el){const a=running.get(el);if(a){running.delete(el);a.cancel()}}
function cancelAll(){for(const el of [...running.keys()])cancel(el)}
function play(el,name,options={}){
 const state=currentMode();if(!el?.isConnected||typeof el.animate!=='function'||!Object.prototype.hasOwnProperty.call(frames,name)||state==='off'||el.closest('[data-motion-exclude],.desk-urgent,.desk-urgent-shortcut,.emergency,#full'))return null;
 cancel(el);
 if(running.size>=24)return null;
 const duration=Math.min(2500,Math.max(0,Number.isFinite(options.duration)?options.duration:durations[name]));
 const delay=Math.min(180,Math.max(0,Number.isFinite(options.delay)?options.delay:0));
 const entrance=['deal','paper','rise','fade','slideLeft','slideRight','slideUp','unfold','pageTurn','logoIn','mapPin'];
 if(state==='calm'&&!entrance.includes(name))return null;
 const raw=Number((()=>{try{return global.localStorage?.getItem('offline-motion-intensity')??100}catch{return 100}})()),factor=Number.isFinite(raw)?.6+Math.max(0,Math.min(100,raw))/100*1.15:1.75;
 const list=state==='calm'?[{opacity:.88},{opacity:1}]:frames[name].map(f=>{const x={...f};if(typeof x.translate==='string')x.translate=x.translate.replace(/(-?\d+(?:\.\d+)?)px/g,(_,v)=>Math.round(Number(v)*factor)+'px');if(typeof x.scale==='string')x.scale=x.scale.replace(/-?(?:\d*\.)?\d+/g,v=>String(Math.max(.12,1+(Number(v)-1)*factor)));return x});
 let a;try{a=el.animate(list,{duration:state==='calm'?Math.min(120,duration):duration,delay:state==='calm'?0:delay,easing:'cubic-bezier(.2,.7,.25,1)',fill:'none'})}catch{return null}
 running.set(el,a);
 const clean=()=>{if(running.get(el)===a)running.delete(el)};
 a.addEventListener('finish',clean,{once:true});a.addEventListener('cancel',clean,{once:true});
 return a;
}
function stagger(elements,name='deal'){return Array.from(elements).slice(0,12).map((el,i)=>play(el,name,{delay:i*15})).filter(Boolean)}
function install(documentRef=global.document){
 if(installed||!documentRef)return;doc=documentRef;installed=true;
 media=global.matchMedia?.('(prefers-reduced-motion: reduce)');
 let previous=currentMode();const sync=()=>{const next=currentMode();if(next!==previous||next==='off')cancelAll();previous=next};
 doc.addEventListener('visibilitychange',sync);global.addEventListener('pagehide',cancelAll);global.addEventListener('storage',sync);media?.addEventListener?.('change',sync);
 if(global.MutationObserver){observer=new global.MutationObserver(sync);observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-motion19','data-ui41-motion','data-game-motion46']});if(doc.body)observer.observe(doc.body,{attributes:true,attributeFilter:['class']});const stage=doc.getElementById('deskStage');if(stage)observer.observe(stage,{attributes:true,attributeFilter:['data-zone']})}
}
const api=Object.freeze({install,play,stagger,cancel,cancelAll,mode,currentMode,presets:Object.freeze(Object.keys(frames))});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.OfflineMotion=api;
})(typeof window!=='undefined'?window:globalThis);
