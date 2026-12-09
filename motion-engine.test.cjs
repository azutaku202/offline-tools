/* Run: node motion-engine.test.cjs (no dependencies). */
function run(source){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const handlers={},media={matches:false,addEventListener(k,f){handlers['media:'+k]=f}},storage=new Map();
 let emergency=false;const doc={hidden:false,documentElement:{dataset:{}},body:{},querySelector(){return emergency?{}:null},getElementById(){return null},addEventListener(k,f){handlers[k]=f}};
 const env={document:doc,matchMedia:()=>media,localStorage:{getItem:k=>storage.get(k)||null},addEventListener(k,f){handlers[k]=f},MutationObserver:class{constructor(f){handlers.mutation=f}observe(){}}};
 new Function('window','module',source)(env,undefined);
 const m=env.OfflineMotion;let count=0;
 function test(name,fn){fn();count++;return name}
 const names=[];
 function element(){return {isConnected:true,blocked:false,animations:[],closest(){return this.blocked?{}:null},animate(frames,options){const events={};const a={frames,options,canceled:false,addEventListener(k,f){events[k]=f},cancel(){this.canceled=true;events.cancel?.()},finish(){events.finish?.()}};this.animations.push(a);return a}}}
 names.push(test('all presets distinct',()=>assert(m.presets.length===42&&new Set(m.presets).size===42,'preset count')));
 names.push(test('uninstalled disabled',()=>assert(m.currentMode()==='off','mode')));
 m.install(doc);
 names.push(test('default rich',()=>assert(m.currentMode()==='rich','mode')));
 names.push(test('all presets return an animation',()=>{for(const p of m.presets){const e=element(),a=m.play(e,p);assert(a&&a.options.duration>0&&a.frames.length>=2,p);a.finish()}}));
 names.push(test('reject unknown preset',()=>assert(m.play(element(),'unknown')===null,'unknown')));
 names.push(test('repeat cancels previous',()=>{const e=element(),a=m.play(e,'press');m.play(e,'press');assert(a.canceled,'repeat');m.cancelAll()}));
 names.push(test('reject disconnected or excluded',()=>{const a=element(),b=element();a.isConnected=false;b.blocked=true;assert(!m.play(a,'press')&&!m.play(b,'press'),'excluded')}));
 names.push(test('duration and delay bounded',()=>{const a=m.play(element(),'deal',{duration:9999,delay:9999});assert(a.options.duration===2500&&a.options.delay===180,'bounds');a.finish()}));
 names.push(test('stagger maximum 12',()=>{const a=m.stagger(Array.from({length:30},element));assert(a.length===12,'stagger');m.cancelAll()}));
 names.push(test('concurrent maximum 24',()=>{const a=Array.from({length:30},()=>m.play(element(),'press')).filter(Boolean);assert(a.length===24,'cap');m.cancelAll()}));
 names.push(test('finished animation releases capacity',()=>{for(let i=0;i<50;i++){const a=m.play(element(),'press');assert(a,'capacity');a.finish()}}));
 names.push(test('calm avoids decorative motion',()=>{doc.documentElement.dataset.ui41Motion='calm';assert(!m.play(element(),'press'),'calm press');const a=m.play(element(),'deal');assert(a&&a.options.duration<=120&&a.options.delay===0,'calm deal');a.finish();delete doc.documentElement.dataset.ui41Motion}));
 names.push(test('saved motion off',()=>{storage.set('offline19-options','{"motion":"off"}');assert(m.currentMode()==='off'&&!m.play(element(),'deal'),'saved');storage.clear()}));
 names.push(test('low power calm',()=>{storage.set('offline19-power','low');assert(m.currentMode()==='calm','power');storage.clear()}));
 names.push(test('OS reduced motion cancels',()=>{const a=m.play(element(),'press');media.matches=true;handlers['media:change']();assert(a.canceled&&!m.play(element(),'deal'),'OS');media.matches=false;handlers['media:change']()}));
 names.push(test('game motion off',()=>{doc.documentElement.dataset.gameMotion46='off';assert(!m.play(element(),'press'),'game');delete doc.documentElement.dataset.gameMotion46}));
 names.push(test('emergency cancels',()=>{const a=m.play(element(),'press');emergency=true;handlers.mutation();assert(a.canceled&&!m.play(element(),'deal'),'emergency');emergency=false;handlers.mutation()}));
 names.push(test('hidden cancels',()=>{const a=m.play(element(),'press');doc.hidden=true;handlers.visibilitychange();assert(a.canceled&&!m.play(element(),'deal'),'hidden');doc.hidden=false;handlers.visibilitychange()}));
 names.push(test('pagehide cancels',()=>{const a=m.play(element(),'press');handlers.pagehide();assert(a.canceled,'pagehide')}));
 return {count,names};
}
if(typeof module!=='undefined'&&module.exports){module.exports=run;if(require.main===module)console.log(run(require('node:fs').readFileSync(require('node:path').join(__dirname,'motion-engine.js'),'utf8')))}
