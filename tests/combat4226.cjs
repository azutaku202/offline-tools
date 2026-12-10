'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../new-games427.js');
const game=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const part=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+1));
const S=new Function(part('const SC_ART_PLANS=','let scArtPending')+part('function scArtDue(','function scArtTick(')+part('const scCommandMap=','let scCommand=null;')+part('function scDirectionCode(','function scRawDirection()')+part('function scReadGesture(','function scCommandSample()')+';return {SC_ART_PLANS,scArtDue,scDirectionCode,scReadGesture,scCommandMap}')();
test('24 reachable commands and timed arts; no duplicate or missing definitions',()=>{assert.equal(Object.keys(S.scCommandMap).length,24);assert.equal(new Set(Object.values(S.scCommandMap)).size,24);for(const id of Object.values(S.scCommandMap))assert.ok(S.SC_ART_PLANS[id]);for(const p of Object.values(S.SC_ART_PLANS))assert.equal(S.scArtDue(p,0,2).length,(p.hits||[]).length)});
test('gesture accepts direct turns and retains selected move while releasing stick',()=>{let q={seq:'',last:null,neutral:true,lastAt:0};assert.equal(S.scReadGesture(q,'R',100),null);assert.equal(S.scReadGesture(q,'U',180),'comet');assert.equal(S.scReadGesture(q,null,190),'comet');q={seq:'',last:null,neutral:true,lastAt:0};assert.equal(S.scReadGesture(q,'9',100),'windwheel');q={seq:'',last:null,neutral:true,lastAt:0};S.scReadGesture(q,'D',100);S.scReadGesture(q,null,130);assert.equal(S.scReadGesture(q,'3',160),'finalcutter');});
test('rotating arts, cutter chain and landing wave have unique timed phases',()=>{const p=S.SC_ART_PLANS;assert.equal(p.cutterflurry.hits.length,3);assert.ok(p.finalcutter.jump&&p.finalcutter.dive&&p.finalcutter.land&&p.finalcutter.wave&&p.finalcutter.flip>=2);assert.ok(p.windwheel.spin>=3&&p.skywheel.spin>=3&&p.reversewheel.spin<0);assert.equal(S.scDirectionCode(.7,-.7),'9');assert.equal(S.scDirectionCode(-.7,.7),'1');});
test('all eight new fighting commands have distinct fixed-length poses and valid damage data',()=>{const names=new Set();for(const face of [1,-1])for(const x of [-1,1])for(const z of [-1,1])for(const k of ['punch','kick']){const a=A.fighter(300,0,face,0),n=A.selectMove(a,k,{x:x*.7,z:z*.7},false);names.add(n);const m=A.hkSpec(a,n);assert.ok(m.limb&&Number.isFinite(m.block));assert.ok(A.startMove(a,n));const q=A.hkRig(a,A.fighter(385,0,-face,1),0,m.wind);for(const p of q.points)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.h)&&Number.isFinite(p.z));}assert.equal(names.size,8);assert.equal(Object.keys(A.MOVES).length,20);});

