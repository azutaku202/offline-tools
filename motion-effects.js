/* Optional visual-only effects. Integrations must call these after a real event. */
(()=>{'use strict';
const M=window.OfflineMotion;if(!M)return;
M.install();
let frame=0,last=0,canvas=null,ctx=null,particles=[],tracked=new Map();
const max=192;

// Game effects are bounded to the actual visible board, not the page.
function fxIntersection38(a,b){
 const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top),right=Math.min(a.right,b.right),bottom=Math.min(a.bottom,b.bottom);
 return [left,top,right,bottom].every(Number.isFinite)&&right-left>1&&bottom-top>1?{left,top,right,bottom,width:right-left,height:bottom-top}:null;
}
function fxLabelPosition38(r,x,y,w,h){
 const mx=Math.min(r.width/2,w*.56+4),my=Math.min(r.height/2,h*.68+4);
 return {x:Math.max(r.left+mx,Math.min(r.right-mx,x)),y:Math.max(r.top+my,Math.min(r.bottom-my,y))};
}
function fxClipInsets38(r,w,h){return [Math.max(0,r.top),Math.max(0,w-r.right),Math.max(0,h-r.bottom),Math.max(0,r.left)];}
function canvasRect38(c){
 const r=c.getBoundingClientRect();
 if(c.tagName!=='CANVAS'||!c.width||!c.height||getComputedStyle(c).objectFit!=='contain')return r;
 const k=Math.min(r.width/c.width,r.height/c.height),width=c.width*k,height=c.height*k,left=r.left+(r.width-width)/2,top=r.top+(r.height-height)/2;
 return {left,top,right:left+width,bottom:top+height,width,height};
}
const boards38='canvas,.grid37,.cardtable37,.mine427-grid';
function gameScope38(target){
 if(target?.scope38)return target.scope38;
 if(!target?.closest)return null;
 const star=target.closest('#starGame');if(star)return target.matches('canvas')?target:star.querySelector('canvas')||star;
 const stage=target.closest('#stage37');if(!stage)return null;
 const board=target.closest(boards38);if(board&&stage.contains(board))return board;
 if(target!==stage)return stage;
 return [...stage.querySelectorAll(boards38)].filter(e=>{const r=e.getBoundingClientRect();return r.width>5&&r.height>5;}).sort((a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return y.width*y.height-x.width*x.height;})[0]||stage;
}
function scopeBounds38(scope){
 if(!scope?.isConnected)return null;let b=fxIntersection38(canvasRect38(scope),{left:0,top:0,right:innerWidth,bottom:innerHeight});if(!b)return null;
 for(let a=scope.parentElement;a&&a!==document.body&&a!==document.documentElement;a=a.parentElement){const s=getComputedStyle(a);if(/hidden|clip|auto|scroll/.test(s.overflowX+' '+s.overflowY)){b=fxIntersection38(b,a.getBoundingClientRect());if(!b)return null;}}
 return b;
}
const layers38=new Map(),parents38=new WeakMap();let layerFrame38=0;
function syncLayers38(){
 layerFrame38=0;for(const [scope,layer] of layers38){if(!layer.isConnected||!layer.childElementCount){layer.remove();layers38.delete(scope);continue;}const b=scopeBounds38(scope);layer.style.visibility=b?'visible':'hidden';if(b)layer.style.clipPath='inset('+fxClipInsets38(b,innerWidth,innerHeight).map(v=>v+'px').join(' ')+')';}
 if(layers38.size)layerFrame38=requestAnimationFrame(syncLayers38);
}
function mountScoped38(node,target){
 const scope=gameScope38(target);if(!scope){document.body.append(node);return true;}const b=scopeBounds38(scope);if(!b)return false;
 let layer=layers38.get(scope);if(!layer?.isConnected){layer=document.createElement('div');layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2147481984;transform:translateZ(0)';layers38.set(scope,layer);document.body.append(layer);}
 layer.style.clipPath='inset('+fxClipInsets38(b,innerWidth,innerHeight).map(v=>v+'px').join(' ')+')';layer.append(node);parents38.set(node,{scope,layer});
 if(!layerFrame38)layerFrame38=requestAnimationFrame(syncLayers38);return true;
}
function removeScoped38(node){const a=parents38.get(node);node.remove();parents38.delete(node);if(a&&!a.layer.childElementCount){a.layer.remove();if(layers38.get(a.scope)===a.layer)layers38.delete(a.scope);}}
function clear(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;particles=[];if(canvas){canvas.remove();canvas=null;ctx=null}}
function setup(){if(canvas)return true;canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147481999;pointer-events:none';const ratio=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.max(1,Math.round(innerWidth*ratio));canvas.height=Math.max(1,Math.round(innerHeight*ratio));ctx=canvas.getContext('2d');if(!ctx){clear();return false}ctx.scale(ratio,ratio);document.body.append(canvas);return true}
function tick(now){frame=0;if(M.currentMode()!=='rich'||!canvas||!ctx){clear();return}const dt=last?Math.min(.033,(now-last)/1000):0;last=now;ctx.clearRect(0,0,innerWidth,innerHeight);const bounds=new Map();for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt;p.angle+=p.spin*dt;if(p.life<=0)continue;let b=null;if(p.scope){if(!bounds.has(p.scope))bounds.set(p.scope,scopeBounds38(p.scope));b=bounds.get(p.scope);if(!b){p.life=0;continue;}}ctx.save();if(b){ctx.beginPath();ctx.rect(b.left,b.top,b.width,b.height);ctx.clip();}ctx.globalAlpha=Math.max(0,Math.min(1,p.life/.25));ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle=p.color;if(p.shape==='circle'){ctx.beginPath();ctx.arc(0,0,p.size*.6,0,Math.PI*2);ctx.fill()}else if(p.shape==='star'){ctx.beginPath();for(let i=0;i<8;i++){const r=i%2?p.size*.28:p.size;const a=i*Math.PI/4;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill()}else ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.65);ctx.restore()}particles=particles.filter(p=>p.life>0);if(particles.length)frame=requestAnimationFrame(tick);else clear()}
const effects={embers:{count:64,speed:290,gravity:130,shape:'star',colors:['#ffaf62','#f56a36','#ffe9ad']},electric:{count:36,speed:280,gravity:0,shape:'paper',colors:['#a9b9ff','#dbecff','#bfa5ff']},shards:{count:48,speed:290,gravity:230,shape:'paper',colors:['#ffce80','#dcefff','#dfdbd6']},confetti:{count:84,speed:280,gravity:200,shape:'paper',colors:['#e9bd64','#c8e8ca','#80bdd6','#fff2c7','#e8a5b1']},gold:{count:44,speed:225,gravity:65,shape:'star',colors:['#e7b64e','#ffe9a6','#fff9dc']},crystal:{count:56,speed:240,gravity:20,shape:'star',colors:['#9de5ff','#bcacf8','#e3fbff']},dust:{count:14,speed:75,gravity:-28,shape:'circle',colors:['#d8c3a2','#e9d9b9']},impact:{count:26,speed:255,gravity:80,shape:'paper',colors:['#fff1b7','#d8ad65','#fff']},ink:{count:12,speed:65,gravity:0,shape:'circle',colors:['#a3423c','#ca675b','#e8b4a0']}};
function burst(anchor,kind='gold'){const e=effects[kind];if(!e||M.currentMode()!=='rich'||!anchor?.isConnected||anchor.closest('[data-motion-exclude],.emergency,.desk-urgent,#full')||!setup())return false;const r=anchor.getBoundingClientRect(),scope=gameScope38(anchor),b=scope?scopeBounds38(scope):{left:0,top:0,right:innerWidth,bottom:innerHeight};if(!b){if(!particles.length)clear();return false;}const x=Math.max(b.left+1,Math.min(b.right-1,r.left+r.width/2)),y=Math.max(b.top+1,Math.min(b.bottom-1,r.top+r.height/2));if(!r.width||!r.height||x<0||x>innerWidth||y<0||y>innerHeight){if(!particles.length)clear();return false}for(let i=0;i<Math.min(Math.ceil(e.count*(window.OfflineMotionScenes?.strength()??.75)),max-particles.length);i++){const a=Math.random()*Math.PI*2,s=e.speed*(.4+Math.random()*.6);particles.push({x,y,scope,vx:Math.cos(a)*s,vy:Math.sin(a)*s-35,gravity:e.gravity,life:.65+Math.random()*.70,size:4+Math.random()*6,angle:a,spin:(Math.random()-.5)*9,color:e.colors[i%e.colors.length],shape:e.shape})}if(!frame)frame=requestAnimationFrame(tick);return true}
function capture(container,keyOf){const out=new Map();if(!container)return out;for(const el of [...container.children].slice(0,40)){const key=keyOf(el);if(key!=null&&!out.has(key)){const r=el.getBoundingClientRect();out.set(key,{left:r.left,top:r.top})}}return out}
function rearrange(container,before,keyOf){if(M.currentMode()!=='rich'||!container||!before)return;for(const el of [...container.children].slice(0,24)){const old=before.get(keyOf(el));if(!old||typeof el.animate!=='function')continue;const r=el.getBoundingClientRect(),x=old.left-r.left,y=old.top-r.top;if(Math.abs(x)+Math.abs(y)<2)continue;tracked.get(el)?.cancel();try{const a=el.animate([{translate:x+'px '+y+'px'},{translate:'0 0'}],{duration:240,easing:'cubic-bezier(.2,.75,.25,1)'});tracked.set(el,a);const done=()=>{if(tracked.get(el)===a)tracked.delete(el)};a.addEventListener('finish',done,{once:true});a.addEventListener('cancel',done,{once:true})}catch{}}}
function celebrate(art,d){const stamp=d.kind==='stamp';M.play(art,stamp?'seal':d.tier==='legend'?'crown':'badge');if(stamp)burst(art,'ink');else if(d.tier==='legend'){burst(art,'confetti');burst(art,'gold')}else if(d.tier==='crystal')burst(art,'crystal');else if(d.tier==='gold')burst(art,'gold')}
function stop(){clear();for(const a of tracked.values())a.cancel();tracked.clear()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop);window.addEventListener('resize',stop,{passive:true});const sync=()=>{if(M.currentMode()!=='rich')stop()};matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',sync);new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion19','data-ui41-motion','data-game-motion46']});
window.OfflineMotionFX=Object.freeze({burst,capture,rearrange,celebrate,stop,gameScope:gameScope38,scopeBounds:scopeBounds38,canvasRect:canvasRect38,mountScoped:mountScoped38,removeScoped:removeScoped38,labelPosition:fxLabelPosition38,kinds:Object.freeze(Object.keys(effects))});
})();
