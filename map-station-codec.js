/* OFFLINE station pack v1. MLIT N02 2024, CC BY 4.0; see MAP-SOURCES-396.txt.
   Source records are preserved in their original order, including route duplicates. */
(function(root){
'use strict';
const COUNT=10235,SCALE=1000000,SHA='d1ae554ae4b907867981323a955042c4741a8e69';
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const fail=m=>{throw Error('駅データ: '+m)};
const ok=(v,m)=>{if(!v)fail(m)};
const str=v=>typeof v==='string'&&v.length>0&&v.length<=240;
const coordinate=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max&&Math.round(x*SCALE)/SCALE===x;
function b64(b){let s='';for(let i=0;i<b.length;i+=3){const a=b[i],c=b[i+1]||0,d=b[i+2]||0;s+=ABC[a>>>2]+ABC[((a&3)<<4)|(c>>>4)]+(i+1<b.length?ABC[((c&15)<<2)|(d>>>6)]:'=')+(i+2<b.length?ABC[d&63]:'=')}return s}
function unb64(s){
 ok(typeof s==='string'&&s.length>0&&s.length<=COUNT*40&&s.length%4===0,'invalid base64 size');
 const out=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));
 let n=0;for(let i=0;i<s.length;i+=4){const a=ABC.indexOf(s[i]),b=ABC.indexOf(s[i+1]),c=ABC.indexOf(s[i+2]),d=ABC.indexOf(s[i+3]);ok(a>=0&&b>=0&&(c>=0||s[i+2]==='=')&&(d>=0||s[i+3]==='='),'invalid base64');out[n++]=(a<<2)|(b>>>4);if(c>=0){out[n++]=(b<<4)|(c>>>2);if(d>=0)out[n++]=(c<<6)|d}}
 ok(n===out.length&&b64(out)===s,'noncanonical base64');return out;
}
function put(a,n){ok(Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff,'integer overflow');while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n)}
function get(b,state){let v=0,f=1;for(let i=0;i<5;i++){ok(state.i<b.length,'truncated record');const x=b[state.i++];v+=(x&127)*f;if(x<128){ok(v<=0xffffffff&&(i===0||x!==0),'noncanonical integer');return v}f*=128}fail('integer overflow')}
const zig=n=>n<0?-2*n-1:2*n,unzig=n=>n%2?-(n+1)/2:n/2;
function encode(rows,sourceSha){
 ok(sourceSha===SHA&&Array.isArray(rows)&&rows.length===COUNT,'wrong source revision or record count');
 const names=[],routes=[],ni=new Map(),ri=new Map(),data=[];
 function intern(map,list,key,value){if(!map.has(key)){map.set(key,list.length);list.push(value)}return map.get(key)}
 let lng=0,lat=0;
 for(const r of rows){
  ok(r&&Object.keys(r).length===6&&['name','line','operator','type','lng','lat'].every(k=>Object.hasOwn(r,k)),'unexpected source fields');
  ok(str(r.name)&&str(r.line)&&str(r.operator)&&Number.isInteger(r.type)&&r.type>=0&&r.type<=65535,'invalid record attributes');
  ok(coordinate(r.lng,122,154)&&coordinate(r.lat,20,46),'invalid or lossy coordinates');
  const x=Math.round(r.lng*SCALE),y=Math.round(r.lat*SCALE);
  const route=[r.line,r.operator,r.type];
  put(data,intern(ni,names,r.name,r.name));put(data,intern(ri,routes,JSON.stringify(route),route));
  put(data,zig(x-lng));put(data,zig(y-lat));lng=x;lat=y;
 }
 return {version:1,sourceSha:SHA,count:COUNT,scale:SCALE,names,routes,data:b64(data)};
}
function decode(p){
 ok(p&&p.version===1&&p.sourceSha===SHA&&p.count===COUNT&&p.scale===SCALE,'invalid pack metadata');
 ok(Array.isArray(p.names)&&p.names.length>0&&p.names.length<=COUNT&&p.names.every(str)&&new Set(p.names).size===p.names.length,'invalid name dictionary');
 ok(Array.isArray(p.routes)&&p.routes.length>0&&p.routes.length<=COUNT&&p.routes.every(r=>Array.isArray(r)&&r.length===3&&str(r[0])&&str(r[1])&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=65535)&&new Set(p.routes.map(r=>JSON.stringify(r))).size===p.routes.length,'invalid route dictionary');
 const bytes=unb64(p.data),state={i:0},rows=[];let x=0,y=0;
 for(let i=0;i<COUNT;i++){
  const name=p.names[get(bytes,state)],route=p.routes[get(bytes,state)];
  ok(name!==undefined&&route!==undefined,'dictionary index out of range');
  x+=unzig(get(bytes,state));y+=unzig(get(bytes,state));
  const lng=x/SCALE,lat=y/SCALE;ok(coordinate(lng,122,154)&&coordinate(lat,20,46),'coordinate out of range');
  rows.push({name,lng,lat,line:route[0],operator:route[1],type:route[2]});
 }
 ok(state.i===bytes.length,'trailing records');return rows;
}
function render(pack){return '/* Generated from MLIT N02 2024 via antfu/mlit-json (CC BY 4.0). Do not edit. See MAP-SOURCES-396.txt. */\n(function(p){if(typeof window!==\'undefined\')window.OFFLINE_STATIONS_PACK=p;if(typeof module!==\'undefined\'&&module.exports)module.exports=p;})('+JSON.stringify(pack)+');\n'}
function compare(a,b){ok(a.length===b.length,'record count mismatch');for(let i=0;i<a.length;i++)for(const k of ['name','lng','lat','line','operator','type'])ok(a[i][k]===b[i][k],'round-trip mismatch '+i+' '+k);return true}
const api={encode,decode,render,compare,COUNT,SHA,SCALE};if(root)root.OFFLINE_STATION_CODEC=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
