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
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(2026,11,9,8,0));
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
   const checkTypography=async()=>{const rows=await checkContrast('.at-wordmark strong,.at-grid .at-tile-name,.at-utility .at-tile-name,.at-clock-value,.at-search span',7);assert.ok(rows.every(x=>x.fits&&x.size>=(x.main?(w>h&&h<=550?17:20):x.utility?17:13)),JSON.stringify(rows));return rows};
   await checkTypography();
   const lamp=page.locator('.at-lamp'),clock=page.locator('.at-clock');
   assert.equal(await page.locator('.at-scene-switch,.at-clock-label,.at-lamp span').count(),0);
   const contact=await page.evaluate(()=>{const a=document.querySelector('.at-lamp-foot').getBoundingClientRect(),b=document.querySelector('.at-sill').getBoundingClientRect();return {foot:a.bottom,sill:b.top,lower:b.bottom}});assert.ok(contact.foot>=contact.sill-2&&contact.foot<=contact.lower+2,JSON.stringify(contact));
   await lamp.click();assert.equal(await lamp.getAttribute('aria-pressed'),'false');
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('.at-studio').waitFor({state:'visible'});assert.equal(await lamp.getAttribute('aria-pressed'),'false');assert.equal(await page.locator('.at-root').getAttribute('data-scene'),'morning');
   for(const [hour,scene] of [[12,'day'],[17,'evening'],[23,'night']]){await page.clock.setFixedTime(new Date(2026,11,9,hour,0));await page.reload({waitUntil:'domcontentloaded'});await page.locator('.at-studio').waitFor({state:'visible'});assert.equal(await page.locator('.at-root').getAttribute('data-scene'),scene);await checkTypography()}
   await lamp.click();await checkTypography();
   await clock.click();await page.locator('#detail').waitFor({state:'visible'});await page.locator('#back').click();await page.locator('.at-studio').waitFor({state:'visible'});
   const measure=page.locator('[data-at-tile="measure"]');if(motion==='no-preference'&&!mobile){const box=await measure.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();assert.equal(await measure.getAttribute('data-pressed'),'true');await page.mouse.up()}else await measure.click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'計測');assert.equal(await page.locator('.at-root').getAttribute('data-paused'),'true');assert.equal(await page.locator('#olDialog').getAttribute('data-at-panel'),'measure');const rowType=await page.locator('#olDialog .ol-compact-copy strong').evaluateAll(nodes=>nodes.map(n=>({size:parseFloat(getComputedStyle(n).fontSize),height:n.clientHeight,width:n.clientWidth,scroll:n.scrollWidth})));assert.ok(rowType.every(x=>x.size>=18&&x.height>=22&&x.scroll<=x.width+2),JSON.stringify(rowType));await checkContrast('#olDialog .ol-sheet-head h2,#olDialog .ol-close,#olDialog .ol-compact-heading,#olDialog .ol-compact-copy strong,#olDialog .ol-compact-chevron',7);
   await page.locator('#olDialog .ol-close').click();await page.waitForFunction(()=>document.querySelector('.at-root').dataset.paused==='false');await page.locator('[data-at-tile="tools"]').click();await page.locator('#olDialog[open]').waitFor();await page.locator('[data-at-entry="date"]').click();await page.locator('#detail').waitFor({state:'visible'});await page.locator('#back').click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'便利ツール');assert.equal(await page.evaluate(()=>document.activeElement?.dataset.atEntry),'date');await page.locator('#olDialog .ol-close').click();assert.equal(await page.evaluate(()=>document.activeElement?.dataset.atTile),'tools');await page.locator('[data-at-tile="settings"]').click();await page.locator('#olDialog[open]').waitFor();assert.equal(await page.locator('#olDialogTitle').textContent(),'設定');await checkContrast('#olDialog .ol-sheet-head h2,#olDialog .ol-compact-copy strong,#olDialog .ol-close',7);await page.locator('#olDialog .ol-close').click();
   await page.locator('.at-search').click();await page.locator('#olDialog input[type=search]').fill('ＱＲ');assert.ok(await page.locator('#olDialog .ol-compact-row').count()>0);assert.ok(await page.locator('#olDialog input[type=search]').evaluate(x=>parseFloat(getComputedStyle(x).fontSize)>=18));await checkContrast('#olDialog .ol-search-input,#olDialog .ol-compact-copy strong,#olDialog .ol-compact-copy small',7);await page.locator('#olDialog .ol-close').click();
   await page.locator('[data-at-tile="disaster"]').click();await page.locator('#detail').waitFor({state:'visible'});assert.equal(await page.locator('#olDialog').evaluate(x=>x.open),false);
   if(w===390){await page.goto(origin+'/tools.html#qr',{waitUntil:'domcontentloaded'});await page.locator('button[data-tab=qr][aria-pressed=true]').waitFor();await checkContrast('body>nav button,#qrText,#qrMake,#qrSave',4.5);await page.locator('button[data-tab=image]').click();await page.locator('button[data-tab=image][aria-pressed=true]').waitFor();await checkContrast('body>nav button,#imageWidth,#imageFormat,#imageApply,#imageSave',4.5)}
   assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({viewport:w+'x'+h,motion,scheme,layout,checks:'pass'}));await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'no-preference'});
  await context.grantPermissions(['geolocation']);
  await context.addInitScript(()=>{
   localStorage.setItem('offline391-metadata-auto','deny');if(!localStorage.getItem('offline-launcher-v1'))localStorage.setItem('offline-launcher-v1',JSON.stringify({atelier422:true,atelierRegion:'hokkaido',atelierWeather:true,atelierTravel:true,atelierInertial:true}));
   const geo=navigator.geolocation;let id=0;window.__watches=new Map();window.__watchErrors=new Map();
   geo.watchPosition=(ok,err)=>{const n=++id;window.__watches.set(n,ok);window.__watchErrors.set(n,err);return n};
   geo.clearWatch=n=>{window.__watches.delete(n);window.__watchErrors.delete(n)};
   window.__sample=(speed,extra={})=>{const p={timestamp:Date.now(),coords:{latitude:43.06,longitude:141.35,accuracy:5,speed,heading:90,altitude:20,...extra}};for(const cb of window.__watches.values())cb(p)};
   window.__motion=(x,y,z,ax=0,ay=0,az=0)=>window.dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:{x,y,z},acceleration:{x:ax,y:ay,z:az}}));
  });
  await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();if(u.hostname==='api.open-meteo.com'){assert.equal(u.searchParams.get('latitude'),'43.06');return route.fulfill({json:{current:{weather_code:73,temperature_2m:-4,is_day:1,time:Math.floor(Date.now()/1000)}}})}return route.abort()});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await page.locator('.at-studio').waitFor({state:'visible'});
  const consent=page.locator('#bgmConsent55[open]');if(await consent.count())await consent.getByRole('button',{name:'BGMなしで続ける',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.at-root').dataset.weather==='snow'&&window.__watches.size>0);
  assert.equal(await page.locator('.at-root').getAttribute('data-climate'),'snow');
  await page.evaluate(()=>window.__sample(30));await page.waitForFunction(()=>document.querySelector('.at-root').dataset.travel==='moving');await page.waitForTimeout(300);
  const offsets=await page.evaluate(()=>['far','town','near'].map(k=>Math.abs(Number(document.querySelector('.at-travel-'+k).getAttribute('transform').match(/[-0-9.]+/)[0]))));assert.ok(offsets[0]>0&&offsets[0]<offsets[1]&&offsets[1]<offsets[2],JSON.stringify(offsets));
  await page.evaluate(()=>window.__motion(0,0,9.81));await page.waitForTimeout(70);await page.evaluate(()=>window.__motion(5,0,8.4));await page.waitForFunction(()=>Math.abs(parseFloat(document.querySelector('.at-root').style.getPropertyValue('--at-gravity-x')))>0.5);
  await page.evaluate(()=>window.__sample(0));await page.waitForFunction(()=>document.querySelector('.at-root').dataset.travel==='still');
  // Exercise actual rendering with deterministic mapped geometry evidence (no live location).
  await page.evaluate(()=>{window.__envMatch='rail';window.OfflineAtelierContext.lookup=async()=>({map:window.__envMatch==='surface'?{surface:{distance:1,kind:'rail'}}:window.__envMatch==='station'?{tunnel:{distance:2,kind:'rail'},station:{distance:12}}:{tunnel:{distance:2,kind:window.__envMatch}},hint:null})});
  await page.waitForTimeout(2400);await page.evaluate(()=>window.__sample(18));await page.waitForTimeout(2400);await page.evaluate(()=>window.__sample(18));
  await page.waitForFunction(()=>document.querySelector('.at-root').dataset.environment==='underground');
  assert.equal(await page.locator('.at-root').getAttribute('data-tunnel-kind'),'rail');
  await page.waitForTimeout(550);assert.equal(await page.locator('.at-underground').evaluate(x=>getComputedStyle(x).visibility),'visible');
  assert.equal(await page.locator('.at-under-rail').evaluate(x=>getComputedStyle(x).display),'inline');
  await page.evaluate(()=>{for(const cb of window.__watchErrors.values())cb({code:2})});
  assert.equal(await page.locator('.at-root').getAttribute('data-environment'),'underground');
  await page.waitForTimeout(2400);await page.evaluate(()=>{window.__envMatch='station';window.__sample(0)});await page.waitForFunction(()=>document.querySelector('.at-root').dataset.undergroundStation==='yes');
  assert.equal(await page.locator('.at-under-station').evaluate(x=>getComputedStyle(x).display),'inline');
  await page.evaluate(()=>window.__sample(2000,{accuracy:500}));assert.equal(await page.locator('.at-root').getAttribute('data-environment'),'underground');
  await page.waitForTimeout(2400);await page.evaluate(()=>{window.__envMatch='surface';window.__sample(10)});await page.waitForTimeout(2400);await page.evaluate(()=>window.__sample(10));await page.waitForFunction(()=>document.querySelector('.at-root').dataset.environment==='surface');
  // Stationary non-rail facilities use their own actual SVG scenes.
  await page.evaluate(()=>{window.OfflineAtelierContext.lookup=async()=>({map:{facility:{kind:window.__envMatch,distance:2}},hint:null})});
  for(const kind of ['room','mall','parking']){
   await page.waitForTimeout(2300);await page.evaluate(k=>{window.__envMatch=k;window.__sample(0)},kind);
   await page.waitForTimeout(2300);await page.evaluate(()=>window.__sample(0));
   await page.waitForFunction(k=>document.querySelector('.at-root').dataset.environment==='underground'&&document.querySelector('.at-root').dataset.tunnelKind===k,kind);
   assert.equal(await page.locator('.at-under-'+kind).evaluate(x=>getComputedStyle(x).display),'inline');
   assert.equal(await page.locator('.at-under-rail').evaluate(x=>getComputedStyle(x).display),'none');
  }
  await page.locator('[data-at-tile="measure"]').click();await page.waitForFunction(()=>window.__watches.size===0);assert.equal(await page.locator('.at-root').getAttribute('data-paused'),'true');assert.equal(errors.length,0,errors.join('\n'));
  console.log('Travel, gravity, weather, tunnel entry/station/exit, stationary underground facilities, GPS loss and sensor lifecycle: pass');await context.close();

  // Real Hoshiken canvas: run the production renderer in Chromium, exercise keyboard and retain visual frames.
  for(const [width,height] of [[390,844],[844,390],[1280,720]]){
   const hc=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'no-preference'});
   await hc.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const hp=await hc.newPage(),herr=[];hp.on('pageerror',e=>herr.push(e.message));
   await hp.goto(origin+'/privacy.html',{waitUntil:'domcontentloaded'});
   await hp.evaluate(()=>{document.body.innerHTML='<main id="stage"></main><div id="actions"></div>';document.body.style.cssText='margin:0;background:#071325;color:#fff;font:14px system-ui';document.querySelector('#stage').style.cssText='max-width:1040px;margin:auto';});
   await hp.addScriptTag({url:origin+'/new-games427.js'});
   await hp.evaluate(()=>{const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n},stage=document.querySelector('#stage'),actions=document.querySelector('#actions');window.OfflineNewGames427.fightMount({gameCfg:()=>({mode:'practice',fighter:'balanced',opponent:'power',arena:'arena'}),setup:()=>1,el,btn:(text,fn)=>{const b=el('button',text);actions.append(b);b.onclick=fn;return b},listen:(t,k,fn)=>t.addEventListener(k,fn),stage,actions,reduce:()=>false,sound:()=>{},say:t=>{window.hkLast=t},live:()=>true,restart:()=>{},clean:[]});});
   const canvas=hp.locator('.hoshi427 canvas');await canvas.waitFor({state:'visible'});await hp.waitForTimeout(1550);
   await hp.screenshot({path:'atelier-hoshiken-'+width+'-stance.png'});
   await hp.keyboard.down('d');await hp.waitForTimeout(190);await hp.keyboard.up('d');await hp.keyboard.press('j');await hp.waitForTimeout(125);
   await hp.screenshot({path:'atelier-hoshiken-'+width+'-punch.png'});
   await hp.waitForTimeout(420);await hp.keyboard.down('w');await hp.keyboard.press('j');await hp.keyboard.up('w');await hp.waitForTimeout(245);
   await hp.screenshot({path:'atelier-hoshiken-'+width+'-upper.png'});
   assert.equal(await hp.locator('.hoshi427-act button').count(),4);assert.equal(herr.length,0,herr.join('\n'));assert.ok(await canvas.evaluate(c=>c.width===800&&c.height===480&&c.getContext('2d').getImageData(400,250,1,1).data[3]===255));
   console.log('Hoshiken real Chromium '+width+'x'+height+': pass');await hc.close();
  }


  // STAR CORE production FIELD TRIAL and final match, both through the actual host loop.
  const sc=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',reducedMotion:'no-preference'});
  await sc.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const sp=await sc.newPage(),serr=[];sp.on('pageerror',e=>serr.push(e.message));
  await sp.goto(origin+'/game.html',{waitUntil:'domcontentloaded'});await sp.waitForFunction(()=>window.__starCoreBooted===true,{timeout:20000});
  await sp.evaluate(()=>window.__fieldTrial.start({duration:60,count:4,cpuDifficulty:'normal',rule:'death'}));
  await sp.waitForFunction(()=>{const s=window.__fieldTrial.inspect();return s?.phase==='field'&&!s.intro&&s.time<59.8},{timeout:20000});
  const start=await sp.evaluate(()=>window.__fieldTrial.inspect());assert.equal(start.players.length,4);
  assert.equal(Object.keys(await sp.evaluate(()=>window.__starCoreNeutralZ.commands())).length,24);assert.equal((await sp.evaluate(()=>window.__fieldTrial.copyGear())).length,10);
  // Real key events, not direct invocation of the art engine.
  await sp.keyboard.down('z');await sp.waitForTimeout(145);await sp.keyboard.down('s');await sp.waitForTimeout(100);await sp.keyboard.down('d');await sp.waitForTimeout(90);await sp.keyboard.up('z');await sp.keyboard.up('d');await sp.keyboard.up('s');
  await sp.waitForFunction(()=>window.__starCoreNeutralZ.inspect().active==='finalcutter',{timeout:3000});
  await sp.screenshot({path:'atelier-starcore-finalcutter.png'});
  await sp.waitForFunction(()=>!window.__starCoreNeutralZ.inspect().active,{timeout:5000});

  await sp.keyboard.down('d');await sp.waitForTimeout(380);await sp.keyboard.up('d');await sp.keyboard.press('j');await sp.keyboard.press('k');await sp.waitForTimeout(1100);
  const field=await sp.evaluate(()=>window.__fieldTrial.inspect());assert.ok(field.time<start.time);assert.ok(field.players.every(a=>Number.isFinite(a.hp)&&Number.isFinite(a.x)&&Number.isFinite(a.y)));assert.ok(Array.isArray(field.windups43));
  await sp.screenshot({path:'atelier-starcore-field.png'});
  await sp.evaluate(()=>window.__fieldTrial.start({final:true,count:4,cpuDifficulty:'hard',rule:'death'}));
  await sp.waitForFunction(()=>{const s=window.__fieldTrial.inspect();return s?.phase==='final'&&!s.intro&&s.time<74.8},{timeout:22000});
  await sp.keyboard.down('d');await sp.waitForTimeout(300);await sp.keyboard.up('d');for(let i=0;i<3;i++){await sp.keyboard.press('j');await sp.waitForTimeout(250)}await sp.waitForTimeout(1500);
  const final=await sp.evaluate(()=>window.__fieldTrial.inspect());assert.ok(final.players.every(a=>Number.isFinite(a.hp)&&Number.isFinite(a.x)&&Number.isFinite(a.y)));assert.equal(serr.length,0,serr.join('\n'));await sp.screenshot({path:'atelier-starcore-final.png'});
  console.log('STAR CORE production field and final simulation: pass');await sc.close();

 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
