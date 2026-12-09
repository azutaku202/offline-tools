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
const HK_STYLES=Object.freeze({
 balanced:{name:'RIO',speed:1,reach:1,power:1,tempo:1,guard:1,shape:1,star:'流星拳',colors:['#d6f7fb','#65c8df','#2a578b','#142a4c','#ffcc85']},
 power:{name:'ATLAS',speed:.84,reach:1.10,power:1.16,tempo:1.13,guard:1.12,shape:1.18,star:'震天拳',colors:['#ffe6ad','#dda052','#925638','#442b2b','#ffed9a']},
 speed:{name:'VOLT',speed:1.19,reach:.94,power:.85,tempo:.82,guard:.92,shape:.88,star:'迅雷脚',colors:['#e2ffd1','#8bd17c','#367c60','#193c39','#fffaad']},
 technique:{name:'LUNA',speed:1.04,reach:1.03,power:.95,tempo:.94,guard:1.07,shape:.97,star:'月影掌',colors:['#f0e0ff','#bb94ec','#7053ab','#322651','#b8ffef']}
});
const HK_BLOCK={jab:.14,cross:.19,kick:.22,low:.16,upper:.17,rush:.19,hook:.23,throw:0,star:.32,elbow:.19,backkick:.24,sweep:.15};
function hkSpec(f,n){const m=MOVES[n];if(!m)return null;const p=HK_STYLES[f?.style]||HK_STYLES.balanced;return {...m,style:f?.style||'balanced',wind:m.wind*p.tempo,recover:m.recover*p.tempo,range:m.range*p.reach,damage:Math.max(1,Math.round(m.damage*p.power)),block:HK_BLOCK[n]*p.tempo};}
function attackSpec(f){return f.attack?.spec||hkSpec(f,f.attack?.name)}
function hkGesture(state,dir,time){const axis=Math.abs(dir.x)>=Math.abs(dir.z)?'x':'z',v=dir[axis],key=Math.abs(v)>.74?axis+(v>0?'+':'-'):'';let dash=null;if(key&&key!==state.key){if(key===state.last&&time-state.at<=.26&&time-state.at>=.055&&state.released)dash={x:axis==='x'?Math.sign(v):0,z:axis==='z'?Math.sign(v):0};state.last=key;state.at=time;state.released=false;}if(!key&&state.key)state.released=true;state.key=key;return dash;}
function hkRecover(f,action){if(!(f.down>0)||f.hp<=0)return false;if(action==='guard'&&f.down<.27){f.down=0;f.stun=.10;f.invuln=.10;return true}if(action==='kick'&&f.down<.23){f.down=0;f.stun=0;f.invuln=.065;f.guard=false;f.lowGuard=false;return startMove(f,'low')}return false}
function hkHurt(f){const shape=(HK_STYLES[f.style]||HK_STYLES.balanced).shape, crouch=f.lowGuard?22:0,air=f.air||0;return [{part:'head',h:94-crouch+air,r:22*shape},{part:'body',h:58-crouch*.8+air,r:24*shape},{part:'leg',h:20+air,r:22*shape}]}
function hkLimbIndex(n,style){return n==='cross'?5:n==='backkick'?9:n==='star'&&style==='speed'||['kick','low','hook','sweep'].includes(n)?7:3;}
function hkVolume(a,b,m,age=a.attack?.age||0){
 if(!m||!a.attack)return null;
 const n=a.attack.name,face=a.attack.face??a.face,dx=b?(b.x-a.x)*face:0,dz=b?b.z-a.z:0;
 const pose=hoshikenPose(n,Math.max(m.wind,age),m),base=hoshikenPose(n,m.wind,m),idx=hkLimbIndex(n,m.style);
 const radius=Math.max(10,m.range-base[idx]-22),reach=Math.min(m.range-16,Math.max(24,pose[idx]+(m.range-MOVES[n].range),base[idx]*.96+(m.range-MOVES[n].range)));
 const track=['hook','sweep'].includes(n)?clamp(dz,-m.width*.45,m.width*.45):0;
 let height=-pose[idx+1]+(a.air||0);if(b&&b.air>3&&m.kind!=='low'&&m.kind!=='throw')height+=Math.min(54,b.air*.68);
 return {face,dx,dz,x:a.x+face*reach,z:a.z+track,h:height,reach,radius,track,depthRadius:m.width-Math.abs(track)};
}
function hkContact(a,b,m,age=a.attack?.age||0){
 if(!m||!inRange(a,b,m)||b.down>0||b.invuln>0)return null;
 if(m.kind==='high'&&b.lowGuard||['low','throw'].includes(m.kind)&&b.air>12)return null;
 const v=hkVolume(a,b,m,age);if(!v||Math.abs(v.dz-v.track)>v.depthRadius)return null;
 const near=Math.max(8,Math.min(v.reach,v.dx));
 for(const h of hkHurt(b)){if(m.kind==='low'&&h.part!=='leg')continue;if(m.kind==='high'&&h.part==='leg')continue;if(m.kind==='throw'&&h.part!=='body')continue;const horizontal=Math.max(0,v.dx-near),vertical=Math.abs(h.h-v.h);if(horizontal<=h.r+v.radius&&vertical<=h.r+19&&v.dx>=-3)return {x:a.x+v.face*Math.min(v.reach,Math.max(14,v.dx-h.r*.5)),z:v.z,h:v.h,part:h.part};}
 return null;
}
function hkFrameAdvantage(m,age,result,stun){if(!m)return 0;const left=Math.max(0,m.wind+m.active+m.recover-age);return Math.round(60*((result==='block'?m.block:stun||m.stun)-left));}

