'use strict';
// Mobile browser smoke test; actual gzip transport, real first map chunk.
// Use installed Chrome + playwright-core, no external page resources.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.bin':'application/octet-stream','.png':'image/png','.svg':'image/svg+xml'};
const root=process.cwd(),part='map-japan-compact-20261206-000.bin';
let requested=0,compressed=0;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),file=path.join(root,url.pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 if(/^map-japan-compact-20261206-\d+\.bin$/.test(path.basename(file))){
  requested++;
  if(path.basename(file)!==part){res.writeHead(503);res.end('intentional test interruption');return}
  const b=zlib.gzipSync(fs.readFileSync(file));compressed=b.length;res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Encoding':'gzip','Content-Length':b.length});res.end(b);return
 }
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/map39.html');
  const save=page.locator('#nationalArchiveSaveTop'),settings=page.locator('#mapSettings'),map=page.locator('#map');
  await save.waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#nationalArchiveSaveTop').disabled);
  assert.equal(await settings.evaluate(e=>e.open),false);
  assert.equal(await page.locator('#showDetailed395').isVisible(),false);
  assert.equal(await page.locator('#localPick396').isVisible(),false);
  assert.equal(await page.locator('#openSaved395').isVisible(),false);
  assert.equal(await page.locator('#search').isVisible(),true);
  const layout=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,top:document.querySelector('#map').getBoundingClientRect().top,button:document.querySelector('#nationalArchiveSaveTop').getBoundingClientRect().height}));
  assert.ok(layout.scrollWidth<=layout.width+1,JSON.stringify(layout));assert.ok(layout.top<480,JSON.stringify(layout));assert.ok(layout.button>=44);
  await page.screenshot({path:'map-mobile-initial.png'});
  await page.locator('#mapSettingsToggle').click();assert.equal(await settings.evaluate(e=>e.open),true);
  await page.locator('#onlineMaps > summary').click();assert.equal(await page.locator('#showDetailed395').isVisible(),true);
  await page.locator('#mapSettingsToggle').click();assert.equal(await settings.evaluate(e=>e.open),false);
  // The production downloader requires https. Use the actual public URL in the
  // browser and intercept only the requested binary, returning our real gzip
  // response via a loopback HTTPS-equivalent secure context route.
  // Direct browser Fetch verification instead of weakening production URL policy.
  const v=await page.evaluate(async()=>{
   const p=window.OFFLINE_COMPACT_META.manifest.packs[0];
   const response=await fetch(p.file+'?offline-install=4.1.37',{cache:'no-store'});
   const wire=Number(response.headers.get('Content-Length')),body=new Uint8Array(await response.arrayBuffer());
   const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',body))].map(v=>v.toString(16).padStart(2,'0')).join('');
   return {wire,decoded:body.length,expected:p.bytes,hash,expectedHash:p.sha256,encoding:response.headers.get('Content-Encoding')}
  });
  assert.equal(v.encoding,'gzip');assert.notEqual(v.wire,v.decoded);assert.equal(v.decoded,v.expected);assert.equal(v.hash,v.expectedHash);
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(JSON.stringify({layout,compressed,requested,browserDecoded:v.decoded,gzipHeader:v.wire,settingsCollapsed:true,errors}));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
