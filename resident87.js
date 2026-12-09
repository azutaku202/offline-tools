/* Desk Playground: local-only physics, original STAR CORE rig, no speech or network. */
(function(root){
'use strict';
const W=480,MAXZ=115,LO=32,HI=448,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=x=>Number.isFinite(x)?x:0,sign=x=>x<0?-1:1,TAU=Math.PI*2;
function model(random=Math.random){
 const m={x:122,z:0,vx:0,vz:0,target:122,face:1,mode:'idle',clock:0,lastInput:0,nextIdle:3,poseUntil:0,taps:0,tapAt:-100,spin:0,land:0,gait:0,held:null,ball:{x:342,z:0,vx:0,vz:0,angle:0},star:null,score:0,combo:0,time:20,playing:false,finished:false,events:[],particles:[],lastKick:-100};
 function rand(){return clamp(finite(random()),0,.999999)}
 function emit(type,x=m.x,z=m.z,manual=true){if(m.events.length<32)m.events.push({type,x,z,manual});if(['jump','flip','land','kick','star','win'].includes(type)){const n=type==='win'?22:type==='star'||type==='flip'?12:5;for(let i=0;i<n&&m.particles.length<64;i++){const a=rand()*TAU,v=25+rand()*80;m.particles.push({x,z:z+12,vx:Math.cos(a)*v,vz:Math.sin(a)*v+32,life:.3+rand()*.45,max:.75,color:type==='star'||type==='win'?'#f2bc42':type==='flip'?'#84c9dc':'#d1bf99'})}}}
 function wake(){m.lastInput=m.clock;m.nextIdle=m.clock+6;m.poseUntil=0;if(m.mode==='sleep'||m.mode==='dance'||m.mode==='sit')m.mode='idle'}
 function jump(power=1,manual=true){if(m.held)return false;if(m.z>2&&m.vz>0)return false;m.vz=clamp(218*power,145,310);m.mode='jump';emit('jump',m.x,m.z,manual);return true}
 function tap(x,z=0){if(m.held)return;wake();x=clamp(finite(x),LO,HI);z=clamp(finite(z),0,MAXZ);
  const near=Math.abs(x-m.x)<32&&Math.abs(z-(m.z+20))<46;
  if(near){m.taps=m.clock-m.tapAt<.65?Math.min(3,m.taps+1):1;m.tapAt=m.clock;if(m.taps>=3){m.taps=0;m.spin=.7;m.vz=295;m.mode='flip';emit('flip')}else if(!jump(1)){m.spin=.34;emit('flip')}}
  else if(Math.abs(x-m.ball.x)<24&&Math.abs(z-m.ball.z)<35){m.ball.vx=sign(x-m.x)*190;m.ball.vz=175;emit('kick',m.ball.x,m.ball.z)}
  else {m.target=x;m.face=sign(x-m.x);m.mode='walk';if(z>45)jump(1.2)}
 }
 function move(dx){wake();m.target=clamp(m.x+finite(dx),LO,HI);m.face=sign(dx);m.mode='walk'}
 function hold(which,x,z){if(m.held||!['hero','ball'].includes(which))return false;wake();m.held=which;drag(x,z);return true}
 function drag(x,z){if(!m.held)return;const a=m.held==='hero'?m:m.ball;a.x=clamp(finite(x),LO,HI);a.z=clamp(finite(z),0,MAXZ);a.vx=a.vz=0;if(a===m){m.mode='held';m.target=m.x}}
 function release(vx=0,vz=0){if(!m.held)return false;const hero=m.held==='hero',a=hero?m:m.ball;m.held=null;a.vx=clamp(finite(vx),-390,390);a.vz=clamp(finite(vz),-260,290);if(hero){m.target=m.x;m.spin=Math.abs(a.vx)>105?.55:0;m.mode='thrown';if(m.spin)emit('flip')}else emit('kick',a.x,a.z);return true}
 function cancel(){if(!m.held)return;release(0,0)}
 function placeStar(){let x=LO+rand()*(HI-LO);if(Math.abs(x-m.x)<76)x=clamp(x+(m.x<W/2?100:-100),LO,HI);m.star={x,z:25+rand()*56,phase:rand()*TAU}}
 function start(){cancel();m.x=122;m.z=m.vx=m.vz=m.spin=0;m.target=m.x;m.mode='idle';m.score=0;m.combo=0;m.time=20;m.playing=true;m.finished=false;m.particles.length=0;m.lastInput=m.clock;m.nextIdle=m.clock+30;placeStar();emit('start')}
 function stop(){cancel();m.playing=false;m.finished=false;m.star=null;m.time=20;m.combo=0;m.target=m.x;m.nextIdle=m.clock+5}
 function idle(){if(m.playing||m.held||m.z>1||m.clock<m.nextIdle||m.clock-m.lastInput<3)return;const r=rand();m.nextIdle=m.clock+3+rand()*5;if(r<.43){m.target=LO+rand()*(HI-LO);m.mode='walk'}else if(r<.65){m.mode='dance';m.poseUntil=m.clock+2.3}else if(r<.84){m.mode='sleep';m.poseUntil=m.clock+3.2}else if(r<.95){m.mode='sit';m.poseUntil=m.clock+2.2}else jump(.84,false)}
 function physics(a,dt,bounce,hero){if(a.z>0||a.vz!==0){a.vz-=580*dt;a.z+=a.vz*dt;if(a.z>MAXZ){a.z=MAXZ;a.vz=-Math.abs(a.vz)*.35}if(a.z<=0){const speed=-a.vz;a.z=0;a.vz=speed>120?speed*bounce:0;if(hero&&speed>95){m.land=.22;emit('land',a.x,0,m.clock-m.lastInput<4)}if(hero&&a.vz===0){m.mode='idle';m.target=a.x}}}a.x+=a.vx*dt;if(a.x<LO||a.x>HI){a.x=clamp(a.x,LO,HI);a.vx*=-.58;if(hero)m.target=a.x}a.vx*=Math.exp(-(a.z>0?1.3:hero?6:2.3)*dt)}
 function tick(dt){dt=clamp(finite(dt),0,.05);if(!dt)return;m.clock+=dt;m.spin=Math.max(0,m.spin-dt);m.land=Math.max(0,m.land-dt);
  if(m.playing){m.time=Math.max(0,m.time-dt);if(m.time<=0){m.playing=false;m.finished=true;m.star=null;m.mode='dance';m.poseUntil=m.clock+2.5;emit('win')}}
  if(m.poseUntil&&m.clock>=m.poseUntil){m.poseUntil=0;m.mode='idle'}
  idle();
  if(m.held!=='hero'){
   if(m.mode!=='thrown'&&m.mode!=='sleep'&&m.mode!=='dance'&&m.mode!=='sit'){
    const dx=m.target-m.x;if(Math.abs(dx)>3){const wanted=clamp(dx*5,-150,150);m.vx+=(wanted-m.vx)*Math.min(1,dt*12);m.face=sign(dx);if(m.z<1)m.mode='walk'}else if(m.z<1){m.vx*=Math.exp(-dt*14);if(m.mode==='walk')m.mode='idle'}
   }
   physics(m,dt,.31,true);m.gait+=Math.abs(m.vx)*dt*.10;
  }
  const b=m.ball;if(m.held!=='ball'){physics(b,dt,.62,false);b.angle+=b.vx*dt/10;
   const dx=b.x-m.x,near=Math.abs(dx)<25&&Math.abs(b.z-m.z)<25;
   if(near&&m.held!=='hero'&&Math.abs(m.vx)>25&&m.clock-m.lastKick>.4){m.lastKick=m.clock;b.vx=sign(m.vx)*(150+Math.abs(m.vx)*.55);b.vz=135;emit('kick',b.x,b.z,m.clock-m.lastInput<4)}
  }
  if(m.playing&&m.star&&m.held!=='hero'&&Math.abs(m.star.x-m.x)<25&&Math.abs(m.star.z-m.z-24)<29){m.score++;m.combo++;emit('star',m.star.x,m.star.z);placeStar()}
  for(let i=m.particles.length-1;i>=0;i--){const p=m.particles[i];p.life-=dt;if(p.life<=0){m.particles.splice(i,1);continue}p.x+=p.vx*dt;p.z+=p.vz*dt;p.vz-=170*dt}
 }
 function step(dt){let remain=clamp(finite(dt),0,.25);while(remain>1e-8){const q=Math.min(remain,1/120);tick(q);remain-=q}}
 return {m,tap,move,jump,hold,drag,release,cancel,start,stop,step};
}
function star(g,x,y,r,angle,color){g.save();g.translate(x,y);g.rotate(angle);g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;if(i)g.lineTo(Math.cos(a)*k,Math.sin(a)*k);else g.moveTo(Math.cos(a)*k,Math.sin(a)*k)}g.closePath();g.fillStyle=color;g.fill();g.strokeStyle='#926827';g.lineWidth=1.4;g.stroke();g.restore()}
function ellipse(g,x,y,rx,ry,color){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);g.fillStyle=color;g.fill()}
function render(g,H,m,rig,C,look,{expanded=false,quiet=false,theme='wood'}={}){
 const floor=H-18,zScale=expanded?1:.67,t=quiet?0:m.clock,scale=expanded?.95:.73;g.clearRect(0,0,W,H);
 const colors={wood:['#f6f1e4','#e4d4ba','#ae9270'],space:['#e6eaf8','#c2cfe5','#899bb9'],japan:['#edf0d9','#d6ddaf','#a6ae79'],retro:['#f3e5ef','#dfc6d9','#b08cae'],minimal:['#f0f4f2','#d9e4df','#91a89b'],adventure:['#e9efdf','#cad8b4','#8fa37b']}[theme]||['#f6f1e4','#e4d4ba','#ae9270'];
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,colors[0]);bg.addColorStop(1,colors[1]);g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=colors[1];g.fillRect(0,floor,W,H-floor);g.strokeStyle=colors[2];g.lineWidth=1;g.beginPath();g.moveTo(0,floor);g.lineTo(W,floor);g.stroke();
 // A small obstacle-free tabletop, a cushion and wooden blocks. Purely decorative.
 g.fillStyle='#c4ae8d';g.fillRect(23,floor-12,34,12);g.fillStyle='#e8d6b6';g.fillRect(26,floor-15,28,6);g.fillStyle='#b6c4a8';g.fillRect(421,floor-20,25,20);g.fillStyle='#cf9a78';g.fillRect(446,floor-10,15,10);
 const b=m.ball,by=floor-12-b.z*zScale;ellipse(g,b.x,floor+1,13,4,'#473b3229');g.save();g.translate(b.x,by);g.rotate(b.angle);const ball=g.createRadialGradient(-4,-5,1,0,0,13);ball.addColorStop(0,'#ffefb6');ball.addColorStop(.55,'#eeb660');ball.addColorStop(1,'#b76d45');ellipse(g,0,0,12,12,ball);g.strokeStyle='#fff7da';g.lineWidth=2;g.beginPath();g.moveTo(-10,-5);g.quadraticCurveTo(2,4,10,5);g.stroke();g.restore();
 if(m.star){const s=m.star,sy=floor-s.z*zScale-8;ellipse(g,s.x,sy,20,20,'#f6c45330');star(g,s.x,sy,13,quiet?0:Math.sin(t*3+s.phase)*.18,'#ffd469')}
 if(rig&&C){const sleeping=m.mode==='sleep',dance=m.mode==='dance',held=m.mode==='held',thrown=m.mode==='thrown',move=Math.min(1,Math.abs(m.vx)/100),yaw=m.spin>0?t*13:move>.15?(m.face>0?.48:Math.PI-.48):Math.PI/2;
  const animT=quiet?0:t,lean=held?-.12:thrown?clamp(m.vx/900,-.4,.4):dance?Math.sin(animT*11)*.12:sleeping?-.42:0;
  g.save();if(sleeping){g.translate(m.x,floor);g.rotate(-.37);g.translate(-m.x,-floor)}
  rig.draw(g,{x:m.x,y:floor-2,anim:{scarfYaw:yaw},ftPalette:C.palette(look),jumpZ:m.z*zScale,spinAngle:yaw,spinTime:0,jumpStrike:m.spin>.08&&m.z>0,airFlipDir:m.face,airFlip:1-m.spin/.7},{yaw,fx:Math.cos(yaw),fy:Math.sin(yaw),m:quiet?0:move,run:move>.7?1:0,gait:m.gait,q:0,sw:0,progress:0,hit:0,land:m.land*2,dash:0,burstQ:dance?.3:0,spin:m.spin>.08,sx:1+m.land*.6,sy:sleeping?.72:1-m.land*.5,z:m.mode==='sit'?19:27,lean,ox:0,oy:quiet?0:dance?Math.sin(t*10)*2:sleeping?Math.sin(t*2)*1.3:0,scale,fear:held||thrown?.35:0},animT,animT,0,null,null);g.restore();
  if(sleeping&&!quiet){for(let i=0;i<3;i++){const k=(t*.6+i/3)%1,x=m.x+23+k*20,y=floor-43-k*21;g.save();g.globalAlpha=1-k;g.strokeStyle='#516c85';g.lineWidth=2;g.beginPath();g.moveTo(x-3,y);g.lineTo(x+3,y);g.lineTo(x-3,y+6);g.lineTo(x+3,y+6);g.stroke();g.restore()}}
 }else{ellipse(g,m.x,floor-22-m.z*zScale,19,21,'#63a9b7');ellipse(g,m.x+6,floor-25-m.z*zScale,3,5,'#203f55')}
 if(!quiet){for(const p of m.particles){g.globalAlpha=clamp(p.life/.3,0,1);ellipse(g,p.x,floor-p.z*zScale,2.4,2.4,p.color)}g.globalAlpha=1}
}
const api={model,render,W,MAXZ};if(typeof module==='object'&&module.exports){module.exports=api;return}
const doc=root.document;if(!doc)return;let active=null;
const make=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
function button(txt,fn){const b=make('button','r87-control',txt);b.type='button';b.addEventListener('click',fn);return b}
function bestRead(){try{return clamp(Math.floor(Number(root.localStorage.getItem('offline-resident87-best'))||0),0,9999)}catch{return 0}}
function bestWrite(v){try{root.localStorage.setItem('offline-resident87-best',String(v))}catch{}}
function mount(stage){
 if(active?.stage===stage){active.sync();return}
 if(active){active.dispose();active=null}
 if(!stage||stage.hasAttribute('data-zone'))return;
 const plane=stage.querySelector('.desk-plane');if(!plane)return;
 const toy=model(),m=toy.m,box=make('section','resident87');box.setAttribute('aria-label','机の住人の遊び場');const bar=make('div','r87-bar'),name=make('strong','r87-name','机の住人'),status=make('span','r87-status',''),toggle=button('遊ぶ',()=>expand(!expanded));toggle.setAttribute('aria-expanded','false');bar.append(name,status,toggle);
 const cv=make('canvas','r87-canvas');cv.width=W;cv.height=138;cv.tabIndex=0;cv.setAttribute('aria-label','リオの遊び場。タップで移動・ジャンプ、ドラッグで持ち上げる。キーボードは左右キーとスペース。');
 const controls=make('div','r87-actions'),challenge=button('★ 星あつめ',()=>{if(m.playing){toy.stop()}else{toy.start()}sound(m.playing?'go':'back');updateStatus();wake()});const jumpBtn=button('ジャンプ',()=>{toy.jump();wake()});const reset=button('リセット',()=>{toy.stop();m.x=122;m.z=m.vx=m.vz=0;m.target=m.x;m.ball={x:342,z:0,vx:0,vz:0,angle:0};m.particles.length=0;m.mode='idle';m.spin=0;updateStatus();wake()});controls.append(challenge,jumpBtn,reset);controls.hidden=true;box.append(bar,cv,controls);plane.append(box);
 let expanded=false,visible=true,disposed=false,frame=0,timer=0,last=0,press=null,best=bestRead(),dirty=true,ctx=cv.getContext('2d'),intersect=null,observer=null,look=null,signature='',lastLook=-Infinity;
 const reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
 function rich(){return !reduce.matches&&doc.documentElement.dataset.ui41Motion==='rich'}
 function allowed(){return !disposed&&stage.isConnected&&!doc.hidden&&!stage.hidden&&!stage.closest('#home')?.hidden&&!doc.body.classList.contains('emergency33')&&doc.documentElement.dataset.desk78Companion!=='false'}
 function sound(k){root.OfflineSound?.play(k)}
 function updateStatus(){if(m.score>best&&m.finished){best=m.score;bestWrite(best)}const s=m.playing?'★ '+m.score+'　'+Math.ceil(m.time)+'秒':m.finished?'★ '+m.score+'　最高 '+best:expanded?'最高 '+best:'';if(status.textContent!==s)status.textContent=s;const label=m.playing?'終了':'★ 星あつめ';if(challenge.textContent!==label)challenge.textContent=label}
 function paint(){if(!ctx)return;if(!look||m.clock-lastLook>2){lastLook=m.clock;look=root.OfflineCharacter78?.selected()||root.OfflineCharacter78?.defaults}const quiet=!rich();render(ctx,cv.height,m,root.StarCoreRig,root.OfflineCharacter78,look,{expanded,quiet,theme:doc.documentElement.dataset.desk78Theme});dirty=false}
 function stopLoop(){if(timer)clearTimeout(timer);if(frame)root.cancelAnimationFrame(frame);timer=frame=0;last=0}
 function schedule(){if(disposed||timer||frame||!allowed()||!visible)return;const activePlay=expanded||press||m.clock-m.lastInput<3&&m.lastInput>0||m.z>1||Math.abs(m.ball.vx)>5||m.ball.z>0;if(!rich()&&!activePlay&&!dirty)return;
  if(activePlay)frame=root.requestAnimationFrame(tick);else timer=setTimeout(()=>{timer=0;frame=root.requestAnimationFrame(tick)},83)
 }
 function tick(now){frame=0;if(!allowed()||!visible){last=0;return}const dt=last?Math.min(.12,(now-last)/1000):1/60;last=now;if(rich()||expanded||press||m.z>0||Math.abs(m.ball.vx)>3||m.ball.z>0||m.clock-m.lastInput<3&&m.lastInput>0)toy.step(dt);for(const e of m.events.splice(0)){if(!e.manual)continue;const k={jump:'jump',flip:'dash',land:'land',kick:'rubberHit',star:'coin',win:'clear',start:'go'}[e.type];if(k)sound(k)}updateStatus();paint();schedule()}
 function wake(){dirty=true;paint();schedule()}
 function expand(on){expanded=on;box.dataset.expanded=String(on);controls.hidden=!on;toggle.textContent=on?'閉じる':'遊ぶ';toggle.setAttribute('aria-expanded',String(on));cv.height=on?224:138;last=0;if(!on){toy.stop();press=null}updateStatus();wake()}
 function coord(e){const r=cv.getBoundingClientRect();if(!r.width||!r.height)return {x:m.x,z:0};const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*cv.height/r.height;return {x,z:clamp((cv.height-18-y)/(expanded?1:.67),0,MAXZ)}}
 function pointerDown(e){if(e.button!==0||e.isPrimary===false||press)return;const p=coord(e),hero=Math.abs(p.x-m.x)<34&&Math.abs(p.z-m.z-22)<48,ball=Math.abs(p.x-m.ball.x)<25&&Math.abs(p.z-m.ball.z)<27;
  press={id:e.pointerId,from:p,last:p,t:e.timeStamp,vx:0,vz:0,which:hero?'hero':ball?'ball':null,dragging:false};if(expanded){e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}}wake()}
 function pointerMove(e){if(!press||e.pointerId!==press.id)return;const p=coord(e),q=press;if(!q.dragging&&q.which&&Math.hypot(p.x-q.from.x,p.z-q.from.z)>7){q.dragging=toy.hold(q.which,p.x,p.z);try{cv.setPointerCapture(e.pointerId)}catch{}}
  if(q.dragging){if(e.cancelable)e.preventDefault();const dt=clamp((e.timeStamp-q.t)/1000,.012,.15);q.vx=(p.x-q.last.x)/dt;q.vz=(p.z-q.last.z)/dt;toy.drag(p.x,p.z);wake()}q.last=p;q.t=e.timeStamp}
 function pointerEnd(e,cancel=false){if(!press||e.pointerId!==press.id)return;const q=press;press=null;if(q.dragging){const age=e.timeStamp-q.t;toy.release(cancel||age>140?0:q.vx,cancel||age>140?0:q.vz)}else if(!cancel){const p=coord(e);toy.tap(p.x,p.z)}try{cv.releasePointerCapture(e.pointerId)}catch{}wake()}
 cv.addEventListener('pointerdown',pointerDown);cv.addEventListener('pointermove',pointerMove,{passive:false});cv.addEventListener('pointerup',e=>pointerEnd(e));cv.addEventListener('pointercancel',e=>pointerEnd(e,true));cv.addEventListener('lostpointercapture',e=>pointerEnd(e,true));cv.addEventListener('pointerleave',e=>{if(press&&!press.dragging&&!expanded)pointerEnd(e,true)});cv.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();toy.move(e.key==='ArrowLeft'?-80:80)}else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(e.repeat)return;toy.jump()}else return;wake()});
 function sync(){const show=allowed();box.hidden=doc.documentElement.dataset.desk78Companion==='false';if(!show||!visible){if(press){press=null;toy.cancel()}stopLoop();return}dirty=true;paint();schedule()}
 if(root.IntersectionObserver){intersect=new root.IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync()});intersect.observe(box)}
 observer=new MutationObserver(sync);observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-ui41-motion','data-desk78-companion','data-desk78-theme']});observer.observe(stage,{attributes:true,attributeFilter:['hidden']});const home=stage.closest('#home');if(home)observer.observe(home,{attributes:true,attributeFilter:['hidden']});observer.observe(doc.body,{attributes:true,attributeFilter:['class']});
 doc.addEventListener('visibilitychange',sync);root.addEventListener('pageshow',sync);root.addEventListener('pagehide',stopLoop);reduce.addEventListener?.('change',sync);
 function dispose(){disposed=true;stopLoop();toy.cancel();intersect?.disconnect();observer?.disconnect();doc.removeEventListener('visibilitychange',sync);root.removeEventListener('pageshow',sync);root.removeEventListener('pagehide',stopLoop);reduce.removeEventListener?.('change',sync);box.remove()}
 active={stage,sync,dispose};updateStatus();sync();
}
root.OfflineResident87=Object.freeze({...api,mount});
})(typeof window==='undefined'?globalThis:window);