function fighter(x,z,face,skin,style='balanced'){style=HK_STYLES[style]?style:'balanced';return {x,z,face,skin,style,hp:100,max:100,attack:null,stun:0,guard:false,lowGuard:false,air:0,airV:0,walk:0,moving:0,combo:0,comboT:0,chain:0,chainT:0,airHits:0,star:0,guardMeter:100,guardLock:0,buffer:null,guardStun:0,damageShown:0,down:0,downMax:0,tech:0,hitType:'',hitLife:0,hitMax:0,comboTarget:null,moveX:0,moveZ:0,stepDistance:0,hpTrail:100,invuln:0,dashT:0,dashX:0,dashZ:0,gesture:{key:'',last:'',at:-9,released:true},throwT:0,throwFrom:0,throwTo:0,carryLift:0,guardWindow:0,blockLife:0,aiStyle:skin?'defensive':'balanced'}}
function stickVector(dx,dy,radius,dead=.14){const len=Math.hypot(dx,dy);if(!(radius>0)||!Number.isFinite(len)||len<=radius*dead)return {x:0,z:0};const m=clamp((len/radius-dead)/(1-dead),0,1);return {x:dx/len*m,z:dy/len*m};}
function startMove(a,name){if(a.hp<=0||a.stun>0||a.down>0||a.attack||a.guard||a.air>4||!MOVES[name]||name==='star'&&a.star<100)return false;if(name==='star')a.star=0;a.attack={name,age:0,hit:false,face:a.face,sounded:false,spec:hkSpec(a,name)};return true}
function inRange(a,b,m,face=a.attack?.face??a.face){return (b.x-a.x)*face>=-3&&Math.abs(a.x-b.x)<=m.range&&Math.abs(a.z-b.z)<=m.width;}
function addStar(a,n){a.star=clamp((a.star||0)+Math.max(0,n),0,100)}
function hitResult(a,b,move){
 const contact=hkContact(a,b,move);if(!contact)return 'miss';a.attack.contact=contact;
 if(move.kind==='throw'&&b.tech>0){b.tech=0;b.stun=.23;a.stun=.23;return 'tech';}
 if((move.kind==='low'||move.kind==='throw')&&b.air>12||move.kind==='high'&&b.lowGuard)return 'miss';
 const guarded=b.guard&&(!b.stun||b.guardStun>0)&&!b.air&&move.kind!=='throw'&&(move.kind==='low'?b.lowGuard:!b.lowGuard);
 if(guarded){
  b.guardMeter=clamp(b.guardMeter-(move.damage*1.65+6)/(HK_STYLES[b.style]||HK_STYLES.balanced).guard,0,100);addStar(b,9);addStar(a,5);
  if(b.guardMeter<=0){b.guard=false;b.lowGuard=false;b.guardLock=1.0;b.guardStun=0;b.stun=.75;b.hp=Math.max(0,b.hp-5);b.damageShown=5;return 'break';}
  b.hp=Math.max(0,b.hp-(a.attack.name==='star'?3:0));b.stun=move.block??HK_BLOCK[a.attack.name];b.guardStun=b.stun;b.guardWindow=b.stun+.20;b.blockLife=.20;b.x=clamp(b.x+a.attack.face*Math.min(14,move.push*.50),70,730);a.x=clamp(a.x-a.attack.face*Math.min(5,move.push*.15),70,730);return 'block';
 }
 const counter=!!b.attack&&b.attack.age<attackSpec(b).wind,punish=!!b.attack&&b.attack.age>=attackSpec(b).wind+attackSpec(b).active,airborne=b.air>3;
 const chain=a.comboTarget===b&&(b.stun>0||b.air>3)?a.combo+1:1;let dmg=move.damage+(counter?2:0);
 if(airborne){b.airHits++;dmg=Math.max(3,Math.round(dmg*Math.max(.35,.83-b.airHits*.13)));}
 else if(chain>2)dmg=Math.max(4,Math.round(dmg*Math.max(.55,1-(chain-2)*.09)));
 b.hp=Math.max(0,b.hp-dmg);b.damageShown=dmg;b.hitType=a.attack.name;b.hitLife=b.hitMax=move.stun;b.attack=null;b.buffer=null;b.guard=false;b.lowGuard=false;b.guardStun=0;b.stun=move.stun;
 addStar(a,10+dmg*1.1);addStar(b,dmg*1.25);
 const pos=b.x+a.attack.face*move.push;b.x=clamp(pos,70,730);
 if(move.launch&&b.air<3){b.air=1;b.airV=340;b.airHits=0;b.stun=.84;}
 else if(airborne&&b.airHits<=3){b.airV=Math.max(b.airV,85);b.stun=Math.max(b.stun,.36);}
 else if(airborne&&b.airHits>3)b.airV=-180;
 if(['kick','throw','star','sweep'].includes(a.attack.name)&&!airborne){b.down=b.downMax=a.attack.name==='star'?.78:a.attack.name==='throw'?.72:.48;b.stun=Math.max(b.stun,b.down);}if(a.attack.name==='throw'){b.throwT=.32;b.throwFrom=b.x;b.throwTo=clamp(a.x+a.attack.face*108,70,730);b.carryLift=0;}
 if((pos<70||pos>730)&&move.damage>=13&&b.airHits<4){b.stun=Math.max(b.stun,.52);b.wallT=.4;if(airborne&&b.airHits<3){b.airV=Math.max(b.airV,125);b.x=clamp(b.x-a.attack.face*13,70,730);}}
 a.combo=chain;a.comboTarget=b;a.comboT=airborne||move.launch?1.05:.80;a.chainT=.65;
 return counter?'counter':punish?'punish':'hit';
}
function stepAttack(a,b,dt,events,trade=false){if(!a.attack||a.hp<=0&&!trade)return;const q=a.attack,m=attackSpec(a),before=q.age;q.age+=dt;
 if(!q.hit&&q.age>=m.wind&&before<=m.wind+m.active){
  const result=hitResult(a,b,m);
  if(result!=='miss'||q.age>=m.wind+m.active){q.hit=true;q.result=result;events.push({result,a,b,move:q.name,combo:a.combo,contact:q.contact,advantage:hkFrameAdvantage(m,q.age,result,b.stun),damage:result==='block'||result==='miss'||result==='tech'?0:b.damageShown});}
 }
 if(a.attack===q&&q.age>=m.wind+m.active+m.recover)a.attack=null;
}
function stepPair(a,b,dt,events,reverse=false){
 const qa=a.attack,qb=b.attack,ma=attackSpec(a),mb=attackSpec(b);
 const ready=(f,t,q,m)=>q&&m&&!q.hit&&q.age+dt>=m.wind&&q.age<=m.wind+m.active&&hkContact(f,t,m,q.age+dt);
 if(ready(a,b,qa,ma)&&ready(b,a,qb,mb)){
   const ax=a.x,az=a.z,bx=b.x,bz=b.z,at=events.length;
   stepAttack(a,b,dt,events,true);
   const afterBX=b.x,afterBZ=b.z,restore=!b.attack,expiredA=!a.attack;
   if(restore)b.attack=qb;if(expiredA)a.attack=qa;
   b.x=bx;b.z=bz;a.x=ax;a.z=az;
   stepAttack(b,a,dt,events,true);
   b.x=afterBX;b.z=afterBZ;if(restore)b.attack=null;if(expiredA)a.attack=null;
   if(events.length-at===2)for(let i=at;i<events.length;i++)events[i].trade=true;
   return;
 }
 if(reverse){stepAttack(b,a,dt,events);stepAttack(a,b,dt,events)}else{stepAttack(a,b,dt,events);stepAttack(b,a,dt,events)}
}
function tickFighter(a,dt){a.stun=Math.max(0,a.stun-dt);a.comboT=Math.max(0,a.comboT-dt);a.chainT=Math.max(0,a.chainT-dt);a.wallT=Math.max(0,(a.wallT||0)-dt);a.guardStun=Math.max(0,a.guardStun-dt);a.guardLock=Math.max(0,a.guardLock-dt);
 a.invuln=Math.max(0,a.invuln-dt);a.dashT=Math.max(0,a.dashT-dt);a.guardWindow=Math.max(0,a.guardWindow-dt);a.blockLife=Math.max(0,a.blockLife-dt);if(a.throwT>0){a.throwT=Math.max(0,a.throwT-dt);const q=1-a.throwT/.32;a.x=a.throwFrom+(a.throwTo-a.throwFrom)*q;a.carryLift=Math.sin(Math.PI*q)*42;if(!a.throwT){a.carryLift=0;a.landed=true;}}a.down=Math.max(0,a.down-dt);a.tech=Math.max(0,a.tech-dt);a.hitLife=Math.max(0,a.hitLife-dt);a.hpTrail=Math.max(a.hp,a.hpTrail-dt*30);if(!a.guard&&!a.guardLock)a.guardMeter=Math.min(100,a.guardMeter+dt*24);
 if(a.buffer){a.buffer.left-=dt;if(a.buffer.left<=0)a.buffer=null;}if(!a.chainT)a.chain=0;if(!a.comboT)a.combo=0;
 if(a.air>0||a.airV>0){a.air=Math.max(0,a.air+a.airV*dt);a.airV-=650*dt;if(a.air<=0){a.airV=0;a.airHits=0;a.down=a.downMax=.32;a.stun=Math.max(a.stun,.32);a.landed=true;}}
}
function selectMove(a,action,dir,guard){
 if(action==='star')return 'star';
 if(action==='punch'){if(guard)return 'throw';if(dir.z<-.52)return 'upper';if(dir.x*a.face>.62)return 'rush';if(dir.x*a.face<-.62)return 'elbow';if(a.attack?.name==='jab'||a.chainT>0&&a.combo===1)return 'cross';return 'jab';}
 if(action==='kick'){if(dir.z>.52)return 'low';if(dir.z<-.52)return 'sweep';if(dir.x*a.face>.62)return 'hook';if(dir.x*a.face<-.62)return 'backkick';return 'kick';}return null;
}
function canChain(a,name){const q=a.attack,m=attackSpec(a);return !!(q&&['hit','counter','punish'].includes(q.result)&&q.age>=m.wind+m.active*.75&&a.combo<4&&({jab:['cross','upper','kick'],cross:['kick','upper'],upper:['jab','cross','kick'],rush:['cross','upper','kick'],elbow:['cross','upper','kick'],low:['jab']}[q.name]||[]).includes(name));}
function tryMove(a,name){if(!MOVES[name]||a.hp<=0||a.down>0||a.air>4||name==='star'&&a.star<100)return false;if(a.stun>0||a.attack&&!canChain(a,name))return false;if(a.attack)a.attack=null;a.guard=false;a.lowGuard=false;return startMove(a,name);}
function queueMove(a,name){if(!MOVES[name]||name==='star'&&a.star<100)return false;if(tryMove(a,name)){a.buffer=null;return true;}a.buffer={name,left:.30};return false;}
function consumeBuffer(a){if(!a.buffer)return false;const name=a.buffer.name;if(!tryMove(a,name))return false;a.buffer=null;return true;}
function cpuDecision(b,a,tier,rng=Math.random){
 const distance=Math.abs(a.x-b.x),dz=a.z-b.z,dir=a.x>=b.x?1:-1;const mA=attackSpec(a),incoming=a.attack&&a.attack.age<mA.wind+mA.active&&inRange(a,b,mA,a.attack.face);
 if(b.attack||b.stun>0||b.down>0||b.air>4)return {x:0,z:0,guard:b.guard,low:b.lowGuard};
 const defend=[.12,.29,.59,.78,.93,1][tier]??.59;
 if(incoming&&(tier===5||a.attack.age>=[.30,.20,.12,.07,.035,0][tier])&&rng()<defend){
  const m=mA,axis=Math.abs(dz),away=b.z>=a.z?1:-1;
  if(m.kind==='throw'||b.guardMeter<22||tier>=4&&m.width<35&&axis>12)return {x:-dir*.6,z:away,guard:false,low:false};
  return {x:0,z:0,guard:true,low:m.kind==='low'};
 }
 if(Math.abs(dz)>24)return {x:distance>155?dir*.48:0,z:Math.sign(dz),guard:false,low:false};
 if(a.guard&&distance<=MOVES.throw.range-2&&Math.abs(dz)<=MOVES.throw.width&&tier>=2)return {name:'throw',x:0,z:0};
 if(tier>=3&&a.guard&&!a.lowGuard&&distance<=MOVES.low.range&&Math.abs(dz)<=MOVES.low.width)return {name:'low',x:0,z:0};
 if(b.star>=100&&distance<=MOVES.star.range-7&&Math.abs(dz)<=MOVES.star.width-5&&!a.guard&&(a.stun>.18||!a.attack||a.attack.age>=mA.wind+mA.active))return {name:'star',x:0,z:0};
 if(tier>=3&&a.attack&&mA&&a.attack.age<mA.wind&&mA.width<40&&distance<140&&rng()<.20)return {x:0,z:b.z>=a.z?1:-1,guard:false,low:false};if(distance>133){if(tier<5&&b.aiStyle==='defensive'&&distance<172&&rng()<.28)return {x:0,z:Math.sign(dz)*.45,guard:true,low:false};return {x:dir,z:Math.sign(dz)*Math.min(.65,Math.abs(dz)/36),guard:false,low:false};}
 if(rng()>[.48,.68,.84,.94,.985,1][tier])return {x:dir*.6,z:0};
 const punish=a.attack&&a.attack.age>=mA.wind+mA.active;if(punish&&tier>=4){const left=mA.wind+mA.active+mA.recover-a.attack.age,choices=['jab','cross','elbow','low','rush','upper','kick','hook'].map(n=>[n,hkSpec(b,n)]).filter(([n,m])=>m.wind<=left+.008&&distance<=m.range&&Math.abs(dz)<=m.width).sort((u,v)=>v[1].damage-u[1].damage);if(choices.length)return {name:choices[0][0],x:0,z:0};}
 if(distance<=98&&Math.abs(dz)<=28)return {name:punish?'jab':a.lowGuard?'cross':tier>=3&&a.stun>.22?'upper':b.combo===1&&b.chainT>0?'cross':b.style==='power'?'elbow':b.style==='speed'?'jab':rng()<.68?'jab':'upper',x:0,z:0};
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
const HK_STAR_KEYS={power:[[-9,8,-.18,7,-113,-3,-108,14,0,-30,0,-.32],[27,5,.56,111,-43,105,-43,40,0,-6,0,.52],[22,6,.35,86,-47,79,-49,32,0,-11,0,.24]],speed:[[-12,11,-.38,8,-56,-5,-50,12,-36,-23,0,-.4],[16,-15,-.4,2,-52,-15,-49,127,-69,-18,-6,.63],[12,-5,-.2,7,-53,-10,-49,87,-41,-19,0,.33]],technique:[[-7,9,-.22,2,-49,-10,-66,14,0,-28,0,-.5],[19,-4,.32,108,-77,21,-65,38,0,-8,0,.78],[15,-1,.17,84,-73,17,-63,30,0,-13,0,.3]]};
function hoshikenPose(name,age,spec){const m=spec||MOVES[name],k=name==='star'&&HK_STAR_KEYS[m?.style]?HK_STAR_KEYS[m.style]:HK_KEYS[name];if(!m||!k||age<=0)return HK_BASE.slice();const end=m.wind+m.active+m.recover;if(age>=end-1e-9)return HK_BASE.slice();const p=[0,m.wind*.65,m.wind,m.wind+m.active*.74,end],v=[HK_BASE,...k,HK_BASE];let i=1;while(i<p.length-1&&age>p[i])i++;let f=clamp((age-p[i-1])/(p[i]-p[i-1]),0,1);f=i===1?1-Math.pow(1-f,3):i===2?Math.pow(f,2.65):i===3?1-Math.pow(1-f,2):f*f*(3-2*f);return v[i-1].map((a,j)=>a+(v[i][j]-a)*f)}
function hoshikenCamera(a,b,focus=0){
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),height=Math.max((a.air||0)+(a.carryLift||0),(b.air||0)+(b.carryLift||0)),yaw=clamp(Math.atan2(dz,Math.abs(dx)||1)*Math.sign(dx||1),-.35,.35),baseY=347+Math.min(40,height*.32),x=(a.x+b.x)/2,z=(a.z+b.z)/2,c=Math.cos(yaw),si=Math.sin(yaw);
 let fitX=9,fitY=9;
 for(const f of [a,b]){const fx=f.x-x,fz=f.z-z,u=fx*c+fz*si,v=-fx*si+fz*c,p=clamp(1+v*.0014,.74,1.24),body=130*(HK_STYLES[f.style]||HK_STYLES.balanced).shape,h=(f.air||0)+(f.carryLift||0)+body;
 fitX=Math.min(fitX,325/(Math.abs(u)*p+40*p));fitY=Math.min(fitY,(baseY-109)/Math.max(1,h*p-v*.50));if(v>0)fitY=Math.min(fitY,(450-baseY)/(v*.50));}
 return {x,z,yaw,zoom:clamp(Math.min(2.12-d/270+focus*.14,fitX,fitY),.58,1.62),baseY};
}
function hoshikenProject(cam,x,z,h=0){const dx=x-cam.x,dz=z-cam.z,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),u=dx*c+dz*s,v=-dx*s+dz*c,scale=cam.zoom*clamp(1+v*.0014,.74,1.24);return {x:400+u*scale,y:(cam.baseY||347)+v*.50*cam.zoom-h*scale,scale,depth:v}}

