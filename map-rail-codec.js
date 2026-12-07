/* OFFLINE railway section pack v1; MLIT N02 2024 / CC BY 4.0.
 * Preserves source section order, route attributes and all original vertices.
 * Not a timetable, walking graph or current railway service status. */
(function(root){
'use strict';
const SHA='d953afbd6382f2accc904ce0780e38ba4f9dca4b',COUNT=21932,VERTICES=404605,SCALE=1000000,SIZE=3000,PARTS=Math.ceil(COUNT/SIZE);
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ok=(v,m)=>{if(!v)throw Error('鉄道線形: '+m)};
const str=s=>typeof s==='string'&&s.length>0&&s.length<=240;
const coord=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&Math.round(v*SCALE)/SCALE===v;
const route=r=>Array.isArray(r)&&r.length===3&&str(r[0])&&str(r[1])&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=65535;
function b64(b){let s='';for(let i=0;i<b.length;i+=3){const a=b[i],c=b[i+1]||0,d=b[i+2]||0;s+=ABC[a>>>2]+ABC[((a&3)<<4)|(c>>>4)]+(i+1<b.length?ABC[((c&15)<<2)|(d>>>6)]:'=')+(i+2<b.length?ABC[d&63]:'=')}return s}
function unb64(s){ok(typeof s==='string'&&s.length>0&&s.length<=8*1024*1024&&s.length%4===0,'invalid base64 size');
 const a=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));let n=0;
 for(let i=0;i<s.length;i+=4){const x=ABC.indexOf(s[i]),y=ABC.indexOf(s[i+1]),z=ABC.indexOf(s[i+2]),w=ABC.indexOf(s[i+3]);ok(x>=0&&y>=0&&(z>=0||s[i+2]==='=')&&(w>=0||s[i+3]==='='),'invalid base64');a[n++]=(x<<2)|(y>>>4);if(z>=0){a[n++]=(y<<4)|(z>>>2);if(w>=0)a[n++]=(z<<6)|w}}
 ok(n===a.length&&b64(a)===s,'noncanonical base64');return a}
function put(a,n){ok(Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff,'integer overflow');while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n)}
function get(b,s){let v=0,f=1;for(let i=0;i<5;i++){ok(s.i<b.length,'truncated record');const x=b[s.i++];v+=(x&127)*f;if(x<128){ok(v<=0xffffffff&&(i===0||x!==0),'invalid integer');return v}f*=128}throw Error('鉄道線形: integer overflow')}
const zig=n=>n<0?-2*n-1:2*n,unzig=n=>n%2?-(n+1)/2:n/2;
const partCount=i=>Math.min(SIZE,COUNT-i*SIZE);
function encodePart(rows,i){
 ok(Number.isInteger(i)&&i>=0&&i<PARTS&&Array.isArray(rows)&&rows.length===partCount(i),'part count');
 const routes=[],ids=new Map(),data=[];let x=0,y=0,vertices=0;
 for(const r of rows){
  ok(r&&Object.keys(r).length===4&&['line','operator','type','coordinates'].every(k=>Object.hasOwn(r,k)),'record schema');
  const a=[r.line,r.operator,r.type];ok(route(a),'route attributes');
  const k=JSON.stringify(a);if(!ids.has(k)){ids.set(k,routes.length);routes.push(a)}
  const points=r.coordinates;ok(Array.isArray(points)&&points.length>=2&&points.length<=50000,'section size');
  vertices+=points.length;ok(vertices<=VERTICES,'vertex count');
  put(data,ids.get(k));put(data,points.length);
  for(const p of points){ok(Array.isArray(p)&&p.length===2&&coord(p[0],122,154)&&coord(p[1],20,46),'invalid or lossy coordinate');
   const a=Math.round(p[0]*SCALE),b=Math.round(p[1]*SCALE);put(data,zig(a-x));put(data,zig(b-y));x=a;y=b;}
 }
 return {version:1,sourceSha:SHA,part:i,parts:PARTS,count:rows.length,vertices,scale:SCALE,routes,data:b64(data)};
}
function encode(rows,sha){
 ok(sha===SHA&&Array.isArray(rows)&&rows.length===COUNT,'source revision or count');
 const packs=[];let vertices=0;for(let i=0;i<PARTS;i++){const p=encodePart(rows.slice(i*SIZE,(i+1)*SIZE),i);packs.push(p);vertices+=p.vertices}
 ok(vertices===VERTICES,'source vertex count');return packs;
}
function decode(p,i){
 ok(Number.isInteger(i)&&i>=0&&i<PARTS&&p&&p.version===1&&p.sourceSha===SHA&&p.part===i&&p.parts===PARTS&&p.count===partCount(i)&&p.scale===SCALE&&Number.isInteger(p.vertices)&&p.vertices>=p.count*2&&p.vertices<=VERTICES,'pack metadata');
 ok(Array.isArray(p.routes)&&p.routes.length>0&&p.routes.length<=p.count&&p.routes.every(route)&&new Set(p.routes.map(r=>JSON.stringify(r))).size===p.routes.length,'route dictionary');
 const data=unb64(p.data),s={i:0},out=[];let x=0,y=0,vertices=0;
 for(let j=0;j<p.count;j++){const r=p.routes[get(data,s)],n=get(data,s);ok(r&&n>=2&&n<=50000,'section metadata');vertices+=n;ok(vertices<=p.vertices,'vertex overflow');const coordinates=[];
  for(let k=0;k<n;k++){x+=unzig(get(data,s));y+=unzig(get(data,s));const a=x/SCALE,b=y/SCALE;ok(coord(a,122,154)&&coord(b,20,46),'coordinate range');coordinates.push([a,b])}
  out.push({line:r[0],operator:r[1],type:r[2],coordinates});
 }
 ok(vertices===p.vertices&&s.i===data.length,'trailing or missing data');return out;
}
// Process one part at a time; caller may discard decoded rows after building its index.
function visit(packs,consume){
 ok(Array.isArray(packs)&&packs.length===PARTS&&typeof consume==='function','missing railway part');
 let count=0,vertices=0;for(let i=0;i<PARTS;i++){const rows=decode(packs[i],i);count+=rows.length;vertices+=packs[i].vertices;consume(rows,i)}
 ok(count===COUNT&&vertices===VERTICES,'national totals');return {count,vertices};
}
function path(i){return 'map-rail-data-'+String(i+1).padStart(2,'0')+'.js'}
function render(p){return '/* Generated from MLIT N02 2024 / antfu/mlit-json (CC BY 4.0). See MAP-SOURCES-396.txt. */\n(function(p){if(typeof window!==\'undefined\'){const a=window.OFFLINE_RAIL_PACKS||(window.OFFLINE_RAIL_PACKS=[]);a[p.part]=p;}if(typeof module!==\'undefined\'&&module.exports)module.exports=p;})('+JSON.stringify(p)+');\n'}
function compare(a,b){ok(a.length===b.length,'record count');for(let i=0;i<a.length;i++){const x=a[i],y=b[i];ok(x.line===y.line&&x.operator===y.operator&&x.type===y.type&&x.coordinates.length===y.coordinates.length,'section mismatch '+i);for(let j=0;j<x.coordinates.length;j++)ok(x.coordinates[j][0]===y.coordinates[j][0]&&x.coordinates[j][1]===y.coordinates[j][1],'vertex mismatch '+i+' '+j)}return true}
const api={encode,decode,visit,render,path,compare,COUNT,VERTICES,SHA,SCALE,SIZE,PARTS};if(root)root.OFFLINE_RAIL_CODEC=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
