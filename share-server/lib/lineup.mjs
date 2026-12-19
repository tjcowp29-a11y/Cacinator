export const GAME_URL = 'https://tjcowp29-a11y.github.io/Cacinator/';
export const SLOT_NAMES = ['G','G','F','F','C','6th'];
export const COLORS = {Amherst:['#633399','#fff'],Bates:['#881c36','#fff'],Bowdoin:['#171717','#fff'],Colby:['#004b91','#fff'],'Conn. College':['#004b76','#fff'],Hamilton:['#0055a5','#fff'],Middlebury:['#123e68','#fff'],Trinity:['#004477','#ffcf40'],Tufts:['#417fa6','#fff'],Wesleyan:['#b51232','#fff'],Williams:['#542785','#ffd33d']};
const clean=(v,n)=>String(v??'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,n);
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rating=v=>Number.isInteger(v)&&v>=0&&v<=100?v:null;
export function decodeLineup(payload) {
  if(typeof payload!=='string'||!payload||payload.length>4096||!/^[A-Za-z0-9_-]+$/.test(payload))throw Error('Invalid lineup link');
  const d=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'));
  if(d.v!==1||!/^\d{1,2}[–-]\d{1,2}$/.test(d.record||'')||!Array.isArray(d.players)||d.players.length!==6)throw Error('Invalid lineup');
  const [wins,losses]=d.record.split(/[–-]/).map(Number);
  if(wins+losses>32)throw Error('Invalid record');
  const players=d.players.map((p,i)=>{
    if(!p||typeof p.name!=='string'||!p.name.trim()||!Object.hasOwn(COLORS,p.team)||!/^\d{4}[–-]\d{2}$/.test(p.season||''))throw Error('Invalid player');
    return {role:SLOT_NAMES[i],name:clean(p.name,70),team:p.team,season:p.season.replace('-','–'),ovr:rating(p.ovr),jersey:/^[A-Za-z0-9]{1,4}$/.test(p.jersey||'')?p.jersey:clean(p.name,70).split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase()};
  });
  return {v:1,record:d.record.replace('-','–'),ovr:rating(d.ovr),national:clean(d.national,85),conference:clean(d.conference,85),players};
}
export function titleFor(d){
 if(/^champion(s)?$/i.test(d.national)||/national champion/i.test(d.national))return 'NATIONAL CHAMPIONS';
 if(/^champion(s)?$/i.test(d.conference))return 'NESCAC CHAMPIONS';
 if(d.national==='Did not qualify')return 'MISSED THE NCAA TOURNAMENT';
 if(d.national==='Runner-up')return 'NATIONAL RUNNER-UP';
 return d.national.replace(/^Eliminated:\s*/i,'NCAA: ').toUpperCase()||'SEASON COMPLETE';
}
export function gameLink(payload){return GAME_URL+'#lineup='+payload;}
export function previewHTML(d,payload,origin){
 const title='Cacinator | '+d.record+' · '+titleFor(d),description=d.players.map(p=>p.name).join(' · ');
 const page=origin+'/s/'+payload,image=origin+'/api/card/'+payload,game=gameLink(payload);
 const e=escapeHtml;
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title>'+
 '<meta name="description" content="'+e(description)+'"><meta property="og:type" content="website"><meta property="og:site_name" content="Cacinator"><meta property="og:url" content="'+e(page)+'"><meta property="og:title" content="'+e(title)+'"><meta property="og:description" content="'+e(description)+'"><meta property="og:image" content="'+e(image)+'"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="'+e(title)+'">'+
 '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+e(title)+'"><meta name="twitter:description" content="'+e(description)+'"><meta name="twitter:image" content="'+e(image)+'"><meta name="twitter:image:alt" content="'+e(title)+'">'+
 '<style>body{background:#19241f;color:#fffaf0;font:16px/1.5 Arial,sans-serif;padding:24px}a{color:#f8d46b}img{width:min(100%,720px);height:auto;display:block;border-radius:12px;margin:20px 0}</style></head><body><main><h1>'+e(title)+'</h1><img width="1200" height="630" src="'+e(image)+'" alt="'+e(description)+'"><a id="open-lineup" href="'+e(game)+'">Open this lineup in Cacinator</a></main><script>location.replace(document.getElementById("open-lineup").href)</script></body></html>';
}
