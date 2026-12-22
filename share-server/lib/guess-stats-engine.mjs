import {SNAPSHOTS} from './guess-stats-data.mjs';
export const START='2026-12-19',LIMIT=8,BUCKETS=['1','2','3','4','5','6','7','8','X'];
const DAY=86400000;
const ord=d=>Math.floor(Date.parse(d+'T00:00:00Z')/DAY);
const fromOrd=n=>new Date(n*DAY).toISOString().slice(0,10);
const isSunday=d=>new Date(d+'T12:00:00Z').getUTCDay()===0;
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export function easternDate(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
export function validDate(date,now=easternDate()){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<START||date>now)return false;
 const d=new Date(date+'T12:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===date;
}
// This is the same dated selection algorithm as guess-cac.js; cross-checked in tests.
const REVISED_DATE='2026-12-22';
export const puzzleRevision=date=>date===REVISED_DATE?2:1;
export function choose(date,snapshots=SNAPSHOTS){
 const sorted=[...snapshots].sort((a,b)=>a.effective.localeCompare(b.effective));
 const s=sorted.filter(x=>x.effective<=date).pop()||sorted[0];
 const pool=s.players.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 if(!pool.length)throw new Error('Empty daily pool');
 const allUsed=new Set(),sundayUsed=new Set();let last=null,answer=null;
 for(let day=ord(s.effective);day<=Math.max(ord(s.effective),ord(date));day++){
  const d=fromOrd(day),sun=isSunday(d),subset=sun?pool.filter(p=>p.mpg<=15):d===REVISED_DATE?pool.filter(p=>p.mpg>=15):pool;
  if(!subset.length)throw new Error('Empty daily subset');
  let available=subset.filter(p=>!allUsed.has(p.id)&&p.id!==last);
  if(!available.length){
   if(sun){available=subset.filter(p=>!sundayUsed.has(p.id)&&p.id!==last);if(!available.length){sundayUsed.clear();available=subset.filter(p=>p.id!==last)}}
   else{allUsed.clear();available=subset.filter(p=>p.id!==last)}
  }
  if(!available.length)available=subset;
  answer=available[hash('guess-cac|'+s.effective+'|'+d)%available.length];
  allUsed.add(answer.id);if(sun)sundayUsed.add(answer.id);last=answer.id;
 }
 return {answer,pool};
}
// Accept only a complete replay: a correct final guess or eight distinct incorrect players.
// Guess IDs are used for verification only and never written to storage.
export function scoreSubmission(date,guesses,snapshots=SNAPSHOTS){
 if(!Array.isArray(guesses)||guesses.length<1||guesses.length>LIMIT||guesses.some(x=>typeof x!=='string'||x.length>180)||new Set(guesses).size!==guesses.length)return null;
 const {answer,pool}=choose(date,snapshots),ids=new Set(pool.map(p=>p.id));
 if(guesses.some(id=>!ids.has(id)))return null;
 const hit=guesses.indexOf(answer.id);
 if(hit>=0)return hit===guesses.length-1?String(guesses.length):null;
 return guesses.length===LIMIT?'X':null;
}
export function summarize(raw=[],bucket=null){
 const counts=BUCKETS.map((_,i)=>{const n=Number(raw[i]??0);return Number.isSafeInteger(n)&&n>=0?n:0});
 const total=counts.reduce((a,b)=>a+b,0),solved=total-counts[8];
 const distribution=BUCKETS.map((guesses,i)=>({guesses,count:counts[i],percent:total?Math.round(100*counts[i]/total):0}));
 const averageGuesses=solved?Math.round(10*counts.slice(0,8).reduce((sum,n,i)=>sum+(i+1)*n,0)/solved)/10:null;
 const index=BUCKETS.indexOf(bucket);
 let personal=null;
 if(index>=0&&counts[index]>0){
  const others=total-1,better=counts.slice(index+1).reduce((a,b)=>a+b,0),tied=counts[index]-1;
  // Strictly worse scores count as beaten; ties do not. Exclude the player's own score.
  personal={guesses:bucket,betterThan:others?Math.round(100*better/others):null,otherPlayers:others,beaten:better,tied,rank:1+counts.slice(0,index).reduce((a,b)=>a+b,0)};
 }
 return {total,solved,solveRate:total?Math.round(100*solved/total):null,averageGuesses,distribution,personal};
}
