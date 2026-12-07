'use strict';
// Usage: node tests/map-city-pack.cjs localgovjp.json [--write]
// Source: https://raw.githubusercontent.com/code4fukui/localgovjp/232edc3ae7b6e58d7cc931df6ee09dc7ce2c2257/localgovjp.json
function verify(codec,pack,source,sha,assetText,national){
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(codec.render(codec.encode(source,sha))===assetText,'generated asset differs');
 const rows=codec.decode(pack);
 codec.compare(source,rows);
 const points=national.pointRows('cities',rows),index=national.indexRows(points);
 check(points.length===codec.COUNT,'point count');
 for(let i=0;i<points.length;i++){
  const p=points[i],r=rows[i];
  check(p.p[0]===Number(r.lng)&&p.p[1]===Number(r.lat),'coordinate changed');
  check(p.name===r.city&&p.aliases.includes(r.pref)&&p.aliases.includes(r.citykana),'search metadata changed');
  check(national.visible(index,p.xy,p.xy).includes(p),'spatial index miss');
 }
 check(new Set(rows.map(r=>r.lgcode)).size===codec.COUNT,'duplicate local government code');
 check(new Set(rows.map(r=>r.pref)).size===47,'prefecture coverage');
 const invalid=[{...pack,count:1},{...pack,sourceSha:'bad'},{...pack,data:pack.data.slice(0,-4)},
  {...pack,data:pack.data+'AAAA'},{...pack,prefs:[]},{...pack,text:[]},{...pack,data:'!!!!'+pack.data.slice(4)}];
 let rejected=0;for(const p of invalid){try{codec.decode(p)}catch{rejected++}}
 check(rejected===invalid.length,'malformed pack accepted');
 return {records:rows.length,prefectures:47,fieldsPerRecord:10,exactRoundTrip:true,reproducible:true,indexMisses:0,rejected};
}
module.exports={verify};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
 const codec=require('../map-city-codec.js'),national=require('../map-national396.js');
 if(process.argv.length<3||process.argv.length>4||(process.argv[3]&&process.argv[3]!=='--write'))throw Error('Usage: node tests/map-city-pack.cjs localgovjp.json [--write]');
 const raw=fs.readFileSync(process.argv[2]),sha=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
 if(sha!==codec.SHA)throw Error('wrong source blob SHA');
 const rows=JSON.parse(raw.toString('utf8')),dest=path.resolve(__dirname,'../map-cities-data.js');
 if(process.argv[3]==='--write')fs.writeFileSync(dest,codec.render(codec.encode(rows,sha)));
 const pack=require(dest),actual=fs.readFileSync(dest,'utf8');
 console.log(JSON.stringify({...verify(codec,pack,rows,sha,actual,national),sourceBytes:raw.length,dataBytes:Buffer.byteLength(actual)},null,2));
}
