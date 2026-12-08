'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Q=require('../theater-quick-save-core.js'),id='abcdefghijk';
test('canonical official links are never fetched as media',()=>{
 for(const u of ['https://youtu.be/'+id+'?si=private','https://www.youtube.com/shorts/'+id,'https://m.youtube.com/live/'+id,'https://www.youtube.com/watch?v='+id+'&t=30']){
  const p=Q.target(u);assert.equal(p.kind,'youtube');assert.equal(p.url,'https://www.youtube.com/watch?v='+id);
  assert.equal(Q.parsePrepHash(new URL(Q.prepLink(p),'https://example.org/').hash).url,p.url);assert.throws(()=>Q.task(p,'x'));
 }
 assert.equal(Q.target('https://www.youtube.com/playlist?list=PLabc').kindOfVideo,'playlist');
 assert.equal(Q.parsePrepHash('#add=%E0%A4%A'),null);
 for(const u of ['https://www.youtube.com/','https://r1.googlevideo.com/file.mp4','https://youtube-nocookie.com/videoplayback','http://example.org/file.mp4','https://127.0.0.1/file.mp4','https://u:p@example.org/file.mp4','https://example.org/a.m3u8','https://example.org/a.mp4\nhttps://example.org/b.mp4'])assert.throws(()=>Q.target(u));
});
test('direct task is ephemeral and cannot select a PC',()=>{
 const p=Q.target('https://example.org/media.mp4?token=signed#fragment'),r=Q.task(p,'test');
 assert.equal(p.kind,'direct');assert.equal(r.url,'https://example.org/media.mp4?token=signed');assert.equal(r.title,'media');assert.equal(r.via,'direct');assert.equal(r.selected,false);
});
test('quick UI routes only explicit direct tasks and official link handoff',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 const h=read('theater-download.html'),j=read('theater-download.js'),p=read('theater-yt-prep.js'),ph=read('theater-yt-prep.html');
 assert.match(h,/id="quickSavePanel"/);assert.match(h,/id="quickSaveSubmit"[^>]*disabled/);
 assert.match(j,/await run\(\{quickDirect:row,trial\}\)/);assert.match(j,/quick\?\[\{row:quick,remote:null,tracked:false\}\]/);
 assert.match(j,/!TheaterQuickSave.TRIAL_ORIGIN/);assert.doesNotMatch(j,/palladium:/i);assert.match(h,/id="advancedSave" class="advanced-save"/);assert.doesNotMatch(h,/<details id="advancedSave"[^>]*\bopen\b/);
 assert.match(p,/TheaterQuickSave.parsePrepHash\(location.hash\)/);assert.match(ph,/id="openOwnFree"/);
 for(const file of ['theater-download.js','theater-quick-save-core.js','theater-yt-prep.js'])new vm.Script(read(file));
 assert.ok(!j.includes('PUBLIC_MEDIA_ORIGIN'));
});

test('trial is disabled by default and only canonical single video IDs are accepted',()=>{
 const p=Q.target('https://youtu.be/'+id+'?si=tracking');
 assert.equal(Q.TRIAL_ORIGIN,'');assert.equal(Q.trialVideoID(p),id);
 assert.equal(Q.trialTask(p,'row','https://offline.example.workers.dev').via,'direct');
 for(const u of ['http://offline.example.workers.dev','https://evil.example','https://offline.example.workers.dev/path','https://offline.example.workers.dev@evil.test'])assert.throws(()=>Q.trialOrigin(u));
 assert.throws(()=>Q.trialVideoID(Q.target('https://www.youtube.com/playlist?list=PLabc')));
 assert.throws(()=>Q.trialVideoID({...p,url:p.url+'&si=tracking'}));
});
test('trial adapter prepares an ephemeral, authenticated transfer without tracking parameters',async()=>{
 const endpoint='https://offline.example.workers.dev',access='a'.repeat(64),job='test.'+'b'.repeat(64),p=Q.target('https://youtu.be/'+id+'?si=tracking'),calls=[];
 const mock=async(u,o)=>{calls.push({u,o});assert.equal(o.redirect,'error');assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');assert.equal(o.headers.Authorization,'Bearer '+access);const b=JSON.parse(o.body);
 if(u.endsWith('/start')){assert.deepEqual(b,{videoId:id,permission:true});return new Response(JSON.stringify({job,status:'queued'}),{status:202})}
 if(u.endsWith('/status')){assert.deepEqual(b,{job});return new Response(JSON.stringify({status:'ready',size:4,title:'Test video'}))}
 assert.ok(u.endsWith('/file'));assert.deepEqual(b,{job});return new Response(new Uint8Array([1,2,3,4]),{headers:{'Content-Type':'video/mp4','Content-Length':'4'}})};
 const f=await Q.trialPrepare(p,endpoint,access,new AbortController().signal,()=>{},mock,async()=>{});
 assert.equal(f.size,4);assert.equal(f.name,id+'.mp4');assert.equal(f.title,'Test video');assert.deepEqual([...new Uint8Array(await (await f.fetch()).arrayBuffer())],[1,2,3,4]);assert.equal(calls.length,3);
 assert.ok(calls.every(x=>!x.u.includes(access)&&!x.o.body.includes('tracking')));
});
test('trial adapter stops after quota failure, wrong key, oversize or unsafe endpoint',async()=>{
 const endpoint='https://offline.example.workers.dev',p=Q.target('https://youtu.be/'+id),access='a'.repeat(64);let n=0;
 await assert.rejects(Q.trialPrepare(p,endpoint,access,undefined,()=>{},async()=>{n++;return new Response(JSON.stringify({error:'TRIAL_EXHAUSTED'}),{status:429})},async()=>{}),/無料試用枠/);assert.equal(n,1);
 await assert.rejects(Q.trialPrepare(p,endpoint,'bad'),/アクセスコード/);
 await assert.rejects(Q.trialPrepare(p,'https://evil.test',access),/接続先/);
});
test('mobile UI uses equal save and library tabs and keeps explicit setup controls',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 for(const p of ['theater-download.html','theater.html']){
  const h=read(p),nav=h.match(/<nav class="video-nav simple-video-nav"[^>]*>(.*?)<\/nav>/)?.[1];
  assert.ok(nav,p);assert.equal((nav.match(/<a /g)||[]).length,2);assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);
 }
 assert.match(read('theater.css'),/\.video-nav\.simple-video-nav\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(read('theater-download.js'),/setAttribute\('aria-invalid','true'\)/);
 assert.throws(()=>Q.target('bad link'),/動画のHTTPSリンク/);
 assert.throws(()=>Q.target('not-a-url'),/有効な動画のURL/);
});
