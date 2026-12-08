'use strict';
// Public delivery of operator-approved original files. No remote URL fetching,
// account cookies, subprocess execution, or user-upload endpoint.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const ID=/^[A-Za-z0-9_-]{11}$/, HASH=/^[a-f0-9]{64}$/;
const ORIGIN='https://azutaku202.github.io', MIB=1048576;
function loadCatalog(root){
 const manifest=path.join(root,'catalog.json');
 const st=fs.lstatSync(manifest);
 if(!st.isFile()||st.isSymbolicLink()||st.size>128*1024)throw Error('Invalid catalog');
 const rows=JSON.parse(fs.readFileSync(manifest,'utf8'));
 if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid catalog');
 const catalog=new Map();let total=0;
 for(const r of rows){
  if(!r||typeof r.id!=='string'||!ID.test(r.id)||catalog.has(r.id)||typeof r.title!=='string'||!r.title.trim()||r.title.length>200||typeof r.sha256!=='string'||!HASH.test(r.sha256)||r.approved!==true||typeof r.rightsRecord!=='string'||!r.rightsRecord.trim()||r.rightsRecord.length>500)throw Error('Invalid approved item');
  const file=path.join(root,r.id+'.mp4'),fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  try{
   const s=fs.fstatSync(fd);
   if(!s.isFile()||s.size<12||s.size>64*MIB||(total+=s.size)>1024*MIB)throw Error('Invalid media size');
   const h=crypto.createHash('sha256'),buf=Buffer.alloc(65536);let n;
   while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));
   if(h.digest('hex')!==r.sha256)throw Error('Invalid media digest');
   catalog.set(r.id,Object.freeze({id:r.id,title:r.title.trim(),file,size:s.size,dev:s.dev,ino:s.ino,mtime:s.mtimeMs,ctime:s.ctimeMs}));
  }finally{fs.closeSync(fd)}
 }
 return catalog;
}
const month=now=>new Date(now).toISOString().slice(0,7);
function makeBudget(dir,{now=Date.now,limit=10*1024*MIB}={}){
 if(!Number.isSafeInteger(limit)||limit<1||limit>100*1024*MIB)throw Error('Invalid budget');
 const file=path.join(dir,'budget.json'),lock=path.join(dir,'service.lock');
 const fd=fs.openSync(lock,'wx',0o600);
 let closed=false;
 function close(){if(!closed){closed=true;fs.closeSync(fd);fs.unlinkSync(lock)}}
 try{
  const s=fs.lstatSync(file);
  if(!s.isFile()||s.isSymbolicLink()||s.size>1024)throw Error('Invalid budget state');
  let state=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!/^\d{4}-\d{2}$/.test(state.month)||!Number.isSafeInteger(state.bytes)||state.bytes<0)throw Error('Invalid budget state');
  function reserve(bytes){
   if(closed||!Number.isSafeInteger(bytes)||bytes<1)throw Error('Invalid reservation');
   const m=month(now());
   if(m<state.month)throw Error('Clock rollback');
   const used=m===state.month?state.bytes:0;
   if(used+bytes>limit)return false;
   const next={month:m,bytes:used+bytes},tmp=path.join(dir,'budget-'+crypto.randomBytes(12).toString('hex')+'.tmp');
   let f;
   try{
    f=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(f,JSON.stringify(next));fs.fsyncSync(f);fs.closeSync(f);f=undefined;
    fs.renameSync(tmp,file);const d=fs.openSync(dir,'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}
    state=next;return true;
   }catch(e){closed=true;throw e} // Fail closed; preserve lock for operator inspection.
   finally{if(f!==undefined)fs.closeSync(f);try{fs.unlinkSync(tmp)}catch{}}
  }
  return {reserve,close};
 }catch(e){close();throw e}
}
function createService({catalog,budget,enabled=true,now=Date.now}){
 let active=0,windowStart=0,requests=0;
 const server=http.createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Vary','Origin');
  const json=(status,value)=>{if(res.headersSent)return res.destroy();res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};
  try{
   if(req.headers.origin&&req.headers.origin!==ORIGIN)return json(403,{error:'Forbidden'});
   if(req.headers.origin===ORIGIN)res.setHeader('Access-Control-Allow-Origin',ORIGIN);
   if(!enabled)return json(503,{error:'Service unavailable'});
   if(req.method!=='GET'||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return json(405,{error:'GET only'});
   const t=now();if(t-windowStart>=60000||t<windowStart){windowStart=t;requests=0}
   if(++requests>90){res.setHeader('Retry-After','60');return json(429,{error:'Busy'})}
   if(req.url==='/v1/health')return json(200,{protocol:1});
   const match=/^\/v1\/(catalog|video)\/([A-Za-z0-9_-]{11})(\.mp4)?$/.exec(req.url||'');
   if(!match||((match[1]==='video')!==!!match[3]))return json(404,{error:'Not found'});
   const item=catalog.get(match[2]);if(!item)return json(404,{error:'Not found'});
   if(match[1]==='catalog')return json(200,{id:item.id,title:item.title,size:item.size});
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
    const timer=setTimeout(()=>{stream.destroy();res.destroy()},180000);timer.unref();
    try{
     res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':String(item.size),'Content-Disposition':'attachment; filename="'+item.id+'.mp4"','Accept-Ranges':'none'});
     await pipeline(stream,res);
    }finally{clearTimeout(timer);active--}
   }finally{if(owns)fs.closeSync(fd)}
  }catch{if(res.headersSent)res.destroy();else json(503,{error:'Service unavailable'})}
 });
 server.maxConnections=24;server.keepAliveTimeout=5000;server.maxRequestsPerSocket=20;
 return server;
}
function start(){
 if(process.env.OFFLINE_PUBLIC_ENABLED!=='1')throw Error('Public service is disabled');
 const catalog=loadCatalog('/media'),budget=makeBudget('/state');
 const server=createService({catalog,budget});
 server.on('error',()=>{try{budget.close()}finally{process.exitCode=1}});
 server.listen(8080,'0.0.0.0');
 const shutdown=()=>{server.close(()=>{try{budget.close()}finally{process.exitCode=0}});server.closeAllConnections?.()};
 process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
}
if(require.main===module)start();
module.exports={loadCatalog,makeBudget,createService,month};
