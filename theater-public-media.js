'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OfflinePublicMedia=api})(globalThis,()=>{
const ID=/^[A-Za-z0-9_-]{11}$/;
function endpoint(value){
 if(!value)return null;
 const u=new URL(value);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(u.hostname)||/^\d+(?:\.\d+)+$/.test(u.hostname)||/\.(?:local|localhost|internal|lan|test|invalid)$/.test(u.hostname))throw Error('公開サービスの設定が不正です');
 return u.origin;
}
function isOnDemand(base,raw){
 try{const origin=endpoint(base),url=new URL(raw);return !!origin&&url.origin===origin&&url.href===raw&&/^\/v1\/ondemand\/[A-Za-z0-9_-]{11}\.mp4$/.test(url.pathname)&&!url.search&&!url.hash&&!url.username&&!url.password}catch{return false}
}
async function lookup(base,id,signal,fetcher=globalThis.fetch,publishers=[]){
 base=endpoint(base);
 if(!base)throw Error('公開保存サービスは準備中です');
 if(typeof id!=='string'||!ID.test(id))throw Error('YouTube動画のリンクを入力してください');
 const route=base+'/v1/catalog/'+id;
 const r=await fetcher(route,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal});
 if(r.status===404)throw Error('この動画の許可済み配布ファイルは登録されていません。');
 if(r.status===429)throw Error('無料枠の上限に達しました。');
 if(!r.ok||r.redirected||(r.url&&r.url!==route))throw Error('公開サービスを利用できません。');
 const declared=Number(r.headers.get('content-length')||0);if(declared>4096)throw Error('応答が大きすぎます');
 const reader=r.body.getReader();let n=0;const parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>4096)throw Error('応答が大きすぎます');parts.push(value)}}finally{try{await reader.cancel()}catch{}reader.releaseLock()}
 const data=new Uint8Array(n);let offset=0;for(const p of parts){data.set(p,offset);offset+=p.length}
 const j=JSON.parse(new TextDecoder().decode(data));
 if(j?.id!==id||typeof j.title!=='string'||!j.title.trim()||j.title.length>200)throw Error('配布ファイルの情報が不正です');
 if(j.onDemand===true){
  if(j.size!==null||j.publisher!==undefined)throw Error('オンデマンドの応答が不正です');
  return {url:base+'/v1/ondemand/'+id+'.mp4',title:j.title.trim(),size:null,onDemand:true};
 }
 if(!Number.isSafeInteger(j.size)||j.size<1)throw Error('配布ファイルの容量が不正です');
 if(j.publisher!==undefined){
  if(typeof j.publisher!=='string'||!Array.isArray(publishers)||publishers.length>16||!publishers.includes(j.publisher)||endpoint(j.publisher)!==j.publisher)throw Error('未承認の配布元です。');
  return {url:j.publisher+'/offline-media/'+id+'.mp4',title:j.title.trim(),size:j.size,publisher:j.publisher};
 }
 return {url:base+'/v1/video/'+id+'.mp4',title:j.title.trim(),size:j.size};
}
return {endpoint,lookup,isOnDemand};
});
