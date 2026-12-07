'use strict';
// Usage: node tests/map-rail-integration.cjs sections.json
const check=(v,m)=>{if(!v)throw Error(m)};
const parts=Array.from({length:8},(_,i)=>'map-rail-data-'+String(i+1).padStart(2,'0')+'.js');
const scripts=['map-seed396.js','map-station-codec.js','map-stations-data.js','map-city-codec.js','map-cities-data.js','map-rail-codec.js',...parts,'map-national396.js'];
async function run(files,source,env){
 const html=files['map39.html'],positions=scripts.map(p=>html.indexOf('src="'+p+'"'));
 check(positions.every((p,i)=>p>=0&&(i===0||p>positions[i-1])),'script order');
 const shared={};
 for(const p of scripts.slice(0,-1))env.evaluate(files[p],{window:shared},p);
 const codec=shared.OFFLINE_RAIL_CODEC,packs=shared.OFFLINE_RAIL_PACKS;
 const raw=JSON.parse(source.text);
 const encoded=codec.encode(raw,source.sha);
 for(let i=0;i<parts.length;i++)check(codec.render(encoded[i])===files[parts[i]],'reproducibility '+i);
 const stats=codec.visit(packs,(rows,i)=>codec.compare(raw.slice(i*codec.SIZE,(i+1)*codec.SIZE),rows));
 let reject=0;for(const bad of [{...packs[0],part:1},{...packs[0],vertices:1},{...packs[0],sourceSha:'bad'},{...packs[0],routes:[]},{...packs[0],data:'!'+packs[0].data.slice(1)},{...packs[0],data:packs[0].data.slice(0,-4)},{...packs[0],data:packs[0].data+'AAAA'}]){try{codec.decode(bad,0)}catch{reject++}}
 check(reject===7,'malformed pack accepted');
 async function boot({mode='full',saved=[],dbError=false}={}){
  const window={...shared,OFFLINE_RAIL_PACKS:packs.slice()},els=new Map(),dbRows=new Map(saved.map(r=>[r.k,r]));
  if(mode==='missing')delete window.OFFLINE_RAIL_PACKS[3];
  if(mode==='corrupt')window.OFFLINE_RAIL_PACKS[3]={...packs[3],data:'!'};
  let requests=0,digests=0,reads=0;
  const document={getElementById(id){if(!els.has(id))els.set(id,{});return els.get(id)}};
  const later=fn=>Promise.resolve().then(fn);
  const db={transaction(){const tx={objectStore(){return{getAll(){reads++;return{result:[...dbRows.values()]}},clear(){dbRows.clear();return{}}}}};later(()=>tx.oncomplete());return tx}};
  const indexedDB={open(){const r={result:db,error:Error('mock storage error')};later(()=>dbError?r.onerror():r.onsuccess());return r}};
  const g={window,document,indexedDB,crypto:{subtle:{digest(...a){digests++;return env.digest(...a)}}},TextEncoder:env.TextEncoder,TextDecoder:env.TextDecoder,navigator:{onLine:false},confirm:()=>true,fetch(){requests++;throw Error('network forbidden')}};
  env.evaluate(files['map-national396.js'],g,'map-national396.js');
  const api=window.OFFLINE_NATIONAL396;await api.setup({schedule(){}});
  return {api,el:id=>els.get(id),dbRows,requests:()=>requests,digests:()=>digests,reads:()=>reads};
 }
 const bounds=a=>[a.merc([122,20]),a.merc([154,46])];
 const all=b=>b.api.railWithin(...bounds(b.api));
 const legacy={k:'sections',sha:source.sha,buffer:source.buffer};
 const full=await boot({saved:[legacy]});
 check(full.api.points().length===12151,'point regression');
 check(full.el('railDownload396').disabled&&full.el('railDownload396').textContent==='全国鉄道線形収録済み','download button');
 check(full.reads()===0&&full.digests()===0&&full.dbRows.size===1,'legacy unnecessarily read or deleted');
 const lines=all(full);check(lines.length===stats.count,'full count');
 let vertices=0,maxErr=0;
 for(let i=0;i<raw.length;i++){const src=raw[i],r=lines[i];check(r.line===src.line.trim()&&r.operator===src.operator.trim()&&r.type===src.type&&r.xy.length===src.coordinates.length*2,'route attrs '+i);for(let j=0;j<src.coordinates.length;j++){const p=full.api.merc(src.coordinates[j]);check(r.xy[j*2]===p[0]&&r.xy[j*2+1]===p[1],'projection mismatch '+i+' '+j);const q=full.api.inv(p);maxErr=Math.max(maxErr,Math.abs(q[0]-src.coordinates[j][0]),Math.abs(q[1]-src.coordinates[j][1]));vertices++}}
 check(vertices===stats.vertices,'projected vertex count');
 const views=[[[139.65,35.60],[139.85,35.80]],[[135.40,34.55],[135.65,34.85]],[[130.3,33.5],[130.5,33.7]],[[141.2,43.0],[141.5,43.2]],[[127.6,26.1],[127.8,26.3]],[[122,20],[154,46]]];
 for(const [a,b] of views){const lo=full.api.merc(a),hi=full.api.merc(b),expected=lines.filter(r=>r.b[0]<=hi[0]&&r.b[2]>=lo[0]&&r.b[1]<=hi[1]&&r.b[3]>=lo[1]),actual=full.api.railWithin(lo,hi);const seen=new Set(actual);check(actual.length===expected.length&&expected.every(r=>seen.has(r)),'rail spatial miss')}
 const lo=full.api.merc(views[0][0]),hi=full.api.merc(views[0][1]),visible=full.api.railWithin(lo,hi);let moves=0,segments=0,strokes=0;
 const ctx={save(){},restore(){},beginPath(){},moveTo(x,y){check(Number.isFinite(x)&&Number.isFinite(y),'draw coords');moves++},lineTo(x,y){check(Number.isFinite(x)&&Number.isFinite(y),'draw coords');segments++},stroke(){strokes++}};
 const viewport={a:lo,b:hi,res:1,layers:{rail:true},screen:([x,y])=>[x-lo[0],hi[1]-y]};
 full.api.draw(ctx,viewport,false);check(moves===visible.length&&segments>=moves&&strokes===1&&moves>0,'rail draw');
 full.api.draw(ctx,{...viewport,layers:{rail:false}},false);full.api.draw(ctx,viewport,true);check(strokes===1,'layer visibility');
 await full.el('railDownload396').onclick();await full.el('nationalClear396').onclick();
 check(full.dbRows.size===0&&all(full).length===stats.count,'clear removed bundle');
 for(const mode of ['corrupt','missing']){const b=await boot({mode});check(all(b).length===0&&b.api.points().length===12151,'independent fallback');check(b.el('nationalStatus396').textContent.includes('鉄道線形未読込')&&!b.el('railDownload396').disabled,'fallback state');check(b.requests()===0,'unexpected fetch')}
 const recovered=await boot({mode:'corrupt',saved:[legacy]});
 check(all(recovered).length===stats.count&&recovered.digests()===1&&recovered.el('railDownload396').disabled,'legacy recovery');
 const unavailable=await boot({dbError:true});check(all(unavailable).length===stats.count,'storage failure');
 for(const b of [full,recovered,unavailable])check(b.requests()===0,'unexpected network');
 return {...stats,projectedVertices:vertices,maxRoundTripDeg:maxErr,sourceExact:true,reproducible:true,rejected:reject,spatialViewports:views.length,drawSections:moves,drawSegments:segments,legacyRecovery:true,clearPreservesBundle:true,dbErrorPreservesBundle:true,networkRequests:0};
}
module.exports={run};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHash,webcrypto}=require('node:crypto');
 if(process.argv.length!==3)throw Error('Usage: node tests/map-rail-integration.cjs sections.json');
 const raw=fs.readFileSync(process.argv[2]),sha=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');check(sha==='d953afbd6382f2accc904ce0780e38ba4f9dca4b','source hash');
 const source={sha,text:raw.toString('utf8'),buffer:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)};
 const files=Object.fromEntries([...scripts,'map39.html'].map(p=>[p,fs.readFileSync(path.resolve(__dirname,'..',p),'utf8')]));
 run(files,source,{TextEncoder,TextDecoder,digest:webcrypto.subtle.digest.bind(webcrypto.subtle),evaluate(s,g,p){vm.runInNewContext(s,g,{filename:p})}})
 .then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1});
}
