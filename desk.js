/* Reuse the existing tiles, settings and open() handlers, not a second app. */
(() => {
  'use strict';
  const categories = [
    {name:'計測ツール', label:'計測', en:'MEASURE', desc:'速度・方位・位置', color:'#b8d5e2', arrow:'↖', x:-1,y:-1, path:'M4 18a8 8 0 1 1 16 0M12 14l5-6M8 18h8'},
    {name:'活動・日常情報', label:'活動・日常', en:'DAILY', desc:'歩数・日の出・充電', color:'#bad5be', arrow:'↗', x:1,y:-1, path:'M3 12h4l3-7 4 14 3-7h4M4 4h16v16H4'},
    {name:'便利ツール', label:'便利ツール', en:'WORKSHOP', desc:'画像・動画・QR・抽選', color:'#e9d5aa', arrow:'↙', x:-1,y:1, path:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'},
    {name:'ゲーム', label:'ゲーム', en:'PLAY', desc:'STAR CORE・ミニゲーム', color:'#d4c3e3', arrow:'↘', x:1,y:1, path:'M4 9c1-4 15-4 16 0l2 8c0 3-4 3-7-1H9c-3 4-7 4-7 1zM6 11h5M8.5 8.5v5M16 11h.01M19 13h.01'}
  ];
  let zone = null, query = '', animating = false, transitionToken = 0, timer = null;
  const icon = c=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${c.path}"/></svg>`;
  const node = (tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
  const button = (txt,cls)=>{const n=node('button',cls,txt);n.type='button';return n};
  const link = (href,text)=>{const n=node('a',null,text);n.href=href;return n};
  const propHTML = '<div class="desk-props" aria-hidden="true"><div class="desk-prop map"></div><div class="desk-prop note"></div><div class="desk-prop compass"></div><div class="desk-prop cards"></div></div>';
  function visibleKeys(){return opts19.homeOrder.filter(k=>!opts19.hidden.includes(k)&&homeTiles19.some(n=>id19(n)===k))}
  function appendGroup(container,title,keys,extra=[]){if(!keys.length&&!extra.length)return;const h=node('h2',null,title), grid=node('div','home19-grid');for(const k of keys){const tile=homeTiles19.find(n=>id19(n)===k);if(tile)grid.append(tile)}for(const n of extra)grid.append(n);container.append(h,grid)}
  function extraGame(){const a=link('versus.html','');a.className='tile card';a.innerHTML='<strong>対戦広場</strong><span>ローカル・オンライン対戦（試験版）</span>';return a}
  function renderResults(){const target=$('deskResults');if(!target)return;target.replaceChildren();const all=visibleKeys();const q=query.trim().toLocaleLowerCase('ja');if(q){const hits=all.filter(k=>(names19[k]+' '+(homeTiles19.find(n=>id19(n)===k)?.textContent||'')).toLocaleLowerCase('ja').includes(q));appendGroup(target,'検索結果（全分類）',hits,/対戦|オンライン|通信/.test(q)?[extraGame()]:[]);if(!hits.length&&!target.childElementCount)target.append(node('p','desk-empty','一致する機能がありません。'));return}
    if(zone===null){appendGroup(target,'お気に入り',all.filter(k=>opts19.favorites.includes(k)));return}
    const group=all.filter(k=>group19[k]===zone);appendGroup(target,categories[zone].name,group,zone===3?[extraGame()]:[]);if(!group.length&&zone!==3)target.append(node('p','desk-empty','表示する機能がありません。設定からホーム画面の表示を変更できます。'));
  }
  function makeStage(){const s=node('div','desk-stage'+(zone!==null?' desk-zone':''));s.id='deskStage';if(zone!==null)s.dataset.zone=String(zone);s.innerHTML=propHTML;const p=node('div','desk-plane');s.append(p);
    if(zone===null){p.innerHTML='<p class="desk-kicker">TOOLS FOR EVERYWHERE</p><h2 class="desk-heading">OFFLINE</h2>';const grid=node('div','desk-grid');categories.forEach((c,i)=>{const b=button('','desk-choice');b.dataset.deskCategory=String(i);b.style.setProperty('--desk-card',c.color);b.setAttribute('aria-label',c.name+'を開く');b.innerHTML=`<span class="desk-symbol">${icon(c)}<span class="desk-dir" aria-hidden="true">${c.arrow}</span></span><span><strong>${c.label}</strong><small>${c.desc}</small></span>`;b.addEventListener('click',()=>changeZone(i));grid.append(b)});p.append(grid,node('p','desk-note','方向を選んで、ツールを開く'));
    }else{const c=categories[zone], b=button('← 中央メニュー','desk-return');b.id='deskReturn';b.addEventListener('click',()=>changeZone(null));p.append(b);const k=node('p','desk-kicker',c.en+' / '+c.arrow);const h=node('h2','desk-heading',c.name);const d=node('p','desk-note',c.desc);const sym=node('div','desk-zone-icon');sym.innerHTML=icon(c);p.append(sym,k,h,d)}return s;
  }
  function drawHome(){const frag=document.createDocumentFragment();frag.append(makeStage());const label=node('label','desk-search-label','すべての機能を検索');label.htmlFor='homeSearch19';const inp=node('input','search19');inp.id='homeSearch19';inp.type='search';inp.placeholder='機能名・キーワード';inp.value=query;inp.addEventListener('input',()=>{query=inp.value;renderResults()});frag.append(label,inp);const r=node('div','desk-results');r.id='deskResults';frag.append(r);const links=node('nav','desk-system-links');links.setAttribute('aria-label','アプリ管理');links.append(link('connect.html','外部サービス連携'),link('privacy.html','プライバシー'));frag.append(links);const e=node('section','desk-emergency');e.append(node('h2',null,'防災・緊急時'));const g=node('div','home19-grid');g.append(...origEmergency19);e.append(g);frag.append(e);home19.replaceChildren(frag);renderResults();
  }
  function changeZone(next){if(animating||page!=='home'||next===zone)return;const s=$('deskStage');const c=categories[next===null?zone:next];const dir=next===null?-1:1;const dx=-c.x*dir*72,dy=-c.y*dir*44;const reduced=opts19.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;const token=++transitionToken;animating=true;query='';const finish=()=>{if(token!==transitionToken)return;zone=next;animating=false;drawHome();const n=$('deskStage');n.style.setProperty('--desk-from-x',`${-dx*.5}px`);n.style.setProperty('--desk-from-y',`${-dy*.5}px`);if(!reduced)n.classList.add('desk-enter');window.scrollTo(0,0);if(next!==null)$('deskReturn')?.focus({preventScroll:true});else n.querySelector('.desk-choice')?.focus({preventScroll:true})};if(reduced){finish();return}s.style.setProperty('--desk-x',`${dx}px`);s.style.setProperty('--desk-y',`${dy}px`);s.classList.add('desk-moving');timer=setTimeout(finish,245)}
  // Old open('home') keeps its sensor cleanup and settings behavior; only its renderer is replaced.
  renderTiles19=function(){clearTimeout(timer);++transitionToken;animating=false;drawHome()};
  const previousOpen=open;open=function(p){clearTimeout(timer);++transitionToken;animating=false;previousOpen(p);if(p==='home'){const back=$('back');if(back)back.textContent='← 戻る';window.scrollTo(0,0)}};
  if(page==='home')drawHome();
})();
