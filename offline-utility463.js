/* OFFLINE 4.2.63 — pure offline utility algorithms. */
(function(root){const api=(function utilityFactory(){
'use strict';
const DAY=86400000;
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'0001-01-01'||s>'9999-12-31')throw Error('有効な日付を入力してください。');const t=Date.parse(s+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)throw Error('有効な日付を入力してください。');return t}
function dateString(t){if(!Number.isFinite(t)||t<day('0001-01-01')||t>day('9999-12-31'))throw Error('対応する日付の範囲を超えています。');return new Date(t).toISOString().slice(0,10)}
function weekdays(from,to){let a=day(from),b=day(to);if(a>b)[a,b]=[b,a];const count=(b-a)/DAY+1,weeks=Math.floor(count/7);let n=weeks*5;for(let i=weeks*7;i<count;i++){const w=new Date(a+i*DAY).getUTCDay();if(w!==0&&w!==6)n++}return n}
function dateSummary(from,to){const a=day(from),b=day(to),difference=(b-a)/DAY,calendar=Math.abs(difference)+1,work=weekdays(from,to);return {difference,calendar,weeks:Math.floor(Math.abs(difference)/7),remainder:Math.abs(difference)%7,weekdays:work,weekends:calendar-work}}
function addDays(from,n,workOnly=false){let t=day(from);if(!Number.isInteger(n)||Math.abs(n)>100000)throw Error('日数は±100000以内の整数で入力してください。');if(!workOnly)return dateString(t+n*DAY);if(!n)return dateString(t);let left=Math.abs(n),sign=Math.sign(n);
 // Fast forward only after aligning to a weekday; otherwise whole-week skipping can land on a weekend.
 while(left){t+=sign*DAY;dateString(t);let w=new Date(t).getUTCDay();if(w!==0&&w!==6){left--;if(left>=5){const weeks=Math.floor(left/5);t+=sign*weeks*7*DAY;dateString(t);left-=weeks*5}}}return dateString(t)}
function monthGrid(s){const t=day(s),d=new Date(t);d.setUTCDate(1);const first=+d,offset=d.getUTCDay(),result=[];let cur=first;while(new Date(cur).getUTCMonth()===d.getUTCMonth()){result.push(dateString(cur));cur+=DAY;if(cur>day('9999-12-31'))break}return {offset,days:result}}
function shiftMonth(s,delta){const d=new Date(day(s));d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+delta);return dateString(+d)}
function counts(s){s=String(s);const codepoints=Array.from(s).length,nonspace=Array.from(s.replace(/\s/gu,'')).length;let graphemes=null;if(s.length<=20000&&typeof Intl.Segmenter==='function'){graphemes=0;for(const _ of new Intl.Segmenter('ja',{granularity:'grapheme'}).segment(s))graphemes++}let bytes=0;for(const c of s){const n=c.codePointAt(0);bytes+=n<0x80?1:n<0x800?2:n<0x10000?3:4}return {codepoints,nonspace,graphemes,bytes,lines:s?s.split(/\r\n|\r|\n/).length:0}}
function editText(s,kind){const lines=s.split(/\r\n|\r|\n/);switch(kind){case 'trim':return lines.map(x=>x.trim()).join('\n');case 'blank':return lines.filter(x=>x.trim()).join('\n');case 'unique':return [...new Set(lines)].join('\n');case 'sort':return lines.sort((a,b)=>a.localeCompare(b,'ja',{numeric:true})).join('\n');case 'number':return lines.map((x,i)=>(i+1)+'. '+x).join('\n');case 'normalize':return s.normalize('NFKC');case 'upper':return s.toUpperCase();case 'lower':return s.toLowerCase();default:throw Error('未対応の整形です。')}}
function literalReplace(s,find,replacement){if(!find)throw Error('検索文字を入力してください。');const parts=s.split(find),matches=parts.length-1;if(s.length+matches*(replacement.length-find.length)>100000)throw Error('結果が10万文字を超えるため変更しません。');return {text:parts.join(replacement),matches}}
function routeValid(s){return !!s&&[s.start,s.end,s.distance,s.from?.lat,s.from?.lon,s.to?.lat,s.to?.lon].every(Number.isFinite)&&Math.abs(s.from.lat)<=90&&Math.abs(s.to.lat)<=90&&Math.abs(s.from.lon)<=180&&Math.abs(s.to.lon)<=180&&s.end>s.start&&s.distance>=0&&Math.abs(s.start)<=8640000000000000&&Math.abs(s.end)<=8640000000000000}
function routeStats(segments){const a=(Array.isArray(segments)?segments:[]).filter(routeValid).sort((x,y)=>x.start-y.start||x.end-y.end);let distance=0,recorded=0,peak=0,start=null,end=null,last=null,gaps=0;for(const s of a){distance+=s.distance;recorded+=s.end-s.start;peak=Math.max(peak,s.distance/(s.end-s.start)*3600);if(start===null)start=s.start;if(last&&(s.start!==last.end||s.from.lat!==last.to.lat||s.from.lon!==last.to.lon))gaps++;end=Math.max(end??s.end,s.end);last=s}return {segments:a,distance,recorded,elapsed:start===null?0:end-start,average:recorded?distance/recorded*3600:0,peak,start,end,gaps}}
function routeGPX(records){const head='<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="OFFLINE" xmlns="http://www.topografix.com/GPX/1/1">\n';let tracks=[];const point=(p,t)=>'<trkpt lat="'+p.lat+'" lon="'+p.lon+'"><time>'+new Date(t).toISOString()+'</time></trkpt>';for(const r of records){const a=routeStats(r?.segments).segments;if(!a.length)continue;let blocks=[],last=null,points=[];for(const s of a){if(!last||s.start!==last.end||s.from.lat!==last.to.lat||s.from.lon!==last.to.lon){if(points.length)blocks.push('<trkseg>'+points.join('')+'</trkseg>');points=[point(s.from,s.start)]}points.push(point(s.to,s.end));last=s}if(points.length)blocks.push('<trkseg>'+points.join('')+'</trkseg>');tracks.push('<trk><name>OFFLINE '+new Date(a[0].start).toISOString()+'</name>'+blocks.join('\n')+'</trk>')}if(!tracks.length)throw Error('書き出せる移動区間がありません。');return head+tracks.join('\n')+'\n</gpx>\n'}
function rouletteEntries(raw){const rows=String(raw).split(/\r\n|\r|\n/).map(x=>x.trim()).filter(Boolean);if(rows.length>100)throw Error('候補は100行までです。');const entries=new Map();for(const row of rows){const cut=row.lastIndexOf('|'),name=(cut<0?row:row.slice(0,cut)).trim(),w=cut<0?1:Number(row.slice(cut+1));if(!name||name.length>120||cut>=0&&(!row.slice(cut+1).trim()||!/^\d+(?:\.\d+)?$/.test(row.slice(cut+1).trim()))||!Number.isFinite(w)||w<=0||w>100000)throw Error('候補名と重み（0より大きく100000以下）を確認してください：'+row.slice(0,60));const sum=(entries.get(name)||0)+w;entries.set(name,sum)}return Array.from(entries,([name,w])=>({name,w}))}
function pick(entries,u){if(!Number.isFinite(u)||u<0||u>=1)throw Error('乱数の範囲が不正です。');const total=entries.reduce((s,e)=>s+e.w,0);if(!Number.isFinite(total)||total<=0)throw Error('抽選できる候補がありません。');let start=0;for(let i=0;i<entries.length;i++){const e=entries[i],end=start+e.w;if(u*total<end||i===entries.length-1)return {entry:e,index:i,start,total,probability:e.w/total};start=end}}
function sampleMany(entries,count,unique,rng){if(!Number.isInteger(count)||count<1||count>100)throw Error('抽選回数は1〜100回です。');if(unique&&count>entries.length)throw Error('残り候補数以下にしてください。');let pool=entries.slice(),out=[];for(let i=0;i<count;i++){const x=pick(pool,rng());out.push(x);if(unique)pool.splice(x.index,1)}return out}
const field=(function fieldCore(){
 const DAY=86400000;
 const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='0001-01-01'&&s<='9999-12-31'&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function appendSample(series,t,v,step=1000,cap=1200){
  if(!Array.isArray(series)||!Number.isFinite(t)||!Number.isInteger(cap)||cap<2||cap>10000||!Number.isFinite(step)||step<0)return false;
  const last=series[series.length-1],value=Number.isFinite(v)?v:null;
  if(last&&t<=last.t)return false;
  if(value===null&&(!last||last.v===null))return false;
  if(last&&value!==null&&last.v!==null&&t-last.t<step)return false;
  series.push({t,v:value});if(series.length>cap)series.splice(0,series.length-cap);return true
 }
 function measurementStats(series){const a=series.filter(x=>Number.isFinite(x.v));if(!a.length)return {count:0,min:null,max:null,mean:null,change:null};let min=Infinity,max=-Infinity,sum=0;for(const x of a){min=Math.min(min,x.v);max=Math.max(max,x.v);sum+=x.v}return {count:a.length,min,max,mean:sum/a.length,change:a[a.length-1].v-a[0].v}}
 function graphRuns(series,now,span=60000,gap=20000){const cutoff=now-span,a=series.filter(x=>Number.isFinite(x.t)&&x.t>=cutoff&&x.t<=now),stats=measurementStats(a);let runs=[],run=[],prev=null;
  for(const x of a){if(!Number.isFinite(x.v)||prev!==null&&x.t-prev>gap){if(run.length)runs.push(run);run=[]}if(Number.isFinite(x.v)){run.push(x);prev=x.t}else prev=null}if(run.length)runs.push(run);return {runs,stats,cutoff,now}}
 function headingDelta(heading,target){if(!Number.isFinite(heading)||!Number.isFinite(target)||heading<0||heading>=360||target<0||target>=360)throw Error('方位は0以上360未満で入力してください。');return ((target-heading+540)%360)-180}
 function validStock(r){return !!r&&typeof r.id==='string'&&r.id.length>0&&r.id.length<=100&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=80&&typeof r.unit==='string'&&r.unit.trim().length>0&&r.unit.length<=16&&Number.isFinite(r.qty)&&r.qty>=0&&r.qty<=1000000&&Number.isFinite(r.target)&&r.target>=0&&r.target<=1000000&&typeof r.expiry==='string'&&(!r.expiry||validDay(r.expiry))&&typeof r.note==='string'&&r.note.length<=300}
 function stockStatus(r,now){if(!validStock(r)||!validDay(now))throw Error('備蓄品の入力内容を確認してください。');let days=null;if(r.expiry)days=(Date.parse(r.expiry+'T00:00:00Z')-Date.parse(now+'T00:00:00Z'))/DAY;return {days,expiry:days===null?'none':days<0?'past':days===0?'today':days<=30?'soon':'later',shortage:Math.max(0,r.target-r.qty)}}
 function stockRows(rows,now,filter='all'){return rows.filter(validStock).map(r=>({r,...stockStatus(r,now)})).filter(x=>filter==='all'||filter==='shortage'&&x.shortage>0||filter==='expiry'&&x.days!==null&&x.days<=30||filter==='none'&&x.days===null).sort((a,b)=>(a.days??Infinity)-(b.days??Infinity)||Number(b.shortage>0)-Number(a.shortage>0)||a.r.name.localeCompare(b.r.name,'ja'))}
 function diagGroup(path){const p=String(path).replace(/^\.\//,'').toLowerCase();if(/^map[-\d.]|^map39|^field-map/.test(p))return '地図・地形';if(/^theater/.test(p))return '動画シアター';if(/^emergency/.test(p))return '防災';if(/\.(mp3|ogg|wav|m4a|bin)$/.test(p))return '音声・パック';if(/^(game|games|starcore|field-|arena|versus|lobby|match|arcade|new-games|rank|troph|offline-troph)/.test(p))return 'ゲーム・対戦';if(/^(tools|qr|vault|workshop|offline-utility|measurement)/.test(p))return '便利ツール・計測';return 'アプリ本体・その他'}
 function diagSummary(records){const groups=new Map();for(const r of records){const label=diagGroup(r.path);let g=groups.get(label);if(!g){g={label,total:0,present:0,verified:0,missing:0,corrupt:0,unverified:0};groups.set(label,g)}g.total++;if(r.status==='missing')g.missing++;else if(r.status==='corrupt')g.corrupt++;else{g.present++;if(r.status==='verified')g.verified++;else g.unverified++}}return [...groups.values()]}
 return {appendSample,measurementStats,graphRuns,headingDelta,validStock,stockStatus,stockRows,diagGroup,diagSummary};
})();
const media=(function mediaCore(){
 const finite=(x,min,max,label)=>{if(!Number.isFinite(x)||x<min||x>max)throw Error(label+'の範囲を確認してください。');return x};
 const clean=(s,label,max=500)=>{s=String(s??'').trim();if(!s||s.length>max||/[\u0000-\u001f\u007f]/.test(s))throw Error(label+'を確認してください。');return s};
 const tel=s=>{const x=clean(s,'電話番号',40).replace(/[ ()-]/g,'');if(!/^\+?\d{3,20}$/.test(x))throw Error('電話番号を確認してください。');return x};
 const email=s=>{const x=clean(s,'メールアドレス',254);if(!/^[^@\s,;<>?&#]+@[^@\s,;<>?&#]+\.[^@\s,;<>?&#]+$/.test(x))throw Error('メールアドレスを確認してください。');return x.split('@').map(encodeURIComponent).join('@')};
 const wifiEscape=s=>String(s).replace(/[\\;,":]/g,'\\$&');
 const vcEscape=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[,;]/g,'\\$&');
 const bytes=s=>{let n=0;for(const c of s){let x=c.codePointAt(0);n+=x<128?1:x<2048?2:x<65536?3:4}return n};
 function qrPayload(type,f){
  let s;
  switch(type){
   case 'text':s=String(f.text??'');break;
   case 'url':{const u=new URL(clean(f.url,'URL',1500));if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('http:// または https:// のURLを指定してください。');s=u.href;break}
   case 'wifi':{const ssid=String(f.ssid??''),auth=f.auth,p=String(f.password??'');if(!ssid||bytes(ssid)>32||/[\u0000-\u001f\u007f]/.test(ssid))throw Error('SSIDはUTF-8で1〜32バイトです。');if(!['WPA','WEP','nopass'].includes(auth))throw Error('暗号化方式を確認してください。');if(auth!=='nopass'&&(!p||p.length>128||/[\u0000-\u001f\u007f]/.test(p)))throw Error('パスワードを確認してください。');s='WIFI:T:'+auth+';S:'+wifiEscape(ssid)+';'+(auth==='nopass'?'':'P:'+wifiEscape(p)+';')+(f.hidden?'H:true;':'')+';';break}
   case 'tel':s='tel:'+tel(f.phone);break;
   case 'sms':s='sms:'+tel(f.phone)+(f.body?'?body='+encodeURIComponent(String(f.body)):'');break;
   case 'email':{const q=[];if(f.subject)q.push('subject='+encodeURIComponent(String(f.subject)));if(f.body)q.push('body='+encodeURIComponent(String(f.body)));s='mailto:'+email(f.email)+(q.length?'?'+q.join('&'):'');break}
   case 'contact':{const name=clean(f.name,'名前',120),p=f.phone?tel(f.phone):'',e=f.email?email(f.email):'';s=['BEGIN:VCARD','VERSION:3.0','N:'+vcEscape(name)+';;;;','FN:'+vcEscape(name),p?'TEL;TYPE=CELL:'+p:'',e?'EMAIL;TYPE=INTERNET:'+vcEscape(decodeURIComponent(e)):'','END:VCARD'].filter(Boolean).join('\r\n');break}
   default:throw Error('QRコードの種類を確認してください。');
  }
  const n=bytes(s);if(!n||n>1500)throw Error('QRコードの内容は1〜1500 UTF-8バイトです。');return {payload:s,bytes:n}
 }
 function qrLayout(n,size){if(!Number.isInteger(n)||n<21||n>177||(n-21)%4!==0||![320,640,1024].includes(size))throw Error('QRコードのサイズが不正です。');const quiet=4,scale=Math.max(2,Math.floor(size/(n+quiet*2)));return {scale,quiet,width:(n+quiet*2)*scale}}
 function imageGeometry(w,h,options={}){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>40000000)throw Error('画像の解像度が大きすぎるか無効です。');
  const crop=options.crop||'original',ratios={square:1,landscape:4/3,wide:16/9,portrait:3/4,tall:9/16};let x=0,y=0,cw=w,ch=h;
  if(crop==='custom'){const a=options.rect||{};const l=finite(a.left,0,99,'左'),t=finite(a.top,0,99,'上'),r=finite(a.right,0,99,'右'),b=finite(a.bottom,0,99,'下');if(l+r>=100||t+b>=100)throw Error('切り抜き範囲が残っていません。');x=Math.floor(w*l/100);y=Math.floor(h*t/100);cw=Math.max(1,Math.ceil(w*(100-r)/100)-x);ch=Math.max(1,Math.ceil(h*(100-b)/100)-y)}
  else if(Object.prototype.hasOwnProperty.call(ratios,crop)){const ratio=ratios[crop];if(w/h>ratio){cw=Math.max(1,Math.round(h*ratio));x=Math.floor((w-cw)/2)}else{ch=Math.max(1,Math.round(w/ratio));y=Math.floor((h-ch)/2)}}else if(crop!=='original')throw Error('切り抜き方法を確認してください。');
  const angle=options.angle??0;if(![0,90,180,270].includes(angle))throw Error('回転角度が不正です。');
  const swapped=angle===90||angle===270,ow=swapped?ch:cw,oh=swapped?cw:ch,width=options.width??ow;
  if(!Number.isInteger(width)||width<1||width>4096)throw Error('出力幅は1〜4096pxの整数です。');
  const height=Math.max(1,Math.round(width*oh/ow));if(height>4096||width*height>12000000)throw Error('出力は縦横4096px以下、1200万画素以下にしてください。');
  return {x,y,cw,ch,width,height,angle,swapped,sourceWidth:ow,sourceHeight:oh}
 }
 function imageFitWidth(w,h,limit=1280){return Math.max(1,Math.min(w,limit,Math.floor(4096*w/h),Math.floor(Math.sqrt(12000000*w/h))))}
 function adjustPixels(data,settings){const b=finite(settings.brightness,50,150,'明るさ')/100,c=finite(settings.contrast,50,150,'コントラスト')/100,s=finite(settings.saturation,0,200,'彩度')/100;if(b===1&&c===1&&s===1)return data;
  for(let i=0;i<data.length;i+=4){if(!data[i+3])continue;const r=data[i],g=data[i+1],bl=data[i+2],gray=.2126*r+.7152*g+.0722*bl;data[i]=((gray+(r-gray)*s)*b-128)*c+128;data[i+1]=((gray+(g-gray)*s)*b-128)*c+128;data[i+2]=((gray+(bl-gray)*s)*b-128)*c+128}return data
 }
 return {qrPayload,qrLayout,imageGeometry,imageFitWidth,adjustPixels}
})();
return Object.freeze({day,dateString,weekdays,dateSummary,addDays,monthGrid,shiftMonth,counts,editText,literalReplace,routeValid,routeStats,routeGPX,rouletteEntries,pick,sampleMany,...media,...field});
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflineUtility463=api;})(typeof window!=='undefined'?window:globalThis);
