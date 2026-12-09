/* OFFLINE 3.1 — actual existing controls, a physical desk scene and reversible camera motion. */
(() => {
  'use strict';
  const categories = [
    {name:'計測ツール',label:'計測',en:'MEASURE',desc:'速度・方位・移動記録',color:'#b6ddf4',arrow:'↖',x:-1,y:-1,path:'M4 18a8 8 0 1 1 16 0M12 14l5-6M8 18h8'},
    {name:'活動・日常',label:'活動・日常',en:'DAILY',desc:'地図・日の出・日数計算',color:'#c9e6bd',arrow:'↗',x:1,y:-1,path:'M4 7h16v13H4zM4 10h16M8 4v5M16 4v5M7 15h3l2-3 2 5 2-2h2'},
    {name:'便利ツール',label:'便利ツール',en:'WORKSHOP',desc:'画像変換・QR・抽選',color:'#ffe0a8',arrow:'↙',x:-1,y:1,path:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'},
    {name:'ゲーム',label:'ゲーム',en:'PLAY',desc:'STAR CORE・ゲーム集',color:'#dccaf7',arrow:'↘',x:1,y:1,path:'M4 9c1-4 15-4 16 0l2 8c0 3-4 3-7-1H9c-3 4-7 4-7 1zM6 11h5M8.5 8.5v5M16 11h.01M19 13h.01'}
    ,{name:'お気に入り',label:'お気に入り',en:'FAVORITES',desc:'よく使う道具',color:'#f6d4a4',arrow:'←',x:-1,y:0,path:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2-4.5-4.4 6.2-.9z'},
    {name:'設定・管理',label:'設定・管理',en:'CONTROL',desc:'設定・保存・診断',color:'#c8dfe5',arrow:'→',x:1,y:0,path:'M12 4v16M4 12h16M6 6l12 12M18 6 6 18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'},
    {name:'防災・緊急時',label:'防災・緊急時',en:'EMERGENCY',desc:'避難場所・防災ガイド・SOS',color:'#9d403c',arrow:'↓',x:0,y:1,path:'M12 3 22 20H2zM12 9v5M12 17h.01'},
    {name:'オンライン対戦',label:'オンライン対戦',en:'BATTLE',desc:'フレンド・相手を探す',color:'#f4c9de',arrow:'↘',x:1,y:1,path:'M3 6l15 15M21 6L6 21M3 3l5 2-3 3zM21 3l-5 2 3 3zM3 17l4 4M17 21l4-4'}
,
    {name:'動画シアター',label:'動画シアター',en:'THEATER',desc:'保存・鑑賞・端末内検索',color:'#b9d5f2',arrow:'↗',x:1,y:1,path:'M3 5h18v14H3zM9 8l7 4-7 4z'}
  ];
  let zone=null, query='', animating=false, transitionToken=0, timer=null, settleTimer=null, introTimer=null, firstBoot=true, pendingFinish=null, benchTimer=null;
  const reduced=()=>opts19.motion==='off'||document.documentElement.dataset.ui41Motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon=c=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${c.path}"/></svg>`;
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
  const button=(txt,cls)=>{const n=node('button',cls,txt);n.type='button';return n};
  const link=(href,text)=>{const n=node('a',null,text);n.href=href;return n};
  const mapLines=Array.from({length:10},(_,i)=>`<path d="M${-25+i*13} -15 C${-5+i*10} 24 ${-45+i*12} 38 ${5+i*12} 58 S${-8+i*12} 100 ${15+i*12} 145"/>`).join('');
  const propHTML=`<div class="desk-grain" aria-hidden="true"></div><div class="desk-light" aria-hidden="true"></div><div class="desk-props" aria-hidden="true"><div class="desk-prop prop-lamp"></div><div class="desk-prop prop-map"><svg viewBox="0 0 170 130"><rect width="170" height="130" fill="#c6c39d"/><path d="M0 75L52 60 87 78 118 37 170 26V0H0Z" fill="#a5b18b"/><g fill="none" stroke="#7d795c" stroke-width=".9" opacity=".72">${mapLines}</g><path d="M-10 95Q52 10 90 48T180 70" fill="none" stroke="#ded2ae" stroke-width="6"/><path d="M-10 95Q52 10 90 48T180 70" fill="none" stroke="#937f60" stroke-width="1.1" stroke-dasharray="3 4"/><path d="M20 0Q70 30 58 130" fill="none" stroke="#f3e6c7" stroke-width="1.5" opacity=".7"/></svg></div><div class="desk-prop prop-compass"><svg viewBox="0 0 80 80"><g stroke="#d6c5a1" opacity=".85">${Array.from({length:24},(_,i)=>`<path d="M40 6V${i%6===0?15:11}" transform="rotate(${i*15} 40 40)"/>`).join('')}</g><text x="40" y="21" fill="#ddcbaa" text-anchor="middle" font-size="9">N</text><path d="M40 16L48 40 40 64 32 40Z" fill="#c4b490"/><path d="M40 16L48 40H32Z" fill="#df806b"/><circle cx="40" cy="40" r="3" fill="#e6d5a6"/></svg></div><div class="desk-prop prop-cup"></div><div class="desk-prop prop-book"></div><div class="desk-prop prop-pen"></div></div>`;
  // 4.1.7: opt-in flat list, no recent-use history or telemetry.
  let listMode=false, favoriteOnly=false;
  try{listMode=localStorage.getItem('offline-desk-list417')==='1'}catch{}
  function saveListMode(){try{localStorage.setItem('offline-desk-list417',listMode?'1':'0')}catch{}}
  function norm417(s){return String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).trim()}
  function availability417(k){
    if(k==='versus.html'||k==='connect.html')return '通信が必要';
    if(['disaster','shelters','guide','sos'].includes(k))return k==='sos'?'端末内で表示':'保存済み情報を利用・最新取得は通信';
    if(k==='theater.html')return '端末内再生は通信不要・動画取得とYouTubeは通信';
    if(k==='map39.html')return '保存済み地図の範囲内';
    if(['speed','compass','altitude','motion','track','sun'].includes(k))return '端末の許可・測定条件による';
    if(['game.html','games.html'].includes(k))return 'ローカル可・通信対戦は通信';
    if(k==='tools.html#video')return '端末の形式・変換対応による';
    return '基本機能はオフライン設計';
  }
  function favoriteButton417(k){
    const star=button('','desk417-star');star.dataset.favorite417=k;
    function sync(){const on=opts19.favorites.includes(k);star.textContent=on?'★':'☆';star.setAttribute('aria-pressed',String(on));star.setAttribute('aria-label',names19[k]+(on?'のお気に入りを解除':'をお気に入りに追加'))}
    sync();star.addEventListener('click',()=>{const i=opts19.favorites.indexOf(k);if(i>=0)opts19.favorites.splice(i,1);else opts19.favorites.push(k);save19();sync();window.OfflineSound?.play(i>=0?'favoriteOff':'favoriteOn');window.OfflineMotion?.play(star,i>=0?'press':'badge');if(favoriteOnly&&page==='home'){renderResults();$('desk417Favorites')?.focus()}});
    return star;
  }
  function visibleKeys(){return opts19.homeOrder.filter(k=>!opts19.hidden.includes(k)&&homeTiles19.some(n=>id19(n)===k))}
  function appendGroup(container,title,keys,extra=[]){
    if(!keys.length&&!extra.length)return;
    const h=node('h2',null,title), grid=node('div','home19-grid');
    const flat=container.id==='deskResults';
    function appendTile(tile,k,favorite){
      if(!flat){grid.append(tile);return}
      const item=node('div','desk417-item'),label=node('small','desk417-condition',availability417(k));
      item.append(tile);
      const meta=node('div','desk417-meta');meta.append(label);if(favorite)meta.append(favoriteButton417(k));item.append(meta);grid.append(item);
    }
    for(const k of keys){const tile=homeTiles19.find(n=>id19(n)===k);if(tile)appendTile(tile,k,true)}
    for(const n of extra)appendTile(n,id19(n),false);
    [...grid.children].forEach((el,i)=>el.style.setProperty('--tool-order',String(i)));
    if(title)container.append(h);container.append(grid);
  }
  function extraGame(){const a=link('versus.html','');a.className='tile card';a.innerHTML='<strong>オンライン対戦広場</strong><span>ニックネーム・合言葉・相手を探す</span>';return a}
  const urgentShortcut=button('防災','desk-urgent-shortcut');urgentShortcut.type='button';urgentShortcut.hidden=true;urgentShortcut.setAttribute('aria-label','防災・緊急時を今すぐ開く');document.querySelector('#deskHeaderActions').append(urgentShortcut);urgentShortcut.onclick=()=>{cancelTransition();stopIntro();zone=null;query='';open('disaster');window.scrollTo(0,0)};let urgentObserver=null;
  const accKey='offline-desk-contrast32';let contrast32='auto';try{contrast32=localStorage.getItem(accKey)||'auto'}catch{}
  const contrastMedia=matchMedia('(prefers-contrast: more)');
  function setContrast32(v){contrast32=v;document.documentElement.dataset.contrast32=v==='high'||v==='auto'&&contrastMedia.matches?'high':'normal';try{localStorage.setItem(accKey,v)}catch{}const select=document.getElementById('deskContrast32');if(select)select.value=v;}
  contrastMedia.addEventListener?.('change',()=>setContrast32(contrast32));setContrast32(contrast32);
  const access=node('details','desk-access32');access.id='deskAccess32';const summary=node('summary',null,'表示・操作の設定');access.append(summary);const controls=node('div','desk-access-grid');
  function preference(label,id,values,onchange){const l=node('label','desk-access-field');l.htmlFor=id;l.append(node('span',null,label));const sel=node('select');sel.id=id;for(const [v,caption] of values){const opt=node('option',null,caption);opt.value=v;sel.append(opt)}sel.addEventListener('change',()=>onchange(sel.value));l.append(sel);controls.append(l);return sel;}
  const contrastControl=preference('コントラスト','deskContrast32',[['auto','端末に合わせる'],['normal','標準'],['high','高コントラスト']],setContrast32);contrastControl.value=contrast32;
  const textControl=preference('文字の大きさ','deskText32',[['normal','標準'],['large','大きい']],v=>{opts19.text=v;apply19()});textControl.value=opts19.text;
  const motionControl=preference('画面の演出','deskMotion32',[['auto','標準'],['off','演出なし']],v=>{opts19.motion=v;apply19();if(v==='off')skipMotion()});motionControl.value=opts19.motion;
  access.append(controls);document.querySelector('main>header').insertAdjacentElement('afterend',access);
  const syncAccess32=()=>{textControl.value=opts19.text;motionControl.value=opts19.motion;};const prevApply32=apply19;apply19=function(){prevApply32();syncAccess32();};
    const skip=button('演出をスキップ','desk-skip');skip.id='deskSkipMotion';skip.hidden=true;skip.setAttribute('aria-label','アニメーションをスキップ');document.body.append(skip);
  function stopIntro(){clearTimeout(introTimer);$('deskStage')?.classList.remove('desk-intro');if(!animating)skip.hidden=true}
  function stopBench(){clearTimeout(benchTimer);$('detail')?.classList.remove('desk-bench-enter');if(!animating&&!$('deskStage')?.classList.contains('desk-intro'))skip.hidden=true}
  function skipMotion(){window.OfflineTheatre421?.stop(true);window.OfflineMenu420?.stop(true);window.OfflineJuice?.stop();window.OfflineMotion?.cancelAll();stopIntro();stopBench();if(pendingFinish){const f=pendingFinish;clearTimeout(timer);f(true)}else{clearTimeout(settleTimer);$('deskStage')?.classList.remove('desk-arrive');skip.hidden=true}}
  skip.addEventListener('click',skipMotion);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!skip.hidden){e.preventDefault();skipMotion()}},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)skipMotion()});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)skipMotion()});
  function manageItems(){const prefs=button('','tile card');prefs.dataset.open='settings';prefs.innerHTML='<strong>設定手帳</strong><span>外観・計測・操作音</span>';const upd=button('','tile card');upd.innerHTML='<strong>アップデート確認</strong><span>更新の有無だけ確認</span>';upd.addEventListener('click',()=>{$('updateCheck').click();window.scrollTo(0,0)});return [prefs,upd,link('connect.html','外部サービス連携'),link('privacy.html','プライバシー')].map(a=>{a.classList.add('tile','card');return a})}
  function renderResults(){
    const results=$('deskResults'), inside=$('deskCategoryResults');if(!results)return;
    results.replaceChildren();if(inside)inside.replaceChildren();
    const norm=norm417,all=visibleKeys(),q=norm(query),words=q.split(/[\s,、]+/).filter(Boolean);
    const stage=$('deskStage'),showFlat=!!q||listMode;
    if(stage)stage.hidden=showFlat;
    const mode=$('desk417Mode'),fav=$('desk417Favorites'),clear=$('desk417Clear'),count=$('desk417Count');
    if(mode){mode.setAttribute('aria-pressed',String(listMode));mode.textContent=listMode?'机に戻す':'全機能一覧'}
    if(fav){fav.hidden=!listMode;fav.setAttribute('aria-pressed',String(favoriteOnly))}
    if(clear){clear.disabled=!query;clear.hidden=!query;}
    if(count)count.textContent='';
    if(showFlat){
      const aliases={'theater.html':'動画 シアター 映画 テレビ TV Youtube ユーチューブ 動画鑑賞 再生 保存 ライブラリ ダウンロード','vault40.html':'情報庫 PDF 資料 書類 説明書 学習 授業 メモ 保管 vault','map39.html':'地図 マップ 道路 駅 店舗 ナビ ルート 旅行 map','tools.html#qr':'qr 二次元 コード','tools.html#image':'写真 画像 圧縮 変換 リサイズ','tools.html#video':'動画 GIF 音声 mp3','tools.html#roulette':'抽選 ランダム くじ ルーレット',date33:'日付 日数 何日 曜日 予定',text33:'文字数 文章 改行 テキスト',route33:'gps 履歴 経路 移動 地図 旅行',diagnostics33:'オフライン 通信 キャッシュ 保存 診断 機内モード',backup33:'バックアップ 復元 データ 保存',speed:'速さ 速度 gps スピード',compass:'方角 方位 磁石 コンパス',altitude:'標高 高さ 緯度 経度 位置 現在地',motion:'加速度 センサー 動き',track:'距離 記録 gps',sun:'日の出 日没 日の入り 太陽','game.html':'スターコア 星核 ゲーム','games.html':'ゲーム 暇つぶし オセロ リバーシ 将棋 テトリス ホッケー パズル ピンボール ブロック崩し 爆発王 爆弾 バトル','disaster':'防災 災害 地震 津波 洪水 ハザード 救急 消防 安否 連絡','shelters':'避難所 避難場所 防災 災害','guide':'防災 ガイド 災害 地震 津波','sos':'SOS 緊急 助け 文字 表示','versus.html':'対戦 オンライン 通信 フレンド'};
      const rank=(k,name,desc)=>{const n=norm(name),hay=norm(name+' '+desc+' '+(aliases[k]||''));if(!words.every(w=>hay.includes(w)))return -1;return words.reduce((s,w)=>s+(n===w?100:n.startsWith(w)?60:n.includes(w)?30:5),0)};
      const regular=all.filter(k=>!favoriteOnly||!listMode||opts19.favorites.includes(k)).map(k=>({k,r:rank(k,names19[k],homeTiles19.find(n=>id19(n)===k)?.textContent||'')})).filter(x=>x.r>=0).sort((x,y)=>y.r-x.r).map(x=>x.k);
      const extras=[];
      if(!listMode||!favoriteOnly){
        const seen=new Set();
        for(const tile of origEmergency19){const k=id19(tile),name=tile.querySelector('strong')?.textContent||tile.textContent;if(!seen.has(name)&&rank(k,name,tile.textContent)>=0){seen.add(name);extras.push(tile)}}
        const battle=extraGame();if(rank('versus.html','オンライン対戦',battle.textContent)>=0)extras.push(battle);
        if(!q)extras.push(...manageItems().filter(n=>!n.dataset.open&&n.getAttribute('href')));
      }
      if(q)appendGroup(results,'検索結果',regular,extras);
      else{
        for(const i of [0,1,2,3,8,5])appendGroup(results,categories[i].label,regular.filter(k=>group19[k]===i));
        appendGroup(results,'その他',regular.filter(k=>![0,1,2,3,8,5].includes(group19[k])));
        appendGroup(results,'防災・通信・管理',[],extras);
      }
      const total=regular.length+extras.length;
      if(count)count.textContent=total+' 件'+(listMode&&favoriteOnly?'（お気に入りのみ）':'');
      if(!total)results.append(node('p','desk-empty',favoriteOnly&&listMode?'お気に入りがありません。お気に入りのみを解除し、☆を押して登録できます。':'一致する機能がありません。別の言葉で検索してください。'));
      return;
    }
    if(zone===null){return}
    if(zone===4){const keys=all.filter(k=>opts19.favorites.includes(k));appendGroup(inside,'お気に入りの道具',keys);if(!keys.length)inside.append(node('p','desk-empty','お気に入りはまだありません。設定手帳から追加できます。'));return}
    if(zone===5){appendGroup(inside,'管理用の道具',all.filter(k=>group19[k]===5),manageItems());return}
    if(zone===6){appendGroup(inside,'緊急時の道具',[],origEmergency19);return}
    if(zone===7){appendGroup(inside,'対戦用の道具',[],[extraGame()]);return}
    const group=all.filter(k=>group19[k]===zone);
    appendGroup(inside,'',group);
    if(!group.length&&zone!==3)inside.append(node('p','desk-empty','表示する機能がありません。設定からホーム画面の表示を変更できます。'));
  }
  function bindCard(b,i){
    let press=null;
    function reset(){press=null;b.classList.remove('desk-held');for(const k of ['--drag-x','--drag-y','--rx','--ry'])b.style.removeProperty(k)}
    b.addEventListener('pointerdown',e=>{if(animating||reduced()||!e.isPrimary||e.button!==0)return;press={x:e.clientX,y:e.clientY,id:e.pointerId};b.classList.add('desk-held');try{b.setPointerCapture(e.pointerId)}catch{}});
    b.addEventListener('pointermove',e=>{if(!press||press.id!==e.pointerId)return;const dx=e.clientX-press.x,dy=e.clientY-press.y,clamp=(x,m)=>Math.max(-m,Math.min(m,x));b.style.setProperty('--drag-x',`${clamp(dx*.34,26)}px`);b.style.setProperty('--drag-y',`${clamp(dy*.34,24)}px`);b.style.setProperty('--ry',`${clamp(dx*.18,13)}deg`);b.style.setProperty('--rx',`${clamp(-dy*.18,13)}deg`)});
    b.addEventListener('pointerup',e=>{if(!press)return;const dx=e.clientX-press.x,dy=e.clientY-press.y;reset();if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)){changeZone(i)}});
    b.addEventListener('pointercancel',reset);b.addEventListener('lostpointercapture',reset);b.addEventListener('blur',reset);
    b.addEventListener('click',()=>{stopIntro();changeZone(i)});
  }
  function makeStage(){
    const s=node('div','desk-stage'+(zone!==null?' desk-zone':''));s.id='deskStage';s.innerHTML=propHTML;
    if(zone!==null){s.dataset.zone=String(zone);s.style.setProperty('--zone-pan-x',`${-categories[zone].x*20}px`);s.style.setProperty('--zone-pan-y',`${-categories[zone].y*14}px`)}
    const p=node('div','desk-plane');s.append(p);
    if(zone===null){
      
      const grid=node('div','desk-grid desk-grid-theater');
      [0,1,2,3,4,7,8,5].forEach((i,j)=>{const c=categories[i],b=button('','desk-choice');b.type='button';b.dataset.deskCategory=String(i);b.style.setProperty('--desk-card',c.color);b.style.setProperty('--tool-order',String(j));b.setAttribute('aria-label',c.label+'：'+c.desc);b.innerHTML=`<span class="desk-symbol"><span class="desk-icon-medal">${icon(c)}</span><span class="desk-dir" aria-hidden="true">↗</span></span><span class="desk-copy"><strong>${c.label}</strong><small>${c.desc}</small></span>`;if(i===8)b.addEventListener('click',()=>{stopIntro();location.assign('theater.html')});else bindCard(b,i);grid.append(b)});
      p.append(grid);
    }else{
      const c=categories[zone], b=button('← 中央の机に戻る','desk-return');b.id='deskReturn';b.addEventListener('click',()=>changeZone(null));p.append(b);
      const head=node('div','desk-zone-head');head.style.setProperty('--desk-card',c.color);const sym=node('div','desk-zone-icon');sym.innerHTML=icon(c);const copy=node('div');copy.append(node('p','desk-kicker',`0${zone+1} / ${c.en} ${c.arrow}`),node('h2','desk-heading',c.name),node('p','desk-note',c.desc));head.append(sym,copy);p.append(head);
      const r=node('div','desk-category-results');r.id='deskCategoryResults';p.append(r);
    }
    if(zone!==6){const em=button('','desk-urgent');em.dataset.deskCategory='6';em.setAttribute('aria-label','防災・緊急時を今すぐ開く');em.innerHTML=`<span class="desk-urgent-face">${icon(categories[6])}<span><strong>防災・緊急時</strong><small>避難場所・防災ガイド・SOS</small></span><span class="desk-urgent-arrow">›</span></span>`;em.addEventListener('click',()=>{cancelTransition();stopIntro();zone=null;query='';open('disaster');window.scrollTo(0,0)});if(zone===null){em.classList.add('desk-urgent-card');em.innerHTML=`<span class="desk-urgent-face"><span class="desk-icon-medal">${icon(categories[6])}</span><span class="desk-copy"><strong>防災・緊急時</strong><small>避難場所・連絡・SOS</small></span><span class="desk-urgent-arrow" aria-hidden="true">↗</span></span>`;p.querySelector('.desk-grid').append(em)}else p.append(em)}
    if(zone===null&&firstBoot&&!listMode){firstBoot=false;if(!reduced()){s.classList.add('desk-intro');skip.hidden=false;introTimer=setTimeout(stopIntro,850)}}
    if(zone===null)window.OfflineLivingDesk?.decorate(s);
    return s;
  }
  function drawHome(){
    const frag=document.createDocumentFragment();const stage=makeStage();
    const label=node('label','desk-search-label','機能を探す');label.htmlFor='homeSearch19';const inp=node('input','search19');inp.id='homeSearch19';inp.type='search';inp.placeholder='例：地図、方角、画像圧縮';inp.value=query;inp.autocomplete='off';inp.addEventListener('input',()=>{query=inp.value;renderResults()});
    const searchBox=node('div','desk-search-box'),toolbar=node('div','desk417-toolbar');
    const clear=button('クリア','desk417-control');clear.id='desk417Clear';clear.onclick=()=>{query='';inp.value='';renderResults();inp.focus()};
    const mode=button('全機能一覧','desk417-control');mode.id='desk417Mode';mode.onclick=()=>{listMode=!listMode;favoriteOnly=false;saveListMode();if(!listMode){query='';inp.value=''}stopIntro();renderResults()};
    const fav=button('★のみ','desk417-control');fav.id='desk417Favorites';fav.onclick=()=>{favoriteOnly=!favoriteOnly;renderResults()};
    const count=node('p','desk417-count');count.id='desk417Count';count.setAttribute('role','status');count.setAttribute('aria-live','polite');
    toolbar.append(mode,fav,clear);searchBox.append(label,inp,toolbar,count);frag.append(searchBox,stage);
    inp.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Escape'&&query){e.preventDefault();clear.click()}else if(e.key==='Enter'&&query.trim()){const first=$('deskResults')?.querySelector('.tile,.game-link');if(first){e.preventDefault();first.focus({preventScroll:false})}}});
    const r=node('div','desk-results');r.id='deskResults';r.setAttribute('role','region');r.setAttribute('aria-label','検索結果');frag.append(r);
    const links=node('nav','desk-system-links');links.setAttribute('aria-label','アプリ管理');links.append(link('connect.html','外部サービス連携'),link('privacy.html','プライバシー'));frag.append(links);
    home19.replaceChildren(frag);if(window.workshopDesk33)window.workshopDesk33(zone);renderResults();document.body.classList.add('desk-at-home');urgentObserver?.disconnect();urgentShortcut.hidden=zone===6;
  }
  function cancelTransition(){window.OfflineTheatre421?.stop();window.OfflineMenu420?.stop();clearTimeout(timer);clearTimeout(settleTimer);clearTimeout(introTimer);++transitionToken;animating=false;pendingFinish=null;skip.hidden=true;const s=$('deskStage');if(s){s.classList.remove('desk-moving','desk-arrive','desk-intro');s.querySelectorAll('.is-selected,.desk-held').forEach(n=>n.classList.remove('is-selected','desk-held'));s.removeAttribute('aria-busy')}}
  function changeZone(next){
    if(animating||page!=='home'||next===zone)return;
    const s=$('deskStage'), c=categories[next===null?zone:next], dir=next===null?-1:1, dx=-c.x*dir*66,dy=-c.y*dir*48;
    if(next!==null&&next!==6){if(zone!==6&&!s.classList.contains('living-desk'))window.OfflineMenu420?.depart(s.querySelector('[data-desk-category="'+next+'"]'));if(!s.classList.contains('living-desk')){if(window.OfflineSound)window.OfflineSound.play('drawerOpen');else window.deskSelect392?.()}}stopIntro();const noMotion=reduced()||zone===6||next===6, token=++transitionToken;animating=true;query='';clearTimeout(settleTimer);s.classList.remove('desk-arrive');
    const finish=(skipped=false)=>{
      if(token!==transitionToken||page!=='home')return;pendingFinish=null;zone=next;animating=false;skip.hidden=true;drawHome();window.scrollTo(0,0);const n=$('deskStage');
      window.OfflineMotionScenes?.desk(n);if(!noMotion&&!skipped){if(next!==null){window.OfflineMenu420?.arrive(n.querySelector('.desk-zone-head'));window.OfflineTheatre421?.drawer(n,next)}window.OfflineMenu420?.home(n)}
      n.style.setProperty('--desk-from-x',`${-dx*.48}px`);n.style.setProperty('--desk-from-y',`${-dy*.48}px`);
      if(!noMotion&&!skipped){if(!window.OfflineMenu420)window.OfflineMotionScenes?.drawer(n,next!==null);n.classList.add('desk-arrive');skip.hidden=false;settleTimer=setTimeout(()=>{n.classList.remove('desk-arrive');skip.hidden=true},760)}else n.classList.add('desk-no-arrival');
      const focus=next!==null?$('deskReturn'):n.querySelector(`.desk-choice[data-desk-category="${categories.indexOf(c)}"]`);focus?.focus({preventScroll:true});
    };
    if(noMotion){finish();return}
    pendingFinish=finish;skip.hidden=false;s.setAttribute('aria-busy','true');s.style.setProperty('--desk-x',`${dx}px`);s.style.setProperty('--desk-y',`${dy}px`);
    if(next!==null){const card=s.querySelector(`[data-desk-category="${next}"]`),grid=s.querySelector('.desk-grid');if(card&&grid){const a=card.getBoundingClientRect(),g=grid.getBoundingClientRect();card.style.setProperty('--card-x',`${g.x+g.width/2-a.x-a.width/2}px`);card.style.setProperty('--card-y',`${g.y+g.height/2-a.y-a.height/2-20}px`);card.classList.add('is-selected')}}
    s.classList.add('desk-moving');timer=setTimeout(finish,document.documentElement.dataset.ui41Motion==='calm'?80:next===null?170:180);
  }
  // Keep all original handlers synchronous, especially iOS sensor permission requests.
  renderTiles19=function(){cancelTransition();drawHome()};
  const previousOpen=open;
  open=function(p){
    cancelTransition();stopBench();const d=$('detail'), isTool=p!=='home'&&!emergency19.has(p);
    if(d){d.classList.toggle('desk-workbench',isTool);if(isTool)d.style.setProperty('--bench-color',categories[group19[p]??5].color)}
    previousOpen(p);document.body.classList.toggle('desk-at-home',p==='home');if(p!=='home'){urgentObserver?.disconnect();urgentShortcut.hidden=true}
    if(isTool&&opts19.homeOrder.includes(p)&&!opts19.hidden.includes(p)&&$('content')){const controls=node('div','desk417-detail-actions');controls.append(node('span',null,'お気に入り'),favoriteButton417(p));$('content').prepend(controls)}
    if(p==='home'){const back=$('back');if(back)back.textContent='← 戻る';window.scrollTo(0,0)}
    else if(isTool){$('back').textContent='← 机に戻る';if(!reduced()){window.OfflineMenu420?.tool(d);window.OfflineTheatre421?.tool(d);d.classList.add('desk-bench-enter');skip.hidden=false;benchTimer=setTimeout(stopBench,620)}}else if($('back'))$('back').textContent='← 戻る';
  };
  document.addEventListener('pointerdown',e=>{if(e.target.closest('#deskStage button')&&!e.target.closest('.desk-urgent'))stopIntro()},true);
  if(page==='home')drawHome();
})();
