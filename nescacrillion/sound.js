/* Six original, precisely synchronized fieldhouse effects follow the exact scoring timelines.
   Native playback is gesture-activated; decoded Web Audio is the fallback. */
(()=>{
'use strict';
const bank=window.NESCAC_AUDIO||{},player=document.createElement('audio');
player.preload='auto';player.playsInline=true;player.setAttribute('playsinline','');player.setAttribute('aria-label','Arcade sound check');
player.id='soundCheck';player.controls=true;player.hidden=true;document.querySelector('.heading')?.after(player);
let enabled=true,activated=false,ac=null,source=null,generation=0,playingTier=null;
const crowdPlayer=document.createElement('audio');crowdPlayer.preload='auto';crowdPlayer.playsInline=true;
let crowdActive=false,crowdSerial=0,crowdSource=null,crowdGain=null,crowdDeadline=0;
const buffers=new Map(),loading=new Map();
try{enabled=localStorage.getItem('nescacrillion-sound')!=='off'}catch{}
const url=n=>bank[n]?'data:audio/mpeg;base64,'+bank[n]:'audio/'+n+'.mp3';
function sync(){for(const b of document.querySelectorAll('.sound-toggle')){b.textContent=!enabled?'Sound off':activated?'Sound on':'Enable sound';b.setAttribute('aria-pressed',String(enabled&&activated))}}
function decode(n){if(buffers.has(n))return Promise.resolve(buffers.get(n));if(loading.has(n))return loading.get(n);if(!ac)return Promise.resolve(null);
 const raw=bank[n]?Promise.resolve(Uint8Array.from(atob(bank[n]),s=>s.charCodeAt(0)).buffer):fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer());
 const p=raw.then(a=>ac.decodeAudioData(a)).then(b=>{buffers.set(n,b);return b}).catch(()=>null);loading.set(n,p);return p;
}
function unlock(){if(!enabled)return;try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!ac&&AudioCtx){ac=new AudioCtx();for(const n of Object.keys(bank))decode(n)}if(ac?.state!=='running')ac?.resume().catch(()=>{});}catch{}}
function quietCrowd(){
 if(!crowdActive&&!crowdSource&&crowdPlayer.paused)return;crowdSerial++;crowdActive=false;crowdPlayer.pause();
 if(crowdSource){try{if(crowdGain&&ac?.state==='running'){crowdGain.gain.setTargetAtTime(0,ac.currentTime,.025);crowdSource.stop(ac.currentTime+.08)}else crowdSource.stop()}catch{}crowdSource=null;crowdGain=null}
}
function crowd(seconds){
 if(!enabled||seconds>=10||seconds<=0||playingTier!==null||document.hidden){quietCrowd();return}
 crowdDeadline=performance.now()+seconds*1000;if(crowdActive)return;crowdActive=true;const run=++crowdSerial;unlock();
 const valid=()=>run===crowdSerial&&crowdActive&&enabled&&!document.hidden;
 const offset=()=>Math.max(0,Math.min(9.95,10-(crowdDeadline-performance.now())/1000));
 const native=()=>{if(!valid())return;crowdPlayer.src=url('crowd-rise');crowdPlayer.volume=.72;crowdPlayer.onloadedmetadata=()=>{if(valid())crowdPlayer.currentTime=Math.min(offset(),Math.max(0,crowdPlayer.duration-.1))};crowdPlayer.play().catch(()=>{})};
 if(ac?.state==='running'){decode('crowd-rise').then(b=>{if(!valid())return;if(!b){native();return}try{const at=offset();if(at>=b.duration)return;crowdSource=ac.createBufferSource();crowdGain=ac.createGain();crowdGain.gain.value=.73;crowdSource.buffer=b;crowdSource.connect(crowdGain);crowdGain.connect(ac.destination);crowdSource.start(0,at)}catch{native()}})}else native()
}
function stop(){quietCrowd();generation++;playingTier=null;player.pause();if(source){try{source.stop()}catch{}source=null}}
function playClip(n,{test=false,tier=null,silent=false}={}){
 if(!enabled)return;stop();const id=generation;playingTier=tier;unlock();
 player.hidden=!test;player.volume=1;player.muted=silent;player.src=url(n);
 const fallback=async()=>{if(generation!==id||!enabled||silent)return;const b=await decode(n);if(generation!==id||!b||ac?.state!=='running')return;source=ac.createBufferSource();source.buffer=b;source.connect(ac.destination);source.onended=()=>{if(generation===id)playingTier=null};source.start();activated=true;sync()};
 try{const attempt=player.play();if(attempt)attempt.then(()=>{if(generation===id){activated=true;sync()}}).catch(()=>{if(generation!==id)return;if(bank[n]&&test){player.src='audio/'+n+'.mp3';player.play().catch(fallback)}else fallback()});}catch{fallback()}
}
function prime(){if(!enabled||activated)return;unlock();playClip('swish8',{silent:true})}
player.addEventListener('ended',()=>{playingTier=null});
player.addEventListener('playing',()=>{activated=true;sync()});
function play(tier,ms,reduced=false){playClip(reduced&&tier!==0?'reduced'+tier:'play'+tier,{tier})}
// A short soft arcade click confirms a qualifying entry before the existing
// synchronized fieldhouse clip plays. Separate oscillator never interrupts it.
function confirm(){if(!enabled)return;unlock();if(ac?.state!=='running')return;
 try{const at=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(570,at);o.frequency.exponentialRampToValueAtTime(910,at+.065);g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.12,at+.012);g.gain.exponentialRampToValueAtTime(.001,at+.105);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+.112)}catch{}
}
function tick(){} // Visual shot clock only; no repetitive ticking.
document.addEventListener('click',e=>{if(!e.isTrusted||e.target.closest('.sound-toggle,.sound-test,#soundCheck'))return;if(enabled&&!activated)prime()},{capture:true});
document.addEventListener('keydown',e=>{if(e.isTrusted&&enabled&&!activated)prime()},{capture:true});
for(const b of document.querySelectorAll('.sound-toggle'))b.addEventListener('click',()=>{
 if(!enabled||!activated){enabled=true;unlock();playClip('swish8')}else{enabled=false;stop();player.hidden=true}
 try{localStorage.setItem('nescacrillion-sound',enabled?'on':'off')}catch{}sync()
});
for(const b of document.querySelectorAll('.sound-test'))b.addEventListener('click',()=>{enabled=true;try{localStorage.setItem('nescacrillion-sound','on')}catch{}unlock();playClip('sound-check',{test:true});sync()});
sync();window.NescacrillionSound={play,stop,unlock,confirm,crowd,quietCrowd,advance(){},tick};
})();
