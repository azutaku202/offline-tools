/* OFFLINE 4.1.13 - three original offline arcade games; enhanced shared audiovisual feedback.
   Fixed-step simulation. No external dependencies, network or additional media.
   STAR CORE's spark/ring particle routines are adapted below; collection joystick shared. */
(()=>{'use strict';
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),rng=(a,b)=>a+Math.random()*(b-a),norm=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d]},DIR=[[1,0],[-1,0],[0,1],[0,-1]],COL=['#60e4ff','#ff687e','#ffd66e','#b8a2ff'];
function event(m,type,x=0,y=0,data={}){m.events.push({type,x,y,...data})}
function points(m,n,x,y){m.score+=Math.round(n);event(m,'points',x,y,{n:Math.round(n)})}
function ball(x,y,vx,vy,r=7){return {x,y,vx,vy,r,trail:[],cool:0}}
function circleHit(b,x,y,r,kick=0,rest=1){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),R=r+b.r;if(d>=R)return false;const nx=d?dx/d:0,ny=d?dy/d:-1;b.x=x+nx*(R+.05);b.y=y+ny*(R+.05);const vn=b.vx*nx+b.vy*ny;if(vn<0){const v=-(1+rest)*vn+kick;b.vx+=v*nx;b.vy+=v*ny;return true}return false}
function segmentHit(b,x1,y1,x2,y2,r=0,kick=0,rest=.92){const dx=x2-x1,dy=y2-y1,t=clamp(((b.x-x1)*dx+(b.y-y1)*dy)/(dx*dx+dy*dy||1),0,1);return circleHit(b,x1+t*dx,y1+t*dy,r,kick,rest)}
function rectHit(b,r){const x=clamp(b.x,r.x,r.x+r.w),y=clamp(b.y,r.y,r.y+r.h),dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);if(d>=b.r)return false;let nx,ny,dist;if(d>1e-6){nx=dx/d;ny=dy/d;dist=b.r-d+.02}else{const ds=[b.x-r.x,r.x+r.w-b.x,b.y-r.y,r.y+r.h-b.y],k=ds.indexOf(Math.min(...ds));[nx,ny]=[[-1,0],[1,0],[0,-1],[0,1]][k];dist=ds[k]+b.r+.02}b.x+=nx*dist;b.y+=ny*dist;const v=b.vx*nx+b.vy*ny;if(v>=0)return false;b.vx-=2*v*nx;b.vy-=2*v*ny;return true}
function capBall(b,max,min=0){let s=Math.hypot(b.vx,b.vy);if(s>max||s<min){let [x,y]=norm(b.vx,b.vy);b.vx=x*clamp(s,min,max);b.vy=y*clamp(s,min,max)}}
function pinballModel(cfg={}){
 const W=360,H=570,m={kind:'pinball',W,H,events:[],score:0,stock:cfg.mode==='practice'?Infinity:Math.max(1,(+cfg.balls||3)+(cfg.handicap==='p1'?2:cfg.handicap==='p2'?-1:0)),balls:[],charge:0,plunger:false,ready:true,done:false,paused:false,left:false,right:false,angles:[.43,Math.PI-.43],time:0,combo:0,comboT:0,mult:1,round:0,mission:0,save:0,saveUsed:false,bumps:[{x:105,y:156,r:23,t:0},{x:247,y:156,r:23,t:0},{x:176,y:228,r:25,t:0}],targets:Array.from({length:5},(_,i)=>({x:70+i*47,y:91,r:10,lit:false,t:0})),rails:[[21,55,21,465],[21,55,58,18],[58,18,296,18],[296,18,339,55],[339,55,339,558],[308,115,308,553],[21,465,112,520],[308,465,245,520],[66,350,100,403],[294,350,260,403],[21,420,45,454],[308,420,284,454]],slings:[[59,409,109,464],[301,409,251,464]],lanes:[{x:52,y:62,lit:false},{x:176,y:55,lit:false},{x:294,y:62,lit:false}],skill:false,mode:cfg.mode||'score',gravity:cfg.table==='fast'?420:310};
 function serve(){m.balls=[ball(324,529,0,0)];m.ready=true;m.charge=0;m.plunger=false;m.save=0;m.combo=0;m.comboT=0;m.skill=true;event(m,'ready',324,529)}
 m.launch=()=>{if(!m.ready||m.done)return false;m.balls[0].vy=-(700+450*m.charge);m.balls[0].vx=0;m.balls[0].lane=true;m.ready=false;m.charge=0;m.plunger=false;m.save=m.saveUsed?0:8;event(m,'launch',324,529);return true};
 function hit(b,x,y,n){m.combo=m.comboT>0?m.combo+1:1;m.comboT=2.5;m.mult=Math.min(5,1+Math.floor((m.combo-1)/4));points(m,n*m.mult,x,y);event(m,'hit',x,y,{combo:m.combo})}
 function mission(){m.mission++;m.targets.forEach(t=>t.lit=false);m.lanes.forEach(t=>t.lit=false);points(m,1500*m.mission,180,110);event(m,'mission',180,110,{mission:m.mission});m.saveUsed=false;m.save=10;if(m.balls.length<3){m.balls.push(ball(166,285,-170,-350),...(m.balls.length===1?[ball(195,285,170,-350)]:[]));event(m,'multi',180,285)}}
 m.step=dt=>{if(m.done||m.paused)return;m.time+=dt;m.save=Math.max(0,m.save-dt);m.comboT=Math.max(0,m.comboT-dt);if(!m.comboT){m.combo=0;m.mult=1}
 if(m.ready&&m.plunger)m.charge=Math.min(1,m.charge+dt*.9);
 for(let i=0;i<2;i++){const t=i===0?(m.left?-.58:.43):(m.right?Math.PI+.58:Math.PI-.43);m.angles[i]+=(t-m.angles[i])*Math.min(1,dt*26)}
 for(const t of [...m.bumps,...m.targets])t.t=Math.max(0,t.t-dt);
 if(m.ready)return;
 for(const b of m.balls){b.cool=Math.max(0,b.cool-dt);b.vy+=m.gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.lane&&b.y<78){b.lane=false;b.vx=-260;b.vy=Math.max(-200,b.vy*.25);if(m.skill){points(m,250,294,63);event(m,'skill',294,63);m.skill=false}}
  for(const [a,y,c,z] of m.rails)if(segmentHit(b,a,y,c,z,2,0,.91)&&b.cool===0){event(m,'wall',b.x,b.y);b.cool=.045}
  if(!b.lane){
   for(const q of m.bumps)if(circleHit(b,q.x,q.y,q.r,210,1)){q.t=.23;hit(b,q.x,q.y,100)}
   for(const t of m.targets)if(circleHit(b,t.x,t.y,t.r,95,.94)){t.lit=true;t.t=.3;hit(b,t.x,t.y,200)}
   for(const l of m.lanes)if(!l.lit&&Math.abs(b.x-l.x)<18&&Math.abs(b.y-l.y)<12){l.lit=true;hit(b,l.x,l.y,120)}
   for(const [a,y,c,z] of m.slings)if(segmentHit(b,a,y,c,z,4,190,1)){hit(b,b.x,b.y,60)}
   for(let i=0;i<2;i++){const x=i===0?112:245,y=520,ang=m.angles[i],down=i===0?m.left:m.right;if(segmentHit(b,x,y,x+Math.cos(ang)*61,y+Math.sin(ang)*61,8,down?240:0,.94)){if(down){b.vy=Math.min(b.vy,-280);b.vx+=(i===0?60:-60);event(m,'flipper',b.x,b.y)}else event(m,'wall',b.x,b.y)}}
  }
  capBall(b,1250);if(b.x<8||b.x>352){b.x=clamp(b.x,8,352);b.vx=b.x<180?Math.abs(b.vx):-Math.abs(b.vx)}if(b.y<7){b.y=7;b.vy=Math.abs(b.vy)}
  if(m.targets.every(t=>t.lit)&&m.lanes.every(t=>t.lit))mission();
 }
 m.balls=m.balls.filter(b=>b.y<H+18);
 if(!m.balls.length){if(m.save>0&&!m.saveUsed){m.saveUsed=true;event(m,'save',180,535);serve()}else{m.saveUsed=false;m.stock--;if(m.stock<=0){m.done=true;event(m,'lose',180,530)}else{event(m,'drain',180,530);serve()}}}
 if(m.mode==='mission'&&m.mission>=3){m.done=true;event(m,'win',180,250)}
 };serve();return m
}
function breakoutModel(cfg={}){
 const random=typeof cfg.random==='function'?cfg.random:Math.random;
 const W=360,H=500,m={kind:'breakout',W,H,events:[],score:0,stock:cfg.mode==='practice'?Infinity:cfg.handicap==='p1'?5:cfg.handicap==='p2'?2:3,level:1,balls:[],bricks:[],items:[],lasers:[],paddle:{x:180,y:464,w:88,h:13,vx:0},target:180,left:false,right:false,paused:false,done:false,ready:true,time:0,combo:0,power:{wide:0,laser:0,sticky:0,slow:0},fire:0,mode:cfg.mode||'stage',difficulty:cfg.speed||'normal',shield:0};
 function serve(){m.balls=[ball(m.paddle.x,m.paddle.y-12,0,0,6)];m.ready=true;m.combo=0;event(m,'ready',m.paddle.x,m.paddle.y)}
 function board(){m.bricks=[];const rows=5+Math.min(3,Math.floor(m.level/2));for(let y=0;y<rows;y++)for(let x=0;x<8;x++){if(m.level%4===2&&(x+y)%5===0||m.level%4===3&&y>1&&(x===3||x===4)&&y%2===0||m.level%4===0&&y%2===1&&(x===0||x===7))continue;const boss=m.level%5===0&&y===0&&x>=2&&x<=5,hp=boss?5:1+(y<2&&m.level>=2?1:0)+(m.level>=4&&(x+y)%5===0?1:0);m.bricks.push({x:13+x*42,y:39+y*25,w:39,h:22,hp,max:hp,boss,t:0,power:(x*13+y*7+m.level*3)%9===0})}m.items=[];m.lasers=[];m.power={wide:0,laser:0,sticky:0,slow:0};m.shield=0;serve();event(m,'stage',180,170,{level:m.level})}
 const speed=()=>Math.min(510,(m.difficulty==='fast'?330:m.difficulty==='slow'?225:275)+m.level*13);
 m.launch=()=>{if(m.done)return false;let ready=m.balls.filter(b=>b.attached||m.ready);if(!ready.length)return false;for(let i=0;i<ready.length;i++){const b=ready[i];b.attached=false;b.vx=(i%2?1:-1)*speed()*.38;b.vy=-Math.sqrt(speed()**2-b.vx**2)}m.ready=false;event(m,'launch',m.paddle.x,m.paddle.y);return true};
 m.grant=type=>{if(type==='multi'){const b=m.balls.find(b=>!b.attached);if(b){for(const d of [-1,1])if(m.balls.length<5)m.balls.push(ball(b.x,b.y,d*speed()*.55,-speed()*.84,6))}}else if(type==='life'){if(Number.isFinite(m.stock))m.stock=Math.min(9,m.stock+1)}else if(type==='shield')m.shield=1;else m.power[type]=12;event(m,'power',m.paddle.x,m.paddle.y,{power:type})};
 function damage(r,x,y){if(r.hp<=0)return;r.hp--;r.t=.18;event(m,'brick',x,y,{hp:r.hp});if(!r.hp){m.combo++;points(m,(r.max*50)*Math.min(5,1+Math.floor(m.combo/5)),x,y);event(m,'break',x,y,{combo:m.combo,boss:r.boss});if(r.power||random()<.10){const kinds=['wide','multi','laser','sticky','slow','shield','life'];m.items.push({x:r.x+r.w/2,y:r.y+r.h/2,type:kinds[Math.floor(random()*kinds.length)]})}}}
 m.step=dt=>{if(m.done||m.paused)return;m.time+=dt;for(const k of Object.keys(m.power))m.power[k]=Math.max(0,m.power[k]-dt);const p=m.paddle,prev=p.x;p.w=m.power.wide>0?132:88;if(m.left||m.right)m.target=clamp(m.target+(Number(m.right)-Number(m.left))*420*dt,0,W);p.x=clamp(p.x+clamp(m.target-p.x,-660*dt,660*dt),p.w/2+5,W-p.w/2-5);p.vx=(p.x-prev)/dt;
 for(const r of m.bricks)r.t=Math.max(0,r.t-dt);
 if(m.power.laser>0&&!m.ready){m.fire-=dt;if(m.fire<=0){m.fire=.28;m.lasers.push({x:p.x-p.w*.36,y:p.y},{x:p.x+p.w*.36,y:p.y});event(m,'laser',p.x,p.y)}}else m.fire=0;
 for(const l of m.lasers){l.y-=550*dt;for(const r of m.bricks)if(r.hp>0&&l.x>=r.x&&l.x<=r.x+r.w&&l.y<=r.y+r.h&&l.y>=r.y-5){damage(r,l.x,l.y);l.y=-100;break}}
 m.lasers=m.lasers.filter(l=>l.y>0);
 for(const b of m.balls){if(m.ready||b.attached){b.x=p.x+(b.offset||0);b.y=p.y-b.r-4;if(b.attached&&m.power.sticky<=0){b.attached=false;b.vx=100;b.vy=-speed()}continue}
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.x<b.r+4||b.x>W-b.r-4){b.x=clamp(b.x,b.r+4,W-b.r-4);b.vx=b.x<W/2?Math.abs(b.vx):-Math.abs(b.vx);event(m,'wall',b.x,b.y)}
 if(b.y<b.r+5){b.y=b.r+5;b.vy=Math.abs(b.vy);event(m,'wall',b.x,b.y)}
 const pr={x:p.x-p.w/2,y:p.y,w:p.w,h:p.h};
 if(b.vy>0&&b.y<p.y+p.h*.45&&rectHit(b,pr)){m.combo=0;if(m.power.sticky>0){b.attached=true;b.offset=clamp(b.x-p.x,-p.w/2+9,p.w/2-9);b.vx=b.vy=0;event(m,'catch',b.x,b.y);continue}const f=clamp((b.x-p.x)/(p.w/2),-.97,.97),a=f*1.13,s=speed()*(m.power.slow>0?.72:1);b.vx=Math.sin(a)*s+p.vx*.1;b.vy=-Math.max(95,Math.cos(a)*s);event(m,'paddle',b.x,b.y)}
 for(const r of m.bricks)if(r.hp>0&&rectHit(b,r)){damage(r,b.x,b.y);break}
 const s=speed()*(m.power.slow>0?.72:1);capBall(b,s*1.18,s*.80);if(Math.abs(b.vy)<70)b.vy=(b.vy<0?-1:1)*70;
 if(b.y>H-b.r-5&&m.shield&&b.vy>0){m.shield=0;b.y=H-b.r-5;b.vy=-Math.abs(b.vy);event(m,'shield',b.x,b.y)}
 }
 m.balls=m.balls.filter(b=>b.y<H+20);
 for(const q of m.items){q.y+=98*dt;if(q.y>=p.y-10&&q.y<=p.y+p.h+10&&Math.abs(q.x-p.x)<p.w/2+9){m.grant(q.type);q.y=H+100}}
 m.items=m.items.filter(q=>q.y<H+25);
 if(m.bricks.every(r=>r.hp<=0)){points(m,500*m.level,180,220);if(m.mode==='stage'&&m.level>=10){m.done=true;event(m,'win',180,220)}else{m.level++;board()}return}
 if(!m.balls.length){m.stock--;if(m.stock<=0){m.done=true;event(m,'lose',180,420)}else{m.power={wide:0,laser:0,sticky:0,slow:0};m.shield=0;m.items=[];m.lasers=[];serve();event(m,'drain',180,450)}}
 };board();return m
}
function bomberModel(cfg={}){
 const random=typeof cfg.random==='function'?cfg.random:Math.random;
 const C=13,R=11,m={kind:'bomber',W:C*27,H:R*27,C,R,events:[],score:0,paused:false,done:false,time:0,clock:Math.max(60,Math.min(240,+cfg.time||150)),board:[],hidden:[],items:new Map(),bombs:[],flames:new Map(),players:[],round:1,wins:[0,0,0,0],roundOver:0,goal:cfg.mode==='series'?3:1,difficulty:cfg.difficulty||'normal',mode:cfg.mode||'battle',control:[0,0],result:null};
 const idx=(x,y)=>y*C+x,xy=k=>[k%C,Math.floor(k/C)],inside=(x,y)=>x>=0&&x<C&&y>=0&&y<R,spawns=[[1,1],[C-2,R-2],[C-2,1],[1,R-2]],types=['fire','bomb','speed','kick'];
 function cell(x,y){return inside(x,y)?m.board[idx(x,y)]:1}
 function bombAt(x,y){return m.bombs.find(b=>b.x===x&&b.y===y)}
 function valid(x,y,player){return cell(x,y)===0&&!m.bombs.some(b=>b.x===x&&b.y===y&&!b.pass.has(player?.id))}
 function setupRound(){m.board=Array(C*R).fill(0);m.hidden=Array(C*R).fill(null);m.items.clear();m.flames.clear();m.bombs=[];m.clock=Math.max(60,Math.min(240,+cfg.time||150));m.roundOver=0;m.control=[0,0];m.result=null;m.controls=[[0,0],[0,0]];for(let y=0;y<R;y++)for(let x=0;x<C;x++){const k=idx(x,y),protectedCell=spawns.some(([sx,sy])=>Math.abs(x-sx)+Math.abs(y-sy)<=1);if(x===0||y===0||x===C-1||y===R-1||x%2===0&&y%2===0)m.board[k]=1;else if(!protectedCell&&random()<.58){m.board[k]=2;if(random()<.42)m.hidden[k]=types[Math.floor(random()*types.length)]}}
 if(cfg.online){for(let k=0;k<m.board.length/2;k++){const j=m.board.length-1-k;m.board[j]=m.board[k];m.hidden[j]=m.hidden[k]}}
 m.players=spawns.slice(0,cfg.online||cfg.mode==='duel'?2:4).map(([x,y],id)=>({id,x,y,px:x,py:y,fromX:x,fromY:y,move:1,alive:true,range:2,capacity:1,speed:4,kick:!cfg.online&&(cfg.handicap==='p1'?id===0:cfg.handicap==='p2'?id!==0:false),think:0,plan:[],dir:[0,1],prevDir:[0,1],inv:0,placeAt:-1,fearAt:-1,fearDX:0,fearDY:0,fearPower:0,blastAt:-1,blastDX:0,blastDY:0,koAt:-1,koDX:0,koDY:0}));event(m,'round',0,0,{round:m.round})}
 function blastCells(b,board=m.board){const a=[idx(b.x,b.y)];for(const [dx,dy] of DIR)for(let j=1;j<=b.range;j++){const x=b.x+dx*j,y=b.y+dy*j;if(!inside(x,y)||board[idx(x,y)]===1)break;const k=idx(x,y);a.push(k);if(board[k]===2)break}return a}
 m.blastCells=blastCells;
 function danger(extra){const a=new Map();for(const [k,t] of m.flames)if(t>0)a.set(k,0);const list=extra?[...m.bombs,extra]:m.bombs.slice();const times=list.map(b=>Math.max(0,b.t));let changed=true;for(let n=0;n<list.length&&changed;n++){changed=false;for(let i=0;i<list.length;i++){const cells=blastCells(list[i]);for(let j=0;j<list.length;j++)if(i!==j&&times[j]>times[i]&&cells.includes(idx(list[j].x,list[j].y))){times[j]=times[i];changed=true}}}for(let i=0;i<list.length;i++)for(const k of blastCells(list[i]))a.set(k,Math.min(a.get(k)??Infinity,times[i]));return a}
 m.danger=danger;
 function search(p,threat,goal,extra,limit=10){const start=idx(p.x,p.y),q=[{x:p.x,y:p.y,path:[]}],seen=new Set([start]);for(let i=0;i<q.length;i++){const n=q[i],k=idx(n.x,n.y),d=n.path.length/p.speed;if(n.path.length&&goal(n,k,d))return n.path;if(n.path.length>=limit)continue;for(const [dx,dy] of DIR){const x=n.x+dx,y=n.y+dy,k2=idx(x,y);if(seen.has(k2)||!valid(x,y,p)||extra&&x===extra.x&&y===extra.y)continue;const eta=(n.path.length+1)/p.speed,t=threat.get(k2);if(t!==undefined&&t<=eta+.38&&t+.62>=eta)continue;seen.add(k2);q.push({x,y,path:[...n.path,[dx,dy]]})}}return []}
 function escape(p,threat,extra){return search(p,threat,(n,k,d)=>!threat.has(k),extra,12)}
 function move(p,dx,dy){if(!p.alive||p.move<1||(!dx&&!dy))return false;const x=p.x+dx,y=p.y+dy;if(!valid(x,y,p)){const b=bombAt(x,y);if(!p.kick||!b||b.slide||cell(x+dx,y+dy)!==0||bombAt(x+dx,y+dy)||m.players.some(a=>a.alive&&a.x===x+dx&&a.y===y+dy))return false;b.slide=[dx,dy];b.slideT=0;b.x+=dx;b.y+=dy;b.pass.clear();event(m,'kick',x*27+13,y*27+13)}
 if(!valid(x,y,p))return false;p.fromX=p.x;p.fromY=p.y;p.x=x;p.y=y;p.move=0;p.prevDir=p.dir;p.dir=[dx,dy];event(m,'walk',p.fromX*27+13.5,p.fromY*27+13.5,{id:p.id});for(const b of m.bombs)if(b.x!==x||b.y!==y)b.pass.delete(p.id);const k=idx(x,y),item=m.items.get(k);if(item){m.items.delete(k);if(item==='fire')p.range=Math.min(8,p.range+1);else if(item==='bomb')p.capacity=Math.min(7,p.capacity+1);else if(item==='speed')p.speed=Math.min(6.5,p.speed+.55);else p.kick=true;if(p.id===0)points(m,100,x*27+13,y*27+13);event(m,'pickup',x*27+13,y*27+13,{item,id:p.id})}return true}
 m.move=move;
 function place(p){if(!p.alive||m.done||m.roundOver||bombAt(p.x,p.y)||m.bombs.filter(b=>b.owner===p.id).length>=p.capacity)return false;const b={x:p.x,y:p.y,owner:p.id,range:p.range,t:2.5,pass:new Set(m.players.filter(a=>a.alive&&a.x===p.x&&a.y===p.y).map(a=>a.id)),slide:null,slideT:0};m.bombs.push(b);p.placeAt=m.time;event(m,'bomb',p.x*27+13,p.y*27+13,{id:p.id});return true}
 m.place=(id=0)=>Number.isInteger(id)&&id>=0&&id<m.players.length&&(cfg.online||id===0)?place(m.players[id]):false;
 function cpu(p){if(!p.alive||p.move<1||p.think>0)return;const tier=({'very-easy':0,easy:1,normal:2,hard:3,'very-hard':4,world:5}[cfg.cpuLevels?.[p.id]||m.difficulty]??2),hard=tier>=3,easy=tier<=1;p.think=[.31,.15,.09,.05,.025,0][tier];const d=danger(),k=idx(p.x,p.y),risk=d.get(k);if(tier===0&&random()<.23)return;
 if(risk!==undefined){const path=escape(p,d);if(path.length){if(tier===0&&risk>.7&&random()<.3)return;move(p,...path[0]);return}const choices=DIR.filter(([x,y])=>valid(p.x+x,p.y+y,p)).sort((a,b)=>(d.get(idx(p.x+b[0],p.y+b[1]))??99)-(d.get(idx(p.x+a[0],p.y+a[1]))??99));if(choices.length)move(p,...choices[0]);return}
 const target=m.players.filter(a=>a.alive&&a!==p).sort((a,b)=>Math.abs(p.x-a.x)+Math.abs(p.y-a.y)-Math.abs(p.x-b.x)-Math.abs(p.y-b.y))[0];
 const b={x:p.x,y:p.y,range:p.range,t:2.5,owner:p.id},cells=blastCells(b);const foes=m.players.filter(a=>a.alive&&a!==p);const threatened=tier>=4&&foes.some(a=>{const at=idx(a.x,a.y);if(cells.includes(at))return true;const adjacent=DIR.filter(([dx,dy])=>valid(a.x+dx,a.y+dy,a));return adjacent.length>0&&adjacent.filter(([dx,dy])=>cells.includes(idx(a.x+dx,a.y+dy))).length>=Math.max(1,adjacent.length-1)&&Math.abs(a.x-p.x)+Math.abs(a.y-p.y)<=p.range+2});const useful=cells.some(i=>m.board[i]===2)||target&&cells.includes(idx(target.x,target.y))||threatened;
 if(useful&&!bombAt(p.x,p.y)&&m.bombs.filter(b=>b.owner===p.id).length<p.capacity){const path=escape(p,danger(b),b);if(path.length&&path.length/p.speed<2.05&&(!easy||random()<(tier===0?.28:.65))){if(place(p)){move(p,...path[0]);return}}}
 let route;if(tier>=4){const item=search(p,d,(n,k)=>m.items.has(k),null,tier===5?20:13);const attack=target&&search(p,d,(n,k)=>{const test={x:n.x,y:n.y,range:p.range,t:2.5,owner:p.id};return blastCells(test).includes(idx(target.x,target.y))&&escape({...p,x:n.x,y:n.y},danger(test),test).length>0},null,tier===5?15:10);route=item.length&&(!attack?.length||item.length<=attack.length+2)?item:attack?.length?attack:search(p,d,(n,k)=>DIR.some(([x,y])=>cell(n.x+x,n.y+y)===2),null,12)}else route=search(p,d,(n,k)=>m.items.has(k)||DIR.some(([x,y])=>cell(n.x+x,n.y+y)===2)||target&&Math.abs(n.x-target.x)+Math.abs(n.y-target.y)<=2,null,9);if(route.length){move(p,...route[0]);return}
 const choices=DIR.filter(([x,y])=>valid(p.x+x,p.y+y,p)&&!d.has(idx(p.x+x,p.y+y)));if(choices.length){const q=hard&&target?choices.sort((a,b)=>Math.abs(p.x+a[0]-target.x)+Math.abs(p.y+a[1]-target.y)-Math.abs(p.x+b[0]-target.x)-Math.abs(p.y+b[1]-target.y))[0]:choices[Math.floor(random()*choices.length)];move(p,...q)}
 }
 // Presentation events only: use actual blast cells, not the nominal bomb radius.
 function blastReaction(b,cells,board){
  const affected=new Set(cells);
  for(const p of m.players){
   if(!p.alive)continue;
   const lethal=affected.has(idx(p.x,p.y))||(p.move<.5&&affected.has(idx(p.fromX,p.fromY)));
   let nearest=null,best=Infinity;
   for(const k of cells){const [x,y]=xy(k),dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);if(d>1.45)continue;
    if(dx&&dy&&board[idx(p.x,y)]!==0&&board[idx(x,p.y)]!==0)continue;
    if(d<best){nearest=[x,y];best=d}}
   if(!lethal&&!nearest)continue;
   let dx=p.x-(lethal?b.x:nearest[0]),dy=p.y-(lethal?b.y:nearest[1]),len=Math.hypot(dx,dy);
   if(!len){dx=-p.dir[0];dy=-p.dir[1];len=Math.hypot(dx,dy)||1}
   if(lethal){p.blastAt=m.time;p.blastDX=dx/len;p.blastDY=dy/len;continue}
   const power=best<=1?1:.72;
   if(p.fearAt===m.time&&p.fearPower>=power)continue;
   p.fearAt=m.time;p.fearDX=dx/len;p.fearDY=dy/len;p.fearPower=power;
  }
 }
 function explode(){const queue=m.bombs.filter(b=>b.t<=0||m.flames.has(idx(b.x,b.y))),used=new Set(),blocks=new Set(),snapshot=m.board.slice();while(queue.length){const b=queue.shift();if(used.has(b))continue;used.add(b);event(m,'explode',b.x*27+13,b.y*27+13,{id:b.owner,range:b.range});const cells=blastCells(b,snapshot);blastReaction(b,cells,snapshot);for(const k of cells){m.flames.set(k,.58);if(snapshot[k]===2){blocks.add(k);if(b.owner===0)points(m,40,...xy(k).map(v=>v*27+13))}else m.items.delete(k);for(const other of m.bombs)if(!used.has(other)&&idx(other.x,other.y)===k)queue.push(other)}}if(used.size>=2){const first=used.values().next().value;event(m,'chain',first.x*27+13,first.y*27+13,{count:used.size})}m.bombs=m.bombs.filter(b=>!used.has(b));for(const k of blocks){m.board[k]=0;if(m.hidden[k]){m.items.set(k,m.hidden[k]);m.hidden[k]=null}const [x,y]=xy(k);event(m,'crate',x*27+13,y*27+13)}}
 m.explode=explode;
 function finish(winner){if(m.roundOver||m.done)return;m.result=winner==null?'draw':winner.id===0?'win':'lose';if(winner)m.wins[winner.id]++;if(winner?.id===0)points(m,1000,175,145);event(m,'roundResult',175,145,{winner:winner?.id??-1});if(m.goal===1||winner&&m.wins[winner.id]>=m.goal||m.round>=9){m.done=true;const max=Math.max(...m.wins),leaders=m.players.filter(p=>m.wins[p.id]===max);const result=leaders.length!==1?'draw':leaders[0].id===0?'win':'lose';m.result=result;event(m,result,175,145)}else m.roundOver=2.5}
 m.step=dt=>{if(m.done||m.paused)return;m.time+=dt;if(m.roundOver){m.roundOver=Math.max(0,m.roundOver-dt);if(!m.roundOver){m.round++;setupRound()}return}m.clock=Math.max(0,m.clock-dt);
 for(const [k,t] of [...m.flames]){if(t<=dt)m.flames.delete(k);else m.flames.set(k,t-dt)}
 for(const b of m.bombs){b.t-=dt;if(b.slide){b.slideT+=dt;if(b.slideT>=.10){b.slideT-=.10;const [dx,dy]=b.slide,x=b.x+dx,y=b.y+dy;if(cell(x,y)===0&&!bombAt(x,y)&&!m.players.some(p=>p.alive&&p.x===x&&p.y===y)){b.x=x;b.y=y}else b.slide=null}}}
 explode();
 for(const p of m.players){if(!p.alive)continue;p.think=Math.max(0,p.think-dt);p.move=Math.min(1,p.move+dt*p.speed);p.px=p.fromX+(p.x-p.fromX)*p.move;p.py=p.fromY+(p.y-p.fromY)*p.move;if(m.flames.has(idx(p.x,p.y))||p.move<.5&&m.flames.has(idx(p.fromX,p.fromY))){p.alive=false;p.koAt=m.time;const known=p.blastAt>=0&&m.time-p.blastAt<=.6;p.koDX=known?p.blastDX:-p.dir[0];p.koDY=known?p.blastDY:-p.dir[1];event(m,'ko',p.px*27+13,p.py*27+13,{id:p.id});continue}if(p.move>=1){if(cfg.online)move(p,...m.controls[p.id]);else if(p.id===0&&!cfg.cpuAll)move(p,...m.control);else cpu(p)}}
 const alive=m.players.filter(p=>p.alive);if(alive.length<=1||m.clock<=0)finish(alive.length===1?alive[0]:null)
 };setupRound();return m
}
// STAR CORE's sparks and expanding rings, shared by all three games.
// Presentation only: no effects feed back into fixed-step physics.
function effects418(reduce){
 const particles=[],rings=[],labels=[];let shake=0,edge=0,edgeColor='#70dfff',clock=0,seed=0x7ac0ffee;
 const visualRng=(a,b)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(seed/4294967296)*(b-a)};
 const limit=(arr,n)=>{if(arr.length>n)arr.splice(0,arr.length-n)};
 function sparks(x,y,c,n,spd,style){for(let i=0;i<Math.min(60,Math.max(0,n));i++){
  const a=visualRng(0,TAU),v=visualRng(spd*.30,spd),life=visualRng(.24,.62);
  particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,c:i%5===0?'#fff7db':c,r:visualRng(1.2,3.8),angle:a,spin:visualRng(-12,12),style});
  }limit(particles,420)}
 function ring(x,y,r,c,life=.48){rings.push({x,y,r,c,life,max:life});limit(rings,72)}
 function emit(x,y,c,n=12,r=26,spd=180,strength=0,style='spark'){
  if(reduce()||!Number.isFinite(x+y))return;
  sparks(x,y,c,n,spd,style);ring(x,y,r,c,.40);if(strength>=.55)ring(x,y,r*.60,'#f4fbff',.23);if(strength>=1.2)ring(x,y,r*1.22,c,.58);
  shake=Math.max(shake,Math.min(2.5,strength));if(strength>=1.4){edge=Math.max(edge,.27);edgeColor=c}
 }
 function label(x,y,value,c='#fff2b2',size=12){if(reduce()||!Number.isFinite(x+y))return;labels.push({x,y,value:String(value),c,size,life:.85,max:.85});limit(labels,36)}
 function step(dt){
  clock+=dt;if(reduce()){particles.length=rings.length=labels.length=0;shake=edge=0;return}
  shake=Math.max(0,shake-dt*12);edge=Math.max(0,edge-dt);
  for(let i=particles.length-1;i>=0;i--){const q=particles[i];q.life-=dt;if(q.life<=0){particles.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=Math.exp(-dt*3);q.vy=q.vy*Math.exp(-dt*3)+(q.style==='chip'?110:24)*dt;q.angle+=q.spin*dt}
  for(const arr of [rings,labels])for(let i=arr.length-1;i>=0;i--){arr[i].life-=dt;if(arr[i].life<=0)arr.splice(i,1)}
 }
 function draw(g,layer='all'){
  if(reduce())return;g.save();
  if(layer!=='labels'){
   g.globalCompositeOperation='lighter';
   for(const q of rings){const u=1-q.life/q.max,r=3+q.r*(1-Math.pow(1-u,3)),a=(1-u)*(1-u);
    g.globalAlpha=a*.18;g.strokeStyle=q.c;g.lineWidth=7*(1-u)+1;g.beginPath();g.arc(q.x,q.y,r,0,TAU);g.stroke();
    g.globalAlpha=a*.90;g.lineWidth=1.2+1.7*(1-u);g.beginPath();g.arc(q.x,q.y,r,0,TAU);g.stroke()}
   for(const q of particles){const u=q.life/q.max;g.globalAlpha=u*.86;g.fillStyle=q.c;g.strokeStyle=q.c;
    if(q.style==='chip'){g.globalCompositeOperation='source-over';g.save();g.translate(q.x,q.y);g.rotate(q.angle);g.fillRect(-q.r,-q.r,q.r*2,q.r*1.5);g.fillStyle='#fff0cc';g.fillRect(-q.r,-q.r,q.r*2,Math.max(.6,q.r*.4));g.restore();g.globalCompositeOperation='lighter'}
    else{g.lineWidth=q.r*1.3;g.globalAlpha=u*.28;g.beginPath();g.moveTo(q.x-q.vx*.055,q.y-q.vy*.055);g.lineTo(q.x,q.y);g.stroke();g.globalAlpha=u*.95;g.lineWidth=Math.max(.8,q.r*.6);g.beginPath();g.moveTo(q.x-q.vx*.035,q.y-q.vy*.035);g.lineTo(q.x,q.y);g.stroke();g.fillStyle='#fff8df';g.beginPath();g.arc(q.x,q.y,q.r*.48,0,TAU);g.fill()}
   }
  }
  g.globalCompositeOperation='source-over';
  if(layer!=='world')for(const q of labels){const u=1-q.life/q.max;g.globalAlpha=Math.min(1,q.life/.20);g.font='800 '+q.size+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.5;g.strokeStyle='#071627';g.fillStyle=q.c;const y=q.y-8-28*u;g.strokeText(q.value,q.x,y);g.fillText(q.value,q.x,y)}
  g.restore()
 }
 function border(g,w,h){if(reduce()||edge<=0)return;g.save();g.globalAlpha=edge*1.15;g.strokeStyle=edgeColor;g.lineWidth=5;g.strokeRect(3,3,w-6,h-6);g.restore()}
 return {emit,label,step,draw,border,offset(){return reduce()?[0,0]:[Math.sin(clock*83)*shake,Math.cos(clock*67)*shake*.65]},active(){return !reduce()&&(particles.length+rings.length+labels.length>0||edge>0||shake>0)},counts(){return [particles.length,rings.length,labels.length]}};
}
// Directly extracted ground branch of STAR CORE 1.0.1 valc32Draw
// Source: game.html blob 8241805ca224f28433994992c3d2cd9b53f6df54, lines 7753. No external media or duplicate game.html.
function coreGround420(g,e,u,animated){
 g.save();g.translate(e.x,e.y);const step=e.kind==='step',power=e.kind==='blast',crush=e.kind==='crush';g.scale(step?.30:power?.58:crush?.49:.43,step?.30:power?.58:crush?.49:.43);
 // Neutral shock outside the lethal grid. Preserve STAR CORE's ring/crack/dust geometry.
 if(animated&&!step){const R=(power?112:88)*(1-Math.pow(1-u,3))+12;g.globalAlpha=(1-u)*.20;g.fillStyle='#9aabc2';g.beginPath();g.ellipse(0,0,R,R*.50,0,0,TAU);g.fill();
  g.strokeStyle='#e6f1ff';g.globalAlpha=(1-u)*(1-u)*.80;g.lineWidth=2.4;g.beginPath();g.ellipse(0,0,R,R*.50,0,0,TAU);g.stroke();
  g.globalAlpha=(1-u)*.34;g.lineWidth=1.4;g.beginPath();g.ellipse(0,0,R*.74,R*.37,0,0,TAU);g.stroke();
  for(let j=0;j<(power?12:8);j++){const a=j*TAU/(power?12:8)+e.id*.71,d=(18+72*u)*(1+(j%3)*.08),x=Math.cos(a)*d,y=Math.sin(a)*d*.48,rad=5+11*u;
   g.globalAlpha=.24*(1-u);g.fillStyle=j%2?'#b9c7d6':'#d4d0c8';g.beginPath();g.ellipse(x,y-16*u,rad,rad*.62,0,0,TAU);g.fill();
   g.globalAlpha=.76*(1-u);g.fillStyle='#cbd6e1';g.save();g.translate(x,y-22*Math.sin(u*Math.PI));g.rotate(a+u*5);g.fillRect(-2.5,-1.8,5,3.6);g.restore();
  }
 }
 g.globalAlpha=(step?.48:.80)*(1-u);
 const rad=e.kind==='step'?45:e.kind==='crush'?92:e.kind==='intercept'?36:105;const r=animated?12+rad*(1-Math.pow(1-u,2)):rad*.65;g.strokeStyle=e.kind==='intercept'?'#bbf4ff':e.kind==='step'?'#efc99a':'#d5e2f0';g.lineWidth=e.kind==='step'?2:4;g.beginPath();g.ellipse(0,0,r,r*.50,0,0,TAU);g.stroke();if(e.kind!=='step'){g.lineWidth=2;g.strokeStyle='#513329';for(let j=0;j<7;j++){const v=j*TAU/7+e.id*.47;g.beginPath();g.moveTo(Math.cos(v)*8,Math.sin(v)*4);g.lineTo(Math.cos(v+.13)*r*.53,Math.sin(v+.13)*r*.26);g.lineTo(Math.cos(v)*r,Math.sin(v)*r*.50);g.stroke();}}if(animated){for(let j=0;j<(e.kind==='step'?6:14);j++){const v=j*TAU/(e.kind==='step'?6:14)+e.id*.31;const d=(18+rad*.58)*u;g.fillStyle=j%2?'#c6a17e':'#e8cdab';g.beginPath();g.ellipse(Math.cos(v)*d,Math.sin(v)*d*.55-u*12,3+u*6,2+u*4,0,0,TAU);g.fill();}}
 g.restore();
}
function starCore420(reduce){
 const events=[];let time=0,id=0;
 const duration={step:.34,crush:.76,blast:.84,intercept:.56};
 function emit(kind,x,y){if(reduce()||!duration[kind]||!Number.isFinite(x+y))return;events.push({id:++id,kind,x,y,at:time,life:duration[kind]});if(events.length>36){const i=events.findIndex(e=>e.kind==='step');events.splice(i<0?0:i,1)}}
 function step(dt){time+=dt;if(reduce()){events.length=0;return}for(let i=events.length-1;i>=0;i--)if(time-events[i].at>=events[i].life)events.splice(i,1)}
 function draw(g){if(reduce())return;for(const e of events)coreGround420(g,e,clamp((time-e.at)/e.life,0,1),true)}
 return {emit,step,draw,active:()=>!reduce()&&events.length>0,count:()=>events.length};
}
// Fit the physical canvas, without letterboxing or stretching input coordinates.
function fitArcade420(w,h,aw,ah,dpr=1){
 if(!(w>0&&h>0&&aw>0&&ah>0))return null;
 const scale=Math.min(aw/w,ah/h),width=Math.max(1,Math.floor(w*scale)),height=Math.max(1,Math.floor(h*scale)),density=clamp(dpr||1,1,2);
 return {width,height,pixelWidth:Math.max(1,Math.round(width*density)),pixelHeight:Math.max(1,Math.round(height*density))};
}

