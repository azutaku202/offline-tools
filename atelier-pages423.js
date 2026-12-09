/* Small, local page adapters: no extra dialogs, network requests, or timers. */
(function(root){
 'use strict';
 const settingGroups=['表示','速度計','外観・省電力・音','計測オプション','端末・権限診断'];
 function decorateDetail(page,content,layout){
  if(!content||layout!=='compact'||page!=='settings')return;
  const d=content.ownerDocument;
  const legacy=content.querySelector('#desk33style');legacy?.closest('.card')?.classList.add('at-legacy-settings');
  const prefs=content.querySelector('#prefs18');if(!prefs)return;
  for(const panel of Array.from(prefs.children)){
   if(panel.tagName!=='DIV'||!panel.classList.contains('card'))continue;
   const title=panel.querySelector('h3');if(!title||!settingGroups.includes(title.textContent.trim()))continue;
   const group=d.createElement('details');group.className='card at-settings-group';const summary=d.createElement('summary');summary.textContent=title.textContent;title.remove();panel.before(group);group.append(summary);
   while(panel.firstChild)group.append(panel.firstChild);panel.remove();
  }
 }
 function applyTools(d){
  const tabs=Array.from(d.querySelectorAll('[data-tab]'));const sync=()=>{const active=tabs.find(b=>b.dataset.tab===root.location.hash.slice(1))?.dataset.tab||'qr';for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.tab===active))};root.addEventListener('hashchange',sync);sync();
  for(const id of ['qrMake','imageApply','gifMake','draw'])d.getElementById(id)?.classList.add('at-primary');
 }
 function init(){const d=root.document;if(!d)return;const page=d.documentElement.dataset.atPage;if(page==='tools')applyTools(d)}
 const api={decorateDetail,settingGroups};
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.OfflineAtelierPages=Object.freeze(api);
 if(root.document?.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window!=='undefined'?window:globalThis);
