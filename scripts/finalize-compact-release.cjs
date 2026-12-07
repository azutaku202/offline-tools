'use strict';
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const w={};vm.runInNewContext(fs.readFileSync('map-japan-compact-meta.js','utf8'),{window:w});
const meta=w.OFFLINE_COMPACT_META,files=meta.manifest.packs.map(p=>p.file);
assert.equal(meta.sha256,'db9da45f036d6d5ddc6d67460a8cdb1df67bd6fa2a69554f0d385ec373f586a1');assert.equal(meta.manifest.archive.bytes,573505015);
const old=JSON.parse(fs.readFileSync('version.json','utf8'));assert.equal(old.version,'4.1.35');
for(const p of ['index.html','install.html','update.js']){const s=fs.readFileSync(p,'utf8');assert.ok(s.includes('4.1.35'));fs.writeFileSync(p,s.replaceAll('4.1.35','4.1.36'))}
for(const p of ['map-japan-compact.js','map-japan-compact-meta.js'])if(!old.files.includes('./'+p))old.files.push('./'+p);
assert.equal(old.files.length,new Set(old.files).size);assert.ok(old.files.length<=500);
// Large map binaries must be fetched only on the explicit map button, not a normal app update.
for(const p of files)assert.ok(!old.files.includes('./'+p));
old.version='4.1.36';old.cache='offline-v4.1.36';
for(const f of old.files){if(f==='./'||f==='./version.json')continue;old.sha256[f]=sha(fs.readFileSync(f))}
const raw=JSON.stringify(old,null,2)+'\n';fs.writeFileSync('version.json',raw);fs.writeFileSync('latest.json',JSON.stringify({version:old.version,manifestHash:sha(raw)})+'\n');
const tracked=cp.execFileSync('git',['ls-files','-z']).toString().split('\0').filter(Boolean);
const siteBytes=[...new Set([...tracked,...files,'map-japan-compact-meta.js','map-samples/JAPAN-COMPACT.json'])].filter(p=>fs.existsSync(p)&&fs.statSync(p).isFile()).reduce((n,p)=>n+fs.statSync(p).size,0);
assert.ok(siteBytes<950000000,'site size exceeds safe GitHub Pages budget: '+siteBytes);
const p='MAP-IMPLEMENTATION-PLAN.md',s=fs.readFileSync(p,'utf8');assert.ok(s.includes('## 完了記録\n'));
fs.writeFileSync(p,s.replace('## 完了記録\n','## 完了記録\n2026-12-07: OFFLINE 4.1.36 全国一括保存。Protomaps 2026-12-06の日本抽出範囲を最大z13で生成し、47都道府県・1,916自治体代表点（1,806タイル）の読込成功。573,505,015 bytes、69分割、全SHA-256 db9da45f036d6d5ddc6d67460a8cdb1df67bd6fa2a69554f0d385ec373f586a1。通常アプリ更新には分割本体を含めず、地図ボタンで同一オリジンの明示通信URLから取得・SHA-256検証・効果がある場合の可逆圧縮・中断再開・原子的切替を行う。保存後は同じボタンでオフライン起動。最大z13軽量版でありz15詳細版とは区別、既存詳細版を置換しない。全道路建物・全店舗・全国詳細版の自動配布・徒歩経路・実iPhoneは未確認または未完。Actions 47829189588。出典/ODbLはmap-samples/JAPAN-COMPACT.jsonおよびmap-samples/COMPACT-MAP.md。\n'));
console.log(JSON.stringify({version:old.version,appFiles:old.files.length,siteBytes,atlasBytes:meta.manifest.archive.bytes,manifestHash:sha(raw)}));