function circle(g,x,y,r,c,stroke){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.8;g.stroke()}}
function line(g,x,y,X,Y,c,w=2){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function rect(g,x,y,w,h,c,r=0){g.fillStyle=c;if(r&&g.roundRect){g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}else g.fillRect(x,y,w,h)}
function text(g,s,x,y,size=14,c='#fff',align='center'){g.fillStyle=c;g.font='700 '+size+'px system-ui';g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)}
function floor(g,m){const p=g.createLinearGradient(0,0,0,m.H);p.addColorStop(0,'#101d36');p.addColorStop(1,'#071322');rect(g,0,0,m.W,m.H,p);g.strokeStyle='#94c5e312';for(let x=0;x<m.W;x+=24){g.beginPath();g.moveTo(x,0);g.lineTo(x,m.H);g.stroke()}for(let y=0;y<m.H;y+=24){g.beginPath();g.moveTo(0,y);g.lineTo(m.W,y);g.stroke()}}
function drawBalls(g,m,reduced){for(const b of m.balls){
 if(!b.trail)b.trail=[];if(!reduced&&!m.paused&&!m.done&&!m.ready&&!b.attached){b.trail.push([b.x,b.y]);if(b.trail.length>14)b.trail.shift()}else if(m.ready||b.attached)b.trail.length=0;
 if(!reduced){g.save();g.globalCompositeOperation='lighter';for(let i=1;i<b.trail.length;i++){const a=b.trail[i-1],z=b.trail[i],u=i/b.trail.length;g.globalAlpha=u*.28;line(g,a[0],a[1],z[0],z[1],'#59caff',b.r*.4+b.r*u)}g.restore()}
 const grad=g.createRadialGradient(b.x-2,b.y-3,1,b.x,b.y,b.r);grad.addColorStop(0,'#fff');grad.addColorStop(.5,'#daeaf5');grad.addColorStop(1,'#5682ac');circle(g,b.x,b.y,b.r,grad,'#e6f9ff')
}}
function drawPin(g,m,reduced,world){floor(g,m);if(!reduced){const glow=g.createRadialGradient(180,250,12,180,250,220);glow.addColorStop(0,'#256aa52f');glow.addColorStop(1,'#07132200');rect(g,0,0,m.W,m.H,glow);for(let i=0;i<12;i++){const y=72+i*35,lit=(i+Math.floor(m.time*7))%6===0;circle(g,11,y,lit?3.5:2,lit?'#8ceaff':'#32516d');circle(g,349,y,lit?3.5:2,lit?'#ffd16e':'#4b4160')}}world?.();for(const [a,y,c,z] of m.rails){line(g,a,y,c,z,'#334a70',8);line(g,a,y,c,z,'#7bb5dc',3)}for(const [a,y,c,z] of m.slings){line(g,a,y,c,z,'#4f698c',11);line(g,a,y,c,z,'#ff80bb',5)}
 for(const l of m.lanes){rect(g,l.x-15,l.y-10,30,20,l.lit?'#f5bd50':'#2c4360',6);text(g,l.lit?'★':'◇',l.x,l.y,14,l.lit?'#382512':'#c8e3f8')}
 for(const t of m.targets){circle(g,t.x,t.y,t.r+4,t.t>0?'#fff':t.lit?'#e9a950':'#354b75','#81b6de');circle(g,t.x,t.y,t.r-2,t.lit?'#ffda79':'#243754');text(g,t.lit?'✓':'T',t.x,t.y,10,t.lit?'#281b0c':'#cbe5ff')}
 for(let i=0;i<m.bumps.length;i++){const b=m.bumps[i],c=COL[i];if(!reduced&&b.t>0){g.save();g.globalAlpha=b.t/.23*.65;circle(g,b.x,b.y,b.r+10+b.t*27,c);g.restore()}circle(g,b.x,b.y,b.r+4+(reduced?0:b.t*16),'#243958',c);circle(g,b.x,b.y,b.r-3,b.t>0?'#fff6d0':c);circle(g,b.x,b.y,b.r-10,'#17273e');text(g,'100',b.x,b.y,12)}
 text(g,'STAR TABLE',180,320,23,'#9fcdf2');text(g,'MISSION '+m.mission+'   ×'+m.mult,180,342,13,'#f9d97c');
 for(let i=0;i<2;i++){const x=i===0?112:245,y=520,a=m.angles[i],X=x+Math.cos(a)*61,Y=y+Math.sin(a)*61;line(g,x,y,X,Y,'#25384c',20);line(g,x,y,X,Y,(i===0?m.left:m.right)?'#fff0a6':'#e5b95b',14);line(g,x,y,X,Y,(i===0?m.left:m.right)?'#fff':'#ffe7a2',5);circle(g,x,y,10,'#d7e1ed','#6d8a9f')}
 rect(g,316,543-29*m.charge,16,25,'#ffcc65',4);if(m.ready){rect(g,314,390,20,70,'#182a42',5);rect(g,318,456-62*m.charge,12,Math.max(2,62*m.charge),m.charge>.8?'#ff936d':'#75e2ff',3);text(g,'発射',324,480,12,'#fff');text(g,'発射ボタンを長押し',180,392,14,'#ffe9aa')}if(m.save>0)text(g,'BALL SAVE '+Math.ceil(m.save),180,366,12,'#80f1ce');drawBalls(g,m,reduced)}