const api={HK_STYLES,hkSpec,hkGesture,hkRecover,hkHurt,hkVolume,hkContact,hkFrameAdvantage,stepPair,hoshikenPose,hoshikenCamera,hoshikenProject,mineBoard,dimensions,MOVES,MOVE_NAMES,REACTION,fighter,startMove,hitResult,stepAttack,tickFighter,stickVector,selectMove,canChain,queueMove,consumeBuffer,cpuDecision};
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
 const cfg=c.gameCfg(),practice=cfg.mode==='practice',local=cfg.mode==='local',tier=levels.includes(cfg.difficulty)?levels.indexOf(cfg.difficulty):2,token=c.setup('星拳',practice?'トレーニング':local?'ローカル対戦':'2本先取','相手のHPを削り切れば1本。スティックで間合い・軸を合わせ、パンチとキックで攻撃。ガードを崩し、星力が満タンになったら奥義。'),panel=c.el('div','','hoshi427'),cv=c.el('canvas'),g=cv.getContext('2d');
 cv.width=800;cv.height=480;cv.setAttribute('aria-label','星拳の対戦画面');panel.append(cv);
 const controls=c.el('div','','hoshi427-controls'),pad=c.el('div','','hoshi-stick428'),knob=c.el('div','','hoshi-knob428'),acts=c.el('div','','hoshi427-act');pad.setAttribute('role','application');pad.setAttribute('aria-label','移動スティック');pad.append(knob);controls.append(pad,acts);panel.append(controls,c.el('p',local?'1P：WASD・JKLI　2P：矢印・NM,. ／ ゲームパッド2台対応':'左：移動・2回入力でステップ　右：4ボタン　PC：WASD／矢印、J・K・L・I','hoshi427-note'));c.stage.append(panel);if(!g){c.say('描画を開始できません。');return}
 const css=document.getElementById('hoshi428style')||document.createElement('style');if(!css.id){css.id='hoshi428style';css.textContent='.hoshi427{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;max-width:100%;box-sizing:border-box}.hoshi427 canvas{max-height:54dvh;min-height:0}.hoshi427-controls{justify-content:space-between;margin-top:3px;gap:10px;flex:none}.hoshi-stick428{width:clamp(94px,30vw,132px);aspect-ratio:1;flex:none;position:relative;border:2px solid #6c91af;border-radius:50%;background:radial-gradient(circle,#263c54 8%,#1b2b43 50%,#112032 74%);touch-action:none;user-select:none;box-shadow:inset 0 2px 9px #030b18}.hoshi-stick428::before,.hoshi-stick428::after{content:"";position:absolute;pointer-events:none;inset:12%;border-radius:50%;border:1px dashed #91bbd650}.hoshi-stick428::after{inset:43%;border:0;background:#a2c8dc38}.hoshi-knob428{position:absolute;left:50%;top:50%;width:42%;height:42%;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 25%,#c1e1ef,#739eb8 48%,#375879 86%);box-shadow:0 4px 9px #0008;pointer-events:none;border:1px solid #d0e4f2;z-index:1}.hoshi427-act{grid-template-columns:repeat(2,minmax(58px,80px));gap:5px}.hoshi427-act button{height:clamp(44px,12vw,56px);font-size:clamp(12px,3.5vw,15px);min-width:0;white-space:nowrap}.hoshi427-act button:last-child{grid-column:auto;background:#775b29;color:#fff5cf}.hoshi427-act button[data-ready]{background:#b58025;border-color:#ffe5a0;color:#fff}.hoshi427-act button:disabled{opacity:.48}.hoshi427-note{font-size:11px;line-height:1.35;margin:0}.hoshi427-act button[data-action=guard]{background:#28536a}@media(orientation:landscape) and (max-height:600px){.hoshi427{display:grid;grid-template-columns:minmax(76px,15%) minmax(0,1fr) minmax(110px,22%);grid-template-rows:minmax(0,1fr) auto;gap:4px;align-items:center}.hoshi427 canvas{grid-column:2;grid-row:1;max-height:65dvh;width:100%;height:auto}.hoshi427-controls{display:contents}.hoshi-stick428{grid-column:1;grid-row:1;width:100%;max-width:126px;justify-self:center}.hoshi427-act{grid-column:3;grid-row:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.hoshi427-act button{min-height:37px!important;height:42px;padding:3px!important;font-size:12px}.hoshi427-note{grid-row:2;grid-column:1/-1}}';document.head.append(css)}
 const held=new Set(),keys=new Map(),heldButtons=new Map(),sparks=[],labels=[],p2Keys=new Map(),p2Held=new Set(),inputs=[],history=[],stats={hits:0,blocks:0,counters:0,maxCombo:0,damage:0};let gp={x:0,z:0},gp2={x:0,z:0},a,b,camera={x:400,z:0,yaw:0,zoom:1,baseY:347},endWinner=0,replayIndex=0,finalReplay=[],lastAdv=null,ambient=5,shake=0,flash=0,focus=0,round=1,wins=[0,0],clock=60,phase='ready',wait=1.25,done=false,frame=0,last=0,acc=0,sim=0,aiClock=0,aiDir=0,aiZ=0,hitstop=0,banner='READY',bannerT=1.25,paused=false,stickId=null,stick={x:0,z:0},steps=0,starBtn=null;
 function stickDraw(){const r=pad.clientWidth*.28;knob.style.transform='translate(-50%,-50%) translate('+Math.round(stick.x*r)+'px,'+Math.round(stick.z*r)+'px)';}
 function stickReset(){const id=stickId;stickId=null;stick={x:0,z:0};stickDraw();try{if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id)}catch{}}
 function stickUpdate(e){const r=pad.getBoundingClientRect();stick=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)*.39);stickDraw()}
 c.listen(pad,'pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;try{pad.setPointerCapture(e.pointerId)}catch{}stickUpdate(e)});
 c.listen(pad,'pointermove',e=>{if(e.pointerId!==stickId)return;e.preventDefault();stickUpdate(e)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(pad,ev,e=>{if(e.pointerId===stickId)stickReset()});
 function direction(){const x=(held.has('right')?1:0)-(held.has('left')?1:0),z=(held.has('down')?1:0)-(held.has('up')?1:0);return x||z?stickVector(x,z,1,0):Math.hypot(stick.x,stick.z)>.02?stick:gp}
 function direction2(){const x=(p2Held.has('right')?1:0)-(p2Held.has('left')?1:0),z=(p2Held.has('down')?1:0)-(p2Held.has('up')?1:0);return x||z?stickVector(x,z,1,0):gp2}
 function p2Press(k,id){if(p2Keys.has(id))return;p2Keys.set(id,k);p2Held.add(k);if(phase!=='fight'||paused)return;if(k==='guard'){b.tech=.18;hkRecover(b,k);}if(k==='kick'&&hkRecover(b,k))return;if(['punch','kick','star'].includes(k))queueMove(b,selectMove(b,k,direction2(),p2Held.has('guard')))}
 function p2Release(id){const k=p2Keys.get(id);p2Keys.delete(id);if(k&&![...p2Keys.values()].includes(k))p2Held.delete(k)}
 function pollPads(){const ps=Array.from(window.navigator?.getGamepads?.()||[]).filter(Boolean);const poll=(p,second)=>{const fn=second?p2Press:press,up=second?p2Release:release,d=p?stickVector(p.axes?.[0]||0,p.axes?.[1]||0,1,.18):{x:0,z:0};if(second)gp2=d;else gp=d;for(const [k,indices] of [['punch',[0]],['kick',[1]],['guard',[2,4]],['star',[3]]]){const id='gp'+(second?2:1)+k;if(p&&indices.some(i=>p.buttons?.[i]?.pressed))fn(k,id);else up(id)}return p?stickVector(p.axes?.[0]||0,p.axes?.[1]||0,1,.18):{x:0,z:0}};gp=poll(ps[0],false);if(local)gp2=poll(ps[1],true)}
 function reset(){a=fighter(practice?325:265,0,1,0,cfg.fighter);b=fighter(practice?450:535,0,-1,1,cfg.opponent==='auto'||!cfg.opponent?Object.keys(HK_STYLES)[(round-1)%4]:cfg.opponent);b.aiStyle=['aggressive','defensive','balanced','grappler'][((round-1)+tier)%4];if(practice)a.star=100;clock=60;phase='ready';wait=1.25;aiClock=0;aiDir=aiZ=0;banner='READY';bannerT=1.25;sparks.length=labels.length=0;hitstop=0;camera={...hoshikenCamera(a,b),zoom:.90};history.length=0;finalReplay=[];lastAdv=null;inputs.length=0;shake=flash=focus=0;clearInput();cue('hkReady',a,.5);if(starBtn){starBtn.disabled=true;starBtn.textContent='奥義 0%'}c.say(practice?'練習：軸を合わせてパンチ→パンチ→キック。上下の移動で技を使い分ける。':'相手のHPを0にすると1本。2本先取。');}
 const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',j:'punch',k:'kick',l:'guard',i:'star'};
 function request(k){if(phase!=='fight'||paused||!['punch','kick','star'].includes(k))return;if(k==='kick'&&hkRecover(a,k)){cue('hkRecover',a);return}const name=selectMove(a,k,direction(),held.has('guard'));if(practice){inputs.push(MOVE_NAMES[name]||k);if(inputs.length>5)inputs.shift()}queueMove(a,name);}
 function press(k,id){if(keys.has(id))return;keys.set(id,k);held.add(k);if(k==='guard'&&a){a.tech=.18;if(phase==='fight'&&hkRecover(a,k))cue('hkRecover',a,.6);}request(k)}
 function release(id){const k=keys.get(id);keys.delete(id);if(k&&![...keys.values()].includes(k))held.delete(k);const bt=heldButtons.get(id);if(bt){bt.removeAttribute('data-held');heldButtons.delete(id)}}
 function button(name,k){const bt=c.el('button',name);bt.type='button';bt.dataset.action=k;bt.setAttribute('aria-label',name);acts.append(bt);c.listen(bt,'pointerdown',e=>{e.preventDefault();if(bt.disabled)return;const id='p'+e.pointerId;press(k,id);heldButtons.set(id,bt);bt.setAttribute('data-held','');try{bt.setPointerCapture(e.pointerId)}catch{}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(bt,ev,e=>release('p'+e.pointerId));c.listen(bt,'click',e=>{if(e.detail===0&&!bt.disabled){press(k,'keybutton-'+k);release('keybutton-'+k)}});return bt}
 button('パンチ','punch');button('キック','kick');button('ガード','guard');starBtn=button('奥義 0%','star');
 const p2Map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',n:'punch',m:'kick',',':'guard','.':'star'};c.listen(window,'keydown',e=>{if(e.target?.matches?.('input,select,textarea'))return;const raw=e.key.length===1?e.key.toLowerCase():e.key;if(local&&p2Map[raw]){e.preventDefault();if(!e.repeat)p2Press(p2Map[raw],'k'+e.code);return}const k=keyMap[raw];if(!k)return;e.preventDefault();if(!e.repeat)press(k,'k'+e.code)});c.listen(window,'keyup',e=>{release('k'+e.code);p2Release('k'+e.code)});
 function clearInput(){for(const k of [...keys.keys()])release(k);held.clear();p2Held.clear();p2Keys.clear();gp=gp2={x:0,z:0};stickReset();if(a){a.guard=false;a.lowGuard=false;a.buffer=null;a.gesture={key:'',last:'',at:-9,released:true};a.dashT=0}if(b){b.guard=false;b.lowGuard=false;b.buffer=null;b.dashT=0;b.gesture={key:'',last:'',at:-9,released:true}}}
 c.listen(window,'blur',clearInput);c.listen(document,'visibilitychange',()=>{clearInput();if(document.hidden){paused=true;pauseBtn.textContent='再開'}});c.listen(window,'resize',stickReset);
 const pauseBtn=c.btn('一時停止',()=>{paused=!paused;clearInput();pauseBtn.textContent=paused?'再開':'一時停止';last=0;acc=0});c.restart(()=>fightMount(c));reset();
 function label(f,text,color,life=.72){labels.push({f,text,color,life,max:life});if(labels.length>8)labels.shift()}
 function cue(name,f,energy=.7){c.sound(name,{energy,pan:clamp((f.x-camera.x)/260,-.75,.75)});}
 function effect(ev){
  const m=attackSpec(ev.a)||hkSpec(ev.a,ev.move),res={miss:'空振り',block:'ガード',break:'ガード崩し',counter:'カウンター',punish:'確定反撃',tech:'投げ抜け',hit:'ヒット'}[ev.result]||'';
  if(ev.a===a)c.say(MOVE_NAMES[ev.move]+'：'+res+(ev.result!=='miss'&&ev.result!=='block'&&ev.result!=='break'&&ev.combo>1?' ／ '+ev.combo+' HIT':''));
  if(ev.a===a){lastAdv={value:ev.advantage,result:res,move:MOVE_NAMES[ev.move]};if(['hit','counter','punish','break'].includes(ev.result)){stats.hits++;stats.damage+=ev.damage||0;stats.maxCombo=Math.max(stats.maxCombo,ev.combo);if(ev.result==='counter')stats.counters++}}else if(ev.b===a&&ev.result==='block')stats.blocks++;if(ev.result==='miss'){if(ev.a===a&&practice)lastAdv.value=null;return;}
 if(ev.trade&&ev.a===a)label(a,'相打ち','#ffd7a0',.6);if(ev.result==='tech'){cue('hkTech',ev.b);label(ev.b,'投げ抜け','#c5eaff');return;}
  const heavy=!['jab','cross'].includes(ev.move),guard=ev.result==='block',broken=ev.result==='break',victim=ev.b,x=ev.contact?.x??victim.x,y=344+victim.z-victim.air-50,color=guard?'#9bdcff':broken?'#ffd984':ev.move==='star'?'#fff2a5':'#ffad80';
  hitstop=Math.max(hitstop,guard?.030:ev.move==='star'?.11:heavy?.065:.034);if(!c.reduce()){shake=Math.max(shake,guard?1.6:ev.move==='star'?9:heavy?4.8:2.2);flash=Math.max(flash,ev.move==='star'?.32:heavy?.12:.035);if(ev.move==='star'||victim.hp<=0)focus=.65;else if(ev.move==='throw')focus=.35;}
  if(!guard)label(victim,'−'+victim.damageShown,color);
  if(guard||broken||ev.result==='counter'||ev.result==='punish')label(ev.a,res,guard?'#a9e2ff':'#ffe5a3',.82);
  const n=c.reduce()?0:heavy?13:7;
  for(let i=0;i<n;i++){const q=i*2.399+sim*3,v=55+Math.random()*120;sparks.push({x,y,z:ev.contact?.z??victim.z,h:ev.contact?.h??victim.air+50,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:.25+Math.random()*.16,max:.41,color});}
  if(!c.reduce())sparks.push({x,y,z:ev.contact?.z??victim.z,h:ev.contact?.h??victim.air+50,ring:true,life:.27,max:.27,color});if(sparks.length>80)sparks.splice(0,sparks.length-80);
  cue(guard?'hkBlock':broken?'hkBreak':ev.result==='counter'?'hkCounter':ev.move==='star'?'hkStarHit':ev.move==='upper'?'hkLaunch':ev.move==='throw'?'hkThrow':['kick','low','hook','sweep','backkick'].includes(ev.move)?'hkKick':ev.move==='jab'?'hkJab':'hkPunch',victim,heavy?1:.7);if(victim.wallT>0)cue('hkWall',victim,.65);if(victim.hp<=0)cue('hkKO',victim,1);if(ev.move==='star'||victim.hp<=0)window.OfflineGameBgm52?.duck?.();if(victim.wallT>0&&!guard)label(victim,'WALL','#ffe1a0',.65);
 }
 function ai(dt){if(local){const d=direction2();aiDir=d.x;aiZ=d.z;b.guard=p2Held.has('guard')&&!b.attack&&!b.down&&(!b.stun||b.guardStun>0)&&b.guardLock<=0&&b.air<=4;b.lowGuard=b.guard&&d.z>.48;return}if(practice&&cfg.dummy!=='cpu'){aiDir=aiZ=0;const mode=cfg.dummy||'stand';b.guard=!b.attack&&!b.down&&b.guardLock<=0&&(mode==='guard'||mode==='low');b.lowGuard=b.guard&&mode==='low';if(mode==='counter'&&!b.attack&&!b.stun&&!b.down&&Math.abs(a.x-b.x)<125&&a.attack?.result==='miss')queueMove(b,'jab');return}
  aiClock-=dt;if(b.down>0){aiDir=aiZ=0;if(tier>=3&&b.down<.15)hkRecover(b,'guard');return}if(b.attack||b.stun>0||b.air>4){aiDir=aiZ=0;return}
  if(tier!==5&&aiClock>0)return;aiClock=REACTION[tier];const q=cpuDecision(b,a,tier);
  aiDir=q.x||0;aiZ=q.z||0;b.guard=!!q.guard&&b.guardLock<=0;b.lowGuard=b.guard&&!!q.low;
  if(q.name){b.guard=false;b.lowGuard=false;queueMove(b,q.name)}
 }
 function move(f,dx,dz,dt,speed){if(f.attack||f.stun>0||f.down>0||f.air>4){f.moving=0;f.moveX=f.moveZ=0;return}const gesture=hkGesture(f.gesture,{x:dx,z:dz},sim);if(gesture&&!f.guard&&!f.dashT){f.dashT=.17;f.dashX=gesture.x;f.dashZ=gesture.z;cue('hkDash',f,.62);}if(f.dashT>0&&!f.guard){dx=f.dashX*1.55;dz=f.dashZ*1.70;}const len=f.dashT>0?1:Math.max(1,Math.hypot(dx,dz)),scale=f.guard?.32:1,back=dx*f.face<-.1?.81:1;speed*=(HK_STYLES[f.style]||HK_STYLES.balanced).speed;f.moveX=dx;f.moveZ=dz;f.x=clamp(f.x+dx/len*speed*scale*back*dt,70,730);f.z=clamp(f.z+dz/len*speed*.95*scale*dt,-59,59);f.moving=Math.min(1,Math.hypot(dx,dz))*scale;f.walk+=dt*11*f.moving;if(f.moving>.30){f.stepDistance+=speed*f.moving*dt;if(f.stepDistance>43){f.stepDistance-=43;cue('hkStep',f,.34);}}else f.stepDistance=0;}
 function capture(){const copy=f=>({...f,attack:f.attack?{...f.attack}:null,comboTarget:null,gesture:{...f.gesture}});history.push({a:copy(a),b:copy(b)});if(history.length>110)history.shift()}
 function beginFinish(w,ko){endWinner=w;clearInput();if(!ko){nextRound(w);return}phase='finish';wait=.95;focus=.8;banner='K.O.';bannerT=.95;capture();finalReplay=history.slice(-95);cue('hkFinish',w===0?a:b,.85);}
 function nextRound(w){phase='round';wait=1.9;clearInput();if(w>=0)wins[w]++;banner=w<0?'引き分け':w===0?'1本獲得':'1本取られた';bannerT=1.9;c.sound(w===0?'win':w===1?'lose':'draw');if(wins[0]===2||wins[1]===2||round>=5){done=true;banner=wins[0]===wins[1]?'DRAW':wins[0]>wins[1]?'VICTORY':'DEFEAT';bannerT=999;c.say((wins[0]===wins[1]?'引き分け':wins[0]>wins[1]?'勝利！':'敗北')+'　'+wins.join(' - ')+' ／ 最大 '+stats.maxCombo+' HIT');try{window.localStorage?.setItem('hoshiken-last-match',JSON.stringify({style:a.style,opponent:b.style,wins,stats,at:Date.now(),mode:local?'local':'cpu'}))}catch{}}}
 function update(dt){sim+=dt;bannerT-=dt;if(phase==='finish'){if(hitstop>0){hitstop-=dt;return}const slow=dt*.36;for(const f of [a,b]){tickFighter(f,slow);if(f.attack)f.attack.age=Math.min(f.attack.age+slow,attackSpec(f).wind+attackSpec(f).active+attackSpec(f).recover)}if((wait-=dt)<=0){if(cfg.replay!=='off'&&finalReplay.length>15){phase='replay';replayIndex=0;sparks.length=labels.length=0;}else nextRound(endWinner)}return}if(phase==='replay'){replayIndex+=dt*47;if(replayIndex>=finalReplay.length-1)nextRound(endWinner);return}if(phase==='ready'){wait-=dt;if(wait<=0){phase='fight';banner='FIGHT!';bannerT=.55;c.sound('start')}return}if(phase==='round'){if(!done&&(wait-=dt)<=0){round++;reset()}return}if(hitstop>0){hitstop-=dt;return}
  if(!practice)clock=Math.max(0,clock-dt);if((ambient-=dt)<=0){ambient=8+Math.random()*5;cue(cfg.arena==='night'?'hkNight':cfg.arena==='garden'?'hkGarden':cfg.arena==='dojo'?'hkDojo':'hkCrowd',a,.18);}if(practice&&a.star<100&&!a.attack)a.star=Math.min(100,a.star+dt*22);
  tickFighter(a,dt);tickFighter(b,dt);
  if(!a.attack)a.face=b.x>=a.x?1:-1;if(!b.attack)b.face=a.x>=b.x?1:-1;const dir=direction();
  a.guard=held.has('guard')&&!a.attack&&!a.down&&(!a.stun||a.guardStun>0)&&a.guardLock<=0&&a.air<=4;a.lowGuard=a.guard&&dir.z>.48;
  consumeBuffer(a);ai(dt);consumeBuffer(b);
  move(a,dir.x,a.lowGuard?0:dir.z,dt,225);move(b,aiDir,b.lowGuard?0:aiZ,dt,218);
   for(const f of [a,b]){if(f.landed){f.landed=false;cue('hkLand',f,.8);}const q=f.attack;if(q&&!q.sounded&&q.age>=Math.max(0,attackSpec(f).wind-.06)){q.sounded=true;cue(q.name==='star'?'hkStarWind':['kick','hook','low','throw','sweep','backkick'].includes(q.name)?'hkHeavyWind':'hkWind',f,.65);}}
  for(const f of [a,b])if(f.attack&&f.attack.age<attackSpec(f).wind){const n=f.attack.name,step=n==='rush'?125:n==='cross'?42:n==='star'?65:n==='backkick'?-38:0;f.x=clamp(f.x+f.attack.face*dt*step,70,730);}
  if(Math.abs(a.z-b.z)<23&&Math.abs(a.x-b.x)<65){const sign=a.x<=b.x?1:-1,mid=clamp((a.x+b.x)/2,102.5,697.5);a.x=mid-sign*32.5;b.x=mid+sign*32.5;}
  const ev=[];stepPair(a,b,dt,ev,(steps++&1)!==0);ev.forEach(effect);if((steps&1)===0&&!practice)capture();
  if(practice){if(a.hp<=0){a.hp=100;a.hpTrail=100;a.stun=a.down=0}if(b.hp<=0){b.hp=100;b.hpTrail=100;b.stun=b.down=b.air=b.airV=0}}else if(a.hp<=0||b.hp<=0||clock<=0)beginFinish(a.hp===b.hp?-1:a.hp>b.hp?0:1,a.hp<=0||b.hp<=0);
 }
 function text(t,x,y,size=24,color='#fff',align='center'){g.font='900 '+size+'px system-ui';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}

 function drawF(f){
  const p=hoshikenProject(camera,f.x,f.z),enemy=f===a?b:a,ep=hoshikenProject(camera,enemy.x,enemy.z),face=f.attack?f.attack.face:ep.x>=p.x?1:-1,at=f.attack;
  const profile=HK_STYLES[f.style]||HK_STYLES.balanced;const [light,main,dark,edge,trim]=f===b&&a.style===b.style?['#ffe1d0','#ef896f','#a64b57','#50243f','#ffe29c']:profile.colors;
  let [hx,hy,lean,lx,ly,rx,ry,lfx,lfy,rfx,rfy,twist]=hoshikenPose(at?.name,at?.age||0,attackSpec(f));
  if(!at){
   const wave=Math.sin(f.walk),other=Math.cos(f.walk),walk=f.moving||0,back=f.moveX*f.face<0?-1:1;
   hx+=Math.sin(sim*5+f.skin)*1.2;hy+=Math.sin(sim*5+f.skin)*1.5;
   lfx+=wave*17*walk*back;rfx-=wave*17*walk*back;lfy-=Math.max(0,other)*7*walk;rfy-=Math.max(0,-other)*7*walk;lean+=.15*walk*back;hx+=6*walk*back;
   if(f.guard){lx=27;ly=-79;rx=18;ry=-71;lean=-.18;hx=-3;if(f.blockLife>0){lean-=.30*f.blockLife/.20;hx-=7;}if(f.lowGuard){hy+=22;ly+=24;ry+=24;lean=.22;}}
   if(f.hitLife>0){const q=clamp(f.hitLife/(f.hitMax||.3),0,1);lean-=.65*q;hx-=16*q;hy+=f.hitType==='low'?10*q:0;lx=-8;rx=-18;ly=-42;ry=-43;}
   if(f.dashT>0){lean=f.dashX*f.face*.32;hx+=f.dashX*f.face*9;lfx+=f.dashX*f.face*11;rfx-=f.dashX*f.face*9;}if(f.style==='power'){lx+=4;rx-=3;hy+=4;}else if(f.style==='speed'){ly-=4;ry-=5;lean+=.10;}else if(f.style==='technique'){lx+=7;ly-=6;rx-=7;}if(f.air>0){lean=-.46;lfx=13;rfx=-8;lfy=-17;rfy=-25;lx=-2;ly=-51;rx=-15;ry=-52;}
   if(done&&f.hp>0&&wins[f===a?0:1]>wins[f===a?1:0]){lx=16;ly=-110+Math.sin(sim*5)*4;rx=-17;ry=-104;lean=0;}
  }
  const knock=f.throwT>0?Math.sin(Math.PI*(1-f.throwT/.32))*.92:f.hp<=0?clamp(1-f.down/Math.max(.01,f.downMax)*.7,.3,1):f.down>0?Math.min(1,(f.downMax-f.down)*12,f.down*10):0;
  g.save();g.translate(p.x,p.y);g.scale(p.scale,p.scale);g.fillStyle='#06101e70';g.beginPath();g.ellipse(0,2,35-Math.min(14,f.air*.12),9-Math.min(4,f.air*.05),0,0,Math.PI*2);g.fill();
  g.translate(0,-f.air-(f.carryLift||0));g.scale(face*profile.shape,profile.shape);if(knock){g.translate(-knock*9,-8*knock);g.rotate(-1.31*knock);g.translate(0,8*knock);}
  if(at?.result&&at.result!=='miss'&&Math.abs(at.age-attackSpec(f).wind)<attackSpec(f).active+.055&&!knock){const d=Math.abs(ep.x-p.x)/p.scale-22;if(['jab','rush','upper','star','throw'].includes(at.name)&&!(at.name==='star'&&f.style==='speed'))lx=Math.max(lx,Math.min(112,d));if(at.name==='cross')rx=Math.max(rx,Math.min(105,d));if(['kick','low','hook','sweep'].includes(at.name))lfx=Math.max(lfx,Math.min(112,d));if(at.name==='backkick')rfx=Math.max(rfx,Math.min(108,d));if(at.contact?.h&&f!==enemy){const height=at.contact.h-f.air;if(at.name==='upper')ly=-height;if(at.name==='star'&&f.style==='speed')lfy=-height;}}
  if(at?.name==='star'&&f.style==='speed'&&at.contact){lfx=Math.max(lfx,Math.min(126,Math.abs(ep.x-p.x)/p.scale-22));}if(at&&['hook','backkick','sweep'].includes(at.name)){const p=at.age/Math.max(.001,attackSpec(f).wind);twist+=Math.sin(Math.PI*clamp(p,0,1))*.75;}const hip=[hx,-43+hy],shoulder=[hx+Math.sin(lean)*33,-76+hy],head=[shoulder[0]+Math.sin(lean)*12,shoulder[1]-19];
  function limb(pts,w,col){g.strokeStyle=edge;g.lineWidth=w+4;g.lineJoin=g.lineCap='round';g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke();}
  function orb(x,y,rad,col){const v=g.createRadialGradient(x-rad*.30,y-rad*.36,1,x,y,rad*1.15);v.addColorStop(0,light);v.addColorStop(.35,col);v.addColorStop(1,dark);g.fillStyle=v;g.strokeStyle=edge;g.lineWidth=1.5;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();g.stroke();}
  function arm(start,end,near){const el=[start[0]+(end[0]-start[0])*.50+(near?3:-4),start[1]+(end[1]-start[1])*.48+8];limb([start,el,end],near?10:8,near?dark:edge);orb(el[0],el[1],near?5.5:4.7,near?main:dark);orb(end[0],end[1],near?9:8,near?light:main);}
  function leg(x,y,near){const h=[hip[0]+(near?5:-5),hip[1]],foot=[x,y-5],k=[h[0]+(foot[0]-h[0])*.47+(near?7:-7),h[1]+(foot[1]-h[1])*.48-2];limb([h,k,foot],near?12:10,near?dark:edge);orb(k[0],k[1],near?6:5,main);g.fillStyle=near?main:dark;g.strokeStyle=edge;g.lineWidth=2;g.beginPath();g.ellipse(x+5,y-4,15,7,at&&y<-10?-.30:0,0,Math.PI*2);g.fill();g.stroke();}
  if(at&&!c.reduce()&&at.age>=attackSpec(f).wind*.78&&at.age<attackSpec(f).wind+attackSpec(f).active){const k=['kick','low','hook','backkick','sweep'].includes(at.name),q=k?[lfx,lfy]:[lx,ly];g.save();g.globalAlpha=.38;g.strokeStyle=at.name==='star'?'#fff0a0':trim;g.lineWidth=at.name==='star'?11:5;g.lineCap='round';g.beginPath();g.moveTo(q[0]*.30,q[1]+(k?24:12));g.quadraticCurveTo(q[0]*.70,q[1]-18,q[0],q[1]);g.stroke();g.restore();}leg(rfx,rfy,false);arm([shoulder[0]-7-twist*6,shoulder[1]+4],[rx,ry],false);leg(lfx,lfy,true);
  g.save();g.translate(hip[0],hip[1]);g.rotate(lean);g.fillStyle=edge;g.beginPath();g.ellipse(0,-14,20,25,0,0,Math.PI*2);g.fill();const grad=g.createLinearGradient(-20,-35,20,5);grad.addColorStop(0,light);grad.addColorStop(.25,main);grad.addColorStop(1,dark);g.fillStyle=grad;g.beginPath();g.moveTo(-18,-30);g.quadraticCurveTo(0,-40,18,-30);g.lineTo(15,-4);g.quadraticCurveTo(0,7,-15,-4);g.closePath();g.fill();g.strokeStyle=trim;g.lineWidth=2;g.beginPath();g.moveTo(-13,-24);g.lineTo(0,-17);g.lineTo(13,-24);g.stroke();g.restore();
  g.save();g.strokeStyle=trim;g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(shoulder[0]-10,shoulder[1]+7);g.quadraticCurveTo(shoulder[0]-21-f.moving*12,shoulder[1]+7+Math.sin(sim*8)*5,shoulder[0]-29-f.moving*16,shoulder[1]+14+Math.sin(sim*8-1)*6);g.stroke();g.restore();g.save();g.translate(head[0],head[1]);g.rotate(lean*.30);orb(0,0,23,main);g.fillStyle=edge;g.beginPath();g.ellipse(8,-1,16,12,0,0,Math.PI*2);g.fill();g.fillStyle='#efffff';g.beginPath();g.ellipse(15,-3,3,5,0,0,Math.PI*2);g.fill();g.strokeStyle=trim;g.lineWidth=2;g.beginPath();g.moveTo(-7,-19);g.lineTo(0,-25);g.lineTo(7,-19);g.stroke();g.restore();
  arm([shoulder[0]+6+twist*6,shoulder[1]+1],[lx,ly],true);g.restore();
  if(f.combo>=2&&f.comboT>0)text(f.combo+' HIT',p.x,p.y+30,20,'#ffefaa');
 }
 function bar(f,x,flip){const w=286,fill=n=>flip?x+288-w*n/100:x+2;g.fillStyle='#080e20';g.fillRect(x,29,290,20);g.fillStyle='#e7a250';g.fillRect(fill(f.hpTrail),31,w*f.hpTrail/100,16);const v=g.createLinearGradient(0,30,0,48);v.addColorStop(0,f.hp<25?'#ff9788':'#eef5a8');v.addColorStop(1,f.hp<25?'#b83042':'#6ca957');g.fillStyle=v;g.fillRect(fill(f.hp),31,w*f.hp/100,16);g.strokeStyle='#d2d9e1';g.lineWidth=1.5;g.strokeRect(x,29,290,20);g.fillStyle='#26374c';g.fillRect(x,63,290,5);g.fillRect(x,84,290,8);g.fillStyle='#76cbe6';g.fillRect(flip?x+290*(1-f.guardMeter/100):x,63,290*f.guardMeter/100,5);g.fillStyle=f.star>=100?'#fff0a1':'#d7b16a';g.fillRect(flip?x+290*(1-f.star/100):x,84,290*f.star/100,8);text('GUARD',flip?x+290:x,59,10,'#c7e4ed',flip?'right':'left');text(f.star>=100?'STAR READY':'STAR',flip?x+290:x,80,11,'#f2ddaa',flip?'right':'left');}
 function draw(dt){
  const target=hoshikenCamera(a,b,c.reduce()?0:focus),rate=1-Math.exp(-Math.max(0,dt)*7);
  focus=Math.max(0,focus-dt*1.6);shake=Math.max(0,shake-dt*35);flash=Math.max(0,flash-dt*3.8);if(c.reduce()){target.yaw=0;target.zoom=Math.min(target.zoom,1.28);}for(const k of ['x','z','yaw','zoom','baseY']){const delta=target[k]-camera[k];if(k==='x'&&Math.abs(delta)<8||k==='z'&&Math.abs(delta)<4||k==='yaw'&&Math.abs(delta)<.025)continue;camera[k]+=delta*(k==='zoom'&&delta<0?Math.min(1,rate*2.4):rate);}if(camera.zoom>target.zoom+.045)camera.zoom=target.zoom+.045;if(camera.baseY<target.baseY-8)camera.baseY=target.baseY-8;
  const arena={arena:['#0a1229','#324660','#15243c','#203650','#283e55','#526477','#1c344d','#253a50','#2b4158'],dojo:['#21191b','#806048','#483b31','#695443','#7a5e4a','#99785a','#4e392b','#6c513c','#795b43'],night:['#0c0924','#3c2860','#21183c','#32265a','#463368','#594776','#251f47','#302b55','#3d3467'],garden:['#16323b','#689083','#314b3d','#42654c','#517355','#789372','#3b5945','#46684d','#507457']}[cfg.arena]||['#0a1229','#324660','#15243c','#203650','#283e55','#526477','#1c344d','#253a50','#2b4158'];g.clearRect(0,0,800,480);const sky=g.createLinearGradient(0,0,0,480);sky.addColorStop(0,arena[0]);sky.addColorStop(.43,arena[1]);sky.addColorStop(1,arena[0]);g.fillStyle=sky;g.fillRect(0,0,800,480);
  g.save();g.beginPath();g.rect(0,105,800,359);g.clip();if(!c.reduce())g.translate(Math.sin(sim*87+shake)*shake,Math.cos(sim*65+shake)*shake*.35);
  g.fillStyle=arena[2];g.fillRect(0,106,800,104);for(let j=-2;j<13;j++){const x=j*82-camera.x*.11;g.fillStyle=j%2?arena[3]:arena[4];g.fillRect(x,113,65,85);g.fillStyle='#5b839c';g.fillRect(x+9,119,3,64);g.fillRect(x+53,119,3,64);}
  if(cfg.arena==='night'||cfg.arena==='garden'){g.fillStyle=cfg.arena==='night'?'#e8e1c1':'#f6e4a1';g.beginPath();g.arc(640-camera.x*.05,132,25,0,Math.PI*2);g.fill();}const floor=g.createLinearGradient(0,190,0,480);floor.addColorStop(0,arena[5]);floor.addColorStop(1,arena[6]);g.fillStyle=floor;g.fillRect(0,199,800,281);
  const project=(x,z,h=0)=>hoshikenProject(camera,x,z,h);
  function polyWorld(q,fill,stroke){g.beginPath();q.forEach(([x,z],i)=>{const p=project(x,z);i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
  for(let z=-190;z<220;z+=46)for(let x=-90;x<890;x+=84)polyWorld([[x,z],[x+84,z],[x+84,z+46],[x,z+46]],((x+90)/84+(z+190)/46)%2<1?arena[7]:arena[8],'#6e829231');
  polyWorld([[70,-59],[730,-59],[730,59],[70,59]],null,'#e3b97b88');
  for(const f of [a,b].sort((u,v)=>project(u.x,u.z).depth-project(v.x,v.z).depth))drawF(f);if(practice&&cfg.trainingView==='boxes'){for(const f of [a,b])for(const h of hkHurt(f)){const p=project(f.x,f.z,h.h);g.strokeStyle='#91f5a8';g.lineWidth=1.5;g.beginPath();g.ellipse(p.x,p.y,h.r*p.scale,h.r*.75*p.scale,0,0,Math.PI*2);g.stroke();}for(const [f,e] of [[a,b],[b,a]])if(f.attack){const m=attackSpec(f),v=hkVolume(f,e,m);if(v&&f.attack.age>=m.wind&&f.attack.age<=m.wind+m.active){const q=project(v.x,v.z,v.h);g.strokeStyle='#ff8277';g.beginPath();g.ellipse(q.x,q.y,Math.max(12,v.radius)*q.scale,19*q.scale,0,0,Math.PI*2);g.stroke();}}}
  for(const q of sparks){q.life-=dt;if(q.life<=0)continue;const p=project(q.x,clamp(q.z??0,-59,59),q.h??55);g.save();g.globalAlpha=clamp(q.life/q.max,0,1);g.strokeStyle=q.color;g.lineWidth=q.ring?2.7:2.1;if(q.ring){g.beginPath();g.ellipse(p.x,p.y,(8+45*(1-q.life/q.max))*p.scale,(5+24*(1-q.life/q.max))*p.scale,0,0,Math.PI*2);g.stroke()}else{q.x+=q.vx*dt;q.h=(q.h??55)-q.vy*dt;q.vy+=dt*130;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-q.vx*.035*p.scale,p.y-q.vy*.035*p.scale);g.stroke()}g.restore()}
  for(let i=sparks.length-1;i>=0;i--)if(sparks[i].life<=0)sparks.splice(i,1);for(const q of labels){q.life-=dt;if(q.life<=0)continue;const p=project(q.f.x,q.f.z,q.f.air+115);g.save();g.globalAlpha=clamp(q.life/.18,0,1);text(q.text,clamp(p.x,55,745),Math.max(125,p.y-(1-q.life/q.max)*15),17,q.color);g.restore();}for(let i=labels.length-1;i>=0;i--)if(labels[i].life<=0)labels.splice(i,1);
  g.restore();if(flash>0&&!c.reduce()){g.fillStyle='rgba(255,232,180,'+(flash*.27)+')';g.fillRect(0,105,800,359);}bar(a,22,false);bar(b,488,true);text(HK_STYLES[a.style].name,22,20,16,'#d4f4ff','left');text(HK_STYLES[b.style].name,778,20,16,'#ffcfb6','right');text(practice?'∞':Math.ceil(clock),400,43,32);text('ROUND '+round,400,63,12,'#d3d9e7');text('●'.repeat(wins[0])+'○'.repeat(2-wins[0]),342,87,15,'#f8d796');text('●'.repeat(wins[1])+'○'.repeat(2-wins[1]),458,87,15,'#f8d796');
  if(practice){const info=lastAdv?(lastAdv.move+' '+lastAdv.result+(lastAdv.value===null?'':(' ／ '+(lastAdv.value>=0?'+':'')+lastAdv.value+'F（60fps換算）'))):'方向＋パンチ／キックで技を試す';text(info,400,452,13,'#e2f5ff');text(inputs.join(' → '),400,470,11,'#c3d5e2');}else if(done)text('HIT '+stats.hits+'  /  BLOCK '+stats.blocks+'  /  MAX '+stats.maxCombo,400,463,12,'#e2f5ff');
  if(phase==='replay'){text('REPLAY',400,114,19,'#fff0b5');}else if(phase==='finish'){text('K.O.',400,145,42,'#ffe5a3');}else if(paused||phase!=='fight'||bannerT>0&&banner==='FIGHT!'){g.fillStyle='#06101dbd';g.fillRect(0,184,800,76);text(paused?'PAUSE':banner,400,236,40,'#fff0b5');}
  const ready=a.star>=100;starBtn.disabled=!ready||phase!=='fight'||paused;starBtn.toggleAttribute('data-ready',ready);const caption=ready?'奥義 発動':'奥義 '+Math.floor(a.star)+'%';starBtn.title=HK_STYLES[a.style].star;if(starBtn.textContent!==caption)starBtn.textContent=caption;
 }
 function drawFrame(dt){if(phase!=='replay'){draw(dt);return}const savedA=a,savedB=b,q=finalReplay[Math.min(finalReplay.length-1,Math.floor(replayIndex))];if(q){a=q.a;b=q.b;}try{draw(dt)}finally{a=savedA;b=savedB}}
 function loop(now){if(!c.live(token))return;const dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;if(!paused&&!document.hidden){if(phase==='fight')pollPads();acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120}drawFrame(dt)}else drawFrame(0);frame=requestAnimationFrame(loop)}
 frame=requestAnimationFrame(loop);c.clean.push(()=>{cancelAnimationFrame(frame);clearInput()});
}
root.OfflineNewGames427=Object.freeze({...api,mineMount,fightMount});
})(typeof window!=='undefined'?window:globalThis);
