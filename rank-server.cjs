'use strict';
// No dependency, no paid services. Run: node rank-server.cjs
// Public deployment: put HTTPS reverse proxy in front; keep OFFLINE_RANK_DATA outside the repository.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {create}=require('./rank-core73.cjs');
const root=__dirname,data=path.resolve(process.env.OFFLINE_RANK_DATA||path.join(require('node:os').homedir(),'.offline-rank73','ledger.json'));
fs.mkdirSync(path.dirname(data),{recursive:true,mode:0o700});
let db={accounts:{},matches:{}};if(fs.existsSync(data))db=JSON.parse(fs.readFileSync(data,'utf8'));
const options={random:n=>crypto.randomBytes(n).toString('hex'),hash:t=>crypto.createHash('sha256').update(t).digest('hex')};
const origin=process.env.OFFLINE_RANK_ORIGIN||'',port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';
const limits=new Map();const writeOps=new Set(['register','update','delete','report']);
function save(next){const tmp=data+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600});fs.renameSync(tmp,data)}
function json(res,code,obj){res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj))}
const manifest=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));const staticFiles=new Set(manifest.files.map(s=>s==='./'?'index.html':s.slice(2)).concat(['latest.json','install.html']));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');const url=new URL(req.url,'http://local'),route=url.pathname;
 if(!route.startsWith('/api/rank/')){
  if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;return res.end()}
  let file;try{file=decodeURIComponent(route.slice(1))||'index.html'}catch{res.statusCode=400;return res.end()}
  if(!staticFiles.has(file)){res.statusCode=404;return res.end('Not found')}
  const p=path.resolve(root,file);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.statusCode=404;return res.end('Not found')}
  res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.setHeader('Content-Length',fs.statSync(p).size);if(req.method==='HEAD')return res.end();return fs.createReadStream(p).pipe(res)
 }
 const incoming=req.headers.origin||'';if(origin&&incoming===origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type')}
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
 if(req.method!=='POST')return json(res,405,{error:'POST only'});
 const now=Date.now(),key=req.socket.remoteAddress||'unknown';if(limits.size>3000)for(const [k,v] of limits)if(now-v.at>60000)limits.delete(k);
 const op=route.slice('/api/rank/'.length);let lim=limits.get(key);if(!lim||now-lim.at>60000){lim={at:now,n:0,reg:0};limits.set(key,lim)}
 if(++lim.n>120||op==='register'&&++lim.reg>6)return json(res,429,{error:'通信回数の上限に達しました'});
 try{if(!String(req.headers['content-type']||'').startsWith('application/json'))return json(res,415,{error:'JSON only'});let raw='',bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>8192){json(res,413,{error:'データが大きすぎます'});req.destroy();return}raw+=chunk.toString('utf8')}const body=JSON.parse(raw||'{}');const next=writeOps.has(op)?structuredClone(db):db,answer=create(next,options).dispatch(op,body);if(writeOps.has(op)){save(next);db=next}return json(res,200,answer)}catch(err){return json(res,err.status||400,{error:err.status?err.message:'ランキング処理に失敗しました'})}
}).listen(port,host,()=>console.log('OFFLINE ranking: http://'+host+':'+port+' (HTTPS required for public deployment)'));
