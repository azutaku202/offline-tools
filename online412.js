/* OFFLINE 4.1.12 - authoritative two-player arcade matches. No new assets. */
(function(root){'use strict';
const names={'爆発王':'bomber','ピンボール':'pinball','ブロック崩し':'breakout'},STEP=1/180,LEASE=.45,TIMEOUT=2,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const seedRng=seed=>{let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}};
const neutral=()=>({left:false,right:false,charge:false,x:0,y:0,target:null});
function newMatch(kind,A,seed=Date.now()>>>0){
 if(!['bomber','breakout','pinball'].includes(kind))throw Error('Unknown game');
 const models=kind==='bomber'?[A.bomberModel({mode:'duel',online:true,time:150,random:seedRng(seed)})]:[0,1].map(()=>kind==='pinball'?A.pinballModel({balls:3,mode:'score'}):A.breakoutModel({mode:'endless',random:seedRng(seed)}));
 return {kind,models,inputs:[neutral(),neutral()],seq:[-1,-1],act:[0,0],queued:[false,false],visible:[false,false],last:[-Infinity,-Infinity],phase:'waiting',countdown:3,remaining:kind==='bomber'?150:90,winner:null,rev:0,eventId:0,history:[[],[]],acc:0,resumeSince:null}
}
function input(g,slot,d,now){
 if(slot!==0&&slot!==1||!d||d.t!=='arc-input'||!Number.isSafeInteger(d.seq)||d.seq<0||d.seq<=g.seq[slot]||!Number.isSafeInteger(d.act)||d.act<g.act[slot]||typeof d.visible!=='boolean'||!Number.isFinite(now))return false;
 const q=d.control;if(!q||typeof q!=='object')return false;
 const x=q.x===1?1:q.x===-1?-1:0,y=x?0:q.y===1?1:q.y===-1?-1:0;
 g.inputs[slot]={left:q.left===true,right:q.right===true,charge:q.charge===true,x,y,target:Number.isFinite(q.target)?clamp(q.target,0,360):null};
 g.seq[slot]=d.seq;g.last[slot]=now;g.visible[slot]=d.visible;
 if(d.act>g.act[slot]&&g.phase==='playing'&&d.visible)g.queued[slot]=true;
 g.act[slot]=d.act;
 if(!d.visible){g.inputs[slot]=neutral();g.queued[slot]=false}
 return true
}
function collect(g){
 for(let i=0;i<g.models.length;i++){const h=g.history[i];for(const e of g.models[i].events.splice(0))h.push({...e,seq:++g.eventId});if(h.length>64)h.splice(0,h.length-64)}
}
function end(g,winner){g.winner=winner;g.phase='done';g.queued.fill(false);g.rev++}
function advance(g,dt,now){
 if(g.phase==='done')return;
 if(!g.visible.every(Boolean)||g.last.some(t=>now-t>TIMEOUT)){g.phase=g.countdown>0?'waiting':'paused';g.resumeSince=null;g.acc=0;g.queued.fill(false);g.inputs=[neutral(),neutral()];g.rev++;return}
 if(g.phase==='paused'){g.queued.fill(false);g.inputs=[neutral(),neutral()];g.acc=0;if(g.last.some(t=>now-t>LEASE)){g.resumeSince=null;g.rev++;return}g.resumeSince??=now;if(now-g.resumeSince<.75){g.rev++;return}g.resumeSince=null;}
 if(g.countdown>0){g.phase='countdown';g.countdown=Math.max(0,g.countdown-dt);g.queued.fill(false);collect(g);g.rev++;return}
 g.phase='playing';g.acc+=clamp(dt,0,.12);let steps=0;
 while(g.acc>=STEP&&steps++<24&&g.phase==='playing'){
  g.acc-=STEP;
  for(let i=0;i<2;i++){
   const q=now-g.last[i]<=LEASE?g.inputs[i]:neutral(),m=g.models[g.kind==='bomber'?0:i],act=g.queued[i]&&now-g.last[i]<=LEASE;g.queued[i]=false;
   if(g.kind==='bomber'){m.controls[i]=[q.x,q.y];if(act)m.place(i)}
   else if(!m.done){m.left=q.left;m.right=q.right;if(g.kind==='pinball')m.plunger=q.charge;else if(q.target!==null)m.target=q.target;if(act)m.launch()}
  }
  for(const m of g.models)m.step(STEP);
  if(g.kind==='bomber'){const m=g.models[0];g.remaining=m.clock;if(m.done){const alive=m.players.filter(p=>p.alive);end(g,alive.length===1?alive[0].id:-1)}}
  else{g.remaining=Math.max(0,g.remaining-STEP);if(!g.remaining||g.models.every(m=>m.done)){const [a,b]=g.models;end(g,a.score===b.score?-1:a.score>b.score?0:1)}}
 }
 collect(g);g.rev++
}
function snapshot(g,slot){
 const m=g.models[g.kind==='bomber'?0:slot],state=JSON.parse(JSON.stringify(m,(k,v)=>k==='hidden'||k==='events'||k==='controls'||k==='trail'||k==='plan'||k==='pass'?undefined:v instanceof Map?[...v]:v instanceof Set?[...v]:v));
 return {t:'arc-state',kind:g.kind,rev:g.rev,phase:g.phase,countdown:g.countdown,remaining:g.remaining,winner:g.winner,ack:g.act[slot],state,events:g.history[g.kind==='bomber'?0:slot].slice(),scores:g.kind==='bomber'?m.players.map(p=>({alive:p.alive,range:p.range,capacity:p.capacity,speed:p.speed})):g.models.map(p=>({score:p.score,stock:p.stock,done:p.done}))}
}
function decode(d,kind){
 if(!d||d.t!=='arc-state'||d.kind!==kind||!Number.isSafeInteger(d.rev)||!['waiting','countdown','playing','paused','done'].includes(d.phase)||!Number.isFinite(d.remaining)||!Number.isFinite(d.countdown)||!Array.isArray(d.events)||d.events.length>64||!Array.isArray(d.scores)||d.scores.length!==2||!d.state||d.state.kind!==kind)return null;
 const m=d.state;
 if(kind==='bomber'){if(m.W!==351||m.H!==297||!Array.isArray(m.players)||m.players.length!==2||!Array.isArray(m.board)||m.board.length!==143||!Array.isArray(m.items)||!Array.isArray(m.flames)||!Array.isArray(m.bombs))return null;m.items=new Map(m.items);m.flames=new Map(m.flames)}
 else if(m.W!==360||m.H!==(kind==='pinball'?570:500)||!Array.isArray(m.balls)||!Array.isArray(kind==='pinball'?m.rails:m.bricks))return null;
 return d
}
function mount(ctx,name,board,msg,status,beep){
 const A=root.OfflineArcade418,kind=names[name],slot=ctx.slot,dc=ctx.links[0]?.dc;if(!A||!kind||!dc||(slot!==0&&slot!==1))throw Error('対戦を初期化できません');
 const host=slot===0,g=host?newMatch(kind,A):null,clean=[],held=new Map(),keys=new Set(),control=neutral();
 let stickCtl=null;const holdResets=[];let live=true,seq=0,act=0,remote=null,received=0,rev=-1,lastEvent=0,prev=performance.now(),raf=0,packetTimer=0,tick=0,lastPacket=0,latestPhase='waiting',lastFrame=0,drag=null,doneAt=null;
 const el=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
 const on=(n,t,f,o)=>{n.addEventListener(t,f,o);clean.push(()=>n.removeEventListener(t,f,o))};
 const reduce=()=>!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const fx=A.effects418(reduce),core=kind==='bomber'?A.starCore420(reduce):null;
 const W=kind==='bomber'?351:360,H=kind==='bomber'?297:kind==='pinball'?570:500;
 board.classList.add('arc412-board');board.replaceChildren();const wrap=el('section');wrap.className='arc412';const hud=el('div');hud.className='arc412-hud';hud.setAttribute('role','status');
 const time=el('strong','接続中…'),scores=el('div'),hint=el('p',kind==='bomber'?'方向ボタンで移動・爆弾で対戦。青がP1、赤がP2。':kind==='pinball'?'左右フリッパー、発射は長押し。90秒間のスコア対決。':'画面をドラッグしてパドル操作。90秒間のスコア対決。');
 hint.className='arc412-hint';hud.append(time,scores);const canvas=el('canvas');canvas.setAttribute('aria-label',name+'の対戦画面');canvas.style.aspectRatio=W+'/'+H;
 const density=clamp(root.devicePixelRatio||1,1,2);canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);const c=canvas.getContext('2d');if(!c)throw Error('Canvasが使用できません');
 const controls=el('div');controls.className='arc412-controls';wrap.append(hud,canvas,controls,hint);board.append(wrap);
 const send=d=>{if(!live||dc.readyState!=='open'||(dc.bufferedAmount||0)>100000)return false;try{dc.send(JSON.stringify(d));return true}catch{return false}};
 function active(){return live&&latestPhase==='playing'&&!document.hidden&&dc.readyState==='open'}
 function recompute(){const vals=[...held.values(),...keys];control.left=vals.includes('left');control.right=vals.includes('right');control.charge=vals.includes('charge');const dir=[...vals].reverse().find(x=>['left','right','up','down'].includes(x));control.x=dir==='left'?-1:dir==='right'?1:0;control.y=dir==='up'?-1:dir==='down'?1:0;if(kind==='breakout'&&(control.left||control.right))control.target=null}
 function packet(){if(!live)return;const d={t:'arc-input',seq:++seq,act,visible:!document.hidden,control:{...control}};if(host)input(g,0,d,performance.now()/1000);else send(d)}
 function action(){if(!active())return;act++;packet();try{beep()}catch{}}
 function clear(){stickCtl?.reset();for(const fn of holdResets)fn();held.clear();keys.clear();drag=null;Object.assign(control,neutral());packet()}
 function hold(label,what){const b=el('button',label);b.type='button';controls.append(b);let pid=null;holdResets.push(()=>{const was=pid;pid=null;held.delete(b);if(was!==null)try{if(b.hasPointerCapture(was))b.releasePointerCapture(was)}catch{}});on(b,'pointerdown',e=>{if(!active()||pid!==null)return;e.preventDefault();pid=e.pointerId;try{b.setPointerCapture(pid)}catch{}held.set(b,what);recompute();packet()});
  const release=(e,fire)=>{if(e.pointerId!==pid)return;pid=null;const had=held.delete(b);recompute();if(had&&what==='charge'&&fire)action();else packet()};on(root,'pointerup',e=>release(e,true),true);on(root,'pointercancel',e=>release(e,false),true);on(b,'lostpointercapture',e=>release(e,false));
  on(b,'keydown',e=>{if(!active()||![' ','Enter'].includes(e.key)||e.repeat)return;e.preventDefault();held.set(b,what);recompute();packet()});on(b,'keyup',e=>{if(![' ','Enter'].includes(e.key))return;e.preventDefault();const had=held.delete(b);recompute();if(had&&what==='charge')action();else packet()});on(b,'blur',()=>{pid=null;held.delete(b);recompute();packet()});return b}
 function fire(label){const b=el('button',label);b.type='button';b.className='arc412-fire';b.onclick=action;controls.append(b)}
 if(kind==='bomber'&&root.OfflineControls74){controls.classList.add('online-controller74');const base=el('div'),nub=el('i');base.className='online-stick74';base.setAttribute('aria-label','移動スティック');nub.className='online-nub74';base.append(nub);const left=el('div');left.className='online-left77';left.append(el('strong','移動'),base);controls.append(left);stickCtl=root.OfflineControls74.bind(base,nub,{active,direction:d=>{if(d)held.set(base,d);else held.delete(base);recompute();packet()}});clean.push(()=>stickCtl.destroy());fire('爆弾を置く')}else if(kind==='bomber'){hold('▲','up');hold('◀','left');hold('▼','down');hold('▶','right');fire('爆弾を置く')}
 else if(kind==='pinball'){hold('左フリッパー','left');hold('長押しで発射','charge');hold('右フリッパー','right')}
 else{controls.append(el('p','盤面を左右になぞって移動'));fire('ボールを発射');const pos=e=>{const r=canvas.getBoundingClientRect();if(r.width>0){control.target=clamp((e.clientX-r.left)/r.width*W,0,W);packet()}};on(canvas,'pointerdown',e=>{if(!active()||drag!==null)return;e.preventDefault();drag=e.pointerId;try{canvas.setPointerCapture(drag)}catch{}pos(e)});on(canvas,'pointermove',e=>{if(e.pointerId===drag){e.preventDefault();pos(e)}});for(const t of ['pointerup','pointercancel','lostpointercapture'])on(canvas,t,e=>{if(e.pointerId===drag)drag=null})}
 const keyFor=k=>({ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',' ':'charge'})[k];
 on(document,'keydown',e=>{if(!active()||/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target?.tagName||''))return;const k=keyFor(e.key);if(!k)return;e.preventDefault();if(k==='charge'&&kind!=='pinball'){if(!e.repeat)action();return}keys.add(k);recompute();packet()});
 on(document,'keyup',e=>{const k=keyFor(e.key);if(!keys.delete(k))return;e.preventDefault();recompute();if(k==='charge'&&kind==='pinball')action();else packet()});
 on(root,'blur',clear);on(document,'visibilitychange',clear);on(root,'orientationchange',clear);on(root,'pagehide',clear);
 function receive(e){if(!live)return;try{const d=JSON.parse(e.data);if(host){input(g,1,d,performance.now()/1000)}else{if(!Number.isSafeInteger(d.rev)||d.rev<=rev)return;const v=decode(d,kind);if(v){remote=v;received=performance.now();rev=v.rev}}}catch{}}
 function stop(){if(!live)return;live=false;clearInterval(packetTimer);clearInterval(tick);cancelAnimationFrame(raf);for(const f of clean.splice(0))f();if(dc.onmessage===receive)dc.onmessage=null;if(dc.onclose===lost)dc.onclose=null;for(const b of controls.querySelectorAll('button'))b.disabled=true;board.classList.remove('arc412-board')}
 function lost(){stop();window.dispatchEvent(new CustomEvent('offline-online-bgm-scene',{detail:'lobby'}));msg.textContent='通信が切断されました。対戦を終了して再接続してください。';status('対戦相手との通信が切断されました')}
 dc.onmessage=receive;dc.onclose=lost;
 function phase(p){if(p!==latestPhase){latestPhase=p;window.dispatchEvent(new CustomEvent('offline-online-bgm-scene',{detail:p==='done'?'result':p==='playing'?'play':p==='paused'?'pause':'title'}));if(p!=='playing')clear();for(const b of controls.querySelectorAll('button'))b.disabled=p!=='playing'}}
 for(const b of controls.querySelectorAll('button'))b.disabled=true;
 function present(d,now){
  const m=d.state;if(!m)return;phase(d.phase);if(d.phase==='done'){if(doneAt===null){doneAt=now;window.dispatchEvent(new CustomEvent('offline-result50',{detail:{kind,winner:d.winner,stats:kind==='bomber'?[]:d.scores.map((p,i)=>[i===slot?'あなた':'対戦相手',p.score])}}))}ctx.rank?.report(d.winner);}else doneAt=null;time.textContent=d.phase==='done'?(d.winner===-1?'引き分け':d.winner===slot?'あなたの勝ち！':'相手の勝ち'):d.phase==='countdown'?'開始まで '+Math.ceil(d.countdown):d.phase==='waiting'?'対戦相手の準備を待っています':d.phase==='paused'?'通信・画面復帰を待っています':'残り '+Math.ceil(d.remaining)+' 秒';
  scores.textContent=d.scores.map((s,i)=>(i===slot?'自分':'相手')+' '+(kind==='bomber'?(s.alive?'生存 / 火力 '+s.range:'撃破'):s.score+' 点 / 残機 '+s.stock)).join('　｜　');
  msg.textContent=d.phase==='playing'?'オンライン対戦中':time.textContent;
  for(const e of d.events){if(!Number.isSafeInteger(e.seq)||e.seq<=lastEvent)continue;lastEvent=e.seq;if(!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;const boom=e.type==='explode'||e.type==='chain',hit=['brick','break','flipper','hit','ko','pickup','launch','paddle','crate'].includes(e.type);if(boom||hit){const chip=e.type==='crate'||e.type==='break';fx.emit(e.x,e.y,boom?'#e5ecff':chip?'#e5c5a0':'#80e4ff',boom?46:chip?24:14,boom?58:32,boom?240:170,boom?1.6:chip?.65:.55,chip?'chip':'spark')}if(core){const k=e.type==='explode'?'blast':e.type==='crate'?'crush':e.type==='walk'?'step':e.type==='kick'?'intercept':null;if(k)core.emit(k,e.x,e.y)}if(e.type==='points')fx.label(clamp(e.x,25,W-25),clamp(e.y,20,H-20),'+'+e.n,'#ffe8a3',13)}
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);A.drawOnlineFrame(c,m,reduce(),slot,fx,core,{ahead:!host&&d.phase==='playing'?clamp((now-received)/1000,0,.075):0,after:doneAt===null?0:clamp((now-doneAt)/1000,0,1.2)});fx.border(c,W,H)
 }
 function frame(now){if(!live)return;try{const dt=lastFrame?Math.min(.05,(now-lastFrame)/1000):0;lastFrame=now;fx.step(dt);core?.step(dt);
  if(dc.readyState!=='open'){lost();return}
  if(host){const d=snapshot(g,0);d.state=g.models[0];present(d,now)}
  else if(remote){if(now-received>1800){phase('paused');time.textContent='通信を再同期中…';msg.textContent=time.textContent}else present(remote,now)}
  else if(now-received>5000){msg.textContent='開始データを待っています。通信環境をご確認ください。'}
 }catch(err){stop();msg.textContent='対戦画面のエラー：'+err.message;return}raf=requestAnimationFrame(frame)}
 received=performance.now();packet();packetTimer=setInterval(packet,80);
 if(host){tick=setInterval(()=>{if(!live)return;const now=performance.now(),dt=Math.min(.12,(now-prev)/1000);prev=now;advance(g,dt,now/1000);if(now-lastPacket>=55){lastPacket=now;send(snapshot(g,1))}},1000/60)}
 raf=requestAnimationFrame(frame);return stop
}
const api={names,newMatch,input,advance,snapshot,decode,mount};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineOnline412=api
})(typeof window==='object'?window:globalThis);
