'use strict';
// Node.js 22+; only for downloads permitted by the source and rights holder.
const http=require('node:http'),https=require('node:https'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{pipeline}=require('node:stream/promises');
const FORMATS={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg'};
const ID=/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
const validId=v=>typeof v==='string'&&ID.test(v),fail=(s,status=400)=>Object.assign(new Error(s),{status});
function privateIPv4(s){const a=String(s).split('.');return a.length===4&&a.every(x=>/^(0|[1-9]\d{0,2})$/.test(x)&&+x<=255)&&(+a[0]===10||(+a[0]===172&&+a[1]>=16&&+a[1]<=31)||(+a[0]===192&&+a[1]===168))}
function source(value){if(typeof value!=='string'||value.length>8192)throw fail('URLが不正です');let u;try{u=new URL(value.trim())}catch{throw fail('HTTPS URLを入力してください')}const host=u.hostname.toLowerCase().replace(/\.$/,'');if(u.protocol!=='https:'||u.username||u.password||u.port||! /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)||/^\d+(?:\.\d+)+$/.test(host)||/\.(?:local|localhost|internal|lan|test|invalid)$/.test(host))throw fail('認証情報を含まない公開HTTPS URLを入力してください');u.hash='';return u.href}
function atomic(file,data){const temp=file+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(data),{mode:0o600});fs.renameSync(temp,file)}finally{try{fs.unlinkSync(temp)}catch{}}}
function port(v,fallback){const n=Number(v??fallback);if(!Number.isInteger(n)||n<0||n>65535)throw Error('ポート番号が不正です');return n}
function runChild(exe,args,{signal,onLine=()=>{},capture=false}={}){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(Error('中止しました'));
  let child,stdout='',remainder='',settled=false,forceTimer;
  const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(forceTimer);signal?.removeEventListener('abort',stop);error?reject(error):resolve(value)};
  function kill(force=false){if(!child?.pid)return;try{if(process.platform==='win32'){const killer=spawn('taskkill',['/PID',String(child.pid),'/T',...(force?['/F']:[])],{windowsHide:true,stdio:'ignore',shell:false});killer.on('error',()=>{try{child.kill()}catch{}});killer.unref()}else process.kill(-child.pid,force?'SIGKILL':'SIGTERM')}catch{try{child.kill()}catch{}}}
  function stop(){kill();forceTimer=setTimeout(()=>kill(true),3000);forceTimer.unref?.()}
  try{child=spawn(exe,args,{shell:false,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']})}catch(e){return finish(e)}
  child.stdout.on('data',b=>{if(capture){stdout+=b.toString();if(stdout.length>1024*1024){kill(true);finish(Error('検証情報が大きすぎます'))}}else feed(b)});child.stderr.on('data',feed);
  function feed(b){remainder+=b.toString();const lines=remainder.split(/[\r\n]+/);remainder=(lines.pop()||'').slice(-4096);for(const l of lines)onLine(l.slice(0,4096))}
  child.on('error',e=>finish(Error(e.code==='ENOENT'?exe+' が見つかりません。インストールとPATHを確認してください。':'処理を起動できません: '+e.code)));
  child.on('close',code=>finish(signal?.aborted?Error('中止しました'):code===0?null:Error(exe+' が正常終了しませんでした (終了コード '+code+')'),stdout));
  signal?.addEventListener('abort',stop,{once:true});if(signal?.aborted)stop();
 });
}
async function acquire(job,folder,signal,report,options){
 const args=['--ignore-config','--no-plugin-dirs','--no-cache-dir','--no-playlist','--no-overwrites','--no-mtime','--newline','--progress','--windows-filenames','--match-filters','!is_live','--format','bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*[ext=webm]+ba[ext=webm]/b[ext=webm]/b[ext=mov]/b[ext=m4v]/b[ext=ogv]','--merge-output-format','mp4/webm','--output',path.join(folder,'%(title).140B [%(id)s].%(ext)s'),'--',job.url];
 await runChild(options.ytdlp||'yt-dlp',args,{signal,onLine:l=>{const m=l.match(/\b(\d+(?:\.\d+)?)%/);if(m)report('PCで取得中 '+m[1]+'%');else if(l.includes('[Merger]'))report('映像と音声を再エンコードせず結合中')}});
}
async function verifyFile(file,signal,options){const out=await runChild(options.ffprobe||'ffprobe',['-v','error','-show_entries','stream=codec_type,codec_name:format=duration','-of','json',file],{signal,capture:true});let j;try{j=JSON.parse(out)}catch{throw Error('動画情報を検証できません')}if(!j.streams?.some(s=>s.codec_type==='video'&&s.codec_name&&s.codec_name!=='unknown')||!(Number(j.format?.duration)>0))throw Error('再生できる動画ファイルではありません')}
function createWorker(options={}){
 const root=path.resolve(options.dir||process.env.OFFLINE_PC_DIR||path.join(os.homedir(),'.offline-pc')),meta=path.join(root,'jobs'),work=path.join(root,'work'),exportsDir=path.join(root,'exports'),lockFile=path.join(root,'worker.lock');
 for(const d of [root,meta,work,exportsDir])fs.mkdirSync(d,{recursive:true,mode:0o700});
 let lock;try{lock=fs.openSync(lockFile,'wx',0o600);fs.writeFileSync(lock,String(process.pid))}catch(e){if(lock!==undefined){try{fs.closeSync(lock);fs.unlinkSync(lockFile)}catch{}}throw Error('既に起動中か、前回のロックが残っています: '+lockFile+'。他のプロセスが停止していることを確認してください。')}
 const jobs=new Map(),stateFile=id=>path.join(meta,id+'.json');let closed=false,active=null,pumpPromise=null;
 function persist(j){j.updated=Date.now();atomic(stateFile(j.id),j)}
 function set(j,status,message){j.status=status;j.message=message;persist(j)}
 function snapshot(j){return {id:j.id,url:j.url,status:j.status,message:j.message,created:j.created,updated:j.updated,files:j.files||[]}}
 try{for(const f of fs.readdirSync(meta)){if(!f.endsWith('.json')||!validId(f.slice(0,-5)))continue;try{const j=JSON.parse(fs.readFileSync(path.join(meta,f),'utf8'));if(j.id!==f.slice(0,-5)||source(j.url)!==j.url)continue;if(j.status==='running'||j.status==='queued'){j.status='cancelled';j.message='前回の処理は中断されました。必要なら再取得してください。';persist(j)}jobs.set(j.id,j)}catch{}}}catch(e){fs.closeSync(lock);fs.unlinkSync(lockFile);throw e}
 function get(id){if(!validId(id)||!jobs.has(id))throw fail('処理が見つかりません',404);return jobs.get(id)}
 function clean(dir){fs.rmSync(dir,{recursive:true,force:true})}
 function submit(input){
  if(closed)throw fail('サービス停止中',503);
  if(input?.permission!==true)throw fail('保存許可と利用条件の確認が必要です');
  const url=source(input.url),id=input.id||crypto.randomUUID();if(!validId(id))throw fail('処理IDが不正です');
  let j=jobs.get(id);if(j){if(j.url!==url)throw fail('処理IDが重複しています',409);if(input.retry===true&&['error','cancelled'].includes(j.status)){if(active?.id===id)throw fail('中止処理中です',409);j.files=[];set(j,'queued','取得待ち');schedule()}return snapshot(j)}
  j={id,url,status:'queued',message:'取得待ち',created:Date.now(),files:[]};persist(j);jobs.set(id,j);schedule();return snapshot(j);
 }
 function schedule(){if(closed||pumpPromise)return;pumpPromise=Promise.resolve().then(pump).catch(e=>{options.log?.('動画処理エラー: '+e.message)}).finally(()=>{pumpPromise=null;if(!closed&&[...jobs.values()].some(j=>j.status==='queued'))schedule()})}
 async function pump(){
  while(!closed){const j=[...jobs.values()].find(x=>x.status==='queued');if(!j)break;
   const ac=new AbortController(),folder=path.join(work,j.id),out=path.join(exportsDir,j.id);active={id:j.id,ac};let diskTimer=null;
   try{set(j,'running','取得準備中');clean(folder);fs.mkdirSync(folder,{mode:0o700});
    const checkDisk=()=>{try{const s=fs.statfsSync(root);if(Number(s.bavail)*Number(s.bsize)<128*1024*1024){j.message='PCの空き容量が不足しています';ac.abort()}}catch{}};
    checkDisk();diskTimer=setInterval(checkDisk,2000);diskTimer.unref?.();if(ac.signal.aborted)throw Error('空き容量不足');
    await (options.acquire||acquire)(j,folder,ac.signal,m=>{j.message=m},options);
    if(ac.signal.aborted)throw Error('中止しました');j.message='取得した動画の形式を確認中';
    const files=[];for(const ent of fs.readdirSync(folder,{withFileTypes:true})){if(!ent.isFile())continue;const ext=path.extname(ent.name).slice(1).toLowerCase(),type=FORMATS[ext];if(!type)continue;const f=path.join(folder,ent.name),st=fs.lstatSync(f);if(!st.isFile()||st.isSymbolicLink()||!Number.isSafeInteger(st.size)||st.size<=0)continue;await (options.verify||verifyFile)(f,ac.signal,options);if(ac.signal.aborted)throw Error('中止しました');files.push({index:files.length,name:ent.name,type,size:st.size})}
    if(!files.length)throw Error('対応する動画ファイルを取得できませんでした');if(fs.existsSync(out))throw Error('出力済みフォルダが残っています。既存のファイルを確認してください');
    const keep=new Set(files.map(x=>x.name));for(const ent of fs.readdirSync(folder)){if(!keep.has(ent))clean(path.join(folder,ent))}
    fs.renameSync(folder,out);j.files=files;set(j,'done',files.length+'件を取得しました');
   }catch(e){try{clean(folder)}catch{}j.files=[];set(j,ac.signal.aborted?'cancelled':'error',ac.signal.aborted?'中止しました。PCの空き容量も確認してください。':String(e.message||e).slice(0,400))}
   finally{clearInterval(diskTimer);active=null}
  }
 }
 function cancel(id){const j=get(id);if(j.status==='queued')set(j,'cancelled','中止しました');else if(j.status==='running'&&active?.id===id){j.message='中止中';active.ac.abort()}return snapshot(j)}
 function remove(id){const j=get(id);if(['queued','running'].includes(j.status)||active?.id===id)throw fail('処理中のため削除できません',409);clean(path.join(exportsDir,id));clean(path.join(work,id));fs.unlinkSync(stateFile(id));jobs.delete(id)}
 function file(id,index){const j=get(id);if(j.status!=='done')throw fail('動画の取得が完了していません',409);const f=j.files.find(x=>x.index===index);if(!f||path.basename(f.name)!==f.name||!FORMATS[path.extname(f.name).slice(1).toLowerCase()])throw fail('動画が見つかりません',404);const p=path.join(exportsDir,id,f.name),st=fs.lstatSync(p);if(!st.isFile()||st.isSymbolicLink()||st.size!==f.size)throw fail('PC側のファイルが変更されています',409);return {...f,path:p}}
 async function close(){if(closed)return;closed=true;active?.ac.abort();try{for(const j of jobs.values())if(j.status==='queued'){try{set(j,'cancelled','サービスを停止しました')}catch{}}await pumpPromise}finally{fs.closeSync(lock);fs.unlinkSync(lockFile)}}
 return {root,exportsDir,submit,get:id=>snapshot(get(id)),list:()=>[...jobs.values()].map(snapshot).sort((a,b)=>b.created-a.created),cancel,remove,file,close};
}
function openBrowser(url){
 const cmd=process.platform==='darwin'?'open':process.platform==='win32'?'rundll32.exe':'xdg-open';
 const args=process.platform==='win32'?['url.dll,FileProtocolHandler',url]:[url];
 try{const child=spawn(cmd,args,{shell:false,windowsHide:true,stdio:'ignore',detached:true});child.on('error',()=>{});child.unref()}catch{}
}
async function jsonBody(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw fail('JSONを指定してください',415);
 let n=0;const chunks=[];for await(const b of req){n+=b.length;if(n>32768)throw fail('要求が大きすぎます',413);chunks.push(b)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail('JSONが不正です')}
}
function listen(server,host,p){return new Promise((ok,no)=>{server.once('error',no);server.listen(p,host,()=>{server.removeListener('error',no);ok(server.address().port)})})}
function endServer(s){return new Promise(ok=>{if(!s?.listening)return ok();s.close(()=>ok());s.closeAllConnections?.()})}
async function startCompanion(options={}){
 const worker=createWorker(options);let local=null,lan=null;
 try{
  const tf=path.join(worker.root,'token');let token=options.token||process.env.OFFLINE_PC_TOKEN;
  if(!token){try{token=fs.readFileSync(tf,'utf8').trim()}catch(e){if(e.code!=='ENOENT')throw e;token=crypto.randomBytes(32).toString('hex');fs.writeFileSync(tf,token+'\n',{mode:0o600,flag:'wx'})}}
  if(!/^[a-f0-9]{64}$/i.test(token))throw Error('接続キーは64桁の16進数が必要です');
  const eq=(s,t=token)=>typeof s==='string'&&typeof t==='string'&&Buffer.byteLength(s)===Buffer.byteLength(t)&&crypto.timingSafeEqual(Buffer.from(s),Buffer.from(t));
  const session=crypto.randomBytes(32).toString('hex'),pairFile=path.join(worker.root,'paired-device.json');let ticket=null;
  function issueTicket(){ticket={value:crypto.randomBytes(32).toString('hex'),expires:Date.now()+5*60*1000};return ticket.value}
  function getPair(){try{const j=JSON.parse(fs.readFileSync(pairFile,'utf8'));if(typeof j.secret==='string'&&/^[a-f0-9]{32}$/.test(j.secret))return j.secret;throw Error('登録データが不正です')}catch(e){if(e.code==='ENOENT')return null;throw e}}
  function putPair(secret){if(typeof secret!=='string'||! /^[a-f0-9]{32}$/.test(secret))throw fail('端末登録情報が不正です');atomic(pairFile,{secret,registered:Date.now()})}
  let lp=port(options.port??process.env.OFFLINE_PC_PORT,17844),hp=port(options.lanPort??process.env.OFFLINE_PC_LAN_PORT,17845),host=options.lanHost||process.env.OFFLINE_PC_LAN_HOST;
  const cert=options.cert||process.env.OFFLINE_PC_CERT,key=options.key||process.env.OFFLINE_PC_KEY;
  if((host||cert||key)&&(!privateIPv4(host)||!cert||!key))throw Error('LAN HTTPSにはプライベートIPv4、信頼済み証明書、秘密鍵の指定が必要です');
  function handler(isLan){return async(req,res)=>{
   const base=isLan?'https://'+host+':'+hp:'http://127.0.0.1:'+lp,expectedHost=new URL(base).host,origin=req.headers.origin;
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
   const json=(code,value)=>{if(res.headersSent)return res.destroy();res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};
   try{
    if(req.headers.host!==expectedHost)throw fail('Hostが一致しません',403);
    const allowed=origin===base||(isLan&&origin==='https://azutaku202.github.io');
    if(origin&&!allowed)throw fail('許可されていないオリジンです',403);
    if(allowed){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Expose-Headers','Content-Length, Content-Type')}
    if(req.method==='OPTIONS'){if(!allowed)throw fail('許可されていないオリジンです',403);res.setHeader('Access-Control-Allow-Methods','GET,POST,DELETE,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');if(isLan&&req.headers['access-control-request-private-network']==='true')res.setHeader('Access-Control-Allow-Private-Network','true');res.writeHead(204);return res.end()}
    const u=req.url||'';if(!u.startsWith('/')||u.startsWith('//')||u.includes('?'))throw fail('無効なパス',404);
    if(!isLan&&req.method==='GET'&&(u==='/'||u==='/app.js'||u==='/pc-link.js'||u==='/peerjs.js'||u==='/quick-link.js')){res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self' https://0.peerjs.com wss://0.peerjs.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");res.writeHead(200,{'Content-Type':u==='/'?'text/html; charset=utf-8':'application/javascript; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,({'/':'ui.html','/app.js':'ui.js','/pc-link.js':'pc-link.js','/peerjs.js':'peerjs-1.5.5.min.js','/quick-link.js':'quick-link.js'})[u])))}
    if(!isLan&&req.method==='POST'&&u==='/v1/local-session'){
     if(origin!==base)throw fail('PC操作画面から接続してください',403);
     const j=await jsonBody(req);if(!ticket||Date.now()>ticket.expires||!eq(j?.ticket,ticket.value))throw fail('起動時の認証リンクが期限切れです',401);
     ticket=null;return json(200,{session});
    }
    const auth=String(req.headers.authorization||'').replace(/^Bearer /,'');
    if(!eq(auth)&&!( !isLan&&eq(auth,session)))throw fail('接続キーが正しくありません',401);
    if(!isLan&&u==='/v1/local-pair'){
     if(req.method==='GET')return json(200,{secret:getPair()});
     if(origin!==base)throw fail('PC操作画面から変更してください',403);
     if(req.method==='POST'){const j=await jsonBody(req);putPair(j?.secret);return json(200,{registered:true})}
     if(req.method==='DELETE'){try{fs.unlinkSync(pairFile)}catch(e){if(e.code!=='ENOENT')throw e}return json(200,{registered:false})}
     throw fail('見つかりません',404)
    }
    if(req.method==='GET'&&u==='/v1/health')return json(200,{protocol:1,platform:process.platform,deviceName:String(process.env.OFFLINE_PC_NAME||os.hostname()).replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,80)});
    if(req.method==='GET'&&u==='/v1/jobs')return json(200,{jobs:worker.list()});
    if(req.method==='POST'&&u==='/v1/jobs'){
     if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw fail('JSONを指定してください',415);
     const chunks=[];let n=0;for await(const b of req){n+=b.length;if(n>32768){req.destroy();return}chunks.push(b)}
     let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail('JSONが不正です')}return json(200,worker.submit(data))
    }
    const m=/^\/v1\/jobs\/([a-f0-9-]+)(?:\/(cancel|files\/(\d+)))?$/i.exec(u);if(!m||!validId(m[1]))throw fail('見つかりません',404);
    if(req.method==='GET'&&!m[2])return json(200,worker.get(m[1]));
    if(req.method==='POST'&&m[2]==='cancel')return json(200,worker.cancel(m[1]));
    if(req.method==='DELETE'&&!m[2]){worker.remove(m[1]);return json(200,{deleted:true})}
    if(req.method==='GET'&&m[3]!==undefined){const f=worker.file(m[1],Number(m[3]));res.writeHead(200,{'Content-Type':f.type,'Content-Length':String(f.size),'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name)});await pipeline(fs.createReadStream(f.path),res).catch(()=>res.destroy());return}
    throw fail('見つかりません',404);
   }catch(e){json(e.status||500,{error:e.status?e.message:'PC側の処理に失敗しました。保存領域・接続状態を確認してください。'})}
  }}
  local=http.createServer(handler(false));lp=await listen(local,'127.0.0.1',lp);
  if(host){lan=https.createServer({cert:fs.readFileSync(cert),key:fs.readFileSync(key),minVersion:'TLSv1.2'},handler(true));hp=await listen(lan,host,hp)}
  const localURL='http://127.0.0.1:'+lp;let closing=null;return {worker,token,localURL,launchURL(){return localURL+'/#login='+issueTicket()},lanURL:host?'https://'+host+':'+hp:null,exportsDir:worker.exportsDir,close(){return closing||(closing=Promise.all([endServer(local),endServer(lan),worker.close()]))}};
 }catch(e){await Promise.all([endServer(local),endServer(lan),worker.close()]);throw e}
}
module.exports={startCompanion,createWorker,source,privateIPv4};
if(require.main===module)(async()=>{try{const app=await startCompanion();console.log('OFFLINE PC Companion');const launch=app.launchURL();console.log('PC操作画面（自動認証・5分間有効）: '+launch);console.log('手動接続キーは本人のPCだけで使用してください: '+app.token);if(process.env.OFFLINE_PC_NO_BROWSER!=='1')openBrowser(launch);console.log('保存先: '+app.exportsDir);if(app.lanURL)console.log('OFFLINE HTTPS接続先: '+app.lanURL);else console.log('iPhone連携: PC操作画面の「iPhoneと接続」を使用（LAN HTTPS設定不要）');let stopping=false;const stop=async()=>{if(stopping)return;stopping=true;await app.close();process.exitCode=0};process.on('SIGINT',stop);process.on('SIGTERM',stop)}catch(e){console.error(e.message);process.exitCode=1}})();
