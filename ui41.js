/* OFFLINE 4.1 UI controller. Never delays actions or starts network requests. */
(()=>{'use strict';
const root=document.documentElement,body=document.body,$=id=>document.getElementById(id);
const pages={'index.html':'home','':'home','tools.html':'tools','map39.html':'map','vault40.html':'vault','games.html':'games','versus.html':'versus','game.html':'star','connect.html':'connect','privacy.html':'privacy','update.html':'update','install.html':'install'};
const route=pages[location.pathname.split('/').pop()]||'other',key='offline-ui41-style',reduce=matchMedia('(prefers-reduced-motion: reduce)');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}};
const stored=k=>{try{return localStorage.getItem(k)}catch{return null}};
let style=stored(key)==='calm'?'calm':'rich';
root.classList.add('ui41');root.dataset.ui41Page=route;
function motionMode(motion,low,reduced,choice,hidden,emergency){return motion==='off'||reduced||hidden||emergency?'off':low||choice==='calm'?'calm':'rich'}
function emergency(){return route==='home'&&(body.classList.contains('emergency33')||document.querySelector('#deskStage[data-zone="6"]')||typeof page==='string'&&typeof emergency19!=='undefined'&&emergency19.has(page))}
function sync(){const opt=read('offline19-options',{}),pref=read('offline-settings-v18',{}),intensity=Number(stored('offline-motion-intensity')??100),motion=intensity===0?'off':root.dataset.motion19||opt.motion,low=stored('offline19-power')==='low'||opt.power==='low'||intensity>0&&intensity<=25;root.dataset.ui41Motion=motionMode(motion,low,reduce.matches,style,document.hidden,!!emergency());const colors={mint:'#12695d',blue:'#245d9b',purple:'#6b439e',orange:'#a24b22'};root.style.setProperty('--ui-action',colors[opt.accent]||'#235840');root.dataset.ui41Theme=pref.theme==='dark'||pref.theme==='light'?pref.theme:'auto';const control=$('ui41Style');if(control)control.value=style}
const timers=new WeakMap(),activeEffects=new Set(),classes=['ui41-tap','ui41-in','ui41-result','ui41-button-tap','ui41-paper-in'];
function clearEffect(el){const state=timers.get(el);if(state){clearTimeout(state.timer);cancelAnimationFrame(state.frame);timers.delete(el)}activeEffects.delete(el);for(const c of classes)el.classList.remove(c)}
function animate(el,cls,ms=520){
 if(!el?.isConnected||root.dataset.ui41Motion!=='rich'||emergency()||document.hidden)return;
 const repeated=timers.has(el);clearEffect(el);
 const state={timer:0,frame:0};timers.set(el,state);activeEffects.add(el);
 const play=()=>{if(timers.get(el)!==state)return;if(!el.isConnected||document.hidden||root.dataset.ui41Motion!=='rich'||emergency()){clearEffect(el);return}el.classList.add(cls);state.timer=setTimeout(()=>clearEffect(el),ms)};
 if(repeated)state.frame=requestAnimationFrame(()=>{state.frame=requestAnimationFrame(play)});else play();
}
function clearInactiveEffects(){if(document.hidden||root.dataset.ui41Motion!=='rich'||emergency())for(const el of [...activeEffects])clearEffect(el)}
function create(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function settings(){const d=$('deskAccess32');if(!d||$('ui41Style'))return;const label=create('label');label.className='ui41-mode';label.append(create('span','遊び心の演出'));const select=create('select');select.id='ui41Style';for(const [value,text] of [['rich','豊か（カード・スタンプ・紙の演出）'],['calm','控えめ（短い演出）']]){const o=create('option',text);o.value=value;select.append(o)}select.value=style;select.addEventListener('change',()=>{style=select.value==='calm'?'calm':'rich';try{localStorage.setItem(key,style)}catch{}sync()});label.append(select);d.append(label)}
const messages=['机の住人：今日もおつかれさま。','机の住人：圏外でも、道具はここに。','机の住人：書類は引き出しへ。','机の住人：小さな探検に出かけよう。','机の住人：ひとやすみも大切。','机の住人：準備万端！','机の住人：道具は色付きのカードから選べます。','机の住人：ゲームで集めた記念品は展示室へ。','机の住人：機能名で検索すればカードを探せます。','机の住人：通信がない場所では保存済みの地図を使いましょう。'];
function resident(){const stage=$('deskStage');if(!stage||stage.hasAttribute('data-zone')||stage.querySelector('.desk41-resident'))return;const plane=stage.querySelector('.desk-plane');if(!plane)return;const box=create('div');box.className='desk41-resident';const b=create('button');b.type='button';b.setAttribute('aria-label','机の住人に話しかける');const img=create('img');img.src='mascot.svg';img.alt='';img.width=32;img.height=32;b.append(img);const text=create('p','机の住人：タップしてみよう。');text.setAttribute('role','status');let n=-1;b.addEventListener('click',()=>{n=(n+1)%messages.length;text.textContent=messages[n];animate(b,'ui41-tap',520);window.OfflineMotion?.play(img,'cheer');window.OfflineSound?.play('confirm')});box.append(b,text);plane.append(box)}
function syncTabs(){if(route!=='tools')return;for(const b of document.querySelectorAll('nav button[data-tab]')){const section=$(b.dataset.tab);if(section)b.setAttribute('aria-pressed',String(!section.hidden))}}
function homeRefresh(){sync();settings();resident();window.OfflineMotionScenes?.desk($('deskStage'));if(window.OfflineMenu420)window.OfflineMenu420.home($('deskStage'));else window.OfflineJuice?.desk($('deskStage'));window.OfflineMotionScenes?.settings($('deskAccess32'))}
function observe(id,fn,options={childList:true}){const e=$(id);if(e)new MutationObserver(fn).observe(e,options)}
function appear(e){if(e&&!e.hidden)animate(e,route==='tools'||route==='vault'?'ui41-paper-in':'ui41-in',320)}
// Observe only selected containers; no global animation of GPS readings or gameplay boards.
if(route==='home'){
 let scheduled=false;
 const refresh=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;homeRefresh()})};
 observe('home',changes=>{if(changes.some(m=>m.target===$('home')))refresh();else if(changes.some(m=>m.target.id==='deskResults')){const r=$('deskResults');if(r?.childElementCount){if(window.OfflineMenu420)window.OfflineMenu420.filter(r);else appear(r)}}},{childList:true,subtree:true});
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-motion19','data-theme','data-zoom19']});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['class']});
 homeRefresh();
}
if(route==='tools'){
 syncTabs();for(const id of ['qr','image','video','roulette'])observe(id,()=>{syncTabs();appear($(id))},{attributes:true,attributeFilter:['hidden']});
}
if(route==='games')observe('gamehome38',()=>appear($('gamehome38')),{attributes:true,attributeFilter:['hidden']});
if(route==='vault'){
 for(const id of ['editor','preview'])observe(id,()=>appear($(id)),{attributes:true,attributeFilter:['hidden']});
 observe('results',()=>{const out=$('results');if(out?.childElementCount)appear(out)});
}
if(route==='map'){observe('manager',()=>appear($('manager')),{attributes:true,attributeFilter:['hidden']});observe('results',()=>{const out=$('results');if(out?.childElementCount)appear(out)});}
// Only explicit result updates trigger feedback, never errors or live sensor output.
const statusIds=route==='tools'?['qrStatus','imageStatus','videoStatus','winner']:route==='vault'?['status']:route==='connect'?['result']:[];
for(const id of statusIds)observe(id,()=>{const e=$(id),t=e?.textContent.trim()||'';if(id==='winner'&&t||/^(資料を端末内に保存しました|資料を削除しました|書き出しを開始しました|コピーしました|生成しました|変換完了|保存しました|完了|作成しました)/.test(t))animate(e,'ui41-result')},{childList:true,characterData:true,subtree:true});
document.addEventListener('click',e=>{const t=e.target instanceof Element?e.target.closest('button,a,input[type=checkbox]'):null;if(!t||t.disabled||t.getAttribute('aria-disabled')==='true'||emergency()||t.closest('.desk-urgent,.desk-urgent-shortcut,.desk41-resident,#deskSkipMotion,.desk-page-skip'))return;if(t.matches('.desk-choice,.tile,.game-link,input[type=checkbox]')&&(route==='home'||route==='vault'||route==='tools'))animate(t,'ui41-tap');else if(route==='tools'&&t.matches('nav button,section button')||route==='vault'&&t.matches('button')||route==='games'&&t.closest('#nav37,#gamehome38')||route==='map'&&t.closest('#searchbox,#mapLaunch395,#manager')||route==='versus'&&t.closest('#lobby'))animate(t,'ui41-button-tap',260)},{capture:true,passive:true});
window.addEventListener('offline-motion-intensity-change',sync);document.addEventListener('change',()=>sync(),{passive:true});
document.addEventListener('visibilitychange',()=>{sync();clearInactiveEffects()});window.addEventListener('pageshow',()=>{sync();if(route==='home')homeRefresh();syncTabs()});window.addEventListener('storage',e=>{if(e.key===key)style=stored(key)==='calm'?'calm':'rich';sync()});reduce.addEventListener?.('change',()=>{sync();clearInactiveEffects()});window.addEventListener('pagehide',()=>{for(const el of [...activeEffects])clearEffect(el)});sync();
if(window.__OFFLINE_UI41_TEST__)window.__offlineUI41={motionMode};
})();
