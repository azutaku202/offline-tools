'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const P=require('../theater-pc-client.js'),D=require('../theater-download-core.js'),C=require('../theater-core.js'),L=require('../theater-list-core.js');
const id=n=>String(n).padStart(32,'0'),secret=n=>('a'+n).padEnd(32,'0'),entry=n=>({id:id(n),secret:secret(n),name:'PC '+n,platform:n===1?'darwin':'win32'}),url=n=>'https://media.example.org/movie'+n,job=n=>({id:id(n+20),url:url(n),status:'done',message:'done',files:[{index:0,size:3,name:'movie'+n+'.mp4',type:'video/mp4'}]}),row=n=>({id:id(n+20),url:url(n),via:'pc',title:'movie'+n,pcDevice:id(n),status:'queued'});
test('device registry migration, validation, cap and duplicate handling',()=>{
 const legacy=P.deviceRegistry(null,secret(1),()=>id(1));assert.equal(legacy.length,1);assert.equal(legacy[0].secret,secret(1));
 const rows=P.deviceRegistry(JSON.stringify([entry(1),entry(1),{...entry(2),id:'bad'},entry(2),entry(3),entry(4)]),null,()=>id(9));assert.deepEqual(rows.map(x=>x.id),[id(1),id(2),id(3)]);
 assert.throws(()=>P.addDevice(rows,entry(4)),/最大3台/);assert.equal(P.addDevice(rows,{...entry(1),name:'renamed'}).length,3);
 assert.equal(P.deviceRegistry(JSON.stringify([{...entry(1),customName:true}]),null,()=>id(9))[0].customName,true);
});
test('selected PC never receives another PC queue entry',()=>{
 const q=[row(1),row(2),{...row(3),pcDevice:''},{...row(4),via:'direct',pcDevice:''}];
 assert.deepEqual(P.selectedForPC(q,id(1)).map(x=>x.id),[q[0].id,q[2].id,q[3].id]);
 const plan=P.syncForPC(q,[job(1)],q,id(1));assert.deepEqual(plan.map(t=>t.row.id),[q[0].id,q[2].id,q[3].id]);
 assert.throws(()=>P.syncForPC(q,[job(2)],q,id(1)),/別のPC/);
});
test('phone UI keeps three authenticated links, switches target, disconnects and retains registry',async()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),html=read('theater-download.html'),src=read('theater-download.js');
 class E{constructor(t='div'){this.tagName=t.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.textContent='';this.className='';this.open=false;this.style={};this.classes=new Set();this.classList={toggle:(name,force)=>{const next=force===undefined?!this.classes.has(name):!!force;next?this.classes.add(name):this.classes.delete(name);return next},contains:name=>this.classes.has(name)}}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this.attributes[k]=v}removeAttribute(k){delete this.attributes[k]}querySelectorAll(q){if(q==='[data-state]')return this.children.filter(x=>x.dataset?.state);if(q==='details[data-row][open]')return [];return []}scrollIntoView(){}focus(){}remove(){}}
 const els=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new E()]));
 els.sourceMode.value='auto';els.queueFilter.value='all';els.queueSort.value='newest';els.queueVia.value='all';els.pcCleanup.checked=true;
 for(const state of ['all','queued','working','done','error']){const b=new E('button');b.dataset.state=state;els.queueTabs.append(b)}
 const data=new Map([['offline-pc-devices-v2',JSON.stringify([entry(1),entry(2),entry(3)])]]),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},maps=new Map(['items','blobs','queue','meta'].map(k=>[k,new Map()]));
 const req=value=>{const r={result:value};queueMicrotask(()=>r.onsuccess?.());return r};
 const db={transaction(names,mode){const tx={objectStore(n){const m=maps.get(n);return {get:k=>req(m.get(k)),getAll:()=>req([...m.values()]),put:(v,k)=>m.set(k??v.id,v),delete:k=>m.delete(k)}},abort(){}};if(mode==='readwrite')queueMicrotask(()=>tx.oncomplete?.());return tx}};
 const connections=[],calls=[],events={};let network=0;
 const Q={join(s,cb,ctor,remembered){assert.equal(remembered,true);const n=[1,2,3].find(n=>secret(n)===s),dc={readyState:'open',n},handle={close(){dc.readyState='closed'}};connections.push({dc,cb,handle});queueMicrotask(()=>cb.onReady(dc,null,s));return handle}};
 const link={client:dc=>async(route,method,body,signal)=>{calls.push([dc.n,route]);if(dc.readyState!=='open')throw Error('closed');return new Response(JSON.stringify(route==='health'?{protocol:1,platform:dc.n===1?'darwin':'win32',deviceName:'Computer '+dc.n}:{jobs:[job(dc.n)]}),{headers:{'content-type':'application/json'}})}};
 const ctx={TheaterQuickSave:require('../theater-quick-save-core.js'),TheaterListCore:L,TheaterDownloadCore:D,OfflinePCClient:P,TheaterCore:C,OfflineQuickLink:Q,OfflinePCLink:link,document:{getElementById:id=>els[id],createElement:t=>new E(t),createTextNode:s=>s,addEventListener(){},body:new E('body'),hidden:false},window:{addEventListener:(name,cb)=>events[name]=cb,removeEventListener(){}},navigator:{storage:{estimate:async()=>({quota:1e10,usage:0})},onLine:true},indexedDB:{open:()=>req(db)},localStorage:storage,crypto:require('node:crypto').webcrypto,location:{hash:''},URL,Blob,AbortController,DOMException,fetch:async()=>{network++;throw Error('unexpected network')},setTimeout:(f,ms)=>{const t=setTimeout(f,ms);if(ms>=1000)t.unref();return t},clearTimeout,confirm:()=>true,prompt:()=>null,console};
 vm.runInNewContext(src,ctx);const tick=()=>new Promise(r=>setTimeout(r,35));await tick();
 assert.equal(connections.length,0);assert.equal(els.pcDeviceCount.textContent,'3 / 3台登録・0台接続');assert.equal(els.quickPhoneSetup.hidden,true);
 els.reconnectPC.onclick();await tick();assert.equal(connections.length,3);assert.equal(els.pcDeviceCount.textContent,'3 / 3台登録・3台接続');assert.equal(els.pcSync.hidden,false);assert.equal(els.pcConnectedActions.hidden,false);
 assert.equal(calls.filter(x=>x[1]==='health').length,3);
 const second=els.pcDeviceList.children[1];second.children[0].children[2].onclick();await tick();assert.match(els.pcSyncSummary.textContent,/Computer 2/);assert.equal(els.pcJobsList.children[0].children[0].children[1].children[0].textContent,'movie2');
 assert.equal(connections.filter(x=>x.dc.readyState==='open').length,3);
 els.linkDisconnect.onclick();assert.equal(els.pcDeviceCount.textContent,'3 / 3台登録・2台接続');assert.equal(els.pcSync.hidden,true);
 els.pcDeviceList.children[0].children[0].children[2].onclick();assert.match(els.pcSyncSummary.textContent,/Computer 1/);
 connections[0].dc.readyState='closed';connections[0].cb.onError('lost');assert.equal(els.pcDeviceCount.textContent,'3 / 3台登録・1台接続');assert.equal(els.pcSync.hidden,true);
 events.pagehide();assert.equal(connections.filter(x=>x.dc.readyState==='open').length,0);assert.equal(JSON.parse(data.get('offline-pc-devices-v2')).length,3);assert.equal(network,0);
});
