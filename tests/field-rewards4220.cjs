'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const i=s.indexOf(' const FT42_RAIN='),j=s.indexOf(' const ft42EventBase=',i),api=new Function(s.slice(i,j)+';return {ft42BoxType,ft42DropCount,ft42DropPoints,ft42MobLoot,ft42RainStep,ft42Land,ft42BossReady}')();
test('earned payouts, box mix, ordinary supply and backlog',()=>{
 assert.equal(api.ft42DropCount('wood'),3);assert.equal(api.ft42DropCount('rare'),8);assert.equal(api.ft42DropCount('red'),0);
 for(const seeded of [true,false]){const n={};for(let i=0;i<10000;i++){const k=api.ft42BoxType((i+.5)/10000,seeded);n[k]=(n[k]||0)+1;}assert.equal(n.fake,200);assert.ok(n.wood>=4800);}
 assert.deepEqual([{}, {ftElite:true},{ftBounty:true},{ft29Guardian:true},{ftGold:true},{type:'boss'}].map(e=>api.ft42MobLoot(e).count),[2,6,8,10,12,20]);assert.ok(api.ft42MobLoot({type:'boss'}).crates);
 for(const x of [80,480,880])for(const y of [175,335,490])for(const n of [2,3,6,8,10,12,20]){const a=api.ft42DropPoints({x,y},n);assert.equal(a.length,n);assert.ok(a.every(q=>q.x>=79&&q.x<=881&&q.y>=174&&q.y<=497));assert.equal(new Set(a.map(q=>q.x+':'+q.y)).size,n);}
 const a=s.indexOf('function ft06Push('),b=s.indexOf('function ft06Fill(',a),push=new Function('const ft={phase:"field"},FT06_CAP={items:24,boxes:12,pads:6};'+s.slice(a,b)+';return ft06Push')();
 const z={items:Array.from({length:24},()=>({kind:'hp'})),itemsPending:Array.from({length:32},()=>({kind:'hp'}))};for(let k=0;k<8;k++)push(z,'items',{kind:'hp',boxReward42:true});for(let k=0;k<20;k++)push(z,'items',{kind:'hp',mobReward42:true});assert.equal(z.items.length,24);assert.equal(z.itemsPending.length,60);
 assert.ok(s.includes('!extra.scatter&&!extra.boxReward42&&!extra.mobReward42&&!ft31Transfer&&!ft31Supply()'));assert.ok(s.includes('Math.floor(ft.supply31/3)-Math.floor(before/3)'));
});
test('bounded rare rain distributes six crates until deadline without removing normal or legendary boxes',()=>{
 let id=0,seed=19,rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const z={id:4,obs:[{x:480,y:335,r:38}],boxes:[{id:-1,x:120,y:220,type:'wood',loot:{sword:'drag'}},{id:-2,x:320,y:430,type:'wood'}]},f={phase:'field',event:3,eventCount:1,eventTime:32,elapsed:0,zones:Array(9).fill(null),rain42:{zone:4,serial:1,end:32,next:0,landed:0,falling:[]}};f.zones[4]=z;
 let total=0,last=0;for(let k=0;k<=1921;k++){f.elapsed=k/60;f.eventTime=Math.max(0,32-f.elapsed);api.ft42RainStep(f,rng,()=>++id,()=>{total++;last=f.elapsed});assert.ok(z.boxes.length<=12);assert.ok(z.boxes.some(q=>q.id===-1)&&z.boxes.some(q=>q.id===-2));z.boxes=z.boxes.filter(q=>q.id<0);}
 assert.equal(total,6);assert.ok(last>29,last);assert.equal(f.rain42,null);
 const old=total;api.ft42RainStep(f,rng,()=>++id,()=>{total++});assert.equal(total,old);
});
test('full room never overflows; optional boss limited to eligible field period',()=>{
 const z={id:4,obs:[],boxes:Array.from({length:12},(_,i)=>({id:-1-i,type:'rare',x:120+(i%6)*100,y:220+Math.floor(i/6)*100}))};
 let id=0;const f={phase:'field',event:3,eventCount:1,eventTime:32,elapsed:0,zones:Array(9).fill(null),rain42:{zone:4,serial:1,end:32,next:0,landed:0,falling:[]}};f.zones[4]=z;
 for(let k=0;k<1920;k++){f.elapsed=k/60;f.eventTime=32-f.elapsed;api.ft42RainStep(f,()=>.5,()=>++id);assert.equal(z.boxes.length,12);assert.equal(f.rain42.falling.length,0);}assert.equal(id,0);
 const ready={phase:'field',elapsed:75,time:45,eventTime:0};assert.ok(api.ft42BossReady(ready));for(const patch of [{elapsed:74},{time:44},{phase:'final'},{eventTime:1},{boss42Spawned:true},{intro:true}])assert.ok(!api.ft42BossReady({...ready,...patch}));
});
