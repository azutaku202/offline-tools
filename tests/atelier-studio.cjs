'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const at=require('../atelier422.js'),core=require('../home-launcher.js');
let doc;
class Node{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentElement=null;this.className='';this.textContent='';this.dataset={};this.attrs={};this.listeners={};this.style={props:{},setProperty:(k,v)=>{this.style.props[k]=v},removeProperty:k=>{delete this.style.props[k]}}}
 get ownerDocument(){return doc}
 append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n)}}
 prepend(...nodes){for(const n of nodes.reverse()){n.remove();n.parentElement=this;this.children.unshift(n)}}
 remove(){if(this.parentElement){const p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null}}
 setAttribute(k,v){this.attrs[k]=String(v)}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 fire(k,e={}){for(const f of this.listeners[k]||[])f(e)}
 click(){this.fire('click')}
 matches(q){if(q.startsWith('.'))return this.className.split(/\s+/).includes(q.slice(1));if(q.startsWith('[data-'))return Object.hasOwn(this.dataset,q.slice(6,-1).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()));return this.tagName===q.toUpperCase()}
 querySelectorAll(q){return this.children.flatMap(n=>[...(n.matches(q)?[n]:[]),...n.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 getBoundingClientRect(){return {left:0,top:0,width:390,height:844}}
}
doc={createElement:t=>new Node(t)};
function fixture(){const host=new Node('div'),launches=[],scenes=[],lamps=[],sounds=[];let search=0,reduced=false;const view=at.mount(host,{scene:'auto',lamp:true,launch:id=>launches.push(id),search:()=>search++,setLamp:x=>lamps.push(x),setScene:x=>scenes.push(x),sound:x=>sounds.push(x),reduced:()=>reduced});return {host,view,launches,scenes,lamps,sounds,q:s=>host.querySelector(s),searches:()=>search,reduce:()=>{reduced=true;view.refresh()}}}
test('six categories and four primary tools; no redundant descriptions',()=>{const f=fixture();assert.equal(f.q('.at-grid').children.length,4);assert.equal(f.q('.at-utility').children.length,2);assert.equal(f.host.querySelectorAll('[data-at-tile]').length,6);assert.equal(f.host.querySelectorAll('.at-tile-sub').length,0);assert.equal(f.q('.at-root').className,'at-root at-studio');assert.equal(f.host.querySelectorAll('.at-contact-shadow').length,6)});
test('each tool opens its original route once, including direct emergency',()=>{const f=fixture();for(const x of f.host.querySelectorAll('[data-at-tile]'))x.click();assert.deepEqual(f.launches,core.compactHome);assert.equal(f.host.querySelectorAll('[data-at-tile]').find(x=>x.dataset.atTile==='disaster').dataset.deskCategory,'6')});
test('clock and search are actual controls',()=>{const f=fixture();f.q('.at-clock').click();f.q('.at-search').click();assert.deepEqual(f.launches,['date']);assert.equal(f.searches(),1);assert.match(f.q('.at-clock-value').textContent,/^\d\d:\d\d$/)});
test('lamp and five scenery modes persist through callbacks',()=>{const f=fixture();f.q('.at-lamp').click();assert.deepEqual(f.lamps,[false]);assert.equal(f.view.root.dataset.lamp,'off');for(let i=0;i<5;i++)f.q('.at-scene-switch').click();assert.deepEqual(f.scenes,['morning','day','evening','night','auto']);assert.equal(f.q('.at-scene-switch').textContent,'景色：自動');assert.equal(core.normalize({atelierLamp:false,atelierScene:'night'}).atelierLamp,false)});
test('scene boundaries and manual preference',()=>{for(const [h,v] of [[0,'night'],[5,'night'],[6,'morning'],[9,'morning'],[10,'day'],[15,'day'],[16,'evening'],[18,'evening'],[19,'night']])assert.equal(at.sceneFor(h),v);assert.equal(at.sceneFor(12,'night'),'night');assert.equal(at.sceneFor(8,'bad'),'morning')});
test('four layered scenery groups, unique gradient IDs, and articulated objects',()=>{const svg=at.windowArt();for(const k of ['at-sky-layer','at-far-layer','at-town-layer','at-near-layer','at-house-windows','at-stars'])assert.ok(svg.includes(k),k);const all=at.home.map(x=>at.art(x[3])).join('')+svg;const ids=[...all.matchAll(/id="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);for(const k of ['at-map-needle','at-gauge-needle','at-case-latch','at-pad-buttons','at-cog-large','at-cog-small'])assert.ok(all.includes(k),k);assert.ok(!/<image\b|<foreignObject\b|<script\b/i.test(all))});
test('pointer parallax is bounded, ignores touch and resets',()=>{const f=fixture();f.view.root.fire('pointermove',{pointerType:'touch',buttons:0,clientX:390,clientY:844});assert.equal(f.view.root.style.props['--at-pan-x'],undefined);f.view.root.fire('pointermove',{pointerType:'mouse',buttons:0,clientX:900,clientY:900});assert.equal(f.view.root.style.props['--at-pan-x'],'7.0px');assert.equal(f.view.root.style.props['--at-pan-y'],'4.0px');f.view.root.fire('pointerleave');assert.equal(f.view.root.style.props['--at-pan-x'],undefined)});
test('reduced motion and cleanup',()=>{const f=fixture();f.reduce();assert.equal(f.view.root.dataset.motion,'off');f.view.root.fire('pointermove',{pointerType:'mouse',buttons:0,clientX:390,clientY:844});assert.equal(f.view.root.style.props['--at-pan-x'],undefined);f.view.cleanup();assert.equal(f.host.children.length,0)});
test('existing layout preferences and search stay compatible',()=>{const s=core.normalize({atelier422:true,layout:'full',favorites:['star'],atelierScene:'evening'});assert.equal(s.layout,'full');assert.equal(s.atelierScene,'evening');assert.ok(s.favorites.includes('star'));assert.ok(core.results('ＱＲ',core.C).includes('qr'));assert.ok(core.results('テトリス',core.C).includes('fall'))});
test('national atlas progress stays above map and original single download button retained',()=>{const html=fs.readFileSync(path.join(__dirname,'../map39.html'),'utf8');assert.ok(html.indexOf('id="nationalArchiveProgress"')<html.indexOf('id="map"'));assert.equal((html.match(/id="nationalArchiveSaveTop"/g)||[]).length,1)});

test('calendar seasons and deterministic sky progression',()=>{
 assert.deepEqual([1,3,5,6,8,9,11,12].map(at.seasonFor),['winter','spring','spring','summer','summer','autumn','autumn','winter']);
 const early=at.skyPosition(new Date(2026,11,9,7,0)),late=at.skyPosition(new Date(2026,11,9,17,0));
 assert.ok(!early.night&&!late.night&&early.x<late.x);
 assert.equal(at.skyPosition(new Date(2026,11,9,2,0)).night,true);
 for(const mode of at.sceneModes){const p=at.skyPosition(new Date(2026,11,9,12,30),mode);assert.ok(p.x>=135&&p.x<=625&&p.y>=36&&p.y<=73)}
 assert.equal(at.skyPosition(new Date(2026,11,9,12,0),'night').night,true);
 for(const key of ['at-celestial','at-moon','at-season-spring','at-season-winter','at-birds','at-river-glints'])assert.ok(at.windowArt().includes(key),key);
});
test('press feedback never activates a route before native click',()=>{
 const f=fixture(),b=f.q('.at-grid').children[0];b.fire('pointerdown',{isPrimary:true,button:0});assert.equal(b.dataset.pressed,'true');assert.deepEqual(f.launches,[]);
 b.fire('pointercancel');assert.equal(b.dataset.pressed,undefined);assert.deepEqual(f.launches,[]);
 b.fire('pointerdown',{isPrimary:true,button:0});b.click();assert.equal(b.dataset.pressed,undefined);assert.deepEqual(f.launches,['map']);
 b.fire('pointerdown',{isPrimary:true,button:2});assert.equal(b.dataset.pressed,undefined);
});
test('suspended studio clears pointer state and resumes with current calendar',()=>{
 const f=fixture(),b=f.q('.at-grid').children[0];b.fire('pointerdown',{isPrimary:true,button:0});f.view.suspend();assert.equal(f.view.root.dataset.paused,'true');assert.equal(b.dataset.pressed,undefined);
 f.view.resume();assert.equal(f.view.root.dataset.paused,'false');assert.equal(f.view.root.dataset.season,at.seasonFor(new Date().getMonth()+1));
 f.reduce();b.fire('pointerdown',{isPrimary:true,button:0});assert.equal(b.dataset.pressed,undefined);
});
