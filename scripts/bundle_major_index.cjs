'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const path=process.argv[2];assert.ok(path);
const raw=fs.readFileSync(path),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(raw.length,6115472);
assert.equal(sha(raw),'e64c70dbd1883b2768f9f38c816f933bb8cd280f6834bb678bb10254b2788d40');
const index=require('../map-major-index.js'),Q=require('../map-quality394.js'),data=index.validate(JSON.parse(raw.toString('utf8')));
assert.equal(data.rows.length,59449);assert.equal(data.tiles,18471);assert.equal(data.zoom,11);assert.equal(data.version,'japan-20261206');
const zip=zlib.gzipSync(raw,{level:9,mtime:0});assert.ok(zip.length<3*1024*1024);assert.deepEqual(zlib.gunzipSync(zip),raw);
const files=[];for(let i=0,o=0;o<zip.length;i++,o+=240000){
 const file='map-major-index-bundle-'+String(i+1).padStart(2,'0')+'.js';
 fs.writeFileSync(file,'/* ODbL 1.0: OpenStreetMap contributors / Protomaps. See map-samples/MAJOR-INDEX.md. */\n(window.OFFLINE_MAJOR_INDEX_BUNDLE ||= []).push('+JSON.stringify(zip.subarray(o,o+240000).toString('base64'))+');\n');
 files.push(file)
}
let html=fs.readFileSync('map39.html','utf8'),needle='<script src="map-major-index.js"></script>';assert.ok(html.includes(needle));assert.ok(!html.includes('map-major-index-bundle-01.js'));html=html.replace(needle,files.map(f=>'<script src="'+f+'"></script>').join('')+needle);fs.writeFileSync('map39.html',html);
const manifest=JSON.parse(fs.readFileSync('version.json','utf8'));assert.equal(manifest.version,'4.1.34');
for(const file of files)manifest.files.push('./'+file);
assert.equal(new Set(manifest.files).size,manifest.files.length);
for(const file of manifest.files){if(file==='./'||file==='./version.json')continue;manifest.sha256[file]=sha(fs.readFileSync(file))}
const version=JSON.stringify(manifest,null,2)+'\n';fs.writeFileSync('version.json',version);fs.writeFileSync('latest.json',JSON.stringify({version:manifest.version,manifestHash:sha(Buffer.from(version))})+'\n');
let plan=fs.readFileSync('MAP-IMPLEMENTATION-PLAN.md','utf8');plan=plan.replace('## 完了記録\n','## 完了記録\n2026-12-07: 4.1.34同梱索引。全国実地図z11の18,471タイルを読み、59,449名称付き地物の索引を生成・実測。JSON 6,115,472 bytes、gzip（level9） '+zip.length+' bytes。元JSON SHA-256 e64c70dbd1883b2768f9f38c816f933bb8cd280f6834bb678bb10254b2788d40。配布資産に'+files.length+'分割同梱、端末の全国地図保存の有無によらず通信なしで検索。地理院PNG実データ29,837有効画素を検証、CORS成功。全国DEMは未同梱。Actions 47825693947。出典とODbLはmap-samples/MAJOR-INDEX.md。iPhone実機未確認。初回全国地図通信取得と全店舗・経路索引は未完。\n');fs.writeFileSync('MAP-IMPLEMENTATION-PLAN.md',plan);
(async()=>{
 global.window={pako:require('../map-inflate393.js'),OFFLINE_MAP394:Q};
 if(!global.crypto)global.crypto=crypto.webcrypto;
 for(const f of files)require('../'+f);
 const restored=await index.loadBundle();assert.deepEqual(restored,data);
 assert.ok((await index.query('東京',[139.7,35.6])).length>0);
 assert.equal(window.OFFLINE_MAJOR_INDEX_BUNDLE.length,0);
 console.log(JSON.stringify({rows:restored.rows.length,tiles:restored.tiles,gzipBytes:zip.length,bundleFiles:files.length,manifestFiles:manifest.files.length,sha256:sha(raw),manifestHash:sha(Buffer.from(version))}));
})().catch(e=>{console.error(e);process.exitCode=1});
