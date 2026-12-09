'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const i=s.indexOf(' function ft39Layout('),j=s.indexOf(' function ft39UI(',i),helpers=new Function(s.slice(i,j)+';return {ft39Layout,ft39Lines}')();
test('pickup stacks stay on screen, do not cover their own adjacent rows',()=>{
 for(const x of [55,90,480,870,905])for(const y of [155,180,230,335,490,520])for(const air of [0,40,100])for(let icons=0;icons<=5;icons++)for(let lines=0;lines<=3;lines++)for(let parts=0;parts<=12;parts++){
  const u=helpers.ft39Layout(x,y,air,icons,lines,parts);
  assert.ok(u.x>=20&&u.x<=940);if(icons){assert.ok(u.iconY-19>=148&&u.iconY+19<=502);assert.ok(u.x-(icons-1)*15-19>=0&&u.x+(icons-1)*15+19<=960);}
  if(lines)assert.ok(u.labelY-(lines-1)*19-22>=148&&u.labelY<=502);
  if(parts)assert.ok(u.partY-(Math.ceil(parts/6)-1)*20-10>=148&&u.partY+10<=502);
 }
});
test('8th and later combo restored, special item labels expire, no central sound-linked visuals',()=>{
 const a={pickCombo:{count:7,until:3,lines:[{text:'ATK 7',col:'#fff',until:2}]},pickup39:[]};
 assert.equal(helpers.ft39Lines(a,1)[0].text,'ATK 7');a.pickCombo.count=8;assert.equal(helpers.ft39Lines(a,1)[0].text,'8 COMBO!');a.pickCombo.count=20;assert.equal(helpers.ft39Lines(a,1)[0].text,'20 COMBO!');a.pickup39=[{text:'生命の結晶',until:1.4}];assert.equal(helpers.ft39Lines(a,1).length,2);assert.equal(helpers.ft39Lines(a,3).length,0);
 assert.ok(!s.includes('ft06PickDraw=function(){};'));assert.ok(s.includes('ft39ItemAcquired(a,q);ft07Sound(a,q)'));assert.ok(s.includes('const FT07_SPIN=.48;'));assert.ok(s.includes("'ft07Fx','pickup39','buffs'"));assert.ok(!s.includes("OfflineJuice?.game(cv,name,'star')"));
});
