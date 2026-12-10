const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
const s=html.slice(html.indexOf('function sc456Geometry('),html.indexOf('let sc456Layer='));
const {sc456Geometry,sc456Clock,sc456Route}=new Function(s+';return {sc456Geometry,sc456Clock,sc456Route};')();
for(const [cw,ch,rw,rh] of [[320,187,320,568],[390,228,390,844],[430,251,430,932],[520,303,844,390],[680,397,932,430],[768,448,1024,768],[240,140,568,320]]){
 const g=sc456Geometry(cw,ch,rw/2,rh/2,rw,rh,true);
 assert.ok(g);assert.ok(g.x>=0&&g.y>=0&&g.x+g.w<=rw+1e-6&&g.bottom<=rh+1e-6);assert.ok(g.head>=65&&g.event>=62);assert.ok(g.w<=cw+1e-6&&g.h<=ch+1e-6);
}
assert.equal(sc456Geometry(960,560,480,280,960,560,true),null);
assert.equal(sc456Geometry(0,0,0,0,390,844,true),null);
assert.equal(sc456Geometry(390,390,195,400,390,844,true).h,227.5);
assert.equal(sc456Clock(61.1),'1:02');assert.equal(sc456Clock(-1),'0:00');
assert.equal(sc456Route({zone:1},{zone:1,area:true},'地区A',{here:true}),'開催地区に到着：地区A');
assert.equal(sc456Route({zone:1},{zone:2,label:'星貨物'},'地区B',{arrow:'→',d:115}),'→ 120 pt　星貨物 / 地区B');
assert.ok(sc456Route({death:true},null,'',null).includes('復活'));
console.log('STAR CORE native HUD: 7 viewport cases and 7 other checks passed');
