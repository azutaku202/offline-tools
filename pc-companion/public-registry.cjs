'use strict';
// In-memory authorization and bounded job registry for a separate public service.
// This module does not fetch URLs or expose a network listener.
const crypto=require('node:crypto');
function createRegistry({now=Date.now,maxSessions=64,maxJobs=8,ttl=600000}={}){
 if(!Number.isSafeInteger(maxSessions)||maxSessions<1||maxSessions>1000||
 !Number.isSafeInteger(maxJobs)||maxJobs<1||maxJobs>100||
 !Number.isSafeInteger(ttl)||ttl<1000||ttl>600000)throw Error('Invalid limits');
 const sessions=new Map(),jobs=new Map();
 const random=()=>crypto.randomBytes(32).toString('hex');
 const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
 let stopped=false;
 function remove(j){jobs.delete(j.id);j.controller.abort()}
 function sweep(){const t=now();for(const [key,s] of sessions)if(s.expires<=t)sessions.delete(key);
 for(const j of jobs.values())if(!sessions.has(j.owner)||j.expires<=t)remove(j)}
 function auth(token){sweep();if(stopped||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Unauthorized');
 const key=digest(token);if(!sessions.has(key))throw Error('Unauthorized');return key}
 function issue(){sweep();if(stopped||sessions.size>=maxSessions)throw Error('Unavailable');
 const token=random();sessions.set(digest(token),{expires:now()+ttl});return token}
 function submit(token,videoId,permission){const owner=auth(token);
 if(permission!==true||typeof videoId!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(videoId))throw Error('Invalid request');
 if(jobs.size>=maxJobs||[...jobs.values()].some(j=>j.owner===owner))throw Error('Busy');
 const j={id:random(),owner,videoId,expires:sessions.get(owner).expires,controller:new AbortController()};
 jobs.set(j.id,j);return {id:j.id,videoId,signal:j.controller.signal}}
 function owned(token,id){const owner=auth(token),j=jobs.get(id);if(!j||j.owner!==owner)throw Error('Not found');return j}
 function finish(token,id){remove(owned(token,id))}
 function revoke(token){const owner=auth(token);sessions.delete(owner);sweep()}
 function stop(){stopped=true;sessions.clear();sweep()}
 return Object.freeze({issue,submit,finish,revoke,sweep,stop});
}
module.exports={createRegistry};
