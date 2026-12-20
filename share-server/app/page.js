import { GAME_URL } from '../lib/lineup.mjs';
const url='https://cacinator.vercel.app/';
const image='https://cacinator.vercel.app/cacinator-preview.png';
const title='Cacinator | 32–0 NESCAC Challenge';
const description='Draft six NESCAC basketball players. Run the table. Can you go 32–0?';
export const metadata={
 title,description,
 alternates:{canonical:url},
 openGraph:{type:'website',siteName:'Cacinator',url,title,description,images:[{url:image,width:1200,height:630,alt:'Cacinator 32–0 scoreboard on a parquet basketball court'}]},
 twitter:{card:'summary_large_image',title,description,images:[{url:image,alt:'Cacinator 32–0 scoreboard on a parquet basketball court'}]}
};
export default function Home() {
 return <main style={{padding:'24px 16px',maxWidth:850,margin:'auto',textAlign:'center'}}><img src="/cacinator-preview.png" alt="Cacinator — Draft six players. Run the table." width={1200} height={630} style={{width:'100%',height:'auto',borderRadius:16}}/><a style={{display:'inline-block',marginTop:20,padding:'15px 28px',borderRadius:12,background:'#e9c478',color:'#19241f',fontWeight:900,textDecoration:'none'}} href={GAME_URL}>Play Cacinator</a></main>;
}
