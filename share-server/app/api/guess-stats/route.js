import {createHash} from 'node:crypto';
import {BUCKETS,easternDate,validDate,scoreSubmission,summarize,puzzleRevision} from '../../../lib/guess-stats-engine.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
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
 if(!url||!token)throw Error('Stats storage not configured');
 const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Stats storage request failed');
 const payload=await response.json();if(payload.error)throw Error('Stats database command failed');
 return payload.result;
}
function keys(date){const revision=puzzleRevision(date),prefix='cacinator:guess-stats:v1:{'+date+'}'+(revision===1?'':':r'+revision);return [prefix+':counts',prefix+':devices']}
// Atomically claim one bucket per browser per day, increment only once, and read a consistent distribution.
const WRITE_LUA="local old=redis.call('HGET',KEYS[2],ARGV[1]); local bucket=old or ARGV[2]; if not old then redis.call('HSET',KEYS[2],ARGV[1],bucket); redis.call('HINCRBY',KEYS[1],bucket,1); end; local counts=redis.call('HMGET',KEYS[1],'1','2','3','4','5','6','7','8','X'); return {bucket,counts}";
export async function GET(req){
 const date=new URL(req.url).searchParams.get('date')||easternDate();
 if(!validDate(date))return json(req,{error:'Invalid puzzle date.'},400);
 if(!configured())return json(req,{error:'Daily stats are not connected yet.'},503);
 try{
  const counts=await redis(['HMGET',keys(date)[0],...BUCKETS]);
  if(!Array.isArray(counts)||counts.length!==BUCKETS.length)throw Error('Unexpected stats data');
  return json(req,{date,revision:puzzleRevision(date),...summarize(counts)});
 }catch(e){console.error('Guess stats read failed',e.message);return json(req,{error:'Daily stats unavailable. Try again shortly.'},503)}
}
export async function POST(req){
 const origin=req.headers.get('origin');if(origin&&!origins.has(origin))return json(req,{error:'Origin not allowed.'},403);
 if(!configured())return json(req,{error:'Daily stats are not connected yet.'},503);
 let body;try{
  if(Number(req.headers.get('content-length')||0)>4096)return json(req,{error:'Request too large.'},413);
  const raw=await req.text();if(raw.length>4096)return json(req,{error:'Request too large.'},413);
  body=JSON.parse(raw);
 }catch{return json(req,{error:'Invalid request.'},400)}
 if(!body||typeof body!=='object')return json(req,{error:'Invalid request.'},400);
 const {date,device,guesses,revision=1}=body;
 if(date!==easternDate())return json(req,{error:'Only today’s completed puzzle can be counted.'},400);
 if(revision!==puzzleRevision(date))return json(req,{error:'This puzzle was refreshed. Reload to play the new version.'},409);
 if(typeof device!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(device))return json(req,{error:'Invalid browser identifier.'},400);
 let bucket;try{bucket=scoreSubmission(date,guesses)}catch{return json(req,{error:'Puzzle result could not be verified.'},409)}
 if(!bucket)return json(req,{error:'Complete today’s puzzle before submitting a result.'},400);
 // Separate namespace from the draft leaderboard; no names, raw tokens or guess lists are retained.
 const deviceHash=createHash('sha256').update('cac-guess-stats-v1|'+device).digest('hex');
 try{
  const [stored,counts]=await redis(['EVAL',WRITE_LUA,2,...keys(date),deviceHash,bucket]);
  if(!BUCKETS.includes(stored)||!Array.isArray(counts)||counts.length!==BUCKETS.length)throw Error('Unexpected stats data');
  const result=summarize(counts,stored);if(!result.personal)throw Error('Missing submitted result');
  return json(req,{date,revision:puzzleRevision(date),...result});
 }catch(e){console.error('Guess stats submission failed',e.message);return json(req,{error:'Daily stats unavailable. Your puzzle result is saved.'},503)}
}