const POW={wide:['W','#76c7f7','幅拡大'],multi:['×3','#ffca69','分裂'],laser:['L','#ff7288','レーザー'],sticky:['C','#c0a3ff','吸着'],slow:['S','#81e4b4','低速'],shield:['◆','#8de8ff','防御'],life:['+1','#ffadca','残機']};
function drawBreak(g,m,reduced,world){floor(g,m);if(!reduced){const glow=g.createRadialGradient(m.paddle.x,m.paddle.y,3,m.paddle.x,m.paddle.y,115);glow.addColorStop(0,'#59b3ff2e');glow.addColorStop(1,'#59b3ff00');rect(g,0,0,m.W,m.H,glow)}world?.();for(const r of m.bricks)if(r.hp>0){const c=r.boss?'#e3a94b':['#f2748f','#ffd078','#79d7bb','#78afe7','#bca7f8'][Math.floor((r.y-39)/25)%5];rect(g,r.x,r.y,r.w,r.h,r.t>0?'#fff':c,4);rect(g,r.x+2,r.y+2,r.w-4,4,'#ffffff80',2);rect(g,r.x+2,r.y+r.h-4,r.w-4,2,'#102b424f',1);if(!reduced&&r.t>0){g.save();g.globalAlpha=r.t/.18*.65;g.strokeStyle=c;g.lineWidth=2;g.strokeRect(r.x-2,r.y-2,r.w+4,r.h+4);g.restore()}if(r.hp>1)text(g,String(r.hp),r.x+r.w/2,r.y+r.h/2,12,'#142a41');if(r.boss)text(g,'◆',r.x+6,r.y+11,9,'#443314')}
 for(const q of m.items){const [s,c]=POW[q.type];if(!reduced){g.save();g.globalAlpha=.35+.12*Math.sin(m.time*10+q.x);circle(g,q.x,q.y,13,c);g.restore()}circle(g,q.x,q.y,10,c,'#fff');text(g,s,q.x,q.y,9,'#14253a')}
 for(const l of m.lasers){if(!reduced)line(g,l.x,l.y,l.x,l.y+21,'#ff719b60',8);line(g,l.x,l.y,l.x,l.y+13,'#ff719b',3);line(g,l.x,l.y,l.x,l.y+9,'#fff5c4',1.3)}
 const p=m.paddle;rect(g,p.x-p.w/2,p.y,p.w,p.h,'#5ba5d5',6);rect(g,p.x-p.w/2+4,p.y+2,p.w-8,4,'#c1edff',3);if(m.power.laser>0){circle(g,p.x-p.w*.36,p.y,5,'#ff7798');circle(g,p.x+p.w*.36,p.y,5,'#ff7798')}if(m.shield){if(!reduced)line(g,5,m.H-5,m.W-5,m.H-5,'#7fffe245',10);line(g,5,m.H-5,m.W-5,m.H-5,'#7fffe2',4)}drawBalls(g,m,reduced);if(m.ready)text(g,'タップ・発射でスタート',180,400,15,'#ffebaa')}
