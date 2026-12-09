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
 jab:{wind:.095,active:.075,recover:.17,range:100,width:29,damage:7,kind:'high',push:9,stun:.25},
 cross:{wind:.13,active:.08,recover:.22,range:112,width:34,damage:10,kind:'mid',push:12,stun:.32},
 kick:{wind:.22,active:.10,recover:.30,range:147,width:36,damage:15,kind:'mid',push:24,stun:.39},
 low:{wind:.20,active:.10,recover:.31,range:124,width:35,damage:10,kind:'low',push:15,stun:.33},
 upper:{wind:.19,active:.085,recover:.33,range:109,width:30,damage:13,kind:'mid',push:10,stun:.48,launch:true},
 rush:{wind:.18,active:.10,recover:.32,range:139,width:31,damage:12,kind:'mid',push:18,stun:.33},
 hook:{wind:.24,active:.10,recover:.34,range:131,width:79,damage:13,kind:'mid',push:20,stun:.37},
 throw:{wind:.19,active:.09,recover:.43,range:92,width:27,damage:19,kind:'throw',push:30,stun:.50},
 star:{wind:.31,active:.14,recover:.58,range:165,width:55,damage:29,kind:'mid',push:42,stun:.62}
});
const MOVE_NAMES={jab:'パンチ',cross:'連撃',kick:'強キック',low:'下段蹴り',upper:'打ち上げ',rush:'踏み込みパンチ',hook:'横移動狩り',throw:'投げ',star:'星拳奥義'};
const REACTION=[.55,.34,.19,.11,.055,0];
function fighter(x,z,face,skin){return {x,z,face,skin,hp:100,max:100,attack:null,stun:0,guard:false,lowGuard:false,air:0,airV:0,walk:0,moving:0,combo:0,comboT:0,chain:0,chainT:0,airHits:0,star:0,guardMeter:100,guardLock:0,buffer:null,guardStun:0,damageShown:0}}
function stickVector(dx,dy,radius,dead=.14){const len=Math.hypot(dx,dy);if(!(radius>0)||!Number.isFinite(len)||len<=radius*dead)return {x:0,z:0};const m=clamp((len/radius-dead)/(1-dead),0,1);return {x:dx/len*m,z:dy/len*m};}
function startMove(a,name){if(a.hp<=0||a.stun>0||a.attack||a.guard||a.air>4||!MOVES[name]||name==='star'&&a.star<100)return false;if(name==='star')a.star=0;a.attack={name,age:0,hit:false,face:a.face};return true}
function inRange(a,b,m,face=a.attack?.face??a.face){return (b.x-a.x)*face>=-3&&Math.abs(a.x-b.x)<=m.range&&Math.abs(a.z-b.z)<=m.width;}
function addStar(a,n){a.star=clamp((a.star||0)+Math.max(0,n),0,100)}
function hitResult(a,b,move){
 if(!inRange(a,b,move))return 'miss';
 if((move.kind==='low'||move.kind==='throw')&&b.air>12||move.kind==='high'&&b.lowGuard)return 'miss';
 const guarded=b.guard&&(!b.stun||b.guardStun>0)&&!b.air&&move.kind!=='throw'&&(move.kind==='low'?b.lowGuard:!b.lowGuard);
 if(guarded){
  b.guardMeter=clamp(b.guardMeter-(move.damage*1.65+6),0,100);addStar(b,9);addStar(a,5);
  if(b.guardMeter<=0){b.guard=false;b.lowGuard=false;b.guardLock=1.0;b.guardStun=0;b.stun=.75;b.hp=Math.max(0,b.hp-5);b.damageShown=5;return 'break';}
  b.hp=Math.max(0,b.hp-(a.attack.name==='star'?3:0));b.stun=a.attack.name==='jab'?.16:.20;b.guardStun=b.stun;return 'block';
 }
 const counter=!!b.attack&&b.attack.age<MOVES[b.attack.name].wind,punish=!!b.attack&&b.attack.age>=MOVES[b.attack.name].wind+MOVES[b.attack.name].active,airborne=b.air>3;
 const chain=a.comboT>0?a.combo+1:1;let dmg=move.damage+(counter?2:0);
 if(airborne){b.airHits++;dmg=Math.max(3,Math.round(dmg*Math.max(.35,.83-b.airHits*.13)));}
 else if(chain>2)dmg=Math.max(4,Math.round(dmg*Math.max(.55,1-(chain-2)*.09)));
 b.hp=Math.max(0,b.hp-dmg);b.damageShown=dmg;b.attack=null;b.buffer=null;b.guard=false;b.lowGuard=false;b.guardStun=0;b.stun=move.stun;
 addStar(a,10+dmg*1.1);addStar(b,dmg*1.25);
 const pos=b.x+a.attack.face*move.push;b.x=clamp(pos,70,730);
 if(move.launch&&b.air<3){b.air=1;b.airV=340;b.airHits=0;b.stun=.84;}
 else if(airborne&&b.airHits<=3){b.airV=Math.max(b.airV,85);b.stun=Math.max(b.stun,.36);}
 else if(airborne&&b.airHits>3)b.airV=-180;
 if((pos<70||pos>730)&&move.damage>=13&&b.airHits<4){b.stun=Math.max(b.stun,.52);b.wallT=.4;}
 a.combo=chain;a.comboT=airborne||move.launch?.96:.70;a.chainT=.65;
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
 if(a.guard&&a.guardLock<=0){a.guardMeter=Math.max(0,a.guardMeter-dt*6);if(!a.guardMeter){a.guard=false;a.lowGuard=false;a.guardLock=.8;a.stun=Math.max(a.stun,.35);}}
 else if(!a.guardLock)a.guardMeter=Math.min(100,a.guardMeter+dt*24);
 if(a.buffer){a.buffer.left-=dt;if(a.buffer.left<=0)a.buffer=null;}if(!a.chainT)a.chain=0;if(!a.comboT)a.combo=0;
 if(a.air>0||a.airV>0){a.air=Math.max(0,a.air+a.airV*dt);a.airV-=650*dt;if(a.air<=0){a.airV=0;a.airHits=0;}}
}
function selectMove(a,action,dir,guard){
 if(action==='star')return 'star';
 if(action==='punch'){if(guard)return 'throw';if(dir.z<-.52)return 'upper';if(a.attack?.name==='jab'||a.chainT>0&&a.combo===1)return 'cross';if(dir.x*a.face>.62)return 'rush';return 'jab';}
 if(action==='kick'){if(dir.z>.52)return 'low';if(dir.x*a.face>.62)return 'hook';return 'kick';}return null;
}
function canChain(a,name){const q=a.attack,m=q&&MOVES[q.name];return !!(q&&['hit','counter','punish'].includes(q.result)&&q.age>=m.wind+m.active*.75&&a.combo<4&&({jab:['cross','upper','kick'],cross:['kick','upper'],upper:['jab','cross','kick']}[q.name]||[]).includes(name));}
function tryMove(a,name){if(!MOVES[name]||a.hp<=0||a.air>4||name==='star'&&a.star<100)return false;if(a.stun>0||a.attack&&!canChain(a,name))return false;if(a.attack)a.attack=null;a.guard=false;a.lowGuard=false;return startMove(a,name);}
function queueMove(a,name){if(!MOVES[name]||name==='star'&&a.star<100)return false;if(tryMove(a,name)){a.buffer=null;return true;}a.buffer={name,left:.30};return false;}
function consumeBuffer(a){if(!a.buffer)return false;const name=a.buffer.name;if(!tryMove(a,name))return false;a.buffer=null;return true;}
function cpuDecision(b,a,tier,rng=Math.random){
 const distance=Math.abs(a.x-b.x),dz=a.z-b.z,dir=a.x>=b.x?1:-1;const incoming=a.attack&&a.attack.age<MOVES[a.attack.name].wind+MOVES[a.attack.name].active&&inRange(a,b,MOVES[a.attack.name],a.attack.face);
 if(b.attack||b.stun>0||b.air>4)return {x:0,z:0,guard:b.guard,low:b.lowGuard};
 const defend=[.12,.29,.59,.78,.93,1][tier]??.59;
 if(incoming&&rng()<defend){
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
 if(Math.abs(dz)<=34&&distance<=142)return {name:a.guard?'low':'kick',x:0,z:0};
 return {name:'hook',x:0,z:0};
}
const api={mineBoard,dimensions,MOVES,MOVE_NAMES,REACTION,fighter,startMove,hitResult,stepAttack,tickFighter,stickVector,selectMove,canChain,queueMove,consumeBuffer,cpuDecision};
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
 styles();if(!window.StarCoreRig){c.setup('星拳','エラー','');c.say('キャラクターデータを読み込めません。更新してください。');return}
 const cfg=c.gameCfg(),practice=cfg.mode==='practice',tier=levels.includes(cfg.difficulty)?levels.indexOf(cfg.difficulty):2,token=c.setup('星拳',practice?'トレーニング':'2本先取','相手のHPを削り切れば1本。スティックで間合い・軸を合わせ、パンチとキックで攻撃。ガードを崩し、星力が満タンになったら奥義。'),panel=c.el('div','','hoshi427'),cv=c.el('canvas'),g=cv.getContext('2d');
 cv.width=800;cv.height=480;cv.setAttribute('aria-label','星拳の対戦画面');panel.append(cv);
 const controls=c.el('div','','hoshi427-controls'),pad=c.el('div','','hoshi-stick428'),knob=c.el('div','','hoshi-knob428'),acts=c.el('div','','hoshi427-act');pad.setAttribute('role','application');pad.setAttribute('aria-label','移動スティック');pad.append(knob);controls.append(pad,acts);panel.append(controls,c.el('p','左：間合い・軸移動　右：攻撃・防御　PC：WASD／矢印、J・K・L・I','hoshi427-note'));c.stage.append(panel);if(!g){c.say('描画を開始できません。');return}
 const css=document.getElementById('hoshi428style')||document.createElement('style');if(!css.id){css.id='hoshi428style';css.textContent='.hoshi427{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;max-width:100%;box-sizing:border-box}.hoshi427 canvas{max-height:54dvh;min-height:0}.hoshi427-controls{justify-content:space-between;margin-top:3px;gap:10px;flex:none}.hoshi-stick428{width:clamp(94px,30vw,132px);aspect-ratio:1;flex:none;position:relative;border:2px solid #6c91af;border-radius:50%;background:radial-gradient(circle,#263c54 8%,#1b2b43 50%,#112032 74%);touch-action:none;user-select:none;box-shadow:inset 0 2px 9px #030b18}.hoshi-stick428::before,.hoshi-stick428::after{content:"";position:absolute;pointer-events:none;inset:12%;border-radius:50%;border:1px dashed #91bbd650}.hoshi-stick428::after{inset:43%;border:0;background:#a2c8dc38}.hoshi-knob428{position:absolute;left:50%;top:50%;width:42%;height:42%;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 25%,#c1e1ef,#739eb8 48%,#375879 86%);box-shadow:0 4px 9px #0008;pointer-events:none;border:1px solid #d0e4f2;z-index:1}.hoshi427-act{grid-template-columns:repeat(2,minmax(58px,80px));gap:5px}.hoshi427-act button{height:clamp(44px,12vw,56px);font-size:clamp(12px,3.5vw,15px);min-width:0;white-space:nowrap}.hoshi427-act button:last-child{grid-column:auto;background:#775b29;color:#fff5cf}.hoshi427-act button[data-ready]{background:#b58025;border-color:#ffe5a0;color:#fff}.hoshi427-act button:disabled{opacity:.48}.hoshi427-note{font-size:11px;line-height:1.35;margin:0}.hoshi427-act button[data-action=guard]{background:#28536a}@media(orientation:landscape) and (max-height:600px){.hoshi427{display:grid;grid-template-columns:minmax(76px,15%) minmax(0,1fr) minmax(110px,22%);grid-template-rows:minmax(0,1fr) auto;gap:4px;align-items:center}.hoshi427 canvas{grid-column:2;grid-row:1;max-height:65dvh;width:100%;height:auto}.hoshi427-controls{display:contents}.hoshi-stick428{grid-column:1;grid-row:1;width:100%;max-width:126px;justify-self:center}.hoshi427-act{grid-column:3;grid-row:1;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.hoshi427-act button{min-height:37px!important;height:42px;padding:3px!important;font-size:12px}.hoshi427-note{grid-row:2;grid-column:1/-1}}';document.head.append(css)}
 const held=new Set(),keys=new Map(),heldButtons=new Map(),sparks=[],labels=[];let a,b,round=1,wins=[0,0],clock=60,phase='ready',wait=1.25,done=false,frame=0,last=0,acc=0,sim=0,aiClock=0,aiDir=0,aiZ=0,hitstop=0,banner='READY',bannerT=1.25,paused=false,stickId=null,stick={x:0,z:0},steps=0,starBtn=null;
 function stickDraw(){const r=pad.clientWidth*.28;knob.style.transform='translate(-50%,-50%) translate('+Math.round(stick.x*r)+'px,'+Math.round(stick.z*r)+'px)';}
 function stickReset(){const id=stickId;stickId=null;stick={x:0,z:0};stickDraw();try{if(id!==null&&pad.hasPointerCapture(id))pad.releasePointerCapture(id)}catch{}}
 function stickUpdate(e){const r=pad.getBoundingClientRect();stick=stickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,Math.min(r.width,r.height)*.39);stickDraw()}
 c.listen(pad,'pointerdown',e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;try{pad.setPointerCapture(e.pointerId)}catch{}stickUpdate(e)});
 c.listen(pad,'pointermove',e=>{if(e.pointerId!==stickId)return;e.preventDefault();stickUpdate(e)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(pad,ev,e=>{if(e.pointerId===stickId)stickReset()});
 function direction(){const x=(held.has('right')?1:0)-(held.has('left')?1:0),z=(held.has('down')?1:0)-(held.has('up')?1:0);return x||z?stickVector(x,z,1,0):stick}
 function reset(){a=fighter(265,0,1,0);b=fighter(535,0,-1,1);clock=60;phase='ready';wait=1.25;aiClock=0;aiDir=aiZ=0;banner='READY';bannerT=1.25;sparks.length=labels.length=0;hitstop=0;clearInput();if(starBtn){starBtn.disabled=true;starBtn.textContent='奥義 0%'}c.say(practice?'練習：軸を合わせてパンチ→パンチ→キック。上下の移動で技を使い分ける。':'相手のHPを0にすると1本。2本先取。');}
 const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',j:'punch',k:'kick',l:'guard',i:'star'};
 function request(k){if(phase!=='fight'||paused||!['punch','kick','star'].includes(k))return;const name=selectMove(a,k,direction(),held.has('guard'));if(queueMove(a,name))c.sound(name==='star'?'ready':'tap');}
 function press(k,id){if(keys.has(id))return;keys.set(id,k);held.add(k);request(k)}
 function release(id){const k=keys.get(id);keys.delete(id);if(k&&![...keys.values()].includes(k))held.delete(k);const bt=heldButtons.get(id);if(bt){bt.removeAttribute('data-held');heldButtons.delete(id)}}
 function button(name,k){const bt=c.el('button',name);bt.type='button';bt.dataset.action=k;bt.setAttribute('aria-label',name);acts.append(bt);c.listen(bt,'pointerdown',e=>{e.preventDefault();if(bt.disabled)return;const id='p'+e.pointerId;press(k,id);heldButtons.set(id,bt);bt.setAttribute('data-held','');try{bt.setPointerCapture(e.pointerId)}catch{}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.listen(bt,ev,e=>release('p'+e.pointerId));c.listen(bt,'click',e=>{if(e.detail===0&&!bt.disabled){press(k,'keybutton-'+k);release('keybutton-'+k)}});return bt}
 button('パンチ','punch');button('キック','kick');button('ガード','guard');starBtn=button('奥義 0%','star');
 c.listen(window,'keydown',e=>{if(e.target?.matches?.('input,select,textarea,button'))return;const k=keyMap[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;e.preventDefault();if(!e.repeat)press(k,'k'+e.code)});c.listen(window,'keyup',e=>release('k'+e.code));
 function clearInput(){for(const k of [...keys.keys()])release(k);held.clear();stickReset();if(a){a.guard=false;a.lowGuard=false;a.buffer=null}}
 c.listen(window,'blur',clearInput);c.listen(document,'visibilitychange',()=>{clearInput();if(document.hidden){paused=true;pauseBtn.textContent='再開'}});c.listen(window,'resize',stickReset);
 const pauseBtn=c.btn('一時停止',()=>{paused=!paused;clearInput();pauseBtn.textContent=paused?'再開':'一時停止';last=0;acc=0});c.restart(()=>fightMount(c));reset();
 function label(f,text,color,life=.72){labels.push({f,text,color,life,max:life});if(labels.length>8)labels.shift()}
 function effect(ev){
  const m=MOVES[ev.move],res={miss:'空振り',block:'ガード',break:'ガード崩し',counter:'カウンター',punish:'確定反撃',hit:'ヒット'}[ev.result]||'';
  if(ev.a===a)c.say(MOVE_NAMES[ev.move]+'：'+res+(ev.result!=='miss'&&ev.result!=='block'&&ev.result!=='break'&&ev.combo>1?' ／ '+ev.combo+' HIT':''));
  if(ev.result==='miss')return;
  const heavy=!['jab','cross'].includes(ev.move),guard=ev.result==='block',broken=ev.result==='break',victim=ev.b,x=victim.x,y=344+victim.z-victim.air-50,color=guard?'#9bdcff':broken?'#ffd984':ev.move==='star'?'#fff2a5':'#ffad80';
  hitstop=Math.max(hitstop,guard?.025:heavy?.075:.045);
  if(!guard)label(victim,'−'+victim.damageShown,color);
  if(guard||broken||ev.result==='counter'||ev.result==='punish')label(ev.a,res,guard?'#a9e2ff':'#ffe5a3',.82);
  const n=c.reduce()?0:heavy?13:7;
  for(let i=0;i<n;i++){const q=i*2.399+sim*3,v=55+Math.random()*120;sparks.push({x,y,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:.25+Math.random()*.16,max:.41,color});}
  if(!c.reduce())sparks.push({x,y,ring:true,life:.27,max:.27,color});if(sparks.length>80)sparks.splice(0,sparks.length-80);
  c.sound(guard?'guard':heavy||broken?'heavy':'hit');
 }
 function ai(dt){if(practice){b.guard=false;b.lowGuard=false;aiDir=aiZ=0;return}
  aiClock-=dt;if(b.attack||b.stun>0||b.air>4){aiDir=aiZ=0;return}
  if(tier!==5&&aiClock>0)return;aiClock=REACTION[tier];const q=cpuDecision(b,a,tier);
  aiDir=q.x||0;aiZ=q.z||0;b.guard=!!q.guard&&b.guardLock<=0;b.lowGuard=b.guard&&!!q.low;
  if(q.name){b.guard=false;b.lowGuard=false;queueMove(b,q.name)}
 }
 function move(f,dx,dz,dt,speed){if(f.attack||f.stun>0||f.air>4){f.moving=0;return}const len=Math.max(1,Math.hypot(dx,dz)),scale=f.guard?.42:1;f.x=clamp(f.x+dx/len*speed*scale*dt,70,730);f.z=clamp(f.z+dz/len*speed*.68*scale*dt,-59,59);f.moving=Math.min(1,Math.hypot(dx,dz))*scale;f.walk+=dt*12*f.moving}
 function nextRound(w){phase='round';wait=1.9;clearInput();if(w>=0)wins[w]++;banner=w<0?'引き分け':w===0?'1本獲得':'1本取られた';bannerT=1.9;c.sound(w===0?'win':w===1?'lose':'draw');if(wins[0]===2||wins[1]===2||round>=5){done=true;banner=wins[0]===wins[1]?'DRAW':wins[0]>wins[1]?'VICTORY':'DEFEAT';bannerT=999;c.say((wins[0]===wins[1]?'引き分け':wins[0]>wins[1]?'勝利！':'敗北')+'　'+wins.join(' - '));}}
 function update(dt){sim+=dt;bannerT-=dt;if(phase==='ready'){wait-=dt;if(wait<=0){phase='fight';banner='FIGHT!';bannerT=.55;c.sound('start')}return}if(phase==='round'){if(!done&&(wait-=dt)<=0){round++;reset()}return}if(hitstop>0){hitstop-=dt;return}
  if(!practice)clock=Math.max(0,clock-dt);
  tickFighter(a,dt);tickFighter(b,dt);
  if(!a.attack)a.face=b.x>=a.x?1:-1;if(!b.attack)b.face=a.x>=b.x?1:-1;const dir=direction();
  a.guard=held.has('guard')&&!a.attack&&(!a.stun||a.guardStun>0)&&a.guardLock<=0&&a.air<=4;a.lowGuard=a.guard&&dir.z>.48;
  if(consumeBuffer(a))c.sound(a.attack.name==='star'?'ready':'tap');ai(dt);consumeBuffer(b);
  move(a,dir.x,dir.z,dt,218);move(b,aiDir,aiZ,dt,218);
  for(const f of [a,b])if(f.attack?.name==='rush'&&f.attack.age<MOVES.rush.wind)f.x=clamp(f.x+f.attack.face*dt*110,70,730);
  if(Math.abs(a.z-b.z)<23&&Math.abs(a.x-b.x)<65){const sign=a.x<=b.x?1:-1,mid=clamp((a.x+b.x)/2,102.5,697.5);a.x=mid-sign*32.5;b.x=mid+sign*32.5;}
  const ev=[];if((steps++&1)===0){stepAttack(a,b,dt,ev);stepAttack(b,a,dt,ev)}else{stepAttack(b,a,dt,ev);stepAttack(a,b,dt,ev)}ev.forEach(effect);
  if(practice){if(a.hp<=0){a.hp=100;a.stun=0}if(b.hp<=0){b.hp=100;b.stun=0;b.air=b.airV=0}}else if(a.hp<=0||b.hp<=0||clock<=0)nextRound(a.hp===b.hp?-1:a.hp>b.hp?0:1);
 }
 function text(t,x,y,size=24,color='#fff',align='center'){g.font='900 '+size+'px system-ui';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}
 function drawF(f){
  const at=f.attack,m=at&&MOVES[at.name],progress=m?clamp(at.age/(m.wind+m.active+m.recover),0,1):0,extend=m?clamp(at.age<m.wind?at.age/m.wind:1-(at.age-m.wind-m.active)/m.recover,0,1):0,hit=clamp(f.stun/.4,0,1),yaw=f.face>0?0:Math.PI,rig=window.StarCoreRig;
  const p={x:f.x,y:344+f.z,jumpZ:f.air,anim:{scarfYaw:yaw,attackYaw:yaw,swingSign:1,swingHeavy:false},ftPalette:rig.skins[f.skin],fallT:0,inv:0,spinTime:0,ready:false,cutStyle:null};
  const v={yaw,fx:f.face,fy:0,m:f.moving,run:f.moving,gait:f.walk,q:0,sw:0,progress,hit,land:0,dash:0,burstQ:0,spin:0,sx:1+extend*.07,sy:1-hit*.07,z:25,lean:f.face*(extend*.12-hit*.15),ox:f.face*extend*4,oy:0,scale:1.65+f.z*.0025,fightAttack:at&&['jab','cross','upper','rush','throw','star'].includes(at.name)?extend:0,fightUpper:at?.name==='upper',fightCross:['cross','throw','star'].includes(at?.name),fightKick:at&&['kick','low','hook'].includes(at.name)?extend:0,fightLow:at?.name==='low',fightGuard:f.guard?1:0,guardLow:f.lowGuard};
  const color=f===a?'#91dcff':'#ffac83',y=344+f.z;g.save();g.globalAlpha=.55;g.strokeStyle=color;g.lineWidth=2;g.beginPath();g.ellipse(f.x,y+3,29,10,0,0,Math.PI*2);g.stroke();g.restore();rig.draw(g,p,v,sim,sim,c.reduce()?0:1,()=>({}),null);
  if(at&&at.age<m.wind){const q=clamp(at.age/m.wind,0,1);g.save();g.strokeStyle=m.kind==='low'?'#ffdc8c':m.kind==='throw'?'#d6b7ff':color;g.lineWidth=3;g.beginPath();g.arc(f.x,y+3,31,-Math.PI/2,-Math.PI/2+Math.PI*2*q);g.stroke();g.restore();}
  const name=at?MOVE_NAMES[at.name]:f.guard?(f.lowGuard?'下段ガード':'ガード'):f.guardLock>0?'防御崩れ':'';
  if(name)text(name,clamp(f.x,73,727),clamp(y-f.air-118,130,410),15,color);
 }
 function bar(f,x,flip){
  const bw=286,px=flip?x+288-bw*f.hp/f.max:x+2;g.fillStyle='#091122';g.fillRect(x,28,290,22);g.fillStyle=f.hp<25?'#ff625e':'#84e5ae';g.fillRect(px,30,bw*f.hp/f.max,18);g.strokeStyle='#d5eaff';g.lineWidth=2;g.strokeRect(x,28,290,22);
  g.fillStyle='#1d2f45';g.fillRect(x,62,290,8);g.fillStyle=f.guardMeter<24?'#ef9377':'#80c9e7';g.fillRect(flip?x+290*(1-f.guardMeter/100):x,62,290*f.guardMeter/100,8);
  g.fillStyle='#1d2f45';g.fillRect(x,89,290,10);g.fillStyle=f.star>=100?'#ffe89d':'#d9b76b';g.fillRect(flip?x+290*(1-f.star/100):x,89,290*f.star/100,10);
  text('ガード '+Math.ceil(f.guardMeter)+'%',flip?x+290:x,59,11,'#c1dfef',flip?'right':'left');
  text(f.star>=100?'奥義 READY':'星力 '+Math.floor(f.star)+'%',flip?x+290:x,86,12,'#f5dea1',flip?'right':'left');
 }
 function draw(dt){
  g.clearRect(0,0,800,480);const bg=g.createLinearGradient(0,0,0,480);bg.addColorStop(0,'#10243b');bg.addColorStop(.52,'#263c54');bg.addColorStop(1,'#111d2a');g.fillStyle=bg;g.fillRect(0,0,800,480);
  g.save();g.beginPath();g.rect(0,111,800,352);g.clip();
  g.fillStyle='#294359';g.beginPath();g.moveTo(65,197);g.lineTo(735,197);g.lineTo(800,453);g.lineTo(0,453);g.closePath();g.fill();
  for(let i=0;i<3;i++){const y=285+i*59;g.fillStyle=i%2?'#ffffff08':'#09152518';g.fillRect(0,y-29,800,59);g.strokeStyle='#b1cfe131';g.beginPath();g.moveTo(0,y);g.lineTo(800,y);g.stroke()}
  for(let i=0;i<13;i++){g.strokeStyle='#7896aa35';g.beginPath();g.moveTo(65+i*670/12,197);g.lineTo(i*800/12,453);g.stroke();}
  g.strokeStyle='#9cbad2';g.lineWidth=2;g.strokeRect(69,283,662,124);const aligned=Math.abs(a.z-b.z)<=32;
  g.save();g.globalAlpha=.68;g.setLineDash([6,6]);g.strokeStyle=aligned?'#9ee4bc':'#a0bcd2';g.lineWidth=1.7;g.beginPath();g.moveTo(a.x,344+a.z);g.lineTo(b.x,344+b.z);g.stroke();g.restore();
  for(const f of [a,b].sort((u,v)=>u.z-v.z))drawF(f);
  for(const q of sparks){q.life-=dt;if(q.life<=0)continue;g.save();g.globalAlpha=clamp(q.life/q.max,0,1);g.strokeStyle=q.color;g.lineWidth=2.2;if(q.ring){g.beginPath();g.ellipse(q.x,q.y,8+42*(1-q.life/q.max),5+25*(1-q.life/q.max),0,0,Math.PI*2);g.stroke()}else{q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=dt*130;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.035,q.y-q.vy*.035);g.stroke()}g.restore()}
  for(let i=sparks.length-1;i>=0;i--)if(sparks[i].life<=0)sparks.splice(i,1);
  for(const f of [a,b]){const local=labels.filter(q=>q.f===f);for(let i=0;i<local.length;i++){const q=local[i];q.life-=dt;if(q.life<=0)continue;g.save();g.globalAlpha=clamp(q.life/.18,0,1);text(q.text,clamp(f.x,80,720),clamp(344+f.z-f.air-83-i*19-(1-q.life/q.max)*9,135,430),18,q.color);g.restore();}}
  for(let i=labels.length-1;i>=0;i--)if(labels[i].life<=0)labels.splice(i,1);
  for(const f of [a,b])if(f.combo>=2&&f.comboT>0)text(f.combo+' HIT',clamp(f.x,56,744),clamp(344+f.z+40,170,452),20,'#ffe9a0');
  g.restore();bar(a,22,false);bar(b,488,true);text('RIO',22,20,16,'#c9edff','left');text('RIVAL',778,20,16,'#ffd0bd','right');text(practice?'∞':Math.ceil(clock),400,45,30);text('ROUND '+round,400,64,12,'#b9d4e9');text('●'.repeat(wins[0])+'○'.repeat(2-wins[0]),337,86,16,'#ffe4a1');text('●'.repeat(wins[1])+'○'.repeat(2-wins[1]),463,86,16,'#ffe4a1');
  text(Math.abs(a.z-b.z)>32?'軸がずれている：上下で合わせる':Math.abs(a.x-b.x)>147?'間合いが遠い：相手に近づく':'攻撃できる間合い',400,466,14,Math.abs(a.z-b.z)>32?'#b4c8dc':'#a9e9c0');
  if(paused||phase!=='fight'||bannerT>0&&banner==='FIGHT!'){g.fillStyle='#081624b9';g.fillRect(0,186,800,68);text(paused?'PAUSE':banner,400,231,37,'#fff0b5')}
  const ready=a.star>=100;starBtn.disabled=!ready||phase!=='fight'||paused;starBtn.toggleAttribute('data-ready',ready);const caption=ready?'奥義 発動':'奥義 '+Math.floor(a.star)+'%';if(starBtn.textContent!==caption)starBtn.textContent=caption;
 }
 function loop(now){if(!c.live(token))return;const dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;if(!paused&&!document.hidden){acc+=dt;while(acc>=1/120){update(1/120);acc-=1/120}draw(dt)}else draw(0);frame=requestAnimationFrame(loop)}
 frame=requestAnimationFrame(loop);c.clean.push(()=>{cancelAnimationFrame(frame);clearInput()});
}
root.OfflineNewGames427=Object.freeze({...api,mineMount,fightMount});
})(typeof window!=='undefined'?window:globalThis);
