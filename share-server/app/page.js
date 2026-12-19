import { GAME_URL } from '../lib/lineup.mjs';
export default function Home() {
  return <main style={{padding:40,maxWidth:720,margin:'auto'}}><h1>Cacinator</h1><p>Draft six players. Run the table.</p><a style={{color:'#f8d46b'}} href={GAME_URL}>Play Cacinator</a></main>;
}
