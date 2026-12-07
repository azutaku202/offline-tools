/* OFFLINE municipality pack v1. code4fukui/localgovjp (CC0).
 * Office representative points, not administrative boundaries.
 * All ten original string fields and input order are preserved. */
(function(root){
'use strict';
const COUNT=1916,SCALE=100000000,SHA='ca805dfb60fa9481cb76013cbbad89a5d3211e43';
const KEYS=['pid','pref','cid','city','citykana','lat','lng','url','phrase','lgcode'];
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const ok=(v,m)=>{if(!v)throw Error('自治体データ: '+m)};
const str=(s,max)=>typeof s==='string'&&s.length<=max;
function b64(b){let s='';for(let i=0;i<b.length;i+=3){const a=b[i],c=b[i+1]||0,d=b[i+2]||0;s+=ABC[a>>>2]+ABC[((a&3)<<4)|(c>>>4)]+(i+1<b.length?ABC[((c&15)<<2)|(d>>>6)]:'=')+(i+2<b.length?ABC[d&63]:'=')}return s}
function unb64(s){ok(typeof s==='string'&&s.length>0&&s.length<=COUNT*100&&s.length%4===0,'invalid base64 size');const a=new Uint8Array(s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0));let n=0;for(let i=0;i<s.length;i+=4){const x=ABC.indexOf(s[i]),y=ABC.indexOf(s[i+1]),z=ABC.indexOf(s[i+2]),w=ABC.indexOf(s[i+3]);ok(x>=0&&y>=0&&(z>=0||s[i+2]==='=')&&(w>=0||s[i+3]==='='),'invalid base64');a[n++]=(x<<2)|(y>>>4);if(z>=0){a[n++]=(y<<4)|(z>>>2);if(w>=0)a[n++]=(z<<6)|w}}ok(n===a.length&&b64(a)===s,'noncanonical base64');return a}
function put(a,n){ok(Number.isSafeInteger(n)&&n>=0&&n<=0x10000000000,'integer overflow');while(n>=128){a.push(n%128+128);n=Math.floor(n/128)}a.push(n)}
function get(b,s){let v=0,f=1;for(let i=0;i<6;i++){ok(s.i<b.length,'truncated record');const x=b[s.i++];v+=(x&127)*f;if(x<128){ok(v<=0x10000000000&&(i===0||x!==0),'invalid integer');return v}f*=128}throw Error('自治体データ: integer overflow')}
const zig=n=>n<0?-2*n-1:2*n,unzig=n=>n%2?-(n+1)/2:n/2;
function coord(v,min,max){const n=Number(v),i=Math.round(n*SCALE);ok(typeof v==='string'&&Number.isFinite(n)&&n>=min&&n<=max&&String(i/SCALE)===v,'invalid or lossy coordinate');return i}
function prefix(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i}
function encode(rows,sha){
 ok(sha===SHA&&Array.isArray(rows)&&rows.length===COUNT,'unexpected source');
 const prefs=[],pi=new Map(),data=[],text=[],prev=['','','',''];let x=0,y=0;
 for(const r of rows){
  ok(r&&Object.keys(r).length===KEYS.length&&KEYS.every(k=>Object.hasOwn(r,k)&&typeof r[k]==='string'),'unexpected record schema');
  const pid=Number(r.pid),cid=Number(r.cid),lg=Number(r.lgcode);
  ok(Number.isInteger(pid)&&pid>=1&&pid<=47&&String(pid)===r.pid&&Number.isInteger(cid)&&cid>0&&cid<=99999&&String(cid)===r.cid&&Number.isInteger(lg)&&lg>=0&&lg<=999999&&String(lg).padStart(6,'0')===r.lgcode,'invalid source identifier');
  ok(str(r.pref,32)&&r.pref.length>0&&str(r.city,128)&&r.city.length>0&&str(r.citykana,128)&&str(r.url,512)&&str(r.phrase,512),'invalid string');
  const pk=JSON.stringify([r.pid,r.pref]);if(!pi.has(pk)){pi.set(pk,prefs.length);prefs.push([r.pid,r.pref])}
  const a=coord(r.lng,122,154),b=coord(r.lat,20,46);
  put(data,pi.get(pk));put(data,cid);put(data,lg);put(data,zig(a-x));put(data,zig(b-y));x=a;y=b;
  const vals=[r.city,r.citykana,r.url,r.phrase],suffix=[];
  for(let i=0;i<4;i++){const n=prefix(prev[i],vals[i]);put(data,n);suffix.push(vals[i].slice(n));prev[i]=vals[i]}
  text.push(suffix);
 }
 ok(prefs.length===47,'prefecture count');
 return {version:1,sourceSha:SHA,count:COUNT,scale:SCALE,prefs,data:b64(data),text};
}
function decode(p){
 ok(p&&p.version===1&&p.sourceSha===SHA&&p.count===COUNT&&p.scale===SCALE,'invalid pack metadata');
 ok(Array.isArray(p.prefs)&&p.prefs.length===47&&p.prefs.every(q=>Array.isArray(q)&&q.length===2&&typeof q[0]==='string'&&Number.isInteger(+q[0])&&+q[0]>=1&&+q[0]<=47&&String(+q[0])===q[0]&&str(q[1],32)&&q[1].length>0)&&new Set(p.prefs.map(q=>q[0])).size===47,'invalid prefecture dictionary');
 ok(Array.isArray(p.text)&&p.text.length===COUNT,'invalid text count');
 const data=unb64(p.data),s={i:0},out=[],prev=['','','',''];let x=0,y=0;
 for(let i=0;i<COUNT;i++){
  const pref=p.prefs[get(data,s)],cid=get(data,s),lg=get(data,s);
  ok(pref&&cid>0&&cid<=99999&&lg<=999999,'invalid record identifier');
  x+=unzig(get(data,s));y+=unzig(get(data,s));
  const lng=String(x/SCALE),lat=String(y/SCALE);ok(coord(lng,122,154)===x&&coord(lat,20,46)===y,'invalid coordinate');
  const suffix=p.text[i],vals=[];ok(Array.isArray(suffix)&&suffix.length===4,'invalid text record');
  for(let j=0;j<4;j++){const n=get(data,s),max=j<2?128:512;ok(n<=prev[j].length&&str(suffix[j],max),'invalid prefix');const v=prev[j].slice(0,n)+suffix[j];ok(str(v,max),'text too long');prev[j]=v;vals.push(v)}
  ok(vals[0].length>0,'empty name');
  out.push({pid:pref[0],pref:pref[1],cid:String(cid),city:vals[0],citykana:vals[1],lat,lng,url:vals[2],phrase:vals[3],lgcode:String(lg).padStart(6,'0')});
 }
 ok(s.i===data.length,'trailing data');return out;
}
function render(p){return '/* Generated from code4fukui/localgovjp (CC0). See MAP-SOURCES-396.txt. Do not edit. */\n(function(p){if(typeof window!==\'undefined\')window.OFFLINE_CITIES_PACK=p;if(typeof module!==\'undefined\'&&module.exports)module.exports=p;})('+JSON.stringify(p)+');\n'}
function compare(a,b){ok(a.length===b.length,'record count');for(let i=0;i<a.length;i++)for(const k of KEYS)ok(a[i][k]===b[i][k],'round-trip mismatch '+i+' '+k);return true}
const api={encode,decode,render,compare,COUNT,SHA,SCALE};if(root)root.OFFLINE_CITY_CODEC=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
