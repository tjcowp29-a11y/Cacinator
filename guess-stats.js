/* Completed daily results contribute anonymously to a shared aggregate. */
(()=>{
 'use strict';
 const API='https://cacinator.vercel.app/api/guess-stats',DEVICE_KEY='cac-guess-stats-device-v1';
 const $=id=>document.getElementById(id);
 const panel=$('guessCommunity'),status=$('guessCommunityStatus'),data=$('guessCommunityData'),refresh=$('guessCommunityRefresh');
 let current=null,sequence=0,latch=null,active=null;
 const validDevice=id=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id||'');
 function device(){
  let id=localStorage.getItem(DEVICE_KEY);
  if(!validDevice(id)){
   id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
   localStorage.setItem(DEVICE_KEY,id);
   if(localStorage.getItem(DEVICE_KEY)!==id)throw Error('Enable browser storage to include your score.');
  }
  return id;
 }
 function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 function validSummary(s){
  return s&&s.date===current?.date&&(s.revision??1)===(current?.revision??1)&&Number.isInteger(s.total)&&s.total>=1&&Array.isArray(s.distribution)&&s.distribution.length===9&&s.personal&&typeof s.personal.guesses==='string'&&s.distribution.every((x,i)=>x.guesses===(i===8?'X':String(i+1))&&Number.isInteger(x.count)&&x.count>=0&&Number.isInteger(x.percent)&&x.percent>=0&&x.percent<=100);
 }
 function display(s){
  const p=s.personal;
  $('guessCommunitySolve').textContent=s.solveRate===null?'—':s.solveRate+'%';
  $('guessCommunityAverage').textContent=s.averageGuesses===null?'—':s.averageGuesses.toFixed(1);
  let message;
  if(!p.otherPlayers)message='First result counted today. Check back as more people finish.';
  else if(p.guesses==='X')message='You missed today’s player. See how the CAC did below.';
  else if(p.betterThan===0&&p.tied===p.otherPlayers)message='Everyone who has finished so far is tied with you.';
  else message='You did better than '+p.betterThan+'% of other players who finished today.';
  $('guessCommunityPercentile').textContent=message;
  const max=Math.max(1,...s.distribution.map(x=>x.count));
  const list=$('guessCommunityDistribution');
  list.replaceChildren(...s.distribution.map(bucket=>{
   const mine=bucket.guesses===p.guesses,row=node('li',mine?'is-yours':'');
   const label=node('span','guess-dist-label',bucket.guesses),track=node('span','guess-dist-track'),bar=node('span','guess-dist-bar');
   bar.style.width=(100*bucket.count/max)+'%';track.setAttribute('aria-hidden','true');track.append(bar);
   const count=node('span','guess-dist-count',bucket.percent+'%'+(mine?' · You':''));
   row.setAttribute('aria-label',(bucket.guesses==='X'?'Unsolved':bucket.guesses+' guesses')+': '+bucket.percent+' percent'+(mine?', your submitted result':''));
   row.append(label,track,count);return row;
  }));
  status.textContent='';data.hidden=false;
 }
 async function load(){
  if(!current?.done)return;
  const key=current.date+'|'+current.revision+'|'+current.guesses.join('|'),id=++sequence,payload={date:current.date,revision:current.revision,guesses:[...current.guesses]};
  // Abort an obsolete request on date rollover or if the user starts a new puzzle.
  active?.abort();active=new AbortController();const controller=active;
  const timer=setTimeout(()=>controller.abort(),10000);
  panel.hidden=false;refresh.disabled=true;status.textContent=data.hidden?'Counting your result…':'Updating daily stats…';
  try{
   payload.device=device();
   const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal,cache:'no-store'});
   if(!response.ok)throw Error('Could not count your result.');
   const summary=await response.json();if(id!==sequence)return;
   if(!validSummary(summary))throw Error('Unexpected stats response.');
   display(summary);latch=key;
  }catch(e){if(id===sequence){status.textContent='Daily stats are unavailable right now. Your puzzle result is still saved. Tap Refresh to retry.';latch=key}}
  finally{clearTimeout(timer);if(id===sequence){refresh.disabled=false;active=null}}
 }
 function update(result){
  const previous=current?.date,previousRevision=current?.revision;current=result;
  if(!result.done){
   ++sequence;active?.abort();active=null;latch=null;panel.hidden=true;data.hidden=true;refresh.disabled=false;return;
  }
  panel.hidden=false;
  if(previous!==result.date||previousRevision!==result.revision){++sequence;active?.abort();active=null;data.hidden=true;latch=null}
  const key=result.date+'|'+result.revision+'|'+result.guesses.join('|');
  if(latch!==key&&!active)load();
 }
 refresh.addEventListener('click',()=>{if(current?.done)load()});
 window.cacGuessStats={update};
})();
