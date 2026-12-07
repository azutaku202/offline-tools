/* Adaptive lossless storage for the national archive. Existing raw blobs remain valid. */
(()=>{'use strict';
const LIMIT=8*1024*1024,MIN=64*1024,MIN_GAIN=.08,TYPE='application/x-offline-map-gzip-v1';
const check=(v,m)=>{if(!v)throw Error(m)};
function supported(){try{new CompressionStream('gzip');new DecompressionStream('gzip');return true}catch{return false}}
async function transform(blob,stream,max,type){
 const reader=blob.stream().pipeThrough(stream).getReader(),parts=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('compressed data limit')}parts.push(value)}}
 finally{try{reader.releaseLock()}catch{}}
 return new Blob(parts,{type});
}
async function unpack(blob){
 if(!blob||blob.type!==TYPE)return blob;
 check(blob.size>0&&blob.size<=LIMIT,'invalid compressed chunk');
 return transform(blob,new DecompressionStream('gzip'),LIMIT,'application/octet-stream');
}
async function choose(blob,digest,expected,{canCompress=supported()}={}){
 check(blob&&blob.size>0&&blob.size<=LIMIT,'invalid map chunk');
 if(!canCompress||blob.size<MIN||blob.type===TYPE)return blob;
 try{
  const z=await transform(blob,new CompressionStream('gzip'),blob.size,TYPE);
  if(z.size>blob.size*(1-MIN_GAIN)||blob.size-z.size<MIN)return blob;
  const restored=await unpack(z);
  check(restored.size===blob.size&&await digest(restored)===expected,'lossless compression check failed');
  return z;
 }catch{return blob}
}
function wrap(adapter,packApi,{canCompress=supported()}={}){
 const getBlob=async key=>{
  const b=await adapter.getBlob(key);
  try{return await unpack(b)}catch{return undefined}
 };
 const putBlob=async(key,blob)=>{
  // The original storage layer verifies the hash before/after writes.
  check(await packApi.digest(blob)===key,'map chunk hash mismatch');
  const selected=await choose(blob,packApi.digest,key,{canCompress});
  return adapter.putBlob(key,selected);
 };
 async function stats(){
  const m=await adapter.getActive();if(!m)return null;
  let logical=0,stored=0,compressed=0,missing=0;
  const seen=new Set();
  for(const p of packApi.validate(m).packs){
   if(seen.has(p.sha256))continue;seen.add(p.sha256);logical+=p.bytes;
   const b=await adapter.getBlob(p.sha256);if(!b){missing++;continue}stored+=b.size;if(b.type===TYPE)compressed++;
  }
  return {logical,stored,compressed,missing};
 }
 async function optimize({signal,onProgress=()=>{}}={}){
  const m=await adapter.getActive();check(m,'保存済み地図がありません');
  const unique=[...new Map(packApi.validate(m).packs.map(p=>[p.sha256,p])).values()];
  let done=0,saved=0,changed=0,failed=0;
  for(const p of unique){
   check(!signal?.aborted,'圧縮を中止しました');
   const b=await adapter.getBlob(p.sha256);
   if(!b){failed++}else if(b.type!==TYPE){
    if(b.size!==p.bytes||await packApi.digest(b)!==p.sha256)failed++;
    else{
     const z=await choose(b,packApi.digest,p.sha256,{canCompress});
     check(!signal?.aborted,'圧縮を中止しました');
     if(z!==b){await adapter.putBlob(p.sha256,z);saved+=b.size-z.size;changed++}
    }
   }else{
    try{const raw=await unpack(b);if(raw.size!==p.bytes||await packApi.digest(raw)!==p.sha256)failed++}catch{failed++}
   }
   onProgress({done:++done,total:unique.length,saved,changed,failed});
  }
  return {done,saved,changed,failed};
 }
 return {...adapter,getBlob,putBlob,stats,optimize,compressionSupported:canCompress};
}
const api={TYPE,LIMIT,MIN_GAIN,supported,unpack,choose,wrap};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.OFFLINE_MAP_COMPRESSION=api;
})();
