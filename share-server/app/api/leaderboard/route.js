import {createHash} from 'node:crypto';
import {dailyDate,scoreLineup} from '../../../lib/leaderboard-engine.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const PAGE_SIZE=50;
const origins=new Set(['https://tjcowp29-a11y.github.io','https://cacinator.vercel.app','https://cacinator.com','https://www.cacinator.com']);
function headers(req){
 const origin=req.headers.get('origin');
 return {'Access-Control-Allow-Origin':origins.has(origin)?origin:'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin'};
}
function json(req,body,status=200){return Response.json(body,{status,headers:headers(req)})}
export function OPTIONS(req){return new Response(null,{status:204,headers:headers(req)})}
function configured(){return Boolean((process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)&&(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN))}
async function redis(command){
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL;
 const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
 if(!url||!token)throw Error('Leaderboard storage not configured');
 const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Leaderboard database request failed');
 const payload=await response.json();
 if(payload.error)throw Error('Leaderboard database command failed');
 return payload.result;
}
function validDate(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 const d=new Date(date+'T12:00:00Z');
 return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===date&&date<=dailyDate();
}
function keys(date){const prefix='cacinator:daily:v1:{'+date+'}';return [prefix+':scores',prefix+':nicknames',prefix+':devices']}
const READ_LUA="local total=redis.call('ZCARD',KEYS[1]); local rows=redis.call('ZREVRANGE',KEYS[1],ARGV[1],ARGV[2],'WITHSCORES'); local rank=0; if #rows>0 then rank=redis.call('ZCOUNT',KEYS[1],'('..rows[2],'+inf')+1 end; return {total,rows,rank}";
const WRITE_LUA="local old=redis.call('HGET',KEYS[3],ARGV[2]); if old then return {'existing',old} end; if redis.call('HEXISTS',KEYS[2],ARGV[1])==1 then return {'nickname_taken',''} end; redis.call('HSET',KEYS[2],ARGV[1],1); redis.call('HSET',KEYS[3],ARGV[2],ARGV[3]); redis.call('ZADD',KEYS[1],ARGV[4],ARGV[3]); return {'saved',ARGV[3]}";
export async function GET(req){
 const url=new URL(req.url),date=url.searchParams.get('date')||dailyDate(),page=Number(url.searchParams.get('page')||'1');
 if(!validDate(date)||!Number.isInteger(page)||page<1||page>10000)return json(req,{error:'Invalid leaderboard date or page.'},400);
 if(!configured())return json(req,{error:'The leaderboard is not connected yet. Your daily game still works.'},503);
 try{
  const offset=(page-1)*PAGE_SIZE;
  const [total,rows,firstRank]=await redis(['EVAL',READ_LUA,1,keys(date)[0],offset,offset+PAGE_SIZE-1]);
  const entries=[];let rank=Number(firstRank),previousScore=null;
  for(let i=0;i<rows.length;i+=2){const score=Number(rows[i+1]);if(previousScore!==null&&score!==previousScore)rank=offset+i/2+1;entries.push({...JSON.parse(rows[i]),rank});previousScore=score}
  return json(req,{date,page,pageSize:PAGE_SIZE,total,entries});
 }catch(e){console.error('Leaderboard read failed',e.message);return json(req,{error:'Leaderboard unavailable. Try again shortly.'},503)}
}
export async function POST(req){
 const origin=req.headers.get('origin');
 if(origin&&!origins.has(origin))return json(req,{error:'Origin not allowed.'},403);
 if(!configured())return json(req,{error:'The leaderboard is not connected yet. Your lineup is saved locally.'},503);
 let body;
 try{
  const length=Number(req.headers.get('content-length')||0);
  if(length>8192)return json(req,{error:'Request too large.'},413);
  const raw=await req.text();if(raw.length>8192)return json(req,{error:'Request too large.'},413);
  body=JSON.parse(raw);
 }catch{return json(req,{error:'Invalid request.'},400)}
 if(!body||typeof body!=='object')return json(req,{error:'Invalid request.'},400);
 const {date,slots,device,expected}=body;
 const requested=typeof body.nickname==='string'?body.nickname.trim():'';
 if(date!==dailyDate())return json(req,{error:'Only today’s daily challenge can be submitted.'},400);
 if(requested&&!/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$/.test(requested))return json(req,{error:'Use 2–20 letters, numbers, spaces, dots, underscores or hyphens.'},400);
 if(typeof device!=='string'||!/^[a-f0-9-]{36}$/.test(device))return json(req,{error:'Invalid browser identifier.'},400);
 let result;
 try{result=scoreLineup(date,slots)}catch{return json(req,{error:'Daily lineup could not be verified.'},400)}
 if(!result)return json(req,{error:'This lineup does not match today’s six schools and years.'},400);
 if(!expected||['wins','losses','rating'].some(k=>result[k]!==expected[k]))return json(req,{error:'Your game and the leaderboard use different scoring data. Refresh the game; your existing result remains saved.'},409);
 const deviceHash=createHash('sha256').update(device).digest('hex');
 // Stable anonymous alias derived from the hashed browser token, never the raw token.
 const nickname=requested||'CAC Fan #'+deviceHash.slice(0,10).toUpperCase();
 const entry={nickname,...result};
 try{
  const [status,stored]=await redis(['EVAL',WRITE_LUA,3,...keys(date),nickname.toLowerCase(),deviceHash,JSON.stringify(entry),result.wins*100+result.rating]);
  if(status==='nickname_taken')return json(req,{code:'nickname_taken',error:'That nickname is already on today’s leaderboard. Pick another.'},409);
  if(status!=='saved'&&status!=='existing')throw Error('Unexpected submission status');
  return json(req,{status,entry:JSON.parse(stored)},status==='saved'?201:200);
 }catch(e){console.error('Leaderboard submission failed',e.message);return json(req,{error:'Could not submit. Your result is saved; try again shortly.'},503)}
}
