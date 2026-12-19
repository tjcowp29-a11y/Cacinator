import {decodeLineup,previewHTML} from '../../../lib/lineup.mjs';
export const runtime = 'nodejs';
export async function GET(request,{params}){
 try{
  const {payload}=await params;
  const d=decodeLineup(payload);
  const origin=new URL(request.url).origin;
  return new Response(previewHTML(d,payload,origin),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, s-maxage=86400, stale-while-revalidate=604800','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Invalid Cacinator lineup link',{status:400,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
}
