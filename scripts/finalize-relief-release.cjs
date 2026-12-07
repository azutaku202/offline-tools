'use strict';
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const w={};vm.runInNewContext(fs.readFileSync('map-relief-meta.js','utf8'),{window:w});
const m=require('../map-relief.js').validate(w.OFFLINE_RELIEF_META);
assert.equal(m.rawSHA256,'61c6f7e72bb72c9efab331df06c814d052de7f2792240abba43799c47fbe0197');
for(const b of m.bands){const raw=fs.readFileSync(b.file);assert.equal(raw.length,b.bytes);assert.equal(sha(raw),b.compressedSHA256)}
const old=JSON.parse(fs.readFileSync('version.json','utf8'));assert.equal(old.version,'4.1.34');
for(const p of ['index.html','install.html','update.js']){const s=fs.readFileSync(p,'utf8');assert.ok(s.includes('4.1.34'));fs.writeFileSync(p,s.replaceAll('4.1.34','4.1.35'))}
const paths=['map-relief.js','map-relief-meta.js','map-detailed-index.js',...m.bands.map(x=>x.file)];
for(const p of paths)if(!old.files.includes('./'+p))old.files.push('./'+p);
assert.equal(old.files.length,new Set(old.files).size);assert.ok(old.files.length<=500);
old.version='4.1.35';old.cache='offline-v4.1.35';
for(const f of old.files){if(f==='./'||f==='./version.json')continue;old.sha256[f]=sha(fs.readFileSync(f))}
const raw=JSON.stringify(old,null,2)+'\n';fs.writeFileSync('version.json',raw);fs.writeFileSync('latest.json',JSON.stringify({version:old.version,manifestHash:sha(raw)})+'\n');
const p='MAP-IMPLEMENTATION-PLAN.md',s=fs.readFileSync(p,'utf8');assert.ok(s.includes('## 完了記録\n'));
fs.writeFileSync(p,s.replace('## 完了記録\n','## 完了記録\n2026-12-07: 4.1.35。NOAA ETOPO 2022 60秒広域地形の日本周辺矩形（122E〜155E、20N〜47N）を元GeoTIFFからfloat32のまま抽出。3,207,600格子、12,830,400→6,567,209 bytes（48.82%削減）、9分割、全元値ビット復元SHA-256 61c6f7e72bb72c9efab331df06c814d052de7f2792240abba43799c47fbe0197。広域表示はMercator画像、選択地点は最近傍格子・参考値、詳細標高は保存済みDEM10Bを優先。海域・混合格子は地点標高と断定しない。実データ出典・範囲はmap-samples/RELIEF-ETOPO2022.json。全国詳細地図の収録名称付き点地物をz15（または保存版の最大縮尺以下）から端末内で索引化・分割圧縮・再開・名称検索する機能を追加。全国詳細索引の全件端末作成・実機・全国経路グラフ・初回オンライン一括配布は未完。\\n'.replace('\\\\n','\n')));
console.log(JSON.stringify({version:old.version,files:old.files.length,reliefBytes:m.bands.reduce((n,b)=>n+b.bytes,0),manifestHash:sha(raw)}));
