'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),motion=read('motion-effects.js'),juice=read('motion-juice.js'),games=read('games.html'),star=read('game.html');
const i=motion.indexOf('function fxIntersection38('),j=motion.indexOf('function canvasRect38(',i);
const {fxIntersection38,fxLabelPosition38,fxClipInsets38}=new Function(motion.slice(i,j)+';return {fxIntersection38,fxLabelPosition38,fxClipInsets38}')();
test('clip bounds and label placement for portrait, landscape and desktop',()=>{
 const rect=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 for(const [w,h] of [[320,568],[390,844],[844,390],[1366,768]])for(const b of [rect(-50,-20,w-10,h-15),rect(10,30,w-20,h-30),rect(0,0,w,h)]){const r=fxIntersection38(b,rect(0,0,w,h));assert.ok(r);assert.ok(fxClipInsets38(r,w,h).every(n=>n>=0));for(const x of [-400,0,w/2,w,w+500])for(const y of [-500,0,h/2,h,h+500]){const p=fxLabelPosition38(r,x,y,Math.min(180,r.width*.8),36);assert.ok(p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom);}}
 assert.equal(fxIntersection38(rect(-100,-100,-10,-10),rect(0,0,320,568)),null);
});
test('generic centre effects removed; real positional effects clipped and synced',()=>{
 assert.ok(juice.includes('function game(stage,k,id){return false;}'));
 assert.ok(!star.includes("OfflineJuice?.game(cv,name,'star')"));
 assert.ok(motion.includes('ctx.rect(b.left,b.top,b.width,b.height);ctx.clip()'));
 assert.ok(games.includes('scope38:canvas')&&games.includes('fxMount45(node,target)'));
 assert.ok(star.includes("if(ft&&state==='play'){g.beginPath();g.rect(0,148,W,382);g.clip();}"));
 assert.ok(star.includes('function ft38World(f)')&&star.includes('q.fx38=(ft.fx38||[])'));
});
