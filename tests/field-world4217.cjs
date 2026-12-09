'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','game.html'),'utf8');
const i=s.indexOf(' function ft41DecisionInterval('),j=s.indexOf(' function ft40Direction(',i);
const {ft41DecisionInterval,ft41RouteInterval}=new Function(s.slice(i,j)+';return {ft41DecisionInterval,ft41RouteInterval}')();
test('world CPU has zero deliberate decision or route refresh delay',()=>{
 assert.equal(ft41DecisionInterval(5),0);assert.equal(ft41RouteInterval(5),0);
 assert.deepEqual([2,3,4].map(ft41DecisionInterval),[.42,.26,.14]);
 assert.ok(s.includes('if(tier===5||!plan||plan.zone!==z.id'));
 assert.ok(s.includes('if(tier===5&&!a.local&&!a.remote)a.aiT=0;'));
 assert.ok(s.includes('tier===5?0:.35'));
 assert.ok(s.includes('const SIM=1/60;'));
 assert.ok(s.includes('if(a.cd>0)return;'));
});
