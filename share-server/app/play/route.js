import { GAME_URL, escapeHtml } from '../../lib/lineup.mjs';
export const runtime='nodejs';
const URL='https://cacinator.vercel.app/play';
const IMAGE='https://cacinator.vercel.app/cacinator-preview.png';
const TITLE='Cacinator | 32–0 NESCAC Challenge';
const DESCRIPTION='Draft six NESCAC basketball players. Run the table. Can you go 32–0?';
export function GET(){
 const title=escapeHtml(TITLE),description=escapeHtml(DESCRIPTION),game=escapeHtml(GAME_URL);
 // Return a real HTML page (not an HTTP redirect) so social crawlers can read card metadata.
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+title+'</title><meta name="description" content="'+description+'"><link rel="canonical" href="'+URL+'">'+
 '<meta property="og:type" content="website"><meta property="og:site_name" content="Cacinator"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+URL+'">'+
 '<meta property="og:image" content="'+IMAGE+'"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Cacinator 32–0 scoreboard on a parquet basketball court">'+
 '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+title+'"><meta name="twitter:description" content="'+description+'"><meta name="twitter:image" content="'+IMAGE+'"><meta name="twitter:image:alt" content="Cacinator 32–0 scoreboard on a parquet basketball court">'+
 '<style>body{margin:0;background:#19241f;color:#fffaf0;font:700 16px Arial,sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px;box-sizing:border-box}main{text-align:center;width:min(100%,720px)}img{width:100%;max-width:720px;border-radius:16px}a{display:inline-block;margin-top:18px;background:#f2cb76;color:#19241f;padding:14px 24px;border-radius:10px;text-decoration:none}</style></head><body><main><img src="/cacinator-preview.png" alt="Cacinator — Draft six players. Run the table."><br><a href="'+game+'">Play Cacinator</a></main><script>window.location.replace('+JSON.stringify(GAME_URL)+');</script></body></html>';
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300, s-maxage=3600'}});
}
