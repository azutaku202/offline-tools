/* STAR CORE protagonist Rio: directional Canvas rig and original palettes. */
(()=>{'use strict';const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function ellipse(g,x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);g.fill()}function line(g,x1,y1,x2,y2,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function poly(g,a,c,stroke,w=1){g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(c){g.fillStyle=c;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
function roundStroke(g,points,c,width){g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=c;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore()}
function metal(g,x,y,r,c1,c2,c3){let gr=g.createRadialGradient(x-r*.32,y-r*.36,1,x,y,r*1.1);gr.addColorStop(0,c1);gr.addColorStop(.42,c2);gr.addColorStop(1,c3);return gr}
function arcStroke(g,x,y,r,a,b,c,width){g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
const skins=[
 {name:'アクア',light:'#edffff',mid:'#8bdfed',dark:'#3d69af',armor:'#426b9e',feet:'#79acd5',scarf:'#c45b50',trim:'#ffc39a',ui:'#a6efff'},
 {name:'クリムゾン',light:'#fff5e9',mid:'#f48b89',dark:'#923c52',armor:'#963f54',feet:'#d67a72',scarf:'#f5bd59',trim:'#fff2ba',ui:'#ff9c94'},
 {name:'ライム',light:'#f3ffe4',mid:'#a9df75',dark:'#3f794a',armor:'#42784c',feet:'#79ba69',scarf:'#e6c358',trim:'#ffef9e',ui:'#bcf18d'},
 {name:'アメジスト',light:'#fdf1ff',mid:'#c8a4f6',dark:'#674595',armor:'#75549a',feet:'#a987da',scarf:'#6fc6cf',trim:'#c5ffff',ui:'#e2c0ff'}
];
function draw(g,p,v,t,visualTime,effectsLevel,weakWeaponPose,sword){
const {yaw,fx,fy,m,run,gait,q,sw,progress,hit,land,dash,burstQ,spin,sx,sy,z,lean,ox,oy,scale}=v;
const skin=p.ftPalette,critical=p.ftCritical,redFlash=critical&&Math.sin(visualTime*12)>0;
const pt=(side,fwd,h=0)=>[fy*side+fx*fwd,(-fx*side+fy*fwd)*.57-h];
const far=(side,fwd)=>-fx*side+fy*fwd;
g.save();g.translate(p.x,p.y);g.scale(scale,scale);
ellipse(g,0,3,Math.max(12,27+q*4+land*3-(p.jumpZ||0)*.08),Math.max(3,9-(z-25)*.13-(p.jumpZ||0)*.04),'#060c1ba0');g.translate(0,-(p.jumpZ||0)/scale);if(p.jumpStrike&&p.jumpZ>0){g.translate(0,-24);g.rotate((p.airFlipDir||1)*TAU*(p.airFlip||0));g.translate(0,24);}if(p.fallT>0){g.globalAlpha*=clamp(p.fallT/.36,0,1);}
let feet=[-1,1].map(i=>{let ph=gait+(i===1?Math.PI:0),stride=Math.cos(ph)*m*(11+run*4),lift=Math.max(0,Math.sin(ph))*m*(7+run*3),side=i*(11+q*4+land*3),fwd=stride+3;
if(q){fwd=2;lift=0;}if(p.jumpZ>0){fwd=i*6;lift=6+Math.min(9,p.jumpZ*.08);}if(dash){fwd=-13-i*6;lift=6+(i===1?3:0);}if(spin){fwd=4+Math.cos(ph)*6;lift=3+Math.abs(Math.sin(ph))*5;}if(hit){fwd=-4+i*5;lift=5+i*2;}
if(v.fightKick&&i===1){const k=clamp(v.fightKick,0,1);fwd+=38*k;lift+=(v.fightLow?5:27)*k;}
let a=pt(side,fwd,lift),b=pt(side*.78,0,z-14);return {a,b,depth:far(side,fwd),lift,side};}).sort((a,b)=>a.depth-b.depth);
for(let f of feet){let [x,y]=f.a;roundStroke(g,[f.b,[(f.b[0]+x)*.5,(f.b[1]+y)*.5],f.a],'#30476d',8);g.save();g.translate(x,y);g.rotate(Math.atan2(fy*.42,fx||.00001));ellipse(g,1,0,11,6.8,metal(g,1,0,12,skin?.light||'#d2f9ff',skin?.feet||'#79acd5',skin?.dark||'#304e83'));ellipse(g,4,-2,5.7,2.2,'#bcecf8');line(g,-6,4,7,4,'#273e6b',1.5);g.restore();}
g.translate(ox,-z+oy);g.rotate(lean);g.scale(sx,sy);
let scarfYaw=spin?yaw:(p.anim.scarfYaw??yaw),tx=-Math.cos(scarfYaw),ty=-Math.sin(scarfYaw)*.62,len=29+m*17+dash*23+(spin?19:0),phase=t*(dash?26:spin?22:9),nx=-ty,ny=tx;
function scarf(){let points=[[tx*9,3+ty*7],[tx*20+nx*Math.sin(phase)*2,3+ty*20+ny*Math.sin(phase)*2],[tx*len+nx*Math.sin(phase-1.2)*6,4+ty*len+ny*Math.sin(phase-1.2)*6],[tx*(len+8)+nx*Math.sin(phase-2)*8,6+ty*(len+8)+ny*Math.sin(phase-2)*8]];
let top=points.map(([x,y],i)=>[x+nx*(5-i*.8),y-4+ny*(5-i*.8)]),bot=points.map(([x,y],i)=>[x-nx*(6-i),y+5-ny*(6-i)]).reverse();poly(g,[...top,...bot],skin?.scarf||'#c45b50',skin?.trim||'#ffc39a',1.2);roundStroke(g,top.map(([x,y])=>[x,y+2]),'#ffb482',2);line(g,...points[1],...points[2],'#e27e65',1.4);}
if(ty<0)scarf();
let armAngle=yaw-.34,handSide=17,handFwd=7,handH=1,bladeScale=.85,charged=p.ready;
if(q){armAngle=yaw-2.15-q*.40;handSide=13-q*5;handFwd=-5-q*8;handH=9+q*10;bladeScale=.95+q*.14;}
else if(sw&&p.cutStyle&&!p.dodgeSlashTime){let pose=weakWeaponPose(p.cutStyle,progress,yaw);armAngle=pose.angle;handSide=pose.side;handFwd=pose.forward;handH=pose.height;bladeScale=pose.scale;charged=false;}
else if(sw){let ease=1-Math.pow(1-clamp(progress/(p.anim.swingHeavy?.57:.70),0,1),3),sign=p.anim.swingSign||1;armAngle=(p.anim.attackYaw??yaw)+sign*(-1.95+3.9*ease);handSide=13+Math.cos(ease*Math.PI)*5;handFwd=10+Math.sin(ease*Math.PI)*13;handH=7+Math.sin(ease*Math.PI)*5;bladeScale=p.anim.swingHeavy?1.20:1;charged=!!p.anim.swingHeavy;if(progress>.72){let k=clamp((progress-.72)/.28,0,1);armAngle+=angleDelta(armAngle,yaw-.34)*k;handFwd*=1-k*.55;handH*=1-k*.7;}}
if(dash){armAngle=yaw+Math.PI-.19;handFwd=-16;handSide=13;handH=0;}
if(spin){armAngle=p.spinAngle;handSide=4;handFwd=26;handH=3;bladeScale=1.26;charged=true;}
if(hit){armAngle=yaw+.95;handFwd=-2;handSide=22;handH=3;}
if(p.jumpZ>0){armAngle=p.jumpStrike?Math.PI/2:yaw-.92;handSide=11;handFwd=p.jumpStrike?17:7;handH=p.jumpStrike?0:18;bladeScale=p.jumpStrike?1.18:1;charged=!!p.jumpStrike;}if(burstQ){armAngle=-Math.PI/2+(1-burstQ)*.2;handFwd=5;handSide=11;handH=17+Math.sin(Math.PI*burstQ)*8;charged=true;bladeScale=1.12;}
const arms=[{s:-1,forward:Math.sin(gait)*m*7-2,h:3+Math.cos(gait)*m*4,weapon:false},{s:1,forward:handFwd,h:handH,side:handSide,weapon:true}];
if(v.fightGuard){for(const a of arms){a.forward=14;a.h=v.guardLow?-11:15;a.side=a.s*12;}}
if(v.fightAttack){const k=clamp(v.fightAttack,0,1),hand=arms[v.fightCross?0:1];hand.forward=9+37*k;hand.h=(v.fightUpper?8+27*k:7);hand.side=hand.s*(14-6*k);const other=arms[v.fightCross?1:0];other.forward=7;other.h=10;other.side=other.s*15;}
const placing=v.place||0,fear=v.fear||0;if(placing>0){for(const a of arms){a.forward+=(9-a.forward)*placing;a.h+=(-18-a.h)*placing;a.side=(a.side??a.s*19)*(1-.44*placing);}}
if(fear>0){for(const a of arms){a.forward+=(8-a.forward)*fear;a.h+=(15-a.h)*fear;a.side=(a.side??a.s*19)*(1-.35*fear);}}if(v.ko){for(const a of arms){a.forward*=.25;a.h=-7;a.side=a.s*22;}}
function arm(a){let side=a.side??a.s*19,shoulder=pt(a.s*17,0,0),hand=pt(side,a.forward,a.h),elbow=[(shoulder[0]+hand[0])*.5+a.s*2,(shoulder[1]+hand[1])*.5+3];roundStroke(g,[shoulder,elbow,hand],'#304c77',9);roundStroke(g,[shoulder,elbow],'#79a6ca',4);ellipse(g,hand[0],hand[1],6.6,7,metal(g,hand[0],hand[1],7,skin?.light||'#f1ffff',skin?.mid||'#a2cfe5',skin?.dark||'#456d9f'));if(a.weapon&&sword)sword(hand[0],hand[1],armAngle,bladeScale,charged);}
for(let a of arms)if(far(a.side??a.s*19,a.forward)<0)arm(a);
let shell=metal(g,0,0,28,redFlash?'#ffe1e4':hit?'#fff7f4':skin?.light||'#f4ffff',redFlash?'#ed576d':hit?'#efb0b9':skin?.mid||'#a6e7ee',redFlash?'#811d43':hit?'#7e426e':skin?.dark||'#426db6');g.shadowColor=charged?'#ffcf75':'#86eaff';g.shadowBlur=effectsLevel?(charged?15:4):0;ellipse(g,0,0,26,25,shell);g.shadowBlur=0;arcStroke(g,0,0,24,Math.PI*1.04,Math.PI*1.65,'#e1faff',2);
g.save();g.beginPath();g.ellipse(0,0,25.2,24.2,0,0,TAU);g.clip();
let backVisibility=clamp((.37-fy)/.68,0,1),frontVisibility=clamp((fy+.42)/.52,0,1);
if(backVisibility>0){g.save();g.globalAlpha*=backVisibility;let cx=-fx*16,w=9+13*Math.max(0,-fy);poly(g,[[cx-w,-12],[cx,-18],[cx+w,-12],[cx+w,11],[cx,20],[cx-w,11]],skin?.armor||'#456b9e',skin?.mid||'#84bedf',1.3);poly(g,[[cx-w+3,-10],[cx,-14],[cx+w-3,-10],[cx+w-3,9],[cx,15],[cx-w+3,9]],metal(g,cx,0,w+8,skin?.light||'#c0f4fb',skin?.feet||'#709fce',skin?.dark||'#335480'));line(g,cx,-11,cx,14,'#d1f5fb',1.8);for(let i of [-1,1]){line(g,cx+i*3,1,cx+i*(w-3),-5,'#3d6596',2);line(g,cx+i*3,7,cx+i*(w-4),4,'#b8e9ed',1.5);}poly(g,[[cx,-9],[cx+5,-2],[cx,5],[cx-5,-2]],'#79dfe5','#e1ffff',1);g.restore();}
if(frontVisibility>0){g.save();g.globalAlpha*=frontVisibility;let cx=fx*16.2,cy=1+fy*3,rx=8.5+11.5*Math.max(0,fy);ellipse(g,cx,cy,rx,13.5,'#10253e');ellipse(g,cx,cy-4,rx*.87,7,'#203f5f');let blink=(Math.sin(t*1.42)>.994&&!hit&&!q)?.65:4.8;let sep=6.8*Math.max(.16,fy),eyes=Math.abs(fx)>.89&&fy<.38?[0]:[-1,1];for(let i of eyes){let ex=cx+i*sep+fx*2.4,ey=cy-1;if(v.ko){line(g,ex-3,ey-3,ex+3,ey+3,'#ffe0d8',2);line(g,ex+3,ey-3,ex-3,ey+3,'#ffe0d8',2);}else if(fear>.08){ellipse(g,ex,ey,2.8+fear*.6,4.8+fear*2.2,'#fff2b8');ellipse(g,ex,ey+1,1.2,2.3,'#5a3b42');}else if(critical&&!hit){roundStroke(g,[[ex-3,ey-3],[ex+2,ey],[ex-2,ey+2]],'#ffc6c8',2.4);line(g,ex-4,ey-6,ex+2,ey-4,'#ffc6c8',1.6);}else if(hit){roundStroke(g,[[ex-3,ey-3],[ex+2,ey],[ex-3,ey+3]],'#fff0eb',2);}else if(q){poly(g,[[ex-3.5,ey-3.5],[ex+3.5,ey-1.4],[ex+2.8,ey+3.5],[ex-2.8,ey+3.5]],p.ready?'#ffe9a5':'#a4f8ff');}else{ellipse(g,ex,ey,2.8,blink,skin?.eye||'#a0f9ff');if(blink>2)ellipse(g,ex-.6,ey-1.5,1,1.5,'#ecffff');}}if(critical){roundStroke(g,[[cx-5,cy+9],[cx,cy+6],[cx+5,cy+9]],'#ffb4b7',2);ellipse(g,cx+rx-2,cy-7,2,4,'#c4f9ff');}g.restore();}
g.restore();
let crest=fx*9,look=skin?.character;
if(!look||look.crest==='diamond')poly(g,[[crest-4,-23],[crest,-28],[crest+5,-23],[crest,-19]],'#ffdf9b','#fff6d0',1);
else if(look.crest==='star'){const pts=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?2.5:5.5;return [crest+Math.cos(a)*r,-23+Math.sin(a)*r]});poly(g,pts,'#ffdf9b','#fff6d0',.8)}
else if(look.crest==='moon'){ellipse(g,crest,-23,5.5,5.5,'#ffdf9b');ellipse(g,crest+2,-25,4.2,4.2,skin.dark)}
if(look){const col=skin.mid,edge=skin.dark;if(look.hair==='spike')poly(g,[[-14,-19],[-16,-33],[-5,-25],[1,-36],[8,-25],[16,-32],[15,-18]],col,edge,1);else if(look.hair==='long'){roundStroke(g,[[-16,-19],[-24,-9],[-26,5]],col,5);roundStroke(g,[[16,-19],[24,-9],[26,5]],col,5)}
if(look.accessory==='crown')poly(g,[[-12,-26],[-15,-39],[-5,-33],[0,-42],[5,-33],[15,-39],[12,-26]],'#e7be53','#8a6021',1.3);
else if(look.accessory==='headset'){arcStroke(g,0,-2,27,Math.PI,TAU,'#4f5365',4);ellipse(g,-25,0,4,7,'#d8e2ea');ellipse(g,25,0,4,7,'#d8e2ea')}
else if(look.accessory==='glasses'&&fy>0){const cx=fx*16,cy=fy*3+1;g.save();g.globalAlpha=.9;roundStroke(g,[[cx-14,cy-5],[cx+14,cy-5]],'#e4dcba',2);for(const dx of [-8,8]){g.strokeStyle='#e4dcba';g.lineWidth=1.8;g.strokeRect(cx+dx-5,cy-5,10,10)}g.restore()}}
if(ty>=0)scarf();
for(let a of arms)if(far(a.side??a.s*19,a.forward)>=0)arm(a);
if((p.inv>0||p.spinTime>0)&&hit<=0){g.save();g.globalAlpha=.25+.14*Math.sin(t*18);arcStroke(g,0,0,30,0,TAU,'#93faff',1.8);g.restore();}
g.restore();
}

window.StarCoreRig={draw,skins,angleDelta,ellipse,line,poly,roundStroke,metal,arcStroke};
})();
