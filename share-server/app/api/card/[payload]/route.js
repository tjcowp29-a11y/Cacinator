import {ImageResponse} from 'next/og';
import {COLORS,decodeLineup,escapeHtml,titleFor} from '../../../../lib/lineup.mjs';
export const runtime='nodejs';
const WIDTH=1200,HEIGHT=630;
function svgURI(svg){return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')}
const parquet=svgURI('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><pattern id="p" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="#d9b37e"/><path d="M0 0H60V60H0ZM60 60H120V120H60Z" fill="#e5c493"/><path d="M0 12H60M0 24H60M0 36H60M0 48H60M60 72H120M60 84H120M60 96H120M60 108H120M72 0V60M84 0V60M96 0V60M108 0V60M12 60V120M24 60V120M36 60V120M48 60V120" stroke="#b28c62" stroke-width="1.5" opacity=".6"/><path d="M60 0V120M0 60H120M0 0H120V120H0Z" stroke="#a67e52" fill="none" opacity=".5"/></pattern></defs><rect width="1200" height="630" fill="url(#p)"/><rect x="12" y="12" width="1176" height="606" rx="22" fill="none" stroke="#fff5db" stroke-width="3" opacity=".7"/></svg>');
function Jersey({player}){
 const [base,trim]=COLORS[player.team];
 const jersey=svgURI('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="174" viewBox="0 0 48 58"><path d="M12 3L18 6Q24 17 30 6L36 3L39 17L45 24L43 54H5L3 24L9 17Z" fill="'+base+'" stroke="'+trim+'" stroke-width="2.2"/><path d="M8 25L10 51M40 25L38 51M18 6Q24 19 30 6M7 50H41" stroke="'+trim+'" stroke-width="1.8" fill="none"/></svg>');
 return <div style={{display:'flex',position:'relative',width:128,height:150,alignItems:'center',justifyContent:'center'}}>
  {/* @next/next/no-img-element -- embedded PNG rendering uses data images */}
  <img src={jersey} width={128} height={150} style={{position:'absolute',top:0,left:0}}/>
  <span style={{display:'flex',position:'absolute',top:52,color:trim,fontSize:43,fontWeight:900,letterSpacing:-2}}>{player.jersey}</span>
 </div>;
}
function Pick({player}){
 const [base]=COLORS[player.team];
 const fullName=player.name.length>25?player.name.slice(0,23)+'…':player.name;
 return <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',width:177,height:298,backgroundColor:'#fffaf0',border:'1px solid #b99868',borderTop:'6px solid '+base,borderRadius:15,padding:'8px 7px',gap:3}}>
  <div style={{display:'flex',fontSize:20,color:'#68583f',fontWeight:800}}>{player.role}</div>
  <Jersey player={player}/>
  <div style={{display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',fontSize:fullName.length>19?19:23,lineHeight:1.1,fontWeight:900,color:'#19241f',height:50,width:'100%',overflow:'hidden'}}>{fullName}</div>
  <div style={{display:'flex',fontSize:15,fontWeight:700,color:'#68583f'}}>{player.team.length>14?'Conn. College':player.team} ’{player.season.slice(-2)}</div>
  <div style={{display:'flex',alignItems:'baseline',gap:4,fontSize:32,lineHeight:1.1,fontWeight:900,color:'#19241f'}}>{player.ovr??'—'} <span style={{fontSize:14,color:'#68583f'}}>OVR</span></div>
 </div>;
}
export async function GET(request,{params}){
 try{
  const {payload}=await params,d=decodeLineup(payload),title=titleFor(d);
  return new ImageResponse(
   <div style={{display:'flex',flexDirection:'column',position:'relative',width:'100%',height:'100%',padding:'24px 28px',backgroundColor:'#d9b37e',fontFamily:'sans-serif',color:'#19241f'}}>
    <img src={parquet} width={WIDTH} height={HEIGHT} style={{position:'absolute',top:0,left:0}}/>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',height:44,padding:'0 5px',fontSize:26,fontWeight:900}}>CACINATOR<span style={{fontSize:16,fontWeight:800}}>NESCAC BASKETBALL</span></div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',height:178,backgroundColor:'#19241f',color:'#fffaf0',border:'3px solid #ac8745',borderRadius:20,padding:'14px 34px',marginTop:8}}>
      <div style={{display:'flex',fontSize:126,fontWeight:900,letterSpacing:-8,color:'#f8d46b',lineHeight:1}}>{d.record}</div>
      <div style={{display:'flex',flexDirection:'column',justifyContent:'center',width:530,gap:9}}>
        <div style={{display:'flex',fontSize:title.length>25?30:39,lineHeight:1.05,fontWeight:900,color:'#f8d46b'}}>{title}</div>
        <div style={{display:'flex',fontSize:24,fontWeight:800}}>Team OVR {d.ovr??'—'}</div>
        <div style={{display:'flex',fontSize:18,color:'#e8dcc0'}}>NESCAC: {d.conference||'—'} · NCAA: {d.national||'—'}</div>
      </div>
    </div>
    <div style={{display:'flex',justifyContent:'space-between',width:'100%',marginTop:15}}>{d.players.map((player,i)=><Pick key={i} player={player}/>)}</div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',fontSize:20,fontWeight:800,marginTop:12,padding:'0 4px'}}><span>Draft six players. Run the table.</span><span>CACINATOR • 32–0</span></div>
   </div>,
   {width:WIDTH,height:HEIGHT,headers:{'Cache-Control':'public, s-maxage=86400, stale-while-revalidate=604800'}}
  );
 }catch{return new Response('Invalid Cacinator lineup link',{status:400,headers:{'Content-Type':'text/plain'}});}
}
