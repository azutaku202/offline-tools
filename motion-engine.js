/* OFFLINE Motion Engine: opt-in, visual-only, zero network dependencies. */
(function(global){
'use strict';
const frames={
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
const durations={press:120,deal:360,paper:220,stamp:360,flip:380,shake:180,pop:320,rise:240,crown:550,pulse:260,flipStone:320,recoil:160,squash:180,fade:160};
const running=new Map();let installed=false,media=null,doc=null,observer=null;
function mode(input={}){return input.hidden||input.emergency||input.reduced||input.motion==='off'?'off':input.motion==='calm'||input.low?'calm':'rich'}
function currentMode(){if(!doc)return 'off';const r=doc.documentElement;return mode({hidden:doc.hidden,reduced:media?.matches,motion:r.dataset.motion19==='off'||r.dataset.ui41Motion==='off'?'off':r.dataset.ui41Motion,emergency:!!doc.querySelector('body.emergency33,#deskStage[data-zone="6"]'),low:r.dataset.ui41Motion==='calm'})}
function cancel(el){const a=running.get(el);if(a){running.delete(el);a.cancel()}}
function cancelAll(){for(const el of [...running.keys()])cancel(el)}
function play(el,name,options={}){
 const state=currentMode();if(!el?.isConnected||typeof el.animate!=='function'||!Object.hasOwn(frames,name)||state==='off'||el.closest('[data-motion-exclude],.desk-urgent,.desk-urgent-shortcut,.emergency,#full'))return null;
 cancel(el);
 if(running.size>=24)return null;
 const duration=Math.min(2500,Math.max(0,Number.isFinite(options.duration)?options.duration:durations[name]));
 const delay=Math.min(180,Math.max(0,Number.isFinite(options.delay)?options.delay:0));
 const list=state==='calm'?frames.fade:frames[name];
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
 const sync=()=>{if(currentMode()==='off')cancelAll()};
 doc.addEventListener('visibilitychange',sync);global.addEventListener('pagehide',cancelAll);media?.addEventListener?.('change',sync);
 if(global.MutationObserver){observer=new global.MutationObserver(sync);observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-motion19','data-ui41-motion']});if(doc.body)observer.observe(doc.body,{attributes:true,attributeFilter:['class']});const stage=doc.getElementById('deskStage');if(stage)observer.observe(stage,{attributes:true,attributeFilter:['data-zone']})}
}
const api=Object.freeze({install,play,stagger,cancel,cancelAll,mode,currentMode,presets:Object.freeze(Object.keys(frames))});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.OfflineMotion=api;
})(typeof window!=='undefined'?window:globalThis);
