// Regression test for STAR CORE frame recovery; execute with node.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../game.html'),'utf8');
const source=html.slice(html.indexOf('let frameFault453='),html.indexOf('// Stage identifiers and existing gameplay cue timing only'));
assert.ok(source.includes('finally{requestAnimationFrame(frame);}'));
let scheduled=0,updates=0,draws=0,reset=0,failDraw=0,failUpdate=false,lost=false;
const target={canvas:{width:960},isContextLost:()=>lost,setTransform(){},reset(){reset++}};
function el(){return {children:[],style:{},setAttribute(){},addEventListener(){},append(...x){this.children.push(...x);this.firstElementChild=this.children[0]},remove(){},hidden:false};}
const ctx={last:0,lastDraw:-99,accum:0,SIM:1/60,document:{hidden:false,createElement:el},root:el(),util:{classList:{contains:()=>false}},ftGuest:null,g:target,state:'play',stop:0,queuedTouch:null,p:{},ft433WorldPass:false,performance:{now:()=>0},safeMusicTick(){},releaseChargeVoice(){},syncTouchUi(){},updateChargeSound(){},update(){updates++;if(failUpdate)throw Error('update')},fx(){},visualUpdate(){},updateScrollCamera(){},draw(){draws++;if(failDraw>0){failDraw--;throw Error('draw')}},requestAnimationFrame(){scheduled++},console:{error(){},warn(){}},location:{reload(){}}};
vm.createContext(ctx);vm.runInContext(source+';globalThis.status=()=>({blocked:frameBlocked453,drawFailures:drawFailures453,fault:frameFault453});',ctx);
const frame=n=>vm.runInContext('frame('+n+')',ctx);
failDraw=1;frame(17);assert.equal(scheduled,1);assert.equal(reset,1);assert.equal(ctx.status().blocked,false);
frame(34);assert.equal(scheduled,2);assert.equal(ctx.status().drawFailures,0);assert.equal(ctx.status().fault,null);
lost=true;const before=updates;frame(51);frame(800);assert.equal(updates,before);assert.equal(ctx.status().fault.kind,'context');lost=false;frame(817);assert.equal(ctx.status().fault,null);
failDraw=3;frame(850);frame(867);frame(884);assert.equal(ctx.status().blocked,true);const oldDraws=draws;frame(901);assert.equal(draws,oldDraws);assert.equal(scheduled,9);
vm.runInContext('frameBlocked453=false;drawFailures453=0;clearFrameFault453();',ctx);failUpdate=true;frame(935);assert.equal(ctx.status().blocked,true);assert.equal(ctx.status().fault.kind,'simulation');assert.equal(scheduled,10);
console.log('STAR CORE frame recovery: passed');
