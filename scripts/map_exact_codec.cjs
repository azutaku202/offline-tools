'use strict';
// Lossless exact-source sidecar. Chunk independently; render tiles stay PMTiles.
// A chunk is an array of normalized OSM element records. No spatial rounding.
const MAX=64*1024*1024, LIMIT=2000000;
const check=(v,m)=>{if(!v)throw Error(m)};
function encode(value){
 const out=[],dict=new Map(),enc=new TextEncoder();
 function byte(v){out.push(v);check(out.length<=MAX,'encoded size limit')}
 function vi(n){check(Number.isSafeInteger(n)&&n>=0,'integer range');while(n>=128){byte(n%128+128);n=Math.floor(n/128)}byte(n)}
 function str(s){if(dict.has(s)){vi(dict.get(s)*2);return}const b=enc.encode(s);check(b.length<=MAX&&dict.size<LIMIT,'string limit');vi(dict.size*2+1);vi(b.length);for(const v of b)byte(v);dict.set(s,dict.size)}
 function integer(n){check(Number.isSafeInteger(n),'integer range');byte(n<0?1:0);vi(Math.abs(n))}
 function geometry(a){
  if(!a.length||a.some(p=>!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).join(',')!=='lat,lon'||!Number.isSafeInteger(p.lat)||!Number.isSafeInteger(p.lon)))return false;
  byte(8);vi(a.length);let lat=0,lon=0;
  for(const p of a){integer(p.lat-lat);integer(p.lon-lon);lat=p.lat;lon=p.lon}return true
 }
 function walk(v,depth=0,k=''){check(depth<64,'nesting limit');
  if(v===null){byte(0);return}if(v===false){byte(1);return}if(v===true){byte(2);return}
  if(typeof v==='number'){check(Number.isSafeInteger(v)&&!Object.is(v,-0),'noninteger source value');byte(3);integer(v);return}
  if(typeof v==='string'){byte(4);str(v);return}
  if(Array.isArray(v)){check(v.length<=LIMIT,'array limit');if(k==='geometry'&&geometry(v))return;byte(5);vi(v.length);for(const x of v)walk(x,depth+1);return}
  check(v&&typeof v==='object','unsupported value');const keys=Object.keys(v);check(keys.length<=LIMIT,'object limit');byte(6);vi(keys.length);for(const key of keys){str(key);walk(v[key],depth+1,key)}
 }
 walk(value);return Uint8Array.from(out)
}
function decode(input){
 check(input instanceof Uint8Array&&input.length<=MAX,'invalid input');
 let p=0,items=0;const dict=[],dec=new TextDecoder('utf-8',{fatal:true});
 function byte(){check(p<input.length,'truncated data');return input[p++]}
 function vi(){let n=0,f=1;for(let i=0;i<8;i++){const v=byte();n+=(v&127)*f;check(Number.isSafeInteger(n),'varint overflow');if(v<128)return n;f*=128}throw Error('invalid varint')}
 function str(){const c=vi(),i=Math.floor(c/2);if(!(c%2)){check(i<dict.length,'bad dictionary reference');return dict[i]}check(i===dict.length&&i<LIMIT,'bad dictionary index');const n=vi();check(n<=input.length-p,'truncated string');const s=dec.decode(input.subarray(p,p+n));p+=n;dict.push(s);return s}
 function integer(){const s=byte();check(s<2,'integer sign');const n=vi();return s?-n:n}
 function size(){const n=vi();check(n<=LIMIT&&n<=input.length-p,'container size');return n}
 function walk(depth=0){check(depth<64&&++items<=LIMIT*4,'structure limit');
  const t=byte();if(t===0)return null;if(t===1)return false;if(t===2)return true;if(t===3)return integer();if(t===4)return str();
  if(t===5){const n=size(),a=[];for(let i=0;i<n;i++)a.push(walk(depth+1));return a}
  if(t===6){const n=size(),o={};for(let i=0;i<n;i++){const k=str();check(!Object.hasOwn(o,k),'duplicate key');Object.defineProperty(o,k,{value:walk(depth+1),enumerable:true,writable:true,configurable:true})}return o}
  if(t===8){const n=size(),a=[];let lat=0,lon=0;for(let i=0;i<n;i++){lat+=integer();lon+=integer();check(Number.isSafeInteger(lat)&&Math.abs(lat)<=900000000&&Number.isSafeInteger(lon)&&Math.abs(lon)<=1800000000,'geometry bounds');a.push({lat,lon})}return a}
  throw Error('unknown encoding')
 }
 const v=walk();check(p===input.length,'trailing data');return v
}
module.exports={encode,decode};
