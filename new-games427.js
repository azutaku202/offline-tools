/* OFFLINE 4.2.7: original offline Minesweeper and Hoshiken. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),levels=['very-easy','easy','normal','hard','very-hard','world'];
const dimensions={easy:[9,9,10],normal:[16,16,40],hard:[16,30,99]};
function mineBoard(rows,cols,mines,rng=Math.random){
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<2||cols<2||!Number.isInteger(mines)||mines<1||mines>rows*cols-9)throw Error('Invalid board');
 const cells=Array.from({length:rows*cols},()=>({mine:false,n:0,open:false,flag:false}));
 let placed=false,status='ready',opened=0,flags=0;
 function neighbors(i){const x=i%cols,y=Math.floor(i/cols),a=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows)a.push((y+dy)*cols+x+dx);return a}
 function place(i){const excluded=new Set([i,...neighbors(i)]),pool=cells.map((_,j)=>j).filter(j=>!excluded.has(j));for(let j=0;j<mines;j++){const k=j+clamp(Math.floor(rng()*(pool.length-j)),0,pool.length-j-1);[pool[j],pool[k]]=[pool[k],pool[j]];cells[pool[j]].mine=true}for(let j=0;j<cells.length;j++)cells[j].n=neighbors(j).filter(k=>cells[k].mine).length;placed=true;status='play'}
 function reveal(i){if(!cells[i]||cells[i].flag||status==='lost'||status==='won')return {changed:[],status};if(!placed)place(i);let changed=[],queue=[i];if(cells[i].open){if(!cells[i].n||neighbors(i).filter(k=>cells[k].flag).length!==cells[i].n)return {changed,status};queue=neighbors(i).filter(k=>!cells[k].flag&&!cells[k].open)}
  for(let j=0;j<queue.length;j++){const k=queue[j],c=cells[k];if(c.open||c.flag)continue;c.open=true;changed.push(k);if(c.mine){status='lost';break}opened++;if(!c.n)queue.push(...neighbors(k).filter(v=>!cells[v].open&&!cells[v].flag))}
  if(status!=='lost'&&opened===cells.length-mines)status='won';return {changed,status}}
 function flag(i){const c=cells[i];if(!c||c.open||status==='lost'||status==='won')return false;if(!c.flag&&flags>=mines)return false;c.flag=!c.flag;flags+=c.flag?1:-1;return true}
 return {rows,cols,mines,cells,neighbors,reveal,flag,get status(){return status},get flags(){return flags},get opened(){return opened}}
}
// Hoshiken: readable spacing, hit-confirmed combos, guard pressure and earned star attacks.
const MOVES=Object.freeze({
 jab:{wind:.095,active:.075,recover:0.135,range:100,width:29,damage:7,kind:'high',push:9,stun:0.29},
 cross:{wind:.13,active:.08,recover:0.17,range:112,width:34,damage:10,kind:'mid',push:12,stun:0.35},
 kick:{wind:.22,active:.10,recover:0.24,range:147,width:36,damage:15,kind:'mid',push:24,stun:0.44},
 low:{wind:.20,active:.10,recover:0.27,range:124,width:35,damage:10,kind:'low',push:15,stun:0.43},
 upper:{wind:.19,active:.085,recover:0.27,range:109,width:30,damage:13,kind:'mid',push:10,stun:0.48,launch:true},
 rush:{wind:.18,active:.10,recover:0.25,range:139,width:31,damage:12,kind:'mid',push:18,stun:0.43},
 hook:{wind:.24,active:.10,recover:0.28,range:131,width:79,damage:13,kind:'mid',push:20,stun:0.46},
 throw:{wind:.19,active:.09,recover:0.34,range:92,width:27,damage:19,kind:'throw',push:30,stun:0.62},
 star:{wind:.31,active:.14,recover:0.46,range:165,width:55,damage:29,kind:'mid',push:42,stun:0.78},
 elbow:{wind:.15,active:.08,recover:.22,range:92,width:42,damage:12,kind:'mid',push:11,stun:.40},
 backkick:{wind:.22,active:.085,recover:.29,range:132,width:38,damage:14,kind:'mid',push:25,stun:.46},
 sweep:{wind:.26,active:.10,recover:.33,range:130,width:66,damage:12,kind:'low',push:18,stun:.48}
});
const MOVE_NAMES={jab:'パンチ',cross:'連撃',kick:'強キック',low:'下段蹴り',upper:'打ち上げ',rush:'踏み込みパンチ',hook:'横移動狩り',throw:'投げ',star:'星拳奥義',elbow:'肘打ち',backkick:'後ろ蹴り',sweep:'足払い'};
const REACTION=[.55,.34,.19,.11,.055,0];
function fighter(x,z,face,skin){return {x,z,face,skin,hp:100,max:100,attack:null,stun:0,guard:false,lowGuard:false,air:0,airV:0,walk:0,moving:0,combo:0,comboT:0,chain:0,chainT:0,airHits:0,star:0,guardMeter:100,guardLock:0,buffer:null,guardStun:0,damageShown:0,down:0,downMax:0,tech:0,hitType:'',hitLife:0,hitMax:0,comboTarget:null,moveX:0,moveZ:0,stepDistance:0,hpTrail:100}}
function stickVector(dx,dy,radius,dead=.14){const len=Math.hypot(dx,dy);if(!(radius>0)||!Number.isFinite(len)||len<=radius*dead)return {x:0,z:0};const m=clamp((len/radius-dead)/(1-dead),0,1);return {x:dx/len*m,z:dy/len*m};}
function startMove(a,name){if(a.hp<=0||a.stun>0||a.down>0||a.attack||a.guard||a.air>4||!MOVES[name]||name==='star'&&a.star<100)return false;if(name==='star')a.star=0;a.attack={name,age:0,hit:false,face:a.face,sounded:false};return true}
function inRange(a,b,m,face=a.attack?.face??a.face){return (b.x-a.x)*face>=-3&&Math.abs(a.x-b.x)<=m.range&&Math.abs(a.z-b.z)<=m.width;}
function addStar(a,n){a.star=clamp((a.star||0)+Math.max(0,n),0,100)}
function hitResult(a,b,move){
 if(b.down>0||!inRange(a,b,move))return 'miss';
 if(move.kind==='throw'&&b.tech>0){b.tech=0;b.stun=.23;a.stun=.23;return 'tech';}
 if((move.kind==='low'||move.kind==='throw')&&b.air>12||move.kind==='high'&&b.lowGuard)return 'miss';
 const guarded=b.guard&&(!b.stun||b.guardStun>0)&&!b.air&&move.kind!=='throw'&&(move.kind==='low'?b.lowGuard:!b.lowGuard);
 if(guarded){
  b.guardMeter=clamp(b.guardMeter-(move.damage*1.65+6),0,100);addStar(b,9);addStar(a,5);
  if(b.guardMeter<=0){b.guard=false;b.lowGuard=false;b.guardLock=1.0;b.guardStun=0;b.stun=.75;b.hp=Math.max(0,b.hp-5);b.damageShown=5;return 'break';}
  b.hp=Math.max(0,b.hp-(a.attack.name==='star'?3:0));b.stun=a.attack.name==='jab'?.16:.20;b.guardStun=b.stun;return 'block';
 }
 const counter=!!b.attack&&b.attack.age<MOVES[b.attack.name].wind,punish=!!b.attack&&b.attack.age>=MOVES[b.attack.name].wind+MOVES[b.attack.name].active,airborne=b.air>3;
 const chain=a.comboTarget===b&&(b.stun>0||b.air>3)?a.combo+1:1;let dmg=move.damage+(counter?2:0);
 if(airborne){b.airHits++;dmg=Math.max(3,Math.round(dmg*Math.max(.35,.83-b.airHits*.13)));}
 else if(chain>2)dmg=Math.max(4,Math.round(dmg*Math.max(.55,1-(chain-2)*.09)));
 b.hp=Math.max(0,b.hp-dmg);b.damageShown=dmg;b.hitType=a.attack.name;b.hitLife=b.hitMax=move.stun;b.attack=null;b.buffer=null;b.guard=false;b.lowGuard=false;b.guardStun=0;b.stun=move.stun;
 addStar(a,10+dmg*1.1);addStar(b,dmg*1.25);
 const pos=b.x+a.attack.face*move.push;b.x=clamp(pos,70,730);
 if(move.launch&&b.air<3){b.air=1;b.airV=340;b.airHits=0;b.stun=.84;}
 else if(airborne&&b.airHits<=3){b.airV=Math.max(b.airV,85);b.stun=Math.max(b.stun,.36);}
 else if(airborne&&b.airHits>3)b.airV=-180;
 if(['kick','throw','star','sweep'].includes(a.attack.name)&&!airborne){b.down=b.downMax=a.attack.name==='star'?.78:.48;b.stun=Math.max(b.stun,b.down);}
 if((pos<70||pos>730)&&move.damage>=13&&b.airHits<4){b.stun=Math.max(b.stun,.52);b.wallT=.4;}
 a.combo=chain;a.comboTarget=b;a.comboT=airborne||move.launch?1.05:.80;a.chainT=.65;
 return counter?'counter':punish?'punish':'hit';
}
function stepAttack(a,b,dt,events){if(!a.attack||a.hp<=0)return;const q=a.attack,m=MOVES[q.name],before=q.age;q.age+=dt;
 if(!q.hit&&q.age>=m.wind&&before<=m.wind+m.active){
  const result=hitResult(a,b,m);
  if(result!=='miss'||q.age>=m.wind+m.active){q.hit=true;q.result=result;events.push({result,a,b,move:q.name,combo:a.combo});}
 }
 if(a.attack===q&&q.age>=m.wind+m.active+m.recover)a.attack=null;
}
function tickFighter(a,dt){a.stun=Math.max(0,a.stun-dt);a.comboT=Math.max(0,a.comboT-dt);a.chainT=Math.max(0,a.chainT-dt);a.wallT=Math.max(0,(a.wallT||0)-dt);a.guardStun=Math.max(0,a.guardStun-dt);a.guardLock=Math.max(0,a.guardLock-dt);
 a.down=Math.max(0,a.down-dt);a.tech=Math.max(0,a.tech-dt);a.hitLife=Math.max(0,a.hitLife-dt);a.hpTrail=Math.max(a.hp,a.hpTrail-dt*30);if(!a.guard&&!a.guardLock)a.guardMeter=Math.min(100,a.guardMeter+dt*24);
 if(a.buffer){a.buffer.left-=dt;if(a.buffer.left<=0)a.buffer=null;}if(!a.chainT)a.chain=0;if(!a.comboT)a.combo=0;
 if(a.air>0||a.airV>0){a.air=Math.max(0,a.air+a.airV*dt);a.airV-=650*dt;if(a.air<=0){a.airV=0;a.airHits=0;a.down=a.downMax=.32;a.stun=Math.max(a.stun,.32);a.landed=true;}}
}
function selectMove(a,action,dir,guard){
 if(action==='star')return 'star';
 if(action==='punch'){if(guard)return 'throw';if(dir.z<-.52)return 'upper';if(a.attack?.name==='jab'||a.chainT>0&&a.combo===1)return 'cross';if(dir.x*a.face>.62)return 'rush';if(dir.x*a.face<-.62)return 'elbow';return 'jab';}
 if(action==='kick'){if(dir.z>.52)return 'low';if(dir.z<-.52)return 'sweep';if(dir.x*a.face>.62)return 'hook';if(dir.x*a.face<-.62)return 'backkick';return 'kick';}return null;
}
function canChain(a,name){const q=a.attack,m=q&&MOVES[q.name];return !!(q&&['hit','counter','punish'].includes(q.result)&&q.age>=m.wind+m.active*.75&&a.combo<4&&({jab:['cross','upper','kick'],cross:['kick','upper'],upper:['jab','cross','kick']}[q.name]||[]).includes(name));}
function tryMove(a,name){if(!MOVES[name]||a.hp<=0||a.down>0||a.air>4||name==='star'&&a.star<100)return false;if(a.stun>0||a.attack&&!canChain(a,name))return false;if(a.attack)a.attack=null;a.guard=false;a.lowGuard=false;return startMove(a,name);}
function queueMove(a,name){if(!MOVES[name]||name==='star'&&a.star<100)return false;if(tryMove(a,name)){a.buffer=null;return true;}a.buffer={name,left:.30};return false;}
function consumeBuffer(a){if(!a.buffer)return false;const name=a.buffer.name;if(!tryMove(a,name))return false;a.buffer=null;return true;}
function cpuDecision(b,a,tier,rng=Math.random){
 const distance=Math.abs(a.x-b.x),dz=a.z-b.z,dir=a.x>=b.x?1:-1;const incoming=a.attack&&a.attack.age<MOVES[a.attack.name].wind+MOVES[a.attack.name].active&&inRange(a,b,MOVES[a.attack.name],a.attack.face);
 if(b.attack||b.stun>0||b.down>0||b.air>4)return {x:0,z:0,guard:b.guard,low:b.lowGuard};
 const defend=[.12,.29,.59,.78,.93,1][tier]??.59;
 if(incoming&&(tier===5||a.attack.age>=[.30,.20,.12,.07,.035,0][tier])&&rng()<defend){
  const m=MOVES[a.attack.name],axis=Math.abs(dz),away=b.z>=a.z?1:-1;
  if(m.kind==='throw'||b.guardMeter<22||tier>=4&&m.width<35&&axis>12)return {x:-dir*.6,z:away,guard:false,low:false};
  return {x:0,z:0,guard:true,low:m.kind==='low'};
 }
 if(Math.abs(dz)>24)return {x:distance>155?dir*.48:0,z:Math.sign(dz),guard:false,low:false};
 if(a.guard&&distance<=MOVES.throw.range-2&&Math.abs(dz)<=MOVES.throw.width&&tier>=2)return {name:'throw',x:0,z:0};
 if(tier>=3&&a.guard&&!a.lowGuard&&distance<=MOVES.low.range&&Math.abs(dz)<=MOVES.low.width)return {name:'low',x:0,z:0};
 if(b.star>=100&&distance<=MOVES.star.range-7&&Math.abs(dz)<=MOVES.star.width-5&&!a.guard&&(a.stun>.18||!a.attack||a.attack.age>=MOVES[a.attack.name].wind+MOVES[a.attack.name].active))return {name:'star',x:0,z:0};
 if(distance>133)return {x:dir,z:Math.sign(dz)*Math.min(.65,Math.abs(dz)/36),guard:false,low:false};
 if(rng()>[.48,.68,.84,.94,.985,1][tier])return {x:dir*.6,z:0};
 const punish=a.attack&&a.attack.age>=MOVES[a.attack.name].wind+MOVES[a.attack.name].active;
 if(distance<=98&&Math.abs(dz)<=28)return {name:punish?'jab':a.lowGuard?'cross':tier>=3&&a.stun>.22?'upper':b.combo===1&&b.chainT>0?'cross':rng()<.68?'jab':'upper',x:0,z:0};
 if(Math.abs(dz)<=34&&distance<=142)return {name:a.guard?'low':tier>=3&&rng()<.25?'sweep':'kick',x:0,z:0};
 return {name:'hook',x:0,z:0};
}

const HK_BASE=[0,0,-.08,23,-63,13,-57,17,0,-20,0,0];
// Hip x/y, torso angle, front/rear fist x/y, front/rear foot x/y, shoulder twist.
const HK_KEYS={
 jab:[[-7,2,-.20,6,-61,12,-61,15,0,-23,0,-.12],[12,-1,.26,77,-65,16,-60,31,0,-17,0,.22],[11,0,.20,64,-64,15,-60,30,0,-17,0,.18]],
 cross:[[-11,3,-.36,17,-65,-8,-56,14,0,-27,0,-.42],[19,-2,.41,20,-60,94,-65,38,0,-9,0,.52],[15,0,.28,19,-60,70,-61,31,0,-13,0,.25]],
 kick:[[-8,7,-.33,14,-58,5,-58,11,-34,-21,0,-.20],[12,-3,-.35,-4,-55,-12,-49,102,-59,-17,0,.43],[7,2,-.24,6,-55,-7,-49,74,-39,-19,0,.20]],
 low:[[-9,12,.20,17,-48,1,-45,8,-15,-26,0,-.20],[14,14,.34,11,-49,-4,-43,88,-15,-22,0,.30],[10,11,.27,16,-50,0,-43,60,-11,-23,0,.15]],
 upper:[[-9,17,.38,3,-38,9,-54,16,0,-23,0,-.21],[14,-10,-.25,63,-115,15,-64,29,0,-13,0,.30],[9,-4,-.17,51,-98,11,-60,25,0,-16,0,.17]],
 rush:[[-14,7,-.31,-8,-62,13,-51,8,0,-30,0,-.24],[24,-1,.47,94,-60,15,-54,42,0,-4,0,.36],[18,1,.29,67,-56,13,-53,35,0,-9,0,.22]],
 hook:[[-13,6,-.36,0,-58,-12,-48,9,-25,-23,0,-.45],[11,-5,.27,-13,-53,11,-46,94,-61,-15,0,.90],[6,0,.10,-2,-54,8,-50,57,-31,-18,0,.55]],
 throw:[[2,4,.22,29,-58,23,-59,22,0,-16,0,.16],[14,0,.37,58,-63,53,-60,30,0,-12,0,.35],[-12,7,-.38,42,-83,31,-77,12,0,-29,0,-.30]],
 star:[[-14,10,-.38,-11,-63,-18,-52,8,0,-31,0,-.26],[23,-4,.52,111,-61,82,-54,43,0,-8,0,.48],[16,-1,.30,80,-57,63,-48,35,0,-13,0,.28]],
 elbow:[[-7,7,-.22,5,-64,-5,-48,12,0,-23,0,-.45],[18,0,.44,42,-62,49,-60,32,0,-11,0,.65],[11,2,.26,34,-60,38,-58,25,0,-16,0,.30]],
 backkick:[[-12,5,-.31,7,-60,-8,-56,12,0,-22,-24,-.44],[-6,-2,.35,5,-53,-9,-51,9,0,91,-49,.75],[-9,0,.18,10,-55,-2,-53,11,0,60,-24,.45]],
 sweep:[[-12,19,.35,12,-38,-3,-43,13,-15,-30,0,-.52],[11,27,.55,15,-29,-15,-37,98,-9,-23,0,.76],[4,16,.33,17,-35,-8,-42,56,-6,-25,0,.40]]
};
function hoshikenPose(name,age){const m=MOVES[name],k=HK_KEYS[name];if(!m||!k||age<=0)return HK_BASE.slice();const end=m.wind+m.active+m.recover;if(age>=end-1e-9)return HK_BASE.slice();const p=[0,m.wind*.65,m.wind,m.wind+m.active*.74,end],v=[HK_BASE,...k,HK_BASE];let i=1;while(i<p.length-1&&age>p[i])i++;let f=clamp((age-p[i-1])/(p[i]-p[i-1]),0,1);f=f*f*(3-2*f);return v[i-1].map((a,j)=>a+(v[i][j]-a)*f)}
function hoshikenCamera(a,b,focus=0){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:clamp(Math.atan2(dz,Math.abs(dx)||1)*Math.sign(dx||1),-.42,.42),zoom:clamp(2.18-d/250+focus*.2,.82,1.60)}}
function hoshikenProject(cam,x,z,h=0){const dx=x-cam.x,dz=z-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=dx*c+dz*s,v=-dx*s+dz*c,scale=cam.zoom*clamp(1+v*.0014,.74,1.24);return {x:400+u*scale,y:347+v*.50*cam.zoom-h*scale,scale,depth:v}}

const api={hoshikenPose,hoshikenCamera,hoshikenProject,mineBoard,dimensions,MOVES,MOVE_NAMES,REACTION,fighter,startMove,hitResult,stepAttack,tickFighter,stickVector,selectMove,canChain,queueMove,consumeBuffer,cpuDecision};
if(typeof module==='object'&&module.exports){module.exports=api;return}
function styles(){if(document.getElementById('new427style'))return;const s=document.createElement('style');s.id='new427style';s.textContent='.mine427{--cell:clamp(25px,5.4vw,39px);background:#0e2436;color:#eaf5fc;border-radius:14px;padding:10px;overflow:hidden}.mine427-hud{display:flex;align-items:center;justify-content:space-between;gap:8px;font:800 16px system-ui;margin-bottom:8px}.mine427-scroll{overflow:auto;max-width:100%;overscroll-behavior:contain;padding:4px}.mine427-grid{display:grid;grid-template-columns:repeat(var(--cols),var(--cell));gap:2px;width:max-content;margin:auto;padding:4px;background:#071625;border-radius:7px}.mine427-grid button{min-height:0!important;min-width:0!important;width:var(--cell);height:var(--cell);padding:0!important;border:1px solid #5d7b94;border-radius:4px;color:#e5f5ff;background:linear-gradient(145deg,#406a88,#25435b);font:900 clamp(12px,3.8vw,19px) system-ui;box-shadow:inset 0 1px #a4d9f680;touch-action:manipulation}.mine427-grid button.open{background:#e4edf2;color:var(--number,#173246);border-color:#b2c9d6;box-shadow:none}.mine427-grid button.flag{background:#35516c;color:#ffdf84}.mine427-grid button.boom{background:#ff6a60;color:#191921}.mine427-grid button.wrong{background:#4a2331;color:#ffc1b9}.mine427-grid button:focus-visible{outline:3px solid #ffe99c;z-index:1}.mine427-mode{display:flex;gap:6px;align-items:center;margin-top:8px}.mine427-mode button{flex:1}.mine427-mode [aria-pressed=true]{background:#244b77;color:#fff;border-color:#81bfe9}.hoshi427{background:#0c162a;color:#e8faff;border-radius:13px;padding:7px;overflow:hidden}.hoshi427 canvas{display:block;width:100%;height:auto;max-height:58dvh;object-fit:contain;touch-action:none;border-radius:8px}.hoshi427-controls{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;touch-action:none}.hoshi427-pad{display:grid;grid-template-columns:repeat(3,minmax(35px,52px));gap:4px}.hoshi427-pad button,.hoshi427-act button{min-height:44px!important;min-width:0!important;touch-action:none;user-select:none;padding:6px!important;color:#fff;border:1px solid #557999;background:linear-gradient(#374a69,#172b46);box-shadow:0 3px #081326;border-radius:10px;font-weight:900}.hoshi427-pad button[data-held],.hoshi427-act button[data-held]{background:#4b83aa;box-shadow:0 1px #081326;transform:translateY(2px)}.hoshi427-act{display:grid;grid-template-columns:repeat(2,minmax(56px,86px));gap:6px}.hoshi427-act button:last-child{grid-column:1/-1;background:#214d60}.hoshi427-note{font:600 12px system-ui;color:#b9d8ea;margin:6px 0 0;text-align:center}@media(orientation:landscape) and (max-height:550px){.hoshi427 canvas{max-height:48dvh}.hoshi427-controls{margin-top:3px}.mine427{--cell:26px}}';document.head.append(s)}
function mineMount(c){styles();const cfg=c.gameCfg(),[rows,cols,n]=dimensions[cfg.mode]||dimensions.easy,token=c.setup('マインスイーパー',rows+'×'+cols+' ／ 地雷 '+n,'数字を手掛かりに安全なマスをすべて開こう。旗は旗モードまたは右クリック。数字を再タップすると周囲を一括で開けます。'),board=mineBoard(rows,cols,n);const panel=c.el('div','','mine427'),hud=c.el('div','','mine427-hud'),count=c.el('strong'),timer=c.el('strong','00:00'),scroll=c.el('div','','mine427-scroll'),grid=c.el('div','','mine427-grid'),modes=c.el('div','','mine427-mode');grid.style.setProperty('--cols',cols);grid.setAttribute('aria-label','マインスイーパー盤面');scroll.append(grid);hud.append(count,timer);panel.append(hud,scroll,modes);c.stage.append(panel);let flagMode=false,started=false,done=false,elapsed=0,last=performance.now(),raf=0;const cells=[];
 const mode1=c.btn('開く',()=>mode(false),modes),mode2=c.btn('旗を置く',()=>mode(true),modes);function mode(f){flagMode=f;mode1.setAttribute('aria-pressed',String(!f));mode2.setAttribute('aria-pressed',String(f))}mode(false);
 const colors=['#173246','#2054a5','#176943','#a72b31','#543390','#99481d','#147b84','#24384d','#625c6c'];
 function paint(i){const v=board.cells[i],b=cells[i],reveal=done&&board.status==='lost';b.className=v.open?(v.mine?'boom':'open'):reveal&&v.flag&&!v.mine?'wrong':v.flag?'flag':reveal&&v.mine?'boom':'';b.textContent=v.open?(v.mine?'✹':v.n||''):v.flag?(reveal&&!v.mine?'×':'⚑'):reveal&&v.mine?'✹':'';b.style.setProperty('--number',colors[v.n]);b.setAttribute('aria-label',(Math.floor(i/cols)+1)+'行'+(i%cols+1)+'列 '+(v.open?v.mine?'地雷':v.n+'個':v.flag?'旗':reveal&&v.mine?'地雷':'未開封'))}
 function update(){count.textContent='地雷 '+(n-board.flags);timer.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0')}
 function effect(i,kind){if(c.reduce()||!cells[i]?.animate)return;const b=cells[i];b.animate(kind==='boom'?[{transform:'scale(.92)',background:'#fff6ba'},{transform:'scale(1.2)',background:'#fb735b'},{transform:'scale(1)'}]:[{transform:'scale(.73)',opacity:.55},{transform:'scale(1.08)',opacity:1},{transform:'scale(1)'}],{duration:kind==='boom'?420:220,easing:'ease-out'})}
 function act(i,flag){if(done||!c.live(token))return;if(flag){if(board.flag(i)){paint(i);update();effect(i,'flag');c.sound('tap')}return}const res=board.reveal(i);if(!res.changed.length)return;if(!started){started=true;last=performance.now()}res.changed.forEach((k,j)=>{paint(k);if(j<40)effect(k,res.status==='lost'&&board.cells[k].mine?'boom':'open')});c.sound(res.changed.length>=7?'merge':'drop');if(res.status==='won'||res.status==='lost'){done=true;for(let k=0;k<cells.length;k++)paint(k);const win=res.status==='won';c.say(win?'CLEAR！ '+timer.textContent:'地雷に当たりました。もう一度挑戦！');c.sound(win?'win':'lose');if(!c.reduce())window.OfflineJuice?.game(cells[i],win?'clear':'explode418','mine')}}
 for(let i=0;i<rows*cols;i++){const b=c.el('button');b.type='button';cells.push(b);paint(i);b.addEventListener('click',()=>act(i,flagMode));b.addEventListener('contextmenu',e=>{e.preventDefault();act(i,true)});b.addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F'){e.preventDefault();act(i,true)}const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];if(d!==undefined){e.preventDefault();cells[clamp(i+d,0,cells.length-1)].focus()}});grid.append(b)}update();c.say('最初の一手は必ず安全です。');function loop(t){if(!c.live(token))return;if(started&&!done&&!document.hidden)elapsed+=Math.min(.25,Math.max(0,(t-last)/1000));last=t;update();raf=requestAnimationFrame(loop)}raf=requestAnimationFrame(loop);c.clean.push(()=>cancelAnimationFrame(raf));c.restart(()=>mineMount(c));
}
function fightMount(c){
 styles();
 const cfg=c.gameCfg(),practice=cfg.mode==='practice',tier=levels.includes(cfg.difficulty)?levels.indexOf(cfg.difficulty):2,token=c.setup('星拳',practice?'トレーニング':'2本先取','相手のHPを削り切れば1本。スティックで間合い・軸を合わせ、パンチとキックで攻撃。ガードを崩し、星力が満タンになったら奥義。'),panel=c.el('div','','hoshi427'),cv=c.el('canvas'),g=cv.getContext('2d');
 cv.width=800;cv.height=480;cv.setAttribute('aria-label','星拳の対戦画面');panel.append(cv);
 const controls=c.el('div','','hoshi427-controls'),pad=c.el('div','','hoshi-stick428'),knob=c.el('div','','hoshi-knob428'),acts=c.el('div','','hoshi427-act');pad.setAttribute('role','application');pad.setAttribute('aria-label','移動スティック');pad.append(knob);controls.append(pad,acts);panel.append(controls,c.el('p','左：間合い・軸移動　右：攻撃・防御　PC：WASD／矢印、J・K・L・I','hoshi427-note'));c.stage.append(panel);if(!g){c.say('描画を開始できません。');return}
 const css=document.getElementById('hoshi428style')||document.createElement('style');if(!css.id){css.id='hoshi428style';css.textContent='.hoshi427{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;max-width:100%;box-sizing:border-box}.hoshi427 canvas{max-height:54dvh;min-height:0}.hoshi427-controls{justify-content:space-between;margin-top:3px;gap:10px;flex:none}.hoshi-stick428{width:clamp(94px,30vw,132px);aspect-ratio:1;flex:none;position:relative;border:2px solid #6c91af;border-radius:50%;background:radial-gradient(circle,#263c54 8%,#1b2b43 50%,#112032 74%);touch-action:none;user-select:none;box-shadow:inset 0 2px 9px #030b18}.hoshi-stick428::before,.hoshi-stick428::after{content:"";position:absolute;pointer-events:none;inset:12%;border-radius:50%;border:1px dashed #91bbd650}.hoshi-stick428::after{inset:43%;border:0;background:#a2c8dc38}.hoshi-knob428{position:absolute;left:50%;top:50%;width:42%;height:42%;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 25%,#c1e1ef,#739eb8 48%,#375879 86%);box-shadow:0 4px 9px #0008;pointer-events:none;border:1px solid #d0e4f2;z-index:1}.hoshi427-act{grid-template-columns:repeat(2,minmax(58px,80px));gap:5px}.hoshi427-act button{height:clamp(44px,12vw,56px);font-size:clamp(12px,3.5vw,15px);min-width:0;white-space:nowrap}.hoshi427-act button:last-child{grid-column:auto;background:#775b29;color:#fff5cf}.hoshi427-act button[data-ready]{background:#b58025;border-color:#ffe5a0;color:#fff}.hoshi427-act button:disabled{opacity:.48}.hoshi427-note{font-size:11px;line-height:1.35;margin:0}.hoshi427-act button[data-action=guard]{background:#28536a}@media(orientation:landscape) and (max-height:600px){.hoshi427{display:grid;grid-template-columns:minmax(76px,15%) minmax(0,1fr) minmax(110px,22%);grid-template-rows:minmax(0,1fr) auto;gap:4px;align-items:center}.hoshi427 canvas{grid-column:2;grid-row:1;max-height:65dvh;width:100%;height:auto}.hoshi427-controls{display:contents}.hoshi-stick428{grid-column:1;grid-row:1;width:100%;max-width:126px;justify-self:center}.hoshi427-act{grid-column:3;grid-row:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.hoshi427-act button{min-height:37px!important;height:42px;padding:3px!important;font-size:12px}.hoshi427-note{grid-row:2;grid-column:1/-1}}';document.head.append(css)}
 const held=new Set(),keys=new Map(),heldButtons=new Map(),sparks=[],labels=[];let a,b,camera={x:400,z:0,yaw:0,zoom:1},shake=0,flash=0,focus=0,round=1,wins=[0,0],clock=60,phase='ready',wait=1.25,done=false,frame=0,last=0,acc=0,sim=0,aiClock=0,aiDir=0,aiZ=0,hitstop=0,banner='READY',bannerT=1.25,paused=false,stickId=null,stick={x:0,z:0},steps=0,starBtn=null;
 function stickDraw(){const r=pad.clientWidth*.28;knob.style.transform='translate(-50%,-50%) translate('+Math.round(stick.x*r)+'px,'+Math.round(stick.z*r)+'px)';}
 function stickReset(){const id=stickId;stickId=null;stick={x:0,z:0};stickDraw();try{if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id)}catch{}}
 function stickUpdate(e){const r=pad.getBoundingClientRect();stick=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)*.39);stickDraw()}
 c.listen(pad,'pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;try{pad.setPointerCapture(e.pointerId)}catch{}stickUpdate(e)});
 c.listen(pad,'pointermove',e=>{if(e.pointerId!==stickId)return;e.preventDefault();stickUpdate(e)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(pad,ev,e=>{if(e.pointerId===stickId)stickReset()});
 function direction(){const x=(held.has('right')?1:0)-(held.has('left')?1:0),z=(held.has('down')?1:0)-(held.has('up')?1:0);return x||z?stickVector(x,z,1,0):stick}
 function reset(){a=fighter(265,0,1,0);b=fighter(535,0,-1,1);clock=60;phase='ready';wait=1.25;aiClock=0;aiDir=aiZ=0;banner='READY';bannerT=1.25;sparks.length=labels.length=0;hitstop=0;camera={x:400,z:0,yaw:0,zoom:1};shake=flash=focus=0;clearInput();if(starBtn){starBtn.disabled=true;starBtn.textContent='奥義 0%'}c.say(practice?'練習：軸を合わせてパンチ→パンチ→キック。上下の移動で技を使い分ける。':'相手のHPを0にすると1本。2本先取。');}
 const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',j:'punch',k:'kick',l:'guard',i:'star'};
 function request(k){if(phase!=='fight'||paused||!['punch','kick','star'].includes(k))return;const name=selectMove(a,k,direction(),held.has('guard'));queueMove(a,name);}
 function press(k,id){if(keys.has(id))return;keys.set(id,k);held.add(k);if(k==='guard'&&a)a.tech=.18;request(k)}
 function release(id){const k=keys.get(id);keys.delete(id);if(k&&![...keys.values()].includes(k))held.delete(k);const bt=heldButtons.get(id);if(bt){bt.removeAttribute('data-held');heldButtons.delete(id)}}
 function button(name,k){const bt=c.el('button',name);bt.type='button';bt.dataset.action=k;bt.setAttribute('aria-label',name);acts.append(bt);c.listen(bt,'pointerdown',e=>{e.preventDefault();if(bt.disabled)return;const id='p'+e.pointerId;press(k,id);heldButtons.set(id,bt);bt.setAttribute('data-held','');try{bt.setPointerCapture(e.pointerId)}catch{}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(bt,ev,e=>release('p'+e.pointerId));c.listen(bt,'click',e=>{if(e.detail===0&&!bt.disabled){press(k,'keybutton-'+k);release('keybutton-'+k)}});return bt}
 button('パンチ','punch');button('キック','kick');button('ガード','guard');starBtn=button('奥義 0%','star');
 c.listen(window,'keydown',e=>{if(e.target?.matches?.('input,select,textarea,button'))return;const k=keyMap[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;e.preventDefault();if(!e.repeat)press(k,'k'+e.code)});c.listen(window,'keyup',e=>release('k'+e.code));
 function clearInput(){for(const k of [...keys.keys()])release(k);held.clear();stickReset();if(a){a.guard=false;a.lowGuard=false;a.buffer=null}}
 c.listen(window,'blur',clearInput);c.listen(document,'visibilitychange',()=>{clearInput();if(document.hidden){paused=true;pauseBtn.textContent='再開'}});c.listen(window,'resize',stickReset);
 const pauseBtn=c.btn('一時停止',()=>{paused=!paused;clearInput();pauseBtn.textContent=paused?'再開':'一時停止';last=0;acc=0});c.restart(()=>fightMount(c));reset();
 function label(f,text,color,life=.72){labels.push({f,text,color,life,max:life});if(labels.length>8)labels.shift()}
 function cue(name,f,energy=.7){c.sound(name,{energy,pan:clamp((f.x-camera.x)/260,-.75,.75)});}
 function effect(ev){
  const m=MOVES[ev.move],res={miss:'空振り',block:'ガード',break:'ガード崩し',counter:'カウンター',punish:'確定反撃',tech:'投げ抜け',hit:'ヒット'}[ev.result]||'';
  if(ev.a===a)c.say(MOVE_NAMES[ev.move]+'：'+res+(ev.result!=='miss'&&ev.result!=='block'&&ev.result!=='break'&&ev.combo>1?' ／ '+ev.combo+' HIT':''));
  if(ev.result==='miss')return;
 if(ev.result==='tech'){cue('hkTech',ev.b);label(ev.b,'投げ抜け','#c5eaff');return;}
  const heavy=!['jab','cross'].includes(ev.move),guard=ev.result==='block',broken=ev.result==='break',victim=ev.b,x=victim.x,y=344+victim.z-victim.air-50,color=guard?'#9bdcff':broken?'#ffd984':ev.move==='star'?'#fff2a5':'#ffad80';
  hitstop=Math.max(hitstop,guard?.030:ev.move==='star'?.11:heavy?.065:.034);if(!c.reduce()){shake=Math.max(shake,guard?1.6:ev.move==='star'?9:heavy?4.8:2.2);flash=Math.max(flash,ev.move==='star'?.32:heavy?.12:.035);if(ev.move==='star'||victim.hp<=0)focus=.45;}
  if(!guard)label(victim,'−'+victim.damageShown,color);
  if(guard||broken||ev.result==='counter'||ev.result==='punish')label(ev.a,res,guard?'#a9e2ff':'#ffe5a3',.82);
  const n=c.reduce()?0:heavy?13:7;
  for(let i=0;i<n;i++){const q=i*2.399+sim*3,v=55+Math.random()*120;sparks.push({x,y,z:victim.z,h:victim.air+50,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:.25+Math.random()*.16,max:.41,color});}
  if(!c.reduce())sparks.push({x,y,z:victim.z,h:victim.air+50,ring:true,life:.27,max:.27,color});if(sparks.length>80)sparks.splice(0,sparks.length-80);
  cue(guard?'hkBlock':broken?'hkBreak':ev.result==='counter'?'hkCounter':ev.move==='star'?'hkStarHit':ev.move==='upper'?'hkLaunch':ev.move==='throw'?'hkThrow':['kick','low','hook','sweep','backkick'].includes(ev.move)?'hkKick':ev.move==='jab'?'hkJab':'hkPunch',victim,heavy?1:.7);if(victim.wallT>0)cue('hkWall',victim,.65);if(victim.hp<=0)cue('hkKO',victim,1);
 }
 function ai(dt){if(practice){b.guard=false;b.lowGuard=false;aiDir=aiZ=0;return}
  aiClock-=dt;if(b.attack||b.stun>0||b.air>4){aiDir=aiZ=0;return}
  if(tier!==5&&aiClock>0)return;aiClock=REACTION[tier];const q=cpuDecision(b,a,tier);
  aiDir=q.x||0;aiZ=q.z||0;b.guard=!!q.guard&&b.guardLock<=0;b.lowGuard=b.guard&&!!q.low;
  if(q.name){b.guard=false;b.lowGuard=false;queueMove(b,q.name)}
 }
 function move(f,dx,dz,dt,speed){if(f.attack||f.stun>0||f.down>0||f.air>4){f.moving=0;f.moveX=f.moveZ=0;return}const len=Math.max(1,Math.hypot(dx,dz)),scale=f.guard?.32:1,back=dx*f.face<-.1?.81:1;f.moveX=dx;f.moveZ=dz;f.x=clamp(f.x+dx/len*speed*scale*back*dt,70,730);f.z=clamp(f.z+dz/len*speed*.95*scale*dt,-59,59);f.moving=Math.min(1,Math.hypot(dx,dz))*scale;f.walk+=dt*11*f.moving;if(f.moving>.30){f.stepDistance+=speed*f.moving*dt;if(f.stepDistance>43){f.stepDistance-=43;cue('hkStep',f,.34);}}else f.stepDistance=0;}
 function nextRound(w){phase='round';wait=1.9;clearInput();if(w>=0)wins[w]++;banner=w<0?'引き分け':w===0?'1本獲得':'1本取られた';bannerT=1.9;c.sound(w===0?'win':w===1?'lose':'draw');if(wins[0]===2||wins[1]===2||round>=5){done=true;banner=wins[0]===wins[1]?'DRAW':wins[0]>wins[1]?'VICTORY':'DEFEAT';bannerT=999;c.say((wins[0]===wins[1]?'引き分け':wins[0]>wins[1]?'勝利！':'敗北')+'　'+wins.join(' - '));}}
 function update(dt){sim+=dt;bannerT-=dt;if(phase==='ready'){wait-=dt;if(wait<=0){phase='fight';banner='FIGHT!';bannerT=.55;c.sound('start')}return}if(phase==='round'){if(!done&&(wait-=dt)<=0){round++;reset()}return}if(hitstop>0){hitstop-=dt;return}
  if(!practice)clock=Math.max(0,clock-dt);
  tickFighter(a,dt);tickFighter(b,dt);
  if(!a.attack)a.face=b.x>=a.x?1:-1;if(!b.attack)b.face=a.x>=b.x?1:-1;const dir=direction();
  a.guard=held.has('guard')&&!a.attack&&!a.down&&(!a.stun||a.guardStun>0)&&a.guardLock<=0&&a.air<=4;a.lowGuard=a.guard&&dir.z>.48;
  consumeBuffer(a);ai(dt);consumeBuffer(b);
  move(a,dir.x,a.lowGuard?0:dir.z,dt,225);move(b,aiDir,b.lowGuard?0:aiZ,dt,218);
   for(const f of [a,b]){if(f.landed){f.landed=false;cue('hkLand',f,.8);}const q=f.attack;if(q&&!q.sounded&&q.age>=Math.max(0,MOVES[q.name].wind-.06)){q.sounded=true;cue(q.name==='star'?'hkStarWind':['kick','hook','low','throw','sweep','backkick'].includes(q.name)?'hkHeavyWind':'hkWind',f,.65);}}
  for(const f of [a,b])if(f.attack&&f.attack.age<MOVES[f.attack.name].wind){const n=f.attack.name,step=n==='rush'?125:n==='cross'?42:n==='star'?65:n==='backkick'?-38:0;f.x=clamp(f.x+f.attack.face*dt*step,70,730);}
  if(Math.abs(a.z-b.z)<23&&Math.abs(a.x-b.x)<65){const sign=a.x<=b.x?1:-1,mid=clamp((a.x+b.x)/2,102.5,697.5);a.x=mid-sign*32.5;b.x=mid+sign*32.5;}
  const ev=[];if((steps++&1)===0){stepAttack(a,b,dt,ev);stepAttack(b,a,dt,ev)}else{stepAttack(b,a,dt,ev);stepAttack(a,b,dt,ev)}ev.forEach(effect);
  if(practice){if(a.hp<=0){a.hp=100;a.hpTrail=100;a.stun=a.down=0}if(b.hp<=0){b.hp=100;b.hpTrail=100;b.stun=b.down=b.air=b.airV=0}}else if(a.hp<=0||b.hp<=0||clock<=0)nextRound(a.hp===b.hp?-1:a.hp>b.hp?0:1);
 }
 function text(t,x,y,size=24,color='#fff',align='center'){g.font='900 '+size+'px system-ui';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}

 function drawF(f){
  const p=hoshikenProject(camera,f.x,f.z),enemy=f===a?b:a,ep=hoshikenProject(camera,enemy.x,enemy.z),face=f.attack?f.attack.face:ep.x>=p.x?1:-1,at=f.attack;
  const [light,main,dark,edge,trim]=f===a?['#d6f7fb','#65c8df','#2a578b','#142a4c','#ffcc85']:['#ffe1d0','#ef896f','#a64b57','#50243f','#ffe29c'];
  let [hx,hy,lean,lx,ly,rx,ry,lfx,lfy,rfx,rfy,twist]=hoshikenPose(at?.name,at?.age||0);
  if(!at){
   const wave=Math.sin(f.walk),other=Math.cos(f.walk),walk=f.moving||0,back=f.moveX*f.face<0?-1:1;
   hx+=Math.sin(sim*5+f.skin)*1.2;hy+=Math.sin(sim*5+f.skin)*1.5;
   lfx+=wave*17*walk*back;rfx-=wave*17*walk*back;lfy-=Math.max(0,other)*7*walk;rfy-=Math.max(0,-other)*7*walk;lean+=.15*walk*back;hx+=6*walk*back;
   if(f.guard){lx=27;ly=-79;rx=18;ry=-71;lean=-.18;hx=-3;if(f.lowGuard){hy+=22;ly+=24;ry+=24;lean=.22;}}
   if(f.hitLife>0){const q=clamp(f.hitLife/(f.hitMax||.3),0,1);lean-=.65*q;hx-=16*q;hy+=f.hitType==='low'?10*q:0;lx=-8;rx=-18;ly=-42;ry=-43;}
   if(f.air>0){lean=-.46;lfx=13;rfx=-8;lfy=-17;rfy=-25;lx=-2;ly=-51;rx=-15;ry=-52;}
   if(done&&f.hp>0&&wins[f===a?0:1]>wins[f===a?1:0]){lx=16;ly=-110+Math.sin(sim*5)*4;rx=-17;ry=-104;lean=0;}
  }
  const knock=f.hp<=0?1:f.down>0?Math.min(1,(f.downMax-f.down)*12,f.down*10):0;
  g.save();g.translate(p.x,p.y);g.scale(p.scale,p.scale);g.fillStyle='#06101e70';g.beginPath();g.ellipse(0,2,35-Math.min(14,f.air*.12),9-Math.min(4,f.air*.05),0,0,Math.PI*2);g.fill();
  g.translate(0,-f.air);g.scale(face,1);if(knock){g.translate(-knock*9,-8*knock);g.rotate(-1.31*knock);g.translate(0,8*knock);}
  if(at?.result&&at.result!=='miss'&&Math.abs(at.age-MOVES[at.name].wind)<MOVES[at.name].active+.055&&!knock){const d=Math.abs(ep.x-p.x)/p.scale-22;if(['jab','rush','upper','star','throw'].includes(at.name))lx=Math.max(lx,Math.min(105,d));if(at.name==='cross')rx=Math.max(rx,Math.min(105,d));if(['kick','low','hook','sweep'].includes(at.name))lfx=Math.max(lfx,Math.min(112,d));if(at.name==='backkick')rfx=Math.max(rfx,Math.min(108,d));}
  const hip=[hx,-43+hy],shoulder=[hx+Math.sin(lean)*33,-76+hy],head=[shoulder[0]+Math.sin(lean)*12,shoulder[1]-19];
  function limb(pts,w,col){g.strokeStyle=edge;g.lineWidth=w+4;g.lineJoin=g.lineCap='round';g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();}
  function orb(x,y,rad,col){const v=g.createRadialGradient(x-rad*.30,y-rad*.36,1,x,y,rad*1.15);v.addColorStop(0,light);v.addColorStop(.35,col);v.addColorStop(1,dark);g.fillStyle=v;g.strokeStyle=edge;g.lineWidth=1.5;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();g.stroke();}
  function arm(start,end,near){const el=[start[0]+(end[0]-start[0])*.50+(near?3:-4),start[1]+(end[1]-start[1])*.48+8];limb([start,el,end],near?10:8,near?dark:edge);orb(el[0],el[1],near?5.5:4.7,near?main:dark);orb(end[0],end[1],near?9:8,near?light:main);}
  function leg(x,y,near){const h=[hip[0]+(near?5:-5),hip[1]],foot=[x,y-5],k=[h[0]+(foot[0]-h[0])*.47+(near?7:-7),h[1]+(foot[1]-h[1])*.48-2];limb([h,k,foot],near?12:10,near?dark:edge);orb(k[0],k[1],near?6:5,main);g.fillStyle=near?main:dark;g.strokeStyle=edge;g.lineWidth=2;g.beginPath();g.ellipse(x+5,y-4,15,7,at&&y<-10?-.30:0,0,Math.PI*2);g.fill();g.stroke();}
  leg(rfx,rfy,false);arm([shoulder[0]-7-twist*6,shoulder[1]+4],[rx,ry],false);leg(lfx,lfy,true);
  g.save();g.translate(hip[0],hip[1]);g.rotate(lean);g.fillStyle=edge;g.beginPath();g.ellipse(0,-14,20,25,0,0,Math.PI*2);g.fill();const grad=g.createLinearGradient(-20,-35,20,5);grad.addColorStop(0,light);grad.addColorStop(.25,main);grad.addColorStop(1,dark);g.fillStyle=grad;g.beginPath();g.moveTo(-18,-30);g.quadraticCurveTo(0,-40,18,-30);g.lineTo(15,-4);g.quadraticCurveTo(0,7,-15,-4);g.closePath();g.fill();g.strokeStyle=trim;g.lineWidth=2;g.beginPath();g.moveTo(-13,-24);g.lineTo(0,-17);g.lineTo(13,-24);g.stroke();g.restore();
  g.save();g.translate(head[0],head[1]);g.rotate(lean*.30);orb(0,0,23,main);g.fillStyle=edge;g.beginPath();g.ellipse(8,-1,16,12,0,0,Math.PI*2);g.fill();g.fillStyle='#efffff';g.beginPath();g.ellipse(15,-3,3,5,0,0,Math.PI*2);g.fill();g.strokeStyle=trim;g.lineWidth=2;g.beginPath();g.moveTo(-7,-19);g.lineTo(0,-25);g.lineTo(7,-19);g.stroke();g.restore();
  arm([shoulder[0]+6+twist*6,shoulder[1]+1],[lx,ly],true);g.restore();
  if(f.combo>=2&&f.comboT>0)text(f.combo+' HIT',p.x,p.y+30,20,'#ffefaa');
 }
 function bar(f,x,flip){const w=286,fill=n=>flip?x+288-w*n/100:x+2;g.fillStyle='#080e20';g.fillRect(x,29,290,20);g.fillStyle='#e7a250';g.fillRect(fill(f.hpTrail),31,w*f.hpTrail/100,16);const v=g.createLinearGradient(0,30,0,48);v.addColorStop(0,f.hp<25?'#ff9788':'#eef5a8');v.addColorStop(1,f.hp<25?'#b83042':'#6ca957');g.fillStyle=v;g.fillRect(fill(f.hp),31,w*f.hp/100,16);g.strokeStyle='#d2d9e1';g.lineWidth=1.5;g.strokeRect(x,29,290,20);g.fillStyle='#26374c';g.fillRect(x,63,290,5);g.fillRect(x,84,290,8);g.fillStyle='#76cbe6';g.fillRect(flip?x+290*(1-f.guardMeter/100):x,63,290*f.guardMeter/100,5);g.fillStyle=f.star>=100?'#fff0a1':'#d7b16a';g.fillRect(flip?x+290*(1-f.star/100):x,84,290*f.star/100,8);text('GUARD',flip?x+290:x,59,10,'#c7e4ed',flip?'right':'left');text(f.star>=100?'STAR READY':'STAR',flip?x+290:x,80,11,'#f2ddaa',flip?'right':'left');}
 function draw(dt){
  const target=hoshikenCamera(a,b,c.reduce()?0:focus),rate=1-Math.exp(-Math.max(0,dt)*7);
  focus=Math.max(0,focus-dt*1.6);shake=Math.max(0,shake-dt*35);flash=Math.max(0,flash-dt*3.8);if(c.reduce()){target.yaw=0;target.zoom=Math.min(target.zoom,1.28);}for(const k of ['x','z','yaw','zoom'])camera[k]+=(target[k]-camera[k])*rate;
  g.clearRect(0,0,800,480);const sky=g.createLinearGradient(0,0,0,480);sky.addColorStop(0,'#0a1229');sky.addColorStop(.43,'#324660');sky.addColorStop(1,'#070f20');g.fillStyle=sky;g.fillRect(0,0,800,480);
  g.save();g.beginPath();g.rect(0,105,800,359);g.clip();if(!c.reduce())g.translate(Math.sin(sim*87+shake)*shake,Math.cos(sim*65+shake)*shake*.35);
  g.fillStyle='#15243c';g.fillRect(0,106,800,104);for(let j=-2;j<13;j++){const x=j*82-camera.x*.11;g.fillStyle=j%2?'#203650':'#283e55';g.fillRect(x,113,65,85);g.fillStyle='#5b839c';g.fillRect(x+9,119,3,64);g.fillRect(x+53,119,3,64);}
  const floor=g.createLinearGradient(0,190,0,480);floor.addColorStop(0,'#526477');floor.addColorStop(1,'#1c344d');g.fillStyle=floor;g.fillRect(0,199,800,281);
  const project=(x,z,h=0)=>hoshikenProject(camera,x,z,h);
  function polyWorld(q,fill,stroke){g.beginPath();q.forEach(([x,z],i)=>{const p=project(x,z);i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
  for(let z=-190;z<220;z+=46)for(let x=-90;x<890;x+=84)polyWorld([[x,z],[x+84,z],[x+84,z+46],[x,z+46]],((x+90)/84+(z+190)/46)%2<1?'#253a50':'#2b4158','#6e829231');
  polyWorld([[70,-59],[730,-59],[730,59],[70,59]],null,'#e3b97b88');
  for(const f of [a,b].sort((u,v)=>project(u.x,u.z).depth-project(v.x,v.z).depth))drawF(f);
  for(const q of sparks){q.life-=dt;if(q.life<=0)continue;const p=project(q.x,clamp(q.z??0,-59,59),q.h??55);g.save();g.globalAlpha=clamp(q.life/q.max,0,1);g.strokeStyle=q.color;g.lineWidth=q.ring?2.7:2.1;if(q.ring){g.beginPath();g.ellipse(p.x,p.y,(8+45*(1-q.life/q.max))*p.scale,(5+24*(1-q.life/q.max))*p.scale,0,0,Math.PI*2);g.stroke()}else{q.x+=q.vx*dt;q.h=(q.h??55)-q.vy*dt;q.vy+=dt*130;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-q.vx*.035*p.scale,p.y-q.vy*.035*p.scale);g.stroke()}g.restore()}
  for(let i=sparks.length-1;i>=0;i--)if(sparks[i].life<=0)sparks.splice(i,1);for(const q of labels){q.life-=dt;if(q.life<=0)continue;const p=project(q.f.x,q.f.z,q.f.air+115);g.save();g.globalAlpha=clamp(q.life/.18,0,1);text(q.text,clamp(p.x,55,745),Math.max(125,p.y-(1-q.life/q.max)*15),17,q.color);g.restore();}for(let i=labels.length-1;i>=0;i--)if(labels[i].life<=0)labels.splice(i,1);
  g.restore();if(flash>0&&!c.reduce()){g.fillStyle='rgba(255,232,180,'+(flash*.27)+')';g.fillRect(0,105,800,359);}bar(a,22,false);bar(b,488,true);text('RIO',22,20,16,'#d4f4ff','left');text('RIVAL',778,20,16,'#ffcfb6','right');text(practice?'∞':Math.ceil(clock),400,43,32);text('ROUND '+round,400,63,12,'#d3d9e7');text('●'.repeat(wins[0])+'○'.repeat(2-wins[0]),342,87,15,'#f8d796');text('●'.repeat(wins[1])+'○'.repeat(2-wins[1]),458,87,15,'#f8d796');
  if(practice)text('方向＋パンチ／キックで技を試す',400,469,13,'#c3d5e2');
  if(paused||phase!=='fight'||bannerT>0&&banner==='FIGHT!'){g.fillStyle='#06101dbd';g.fillRect(0,184,800,76);text(paused?'PAUSE':banner,400,236,40,'#fff0b5');}
  const ready=a.star>=100;starBtn.disabled=!ready||phase!=='fight'||paused;starBtn.toggleAttribute('data-ready',ready);const caption=ready?'奥義 発動':'奥義 '+Math.floor(a.star)+'%';if(starBtn.textContent!==caption)starBtn.textContent=caption;
 }
 function loop(now){if(!c.live(token))return;const dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;if(!paused&&!document.hidden){acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120}draw(dt)}else draw(0);frame=requestAnimationFrame(loop)}
 frame=requestAnimationFrame(loop);c.clean.push(()=>{cancelAnimationFrame(frame);clearInput()});
}
root.OfflineNewGames427=Object.freeze({...api,mineMount,fightMount});
})(typeof window!=='undefined'?window:globalThis);
