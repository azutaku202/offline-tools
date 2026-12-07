'use strict';
// Usage: node tests/map-station-pack.cjs stations.json [--write]
// Source: https://raw.githubusercontent.com/antfu/mlit-json/8e19627dc5db492ea4a3d9fd8501d5ccb862ef28/data/stations.json
// Verify the pinned source's exact Git blob SHA, reproducible output, every
// record/attribute, malformed pack rejection and compatibility with the map.
function verify(codec,packed,sourceRows,sourceSha,assetText,national){
  const assert=(v,m)=>{if(!v)throw Error(m)};
  const rebuilt=codec.encode(sourceRows,sourceSha);
  assert(codec.render(rebuilt)===assetText,'generated asset differs');
  const rows=codec.decode(packed);
  codec.compare(sourceRows,rows);
  const points=national.pointRows('stations',rows),index=national.indexRows(points);
  assert(points.length===codec.COUNT,'point count');
  for(let i=0;i<points.length;i++){
    const p=points[i],r=rows[i];
    assert(p.p[0]===r.lng&&p.p[1]===r.lat,'coordinate changed');
    assert(p.name===r.name+'駅'&&p.aliases.includes(r.line)&&p.aliases.includes(r.operator),'search metadata changed');
    assert(national.visible(index,p.xy,p.xy).includes(p),'spatial index miss');
  }
  const invalid=[{...packed,count:1},{...packed,sourceSha:'bad'},{...packed,data:packed.data.slice(0,-4)},
    {...packed,data:packed.data+'AAAA'},{...packed,names:[]},{...packed,routes:[]},{...packed,data:'!!!!'+packed.data.slice(4)}];
  let rejected=0;for(const p of invalid){try{codec.decode(p)}catch{rejected++}}
  assert(rejected===invalid.length,'malformed pack accepted');
  return {records:rows.length,fieldsPerRecord:6,exactRoundTrip:true,reproducible:true,indexMisses:0,rejected};
}
module.exports={verify};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
  const codec=require('../map-station-codec.js'),national=require('../map-national396.js');
  if(process.argv.length<3||process.argv.length>4||(process.argv[3]&&process.argv[3]!=='--write'))throw Error('Usage: node tests/map-station-pack.cjs stations.json [--write]');
  const raw=fs.readFileSync(process.argv[2]),sha=createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex');
  if(sha!==codec.SHA)throw Error('wrong source blob SHA');
  const rows=JSON.parse(raw.toString('utf8')),dest=path.resolve(__dirname,'../map-stations-data.js');
  const generated=codec.render(codec.encode(rows,sha));
  if(process.argv[3]==='--write')fs.writeFileSync(dest,generated);
  const packed=require(dest),actual=fs.readFileSync(dest,'utf8');
  console.log(JSON.stringify({...verify(codec,packed,rows,sha,actual,national),sourceBytes:raw.length,dataBytes:Buffer.byteLength(actual)},null,2));
}
