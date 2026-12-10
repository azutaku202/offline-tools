'use strict';
// Regression guard for the installed protocol-1 updater. Keep the legacy path rule:
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const raw=read('version.json'),m=JSON.parse(raw),latest=JSON.parse(read('latest.json'));
const hashOk=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
function legacyValidate(m,v){
 assert.equal(m.version,v);
 assert.ok(Array.isArray(m.files)&&m.files.length>=5&&m.files.length<=500);
 assert.equal(new Set(m.files).size,m.files.length);
 for(const name of ['./','./index.html','./version.json','./sw.js'])assert.ok(m.files.includes(name),name);
 for(const f of m.files){if(f==='./'||f==='./version.json')continue;assert.match(f,/^\.\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/,'Legacy updater cannot fetch '+f);assert.ok(hashOk(m.sha256?.[f]),'Invalid hash: '+f)}
}
test('release metadata and protocol-1 path rules',()=>{
 assert.match(latest.version,/^\d+\.\d+(?:\.\d+)?$/);assert.equal(sha(raw),latest.manifestHash);assert.equal(m.cache,'offline-v'+m.version);legacyValidate(m,latest.version);
 assert.throws(()=>legacyValidate({...m,files:[...m.files,'./pc-companion/quick-link.js'],sha256:{...m.sha256,'./pc-companion/quick-link.js':'a'.repeat(64)}},m.version));
});
test('every manifest asset exists and has the exact SHA-256',()=>{
 const files=m.files.filter(f=>f!=='./'&&f!=='./version.json'),bad=[];
 assert.deepEqual(Object.keys(m.sha256).sort(),files.slice().sort());
 for(const f of files){try{const actual=sha(read(f));if(actual!==m.sha256[f])bad.push(f+': expected '+m.sha256[f]+', got '+actual)}catch(e){bad.push(f+': '+e.message)}}
 assert.equal(bad.length,0,bad.join('\n'));
});
test('browser scripts are cached at flat paths, identical to standalone PC companion',()=>{
 const copies={'theater-pc-link.js':'pc-companion/pc-link.js','theater-peerjs-1.5.5.min.js':'pc-companion/peerjs-1.5.5.min.js','theater-pc-quick-link.js':'pc-companion/quick-link.js'};
 const html=read('theater-download.html').toString('utf8');for(const [p,q] of Object.entries(copies)){assert.ok(m.files.includes('./'+p),p);assert.deepEqual(read(p),read(q),p+' differs from '+q);assert.ok(html.includes('src="'+p+'"'),p+' script missing');new vm.Script(read(p).toString('utf8'))}
 for(const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)){assert.ok(m.files.includes('./'+match[1]),'Script not in manifest: '+match[1])}
});
test('installer and updater agree on release and retain validation',()=>{
 const update=read('update.js').toString('utf8'),install=read('install.html').toString('utf8');assert.ok(update.includes("CURRENT='"+m.version+"'"));
 const validator=update.match(/function validate\(m,v\)\{[^\n]+\}/)?.[0];assert.ok(validator);assert.ok(install.includes(validator));assert.ok(install.includes("CURRENT='"+m.version+"'"));
 const validate=new Function('hashOk',validator+';return validate')(hashOk);validate(m,m.version);
 const invalid={...m,files:[...m.files,'./invalid/f.js'],sha256:{...m.sha256,'./invalid/f.js':'a'.repeat(64)}};assert.throws(()=>validate(invalid,m.version));
});

test('bounded parallel updater drains workers before cleanup and preserves Wi-Fi abort guard',async()=>{
 const update=read('update.js').toString('utf8'),install=read('install.html').toString('utf8');
 const start=update.indexOf('async function runBounded('),end=update.indexOf('async function installLocked()',start);assert.ok(start>=0&&end>start);
 const helper=update.slice(start,end);assert.ok(install.includes(helper));const run=new Function(helper+';return runBounded')();
 let started=[],finish=[],stopped=0;
 const pending=run([0,1,2,3,4],3,async n=>{started.push(n);await new Promise((resolve,reject)=>finish[n]={resolve,reject})},()=>stopped++);
 assert.deepEqual(started,[0,1,2]);finish[0].reject(Error('corrupt'));
 await Promise.resolve();await Promise.resolve();assert.equal(stopped,1);
 let settled=false;pending.catch(()=>{settled=true});await Promise.resolve();assert.equal(settled,false);
 finish[1].resolve();finish[2].resolve();await assert.rejects(pending,/corrupt/);assert.deepEqual(started,[0,1,2]);
 const result=[];await run([1,2,3,4,5],3,async f=>result.push(f),()=>{throw Error('unexpected abort')});assert.deepEqual(result.sort(),[1,2,3,4,5]);
});