const ITEM={fire:['火','#ff9365'],bomb:['＋','#d5c6ff'],speed:['速','#8ee3b4'],kick:['蹴','#72d6ed']};
function drawBomber(g,m,reduced,you=0,world,view={}){const S=27;rect(g,0,0,m.W,m.H,'#11283d');for(let y=0;y<m.R;y++)for(let x=0;x<m.C;x++){const k=y*m.C+x,a=m.board[k],X=x*S,Y=y*S;rect(g,X+1,Y+1,S-2,S-2,(x+y)%2?'#25485a':'#2a5060',3)}
 world?.();
 for(let y=0;y<m.R;y++)for(let x=0;x<m.C;x++){const k=y*m.C+x,a=m.board[k],X=x*S,Y=y*S;if(a===1){rect(g,X+1,Y+1,S-2,S-2,'#172b44',4);rect(g,X+3,Y+3,S-6,7,'#587a97',2);line(g,X+3,Y+S-5,X+S-3,Y+S-5,'#081928',3)}else if(a===2){rect(g,X+2,Y+2,S-4,S-4,'#ad7854',3);line(g,X+4,Y+4,X+S-4,Y+S-4,'#e8bd78',3);line(g,X+4,Y+S-4,X+S-4,Y+4,'#e8bd78',3);rect(g,X+9,Y+9,9,9,'#725240',2)}else if(m.items.has(k)){const [label,c]=ITEM[m.items.get(k)];circle(g,X+S/2,Y+S/2,10,c,'#fff');text(g,label,X+S/2,Y+S/2,12,'#183040')}}
 for(const b of m.bombs){const x=b.x*S+S/2,y=b.y*S+S/2,u=reduced?0:Math.sin(m.time*(b.t<.8?14:6))*.75;
  {g.save();g.strokeStyle='#071322';g.lineWidth=3.8;g.beginPath();g.arc(x,y,11.8,0,TAU);g.stroke();g.strokeStyle=b.t<.8?'#ffd273':'#a1e5ff';g.lineWidth=2;g.beginPath();g.arc(x,y,11.8,-Math.PI/2,-Math.PI/2+TAU*clamp(b.t/2.5,0,1));g.stroke();g.restore()}
  const drop=reduced?0:clamp((.18-(2.5-b.t))/.18,0,1),settle=Math.sin(drop*Math.PI);g.save();g.translate(x,y+6);g.scale(1+.18*settle,1-.22*settle);g.translate(-x,-y-6);circle(g,x,y,9+u,'#101b33',b.t<.7?'#ff8b78':'#89b7e0');circle(g,x-3,y-3,2,'#6883a5');line(g,x+3,y-7,x+6,y-12,'#dfbf7d',2);circle(g,x+6,y-12,3,'#ffe18b');if(b.t<.7)circle(g,x,y,3.5,'#ff6f6f');g.restore();if(drop>0){g.save();g.globalAlpha=drop*.65;g.strokeStyle='#d3edf5';g.lineWidth=.8;g.beginPath();g.ellipse(x,y+6,7+(1-drop)*6,2+(1-drop)*2,0,0,TAU);g.stroke();g.restore()}
  if(!reduced){const a=m.time*13+b.x;line(g,x+6,y-12,x+6+Math.cos(a)*4,y-12+Math.sin(a)*4,'#fff3ab',1.5)}
 }
 // Every lethal cell has a persistent outline. Fire geometry cannot spill into safe cells.
 for(const [k,t] of m.flames){const cx=k%m.C,cy=Math.floor(k/m.C),x=cx*S,y=cy*S,X=x+S/2,Y=y+S/2,u=clamp(t/.58,0,1),r=reduced?7:7+3*Math.sqrt(u);
  g.save();g.beginPath();g.rect(x,y,S,S);g.clip();
  rect(g,x+1,y+1,S-2,S-2,'#7b281b',3);g.strokeStyle='#ffad57';g.lineWidth=1.7;g.strokeRect(x+1.5,y+1.5,S-3,S-3);
  for(const [dx,dy] of DIR){const nx=cx+dx,ny=cy+dy;if(nx<0||nx>=m.C||ny<0||ny>=m.R||!m.flames.has(ny*m.C+nx))continue;
   const ex=X+dx*S*.55,ey=Y+dy*S*.55;line(g,X,Y,ex,ey,'#b9461f',r*2.25);line(g,X,Y,ex,ey,'#ff9e36',r*1.5);line(g,X,Y,ex,ey,'#ffdd71',r*.78);line(g,X,Y,ex,ey,'#fff7d0',r*.35)}
  circle(g,X,Y,r+1,'#ff8029');circle(g,X,Y,r*.76,'#ffce58');circle(g,X,Y,r*.40,'#fff7d8');
  if(!reduced){g.globalAlpha=.85*Math.sqrt(u);for(let j=0;j<5;j++){const a=j*TAU/5+k*.41+(1-u)*.7,d=3+7*(1-u),sx=X+Math.cos(a)*d,sy=Y+Math.sin(a)*d;line(g,sx,sy,sx+Math.cos(a)*3.2,sy+Math.sin(a)*3.2,'#fff2b2',1.1)}}
  g.restore();
 }
 // The presentation clock and visual projection never write to authoritative state.
 const rig=window.StarCoreRig,ahead=reduced||m.done?0:clamp(Number(view.ahead)||0,0,.075),after=m.done?clamp(Number(view.after)||0,0,1.2):0,vt=m.time+ahead+after;
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const visible=m.players.filter(p=>p.alive||p.koAt>=0&&vt-p.koAt<1.05).map(p=>{
  const move=p.alive?Math.min(1,p.move+ahead*p.speed):p.move;
  const px=p.alive&&ahead>0?p.fromX+(p.x-p.fromX)*move:p.px,py=p.alive&&ahead>0?p.fromY+(p.y-p.fromY)*move:p.py;
  return {p,move,x:px*S+S/2,y:py*S+S/2};
 }).sort((a,b)=>a.y-b.y);
 for(const {p,move,x,y} of visible){
  const [dx,dy]=p.dir,target=Math.atan2(dy,dx),prev=p.prevDir||p.dir,prevYaw=Math.atan2(prev[1],prev[0]),yaw=reduced?target:target+rig.angleDelta(target,prevYaw)*(1-smooth(move/.3));
  const moving=!reduced&&p.alive&&move<1?smooth(move/.12)*smooth((1-move)/.12):0,gait=move*TAU,run=clamp(p.speed/4,0,1.65),t=reduced?0:vt;
  const age=vt-(p.placeAt??-1),phase=clamp(age/.28,0,1),place=reduced||!p.alive||age<0||age>=.28?0:phase<.28?(.25+.75*Math.sin(phase/.28*Math.PI/2)):Math.cos((phase-.28)/.72*Math.PI/2)**2;
  const fa=vt-(p.fearAt??-1),fu=clamp(fa/.48,0,1),fear=!p.alive||reduced||fa<0||fa>=.48?0:(p.fearPower||0)*(fu<.18?.28+.72*smooth(fu/.18):1-smooth((fu-.18)/.82));
  const ko=!p.alive,ka=ko?clamp(vt-p.koAt,0,1.05):0,flight=ko&&!reduced?Math.sin(Math.PI*clamp(ka/.55,0,1)):0,fall=ko&&!reduced?smooth(ka/.58):0,fade=ko?1-smooth((ka-.76)/.29):1;
  const kdx=p.koDX||0,kdy=p.koDY||0,kSign=kdx<0?-1:kdx>0?1:(kdy<0?-1:1),shift=ko&&!reduced?7*smooth(ka/.45):0;
  const panicX=(p.fearDX||0)*fear*1.5,panicY=(p.fearDY||0)*fear*1.1,shiver=fear*Math.sin(fa*34)*.35;
  const crouch=Math.max(place,fear*.7),baseZ=27+Math.sin(t*4)*(1-moving)*1.3+Math.abs(Math.sin(gait))*moving*(3+run*2);
  g.save();
  if(ko){g.translate(x+kdx*shift,y+kdy*shift-9*flight);g.rotate(reduced?0:kSign*fall*1.35);g.globalAlpha*=fade;}
  else if(fear){g.translate(panicX+shiver,panicY);}
  rig.draw(g,{x:ko?0:x,y:ko?8:y+8,anim:{scarfYaw:yaw},ftPalette:rig.skins[p.id],jumpZ:0},{yaw,fx:Math.cos(yaw),fy:Math.sin(yaw),m:moving,run,gait,q:0,sw:0,progress:0,hit:ko&&!reduced&&ka<.16?1-smooth(ka/.16):0,land:ko?fall:0,dash:0,burstQ:0,spin:false,sx:1+.12*crouch+.12*fall,sy:1-.14*crouch-.2*fall,z:baseZ-9*crouch-9*fall,lean:Math.cos(yaw)*(moving*.12+.12*place)+(p.fearDX||0)*fear*.22,ox:0,oy:0,scale:.32,place:place*(1-fear),fear,ko},t,t,0,null,null);
  g.restore();
  if(ko){g.save();g.globalAlpha*=fade;text(g,'K.O.',x,y-17,8,'#ffc2c5');g.restore();}
 }
 for(const {p,x,y} of visible)if(p.alive&&p.id===you){g.save();g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.arc(x,y,12,0,TAU);g.stroke();text(g,'YOU',x,y-17,7,'#fff');g.restore()}

}
const labels={pinball:'ピンボール',breakout:'ブロック崩し',bomber:'爆発王'};
function mount(kind,api){const cfg={...api.gameCfg(),seed:freshSeed78()},m=model78(kind,cfg),name=labels[kind],token=api.setup(name,kind==='bomber'?'CPU対戦・爆風バトル':cfg.mode==='practice'?'練習・残機無制限':cfg.mode==='mission'?'ミッション制':cfg.mode==='endless'?'エンドレス':'スコア・ステージ制',kind==='pinball'?'左右のフリッパーを同時に操作。発射は長押しで強さ調整。全ターゲットとレーン点灯でマルチボール。':kind==='breakout'?'パドルを左右へ動かして全ブロックを破壊。落下アイテムを拾って強化。':'スティックで移動、爆弾で十字の爆風。壁の破壊、強化、連鎖、爆風回避で勝利。');
 const {el,btn,listen,clean,stage,actions,reduce,sound,say,record,live}=api,canvas=el('canvas','','canvas37 arc418-canvas'),board=el('div','','arc420-board'),hud=el('div','','arc418-hud'),h1=el('strong'),h2=el('strong'),h3=el('strong'),sub=el('p','','arc418-sub');canvas.width=m.W;canvas.height=m.H;canvas.setAttribute('aria-label',name+'のゲーム画面');hud.append(h1,h2,h3);board.append(canvas);stage.append(hud,board,sub);const g=canvas.getContext('2d'),fx=effects418(reduce),core=kind==='bomber'?starCore420(reduce):null,key='offline-arcade418-best-'+kind+'-'+(cfg.mode||'default');let best=0;try{best=Number(localStorage.getItem(key))||0}catch{}let resultSaved=false,scoreSubmitted=false,resultShown50=false,last=0,acc=0,raf=0,overlay='',overlayT=0,overlayMax=0,overlayPriority=0,shown='',finalT=0,endAge=0;const inputs=new Map(),holdResets=[];let stickReset=null;
 const root=document.documentElement;
 if(root?.dataset)root.dataset.arcade420=kind;
 let fitObserver=null;
 function resizeBoard(){
  const fit=fitArcade420(m.W,m.H,board.clientWidth,board.clientHeight,window.devicePixelRatio||1);
  if(!fit)return;
  if(canvas.style){canvas.style.width=fit.width+'px';canvas.style.height=fit.height+'px'}
  if(canvas.width!==fit.pixelWidth||canvas.height!==fit.pixelHeight){canvas.width=fit.pixelWidth;canvas.height=fit.pixelHeight;draw()}
 }
 function save(){if(m.score>best){best=m.score;try{localStorage.setItem(key,String(best))}catch{}}}
 function setOverlay(s,t=.8,priority=0){if(overlayT>0&&priority<overlayPriority)return;overlay=s;overlayT=overlayMax=t;overlayPriority=priority}
 function pos(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*m.W/Math.max(1,r.width),(e.clientY-r.top)*m.H/Math.max(1,r.height)]}
 function release(){stickReset?.();for(const reset of holdResets)reset();inputs.clear();if(kind==='pinball'){m.left=m.right=false;m.plunger=false;m.charge=0}else if(kind==='breakout')m.left=m.right=false;else m.control=[0,0]}
 function pause(force){if(m.done)return;m.paused=force===undefined?!m.paused:force;release();last=0;acc=0;pauseBtn.textContent=m.paused?'再開':'一時停止';api.audioScene392(m.paused?'pause':'play',m.paused?'pause':'resume');say(m.paused?'一時停止':'再開')}
 const pauseBtn=btn('一時停止',()=>pause(),actions);api.restart(()=>mount(kind,api));debug78(kind,cfg,m,api);
 function holdButton(label,on,off,parent){const b=el('button',label,'arc418-hold');b.type='button';parent.append(b);let pid=null,keyboard=false;const end=(e,commit=true)=>{if(e&&e.pointerId!==pid)return;const was=pid;pid=null;keyboard=false;b.classList.remove('held');off(commit);if(was!==null)try{if(b.hasPointerCapture(was))b.releasePointerCapture(was)}catch{}};holdResets.push(()=>end(null,false));listen(b,'pointerdown',e=>{if(pid!==null||m.paused||m.done)return;e.preventDefault();pid=e.pointerId;try{b.setPointerCapture(pid)}catch{}b.classList.add('held');on()});for(const t of ['pointerup','pointercancel'])listen(window,t,e=>{if(pid!==null&&e.pointerId===pid)end(e,t==='pointerup')},true);listen(b,'lostpointercapture',e=>end(e,false));listen(b,'contextmenu',e=>e.preventDefault());listen(b,'keydown',e=>{if((e.key===' '||e.key==='Enter')&&!keyboard){e.preventDefault();keyboard=true;b.classList.add('held');on()}});listen(b,'keyup',e=>{if(keyboard&&(e.key===' '||e.key==='Enter')){e.preventDefault();keyboard=false;b.classList.remove('held');off(true)}});listen(b,'blur',()=>{if(keyboard){keyboard=false;off(false)}b.classList.remove('held')});clean.push(()=>{pid=null;keyboard=false;off(false)});return b}
 const ctl=el('div','','arc418-controls');stage.append(ctl);
 if(kind==='pinball'){holdButton('左フリッパー',()=>{if(!m.paused&&!m.done){m.left=true;sound('flip')}},()=>{m.left=false},ctl);holdButton('長押しで発射',()=>{if(m.ready&&!m.paused&&!m.done){m.plunger=true;sound('charge418')}},ok=>{if(ok&&m.plunger&&!m.paused)m.launch();m.plunger=false;if(!ok)m.charge=0},ctl);holdButton('右フリッパー',()=>{if(!m.paused&&!m.done){m.right=true;sound('flip')}},()=>{m.right=false},ctl);
 listen(canvas,'pointerdown',e=>{if(m.paused||m.done)return;e.preventDefault();const [x,y]=pos(e);try{canvas.setPointerCapture(e.pointerId)}catch{}if(m.ready&&x>310){inputs.set(e.pointerId,'launch');m.plunger=true}else{const k=x<m.W/2?'left':'right';inputs.set(e.pointerId,k);m[k]=true;sound('flip')}});for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,e=>{const k=inputs.get(e.pointerId);inputs.delete(e.pointerId);if(k==='launch'){if(type==='pointerup'&&m.plunger&&!m.paused)m.launch();else m.charge=0;m.plunger=false}else if(k&&!Array.from(inputs.values()).includes(k))m[k]=false})
 }else if(kind==='breakout'){holdButton('◀',()=>{m.left=true},()=>{m.left=false},ctl).classList.add('desktop-move76');btn('ボールを発射',()=>{if(!m.paused)m.launch()},ctl);holdButton('▶',()=>{m.right=true},()=>{m.right=false},ctl).classList.add('desktop-move76');listen(canvas,'pointerdown',e=>{if(m.paused||m.done)return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}inputs.set(e.pointerId,'drag');m.target=pos(e)[0]});listen(canvas,'pointermove',e=>{if(inputs.has(e.pointerId)){e.preventDefault();m.target=pos(e)[0]}});for(const t of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,t,e=>{if(inputs.has(e.pointerId)&&t==='pointerup'&&m.ready&&!m.paused)m.launch();inputs.delete(e.pointerId)})
 }else{ctl.classList.add('arc418-bomber-ctl');const move=(dx,dy)=>{if(!m.paused&&!m.done){m.control=[dx,dy];m.move(m.players[0],dx,dy)}};const right=api.stick39(ctl,{left:()=>move(-1,0),right:()=>move(1,0),up:()=>move(0,-1),down:()=>move(0,1),drop:()=>{if(!m.paused&&m.place())sound('bomb418')},stop:()=>{m.control=[0,0]}},{active:()=>!m.paused&&!m.done,continuous:true,buttons:[['爆弾を置く','drop','A']]});stickReset=right.resetStick;}
 const dirs={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]},keys=new Set();
 function keymap(e){return e.key.length===1?e.key.toLowerCase():e.key}
 listen(document,'keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||''))return;const k=keymap(e);if(e.target?.tagName==='BUTTON'&&(k===' '||k==='Enter'))return;if(k==='Escape'){e.preventDefault();if(!e.repeat)pause();return}if(m.paused||m.done)return;if(!dirs[k]&&![' ','z','x'].includes(k))return;e.preventDefault();keys.add(k);if(kind==='pinball'){if(k==='ArrowLeft'||k==='a'||k==='z')m.left=true;if(k==='ArrowRight'||k==='d'||k==='x')m.right=true;if(k===' '&&m.ready)m.plunger=true}else if(kind==='breakout'){if(k==='ArrowLeft'||k==='a')m.left=true;if(k==='ArrowRight'||k==='d')m.right=true;if(k===' '&&!e.repeat)m.launch()}else{if(dirs[k]){m.control=dirs[k];m.move(m.players[0],...m.control)}if(k===' '&&!e.repeat)m.place()}});
 listen(document,'keyup',e=>{const k=keymap(e);if(!keys.has(k))return;keys.delete(k);if(kind==='pinball'){if(['ArrowLeft','a','z'].includes(k))m.left=['ArrowLeft','a','z'].some(x=>keys.has(x));if(['ArrowRight','d','x'].includes(k))m.right=['ArrowRight','d','x'].some(x=>keys.has(x));if(k===' '&&m.plunger&&!m.paused)m.launch()}else if(kind==='breakout'){if(['ArrowLeft','a'].includes(k))m.left=['ArrowLeft','a'].some(x=>keys.has(x));if(['ArrowRight','d'].includes(k))m.right=['ArrowRight','d'].some(x=>keys.has(x))}else if(dirs[k])m.control=Array.from(keys).reverse().map(x=>dirs[x]).find(Boolean)||[0,0]});
 listen(window,'blur',()=>{keys.clear();release();if(!m.done&&!m.paused)pause(true)});listen(document,'visibilitychange',()=>{if(document.hidden){keys.clear();release();if(!m.done&&!m.paused)pause(true)}});
 const cues={hit:'hit',wall:'tap',flipper:'hit',launch:'launch418',brick:'hit',break:'clear',paddle:'hit',laser:'laser418',power:'pickup418',catch:'flip',shield:'guard418',bomb:'bomb418',explode:'explode418',crate:'break418',kick:'hit',pickup:'pickup418',ko:'lose418',mission:'stage',multi:'win418',skill:'clear',save:'guard418',stage:'stage',round:'start',drain:'drop',roundResult:'stage',win:'win',lose:'lose',draw:'draw'};
 const japanese={wide:'パドル拡大',multi:'マルチボール',laser:'レーザー',sticky:'吸着',slow:'スロー',shield:'シールド',life:'残機＋1',fire:'火力UP',bomb:'爆弾数UP',speed:'速度UP',kick:'キック解禁'};
 const profiles={
 hit:['#7de6ff',18,29,200,.55],wall:['#75c5eb',5,13,105,0],flipper:['#fce38c',14,26,190,.6],launch:['#78edff',24,38,235,.8],
 brick:['#a4ddff',10,20,135,.3],break:['#ffd575',25,34,220,.8,'chip'],paddle:['#7beaff',12,26,175,.4],
 laser:['#ff80a2',7,15,130,0],power:['#a0ffcc',32,48,200,1.3],catch:['#d6baff',14,28,120,.3],shield:['#7affd9',36,53,210,1.2],
 bomb:['#b3cfff',10,19,120,0],explode:['#f0e4d1',42,48,220,1.5],crate:['#d1bbc0',24,32,170,.65,'chip'],
 kick:['#9ee3ff',14,28,180,.5],pickup:['#9dffcb',22,36,180,.6],ko:['#ff738b',38,51,230,1.9],
 mission:['#ffdb69',56,86,250,2.2],multi:['#c5a2ff',52,78,230,1.7],skill:['#e4f99a',27,40,185,1],
 save:['#81f8dc',30,50,185,1],stage:['#79e7ff',34,60,190,.5],round:['#b9adff',28,52,175,.5],
 chain:['#e5ecff',56,72,245,1.7],roundResult:['#ffe3a0',44,72,215,1.6],win:['#ffdc71',60,92,245,2.3],
 lose:['#ff8297',32,54,170,.8],draw:['#abcaf1',22,48,150,.5],drain:['#9fb6dc',12,25,130,.3]
 };
 function consume(){const a=m.events.splice(0),played=new Set();
  for(const e of a){
   if(core){const k=e.type==='explode'?'blast':e.type==='crate'?'crush':e.type==='kick'?'intercept':e.type==='walk'?'step':null;if(k)core.emit(k,e.x,e.y)}
   const cue=e.type==='chain'?'explode418':cues[e.type];if(cue&&!played.has(cue)){played.add(cue);sound(cue)}
   const p=profiles[e.type];if(p){const x=e.type==='round'?m.W/2:e.x,y=e.type==='round'?m.H/2:e.y;fx.emit(x,y,...p)}
   if(e.type==='points')fx.label(clamp(e.x,25,m.W-25),clamp(e.y,48,m.H-12),'+'+e.n,'#fff1a3',e.n>=500?17:12);
   if(e.type==='hit'&&e.combo>=4&&e.combo%4===0){fx.label(e.x,Math.max(50,e.y-15),e.combo+' COMBO','#9af3ff',15);setOverlay(e.combo+' COMBO',.8,1)}
   if(e.type==='break'&&e.combo>=5&&e.combo%5===0){setOverlay(e.combo+' COMBO!',.85,1);fx.label(e.x,Math.max(50,e.y-13),e.combo+' COMBO','#ffe195',15)}
   if(e.type==='break'&&e.boss){setOverlay('BOSS BLOCK BREAK!',1.25,2);fx.emit(e.x,e.y,'#ffd76b',48,56,240,1.6,'chip')}
   if(e.type==='chain'){setOverlay(e.count+' CHAIN EXPLOSION!',1.15,2);fx.label(e.x,e.y,e.count+' CHAIN','#ffdd8a',15)}
   if(e.type==='mission'){record('ミッション '+e.mission+' 完了');setOverlay('MISSION COMPLETE',1.4,3)}
   if(e.type==='multi'){record('マルチボール開始');setOverlay('MULTIBALL!',1.4,3)}
   if(e.type==='power'||e.type==='pickup'&&e.id===0){record(japanese[e.power||e.item]);setOverlay(japanese[e.power||e.item],.95,2)}
   if(e.type==='stage'){setOverlay('STAGE '+e.level,1.2,3);record('ステージ '+e.level)}
   if(e.type==='round'){setOverlay('ROUND '+e.round,1.2,3);record('ラウンド '+e.round)}
   if(e.type==='roundResult'){record(e.winner<0?'引き分け':e.winner===0?'YOU WIN':'CPU '+e.winner+' 勝利');setOverlay(e.winner<0?'DRAW':e.winner===0?'ROUND WIN':'CPU '+e.winner+' WIN',2.3,4)}
   if(e.type==='ko'){record(e.id===0?'あなたが撃破された':'CPU '+e.id+' 撃破');fx.label(clamp(e.x,27,m.W-27),Math.max(44,e.y),'K.O.','#ffc4c5',17);if(e.id===0)setOverlay('K.O. / 観戦中',1.3,3)}
   if(e.type==='save'){setOverlay('BALL SAVED!',1.1,3);record('ボールセーブ')}
   if(e.type==='drain')setOverlay('残機 '+(Number.isFinite(m.stock)?m.stock:'∞'),1,2);
   if(e.type==='win'||e.type==='lose'||e.type==='draw'){save();resultSaved=true;finalT=reduce()?0:1.8;record(e.type==='win'?'クリア・勝利':e.type==='draw'?'引き分け':'ゲーム終了')}
  }
 }
 function stat(n,v){if(n.textContent!==v)n.textContent=v}
 function draw(){const reduced=reduce(),off=kind==='bomber'?[0,0]:fx.offset();g.setTransform(canvas.width/m.W,0,0,canvas.height/m.H,0,0);rect(g,0,0,m.W,m.H,'#071322');g.save();g.translate(off[0],off[1]);drawOnlineFrame(g,m,reduced,0,fx,core,{after:endAge});g.restore();fx.border(g,m.W,m.H);
 if(kind==='bomber'){const p=m.players[0];stat(h1,'残り '+Math.ceil(m.clock)+'秒');stat(h2,'生存 '+m.players.filter(p=>p.alive).length+'/'+m.players.length);stat(h3,'勝利 '+m.wins[0]+'/'+m.goal);stat(sub,'火力 '+p.range+'　爆弾 '+m.bombs.filter(b=>b.owner===0).length+'/'+p.capacity+'　速度 '+p.speed.toFixed(1)+(p.kick?'　キック可':'')+'　BEST '+Math.max(best,m.score))}
 else{stat(h1,'得点 '+m.score);stat(h2,'残機 '+(Number.isFinite(m.stock)?m.stock:'∞'));stat(h3,kind==='pinball'?'×'+m.mult+' / M '+m.mission:'STAGE '+m.level);stat(sub,kind==='pinball'?'BEST '+Math.max(best,m.score)+'　'+m.balls.length+' BALL　'+(m.ready?'発射待ち':'COMBO '+m.combo):'BEST '+Math.max(best,m.score)+'　残り '+m.bricks.filter(r=>r.hp>0).length+'　'+Object.keys(m.power).filter(k=>m.power[k]>0).map(k=>japanese[k]+' '+Math.ceil(m.power[k])+'s').join(' / '))}
 const title=m.done?(kind==='bomber'?m.result==='win'?'VICTORY!':m.result==='draw'?'DRAW':'FINISH':m.stock<=0?'GAME OVER':'CLEAR!'):m.paused?'PAUSE':overlayT>0?overlay:'';
 const watchKO=kind==='bomber'&&!reduced&&!m.paused&&(m.done||m.roundOver>0)&&m.players.some(p=>!p.alive&&p.koAt>=0&&m.time+endAge-p.koAt<1.05);
 if(title&&!watchKO){const central=m.done||m.paused||m.roundOver>0,y=central?m.H/2:Math.min(m.H-36,kind==='pinball'?286:kind==='breakout'?17:15),h=central?58:28,w=central?m.W-20:m.W-12,u=reduced||central?1:Math.min(1,(overlayMax-overlayT)*9,overlayT*7);g.save();g.globalAlpha=clamp(u,0,1);rect(g,(m.W-w)/2,y-h/2,w,h,'#081523eb',8);line(g,(m.W-w)/2+12,y+h/2-3,(m.W+w)/2-12,y+h/2-3,'#70dfff',2);text(g,title,m.W/2,y,Math.min(central?27:16,w/(title.length||1)*1.55),'#ffe8a7');g.restore()}
 const status=m.done?'結果：'+title+'　スコア '+m.score:m.paused?'一時停止':kind==='bomber'&&!m.players[0].alive?'撃破されました。残りの対戦を観戦中。':m.ready?'発射待ち':kind==='bomber'?'爆風を避けて最後まで生き残ろう！':'プレイ中';
 if(status!==shown){shown=status;say(status)}
 }
 function frame(ts){if(!live(token))return;const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;if(!m.paused&&!m.done){acc+=dt;let n=0;while(acc>=1/180&&n++<12){m.step(1/180);acc-=1/180}overlayT=Math.max(0,overlayT-dt)}if(!m.paused){if(m.done)endAge+=dt;fx.step(dt);core?.step(dt);finalT=Math.max(0,finalT-dt)}consume();draw();if(m.done&&!scoreSubmitted){scoreSubmitted=true;save();resultSaved=true;const cleared=kind==='bomber'?m.result==='win':m.stock>0;api.submitGameScore?.(token,m.score,cleared)}if(m.done&&!resultShown50&&finalT<=0){resultShown50=true;const dispose=window.OfflineDesign50?.resultSheet(kind,m,{name,again:()=>mount(kind,api),back:()=>document.getElementById('back37')?.click()});if(dispose)clean.push(dispose)}if(live(token)&&(!m.done||(!reduce()&&(finalT>0||fx.active()||core?.active()))))raf=requestAnimationFrame(frame)}
 clean.push(()=>{cancelAnimationFrame(raf);release();fitObserver?.disconnect();if(root?.dataset?.arcade420===kind)delete root.dataset.arcade420;save()});
 consume();draw();resizeBoard();if(typeof ResizeObserver==='function'){fitObserver=new ResizeObserver(resizeBoard);fitObserver.observe(board)}
 listen(window,'resize',resizeBoard);raf=requestAnimationFrame(frame);return m
}
// Shared render path for local and network matches; slot identity is preserved.
function drawOnlineFrame(g,m,reduced,slot=0,fx=null,core=null,view={}){const world=()=>{core?.draw(g);fx?.draw(g,'world')};if(m.kind==='pinball')drawPin(g,m,reduced,world);else if(m.kind==='breakout')drawBreak(g,m,reduced,world);else drawBomber(g,m,reduced,slot,world,view);fx?.draw(g,'labels')}

