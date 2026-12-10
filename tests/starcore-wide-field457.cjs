const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
const camera=new Function('const FT433_W=830,FT433_H=352,FT433_L=65,FT433_T=158;const ft458Grid=()=>3,ft458Metric=()=>1;'+extract('function ft433World(','function ft433CrossPoint(')+';return {ft433World,ft433View,ft433Origin,ft433Visible,ft457Project};')();
const layout=new Function(extract('function sc457Layout(','let sc456Layer=')+';return sc457Layout;')();
for(const [w,h,l,r,t,b] of [[390,844,6,6,48,170],[320,568,6,6,48,135],[430,932,6,6,48,190],[844,390,122,112,10,10],[932,430,140,120,10,10],[568,320,94,90,5,5],[1024,768,148,132,10,10]]){
 const q=layout(w,h,l,r,t,b);assert.ok(q, w+'x'+h);assert.ok(q.hudY>=t-1e-6);assert.ok(q.eventY+q.event<=h-b+1e-6);assert.ok(q.x>=l-1e-6&&q.x+q.w<=w-r+1e-6);assert.ok(q.eventY>=q.y+q.h);assert.ok(q.hudY+q.head<=q.y);assert.ok(Math.abs(q.h/q.w-382/960)<1e-8);
}
assert.equal(layout(180,220,0,0,0,0),null);
const center={x:480,y:334};const v=camera.ft433View(4,center);assert.ok(v.width>1100&&v.height>440);assert.ok(v.width*v.height/(960*382)>1.35);
const projected=camera.ft457Project(4,center,v);assert.ok(Math.abs(projected.x-480)<1e-7&&Math.abs(projected.y-339)<1e-7);
for(let z=0;z<9;z++)for(const p of [{x:65,y:158},{x:895,y:510},center]){
 const v=camera.ft433View(z,p),q=camera.ft457Project(z,p,v);assert.ok(v.x>=0&&v.y>=0&&v.x+v.width<=2490+1e-8&&v.y+v.height<=1056+1e-8);assert.ok(q.x>=-1e-8&&q.x<=960+1e-8&&q.y>=148-1e-8&&q.y<=530+1e-8);assert.ok(camera.ft433Visible(v).includes(z));
}
const a={x:895,y:334},b={x:65,y:334};assert.deepEqual(camera.ft433View(4,a),camera.ft433View(5,b));assert.deepEqual(camera.ft457Project(4,a,camera.ft433View(4,a)),camera.ft457Project(5,b,camera.ft433View(5,b)));
console.log('STAR CORE wide field: 7 viewport cases and 27 world edge/camera cases passed');
