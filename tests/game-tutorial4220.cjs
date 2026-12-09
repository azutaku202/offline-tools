'use strict';
const {test}=require('node:test'),api=require('../game-tutorial4220.js');
const verify=function verify(A){
 const ok=(v,s)=>{if(!v)throw Error(s)};
 const ids=['mine','hoshiken','pinball','breakout','bomber','cards','reversi','shogi','air','fall','germs','merge','tic','memory','wolf','guess','dice','coin','star','online'];
 ok(ids.every(id=>A.lessons[id]?.length)&&Object.keys(A.lessons).length===ids.length,'coverage');
 ok(A.flips(A.revBoard(true),27).length===3,'reversi multi');
 ok(A.mergeRow([2,2,2,2]).join(',')==='4,4,0,0','2048');
 ok(A.clearRows([1,0,0,1,1,1],3,2).rows[0]===1,'fall line');
 ok(!A.blast(22,7,5,3,[23]).has(24),'blast wall');
 function fake(){
 let complete=false,grids=[],buttons=[],timers=[],keys={},move,frame,canvas,hold=new Map(),lastBall=null;
 const n=(tag='',text='')=>{const x={tag,textContent:String(text),children:[],dataset:{},value:'',events:{},append(...c){this.children.push(...c);for(const q of c)if(q&&q.tag==='option'&&!this.value)this.value=q.value},replaceChildren(...c){this.children=c},setAttribute(){},select(){},getBoundingClientRect(){return{left:0,top:0,width:320,height:240}},setPointerCapture(){}};if(tag==='canvas'){canvas=x;x.getContext=()=>({fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(x,y,r){if(r===8)lastBall={x,y}}})}return x};
 const c={area:n(),make:n,box(){const x=n();c.area.append(x);return x},button(t,fn,p){const x=n('button',t);x.onclick=fn;buttons.push(x);(p||c.area).append(x);return x},note(t){const x=n('p',t);c.area.append(x);return x},say(){},done(){complete=true},finished:()=>complete,grid(){const g={node:n('grid'),on(f){g.tap=f},context(f){g.ctx=f},paint(v){g.values=v}};grids.push(g);return g},after(ms,fn){timers.push({ms,fn})},keys(o){Object.assign(keys,o)},stick(f){move=f},directions(f){move=f},swipe(){},hold(b,f){hold.set(b,f)},card(col,v){return n('card',col+' '+v)},on(node,ev,fn){node.events[ev]=fn},frame(f){frame=f}};
 return {c,done:()=>complete,grid:()=>grids[0],button(t){const x=buttons.find(b=>b.textContent===t);ok(x,'button '+t);return x},press(t){this.button(t).onclick()},hold(t,v){const x=this.button(t);ok(hold.has(x),'hold '+t);hold.get(x)(v)},move(d,k=1){for(let j=0;j<k;j++)move(d)},runTimer(ms){const p=timers.findIndex(t=>t.ms===ms);ok(p>=0,'timer '+ms);timers.splice(p,1)[0].fn()},key(k){ok(keys[k],'key '+k);keys[k]()},step(){frame(.016)},pointer(x,y){canvas.events.pointerdown({clientX:x,clientY:y,pointerId:1})},ball:()=>lastBall,find(t){function search(n){if(n.textContent===t)return n;for(const x of n.children){const y=search(x);if(y)return y}}return search(c.area)},findTag(t){function search(n){if(n.tag===t)return n;for(const x of n.children){const y=search(x);if(y)return y}}return search(c.area)}}
 }
 let doneCount=0;const run=(id,index,act)=>{const f=fake();A.lessons[id][index].run(f.c);act(f);ok(f.done(),id+'/'+index+' did not complete');doneCount++};
 run('mine',0,f=>f.grid().tap(0));run('mine',1,f=>f.grid().tap(6));run('reversi',0,f=>f.grid().tap(19));run('reversi',1,f=>f.grid().tap(27));
 run('shogi',0,f=>{f.grid().tap(17);f.grid().tap(12)});run('shogi',1,f=>{f.grid().tap(22);f.grid().tap(7);f.press('持ち駒：歩');f.grid().tap(12)});
 run('tic',0,f=>f.grid().tap(2));run('tic',1,f=>f.grid().tap(2));run('memory',0,f=>[0,3,1,5,2,4].forEach(i=>f.grid().tap(i)));
 run('cards',0,f=>{f.find('赤 8').onclick();f.find('青 8').onclick()});run('cards',1,f=>f.press('緑'));
 run('guess',0,f=>{f.findTag('input').value='50';f.press('予想する');f.findTag('input').value='37';f.press('予想する')});
 run('dice',0,f=>f.press('振る'));run('coin',0,f=>f.press('3枚投げる'));
 run('wolf',0,f=>{f.press('自分の役職を見る');f.press('隠して次の人に渡す')});run('wolf',1,f=>{f.press('P3 を占う');f.press('P3 に投票')});
 run('merge',0,f=>f.move('left'));run('fall',0,f=>{f.press('回転');f.move('right',2);f.press('一気に落とす')});run('germs',0,f=>{f.press('回転');f.move('right',3);f.press('一気に落とす')});
 run('bomber',0,f=>{f.press('爆弾を置く');f.move('down');f.move('right');f.runTimer(2500)});
 run('hoshiken',0,f=>{f.move('right',3);f.move('up');f.press('パンチ');f.press('キック')});
 run('hoshiken',1,f=>{f.hold('ガード（長押し）',true);f.runTimer(1800);f.hold('ガード（長押し）',false);f.press('パンチ')});
 run('star',0,f=>{f.move('right',3);f.move('up');f.press('斬撃');f.press('斬撃')});run('star',1,f=>{f.move('up',3);f.move('right');f.move('up');f.move('right',3);f.move('down',3);f.move('left')});
 run('pinball',0,f=>{f.hold('発射（長押しして離す）',true);f.hold('発射（長押しして離す）',false);f.hold('左フリッパー',true);for(let j=0;j<500&&!f.done();j++)f.step()});
 run('breakout',0,f=>{f.press('発射');for(let j=0;j<500&&!f.done();j++){f.step();if(f.ball())f.pointer(f.ball().x,220)}});
 for(let i=0;i<3;i++)run('air',i,f=>{f.pointer(160,175);for(let j=0;j<600&&!f.done();j++)f.step()});
 run('online',0,f=>{f.press('ランダム対戦');f.press('練習でマッチ成立')});
 return doneCount;
};
test('all 20 tutorial entries and 30 interactive exercises are completable',()=>{if(verify(api)!==30)throw Error('missing exercises')});
