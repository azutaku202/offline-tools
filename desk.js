/* OFFLINE 2.7 — actual existing controls, a physical desk scene and reversible camera motion. */
(() => {
  'use strict';
  const categories = [
    {name:'計測ツール',label:'計測',en:'MEASURE',desc:'速度・方位・位置',color:'#c1dfe4',arrow:'↖',x:-1,y:-1,path:'M4 18a8 8 0 1 1 16 0M12 14l5-6M8 18h8'},
    {name:'活動・日常情報',label:'活動・日常',en:'DAILY',desc:'歩数・日の出・充電',color:'#c7dbb5',arrow:'↗',x:1,y:-1,path:'M4 7h16v13H4zM4 10h16M8 4v5M16 4v5M7 15h3l2-3 2 5 2-2h2'},
    {name:'便利ツール',label:'便利ツール',en:'WORKSHOP',desc:'画像・動画・QR・抽選',color:'#ead3a4',arrow:'↙',x:-1,y:1,path:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'},
    {name:'ゲーム',label:'ゲーム',en:'PLAY',desc:'STAR CORE・ミニゲーム',color:'#d7c5e6',arrow:'↘',x:1,y:1,path:'M4 9c1-4 15-4 16 0l2 8c0 3-4 3-7-1H9c-3 4-7 4-7 1zM6 11h5M8.5 8.5v5M16 11h.01M19 13h.01'}
  ];
  let zone=null, query='', animating=false, transitionToken=0, timer=null, settleTimer=null;
  const reduced=()=>opts19.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon=c=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${c.path}"/></svg>`;
  const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
  const button=(txt,cls)=>{const n=node('button',cls,txt);n.type='button';return n};
  const link=(href,text)=>{const n=node('a',null,text);n.href=href;return n};
  const mapLines=Array.from({length:10},(_,i)=>`<path d="M${-25+i*13} -15 C${-5+i*10} 24 ${-45+i*12} 38 ${5+i*12} 58 S${-8+i*12} 100 ${15+i*12} 145"/>`).join('');
  const propHTML=`<div class="desk-grain" aria-hidden="true"></div><div class="desk-light" aria-hidden="true"></div><div class="desk-props" aria-hidden="true"><div class="desk-prop prop-lamp"></div><div class="desk-prop prop-map"><svg viewBox="0 0 170 130"><rect width="170" height="130" fill="#c6c39d"/><path d="M0 75L52 60 87 78 118 37 170 26V0H0Z" fill="#a5b18b"/><g fill="none" stroke="#7d795c" stroke-width=".9" opacity=".72">${mapLines}</g><path d="M-10 95Q52 10 90 48T180 70" fill="none" stroke="#ded2ae" stroke-width="6"/><path d="M-10 95Q52 10 90 48T180 70" fill="none" stroke="#937f60" stroke-width="1.1" stroke-dasharray="3 4"/><path d="M20 0Q70 30 58 130" fill="none" stroke="#f3e6c7" stroke-width="1.5" opacity=".7"/></svg></div><div class="desk-prop prop-compass"><svg viewBox="0 0 80 80"><g stroke="#d6c5a1" opacity=".85">${Array.from({length:24},(_,i)=>`<path d="M40 6V${i%6===0?15:11}" transform="rotate(${i*15} 40 40)"/>`).join('')}</g><text x="40" y="21" fill="#ddcbaa" text-anchor="middle" font-size="9">N</text><path d="M40 16L48 40 40 64 32 40Z" fill="#c4b490"/><path d="M40 16L48 40H32Z" fill="#df806b"/><circle cx="40" cy="40" r="3" fill="#e6d5a6"/></svg></div><div class="desk-prop prop-cup"></div><div class="desk-prop prop-book"></div><div class="desk-prop prop-pen"></div></div>`;
  function visibleKeys(){return opts19.homeOrder.filter(k=>!opts19.hidden.includes(k)&&homeTiles19.some(n=>id19(n)===k))}
  function appendGroup(container,title,keys,extra=[]){
    if(!keys.length&&!extra.length)return;
    const h=node('h2',null,title), grid=node('div','home19-grid');
    for(const k of keys){const tile=homeTiles19.find(n=>id19(n)===k);if(tile)grid.append(tile)}
    for(const n of extra)grid.append(n);
    [...grid.children].forEach((el,i)=>el.style.setProperty('--tool-order',String(i)));
    container.append(h,grid);
  }
  function extraGame(){const a=link('versus.html','');a.className='tile card';a.innerHTML='<strong>対戦広場</strong><span>ローカル・オンライン対戦（試験版）</span>';return a}
  function renderResults(){
    const results=$('deskResults'), inside=$('deskCategoryResults');if(!results)return;
    results.replaceChildren();if(inside)inside.replaceChildren();
    const all=visibleKeys(), q=query.trim().toLocaleLowerCase('ja');
    if(q){const hits=all.filter(k=>(names19[k]+' '+(homeTiles19.find(n=>id19(n)===k)?.textContent||'')).toLocaleLowerCase('ja').includes(q));appendGroup(results,'検索結果（全分類）',hits,/対戦|オンライン|通信/.test(q)?[extraGame()]:[]);if(!results.childElementCount)results.append(node('p','desk-empty','一致する機能がありません。'));if(inside)inside.append(node('p','desk-empty','検索結果を机の下に表示しています。'));return}
    if(zone===null){appendGroup(results,'お気に入り',all.filter(k=>opts19.favorites.includes(k)));return}
    const group=all.filter(k=>group19[k]===zone);
    appendGroup(inside,'道具を選ぶ',group,zone===3?[extraGame()]:[]);
    if(!group.length&&zone!==3)inside.append(node('p','desk-empty','表示する機能がありません。設定からホーム画面の表示を変更できます。'));
  }
  function bindCard(b,i){
    let press=null;
    function reset(){press=null;b.classList.remove('desk-held');for(const k of ['--drag-x','--drag-y','--rx','--ry'])b.style.removeProperty(k)}
    b.addEventListener('pointerdown',e=>{if(animating||reduced()||!e.isPrimary||e.button!==0)return;press={x:e.clientX,y:e.clientY,id:e.pointerId};b.classList.add('desk-held');try{b.setPointerCapture(e.pointerId)}catch{}});
    b.addEventListener('pointermove',e=>{if(!press||press.id!==e.pointerId)return;const dx=e.clientX-press.x,dy=e.clientY-press.y,clamp=(x,m)=>Math.max(-m,Math.min(m,x));b.style.setProperty('--drag-x',`${clamp(dx*.34,26)}px`);b.style.setProperty('--drag-y',`${clamp(dy*.34,24)}px`);b.style.setProperty('--ry',`${clamp(dx*.18,13)}deg`);b.style.setProperty('--rx',`${clamp(-dy*.18,13)}deg`)});
    b.addEventListener('pointerup',e=>{if(!press)return;const dx=e.clientX-press.x,dy=e.clientY-press.y;reset();if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)){changeZone(i)}});
    b.addEventListener('pointercancel',reset);b.addEventListener('lostpointercapture',reset);b.addEventListener('blur',reset);
    b.addEventListener('click',()=>changeZone(i));
  }
  function makeStage(){
    const s=node('div','desk-stage'+(zone!==null?' desk-zone':''));s.id='deskStage';s.innerHTML=propHTML;
    if(zone!==null){s.dataset.zone=String(zone);s.style.setProperty('--zone-pan-x',`${-categories[zone].x*20}px`);s.style.setProperty('--zone-pan-y',`${-categories[zone].y*14}px`)}
    const p=node('div','desk-plane');s.append(p);
    if(zone===null){
      const brand=node('div','desk-brand');brand.innerHTML='<p class="desk-kicker">TOOLS FOR EVERYWHERE</p><h2 class="desk-heading">OFFLINE</h2><p class="desk-subtitle">いつでも使える、手元の道具箱</p>';p.append(brand);
      const grid=node('div','desk-grid');
      categories.forEach((c,i)=>{const b=button('','desk-choice');b.dataset.deskCategory=String(i);b.style.setProperty('--desk-card',c.color);b.style.setProperty('--tool-order',String(i));b.setAttribute('aria-label',c.name+'を開く');b.innerHTML=`<span class="desk-symbol">${icon(c)}<span class="desk-dir" aria-hidden="true">${c.arrow}</span></span><span><span class="desk-index">0${i+1} / ${c.en}</span><strong>${c.label}</strong><small>${c.desc}</small></span>`;bindCard(b,i);grid.append(b)});
      p.append(grid);const hint=node('p','desk-note');hint.innerHTML='<span class="desk-dot" aria-hidden="true"></span>カードに触れて、道具を取り出す<span class="desk-dot" aria-hidden="true"></span>';p.append(hint);
    }else{
      const c=categories[zone], b=button('← 中央の机に戻る','desk-return');b.id='deskReturn';b.addEventListener('click',()=>changeZone(null));p.append(b);
      const head=node('div','desk-zone-head');head.style.setProperty('--desk-card',c.color);const sym=node('div','desk-zone-icon');sym.innerHTML=icon(c);const copy=node('div');copy.append(node('p','desk-kicker',`0${zone+1} / ${c.en} ${c.arrow}`),node('h2','desk-heading',c.name),node('p','desk-note',c.desc));head.append(sym,copy);p.append(head);
      const r=node('div','desk-category-results');r.id='deskCategoryResults';p.append(r);
    }return s;
  }
  function drawHome(){
    const frag=document.createDocumentFragment();frag.append(makeStage());
    const label=node('label','desk-search-label','すべての機能を検索');label.htmlFor='homeSearch19';const inp=node('input','search19');inp.id='homeSearch19';inp.type='search';inp.placeholder='機能名・キーワード';inp.value=query;inp.addEventListener('input',()=>{query=inp.value;renderResults()});frag.append(label,inp);
    const r=node('div','desk-results');r.id='deskResults';frag.append(r);
    const links=node('nav','desk-system-links');links.setAttribute('aria-label','アプリ管理');links.append(link('connect.html','外部サービス連携'),link('privacy.html','プライバシー'));frag.append(links);
    const e=node('section','desk-emergency');e.append(node('h2',null,'防災・緊急時'));const g=node('div','home19-grid');g.append(...origEmergency19);e.append(g);frag.append(e);home19.replaceChildren(frag);renderResults();
  }
  function cancelTransition(){clearTimeout(timer);clearTimeout(settleTimer);++transitionToken;animating=false;const s=$('deskStage');if(s){s.classList.remove('desk-moving','desk-arrive');s.querySelectorAll('.is-selected,.desk-held').forEach(n=>n.classList.remove('is-selected','desk-held'));s.removeAttribute('aria-busy')}}
  function changeZone(next){
    if(animating||page!=='home'||next===zone)return;
    const s=$('deskStage'), c=categories[next===null?zone:next], dir=next===null?-1:1, dx=-c.x*dir*102,dy=-c.y*dir*70;
    const noMotion=reduced(), token=++transitionToken;animating=true;query='';clearTimeout(settleTimer);s.classList.remove('desk-arrive');
    const finish=()=>{
      if(token!==transitionToken||page!=='home')return;zone=next;animating=false;drawHome();const n=$('deskStage');
      n.style.setProperty('--desk-from-x',`${-dx*.48}px`);n.style.setProperty('--desk-from-y',`${-dy*.48}px`);
      if(!noMotion){n.classList.add('desk-arrive');settleTimer=setTimeout(()=>n.classList.remove('desk-arrive'),700)}
      window.scrollTo(0,0);const focus=next!==null?$('deskReturn'):n.querySelector(`.desk-choice[data-desk-category="${categories.indexOf(c)}"]`);focus?.focus({preventScroll:true});
    };
    if(noMotion){finish();return}
    s.setAttribute('aria-busy','true');s.style.setProperty('--desk-x',`${dx}px`);s.style.setProperty('--desk-y',`${dy}px`);
    if(next!==null){const card=s.querySelector(`[data-desk-category="${next}"]`),grid=s.querySelector('.desk-grid');if(card&&grid){const a=card.getBoundingClientRect(),g=grid.getBoundingClientRect();card.style.setProperty('--card-x',`${g.x+g.width/2-a.x-a.width/2}px`);card.style.setProperty('--card-y',`${g.y+g.height/2-a.y-a.height/2-20}px`);card.classList.add('is-selected')}}
    s.classList.add('desk-moving');timer=setTimeout(finish,next===null?370:550);
  }
  // Keep all original handlers synchronous, especially iOS sensor permission requests.
  renderTiles19=function(){cancelTransition();drawHome()};
  const previousOpen=open;
  open=function(p){
    cancelTransition();const d=$('detail'), isTool=Object.prototype.hasOwnProperty.call(group19,p)&&!emergency19.has(p);
    if(d){d.classList.toggle('desk-workbench',isTool);if(isTool)d.style.setProperty('--bench-color',categories[group19[p]].color)}
    previousOpen(p);
    if(p==='home'){const back=$('back');if(back)back.textContent='← 戻る';window.scrollTo(0,0)}
    else if(isTool){$('back').textContent='← 机に戻る'}else if($('back'))$('back').textContent='← 戻る';
  };
  if(page==='home')drawHome();
})();
