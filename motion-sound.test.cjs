/* Run with node motion-sound.test.cjs. Fake Web Audio nodes; no hardware needed. */
function run(source){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const values=new Map(),env={localStorage:{getItem:k=>values.get(k)??null},document:{hidden:false}};
 const module={exports:{}};new Function('window','module',source)(env,module);const S=module.exports;
 function fake(){
  const nodes=[],params=[],makeParam=()=>({value:0,setValueAtTime(v,t){assert(Number.isFinite(v)&&Number.isFinite(t),'finite param');params.push(v)},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(t),'positive ramp');params.push(v)}});
  function node(){const n={connect(){},disconnect(){this.disconnected=true},start(t){assert(Number.isFinite(t),'start');this.started=true},stop(t){this.stopped=true},frequency:makeParam(),gain:makeParam(),Q:{value:0}};nodes.push(n);return n}
  const c={state:'running',currentTime:1,sampleRate:8000,createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,createBuffer(ch,n){const a=new Float32Array(n);return {getChannelData(){return a}}}};
  return {c,nodes,params,dest:{}}
 }
 const names=[];function test(name,fn){fn();names.push(name)}
 test('112 distinct names',()=>assert(S.keys.length===112&&new Set(S.keys).size===112,'count'));
 test('all recipes valid',()=>{for(const k of S.keys){const a=S.recipe(k);assert(a.length>0&&a.length<=10,k);for(const [w,f0,f1,d,len,v] of a)assert(['sine','triangle','square','sawtooth','noise'].includes(w)&&f0>0&&f1>0&&d>=0&&len>0&&v>0&&v<=.25,k)}});
 test('all 112 sounds schedule',()=>{for(const k of S.keys){const {c,dest,nodes}=fake();assert(S.render(c,dest,k),k);assert(nodes.some(n=>n.started),k);S.stop(c);assert(nodes.filter(n=>n.started).every(n=>n.stopped),k)}});
 test('unknown sound rejected',()=>{const {c,dest}=fake();assert(!S.render(c,dest,'not-defined'),'unknown')});
 test('muted and zero volume rejected',()=>{const {c,dest}=fake();assert(!S.render(c,dest,'tap',{enabled:false})&&!S.render(c,dest,'tap',{volume:0}),'mute')});
 test('background blocks sound',()=>{const {c,dest}=fake();env.document.hidden=true;assert(!S.render(c,dest,'tap'),'hidden');env.document.hidden=false});
 test('suspended audio blocked',()=>{const {c,dest}=fake();c.state='suspended';assert(!S.render(c,dest,'tap'),'suspended')});
 test('repeat rate limited',()=>{const {c,dest}=fake();assert(S.render(c,dest,'tap')&&!S.render(c,dest,'tap'),'repeat');c.currentTime+=.1;assert(S.render(c,dest,'tap'),'after cooldown')});
 test('cap on concurrent voices',()=>{const {c,dest,nodes}=fake();for(let i=0;i<100;i++){c.currentTime+=.1;S.render(c,dest,'legend')}assert(nodes.filter(n=>n.started).length<=36,'cap')});
 test('stop clears voices and cooldown',()=>{const {c,dest,nodes}=fake();assert(S.render(c,dest,'legend'),'start');S.stop(c);assert(nodes.every(n=>n.disconnected),'cleanup');assert(S.render(c,dest,'legend'),'restart')});
 test('finished sound releases voice capacity',()=>{const {c,dest,nodes}=fake();for(let i=0;i<20;i++){c.currentTime+=1;assert(S.render(c,dest,'legend'),'voice leak');for(const n of nodes)n.onended?.()}});
 test('volume clamps and preserves zero',()=>assert(S.normalize(-1)===0&&S.normalize(5)===1&&S.normalize(0)===0&&S.normalize('bad')===.75,'volume'));
 test('home saved settings',()=>assert(S.settings('index.html',{sound:false,volume:20}).enabled===false&&S.settings('index.html',{sound:true,volume:20}).volume===.2,'home'));
 test('arcade mute and volume',()=>{values.set('offline-game-se','no');values.set('offline-game-se-volume','25');const s=S.settings('games.html');assert(!s.enabled&&s.volume===.25,'arcade');values.clear()});
 test('STAR CORE mute and volume',()=>{values.set('starcore-sfx-muted','1');values.set('starcore-sfx-volume','0.35');const s=S.settings('game.html');assert(!s.enabled&&s.volume===.35,'star');values.clear()});
 return {count:names.length,names};
}
if(typeof module!=='undefined'&&module.exports){module.exports=run;if(require.main===module)console.log(run(require('node:fs').readFileSync(require('node:path').join(__dirname,'motion-sound.js'),'utf8')))}
