/* OFFLINE 4.1.11 online games and shared hockey recovery */
(function(root){'use strict';
const pieceNames={K:'玉',R:'飛',B:'角',G:'金',S:'銀',N:'桂',L:'香',P:'歩','+R':'龍','+B':'馬','+S':'成銀','+N':'成桂','+L':'成香','+P':'と'};const handKinds=['R','B','G','S','N','L','P'];const baseKind=k=>k.replace('+','');const shSide=s=>s===1?'先手':'後手';const shCoord=i=>`${9-i%9}${'一二三四五六七八九'[Math.floor(i/9)]}`;
function shInitial(){const a=Array(81).fill(null),row=['L','N','S','G','K','G','S','N','L'];for(let x=0;x<9;x++){a[x]={s:-1,k:row[x]};a[72+x]={s:1,k:row[x]};a[18+x]={s:-1,k:'P'};a[54+x]={s:1,k:'P'}}a[10]={s:-1,k:'R'};a[16]={s:-1,k:'B'};a[64]={s:1,k:'B'};a[70]={s:1,k:'R'};return {a,h:{1:{},'-1':{}},s:1}}
function shTargets(a,i){const q=a[i];if(!q)return [];const {k,s}=q,x=i%9,y=Math.floor(i/9),f=-s,res=[];function go(dx,dy,slide=false){let xx=x+dx,yy=y+dy;while(xx>=0&&xx<9&&yy>=0&&yy<9){let j=yy*9+xx,p=a[j];if(p?.s===s)break;res.push(j);if(p||!slide)break;xx+=dx;yy+=dy}}const gold=()=>{for(const d of [[-1,f],[0,f],[1,f],[-1,0],[1,0],[0,-f]])go(...d)};if(k==='K'){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)go(dx,dy)}else if(k==='G'||['+P','+L','+N','+S'].includes(k))gold();else if(k==='S'){for(const d of [[0,f],[-1,f],[1,f],[-1,-f],[1,-f]])go(...d)}else if(k==='N'){go(-1,2*f);go(1,2*f)}else if(k==='L')go(0,f,true);else if(k==='P')go(0,f);else if(k==='R'||k==='+R'){for(const d of [[1,0],[-1,0],[0,1],[0,-1]])go(...d,true);if(k==='+R')for(const dx of [-1,1])for(const dy of [-1,1])go(dx,dy)}else if(k==='B'||k==='+B'){for(const dx of [-1,1])for(const dy of [-1,1])go(dx,dy,true);if(k==='+B')for(const d of [[1,0],[-1,0],[0,1],[0,-1]])go(...d)}return res}
function shCheck(a,s){const k=a.findIndex(p=>p?.s===s&&p.k==='K');return k<0||a.some((p,i)=>p?.s===-s&&shTargets(a,i).includes(k))}function shDead(k,s,i){const r=Math.floor(i/9),d=s===1?r:8-r;return (k==='P'||k==='L')&&d===0||k==='N'&&d<=1}function shZone(s,i){return s===1?i<27:i>=54}function shApply(st,m){const a=st.a.slice(),h={1:{...st.h[1]},'-1':{...st.h[-1]}},s=st.s;if(m.drop){h[s][m.drop]--;a[m.to]={s,k:m.drop}}else{const p=a[m.from],cap=a[m.to];if(cap){const k=baseKind(cap.k);h[s][k]=(h[s][k]||0)+1}a[m.from]=null;a[m.to]={s,k:m.promote?'+'+p.k:p.k}}return {a,h,s:-s}}
function* shMoves(st,filter=null,skipPawnMate=false){const {a,h,s}=st;for(let i=0;i<81;i++){const p=a[i];if(p?.s!==s||filter&&(filter.drop||filter.from!==i))continue;for(const j of shTargets(a,i)){if(a[j]?.k==='K')continue;const may=!p.k.startsWith('+')&&p.k!=='K'&&p.k!=='G'&&(shZone(s,i)||shZone(s,j)),must=shDead(p.k,s,j);for(const promote of must?[true]:may?[false,true]:[false]){const m={from:i,to:j,promote};if(!shCheck(shApply(st,m).a,s))yield m}}}if(filter&&!filter.drop)return;for(const k of handKinds){if(!(h[s][k]>0)||filter&&filter.drop!==k)continue;for(let j=0;j<81;j++){if(a[j]||shDead(k,s,j)||k==='P'&&a.some((p,i)=>i%9===j%9&&p?.s===s&&p.k==='P'))continue;const m={drop:k,to:j},n=shApply(st,m);if(shCheck(n.a,s))continue;if(k==='P'&&!skipPawnMate&&shCheck(n.a,-s)&&shMoves(n,null,true).next().done)continue;yield m}}}
function shKey(st){return JSON.stringify([st.a.map(p=>p?`${p.s}:${p.k}`:''),handKinds.map(k=>st.h[1][k]||0),handKinds.map(k=>st.h[-1][k]||0),st.s])}

const shLong43={K:'玉将',R:'飛車',B:'角行',G:'金将',S:'銀将',N:'桂馬',L:'香車',P:'歩兵','+R':'龍王','+B':'龍馬','+S':'成銀','+N':'成桂','+L':'成香','+P':'と金'};
function shPoints43(st,s,zoneOnly=false){let n=0;const point=k=>['R','B'].includes(baseKind(k))?5:k==='K'?0:1;st.a.forEach((p,i)=>{if(p?.s===s&&(!zoneOnly||shZone(s,i)))n+=point(p.k)});for(const k of handKinds)n+=(st.h[s][k]||0)*point(k);return n}
function shEntered43(st,s){return st.a.some((p,i)=>p?.s===s&&p.k==='K'&&shZone(s,i))}
function shDeclare43(st){const s=st.s,points=shPoints43(st,s,true),count=st.a.filter((p,i)=>p?.s===s&&p.k!=='K'&&shZone(s,i)).length,valid=shEntered43(st,s)&&!shCheck(st.a,s)&&count>=10&&points>=24;return {points,count,result:!valid?'lose':points>=31?'win':'replay'}}
function shRepeat43(history,st){const matches=history.map((h,i)=>h.key===shKey(st)?i:-1).filter(i=>i>=0);if(matches.length<4)return null;const seq=history.slice(matches.at(-4)+1),perp=[1,-1].find(x=>seq.some(h=>h.s===x)&&seq.filter(h=>h.s===x).every(h=>h.check));return {perp:perp||0}}
function sh50043(history,st){return history.length-1>=500&&!shCheck(st.a,st.s)}
function magStrength44(d,field,power,repel){if(d>=field)return 0;const t=Math.max(0,1-d/field);return power*t*t*(1+7*t*t*t)}
function magForce44(p,m,dt,field,power,now){let dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);if(d>=field)return 0;let nx,ny;const rvx=p.vx-(m.vx||0),rvy=p.vy-(m.vy||0);if(d<1e-5){const v=Math.hypot(rvx,rvy);nx=v?-rvx/v:0;ny=v?-rvy/v:(m.y<225?1:-1)}else{nx=dx/d;ny=dy/d}
 const repel=true,close=Math.max(0,1-d/Math.min(46,field*.36)),inward=Math.max(0,-(rvx*nx+rvy*ny)),force=magStrength44(d,field,power,repel),boost=repel?1+Math.min(1.6,inward/430)*close:1;
 p.vx+=nx*force*boost*dt;p.vy+=ny*force*boost*dt;
 if(!repel||close<=0||inward<30)return 0;
 const last=p.magHits44||(p.magHits44={}),id=m.id||0;if(now-(last[id]??-Infinity)<.16)return 0;
 const radial=p.vx*nx+p.vy*ny,target=Math.min(1120,(210+power*.28+Math.min(600,inward)*.8)*(.42+.58*close)),kick=Math.max(0,target-radial);
 if(kick<35)return 0;p.vx+=nx*kick;p.vy+=ny*kick;last[id]=now;return Math.min(1,kick/950)
}
function magCap44(p,max=1180){const v=Math.hypot(p.vx,p.vy);if(v>max){p.vx*=max/v;p.vy*=max/v}return Math.min(v,max)}

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* Displacement-based deadlock detection: velocity alone is unreliable at a wall. */
function rescue(p,pads,dt,W,H,r,padR,magnetic,goal){
 p.escape411=Math.max(0,(p.escape411||0)-dt);
 if(![p.x,p.y,p.vx,p.vy].every(Number.isFinite))return -1;
 const gap=Math.abs(p.x-W/2)<goal/2-r;
 if(gap&&(p.y<r||p.y>H-r)){p.trap411=null;return 0}
 p.x=clamp(p.x,r,W-r);p.y=clamp(p.y,r,H-r);
 const edge=Math.min(p.x-r,W-r-p.x,p.y-r,H-r-p.y)<10;
 const near=pads.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<(magnetic?90:r+padR+22));
 const pulled=false;
 if(p.escape411>0||!((edge&&near)||pulled)){p.trap411=null;return 0}
 let t=p.trap411;
 if(!t||Math.hypot(p.x-t.x,p.y-t.y)>23){p.trap411={x:p.x,y:p.y,age:0};return 0}
 t.age+=dt;if(t.age<(edge?.62:1.25))return 0;
 const px=p.x,py=p.y,candidates=[];
 for(const d of [18,32,48,66,88])for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=clamp(px+Math.cos(a)*d,r+3,W-r-3),y=clamp(py+Math.sin(a)*d,r+3,H-r-3),shift=Math.hypot(x-px,y-py);
  if(shift<14||(!magnetic&&pads.some(q=>Math.hypot(x-q.x,y-q.y)<r+padR+1)))continue;
  const room=Math.min(x-r,W-r-x,y-r,H-r-y),dist=Math.min(...pads.map(q=>Math.hypot(q.x-x,q.y-y)));
  candidates.push({x,y,score:Math.min(room,36)*1.9+Math.min(dist,90)*.28-shift*.48})
 }
 candidates.sort((a,b)=>b.score-a.score);const q=candidates[0];if(!q)return -1;
 p.x=q.x;p.y=q.y;const dx=q.x-px,dy=q.y-py,n=Math.hypot(dx,dy)||1;
 p.vx=dx/n*(magnetic?330:265);p.vy=dy/n*(magnetic?330:265);
 p.escape411=magnetic?.50:.13;p.trap411=null;p.stall42=null;return 1
}
function newShogi(){const st=shInitial();return {st,history:[{key:shKey(st),s:0,check:false}],done:false,note:'',rev:0}}
function shAction(g,a,side){
 if(g.done||g.st.s!==side||!a||typeof a!=='object')return false;
 if(a.type==='resign'){g.done=true;g.note=shSide(-side)+'の勝ち（投了）';g.rev++;return true}
 if(a.type==='declare'){const r=shDeclare43(g.st);g.done=true;g.note=r.result==='replay'?'入玉・指し直し':shSide(r.result==='win'?side:-side)+'の勝ち（入玉宣言）';g.rev++;return true}
 if(a.type!=='move'||!Number.isInteger(a.to)||a.to<0||a.to>80)return false;
 const match=[...shMoves(g.st,a.drop?{drop:a.drop}:{from:a.from})].find(m=>m.to===a.to&&(m.drop?m.drop===a.drop:m.from===a.from&&m.promote===a.promote));
 if(!match)return false;
 g.st=shApply(g.st,match);g.last=match;g.rev++;
 const check=shCheck(g.st.a,g.st.s);g.history.push({key:shKey(g.st),s:side,check});
 if(shMoves(g.st).next().done){g.done=true;g.note=shSide(side)+'の勝ち（詰み）'}
 else{const r=shRepeat43(g.history,g.st);if(r){g.done=true;g.note=r.perp?shSide(-r.perp)+'の勝ち（連続王手の千日手）':'千日手・指し直し'}else if(sh50043(g.history,g.st)){g.done=true;g.note='500手・持将棋'}else g.note=check?'王手！':''}
 return true
}
function hockeyNew(magnetic=false,n=1){const W=360,H=magnetic?450:530;return {W,H,magnetic,n,goal:magnetic?130:136,r:12,padR:magnetic?19:25,win:7,scores:[0,0],pads:[{id:0,x:180,y:84,vx:0,vy:0,pol:1},{id:1,x:180,y:H-84,vx:0,vy:0,pol:1}],pucks:Array.from({length:n},(_,i)=>({id:i,x:180+(i-(n-1)/2)*49,y:H/2,vx:0,vy:i%2?-180:180,wait:.65})),clock:0,done:false,rev:0,note:''}}
function hockeyInput(g,i,input){
 if(g.done||i<0||i>1||!input||typeof input!=='object')return false;
 const q=g.pads[i];if(input.x!==null&&input.y!==null&&(!Number.isFinite(input.x)||!Number.isFinite(input.y)))return false;
 q.pol=1;
 if(input.x===null||input.y===null){q.target=null;return true}
 q.target={x:clamp(input.x,g.padR,g.W-g.padR),y:clamp(input.y,i?g.H/2+g.padR:g.padR,i?g.H-g.padR:g.H/2-g.padR)};return true
}
function spawn(g,i,dir){const x=g.W/2+(i-(g.n-1)/2)*49;for(const d of [0,45,-45,90,-90,130,-130]){const xx=clamp(x+d,g.r+3,g.W-g.r-3);if(g.pucks.every(p=>p.id===i||Math.hypot(p.x-xx,p.y-g.H/2)>g.r*3))return {id:i,x:xx,y:g.H/2,vx:0,vy:dir*185,wait:.65}}return {id:i,x,y:g.H/2,vx:0,vy:dir*185,wait:.8}}
function hockeyStep(g,dt){
 if(g.done)return;g.clock+=dt;const {W,H,r,padR,goal,magnetic}=g;
 for(const q of g.pads){q.vx=q.vy=0;if(q.target){const dx=q.target.x-q.x,dy=q.target.y-q.y,d=Math.hypot(dx,dy),k=d?Math.min(1,(magnetic?850:1200)*dt/d):0;q.vx=dx*k/dt;q.vy=dy*k/dt;q.x+=dx*k;q.y+=dy*k}}
 for(let i=0;i<g.pucks.length;i++){
  const p=g.pucks[i];if(p.wait>0){p.wait=Math.max(0,p.wait-dt);continue}
  if(magnetic&&!(p.escape411>0))for(const q of g.pads)magForce44(p,q,dt,145,760,g.clock);
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x<r){p.x=r;p.vx=Math.abs(p.vx)*.91}else if(p.x>W-r){p.x=W-r;p.vx=-Math.abs(p.vx)*.91}
  const gap=Math.abs(p.x-W/2)<goal/2-r;
  if(gap&&(p.y<0||p.y>H)){const k=p.y<0?1:0;g.scores[k]++;g.rev++;g.note=(k?'青':'赤')+' +1 POINT';if(g.scores[k]>=g.win){g.done=true;g.note=(k?'青':'赤')+'の勝利！';return}g.pucks[i]=spawn(g,i,k?1:-1);continue}
  if(!gap&&p.y<r){p.y=r;p.vy=Math.abs(p.vy)*.91}else if(!gap&&p.y>H-r){p.y=H-r;p.vy=-Math.abs(p.vy)*.91}
  if(!magnetic)for(const q of g.pads){let dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d>=padR+r)continue;if(d<.001){dx=0;dy=q.id?-1:1;d=1}const nx=dx/d,ny=dy/d,rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;p.x=q.x+nx*(padR+r+.5);p.y=q.y+ny*(padR+r+.5);if(rel<0){p.vx-=1.95*rel*nx;p.vy-=1.95*rel*ny}}
  const fr=Math.pow(magnetic?.997:.998,dt*60);p.vx*=fr;p.vy*=fr;magCap44(p,magnetic?1180:850);
  if(Math.hypot(p.vx,p.vy)<60&&!g.pads.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<(magnetic?90:padR+r+6)))p.vy+=(p.y<H/2?1:-1)*100*dt;
  const e=rescue(p,g.pads,dt,W,H,r,padR,magnetic,goal);
  if(e>0){p.stall411=null;g.note='パックを解放（得点なし）';g.rev++}
  else if(e<0){g.pucks[i]=spawn(g,i,1);g.note='パック再開（得点なし）';g.rev++}
  else{let t=p.stall411;if(!t||Math.hypot(p.x-t.x,p.y-t.y)>18)p.stall411={x:p.x,y:p.y,age:0};else t.age+=dt;if(t?.age>=4){g.pucks[i]=spawn(g,i,i%2?-1:1);g.note='パック再開（得点なし）';g.rev++}}
 }
 for(let i=0;i<g.pucks.length;i++)for(let j=i+1;j<g.pucks.length;j++){const a=g.pucks[i],b=g.pucks[j];if(a.wait>0||b.wait>0)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=2*r)continue;if(d<.001){dx=1;dy=0;d=1}const nx=dx/d,ny=dy/d,k=(2*r-d)/2+.01;a.x-=nx*k;a.y-=ny*k;b.x+=nx*k;b.y+=ny*k;const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rel<0){a.vx+=rel*.96*nx;a.vy+=rel*.96*ny;b.vx-=rel*.96*nx;b.vy-=rel*.96*ny}for(const p of [a,b]){p.x=clamp(p.x,r,W-r);if(Math.abs(p.x-W/2)>=goal/2-r)p.y=clamp(p.y,r,H-r)}}
}


