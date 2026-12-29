import {createHash} from 'node:crypto';
import {answers,schedule,version} from '../../../lib/nescacrillion-bank.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const origins=new Set(['https://tjcowp29-a11y.github.io','https://cacinator.vercel.app','https://cacinator.com','https://www.cacinator.com']);
function headers(req){
 const origin=req.headers.get('origin');
 return {'Access-Control-Allow-Origin':origins.has(origin)?origin:'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin'};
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

function easternDay(){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const fields=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return [fields.year,fields.month,fields.day].join('-');
}
function score(day,results){
 const ids=schedule[day];
 if(ids?.length!==7||!Array.isArray(results)||results.length!==7)return null;
 let total=0;
 for(const [i,id] of ids.entries()){
  const row=results[i];
  if(row?.question!==id)return null;
  if(row.name===null)continue;
  if(typeof row.name!=='string'||!Object.hasOwn(answers[id],row.name))return null;
  const points=answers[id][row.name];
  if(![10,30,60,85,100].includes(points))return null;
  total+=points;
 }
 return total;
}
// First score wins. Read the same snapshot for the field and all strictly lower scores.
const record=`
 redis.call('ZADD',KEYS[1],'NX',ARGV[1],ARGV[2])
 local saved=redis.call('ZSCORE',KEYS[1],ARGV[2])
 local lower=redis.call('ZCOUNT',KEYS[1],'-inf','('..saved)
 local others=redis.call('ZCARD',KEYS[1])-1
 return {tonumber(saved),lower,others}
`;
export async function POST(req){
 // NESCACrillion only: do not record official scores while the public game is paused.
 const publicLaunchEnabled=false;
 if(!publicLaunchEnabled)return json(req,{status:'paused'},503);
 const origin=req.headers.get('origin');
 if(origin&&!origins.has(origin))return json(req,{status:'forbidden'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json(req,{status:'invalid'},415);
 let body;
 try{
  if(Number(req.headers.get('content-length'))>8192)throw Error();
  const raw=await req.text();
  if(raw.length>8192)throw Error();
  body=JSON.parse(raw);
 }catch{return json(req,{status:'invalid'},400)}
 const day=easternDay();
 if(body?.day!==day||body.tierVersion!==version||body.practice!==false)return json(req,{status:'not-current'},400);
 if(typeof body.browserId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.browserId))return json(req,{status:'invalid'},400);
 const points=score(day,body.results);
 if(points===null)return json(req,{status:'invalid'},400);
 if(!configured())return json(req,{status:'unavailable'},503);
 const key='cacinator:nescacrillion:v'+version+':'+day;
 const player=createHash('sha256').update(key+':'+body.browserId.toLowerCase()).digest('hex');
 try{
  const [saved,lower,others]=await redis(['EVAL',record,1,key,points,player]);
  if(![saved,lower,others].every(Number.isSafeInteger)||lower<0||lower>others)throw Error('Unexpected counts');
  if(saved!==points)return json(req,{status:'already-recorded',percentile:null});
  return json(req,{status:'recorded',percentile:others?Math.floor(100*lower/others):null});
 }catch{return json(req,{status:'unavailable'},503)}
}
