'use strict';
// Exercise the real production home in Chromium, rather than only testing a mock DOM.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.bin':'application/octet-stream'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://127.0.0.1'),file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res)});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 try{
  for(const [w,h,mobile,motion='reduce',scheme='light'] of [[320,568,true],[375,667,true,'reduce','dark'],[390,844,true],[430,932,true,'reduce','dark'],[844,390,true,'reduce','dark'],[768,1024,true],[1440,900,false],[390,844,true,'no-preference','dark'],[1440,900,false,'no-preference','dark']]){
   const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:motion,colorScheme:scheme});
   // Test a previously installed user's normal home, without a first-install banner.
   await context.addInitScript(()=>{localStorage.setItem('offline391-metadata-auto','deny')});
   await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await page.locator('.at-studio').waitFor({state:'visible',timeout:15000});
   // Exercise the existing first-run music consent rather than bypassing it.
   const consent=page.locator('#bgmConsent55[open]');
   if(await consent.count())await consent.getByRole('button',{name:'BGMなしで続ける',exact:true}).click();
   await page.locator('#bgmConsent55[open]').waitFor({state:'hidden'});
   await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
   if(w===320||w===390||w===1440)await page.screenshot({path:'atelier-'+w+'-'+motion+'.png'});
   const layout=await page.evaluate(()=>{const buttons=[...document.querySelectorAll('[data-at-tile]')];return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:innerHeight,buttons:buttons.map(x=>{const r=x.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,t=document.elementFromPoint(cx,cy);return {id:x.dataset.atTile,w:r.width,h:r.height,top:r.top,bottom:r.bottom,hit:!!t&&x.contains(t),hitTarget:t?.tagName+'#'+t?.id+'.'+String(t?.className).slice(0,80)}}),reduced:document.querySelector('.at-root').dataset.motion}});
   assert.equal(layout.buttons.length,6);assert.ok(layout.scrollWidth<=layout.width+1,JSON.stringify(layout));assert.ok(layout.buttons.every(x=>x.w>=44&&x.h>=44&&x.top>=0&&x.bottom<=h+2&&x.hit),JSON.stringify(layout));assert.equal(layout.reduced,motion==='reduce'?'off':'on');assert.ok(['spring','summer','autumn','winter'].includes(await page.locator('.at-root').getAttribute('data-season')));
   // Use the browser's resolved foreground and actual nearest opaque surface.
   const checkContrast=async(selector,min=4.5)=>{
    const rows=await page.evaluate(selector=>{
     const rgb=s=>(s.match(/[0-9.]+/g)||[]).map(Number);
     const lum=v=>v.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
     return [...document.querySelectorAll(selector)].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility==='visible').map(x=>{
      const st=getComputedStyle(x),fg=rgb(st.color);let bg=null,surface='',image=false;
      for(let n=x;n;n=n.parentElement){const s=getComputedStyle(n),p=rgb(s.backgroundColor);if(s.backgroundImage!=='none')image=true;if(p.length===3||p[3]===1){bg=p;surface=n.tagName+'.'+String(n.className).slice(0,80);break}}
      let ratio=0;if(bg&&fg.length>=3){const a=lum(fg),b=lum(bg);ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
      const parent=x.closest('button')||x.closest('header'),rect=x.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(x);const text=range.getBoundingClientRect(),pr=parent?.getBoundingClientRect();
      return {text:x.textContent.trim().slice(0,50),size:parseFloat(st.fontSize),ratio,surface,image,fg:st.color,bg,main:x.matches('.at-grid .at-tile-name'),utility:x.matches('.at-utility .at-tile-name'),fits:rect.width>0&&rect.height>0&&(!pr||text.left>=pr.left-2&&text.right<=pr.right+2&&text.top>=pr.top-2&&text.bottom<=pr.bottom+2)};
     });
    },selector);
    assert.ok(rows.length>0&&rows.every(x=>x.ratio>=min&&!x.image),JSON.stringify(rows));return rows;
   };
   const checkTypography=async()=>{const rows=await checkContrast('.at-wordmark strong,.at-grid .at-tile-name,.at-utility .at-tile-name,.at-lamp span,.at-clock-label,.at-clock-value,.at-scene-switch,.at-search span',7);assert.ok(rows.every(x=>x.fits&&x.size>=(x.main?(w>h&&h<=550?17:20):x.utility?17:13)),JSON.stringify(rows));return rows};
   await checkTypography();
   const lamp=page.locator('.at-lamp'),scene=page.locator('.at-scene-switch');
   await lamp.click();assert.equal(await lamp.getAttribute('aria-pressed'),'false');
   await scene.click();assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'morning');
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.at-studio').waitFor({state:'visible'});assert.equal(await lamp.getAttribute('aria-pressed'),'false');assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'morning');
   await checkTypography();await scene.click();assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'day');await checkTypography();await scene.click();assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'evening');await checkTypography();await scene.click();assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'night');await checkTypography();await lamp.click();await checkTypography();
   await scene.click();await scene.click();
   const measure=page.locator('[data-at-tile="measure"]');if(motion==='no-preference'&&!mobile){const box=await measure.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();assert.equal(await measure.getAttribute('data-pressed'),'true');await page.mouse.up()}else await measure.click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'計測');assert.equal(await page.locator('.at-root').getAttribute('data-paused'),'true');assert.equal(await page.locator('#olDialog').getAttribute('data-at-panel'),'measure');const rowType=await page.locator('#olDialog .ol-compact-copy strong').evaluateAll(nodes=>nodes.map(n=>({size:parseFloat(getComputedStyle(n).fontSize),height:n.clientHeight,width:n.clientWidth,scroll:n.scrollWidth})));assert.ok(rowType.every(x=>x.size>=18&&x.height>=22&&x.scroll<=x.width+2),JSON.stringify(rowType));await checkContrast('#olDialog .ol-sheet-head h2,#olDialog .ol-close,#olDialog .ol-compact-heading,#olDialog .ol-compact-copy strong,#olDialog .ol-compact-chevron',7);
   await page.locator('#olDialog .ol-close').click();await page.waitForFunction(()=>document.querySelector('.at-root').dataset.paused==='false');await page.locator('[data-at-tile="tools"]').click();await page.locator('#olDialog[open]').waitFor();await page.locator('[data-at-entry="date"]').click();await page.locator('#detail').waitFor({state:'visible'});await page.locator('#back').click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'便利ツール');assert.equal(await page.evaluate(()=>document.activeElement?.dataset.atEntry),'date');await page.locator('#olDialog .ol-close').click();assert.equal(await page.evaluate(()=>document.activeElement?.dataset.atTile),'tools');await page.locator('[data-at-tile="settings"]').click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'設定');await checkContrast('#olDialog .ol-sheet-head h2,#olDialog .ol-compact-copy strong,#olDialog .ol-close',7);await page.locator('#olDialog .ol-close').click();
   await page.locator('.at-search').click();await page.locator('#olDialog input[type=search]').fill('ＱＲ');assert.ok(await page.locator('#olDialog .ol-compact-row').count()>0);assert.ok(await page.locator('#olDialog input[type=search]').evaluate(x=>parseFloat(getComputedStyle(x).fontSize)>=18));await checkContrast('#olDialog .ol-search-input,#olDialog .ol-compact-copy strong,#olDialog .ol-compact-copy small',7);await page.locator('#olDialog .ol-close').click();
   await page.locator('[data-at-tile="disaster"]').click();await page.locator('#detail').waitFor({state:'visible'});assert.equal(await page.locator('#olDialog').evaluate(x=>x.open),false);
   if(w===390){await page.goto(origin+'/tools.html#qr',{waitUntil:'domcontentloaded'});await page.locator('button[data-tab=qr][aria-pressed=true]').waitFor();await checkContrast('body>nav button,#qrText,#qrMake,#qrSave',4.5);await page.locator('button[data-tab=image]').click();await page.locator('button[data-tab=image][aria-pressed=true]').waitFor();await checkContrast('body>nav button,#imageWidth,#imageFormat,#imageApply,#imageSave',4.5)}
   assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({viewport:w+'x'+h,motion,scheme,layout,checks:'pass'}));await context.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
