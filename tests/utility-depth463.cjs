'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),vm=require('node:vm');
const U=require('../offline-utility463.js'),dayMs=86400000;
function brute(from,n,work){let t=U.day(from),sign=Math.sign(n);while(n!==0){t+=sign*dayMs;const d=new Date(t).getUTCDay();if(!work||(d!==0&&d!==6))n-=sign}return U.dateString(t)}
for(const start of ['2024-02-25','2024-02-26','2024-02-27','2024-02-28','2024-02-29','2024-03-01','2024-03-02','2026-12-31'])for(const delta of [-100,-31,-7,-5,-1,0,1,5,7,31,100])for(const work of [false,true])assert.equal(U.addDays(start,delta,work),brute(start,delta,work),start+' '+delta+' '+work);
for(const a of ['2024-02-25','2026-12-10','2026-12-12'])for(const delta of [-36,-7,-2,0,2,7,36]){const b=U.addDays(a,delta),r=U.dateSummary(a,b);let lo=Math.min(U.day(a),U.day(b)),hi=Math.max(U.day(a),U.day(b)),weekday=0;for(let t=lo;t<=hi;t+=dayMs)if(![0,6].includes(new Date(t).getUTCDay()))weekday++;assert.equal(r.difference,delta);assert.equal(r.weekdays,weekday);assert.equal(r.weekends+r.weekdays,r.calendar)}
assert.equal(U.monthGrid('2024-02-08').days.length,29);assert.equal(U.monthGrid('2024-02-08').offset,4);assert.equal(U.shiftMonth('2026-12-30',1),'2027-01-01');
for(const d of ['2026-02-29','2024-13-01','2024-00-01','0000-01-01','2024-1-1'])assert.throws(()=>U.day(d));
const c=U.counts('あ\n😀');assert.equal(c.codepoints,3);assert.equal(c.nonspace,2);assert.equal(c.lines,2);assert.equal(c.bytes,8);assert.equal(U.counts('a'.repeat(20001)).graphemes,null);
assert.equal(U.editText('  a\n\nb\na','trim'),'a\n\nb\na');assert.equal(U.editText('  a\n\nb\na','blank'),'  a\nb\na');assert.equal(U.editText('x\nx\ny','unique'),'x\ny');assert.equal(U.editText('２Ａ','normalize'),'2A');assert.equal(U.editText('10\n2\n1','sort'),'1\n2\n10');
assert.equal(U.literalReplace('a.a.a','.','$&').text,'a$&a$&a');assert.equal(U.literalReplace('aaa','a','b').matches,3);assert.throws(()=>U.literalReplace('a'.repeat(100000),'a','1234567890'));
const seg=(a,b,x,y)=>({start:a,end:b,distance:100,from:{lat:35,lon:x},to:{lat:35,lon:y}});const ss=[seg(0,10000,139,139.1),seg(10000,20000,139.1,139.2),seg(50000,60000,139.3,139.4)],stats=U.routeStats(ss);
assert.equal(stats.distance,300);assert.equal(stats.recorded,30000);assert.equal(stats.average,36);assert.equal(stats.gaps,1);assert.equal(stats.elapsed,60000);assert.equal((U.routeGPX([null,{segments:ss}]).match(/<trkseg>/g)||[]).length,2);assert.equal(U.routeValid({...ss[0],end:0}),false);assert.equal(U.routeValid({...ss[0],from:{lat:91,lon:139}}),false);
const r=U.rouletteEntries('A|2\nB\nA|3');assert.equal(r.length,2);assert.equal(r[0].w,5);assert.equal(U.pick(r,0).entry.name,'A');assert.equal(U.pick(r,5/6).entry.name,'B');assert.deepEqual(U.sampleMany(r,2,true,()=>0).map(x=>x.entry.name),['A','B']);assert.ok(U.sampleMany(r,5,false,()=>0).every(x=>x.entry.name==='A'));
for(const raw of ['A|0','A|-1','|2','A|foo',Array(101).fill('a').join('\n')])assert.throws(()=>U.rouletteEntries(raw));assert.throws(()=>U.sampleMany(r,3,true,()=>0));
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const latest=JSON.parse(read('latest.json')),manifest=JSON.parse(read('version.json'));
assert.equal(latest.version,manifest.version);assert.equal(latest.manifestHash,hash(read('version.json')));
for(const p of ['index.html','workshop33.js','workshop33.css','tools.html','atelier-pages423.css','offline-utility463.js','update.js','install.html'])assert.equal(manifest.sha256['./'+p],hash(read(p)));
assert.ok(read('index.html').indexOf('src="offline-utility463.js"')<read('index.html').indexOf('src="workshop33.js"'));assert.ok(read('tools.html').indexOf('src="offline-utility463.js"')<read('tools.html').indexOf('<script>'));assert.ok(read('install.html').includes(read('update.js')));
for(const p of ['workshop33.js','offline-utility463.js','update.js'])new vm.Script(read(p),{filename:p});
console.log('Utility regression and release checks passed.');
