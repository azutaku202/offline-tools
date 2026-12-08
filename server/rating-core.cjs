'use strict';
// Server-only calculation. Accept only authenticated, server-validated results.
// A database transaction, authentication and game validation are prerequisites.
const INITIAL=1000,K=32,SCALE=400;
const games=Object.freeze({
 ttt:'existing',reversi:'existing',memory:'existing',shogi:'existing',air:'existing',magnet:'existing',magnet3:'existing',
 bomber:'existing',pinball:'existing',breakout:'existing','starcore-duel':'planned','fall-duel':'planned','germs-duel':'planned'
});
const safeRate=r=>Number.isSafeInteger(r)&&r>=0&&r<=100000;
function expected(a,b){if(!safeRate(a)||!safeRate(b))throw Error('invalid rating');return 1/(1+10**((b-a)/SCALE))}
function calculate(a,b,outcome){
 if(![0,.5,1].includes(outcome))throw Error('invalid outcome');
 const change=Math.round(K*(outcome-expected(a,b)));
 const delta=Math.max(-a,b-100000,Math.min(b,100000-a,change));
 return {before:[a,b],after:[a+delta,b-delta],delta:[delta,-delta]};
}
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,128}$/.test(v);
function settlement(match,accounts,prior){
 // Invoke within a transaction using server-side account and match tables.
 // UNIQUE(match_id) is required; this function alone cannot prevent races.
 if(!match||!id(match.id)||!Object.hasOwn(games,match.game)||!Array.isArray(match.players)||match.players.length!==2||!match.players.every(id)||match.players[0]===match.players[1])throw Error('invalid match');
 if(prior){if(prior.id!==match.id)throw Error('ledger mismatch');return {status:'duplicate',id:match.id}}
 if(match.status==='void')return {status:'void',id:match.id,game:match.game};
 if(match.status!=='verified'||!['replayed','server-simulation'].includes(match.proof)||![0,1,null].includes(match.winner))throw Error('unverified result');
 if(!Array.isArray(accounts)||accounts.length!==2||accounts.some((a,i)=>!a||a.userId!==match.players[i]||!safeRate(a.rate)))throw Error('invalid account pair');
 const outcome=match.winner===null?.5:match.winner===0?1:0;
 return {status:'settled',id:match.id,game:match.game,players:match.players.slice(),winner:match.winner,...calculate(accounts[0].rate,accounts[1].rate,outcome)};
}
module.exports={INITIAL,K,SCALE,games,expected,calculate,settlement};
