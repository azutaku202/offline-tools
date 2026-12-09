/* Run with node menu-motion420.test.cjs. Pure choreography policy tests. */
function run(source){
 const m={exports:{}};new Function('module',source)(m);const P=m.exports;
 const assert=(v,msg)=>{if(!v)throw Error(msg)};const names=[];
 const test=(n,fn)=>{fn();names.push(n)};
 test('rich allowed',()=>assert(P.modePolicy(),'rich'));
 test('calm denied',()=>assert(!P.modePolicy({mode:'calm'}),'calm'));
 test('off denied',()=>assert(!P.modePolicy({mode:'off'}),'off'));
 test('hidden denied',()=>assert(!P.modePolicy({hidden:true}),'hidden'));
 test('emergency denied',()=>assert(!P.modePolicy({urgent:true}),'urgent'));
 test('skip denied',()=>assert(!P.modePolicy({skip:true}),'skip'));
 test('stagger count capped',()=>assert(P.sequence(100).length===18,'count'));
 test('stagger bounded',()=>assert(P.sequence(18).every(x=>x<=240),'cap'));
 test('stagger order',()=>{const a=P.sequence(8,31,245);assert(a[0]===0&&a[1]===31&&a[7]===217,'order')});
 test('empty stagger',()=>assert(P.sequence(0).length===0,'empty'));
 test('route types',()=>assert(P.routePlan('home','tools')==='open'&&P.routePlan('tools','home')==='return'&&P.routePlan('tools','games')==='switch'&&P.routePlan('home','home')==='none','routes'));
 test('visible geometry',()=>{const r=P.geometry({left:20,top:30,width:100,height:50},320,640);assert(r.x===20&&r.y===30&&r.width===100&&r.height===50,'rect')});
 test('invalid geometry denied',()=>assert(!P.geometry({left:NaN,top:0,width:12,height:12},320,640)&&!P.geometry({left:0,top:0,width:0,height:12},320,640),'invalid'));
 test('offscreen geometry denied',()=>assert(!P.geometry({left:330,top:0,width:50,height:50},320,640)&&!P.geometry({left:0,top:-100,width:50,height:20},320,640),'offscreen'));
 test('geometry bounded',()=>{const r=P.geometry({left:-20,top:-20,width:400,height:800},320,640);assert(r.x===0&&r.y===0&&r.width===320&&r.height===640,'bounds')});
 return {count:names.length,names}
}
if(typeof module!=='undefined'){module.exports={run};if(require.main===module)console.log(run(require('fs').readFileSync(require('path').join(__dirname,'menu-motion420.js'),'utf8')))}