test('automatic metadata check defaults ON; explicit OFF persists; download still requires Wi-Fi',()=>{
 const update=read('update.js').toString('utf8'),install=read('install.html').toString('utf8');
 const a=update.match(/function readAutoPreference\(store\)\{[^\n]+\}/)[0],b=update.match(/function metadataAllowed\(online,enabled,manual\)\{[^\n]+\}/)[0];assert.ok(install.includes(a)&&install.includes(b));
 const policy=new Function("const prefKey='offline391-metadata-auto';"+a+';'+b+';return {readAutoPreference,metadataAllowed}')();
 for(const value of [null,'allow',''])assert.equal(policy.readAutoPreference({getItem:()=>value}),true);
 assert.equal(policy.readAutoPreference({getItem:()=>'deny'}),false);
 assert.equal(policy.readAutoPreference({getItem(){throw Error('unavailable')}}),true);
 for(const online of [true,undefined,false])for(const enabled of [true,false])for(const manual of [true,false])assert.equal(policy.metadataAllowed(online,enabled,manual),online!==false&&(enabled||manual));
 assert.ok(update.includes("request('latest.json','offline-notice'"));assert.ok(update.includes("const permission=authorize();if(!permission)return;busy=true;button.disabled=true;download.disabled=true;"));
 assert.ok(update.includes("navigator.onLine!==false&&(wifi()||(unknown()&&confirmed))"));
 assert.ok(update.includes("window.addEventListener('online',auto)"));assert.ok(update.includes("window.addEventListener('pageshow',auto)"));assert.ok(update.includes("document.addEventListener('visibilitychange',auto)"));
});

test('native home removes resident assets and preserves profile customization',()=>{
 const home=read('index.html').toString('utf8'),profile=read('profile.html').toString('utf8'),controller=read('living-desk422.js').toString('utf8'),custom=read('desk78.js').toString('utf8');
 assert.ok(!/resident87|desk41-resident|desk78Companion|机の住人/.test(home+controller+custom));
 for(const f of ['resident87.js','resident87.css']){assert.ok(!m.files.includes('./'+f));assert.ok(!fs.existsSync(path.join(root,f)))}
 assert.ok(profile.includes('src="character78.js"'));assert.ok(custom.includes('C.save(localStorage,draft)'));
 assert.ok(controller.includes("grid.insertBefore(em,other)"));assert.ok(controller.includes("item('profile.html'"));assert.ok(controller.includes("item('trophies.html'"));assert.ok(controller.includes("buttons.length!==9"));
});

test('native home obeys hidden state and removes unused resident styling',()=>{
 const css=read('living-desk422.css').toString('utf8');
 assert.ok(css.includes('#deskStage.app-home90[hidden]{display:none!important}'));
 assert.ok(css.includes('#deskStage.app-home90:not([hidden]){display:block!important'));
 for(const p of ['desk78.css','desk.css','ui41.css','menu-motion420.css','menu-theatre421.css'])assert.ok(!/desk41-resident|d78-companion|mascot\.svg/.test(read(p).toString('utf8')),p);
 assert.equal(JSON.parse(read('manifest.json')).display,'standalone');
 assert.ok(!read('desk.js').toString('utf8').includes('s.innerHTML=propHTML'));
});

// Also guard the actual launcher renderer and its data/route compatibility.
require('./atelier-studio.cjs');

require('./new-games427.cjs');
require('./field-trial428.cjs');

require('./field-items429.cjs');

require('./field-legends4210.cjs');

require('./field-expansion4211.cjs');

require('./field-balance4212.cjs');

require('./field-effects4213.cjs');

require('./field-pickup4214.cjs');

require('./field-terrain-cpu4215.cjs');

require('./field-world4217.cjs');

require('./hoshiken4218.cjs');

require('./field-rewards4220.cjs');

require('./game-tutorial4220.cjs');

require('./hoshiken4222.cjs');

require('./hoshiken4223.cjs');

require('./hoshiken4224.cjs');

require('./combat4225.cjs');

require('./combat4226.cjs');

require('./combat4227.cjs');

require('./starcore-elements4228.cjs');

require('./starcore-presentation4229.cjs');

require('./starcore-field4230.cjs');

require('./starcore-stadium4231.cjs');

require('./field-continent4233.cjs');

require('./field-kingdom4234.cjs');

require('./field-workshop4237.cjs');

require('./field-auto4238.cjs');

require('./field-events4239.cjs');

require('./field-gimmicks4240.cjs');

require('./story-field4242.cjs');

require('./starcore-combat4243.cjs');

require('./combat-model444.cjs');

require('./starcore-copy-gear445.cjs');
