'use strict';
// Tile-local line clipping. Use a small overlap so that adjacent Canvas
// tiles have the same boundary geometry. Complex polygon rings are retained.
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function segment(a,b,box){
 const dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
 for(const [p,q] of [[-dx,a[0]-box[0]],[dx,box[2]-a[0]],[-dy,a[1]-box[1]],[dy,box[3]-a[1]]]){
  if(p===0){if(q<0)return null;continue}
  const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return null;
 }
 const at=t=>[Math.round(a[0]+t*dx),Math.round(a[1]+t*dy)];
 return [at(lo),at(hi)]
}
function lines(points,box){
 const parts=[];let current=null;
 for(let i=1;i<points.length;i++){
  const s=segment(points[i-1],points[i],box);
  if(!s){current=null;continue}
  if(equal(s[0],s[1])){if(current&&!equal(current[current.length-1],s[0]))current=null;continue}
  if(current&&equal(current[current.length-1],s[0]))current.push(s[1]);
  else{current=[s[0],s[1]];parts.push(current)}
 }
 return parts
}
function tileParts(type,q,x,y,extent=4096,buffer=8){
 const ox=x*extent,oy=y*extent;
 if(type!==2)return [q.map(p=>[p[0]-ox,p[1]-oy])];
 return lines(q,[ox-buffer,oy-buffer,ox+extent+buffer,oy+extent+buffer]).map(a=>a.map(p=>[p[0]-ox,p[1]-oy]))
}
module.exports={segment,lines,tileParts};
