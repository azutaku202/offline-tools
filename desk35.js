/* Layout only: retain the original tool nodes, listeners and persistence. */
(()=>{'use strict';
const root=document.documentElement;
const $=id=>document.getElementById(id);
root.classList.add('desk35');
// Avoid duplicated controls above the cards. The original controls are moved, not copied.
const access=$('deskAccess32'),header=$('deskHeaderActions');
if(access&&header){
 const admin=document.createElement('div');admin.className='desk35-admin';
 for(const id of ['settingsBtn','updateCheck','deskMusic31','deskMusicRetry']){const el=$(id);if(el)admin.append(el)}
 const bgm=header.querySelector('[data-bgm-settings55]');if(bgm)admin.append(bgm);access.append(admin);access.querySelector('summary').textContent='表示・音楽・更新の設定';const shortcut=document.createElement('button');shortcut.type='button';shortcut.className='action secondary d86-settings';shortcut.textContent='設定';shortcut.setAttribute('aria-controls','deskAccess32');shortcut.setAttribute('aria-expanded',String(access.open));shortcut.onclick=()=>{access.open=!access.open;if(access.open)access.scrollIntoView({block:'nearest',behavior:'auto'})};access.addEventListener('toggle',()=>shortcut.setAttribute('aria-expanded',String(access.open)));header.append(shortcut);
 const update=$('updateCheck');update?.addEventListener('click',()=>{const status=$('updateStatus');if(status){status.scrollIntoView({block:'nearest',behavior:'auto'})}});
 // For emergency pages other than the emergency folder, retain a normal readable tool sheet.
 const detail=$('detail');
 function emergencyFolder(){
  const em=$('em31');detail.classList.toggle('em35folder',!!em);if(!em||em.dataset.desk35Ready)return;
  const cards=[...em.children].filter(n=>n.classList.contains('card'));
  const contact=cards.find(n=>n.querySelector('a[href="tel:119"]'));
  const groups=[
   ['loc','現在地','位置を確認・共有',n=>!!n.querySelector('#em31loc')],
   ['near','避難場所・避難所','取得・保存済み一覧',n=>!!n.querySelector('#em31near')],
   ['safe','安否伝言・SOS','連絡用の文章・表示',n=>!!n.querySelector('#e33safe')],
   ['guide','災害別の行動','行動ガイド・公式情報',n=>/災害別の行動|公式情報/.test(n.querySelector('h3')?.textContent||'')],
   ['prep','事前の備え','家族・備蓄・メモ',n=>!!n.querySelector('#e33contact,#e33people,#em31note,#stock465rows')],
  ];
  // Fail open: never hide a card we cannot classify.
  if(!contact||groups.some(g=>!cards.some(g[3]))||cards.some(n=>n!==contact&&!groups.some(g=>g[3](n))))return;
  em.dataset.desk35Ready='1';em.querySelector('h2')?.classList.add('em35-title');contact.classList.add('em35-contact');
  for(const a of contact.querySelectorAll('a[href^="tel:"]')){const m=a.textContent.trim().match(/^(\d+)\s*(.*)$/);if(m){const strong=document.createElement('strong');strong.textContent=m[1];const span=document.createElement('span');span.textContent=m[2];a.replaceChildren(strong,span)}}
  em.querySelector('.work33-emnav')?.remove();
  const nav=document.createElement('nav');nav.className='em35-tabs';nav.setAttribute('aria-label','防災の機能を選ぶ');contact.after(nav);
  const panels=new Map();for(const [id,label,desc,match] of groups){const panel=document.createElement('section');panel.className='em35-panel';panel.id='em35-'+id;panel.setAttribute('aria-label',label);for(const card of cards.filter(match))panel.append(card);nav.parentNode.insertBefore(panel,em.querySelector(':scope > p.muted'));panels.set(id,panel)}
  const messagePanel=panels.get('safe');const sos=em.querySelector('[data-open="sos"]');if(sos&&messagePanel){const extra=sos.cloneNode(true);messagePanel.querySelector('.card')?.append(extra)}
  let chosen='loc';const buttons=new Map();
  function select(id){chosen=id;for(const [key,panel] of panels)panel.hidden=id!=='all'&&id!==key;for(const [key,btn] of buttons)btn.setAttribute('aria-pressed',String(key===id));}
  for(const [id,label,desc] of [...groups,['all','すべて表示','全ノートを一覧']]){const btn=document.createElement('button');btn.type='button';btn.dataset.em35=id;btn.setAttribute('aria-pressed','false');if(id!=='all')btn.setAttribute('aria-controls','em35-'+id);const t=document.createElement('span');t.textContent=label;const sub=document.createElement('small');sub.textContent=desc;btn.append(t,sub);btn.onclick=()=>select(id);buttons.set(id,btn);nav.append(btn)}
  select(chosen);
 }
 const before=open;open=function(p){const r=before(p);emergencyFolder();if(p!=='home'&&$('back'))$('back').textContent='← ホーム';return r};
 emergencyFolder();
}else{
 // The standalone tools share the same desk material and display preferences.
 try{
 const style=JSON.parse(localStorage.getItem('offline-desk-style33')||'{}');if(['oak','maple','mint','night'].includes(style.desk))root.dataset.desk33=style.desk;
 const options=JSON.parse(localStorage.getItem('offline19-options')||'{}');root.dataset.zoom19=options.text==='large'?'large':'normal';root.dataset.motion19=options.motion==='off'?'off':'auto';
 const con=localStorage.getItem('offline-desk-contrast32')||'auto';root.dataset.contrast32=con==='high'||(con==='auto'&&matchMedia('(prefers-contrast: more)').matches)?'high':'normal';
 }catch{}
 const back=document.body.querySelector(':scope > a[href="index.html"],:scope > a[href="games.html"]');if(back){back.href='index.html';back.textContent='← ホーム'}
}
})();
