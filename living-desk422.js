/* OFFLINE Home: native-style navigation, original category buttons and handlers. */
(function(root){'use strict';const doc=root.document;if(!doc)return;
const sounds=['select','mapPin','toolOpen','go','favoriteOn','settingsOpen',null,'confirm','cardLift'];
const icons={profile:'M20 21v-2a7 7 0 0 0-7-7h-2a7 7 0 0 0-7 7v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8',collection:'M8 3h8v6a4 4 0 0 1-8 0V3M8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-5 3h10M8 18h8'};
function make(tag,cls,txt){const n=doc.createElement(tag);n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function section(text){return make('h2','app90-section',text)}
function item(href,label,key){const a=make('a','app90-link');a.href=href;a.dataset.appRole='secondary';const icon=make('span','app90-link-icon');icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';a.append(icon,make('strong','app90-link-copy',label));return a}
function decorate(stage){if(!stage||stage.classList.contains('app-home90')||stage.hasAttribute('data-zone'))return;
 const plane=stage.querySelector('.desk-plane'),grid=plane?.querySelector('.desk-grid');if(!grid)return;
 const buttons=Array.from(grid.querySelectorAll('[data-desk-category]'));if(buttons.length!==9)return;
 const first=buttons.find(b=>b.dataset.deskCategory==='0'),other=buttons.find(b=>b.dataset.deskCategory==='4'),em=buttons.find(b=>b.dataset.deskCategory==='6');if(!first||!other||!em)return;
 stage.classList.add('living-desk','app-home90');grid.classList.add('app90-grid');
 grid.insertBefore(section('メイン機能'),first);grid.insertBefore(em,other);grid.insertBefore(section('その他'),other);
 for(const b of buttons){const id=Number(b.dataset.deskCategory);b.dataset.appRole=id===6?'emergency':id<4?'primary':'secondary';if(id!==6){const arrow=b.querySelector('.desk-dir');if(arrow)arrow.textContent='›';b.addEventListener('click',()=>{if(!doc.hidden)root.OfflineSound?.play(sounds[id]||'select')});}}
 grid.append(item('profile.html','プロフィール','profile'),item('trophies.html','コレクション','collection'));
}
root.OfflineLivingDesk=Object.freeze({decorate,refresh(){}});
})(window);
