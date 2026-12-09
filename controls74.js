/* Shared analog / digital direction control. One pointer owns a stick. */
(function(root){'use strict';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function vector(dx,dy,r){if(!(r>0)||![dx,dy].every(Number.isFinite))return {x:0,y:0,vx:0,vy:0};const m=Math.hypot(dx,dy),d=Math.min(m,r),nx=m?dx/m:0,ny=m?dy/m:0,q=clamp((m/r-.16)/.78,0,1);return {x:nx*d,y:ny*d,vx:nx*q,vy:ny*q}}
function direction(dx,dy,r,prev='',puzzle=false){if(!(r>0))return '';const x=Math.abs(dx),y=Math.abs(dy),m=Math.hypot(dx,dy);if(m<r*(prev?.17:.29))return '';const h=prev==='left'||prev==='right',vertical=prev==='up'||prev==='down';if(puzzle){if(dy>r*(prev==='down'?.18:.38)&&y>x*(h?1.85:1.45))return 'down';if(x>r*(h?.17:.29)&&x>=y*(h?.61:.95))return dx<0?'left':'right';return ''}if(h&&x>=y*.76&&x>r*.15)return dx<0?'left':'right';if(vertical&&y>=x*.76&&y>r*.15)return dy<0?'up':'down';return x>=y?(dx<0?'left':'right'):(dy<0?'up':'down')}
function bind(base,nub,opts={}){let id=null,dir='',origin=null,frame=0,next=0,disposed=false;const removers=[],on=(n,t,f,o)=>{n.addEventListener(t,f,o);removers.push(()=>n.removeEventListener(t,f,o))};const clock=()=>performance.now();const active=()=>!disposed&&!document.hidden&&base.isConnected&&(opts.active?.()??true);
 function change(d){if(d===dir)return;dir=d;base.dataset.direction=d;next=0;opts.direction?.(d);if(d&&opts.repeat){opts.step?.(d);next=clock()+155}else if(d)opts.step?.(d)}
 function stop(){const was=id;id=null;origin=null;cancelAnimationFrame(frame);frame=0;next=0;change('');opts.vector?.(0,0);base.dataset.held='false';nub.style.transform='translate(0px,0px)';if(was!==null)try{if(base.hasPointerCapture(was))base.releasePointerCapture(was)}catch{}}
 function tick(t){frame=0;if(id===null)return;if(!active()){stop();return}if(dir&&opts.repeat&&next&&t>=next){opts.step?.(dir);next=t+(dir==='down'?50:65)}frame=requestAnimationFrame(tick)}
 function sample(e){if(!origin||!active()){stop();return}const x=e.clientX-origin.x,y=e.clientY-origin.y,r=origin.r,v=vector(x,y,r);nub.style.transform='translate('+v.x+'px,'+v.y+'px)';opts.vector?.(v.vx,v.vy);change(direction(x,y,r,dir,!!opts.puzzle))}
 on(base,'pointerdown',e=>{if(id!==null||!active()||e.button!==0)return;e.preventDefault();const b=base.getBoundingClientRect();if(b.width<1||b.height<1)return;origin={x:b.left+b.width/2,y:b.top+b.height/2,r:Math.min(b.width,b.height)*.32};id=e.pointerId;base.dataset.held='true';try{base.setPointerCapture(id)}catch{}sample(e);if(id!==null&&!frame)frame=requestAnimationFrame(tick)});
 on(window,'pointermove',e=>{if(e.pointerId===id){if(e.pointerType==='mouse'&&!(e.buttons&1)){stop();return}e.preventDefault();sample(e)}},{passive:false});
 for(const t of ['pointerup','pointercancel'])on(window,t,e=>{if(e.pointerId===id)stop()},true);
 on(base,'lostpointercapture',e=>{if(e.pointerId===id)stop()});on(base,'contextmenu',e=>e.preventDefault());
 on(window,'blur',stop);on(window,'pagehide',stop);on(document,'visibilitychange',stop);on(window,'orientationchange',stop);on(window,'resize',stop);if(window.visualViewport)on(window.visualViewport,'resize',stop);on(window,'pageshow',stop);
 return {reset:stop,destroy(){stop();disposed=true;removers.splice(0).forEach(f=>f())}}
}
const api={vector,direction,bind};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineControls74=Object.freeze(api);
})(typeof window==='undefined'?globalThis:window);

/* Responsive controller geometry 78: CSS pixels, real safe area; never infer a phone model. */
(function(root){'use strict';
function layout(w,h,insets={}){
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));const finite=(v)=>Number.isFinite(v)?Math.max(0,v):0;
 const width=Math.max(1,Math.floor(finite(w)-finite(insets.left)-finite(insets.right))),height=Math.max(1,Math.floor(finite(h)-finite(insets.top)-finite(insets.bottom)));
 const landscape=width>height*1.2,short=height<650,compact=width<360;
 const kind=landscape?'landscape':compact?'compact':short?'short':width>=520?'wide':'portrait';
 const stick=landscape?clamp(Math.floor(Math.min(width*.17,height*.32)),76,144):clamp(Math.floor(Math.min(width*.32,height*.19)),76,144);
 const action=clamp(Math.floor(landscape?height*.16:Math.min(width*.16,height*.10)),44,68);
 const gap=compact||height<400?5:8;
 const side=clamp(Math.floor(width*.225),98,192);
 const fire=clamp(Math.floor(Math.min(stick,action*1.4)),56,94);
 return {kind,width,height,landscape,stick,action,gap,side,fire};
}
if(typeof module==='object'&&module.exports){module.exports.layout=layout;return;}
root.OfflineLayout78=Object.freeze({layout});
const doc=root.document,html=doc.documentElement;
let pending=0,probe=null,previous='';
function measure(){pending=0;if(!doc.body)return;
 if(!probe){probe=doc.createElement('div');probe.setAttribute('aria-hidden','true');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';doc.body.append(probe);}
 const s=root.getComputedStyle(probe),v=root.visualViewport,editing=doc.activeElement?.matches('input:not([type=button]):not([type=checkbox]),textarea,[contenteditable=true]');
 const visual=v&&Math.abs(v.scale-1)<.02&&!editing;
 const w=visual?Math.min(html.clientWidth,v.width):html.clientWidth,h=visual?Math.min(root.innerHeight,v.height):root.innerHeight;
 const p=layout(w,h,{top:parseFloat(s.paddingTop),right:parseFloat(s.paddingRight),bottom:parseFloat(s.paddingBottom),left:parseFloat(s.paddingLeft)});
 const key=JSON.stringify([p,Math.floor(h)]);if(key===previous)return;previous=key;
 html.style.setProperty('--fit50-viewport-height',Math.floor(h)+'px');
 html.dataset.fit78=p.kind;
 for(const k of ['stick','action','gap','side','fire'])html.style.setProperty('--fit78-'+k,p[k]+'px');
}
function schedule(){if(!pending)pending=root.requestAnimationFrame(measure);}
root.addEventListener('resize',schedule,{passive:true});root.addEventListener('orientationchange',schedule,{passive:true});root.addEventListener('pageshow',schedule);root.visualViewport?.addEventListener('resize',schedule,{passive:true});doc.addEventListener('focusin',schedule);doc.addEventListener('focusout',schedule);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden){pending=0;schedule()}});if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
})(typeof window==='undefined'?globalThis:window);