test('keyboard diagonals coalesce without erasing deliberate two-step input',()=>{let q={seq:'',last:null,neutral:true,lastAt:0};S.scReadGesture(q,'U',100);assert.equal(S.scReadGesture(q,'9',116),'windwheel');q={seq:'',last:null,neutral:true,lastAt:0};S.scReadGesture(q,'D',100);assert.equal(S.scReadGesture(q,'3',188),'finalcutter');});
test('every real art runtime terminates and hits or emits a projectile; follow-up cutter and drill connect',()=>{
 const engine=new Function('SC428',`
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));let p,state='play',cinematic=false,ft=null,wave=1,round=1,marching=false,scArt=null,scArtCd=0,enemies=[],swordWaves=[],keys=new Set(),effectsLevel=1,stop=0,queuedTouch=null,now=0,contacts=0;
const performance={now:()=>now},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),noop=()=>{},scSwordTint=(x)=>x;
const label=noop,cameraKick=noop,sfx=noop,ring=noop,speedLines=noop,scVibrate=noop,dustBurst=noop,screenPulse=noop,strikeRoadCrates=noop,strikeToys=noop,strikeTerrain=noop;
function cancelCharge(){p.charging=false;p.hold=0;p.ready=false}function jump(){if(p.jumpZ>1)return false;p.jumpZ=1;p.jumpV=430;return true}
function playerCombatMove(e,x,y){e.x+=x;e.y+=y}function clampPlayer(){p.x=clamp(p.x,65,895);p.y=clamp(p.y,158,510)}
function playerCombatBlocked(){return false}function hit(e,n){e.hp-=n;contacts++;}
function launchSwordWave(a){swordWaves.push({a,damage:p.damage+4})}
function attackKey(k){return k==='KeyZ'||k==='KeyJ'}function dodgeKey(k){return k==='KeyK'}
function move(){return [(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0)]}
function press(k){keys.add(k);if(attackKey(k)&&p.atk<=0)p.charging=true}function release(k){keys.delete(k);if(attackKey(k))cancelCharge()}function attack(){cancelCharge();p.atk=.1}
`+part("const scArts=","const scPose=motionPose;")+part("const scCommandMap=","const scNeutralStick=stickSet;")+`
function reset(){p={x:300,y:300,face:0,damage:4,reach:95,hp:20,anim:{},jumpZ:0,jumpV:0,atk:0,heavyLock:0,charging:false,dash:0,spinTime:0};enemies=[{x:375,y:300,r:26,hp:999,born:0,type:'grunt'},{x:230,y:300,r:26,hp:999,born:0,type:'grunt'}];swordWaves=[];keys.clear();scArt=scArtPending=scCommand=null;scArtCd=0;now=contacts=0;}
function tick(dt){now+=dt*1000;scArtCd=Math.max(0,scArtCd-dt);scArtTick(dt);p.atk=Math.max(0,p.atk-dt);if(p.jumpZ>0||p.jumpV>0){p.jumpV-=1450*dt;p.jumpZ+=p.jumpV*dt;if(p.jumpZ<=0)p.jumpZ=p.jumpV=0;}}
return {reset,press:(k)=>press(k),release:(k)=>release(k),tick,start:(id)=>scArtStart(id,0),get:()=>({p,art:scArt?.id,contacts,waves:swordWaves.length}),ids:scArts.map(x=>x[0])};
`)(require('../starcore-elements428.js'));
 for(const id of engine.ids){engine.reset();assert.ok(engine.start(id),id);for(let i=0;i<240;i++)engine.tick(1/120);const q=engine.get();assert.ok(q.contacts||q.waves,id);assert.equal(q.art,undefined,id);if(['comet','drillblade','cutterflurry'].includes(id))assert.ok(q.contacts>=3,id);if(id==='finalcutter')assert.equal(q.waves,1);}
 engine.reset();engine.press('KeyZ');engine.tick(.13);engine.press('KeyS');engine.tick(.09);engine.press('KeyD');engine.release('KeyZ');assert.equal(engine.get().art,'finalcutter');
 engine.reset();engine.start('cutterflurry');for(let i=0;i<28;i++)engine.tick(1/120);engine.press('KeyZ');engine.release('KeyZ');let followed=false;for(let i=0;i<240;i++){engine.tick(1/120);if(engine.get().art==='finalcutter')followed=true;}assert.ok(followed);assert.equal(engine.get().waves,1);
});
test('all 20 Hoshiken attacks actually damage an opponent in range',()=>{for(const n of Object.keys(A.MOVES)){const a=A.fighter(300,0,1,0),b=A.fighter(375,0,-1,1);a.star=100;assert.ok(A.startMove(a,n),n);const ev=[];for(let i=0;i<120;i++){A.tickFighter(b,1/120);A.stepAttack(a,b,1/120,ev);}assert.ok(b.hp<100,n);}});
