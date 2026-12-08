'use strict';
const assert=require('node:assert/strict'),bg=require('../game-bgm52.js');
const fixture=Uint8Array.from([31,139,8,0,0,0,0,0,2,255,243,119,115,114,247,53,100,72,79,44,74,73,205,99,112,28,225,0,0,171,135,145,252,14,1,0,0]);
const p={id:'garden',file:'bgm-pack-garden.bin',size:fixture.length,audioSize:256,sha256:'0d5f91696e3dc1cc292f2887ec69f648be0c1aa82bbf6e20f5612647be0d6717',authorization:'synthetic test fixture',compression:'gzip'};
assert(bg.validPack([p]));assert(bg.validPack(bg.approvedPack));assert.deepEqual(Array.from(bg.unpackAudio(fixture,p)),Array(256).fill(65));
assert.throws(()=>bg.unpackAudio(fixture,{...p,audioSize:255}));assert.throws(()=>bg.unpackAudio(fixture,{...p,audioSize:257}));assert.throws(()=>bg.unpackAudio(fixture,{...p,id:'trick'}));assert.throws(()=>bg.unpackAudio(fixture.slice(0,-1),p));
assert(!bg.validPack([{...p,compression:'other'}]));
const plain=Uint8Array.from([...bg.packHeader('garden'),65,66,67]);assert.deepEqual(Array.from(bg.unpackAudio(plain,{...p,size:plain.length,audioSize:3,compression:'none'})),[65,66,67]);
console.log('BGM compressed/uncompressed container and bounds tests passed');

const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');const hash=b=>crypto.createHash('sha256').update(b).digest('hex');assert.equal(bg.approvedPack.length,19);for(const p of bg.approvedPack){const b=fs.readFileSync(path.resolve(__dirname,'..',p.file));assert.equal(hash(b),p.sha256,p.id);const raw=bg.unpackAudio(b,p);assert.equal(raw.length,p.audioSize,p.id);if(p.sourceSha256)assert.equal(hash(raw),p.sourceSha256,p.id)}console.log('All 19 actual BGM packs verified');
