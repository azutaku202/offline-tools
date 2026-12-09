/* OFFLINE 5 UI behavior: existing controls remain the single source of truth.
   No network, new save keys, device fingerprint, or dependencies. */
(function(root){'use strict';
const catalog={
 mine:['puzzle','#244761','#caeaff','M3 3h18v18H3z M3 9h18 M3 15h18 M9 3v18 M15 3v18 M11 11l2 2 M13 11l-2 2','マインスイーパー 地雷 minesweeper'],
 hoshiken:['action','#452f48','#ffd6a4','M4 12l5-5 4 4 4-4 3 3-5 7-5 3-6-8 M12 4v3 M4 6l2 2 M20 4l-2 2','星拳 格闘 アクション リオ'],
 pinball:['action','#37284c','#ffe1a0','M5 3h14v18H5z M8 7h.01 M16 7h.01 M12 12h.01 M8 18l4-3 4 3 M18 16v3','ピンボール pinball'],
 breakout:['action','#173e41','#9ce5cd','M4 4h5v3H4z M10 4h5v3h-5z M16 4h4v3h-4z M5 9h6v3H5z M13 9h6v3h-6z M13 16h.01 M7 20h10','ブロック崩し breakout'],
 bomber:['action','#352c38','#ffc98e','M16.5 7.5a7.5 7.5 0 1 0 4 6.6 M16.5 7.5l2-2 M18 5l1.5-1.5 M20 3h.01 M18 2v1 M22 5h-1 M21 9l-2-1','爆発王 ボンバー bom'],
 cards:['board','#563541','#ffd5bb','M8 3h11v15H8z M5 6H3v15h11v-2 M13.5 7l3 3.5-3 3.5-3-3.5z','カード 四色 つなぎ'],
 reversi:['board','#1c493b','#e2f2c5','M3 3h18v18H3z M3 9h18 M3 15h18 M9 3v18 M15 3v18 M10.5 10.5h.01 M13.5 13.5h.01','オセロ リバーシ reversi'],
 shogi:['board','#624b32','#ffe7b3','M7 3l5-2 5 2 3 18H4z M12 6v11 M8 10h8 M8 14h8','将棋 しょうぎ'],
 air:['action','#214959','#b4ecff','M4 3h16v18H4z M4 12h16 M12 6h.01 M12 18h.01 M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0','ホッケー エア マグネット 加速'],
 fall:['puzzle','#303855','#d6caff','M4 4h5v5H4z M9 4h5v5H9z M9 9h5v5H9z M14 9h5v5h-5z M4 17h5v4H4z M14 17h5v4h-5z','テトリス 手とリス 落ち物 パズル'],
 germs:['puzzle','#234b50','#b7f1d8','M5 5a4 4 0 0 1 6 0l8 8a4 4 0 0 1-6 6l-8-8a4 4 0 0 1 0-6z M9 15l6-6 M17 3v4 M15 5h4 M3 17v4 M1 19h4','細菌撲滅 ドクターマリオ カプセル'],
 merge:['puzzle','#604a39','#f7dcab','M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z M6 7h2 M16 6h2v2 M6 17h2 M16 17h2','2048 数字 合体'],
 tic:['board','#354a66','#d3e9ff','M9 3v18 M15 3v18 M3 9h18 M3 15h18 M4.5 4.5l3 3 M7.5 4.5l-3 3 M17 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0','三目並べ まるばつ'],
 memory:['board','#503d5e','#f0d7fb','M4 5h10v14H4z M10 3h10v14h-3 M7 12h4 M9 10v4','神経衰弱 トランプ'],
 wolf:['board','#31374e','#e6d7ff','M15 3a9 9 0 1 0 6 12 8 8 0 0 1-6-12z M17 6h4 M19 4v4','人狼 推理'],
 guess:['board','#465733','#e6f5b7','M8 8a4 4 0 1 1 7 3c-2 2-3 2-3 5 M12 20h.01','数字当て 推理'],
 dice:['chance','#58482e','#ffe2a4','M4 4h16v16H4z M8 8h.01 M16 8h.01 M12 12h.01 M8 16h.01 M16 16h.01','サイコロ さいころ 抽選'],
 coin:['chance','#605035','#ffe9b3','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 6v12 M8 9h6a2 2 0 0 1 0 4h-4a2 2 0 0 0 0 4h6','コイン 表 裏 抽選'],
 star:['action','#243453','#b4d9ff','M12 2l2.8 6.2 6.7.7-5 4.6 1.4 6.5-5.9-3.4-5.9 3.4 1.4-6.5-5-4.6 6.7-.7z M12 10v4','STAR CORE スターコア 星核'],
 online:['online','#315344','#c2f0dd','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c-6 5-6 13 0 18 M12 3c6 5 6 13 0 18','通信対戦 オンライン フレンド']
};
const categories=[['all','すべて'],['action','アクション'],['puzzle','パズル'],['board','ボード・思考'],['chance','抽選'],['online','通信対戦']];
function normalize(v){return String(v??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).trim()}
function matches(id,label,category,query){const entry=catalog[id];if(category!=='all'&&entry?.[0]!==category)return false;const hay=normalize(label+' '+(entry?.[4]||''));return normalize(query).split(/\s+/).filter(Boolean).every(w=>hay.includes(w))}
const api={normalize,matches,categories,catalog};
if(typeof module==='object'&&module.exports){module.exports=api;return}
const d=root.document;if(!d)return;
const el=(tag,text,cls)=>{const n=d.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,cls)=>{const b=el('button',text,cls);b.type='button';return b};
function icon(id){const data=catalog[id];if(!data)return null;const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg'),path=d.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','d50-icon');path.setAttribute('d',data[3]);svg.append(path);return svg}
function theme(element,id){const data=catalog[id];if(data){element.style.setProperty('--d50-game-bg',data[1]);element.style.setProperty('--d50-game-fg',data[2])}}
function decorateTitle(container,id){theme(container,id);const target=container.querySelector('.hero-symbol38'),art=icon(id);if(target&&art){target.replaceChildren(art);target.setAttribute('aria-hidden','true')}}
function modeGrid(container,label,select){const options=[...select.options];if(!options.length||options.length>5)return ()=>{};const heading=el('p','モードを選択','d50-section-label'),group=el('div',undefined,'d50-mode-grid');group.setAttribute('role','group');group.setAttribute('aria-label','モードを選択');const buttons=[];
 const sync=()=>{for(const [v,b] of buttons)b.setAttribute('aria-pressed',String(v===select.value))};
 for(const option of options){const b=btn(option.textContent);b.addEventListener('click',()=>{if(select.value!==option.value){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}))}sync()});buttons.push([option.value,b]);group.append(b)}
 container.append(heading,group);label.hidden=true;sync();return sync
}
function initLibrary(){const nav=d.getElementById('nav37');if(!nav||d.getElementById('d50GameFilter'))return;
 let chosen='all',last=null,wasHidden=nav.hidden;
 const filter=el('section',undefined,'d50-filter');filter.id='d50GameFilter';filter.setAttribute('aria-label','ゲームを探す');const label=el('label','ゲームを探す'),input=el('input');input.type='search';input.placeholder='ゲーム名で検索';input.autocomplete='off';label.append(input);const chips=el('div',undefined,'d50-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','ジャンル');const count=el('p','','d50-count');count.setAttribute('role','status');count.setAttribute('aria-live','polite');const entries=[...nav.children].filter(n=>n.dataset.game50);const controls=[];
 for(const entry of entries){const id=entry.dataset.game50,art=icon(id);theme(entry,id);if(art){const frame=el('span',undefined,'d50-game-art');frame.append(art);const prev=entry.querySelector('.shelf-symbol38');if(prev)prev.replaceWith(frame);else entry.prepend(frame)}entry.addEventListener('click',()=>{last=id},{capture:true})}
 function refresh(){let n=0;for(const entry of entries){entry.hidden=!matches(entry.dataset.game50,entry.textContent,chosen,input.value);if(!entry.hidden)n++}for(const [id,b] of controls)b.setAttribute('aria-pressed',String(chosen===id));count.textContent=n?String(n)+' 件のゲーム':'一致するゲームがありません。検索語やジャンルを変更してください。'}
 for(const [id,name] of categories){const b=btn(name);b.addEventListener('click',()=>{chosen=id;refresh()});controls.push([id,b]);chips.append(b)}
 input.addEventListener('input',refresh);input.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Escape'&&input.value){e.preventDefault();input.value='';refresh()}else if(e.key==='Enter'){const first=entries.find(n=>!n.hidden);if(first){e.preventDefault();first.focus()}}});
 filter.append(label,chips,count);nav.before(filter);filter.hidden=nav.hidden;refresh();
 new MutationObserver(()=>{filter.hidden=nav.hidden;if(wasHidden&&!nav.hidden&&last){const target=entries.find(n=>n.dataset.game50===last&&!n.hidden);if(target)root.requestAnimationFrame(()=>{if(!nav.hidden&&target.isConnected){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'auto'})}})}wasHidden=nav.hidden}).observe(nav,{attributes:true,attributeFilter:['hidden']})
}
function showResult(kind,details,actions){
 const host=actions.host||d.getElementById('play37');if(!host||host.hidden||d.getElementById('d50Result'))return ()=>{};
 const dlg=el('dialog',undefined,'d50-result-sheet');if(typeof dlg.showModal!=='function')return ()=>{};dlg.id='d50Result';dlg.setAttribute('aria-labelledby','d50ResultHeading');theme(dlg,kind);
 dlg.dataset.outcome=['win','lose','draw','finish'].includes(details.outcome)?details.outcome:'finish';
 const name=actions.name||'ゲーム',banner=el('div',undefined,'d50-result-banner'),art=icon(kind),caption=el('p',name,'d50-result-game'),title=el('h2',details.title||'ゲーム終了');title.id='d50ResultHeading';
 if(art)banner.append(art);banner.append(caption,title);
 const stats=el('dl',undefined,'d50-result-stats');
 const stat=(name,value)=>{const line=el('div');line.append(el('dt',name),el('dd',String(value)));stats.append(line)};
 for(const [label,value] of details.stats||[])if(value!==undefined&&value!==null)stat(label,value);
 const notes=el('div',undefined,'d50-result-notes');for(const id of ['scorebookResult','trophyResult']){const source=d.getElementById(id);if(source&&!source.hidden&&source.textContent.trim())notes.append(el('p',source.textContent.trim()))}
 const controls=el('div',undefined,'d50-result-actions'),again=btn(details.againLabel||'もう一度遊ぶ','d50-primary'),back=btn(actions.backLabel||'タイトルへ戻る',actions.again?'d50-secondary':'d50-primary'),close=btn('結果画面を閉じる','d50-secondary');
 const remove=()=>{if(dlg.open)dlg.close();dlg.remove()};again.addEventListener('click',()=>{remove();actions.again()});back.addEventListener('click',()=>{remove();actions.back()});close.addEventListener('click',remove);dlg.addEventListener('cancel',e=>{e.preventDefault();remove()});
 if(typeof actions.again==='function')controls.append(again);controls.append(back,close);dlg.append(banner,stats,notes,controls);host.append(dlg);try{dlg.showModal()}catch{dlg.remove()}return remove;
}
function resultSheet(kind,model,actions){
 const won=kind==='bomber'?model.result==='win':model.stock>0,draw=kind==='bomber'&&model.result==='draw';
 const stats=[['スコア',Number(model.score||0).toLocaleString('ja-JP')],['プレイ時間',Math.floor(model.time/60)+'分 '+Math.floor(model.time%60)+'秒']];
 if(kind==='bomber')stats.push(['ラウンド勝利',model.wins[0]+' / '+model.goal]);else if(kind==='pinball')stats.push(['ミッション達成',model.mission]);else if(kind==='breakout')stats.push(['到達ステージ',model.level]);
 return showResult(kind,{outcome:draw?'draw':won?'win':kind==='bomber'?'lose':'finish',title:draw?'引き分け':won?(kind==='bomber'?'勝利！':'クリア！'):(kind==='bomber'?'敗北':'ゲーム終了'),stats},actions)
}
root.OfflineDesign50=Object.freeze({...api,modeGrid,decorateTitle,theme,resultSheet,showResult});
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',initLibrary,{once:true});else initLibrary();
})(typeof window==='undefined'?globalThis:window);
