// Run: node --test tests/arcade418-model.test.cjs
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','arcade418.js'),'utf8'),sandbox);
const {pinballModel,breakoutModel,bomberModel}=sandbox.window.OfflineArcade418;
function tick(m,n){for(let i=0;i<n;i++){m.step(1/180);m.events.length=0}}
test('pinball: minimum launch exits lane in both gravity settings',()=>{for(const table of ['normal','fast']){const m=pinballModel({table});m.launch();tick(m,240);assert.ok(!m.balls[0]?.lane)}});
test('pinball: save cannot be repeated indefinitely',()=>{const m=pinballModel();m.launch();function drain(){m.balls=[{x:180,y:610,vx:0,vy:100,r:7,cool:0}];tick(m,1)}drain();assert.equal(m.stock,3);assert.ok(m.saveUsed);m.launch();assert.equal(m.save,0);drain();assert.equal(m.stock,2);m.launch();assert.equal(m.save,8)});
test('breakout: brick contact, multiball, stage completion',()=>{const m=breakoutModel();m.launch();const r=m.bricks[0];m.balls=[{x:r.x+r.w/2,y:r.y+r.h+5.5,vx:0,vy:-300,r:6}];tick(m,1);assert.equal(r.hp,0);m.grant('multi');assert.equal(m.balls.length,3);m.bricks.forEach(b=>b.hp=0);tick(m,1);assert.equal(m.level,2);assert.ok(m.ready)});
test('bomber: bomb limit, leaving and blocking re-entry',()=>{const m=bomberModel(),p=m.players[0];assert.ok(m.place());assert.ok(!m.place());assert.ok(m.move(p,1,0));p.move=1;assert.ok(!m.move(p,-1,0))});
test('bomber: CPU simulations remain in bounds',()=>{for(const difficulty of ['easy','normal','hard']){const m=bomberModel({difficulty});tick(m,180*20);assert.ok(m.players.every(p=>Number.isFinite(p.px)&&p.x>=0&&p.x<m.C&&p.y>=0&&p.y<m.R))}});
test('paused games do not advance simulation',()=>{for(const fn of [pinballModel,breakoutModel,bomberModel]){const m=fn();m.paused=true;tick(m,180);assert.equal(m.time,0)}});
