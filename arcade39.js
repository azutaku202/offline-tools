// Insert inside the existing games.html closure. Original graphics and sound.
function stick39(parent, act){
  parent.classList.add('stick-layout39');
  const base=el('div','','stick39'),nub=el('i','','nub39'),right=el('div','','stick-actions39');
  base.setAttribute('aria-label','移動スティック');base.setAttribute('role','group');
  for(const [label,cls] of [['▲','up'],['▼','dn'],['◀','lt'],['▶','rt']])base.append(el('span',label,'stick-arrow39 '+cls));
  base.append(nub);parent.append(base,right);let pid=null,dir='',timer=0,repeat=0;
  function stopTimers(){clearTimeout(timer);clearInterval(repeat);timer=repeat=0}
  function change(d){if(d===dir)return;stopTimers();dir=d;if(!d)return;act[d]?.();if(d!=='up'){timer=setTimeout(()=>{repeat=setInterval(()=>act[dir]?.(),dir==='down'?62:95)},180)}}
  function reset(){pid=null;change('');nub.style.transform='translate(0px,0px)'}
  function sample(e){const r=base.getBoundingClientRect(),rad=r.width*.36,dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,m=Math.hypot(dx,dy),f=m?Math.min(rad,m)/m:0;nub.style.transform=`translate(${dx*f}px,${dy*f}px)`;if(m<rad*.24){change('');return}change(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down'))}
  listen(base,'pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;try{base.setPointerCapture(pid)}catch{}sample(e)});
  listen(base,'pointermove',e=>{if(e.pointerId===pid){e.preventDefault();sample(e)}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(base,type,e=>{if(e.pointerId===pid)reset()});
  listen(window,'blur',reset);listen(document,'visibilitychange',reset);clean.push(reset);
  btn('回転',act.up,right);btn('一気に落下',act.drop,right);
  return right;
}
function germBoard39(w=8,h=16){
  const board=Array.from({length:h},()=>Array(w).fill(null));let sequence=0;
  const inside=(x,y)=>x>=0&&x<w&&y>=0&&y<h;
  function cells(p){const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][p.r];return [[p.x,p.y,p.colors[0]],[p.x+dx,p.y+dy,p.colors[1]]]}
  function fits(p){return cells(p).every(([x,y])=>x>=0&&x<w&&y>=-1&&y<h&&(y<0||!board[y][x]))}
  function matches(){const hit=new Set();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=board[y][x]?.color;if(c===undefined)continue;for(const [dx,dy] of [[1,0],[0,1]]){if(inside(x-dx,y-dy)&&board[y-dy][x-dx]?.color===c)continue;let n=0;while(inside(x+n*dx,y+n*dy)&&board[y+n*dy][x+n*dx]?.color===c)n++;if(n>=4)for(let i=0;i<n;i++)hit.add((y+i*dy)*w+x+i*dx)}}return hit}
  function seed(count,random=Math.random){let placed=0;const spots=[];for(let y=5;y<h;y++)for(let x=0;x<w;x++)spots.push([x,y]);for(let i=spots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]]}for(const [x,y] of spots){if(placed>=count)break;const start=Math.floor(random()*3);for(let i=0;i<3;i++){board[y][x]={color:(start+i)%3,germ:true,id:0};if(!matches().size){placed++;break}board[y][x]=null}}return placed}
  function lock(p){if(!fits(p)||cells(p).some(([,y])=>y<0))return false;const id=++sequence;for(const [x,y,color] of cells(p))board[y][x]={color,germ:false,id};return true}
  function gravity(){let moved=false;const processed=new Set();for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++){const a=board[y][x];if(!a||a.germ||processed.has(a))continue;const group=[[x,y,a]];if(a.id)for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const b=board[yy][xx];if(b&&b!==a&&!b.germ&&b.id===a.id)group.push([xx,yy,b])}for(const [,,b] of group)processed.add(b);if(group.every(([xx,yy])=>yy+1<h&&(!board[yy+1][xx]||group.some(([gx,gy])=>gx===xx&&gy===yy+1)))){for(const [xx,yy] of group)board[yy][xx]=null;for(const [xx,yy,b] of group)board[yy+1][xx]=b;moved=true}}return moved}
  function clear(hit){let germs=0;for(const i of hit){const y=Math.floor(i/w),x=i%w;if(board[y][x]?.germ)germs++;board[y][x]=null}return germs}
  function remaining(){return board.flat().filter(x=>x?.germ).length}
  return {board,w,h,cells,fits,seed,lock,matches,clear,gravity,remaining};
}
function germs39(){
  const cfg=gameCfg(),mode=cfg.mode||'clear',speed=cfg.speed==='fast'?390:cfg.speed==='slow'?950:670;
  const token=setup('細菌撲滅',mode==='marathon'?'連続ステージ':'ステージクリア','カプセルを左右移動・回転し、同色を縦横4つ以上そろえて細菌を消す。左スティックで移動・下押し・上で回転、右ボタンで回転と一気に落下。');
  const layout=el('div','','fall37 germ-layout39'),canvas=el('canvas','','canvas37'),side=el('div','','side37');canvas.width=192;canvas.height=384;canvas.setAttribute('aria-label','細菌撲滅盤面');const preview=el('canvas');preview.width=120;preview.height=60;const remain=el('strong'),scoreEl=el('strong'),levelEl=el('strong');side.append(el('small','NEXT'),preview,el('small','残り細菌'),remain,el('small','スコア'),scoreEl,el('small','ステージ'),levelEl);layout.append(canvas,side);stage.append(layout);
  const g=canvas.getContext('2d'),pg=preview.getContext('2d'),S=24,colors=['#e65c70','#ffd166','#65cde7'],symbols=['●','◆','▲'];let B,active,next,level=1,score=0,paused=false,done=false,resolving=false,raf=0,last=0,elapsed=0,delay=0,chain=0,flash=new Set();const pair=()=>[rand(3),rand(3)];
  function spawn(){active={x:3,y:0,r:0,colors:next};next=pair();if(!B.fits(active)){done=true;say('ゲームオーバー　スコア '+score);sound('lose')}}
  function init(){B=germBoard39();B.seed(Math.min(45,(+cfg.count||12)+(level-1)*4));next=pair();active=null;resolving=false;flash.clear();spawn();say('細菌をすべて消そう！')}
  function move(dx){if(done||paused||resolving||!active)return;const p={...active,x:active.x+dx};if(B.fits(p))active=p}
  function rotate(){if(done||paused||resolving||!active)return;for(const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1]]){const p={...active,r:(active.r+1)%4,x:active.x+dx,y:active.y+dy};if(B.fits(p)){active=p;sound('flip');break}}}
  function lower(hard=false){if(done||paused||resolving||!active)return;if(hard){while(B.fits({...active,y:active.y+1})){active.y++;score++}}else if(B.fits({...active,y:active.y+1})){active.y++;elapsed=0;return}if(!B.lock(active)){done=true;say('ゲームオーバー');sound('lose');return}active=null;resolving=true;chain=0;flash=B.matches();delay=flash.size?180:0;elapsed=0}
  function resolveStep(){if(flash.size){const n=B.clear(flash);chain++;score+=n*100*chain+(flash.size-n)*10*chain;flash.clear();sound('clear');say(chain+'連鎖　細菌 '+n+'匹消去');delay=110;return}if(B.gravity()){delay=75;return}flash=B.matches();if(flash.size){delay=180;return}resolving=false;if(!B.remaining()){sound('win');if(mode==='marathon'){level++;init()}else{done=true;say('全細菌撲滅！ スコア '+score)}return}spawn()}
  function block(ctx,x,y,color,germ=false,ghost=false,cellSize=S){if(y<0)return;const s=cellSize,px=x*s,py=y*s;ctx.globalAlpha=ghost?.35:1;ctx.fillStyle=colors[color];ctx.beginPath();if(germ)ctx.arc(px+s/2,py+s/2,s*.44,0,Math.PI*2);else ctx.roundRect(px+2,py+2,s-4,s-4,5);ctx.fill();ctx.strokeStyle='#172d3a';ctx.lineWidth=1.4;ctx.stroke();ctx.fillStyle='#162b35';ctx.font=`bold ${Math.round(s*.48)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbols[color],px+s/2,py+s/2);if(germ){ctx.fillStyle='#fff';ctx.fillRect(px+s*.23,py+s*.24,3,3);ctx.fillRect(px+s*.65,py+s*.24,3,3)}ctx.globalAlpha=1}
  function draw(){g.fillStyle='#132d3b';g.fillRect(0,0,canvas.width,canvas.height);g.strokeStyle='#ffffff12';for(let y=0;y<B.h;y++)for(let x=0;x<B.w;x++){g.strokeRect(x*S,y*S,S,S);const a=B.board[y][x];if(a){block(g,x,y,a.color,a.germ);if(flash.has(y*B.w+x)){g.strokeStyle='#fff';g.strokeRect(x*S+2,y*S+2,S-4,S-4);g.strokeStyle='#ffffff12'}}}if(active&&!done){let p={...active};while(B.fits({...p,y:p.y+1}))p.y++;if(cfg.guides!=='off')for(const [x,y,c] of B.cells(p))block(g,x,y,c,false,true);for(const [x,y,c] of B.cells(active))block(g,x,y,c)}pg.fillStyle='#183039';pg.fillRect(0,0,120,60);block(pg,1,0,next[0],false,false,30);block(pg,2,0,next[1],false,false,30);remain.textContent=B.remaining();scoreEl.textContent=score;levelEl.textContent=level;if(done||paused){g.fillStyle='#10232ddd';g.fillRect(0,155,192,65);g.fillStyle='#fff';g.font='bold 17px system-ui';g.textAlign='center';g.fillText(paused&&!done?'PAUSE':'FINISH',96,188)}}
  const ctl=el('div','','fallcontrols37');stage.append(ctl);const right=stick39(ctl,{left:()=>move(-1),right:()=>move(1),up:rotate,down:()=>lower(),drop:()=>lower(true)});const pb=btn('一時停止',()=>{if(done)return;paused=!paused;pb.textContent=paused?'再開':'一時停止';last=0},right);restart(germs39);
  listen(document,'keydown',e=>{const fn={ArrowLeft:()=>move(-1),ArrowRight:()=>move(1),ArrowDown:()=>lower(),ArrowUp:rotate,' ':()=>lower(true)}[e.key];if(fn&&!/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)){e.preventDefault();if(!e.repeat||![' ','ArrowUp'].includes(e.key))fn()}});listen(document,'visibilitychange',()=>{last=0});
  function frame(t){if(!live(token))return;const dt=last?Math.min(50,t-last):0;last=t;if(!paused&&!done&&!document.hidden){if(resolving){delay-=dt;if(delay<=0)resolveStep()}else{elapsed+=dt;if(elapsed>=Math.max(160,speed-(level-1)*45))lower()}}draw();raf=requestAnimationFrame(frame)}
  init();raf=requestAnimationFrame(frame);clean.push(()=>cancelAnimationFrame(raf));
}
