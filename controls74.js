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
 on(window,'blur',stop);on(window,'pagehide',stop);on(document,'visibilitychange',stop);on(window,'orientationchange',stop);on(window,'resize',stop);
 return {reset:stop,destroy(){stop();disposed=true;removers.splice(0).forEach(f=>f())}}
}
const api={vector,direction,bind};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineControls74=Object.freeze(api);
})(typeof window==='undefined'?globalThis:window);
