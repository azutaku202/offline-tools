/* Local collection engine. No network, server identity, or external assets. */
(function(root){
'use strict';
const validId=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const tiers=['bronze','silver','gold','crystal','legend'];
const tierName={bronze:'銅',silver:'銀',gold:'金',crystal:'水晶',legend:'伝説'};
const dateText=t=>new Date(t).toLocaleDateString('ja-JP');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function create(storage,namespace,defs,clock=Date.now){
 if(!Array.isArray(defs)||defs.some(d=>!validId(d.id)||!integer(d.target)||d.target===0||!tiers.includes(d.tier)||typeof d.metric!=='string')||new Set(defs.map(d=>d.id)).size!==defs.length)throw Error('invalid trophy catalogue');
 const ids=new Set(defs.map(d=>d.id)),prefix=namespace+':',key=id=>prefix+'earned:'+id,showKey=prefix+'display';
 function get(k){try{return storage.getItem(k)}catch{return null}}
 function set(k,v){try{storage.setItem(k,v);return storage.getItem(k)===v}catch{return false}}
 function readDate(id){try{const v=JSON.parse(get(key(id)));return v&&integer(v.at)&&v.at<=8640000000000000?v.at:null}catch{return null}}
 function saveDate(id){const previous=readDate(id);if(previous!==null)return {ok:true,fresh:false,at:previous};const at=clock();if(!integer(at)||at>8640000000000000)return {ok:false};return {ok:set(key(id),JSON.stringify({at})),fresh:true,at}}
 function display(){try{const v=JSON.parse(get(showKey));return Array.isArray(v)?[...new Set(v.filter(id=>ids.has(id)))].slice(0,3):[]}catch{return []}}
 function rows(metrics={},options={}){
  return defs.map(d=>{const raw=metrics[d.metric],value=integer(raw)?Math.min(raw,d.target):0,at=readDate(d.id),earned=d.derived?value>=d.target:at!==null;return {...d,value:d.derived?value:earned?d.target:value,earned,at:earned?at:null,featured:earned&&display().includes(d.id)}})
 }
 function evaluate(metrics,{derived=false,quiet=false}={}){
  const fresh=[];let failed=false;
  for(const d of defs){if(!!d.derived!==derived||!integer(metrics[d.metric])||metrics[d.metric]<d.target)continue;const a=saveDate(d.id);if(!a.ok){failed=true;continue}if(a.fresh&&!quiet)fresh.push({...d,at:a.at})}
  if(fresh.length)root.OfflineAward72?.enqueue(fresh);return {fresh,failed};
 }
 function toggle(id,metrics={}){
  if(!rows(metrics).some(d=>d.id===id&&d.earned))return {ok:false,reason:'未獲得の記念品は飾れません。'};
  const old=display().filter(i=>rows(metrics).some(d=>d.id===i&&d.earned));
  if(!old.includes(id)&&old.length>=3)return {ok:false,reason:'展示は3個までです。'};
  const next=old.includes(id)?old.filter(i=>i!==id):[...old,id];
  return set(showKey,JSON.stringify(next))?{ok:true}:{ok:false,reason:'端末に保存できません。'};
 }
 return {rows,evaluate,display,toggle,defs};
}
function local(namespace,defs){let storage=null;try{storage=root.localStorage}catch{}return create(storage,namespace,defs)}
const shapes={
 crown:'M18 34L31 47L50 22L69 47L82 34L75 70H25Z M25 76H75V84H25Z',
 castle:'M14 80H86V88H14Z M24 76V61H18L50 42L82 61H76V76H57V64H43V76Z M28 43V35H21L50 14L79 35H72V43L50 30Z',
 crystal:'M50 8L81 40L65 88H35L19 40Z M50 8L50 88 M19 40H81',
 stone:'M12 50A38 38 0 1 0 88 50A38 38 0 1 0 12 50Z M24 48A26 17 0 1 0 76 48A26 17 0 1 0 24 48Z',
 rook:'M30 12H70L85 30L77 86H23L15 30Z M35 40H65 M50 29V70 M32 57H68',
 blocks:'M12 18H45V51H12Z M50 18H83V51H50Z M12 56H45V89H12Z M50 56H83V89H50Z',
 bomb:'M26 39A33 33 0 1 0 82 64A33 33 0 1 0 26 39Z M50 30L54 14L70 13L74 4 M72 17L86 14 M76 8L87 3',
 flask:'M39 9H61V42L81 76Q85 87 71 89H29Q15 87 19 76L39 42Z M31 67H69 M34 21H66',
 ball:'M15 50A35 35 0 1 0 85 50A35 35 0 1 0 15 50Z M31 33Q43 20 57 29',
 paddle:'M16 19H84V33H16Z M34 60A16 16 0 1 0 66 60A16 16 0 1 0 34 60Z M16 84H84V94H16Z',
 book:'M12 20H42L50 27L58 20H88V78H58L50 85L42 78H12Z M50 28V85 M22 35H39 M22 47H39 M61 35H78 M61 47H78',
 seal:'M50 9L63 21L80 19L83 36L94 50L83 64L80 81L63 79L50 91L37 79L20 81L17 64L6 50L17 36L20 19L37 21Z M26 50H74 M50 27V73',
 cup:'M27 16H73V38Q73 58 55 65V75H72V84H28V75H45V65Q27 58 27 38Z M27 24H13V38Q13 49 30 50 M73 24H87V38Q87 49 70 50'
};
function art(d,doc){const el=doc.createElement('span');el.className='tc-art';el.dataset.tier=d.tier;el.dataset.kind=d.kind||'trophy';const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');const p=doc.createElementNS(ns,'path');p.setAttribute('d',shapes[d.shape]||shapes.cup);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','5');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');svg.append(p);el.append(svg);return el}
function mount(parent,book,options={}){
 const doc=parent.ownerDocument,make=(tag,txt,cls)=>{const e=doc.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e},button=(txt,fn,cls)=>{const e=make('button',txt,cls);e.type='button';e.onclick=fn;return e};
 const section=make('section',null,'tc-shelf'),heading=make('h2',options.title||'トロフィー展示室'),caption=make('p',options.caption||'この端末のプレイ実績です。全国ランキング・公式大会実績ではありません。','tc-muted'),total=make('strong',null,'tc-count'),controls=make('div',null,'tc-filters'),grid=make('div',null,'tc-grid'),notice=make('p','','tc-note');notice.setAttribute('role','status');
 const display=make('div',null,'tc-feature'),detail=make('section',null,'tc-detail');detail.hidden=true;detail.setAttribute('aria-label','記念品の詳細');
 let current='all',category='all',chosen=null;
 function data(){try{return options.metrics?.()||{}}catch{return {}}}
 const filters=[['all','すべて'],['earned','獲得済み'],['locked','未獲得']];
 for(const [id,label] of filters){const b=button(label,()=>{current=id;render()});b.dataset.filter=id;controls.append(b)}
 const cats=make('select');cats.setAttribute('aria-label','種類');for(const value of ['all',...new Set(book.defs.map(d=>d.category))]){const o=make('option',value==='all'?'全種類':value);o.value=value;cats.append(o)}cats.onchange=()=>{category=cats.value;render()};controls.append(cats);
 section.append(heading,caption,total,display,controls,notice,grid,detail);parent.append(section);
 function show(id,focus=true){const metrics=data(),d=book.rows(metrics).find(d=>d.id===id);if(!d)return;chosen=id;detail.hidden=false;detail.replaceChildren();const title=make('h3',d.hidden&&!d.earned?'？？？':d.name);const back=button('詳細を閉じる',()=>{detail.hidden=true;chosen=null;grid.querySelector('[data-id="'+id+'"]')?.focus()});detail.append(title,back);
 if(d.earned){const preview=make('div',null,'tc-preview'),figure=art(d,doc);preview.append(figure);const label=make('label','鑑賞角度 '),range=make('input');range.type='range';range.min='0';range.max='360';range.step='5';range.value='0';range.oninput=()=>{figure.style.transform='rotateY('+Number(range.value)+'deg)'};label.append(range);window.OfflineMotionScenes?.trophy(figure,range);detail.append(preview,label,make('p','認定日：'+(d.at===null?'未保存':dateText(d.at))+' ／ 端末内記念品'));
 }else detail.append(make('p','未獲得'));
 detail.append(make('p',d.hidden&&!d.earned?'条件は獲得するまで非公開です。':d.description),make('p',d.hidden&&!d.earned?'':d.value+' / '+d.target));
 if(d.earned)detail.append(button(d.featured?'展示から外す':'プロフィール・棚に飾る',()=>{const r=book.toggle(id,data());if(r.ok)window.OfflineSound?.play('confirm');notice.textContent=r.ok?'展示を更新しました。':r.reason;render(false);show(id,false)}));
 if(focus){detail.scrollIntoView?.({block:'nearest',behavior:'auto'});back.focus()}
 }
 function tile(d){const tile=button('',()=>show(d.id),'tc-tile');tile.dataset.id=d.id;tile.dataset.locked=String(!d.earned);tile.append(art(d,doc),make('strong',d.hidden&&!d.earned?'？？？':d.name),make('small',d.earned?(d.kind==='stamp'?'スタンプ':tierName[d.tier])+'・獲得済み':d.hidden?'条件非公開':d.value+' / '+d.target));return tile}
 function render(restore=true){
 const rows=book.rows(data()),earned=rows.filter(d=>d.earned);total.textContent=earned.length+' / '+rows.length+' 種類';display.replaceChildren(make('h3','展示中（最大3個）'));const featured=earned.filter(d=>d.featured);if(featured.length){const row=make('div',null,'tc-feature-row');for(const d of featured)row.append(tile(d));display.append(row)}else display.append(make('p','獲得済みの記念品を選んで飾れます。','tc-muted'));for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.filter===current));
 const shown=rows.filter(d=>(category==='all'||category===d.category)&&(current==='all'||(current==='earned')===d.earned));grid.replaceChildren(...shown.map(tile));if(!shown.length)grid.append(make('p','該当する記念品はありません。','tc-muted'));if(restore&&chosen)show(chosen,false)
 }
 render();return {render,section,notice,show};
}
function announce(target,result,motion=true){if(!target||!result)return;target.hidden=!result.fresh.length&&!result.failed;target.textContent=result.fresh.length?'新しい記念品：'+result.fresh.map(d=>d.name).join('・')+(result.failed?'（一部保存失敗）':''):result.failed?'記念品を保存できません。':'';target.classList.toggle('tc-unlock',!!motion&&result.fresh.length>0)}
root.TrophyCollection=Object.freeze({create,local,mount,announce,art});
})(typeof window==='undefined'?globalThis:window);