function mount(ctx,game,root,msg,status,beep){
 const host=ctx.slot===0,dc=ctx.links[0]?.dc,side=host?1:-1,sh=game==='将棋',magnetic=game!=='エアホッケー',n=game==='マグネットホッケー（3球）'?3:1;
 if(!dc)throw Error('対戦相手がいません');
 let stopped=false,g=host?(sh?newShogi():hockeyNew(magnetic,n)):null,raf=0,timer=0,last=0,acc=0,pending=null,nextID=0,lastID=0,lastSeen=performance.now(),lastInput=performance.now(),selection=null,input={x:null,y:null,pol:1},disposers=[];
 const on=(e,k,f)=>{e.addEventListener(k,f);disposers.push(()=>e.removeEventListener(k,f))};
 const el=(tag,t='')=>{const e=document.createElement(tag);e.textContent=t;return e};
 const send=m=>{if(!stopped&&dc.readyState==='open'&&(dc.bufferedAmount||0)<120000){try{dc.send(JSON.stringify(m));return true}catch{}}return false};
 const publish=()=>{if(host&&g)send({state:sh?{...g,history:undefined}:g,ack:lastID})};
 let render=()=>{};
 function stop(){if(stopped)return;stopped=true;cancelAnimationFrame(raf);clearInterval(timer);disposers.splice(0).forEach(f=>f());dc.onmessage=null;dc.onclose=null}
 function disconnect(t){stop();status(t);msg.textContent='対戦終了：通信が切断されました。';root.querySelectorAll('button').forEach(b=>b.disabled=true)}
 dc.onclose=()=>disconnect('対戦相手との接続が切れました');
 dc.onmessage=e=>{try{const d=JSON.parse(e.data);if(!d||typeof d!=='object')return;lastSeen=performance.now();
  if(host){
   if(d.sync){publish();return}
   if(sh&&Number.isSafeInteger(d.id)&&d.id>0){if(d.id>lastID){lastID=d.id;if(d.rev===g.rev&&shAction(g,d.action,-1)){selection=null;beep();render()}}publish()}
   if(!sh&&d.input&&hockeyInput(g,1,d.input))lastInput=performance.now();
  }else if(d.state&&(!sh||Number.isInteger(d.state.rev))){const prev=g?.rev,was=!!pending;if(sh&&g&&d.state.rev<g.rev)return;g=d.state;if(pending&&d.ack>=pending.id)pending=null;if(sh&&prev!==g.rev){selection=null;beep()}if(sh&&(prev!==g.rev||was!==!!pending))render()}
 }catch{status('受信エラー・再同期中');send({sync:true})}};
 root.replaceChildren();root.style.gridTemplateColumns='1fr';
 function act(a){if(stopped||!g||g.done||g.st.s!==side||pending)return;beep();if(host){shAction(g,a,side);selection=null;render();publish()}else{pending={id:++nextID,rev:g.rev,action:a,started:performance.now()};send(pending);render()}}
 if(sh){
  render=()=>{root.replaceChildren();if(!g){msg.textContent='開始データを待っています…';return}const st=g.st,can=!stopped&&!g.done&&!pending&&st.s===side;
   if(g.done){window.dispatchEvent(new CustomEvent('offline-online-bgm-scene',{detail:'result'}));window.dispatchEvent(new CustomEvent('offline-result50',{detail:{kind:'shogi',winner:g.note.includes('先手の勝ち')?0:g.note.includes('後手の勝ち')?1:-1,stats:[['結果',g.note]]}}));if(g.note.includes('先手の勝ち'))ctx.rank?.report(0);else if(g.note.includes('後手の勝ち'))ctx.rank?.report(1);else if(g.note.includes('持将棋')||g.note.includes('千日手')||g.note.includes('入玉・指し直し'))ctx.rank?.report(-1)}msg.textContent=g.done?g.note:shSide(st.s)+'の番　'+(st.s===side?'あなた':'相手')+'　'+g.note+(pending?'　応答待ち':'');
   const board=el('div');board.style.cssText='display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:2px';const order=Array.from({length:81},(_,i)=>side===1?i:80-i),moves=can&&selection?[...shMoves(st,selection)]:[],dest=new Set(moves.map(m=>m.to));
   function button(t,f,parent,disabled=false){const b=el('button',t);b.type='button';b.style.cssText='margin:1px;padding:4px;min-width:0';b.disabled=disabled;b.onclick=f;parent.append(b);return b}
   function hand(s){const a=el('div',shSide(s)+'の持駒：');for(const k of handKinds)if(st.h[s][k]>0){const b=button(pieceNames[k]+'×'+st.h[s][k],()=>{selection={drop:k};render()},a,!can||s!==side);if(selection?.drop===k&&s===side)b.style.outline='2px solid #f8cb72'}return a}
   root.append(hand(-side),board,hand(side));
   for(const i of order){const p=st.a[i],b=button(p?pieceNames[p.k]:'',()=>{if(dest.has(i)){const opts=moves.filter(m=>m.to===i),choice=opts.length===2?(confirm('成りますか？')?opts.find(m=>m.promote):opts.find(m=>!m.promote)):opts[0];act({type:'move',...choice})}else if(p?.s===side){selection={from:i};render()}},board,!can||(!dest.has(i)&&p?.s!==side));b.style.cssText+=';aspect-ratio:1;background:'+(dest.has(i)?'#97c2a0':'#e7ca8c')+';color:#282016;font-size:clamp(13px,3.7vw,25px);font-weight:bold;border-radius:4px;opacity:1';if(p&&p.s!==side)b.style.transform='rotate(180deg)';if(selection?.from===i||g.last?.to===i)b.style.outline='2px solid #e5874d';b.setAttribute('aria-label',shCoord(i)+' '+(p?shSide(p.s)+pieceNames[p.k]:'空き'))}
   const buttons=el('div');root.append(buttons);button('投了',()=>{if(confirm('投了しますか？'))act({type:'resign'})},buttons,!can);button('入玉宣言',()=>{if(confirm('宣言条件を満たさない場合は負けになります。宣言しますか？'))act({type:'declare'})},buttons,!can)
  };render();
 }else{
  const c=el('canvas');c.width=360;c.height=magnetic?450:530;c.style.cssText='width:min(100%, 43vh);height:auto;touch-action:none;display:block;margin:auto;background:#192d35;border-radius:12px';root.append(c);const ctx2=c.getContext('2d'),ctl=el('div');root.append(ctl);ctl.append(el('p','下側があなたの陣地。7点先取。'));let polButton;
  function apply(){if(host&&g)hockeyInput(g,0,input)}
  if(magnetic)ctl.append(el('span','斥力専用・近づけて弾く'));
  let pointer=null;function pos(e){const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height;return host?{x:c.width-x,y:c.height-y}:{x,y}}
  function aim(e){const q=pos(e);input.x=q.x;input.y=q.y;apply()}
  on(c,'pointerdown',e=>{if(stopped||!g||g.done||pointer!==null)return;const r=c.getBoundingClientRect();if(e.clientY<r.top+r.height/2)return;e.preventDefault();pointer=e.pointerId;try{c.setPointerCapture(pointer)}catch{}aim(e)});
  on(c,'pointermove',e=>{if(pointer!==e.pointerId)return;e.preventDefault();aim(e)});
  function release(){pointer=null;input.x=input.y=null;apply();if(!host)send({input})}
  for(const k of ['pointerup','pointercancel','lostpointercapture'])on(c,k,e=>{if(pointer===e.pointerId)release()});
  on(window,'blur',release);on(document,'visibilitychange',()=>{release();last=0;acc=0});on(window,'pagehide',()=>{release();last=0;acc=0});on(window,'orientationchange',release);
  function circle(x,y,r,col,stroke){ctx2.beginPath();ctx2.arc(x,y,r,0,Math.PI*2);ctx2.fillStyle=col;ctx2.fill();if(stroke){ctx2.strokeStyle=stroke;ctx2.lineWidth=2;ctx2.stroke()}}
  function draw(){if(!g){msg.textContent='開始データを待っています…';return}const {W,H,goal,padR}=g,xy=p=>host?[W-p.x,H-p.y]:[p.x,p.y];ctx2.fillStyle=host?'#254763':'#4a2f36';ctx2.fillRect(0,0,W,H/2);ctx2.fillStyle=host?'#4a2f36':'#254763';ctx2.fillRect(0,H/2,W,H/2);ctx2.strokeStyle='#d5e2dc77';ctx2.lineWidth=2;ctx2.strokeRect(3,3,W-6,H-6);ctx2.beginPath();ctx2.moveTo(0,H/2);ctx2.lineTo(W,H/2);ctx2.stroke();ctx2.beginPath();ctx2.arc(W/2,H/2,45,0,Math.PI*2);ctx2.stroke();ctx2.fillStyle=host?'#82bded':'#ec8a8a';ctx2.fillRect((W-goal)/2,0,goal,8);ctx2.fillStyle=host?'#ec8a8a':'#82bded';ctx2.fillRect((W-goal)/2,H-8,goal,8);
   for(let i=0;i<2;i++){const p=g.pads[i],[x,y]=xy(p),col=i?'#8ac8ff':'#ffaca0';if(magnetic)circle(x,y,145,'#ffc46b13',col+'44');circle(x,y,padR,col,'#ffffff');if(magnetic){ctx2.fillStyle='#172f39';ctx2.font='bold 23px system-ui';ctx2.textAlign='center';ctx2.fillText('+',x,y+8)}}
   for(const p of g.pucks){const [x,y]=xy(p);circle(x,y,g.r,'#ffedc3','#41545c')}
   if(input.x!==null&&!g.done){const [x,y]=xy(input);ctx2.strokeStyle='#ffffff99';ctx2.lineWidth=1;ctx2.beginPath();ctx2.arc(x,y,padR+6,0,Math.PI*2);ctx2.stroke()}
   const t='あなた '+g.scores[ctx.slot]+' 対 '+g.scores[1-ctx.slot]+' 相手'+(g.done?'　FINISH':'')+(g.note?'　'+g.note:'');if(msg.textContent!==t){msg.textContent=t;if(g.done){window.dispatchEvent(new CustomEvent('offline-online-bgm-scene',{detail:'result'}));ctx.rank?.report(g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1);window.dispatchEvent(new CustomEvent('offline-result50',{detail:{kind:'air',winner:g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1,stats:[['あなた',g.scores[ctx.slot]],['対戦相手',g.scores[1-ctx.slot]]]}}))}}if(polButton)polButton.disabled=g.done
  }
  function frame(t){if(stopped)return;const dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(host&&g&&!document.hidden){if(t-lastInput>900)g.pads[1].target=null;acc=Math.min(.1,acc+dt);while(acc>=1/120){hockeyStep(g,1/120);acc-=1/120}}draw();raf=requestAnimationFrame(frame)}
  raf=requestAnimationFrame(frame)
 }
 timer=setInterval(()=>{if(stopped)return;const now=performance.now();if(now-lastSeen>12000){disconnect('通信の応答がありません。退出して再接続してください。');return}if(host)publish();else if(sh){if(pending){if(now-pending.started>9000){pending=null;status('操作の応答がないため再同期しました。');render();send({sync:true})}else send(pending)}else send({sync:true})}else{send({input});if(!g)send({sync:true})}},sh?650:50);
 if(host)publish();else send({sync:true});return stop
}

const api={rescue,hockeyNew,hockeyInput,hockeyStep,newShogi,shAction,shMoves,mount};if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineBattle411=api;
})(typeof window==='object'?window:globalThis);
