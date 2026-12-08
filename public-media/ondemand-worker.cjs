'use strict';
// Isolated on-demand public video worker. Optional operator channel scope; no public port.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{pipeline}=require('node:stream/promises');
const ID=/^[A-Za-z0-9_-]{11}$/,CHANNEL=/^UC[A-Za-z0-9_-]{22}$/;
function channels(raw){
 const arr=JSON.parse(raw??'[]');if(!Array.isArray(arr)||arr.length>10000||arr.some(x=>typeof x!=='string'||!CHANNEL.test(x)))throw Error('Invalid optional channel scope');
 return new Set(arr);
}
function scope(env){
 if(env.OFFLINE_ONDEMAND_AUTHORIZED!=='1')throw Error('On-demand service disabled');
 const approved=channels(env.OFFLINE_ONDEMAND_CHANNELS);
 if(!approved.size&&env.OFFLINE_ONDEMAND_SCOPE!=='public')throw Error('Explicit public scope or channel scope required');
 return approved;
}
function eligible(m,id,approved){
 return !!m&&m.id===id&&m.extractor_key==='Youtube'&&m.availability==='public'&&CHANNEL.test(m.channel_id||'')&&(!approved.size||approved.has(m.channel_id))&&['not_live','was_live'].includes(m.live_status)&&!m.is_live&&!m.is_upcoming&&m.has_drm!==true&&Number.isFinite(m.duration)&&m.duration>0&&Number(m.age_limit||0)<18;
}
function argv(id,folder,max,channel=null){
 if(typeof id!=='string'||!ID.test(id)||!Number.isSafeInteger(max)||max<1)throw Error('Invalid request');
 const base=['--ignore-config','--no-plugin-dirs','--no-cache-dir','--no-playlist','--no-cookies','--no-cookies-from-browser','--proxy','http://egress:3128','--socket-timeout','20','--retries','1','--fragment-retries','1','--no-progress','--no-warnings'];
 const url='https://www.youtube.com/watch?v='+id;
 if(!channel)return [...base,'--skip-download','--dump-single-json','--',url];
 if(!CHANNEL.test(channel))throw Error('Invalid channel');
 return [...base,'--match-filters','channel_id='+channel+' & availability=public & !is_live & !is_upcoming & !has_drm & age_limit<18','--max-filesize',String(max),'--format','b[ext=mp4][vcodec^=avc1][acodec^=mp4a][protocol=https]/bv[ext=mp4][vcodec^=avc1][protocol=https]+ba[ext=m4a][acodec^=mp4a][protocol=https]','--merge-output-format','mp4','--no-overwrites','--no-mtime','--output',path.join(folder,'media.%(ext)s'),'--',url];
}
function child(exe,args,folder,signal,cap=0){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(Error('Cancelled'));
  let proc,done=false,n=0,parts=[];
  const finish=(error,value)=>{if(done)return;done=true;signal.removeEventListener('abort',kill);error?reject(error):resolve(value)};
  const kill=()=>{if(proc?.pid)try{process.kill(-proc.pid,'SIGKILL')}catch{}};
  try{proc=spawn(exe,args,{cwd:folder,shell:false,detached:true,stdio:['ignore',cap?'pipe':'ignore','ignore'],env:{PATH:'/opt/venv/bin:/usr/local/bin:/usr/bin:/bin',HOME:folder,TMPDIR:folder,YTDLP_NO_PLUGINS:'1',PYTHONDONTWRITEBYTECODE:'1',LANG:'C.UTF-8'}})}catch(e){return finish(e)}
  proc.stdout?.on('data',b=>{n+=b.length;if(n>cap){kill();parts=[]}else if(n<=cap)parts.push(b)});
  proc.once('error',e=>finish(e));proc.once('close',code=>finish(signal.aborted||code!==0||n>cap?Error('Video unavailable'):null,Buffer.concat(parts)));
  signal.addEventListener('abort',kill,{once:true});if(signal.aborted)kill();
 });
}
async function acquire(id,folder,max,approved,signal){
 const meta=JSON.parse((await child('yt-dlp',argv(id,folder,max),folder,signal,8*1024*1024)).toString('utf8'));
 if(!eligible(meta,id,approved))throw Error('Unavailable or not authorized');
 await child('yt-dlp',argv(id,folder,max,meta.channel_id),folder,signal);
 const f=path.join(folder,'media.mp4'),s=fs.lstatSync(f);
 if(!s.isFile()||s.isSymbolicLink()||s.size<=0||s.size>max)throw Error('Invalid video');
 const check=JSON.parse((await child('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',f],folder,signal,1024*1024)).toString('utf8'));
 if(!check.streams?.some(x=>x.codec_type==='video'&&x.codec_name==='h264')||!check.streams?.some(x=>x.codec_type==='audio'&&x.codec_name==='aac')||!(Number(check.format?.duration)>0))throw Error('Unsupported video');
 return {file:f,size:s.size};
}
function createWorker({approved,root,maxBytes,fetchVideo=acquire}){
 if(!(approved instanceof Set)||!Number.isSafeInteger(maxBytes)||maxBytes<1)throw Error('Invalid worker configuration');
 let busy=false;
 const server=http.createServer({headersTimeout:5000,requestTimeout:10000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const fail=status=>{if(!res.headersSent)res.writeHead(status);res.end()};
  const id=/^\/v1\/file\/([A-Za-z0-9_-]{11})\.mp4$/.exec(req.url||'')?.[1];
  if(req.method!=='POST'||!id||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return fail(404);
  if(busy)return fail(429);
  busy=true;let folder;const ac=new AbortController(),cancel=()=>{if(!res.writableFinished)ac.abort()};
  res.once('close',cancel);const timer=setTimeout(()=>ac.abort(),28*60*1000);timer.unref();
  try{
   const requestMax=req.headers['x-max-bytes']===undefined?maxBytes:Number(req.headers['x-max-bytes']);
   if(!Number.isSafeInteger(requestMax)||requestMax<1)throw Error('Invalid byte budget');
   const free=fs.statfsSync(root);const available=Math.min(maxBytes,requestMax,Number(free.bavail)*Number(free.bsize));if(!Number.isSafeInteger(available)||available<1)throw Error('No space');
   folder=fs.mkdtempSync(path.join(root,'job-'));
   const item=await fetchVideo(id,folder,available,approved,ac.signal);
   if(ac.signal.aborted)throw Error('Cancelled');
   if(item.file!==path.join(folder,'media.mp4')||!Number.isSafeInteger(item.size)||item.size<1||item.size>available)throw Error('Invalid output');
   const fd=fs.openSync(item.file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);let owns=true;
   try{
    const s=fs.fstatSync(fd);if(!s.isFile()||s.size!==item.size)throw Error('Invalid file');
    const stream=fs.createReadStream(item.file,{fd,autoClose:true});owns=false;
    res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':String(item.size)});
    await pipeline(stream,res,{signal:ac.signal});
   }finally{if(owns)fs.closeSync(fd)}
  }catch{if(!res.headersSent&&!res.destroyed)fail(422);else res.destroy()}
  finally{clearTimeout(timer);res.removeListener('close',cancel);try{if(folder)fs.rmSync(folder,{recursive:true,force:true});busy=false}catch{server.close();}}
 });
 server.maxConnections=4;server.keepAliveTimeout=1000;return server;
}
if(require.main===module){
 const approved=scope(process.env),maxBytes=Number(process.env.OFFLINE_ONDEMAND_TMP_BYTES);
 createWorker({approved,root:'/work',maxBytes}).listen(8081,'0.0.0.0');
}
module.exports={channels,scope,eligible,argv,createWorker};
