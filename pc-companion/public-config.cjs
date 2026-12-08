'use strict';
// External service configuration. Disabled unless explicitly provisioned.
const {createRegistry}=require('./public-registry.cjs');
function config(env=process.env){
 if(env.OFFLINE_PUBLIC_ENABLED!=='1')return null;
 const origin=env.OFFLINE_PUBLIC_ORIGIN;
 if(origin!=='https://azutaku202.github.io')throw Error('Invalid client origin');
 if(env.OFFLINE_PUBLIC_ISOLATED!=='1')throw Error('Isolated execution environment required');
 return Object.freeze({origin,maxBytes:64*1024*1024,maxJobs:2,maxSessions:32,ttl:300000});
}
function startup(env=process.env){const cfg=config(env);if(!cfg)return null;
 const registry=createRegistry(cfg);
 const timer=setInterval(()=>registry.sweep(),1000);timer.unref();
 return {config:cfg,registry,close(){clearInterval(timer);registry.stop()}};
}
module.exports={config,startup};
