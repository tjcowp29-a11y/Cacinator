import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {dailyDate,dailyDrawsFor,scoreLineup} from '../lib/leaderboard-engine.mjs';
import {GET,POST,OPTIONS} from '../app/api/leaderboard/route.js';
const a=fs.readFileSync(new URL('../../app.js',import.meta.url),'utf8'),data=fs.readFileSync(new URL('../../players.js',import.meta.url),'utf8');
const part=(name)=>{const i=a.indexOf('function '+name+'(');return a.slice(i,a.indexOf('\nfunction ',i+1))};
const line=(name)=>a.split('\n').find(l=>l.startsWith('const '+name+'='));
const ctx=vm.createContext({});
vm.runInContext(data+'\n'+a.slice(a.indexOf('const TEAMS='),a.indexOf('const byId='))+'\n'+line('norm')+'\n'+line('clamp')+'\n'+['dailyDate','seededRandom','seededChoice','dailyDrawsFor','eligible','fit','teamRating','playGame','finishGame'].map(part).join('\n')+'\nlet run={}; const isDaily=()=>true;const roster=()=>run.slots.map(id=>PLAYERS.find(p=>p.id===id));globalThis.players=PLAYERS;globalThis.test=(date,slots)=>{run={dailyDate:date,slots};return finishGame()};globalThis.draw=dailyDrawsFor;',ctx);
function legal(date){
 const draws=dailyDrawsFor(date), chosen=Array(6).fill(null), names=new Set();
 function search(i){if(i===6)return true;for(let j=0;j<6;j++){if(chosen[j])continue;for(const p of ctx.players.filter(p=>p.team===draws[i].team&&p.year===draws[i].year).sort((a,b)=>b.ovr-a.ovr)){const nm=p.name.toLowerCase().replace(/[^a-z0-9]/g,'');if(names.has(nm)||j!==5&&!(p.eligiblePositions||p.position.split('/')).includes(['G','G','F','F','C','6'][j]))continue;chosen[j]=p.id;names.add(nm);if(search(i+1))return true;chosen[j]=null;names.delete(nm)}}return false}
 assert(search(0));return chosen;
}
for(let day=1;day<=28;day++){const date='2026-12-'+String(day).padStart(2,'0');assert.equal(JSON.stringify(dailyDrawsFor(date)),JSON.stringify(ctx.draw(date)));const ids=legal(date),client=ctx.test(date,ids),server=scoreLineup(date,ids);assert(server);for(const key of ['wins','losses','rating','champion','confChamp'])assert.equal(server[key],client[key]);assert.equal(scoreLineup(date,Array(6).fill(ids[0])),null)}
const today=dailyDate(),slots=legal(today),expected=scoreLineup(today,slots),origin='https://tjcowp29-a11y.github.io';const url='https://cacinator.vercel.app/api/leaderboard';
const request=(body)=>new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
assert.equal((await GET(new Request(url))).status,503);
process.env.UPSTASH_REDIS_REST_URL='https://mock.redis';process.env.UPSTASH_REDIS_REST_TOKEN='test-token';
const boards=new Map();globalThis.fetch=async(_url,opts)=>{const args=JSON.parse(opts.body),key=args[3],board=boards.get(key)||{names:new Set(),devices:new Map(),rows:[]};boards.set(key,board);let result;
 if(args[2]===3){const [name,device,entry,score]=args.slice(6);if(board.devices.has(device))result=['existing',board.devices.get(device)];else if(board.names.has(name))result=['nickname_taken',''];else{board.names.add(name);board.devices.set(device,entry);board.rows.push([entry,Number(score)]);result=['saved',entry]}}
 else{const [start,end]=args.slice(4).map(Number);const sorted=board.rows.slice().sort((a,b)=>b[1]-a[1]);const rows=sorted.slice(start,end+1);result=[sorted.length,rows.flat(),rows.length?sorted.filter(r=>r[1]>rows[0][1]).length+1:0]}
 return Response.json({result});
};
const payload={date:today,slots,expected,nickname:'CACLegend',device:'11111111-1111-1111-1111-111111111111'};
let res=await POST(request({...payload,expected:{...expected,wins:expected.wins===32?31:32}}));assert.equal(res.status,409);
res=await POST(request({...payload,slots:Array(6).fill(slots[0])}));assert.equal(res.status,400);
res=await POST(request(payload));assert.equal(res.status,201);assert.equal((await res.json()).entry.rating,expected.rating);
res=await POST(request({...payload,nickname:'OtherName'}));assert.equal(res.status,200);assert.equal((await res.json()).entry.nickname,'CACLegend');
res=await POST(request({...payload,device:'22222222-2222-2222-2222-222222222222'}));assert.equal(res.status,409);
res=await POST(request({...payload,nickname:'Second',device:'22222222-2222-2222-2222-222222222222'}));assert.equal(res.status,201);
res=await POST(request({...payload,nickname:'',device:'33333333-3333-3333-3333-333333333333'}));assert.equal(res.status,201);const anonymous=(await res.json()).entry;assert.match(anonymous.nickname,/^CAC Fan #[A-F0-9]{10}$/);
res=await POST(request({...payload,nickname:'',device:'33333333-3333-3333-3333-333333333333'}));assert.equal(res.status,200);assert.equal((await res.json()).entry.nickname,anonymous.nickname);
res=await GET(new Request(url+'?date='+today));const body=await res.json();assert.equal(body.total,3);assert(body.entries.every(p=>p.rank===1));
res=await GET(new Request(url+'?date=2020-01-01'));assert.equal((await res.json()).total,0);
assert.equal(OPTIONS(new Request(url,{method:'OPTIONS',headers:{origin}})).headers.get('access-control-allow-origin'),origin);
console.log('PASS: 28 daily slates, exact score parity, invalid lineup and false-score rejection, duplicate browser, duplicate nickname, anonymous automatic aliases, archive, tied rank, CORS and unconfigured storage.');