/* Deterministic local simulation and opt-in diagnostics. Never uploads player data. */
function seeded78(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function freshSeed78(){try{return crypto.getRandomValues(new Uint32Array(1))[0]||1}catch{return Math.floor(Math.random()*4294967295)||1}}
function model78(kind,cfg){const c={...cfg,random:seeded78(cfg.seed)};if(kind==='pinball')return pinballModel(c);if(kind==='breakout')return breakoutModel(c);if(kind==='bomber')return bomberModel(c);throw Error('Unknown game')}
function state78(m){return JSON.stringify(m,(k,v)=>['events','trail','paused'].includes(k)||typeof v==='function'?undefined:v instanceof Map?[...v]:v instanceof Set?[...v]:v===Infinity?'Infinity':v)}
const replayFields78={pinball:['left','right','charge','plunger'],breakout:['left','right','target'],bomber:['control']};
const replayCalls78={pinball:['launch'],breakout:['launch'],bomber:['move','place']};
function journal78(kind,cfg,m){
 let tick=0,inside=0,overflow=false,ops=[];
 const add=(type,key,value)=>{if(inside||overflow)return;if(ops.length>=20000||tick>324000){overflow=true;ops=[];return}ops.push([tick,type,key,value])};
 const copy=v=>Array.isArray(v)?v.slice():v;
 for(const k of replayFields78[kind]){let value=m[k];Object.defineProperty(m,k,{enumerable:true,configurable:true,get:()=>value,set(v){if(JSON.stringify(value)!==JSON.stringify(v))add('set',k,copy(v));value=v}})}
 for(const k of replayCalls78[kind]){const fn=m[k];m[k]=(...args)=>{const payload=k==='move'?[args[0].id,...args.slice(1)]:args.slice();add('call',k,payload);inside++;try{return fn(...args)}finally{inside--}}}
 const step=m.step;m.step=dt=>{inside++;try{step(dt)}finally{inside--;tick++}};
 return {snapshot(){if(overflow||tick>324000)throw Error('記録上限に達しました');return {format:1,kind,cfg:{...cfg},tick,ops:ops.map(x=>x.slice()),state:state78(m)}}};
}
function replay78(r){
 if(!r||r.format!==1||!Object.hasOwn(replayFields78,r.kind)||!Number.isInteger(r.tick)||r.tick<0||r.tick>324000||!Array.isArray(r.ops)||r.ops.length>20000||!r.cfg||!Number.isInteger(r.cfg.seed))throw Error('Invalid replay');
 const m=model78(r.kind,r.cfg);let i=0;
 for(let t=0;t<=r.tick;t++){
  while(i<r.ops.length&&r.ops[i][0]===t){const [,type,key,value]=r.ops[i++];if(type==='set'&&replayFields78[r.kind].includes(key))m[key]=value;else if(type==='call'&&replayCalls78[r.kind].includes(key)&&Array.isArray(value)){if(key==='move'){if(!m.players[value[0]])throw Error('Invalid player');m.move(m.players[value[0]],...value.slice(1))}else m[key](...value)}else throw Error('Invalid operation')}
  if(t<r.tick){m.step(1/180);m.events.length=0}
 }
 if(i!==r.ops.length)throw Error('Invalid replay order');return {ok:state78(m)===r.state,ticks:r.tick,operations:i,score:m.score,result:m.result??null}
}
function debug78(kind,cfg,m,api){
 if(!new URLSearchParams(location.search).has('debug'))return null;
 const journal=journal78(kind,cfg,m),wrap=api.el('details','','arc78-debug'),summary=api.el('summary','開発者検証（記録は端末内のみ）'),result=api.el('output',''),button=api.el('button','再現性を検証'),exportBtn=api.el('button','記録を書き出す');
 button.type=exportBtn.type='button';wrap.append(summary,button,exportBtn,result);(document.getElementById('gameMenuActions76')||api.actions).append(wrap);
 const preview=api.el('canvas'),pctx=preview.getContext('2d'),pfx=effects418(()=>false);preview.width=240;preview.height=112;preview.style.cssText='display:block;width:100%;height:auto;background:#091728;border-radius:6px';preview.setAttribute('aria-label','演出の単独検証');
 let frame=0,last=0;
 function paint(t){frame=0;const dt=last?Math.min(.05,(t-last)/1000):0;last=t;pfx.step(dt);pctx.clearRect(0,0,240,112);pfx.draw(pctx);pfx.border(pctx,240,112);if(pfx.active())frame=requestAnimationFrame(paint)}
 if(pctx){wrap.append(preview);for(const [label,color,n,r,value] of [['爆発','#ffb16c',42,48,'BOOM'],['強化・回復','#92f6c6',24,38,'POWER UP'],['得点・勝利','#ffd575',36,46,'+1000']]){const b=api.el('button',label);b.type='button';wrap.append(b);api.listen(b,'click',()=>{pfx.emit(120,62,color,n,r,180,1.5);pfx.label(120,60,value,color,16);if(!frame){last=0;frame=requestAnimationFrame(paint)}})}api.clean.push(()=>cancelAnimationFrame(frame))}
 api.listen(button,'click',()=>{try{const r=replay78(journal.snapshot());result.textContent=r.ok?'再現一致：'+r.ticks+' tick / '+r.operations+' 操作':'再現不一致'}catch(e){result.textContent=e.message}});
 api.listen(exportBtn,'click',()=>{try{const blob=new Blob([JSON.stringify(journal.snapshot())],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='offline-replay-'+kind+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);result.textContent='記録を書き出しました'}catch(e){result.textContent=e.message}});
 return journal
}

window.OfflineArcade418={seeded78,model78,journal78,replay78,pinballModel,breakoutModel,bomberModel,mount,rectHit,segmentHit,circleHit,effects418,starCore420,fitArcade420,drawOnlineFrame};
})();
