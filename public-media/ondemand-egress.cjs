'use strict';
// CONNECT only; exact approved service domains, public IPv4, pinned DNS answer.
const http=require('node:http'),net=require('node:net'),dns=require('node:dns/promises');
const domains=['youtube.com','googlevideo.com','ytimg.com'];
function publicIPv4(ip){
 if(net.isIP(ip)!==4)return false;
 const [a,b,c]=ip.split('.').map(Number);
 return a>0&&a<224&&a!==10&&a!==127&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===168||b===0||b===88&&c===99))&&!(a===198&&(b===18||b===19||b===51&&c===100))&&!(a===203&&b===0&&c===113);
}
function allowed(target){
 const m=/^([a-z0-9.-]+):443$/.exec(target||'');if(!m)return null;
 const h=m[1];if(h==='youtubei.googleapis.com'||domains.some(d=>h===d||h.endsWith('.'+d)))return h;return null;
}
function createProxy({resolve=dns.resolve4,connect=net.connect}={}){
 let active=0;
 const server=http.createServer({headersTimeout:5000,maxHeaderSize:4096},(req,res)=>{res.writeHead(403);res.end()});
 server.on('connect',async(req,client,head)=>{
  const reject=()=>client.destroy();
  const host=allowed(req.url);
  if(!host||active>=16||head.length>65536)return reject();
  active++;let upstream,closed=false;
  const done=()=>{if(closed)return;closed=true;active--;client.destroy();upstream?.destroy()};
  client.on('error',done);client.on('close',done);client.setTimeout(30000,done);
  try{
   const ips=await resolve(host);
   if(closed)return;
   if(!Array.isArray(ips)||!ips.length||ips.some(ip=>!publicIPv4(ip)))return done();
   upstream=connect({host:ips[0],port:443});
   upstream.on('error',done);upstream.on('close',done);upstream.setTimeout(30000,done);
   upstream.once('connect',()=>{if(closed)return;client.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)upstream.write(head);client.pipe(upstream);upstream.pipe(client)});
  }catch{done()}
 });
 server.maxConnections=20;return server;
}
if(require.main===module)createProxy().listen(3128,'0.0.0.0');
module.exports={allowed,publicIPv4,createProxy};
