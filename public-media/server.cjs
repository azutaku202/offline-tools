'use strict';
// Public delivery of approved originals, optionally through an isolated worker.
// The gateway accepts fixed video IDs, never arbitrary upstream URLs.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const ID=/^[A-Za-z0-9_-]{11}$/, HASH=/^[a-f0-9]{64}$/;
const ORIGIN='https://azutaku202.github.io', MIB=1048576;
function approvedOrigins(raw){
 if(!Array.isArray(raw)||raw.length>16)throw Error('Invalid publisher list');
 const origins=new Set();
 for(const entry of raw){
  if(typeof entry!=='string'||entry.length>200)throw Error('Invalid publisher');
  const u=new URL(entry);
  if(u.protocol!=='https:'||u.origin!==entry||u.username||u.password||u.port||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(u.hostname)||/^\d+(?:\.\d+)+$/.test(u.hostname)||/\.(?:local|localhost|internal|lan|test|invalid)$/.test(u.hostname)||/(?:^|\.)(?:youtube\.com|youtu\.be|googlevideo\.com|google\.com)$/.test(u.hostname))throw Error('Invalid publisher');
  origins.add(entry);
 }
 return origins;
}
function loadCatalog(root,{publishers=[],storageBytes=1024*MIB}={}){
 if(!Number.isSafeInteger(storageBytes)||storageBytes<1)throw Error('Invalid storage budget');
 const approved=approvedOrigins(publishers);
 const manifest=path.join(root,'catalog.json');
 const st=fs.lstatSync(manifest);
 if(!st.isFile()||st.isSymbolicLink()||st.size>2*MIB)throw Error('Invalid catalog');
 const rows=JSON.parse(fs.readFileSync(manifest,'utf8'));
 if(!Array.isArray(rows))throw Error('Invalid catalog');
 const catalog=new Map();let total=0;
 for(const r of rows){
  if(!r||typeof r.id!=='string'||!ID.test(r.id)||catalog.has(r.id)||typeof r.title!=='string'||!r.title.trim()||r.title.length>200||r.approved!==true||typeof r.rightsRecord!=='string'||!r.rightsRecord.trim()||r.rightsRecord.length>500)throw Error('Invalid approved item');
  if(r.publisher!==undefined){
   if(!approved.has(r.publisher)||!Number.isSafeInteger(r.size)||r.size<12)throw Error('Invalid approved publisher item');
   catalog.set(r.id,Object.freeze({id:r.id,title:r.title.trim(),publisher:r.publisher,size:r.size}));continue;
  }
  if(typeof r.sha256!=='string'||!HASH.test(r.sha256))throw Error('Invalid hosted media');
  const file=path.join(root,r.id+'.mp4'),fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  try{
   const s=fs.fstatSync(fd);
   if(!s.isFile()||!Number.isSafeInteger(s.size)||s.size<12||s.size>storageBytes-total)throw Error('Invalid media size');
   total+=s.size;
   const h=crypto.createHash('sha256'),buf=Buffer.alloc(65536);let n;
   while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));
   if(h.digest('hex')!==r.sha256)throw Error('Invalid media digest');
   catalog.set(r.id,Object.freeze({id:r.id,title:r.title.trim(),file,size:s.size,dev:s.dev,ino:s.ino,mtime:s.mtimeMs,ctime:s.ctimeMs}));
  }finally{fs.closeSync(fd)}
 }
 return catalog;
}
const month=now=>new Date(now).toISOString().slice(0,7);
function makeBudget(dir,{now=Date.now,limit=10*1024*MIB,dailyLimit=limit}={}){
 if(!Number.isSafeInteger(limit)||limit<1||!Number.isSafeInteger(dailyLimit)||dailyLimit<1||dailyLimit>limit)throw Error('Invalid budget');
 const file=path.join(dir,'budget.json'),lock=path.join(dir,'service.lock');
 const fd=fs.openSync(lock,'wx',0o600);
 let closed=false;
 function close(){if(!closed){closed=true;fs.closeSync(fd);fs.unlinkSync(lock)}}
 try{
  const s=fs.lstatSync(file);
  if(!s.isFile()||s.isSymbolicLink()||s.size>1024)throw Error('Invalid budget state');
  let state=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!/^\d{4}-\d{2}$/.test(state.month)||!Number.isSafeInteger(state.bytes)||state.bytes<0||(state.day!==undefined&&(!/^\d{4}-\d{2}-\d{2}$/.test(state.day)||!state.day.startsWith(state.month+'-')||!Number.isSafeInteger(state.dayBytes)||state.dayBytes<0||state.dayBytes>state.bytes))||(state.day===undefined&&state.dayBytes!==undefined))throw Error('Invalid budget state');
  function usage(){
   if(closed)throw Error('Budget unavailable');
   const time=now(),m=month(time),day=new Date(time).toISOString().slice(0,10);
   if(m<state.month||(state.day&&day<state.day))throw Error('Clock rollback');
   const used=m===state.month?state.bytes:0;
   // Legacy ledgers lack a day field. Charge the entire current month to today until rollover.
   const usedToday=state.day===day?state.dayBytes:!state.day?used:0;
   return {m,day,used,usedToday};
  }
  function remaining(){const {used,usedToday}=usage();return Math.max(0,Math.min(limit-used,dailyLimit-usedToday))}
  function reserve(bytes){
   if(!Number.isSafeInteger(bytes)||bytes<1)throw Error('Invalid reservation');
   const {m,day,used,usedToday}=usage();
   if(bytes>limit-used||bytes>dailyLimit-usedToday)return false;
   const next={month:m,bytes:used+bytes,day,dayBytes:usedToday+bytes},tmp=path.join(dir,'budget-'+crypto.randomBytes(12).toString('hex')+'.tmp');
   let f;
   try{
    f=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(f,JSON.stringify(next));fs.fsyncSync(f);fs.closeSync(f);f=undefined;
    fs.renameSync(tmp,file);const d=fs.openSync(dir,'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}
    state=next;return true;
   }catch(e){closed=true;throw e} // Fail closed; preserve lock for operator inspection.
   finally{if(f!==undefined)fs.closeSync(f);try{fs.unlinkSync(tmp)}catch{}}
  }
  return {reserve,remaining,close};
 }catch(e){close();throw e}
}
function createService({catalog,budget,enabled=true,now=Date.now,ondemand=false,workerFetch=globalThis.fetch}){
 let active=0,windowStart=0,requests=0;
 const server=http.createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Vary','Origin');
  const json=(status,value)=>{if(res.headersSent)return res.destroy();res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};
  try{
   if(req.headers.origin&&req.headers.origin!==ORIGIN)return json(403,{error:'Forbidden'});
   if(req.headers.origin===ORIGIN)res.setHeader('Access-Control-Allow-Origin',ORIGIN);
   if(!enabled)return json(503,{error:'Service unavailable'});
   const dynamic=/^\/v1\/ondemand\/([A-Za-z0-9_-]{11})\.mp4$/.exec(req.url||'');
   if((req.method!=='GET'&&!(req.method==='POST'&&dynamic))||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return json(405,{error:'Method not allowed'});
   const t=now();if(t-windowStart>=60000||t<windowStart){windowStart=t;requests=0}
   if(++requests>90){res.setHeader('Retry-After','60');return json(429,{error:'Busy'})}
   if(req.url==='/v1/health')return json(200,{protocol:1,...(ondemand?{ondemand:true}:{})});
   if(dynamic){
    if(!ondemand)return json(404,{error:'Not found'});
    if(req.method!=='POST')return json(405,{error:'POST required'});
    if(req.headers.origin!==ORIGIN)return json(403,{error:'Forbidden'});
    if(req.headers.range)return json(416,{error:'Full download only'});
    if(active>=2)return json(429,{error:'Busy'});
    const remaining=budget.remaining();if(remaining<1)return json(429,{error:'Transfer quota reached'});
    active++;
    const ac=new AbortController(),stop=()=>{if(!res.writableFinished)ac.abort()};
    res.once('close',stop);const timer=setTimeout(()=>ac.abort(),30*60*1000);timer.unref();
    let upstream;
    try{
     upstream=await workerFetch('http://ondemand:8081/v1/file/'+dynamic[1]+'.mp4',{method:'POST',redirect:'error',headers:{'X-Max-Bytes':String(remaining)},signal:ac.signal});
     if(upstream.status===429)return json(429,{error:'Busy'});
     if(upstream.status===422)return json(422,{error:'Video unavailable or not authorized'});
     const length=Number(upstream.headers.get('content-length')||0);
     if(!upstream.ok||upstream.status!==200||upstream.headers.get('content-type')!=='video/mp4'||!Number.isSafeInteger(length)||length<1||!upstream.body)return json(503,{error:'Worker unavailable'});
     if(!budget.reserve(length))return json(429,{error:'Transfer quota reached'});
     res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':String(length),'Content-Disposition':'attachment; filename="'+dynamic[1]+'.mp4"','Accept-Ranges':'none'});
     const {Transform}=require('node:stream');let transferred=0;
     const bound=new Transform({transform(chunk,encoding,cb){transferred+=chunk.length;cb(transferred>length?Error('Invalid worker size'):null,chunk)},flush(cb){cb(transferred===length?null:Error('Truncated worker response'))}});
     await pipeline(upstream.body,bound,res,{signal:ac.signal});
    }finally{
     clearTimeout(timer);res.removeListener('close',stop);ac.abort();try{await upstream?.body?.cancel()}catch{}active--;
    }
    return;
   }
   const match=/^\/v1\/(catalog|video)\/([A-Za-z0-9_-]{11})(\.mp4)?$/.exec(req.url||'');
   if(!match||((match[1]==='video')!==!!match[3]))return json(404,{error:'Not found'});
   const item=catalog.get(match[2]);
   if(!item&&ondemand&&match[1]==='catalog')return json(200,{id:match[2],title:'YouTube '+match[2],onDemand:true,size:null});
   if(!item)return json(404,{error:'Not found'});
   if(match[1]==='catalog')return json(200,{id:item.id,title:item.title,size:item.size,...(item.publisher?{publisher:item.publisher}:{})});
   if(item.publisher)return json(404,{error:'Publisher hosted'});
   if(req.headers.range)return json(416,{error:'Full download only'});
   if(active>=2)return json(429,{error:'Busy'});
   const fd=fs.openSync(item.file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
   let owns=true;
   try{
    const s=fs.fstatSync(fd);
    if(!s.isFile()||s.size!==item.size||s.dev!==item.dev||s.ino!==item.ino||s.mtimeMs!==item.mtime||s.ctimeMs!==item.ctime)return json(503,{error:'File unavailable'});
    if(!budget.reserve(item.size))return json(429,{error:'Transfer quota reached'});
    active++;
    const stream=fs.createReadStream(item.file,{fd,autoClose:true});owns=false;
    const abortTransfer=()=>{stream.destroy();res.destroy()};
    res.setTimeout(30000,abortTransfer);
    const timer=setTimeout(abortTransfer,30*60*1000);timer.unref();
    try{
     res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':String(item.size),'Content-Disposition':'attachment; filename="'+item.id+'.mp4"','Accept-Ranges':'none'});
     await pipeline(stream,res);
    }finally{clearTimeout(timer);res.setTimeout(0);active--}
   }finally{if(owns)fs.closeSync(fd)}
  }catch{if(res.headersSent)res.destroy();else json(503,{error:'Service unavailable'})}
 });
 server.maxConnections=24;server.keepAliveTimeout=5000;server.maxRequestsPerSocket=20;
 return server;
}
function quotaConfig(env){
 const read=(name,fallback)=>{
  const raw=env[name];
  if(raw===undefined||raw===''){if(fallback!==undefined)return fallback;throw Error('Verified free quota required: '+name)}
  if(typeof raw!=='string'||!/^[1-9][0-9]*$/.test(raw))throw Error('Invalid quota: '+name);
  const bytes=Number(raw)*1024*MIB;
  if(!Number.isSafeInteger(bytes)||bytes<1)throw Error('Invalid quota: '+name);
  return bytes;
 };
 const monthly=read('OFFLINE_MONTHLY_GIB'),daily=read('OFFLINE_DAILY_GIB',monthly),storageBytes=read('OFFLINE_STORAGE_GIB');
 if(daily>monthly)throw Error('Daily quota exceeds monthly quota');
 return {limit:monthly,dailyLimit:daily,storageBytes};
}
function start(){
 if(process.env.OFFLINE_PUBLIC_ENABLED!=='1')throw Error('Public service is disabled');
 const publishers=JSON.parse(process.env.OFFLINE_PUBLISHER_ORIGINS||'[]');
 const quota=quotaConfig(process.env);
 const catalog=loadCatalog('/media',{publishers,storageBytes:quota.storageBytes}),budget=makeBudget('/state',quota);
 const server=createService({catalog,budget,ondemand:process.env.OFFLINE_ONDEMAND_ENABLED==='1'});
 server.on('error',()=>{try{budget.close()}finally{process.exitCode=1}});
 server.listen(8080,'0.0.0.0');
 const shutdown=()=>{server.close(()=>{try{budget.close()}finally{process.exitCode=0}});server.closeAllConnections?.()};
 process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
}
if(require.main===module)start();
module.exports={loadCatalog,makeBudget,createService,month,quotaConfig};
