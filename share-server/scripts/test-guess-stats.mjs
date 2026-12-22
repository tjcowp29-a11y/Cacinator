import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {choose,scoreSubmission,easternDate,validDate,summarize,BUCKETS,puzzleRevision} from '../lib/guess-stats-engine.mjs';
import {GET,POST,OPTIONS} from '../app/api/guess-stats/route.js';
const require=createRequire(import.meta.url),client=require('../../guess-cac.js');
const snapshots=vm.runInNewContext(fs.readFileSync(new URL('../../guess-data.js',import.meta.url),'utf8')+'\nGUESS_CAC_SNAPSHOTS');
for(let i=0;i<365;i++){
 const d=client.fromOrd(client.ord(client.START)+i);
 const a=client.choose(d,snapshots),b=choose(d);
 assert.equal(a.answer.id,b.answer.id);assert.equal(a.pool.length,b.pool.length);
}
console.log('PASS: server and browser agree on 365 daily answers and eligible pools.');
const date=easternDate(),revision=puzzleRevision(date),puzzle=choose(date),answer=puzzle.answer.id,others=puzzle.pool.filter(p=>p.id!==answer).slice(0,8).map(p=>p.id);
assert.equal(scoreSubmission(date,[answer]),'1');assert.equal(scoreSubmission(date,[others[0],answer]),'2');assert.equal(scoreSubmission(date,others),'X');
assert.equal(scoreSubmission(date,[others[0]]),null);assert.equal(scoreSubmission(date,[answer,others[0]]),null);assert.equal(scoreSubmission(date,[others[0],others[0],answer]),null);assert.equal(scoreSubmission(date,['not a player',answer]),null);
assert(!validDate('2026-02-30'));assert(!validDate('2020-01-01'));assert.equal(summarize([]).total,0);
const first=summarize([1,0,0,0,0,0,0,0,0],'1');assert.equal(first.personal.betterThan,null);
console.log('PASS: completed-only verified guess histories, no duplicate guesses, first-player and date boundaries.');
const counts=new Map(),receipts=new Map(),requests=[];
process.env.UPSTASH_REDIS_REST_URL='https://mock-redis.invalid';process.env.UPSTASH_REDIS_REST_TOKEN='test-placeholder-token';
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{
 assert.equal(url,process.env.UPSTASH_REDIS_REST_URL);
 const cmd=JSON.parse(opts.body);requests.push(cmd);
 let result;
 if(cmd[0]==='EVAL'){
  assert.equal(cmd[2],2);assert(cmd[1].includes("redis.call('HINCRBY',KEYS[1],bucket,1)"));
  const [countsKey,devicesKey,hash,bucket]=cmd.slice(3);
  assert(/^[a-f0-9]{64}$/.test(hash));assert(BUCKETS.includes(bucket));
  if(!counts.has(countsKey))counts.set(countsKey,new Map());
  if(!receipts.has(devicesKey))receipts.set(devicesKey,new Map());
  const d=receipts.get(devicesKey),c=counts.get(countsKey);
  if(!d.has(hash)){d.set(hash,bucket);c.set(bucket,(c.get(bucket)||0)+1)}
  result=[d.get(hash),BUCKETS.map(b=>c.get(b)||null)];
 }else if(cmd[0]==='HMGET'){
  const c=counts.get(cmd[1]);result=cmd.slice(2).map(b=>c?.get(b)||null);
 }else throw Error('Unexpected Redis operation '+cmd[0]);
 return Response.json({result});
};
const device=n=>'00000000-0000-4000-a000-'+String(n).padStart(12,'0');
const make=(body,origin='https://tjcowp29-a11y.github.io')=>new Request('https://cacinator.vercel.app/api/guess-stats',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
const submit=async (n,guesses)=>{const res=await POST(make({date,revision,device:device(n),guesses}));assert.equal(res.status,200);return res.json()};
try{
 // Simulate an existing old-edition result. The server must keep revised results separate.
 if(revision===2){const oldKey='cacinator:guess-stats:v1:{'+date+'}:counts';counts.set(oldKey,new Map([['1',7]]));assert.equal((await POST(make({date,revision:1,device:device(1),guesses:[answer]}))).status,409);}
 const empty=await GET(new Request('https://cacinator.vercel.app/api/guess-stats?date='+date));assert.equal((await empty.json()).total,0);
 const a=await submit(1,[others[0],answer]);assert.equal(a.total,1);assert.equal(a.revision,revision);assert.equal(a.personal.betterThan,null);
 // Repeated/concurrent retries never increment and cannot replace the official score.
 const dup=await Promise.all([submit(1,[answer]),submit(1,others)]);assert(dup.every(x=>x.total===1&&x.personal.guesses==='2'));
 await submit(2,[...others.slice(0,4),answer]);
 await submit(3,others);
 await submit(4,[others[1],answer]);
 const d=await submit(1,[others[0],answer]);assert.equal(d.total,4);assert.equal(d.solved,3);assert.equal(d.solveRate,75);assert.equal(d.averageGuesses,3);assert.equal(d.personal.betterThan,67);assert.equal(d.personal.tied,1);assert.equal(d.personal.rank,1);assert.equal(d.personal.otherPlayers,3);
 const pub=await GET(new Request('https://cacinator.vercel.app/api/guess-stats?date='+date));const stats=await pub.json();assert.equal(stats.total,4);assert.equal(stats.personal,null);assert(!JSON.stringify(stats).includes(answer));
 assert.equal((await POST(make({date,revision,device:device(5),guesses:[others[0]]}))).status,400);
 assert.equal((await POST(make({date,revision,device:'invalid',guesses:[answer]}))).status,400);
 assert.equal((await POST(make({date,revision,device:device(5),guesses:[answer]},'https://external.invalid'))).status,403);
 assert.equal((await POST(make({date:'2026-12-19',device:device(6),guesses:[answer]}))).status,400);
 assert.equal((await POST(make({date,revision,device:device(6),guesses:[answer],junk:'x'.repeat(5000)}))).status,413);
 const preflight=OPTIONS(new Request('https://cacinator.vercel.app/api/guess-stats',{method:'OPTIONS',headers:{Origin:'https://tjcowp29-a11y.github.io'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),'https://tjcowp29-a11y.github.io');
 for(const cmd of requests){const raw=JSON.stringify(cmd);assert(!raw.includes(answer));assert(!raw.includes(device(1)))}
 console.log('PASS: route with mocked Redis REST, duplicate/retry protection, ties and percentiles, CORS, validation, aggregate-only public response.');
}finally{globalThis.fetch=originalFetch}
