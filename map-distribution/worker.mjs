// Optional Cloudflare Worker or equivalent Fetch-API runtime.
// Fixed dataset only, no arbitrary URL proxy, no secrets. Deploy separately.
const ORIGIN='https://azutaku202.github.io';
const ROOT='https://github.com/azutaku202/offline-tools/releases/download/map-japan-20261206/';
const SIZES={'japan.pmtiles.part000':1073741824,'japan.pmtiles.part001':1073741824,'japan.pmtiles.part002':497324054};
const CHUNK=8*1024*1024;
export async function handle(request,fetcher=fetch){
 const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Range','Access-Control-Expose-Headers':'Content-Range, Content-Length, Accept-Ranges','Vary':'Origin'};
 const response=(msg,status)=>new Response(msg,{status,headers:cors});
 const url=new URL(request.url),name=url.pathname.split('/').pop();
 if(request.headers.get('Origin')!==ORIGIN)return response('Forbidden',403);
 if(!Object.hasOwn(SIZES,name)||url.search)return response('Not found',404);
 if(request.method==='OPTIONS')return response(null,204);
 if(request.method!=='GET')return response('Method not allowed',405);
 const m=/^bytes=(\d+)-(\d+)$/.exec(request.headers.get('Range')||'');
 if(!m)return response('Single range required',416);
 const start=Number(m[1]),end=Number(m[2]),size=SIZES[name];
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start%CHUNK!==0||end!==Math.min(start+CHUNK,size)-1||end<start)return response('Invalid chunk range',416);
 const upstream=await fetcher(ROOT+name,{headers:{Range:'bytes='+start+'-'+end},redirect:'follow'});
 const expected='bytes '+start+'-'+end+'/'+size;
 if(upstream.status!==206||upstream.headers.get('Content-Range')!==expected||Number(upstream.headers.get('Content-Length'))!==end-start+1){
  try{await upstream.body?.cancel()}catch{}
  return response('Upstream range unavailable',502);
 }
 return new Response(upstream.body,{status:206,headers:{...cors,'Content-Type':'application/octet-stream','Content-Range':expected,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400'}});
}
export default {fetch(request){return handle(request)}};
