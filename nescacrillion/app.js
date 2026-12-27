(()=>{'use strict';
const D=window.RILLION_DATA,B=window.RILLION_BANK,W=window.RILLION_WEEK,DAILY=window.NescacrillionDaily,COURT=window.NescacrillionCourt,$=id=>document.getElementById(id),PREFIX='nescacrillion-daily-v1:',SECONDS=25,PREVIEW_MS=3000;
const CURRENT_TIER_VERSION=DAILY.CURRENT_TIER_VERSION;
const BANK=[...D.questions,...B.questions,...W.questions],BY_ID=new Map(BANK.map(q=>[q.id,q]));
let Q=[],maps=[],schoolMaps=[],lastCue='',rankingBusy=false,rankingLast=0,rankingActive=null,rankPercentile=null;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const uniqueMap=list=>{const m=new Map();for(const [a,b] of list){const k=norm(a);if(!k)continue;if(!m.has(k))m.set(k,new Set());m.get(k).add(b)}return m},getUnique=(m,k)=>{const x=m.get(k);return x?.size===1?[...x][0]:null};
const knownPlayers=[...new Map([...D.players,...B.rosterPlayers,...W.rosterPlayers].map(p=>[norm(p.name),p])).values()];
const players=uniqueMap(knownPlayers.flatMap(p=>[p.name,...(p.aliases||[])].map(a=>[a,p.name])).concat(Object.entries(D.aliases||{})));
const surnames=uniqueMap(knownPlayers.map(p=>[p.name.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/i,'').split(/\s+/).at(-1),p.name]));
const scoringPoints=(a,version)=>version===3?a?.points:version===2?(a?.v2Points??a?.points):(a?.previousPoints??a?.points);
function selectDay(day){Q=DAILY.questionIds(day).map(id=>BY_ID.get(id)).map(q=>state.tierVersion>=2?{...q,answers:q.answers.filter(a=>!a.legacyOnly).map(a=>({...a,points:scoringPoints(a,state.tierVersion)}))}:{...q,prompt:q.previousPrompt??q.prompt,detail:q.previousDetail??q.detail,answers:q.answers.map(a=>({...a,points:scoringPoints(a,state.tierVersion),rank:a.previousRank??a.rank}))});maps=Q.map(q=>uniqueMap(q.answers.flatMap(a=>[a.name,...(a.aliases||[])].map(s=>[s,a.name]))));schoolMaps=Q.map(q=>['school','team'].includes(q.kind)?window.NescacrillionSchools.index(q.answers):null)}
const qualified=(i,name)=>Q[i].answers.find(a=>a.name===name)||null;
// Damerau-Levenshtein permits nearby spelling mistakes and transposed letters.
// Exact matches (including a known non-qualifier) always take priority.
function editDistance(a,b){if(Math.abs(a.length-b.length)>3)return 99;const matrix=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)matrix[i][0]=i;for(let j=0;j<=b.length;j++)matrix[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){matrix[i][j]=Math.min(matrix[i-1][j]+1,matrix[i][j-1]+1,matrix[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])matrix[i][j]=Math.min(matrix[i][j],matrix[i-2][j-2]+1)}return matrix[a.length][b.length]}
function fuzzy(k,...collections){if(k.length<4)return null;const candidates=new Map();const limit=k.length<=6?1:k.length<=12?2:3;for(const map of collections)for(const [alias,names] of map){if(Math.abs(k.length-alias.length)>limit||alias.length<4)continue;const distance=editDistance(k,alias);if(distance>limit||distance/Math.max(k.length,alias.length)>.25)continue;for(const name of names){const key=norm(name),prev=candidates.get(key);if(!prev||distance<prev.distance)candidates.set(key,{name,distance})}}const sorted=[...candidates.values()].sort((a,b)=>a.distance-b.distance);return sorted.length&&(!sorted[1]||sorted[0].distance<sorted[1].distance)?sorted[0].name:null}
const initialNames=uniqueMap(knownPlayers.flatMap(p=>{const parts=p.name.trim().split(/\s+/);if(parts.length<2)return[];return [[parts[0][0]+parts.at(-1),p.name],[parts[0]+parts.at(-1)[0],p.name]]}));
function resolve(i,raw){const k=norm(raw),q=Q[i];if(!k)return{error:'Enter an answer first.'};let name=getUnique(maps[i],k);if(!name&&schoolMaps[i]){const loose=window.NescacrillionSchools.find(schoolMaps[i],raw);if(loose.ambiguous)return{error:'More than one school matches. Add a distinguishing word.'};name=loose.name||null}
if(!name&&q.kind==='player'){
name=getUnique(players,k)||getUnique(surnames,k)||getUnique(initialNames,k);
if(!name&&(surnames.get(k)?.size>1||initialNames.get(k)?.size>1||players.get(k)?.size>1))return{error:'More than one player matches. Enter the full name.'};
}
if(!name){if(maps[i].get(k)?.size>1)return{error:'More than one answer matches. Be more specific.'};name=q.kind==='player'?fuzzy(k,maps[i],players,surnames,initialNames):schoolMaps[i]?fuzzy(window.NescacrillionSchools.base(raw),schoolMaps[i],maps[i]):fuzzy(k,maps[i]);}
if(name){const a=qualified(i,name)||q.answers.find(x=>norm(x.name)===norm(name));return a?{answer:a,corrected:norm(a.name)!==k}:{error:q.kind==='player'?'That player does not qualify. Keep guessing.':'That answer does not qualify. Keep guessing.'}}
return{error:q.kind==='player'?'No match. Try a fuller name or another player.':'Not a qualifying answer. Keep guessing.'}}
const fresh=(day=DAILY.dayKey())=>({pack:'daily-v1',tierVersion:CURRENT_TIER_VERSION,day,started:false,index:0,deadline:null,readyAt:null,draft:'',results:[],done:false});
function load(day){try{const s=JSON.parse(localStorage.getItem(PREFIX+day));if(s?.pack==='daily-v1'&&s.tierVersion===CURRENT_TIER_VERSION&&s.day===day&&Number.isInteger(s.index)&&s.index>=0&&s.index<7&&Array.isArray(s.results)&&s.results.length<=7){const qs=DAILY.questionIds(day).map(id=>BY_ID.get(id));if(s.results.every((r,i)=>r.question===qs[i].id&&(r.name===null?r.points===0:scoringPoints(qs[i].answers.find(a=>a.name===r.name&&(!(s.tierVersion>=2)||!a.legacyOnly)),s.tierVersion)===r.points))&&(s.done?s.results.length===7:s.results.length===s.index||s.results.length===s.index+1)&&(!s.started||s.done||s.results.length>s.index||Number.isFinite(s.deadline)))return s}}catch{}return fresh(day)}
let state=load(DAILY.dayKey()),timer=null,feedback='',attempts=0,nextReset=DAILY.nextMidnight();selectDay(state.day);
const show=(id,flag)=>{$(id).hidden=!flag},total=()=>state.results.reduce((s,r)=>s+r.points,0),save=()=>{try{localStorage.setItem(PREFIX+state.day,JSON.stringify(state))}catch{}};
const node=(tag,cls,t)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(t!==undefined)el.textContent=t;return el};
function rareBrief(a){const v=String(a?.evidence||'').trim();if(v.length<=155)return v;const cut=v.slice(0,151).lastIndexOf(' ');return v.slice(0,cut>110?cut:151)+'…'}
// Announce events at possession boundaries, not on every clock tick or animation frame.
const announce=text=>{const el=$('gameStatus');if(el.textContent!==text)el.textContent=text};
const focusWithoutScroll=id=>$(id).focus({preventScroll:true});
const motionBehavior=()=>COURT.reducedMotion()?'auto':'smooth';
function safeResultFocus(){const active=document.activeElement;if(!active||active===document.body||active.closest?.('[hidden]'))focusWithoutScroll('resultName')}
const tierLabel=Object.fromEntries(Object.entries(window.NescacrillionCourt.plays).map(([tier,play])=>[tier,play.title.toUpperCase()]));
function scoreBoard(){$('score').classList.remove('score-hit');delete $('score').dataset.tier;$('scoreLabel').textContent='TOTAL SCORE';$('score').textContent=String(total()).padStart(3,'0');$('score').setAttribute('aria-label','Total score: '+total()+' points');$('number').textContent='POSSESSION '+(state.index+1)+' / '+Q.length;$('progress').replaceChildren(...Q.map((q,i)=>{const r=state.results[i];const el=node('div','step '+(r?r.points===0?'zero':r.points===10?'low':r.points>=85?'high':'good':i===state.index?'current':''));el.append(node('span','',String(i+1)),node('b','',r?String(r.points):i===state.index?'•':'–'));if(r)el.dataset.tier=r.points;el.setAttribute('role','listitem');el.setAttribute('aria-label','Possession '+(i+1)+(r?': '+r.points+' points':i===state.index?': current':': upcoming'));if(!r&&i===state.index)el.setAttribute('aria-current','step');return el}))}
function clock(n){const seconds=Math.max(0,Math.min(SECONDS,n));const shown=Math.ceil(seconds);$('clock').textContent=String(shown).padStart(2,'0');$('clock').setAttribute('aria-label',shown+' seconds remaining');$('clockFill').style.width=(seconds/SECONDS*100)+'%';$('clock').parentElement.classList.toggle('urgent',seconds<=5);$('clock').parentElement.classList.toggle('countdown',seconds<=10&&seconds>5)}
function inPreview(){return Number.isFinite(state.readyAt)&&Date.now()<state.readyAt}
function questionLayout(preview,animate=false){
 const q=$('question'),floor=document.querySelector('.floor'),box=q.querySelector?.('.prompt-box'),can=$('court');
 const from=animate&&box?.getBoundingClientRect?box.getBoundingClientRect():null;
 q.classList.toggle('reading',preview);q.classList.toggle('docked',!preview);floor.classList.toggle('answering',!preview);
 if(from&&box.animate&&!COURT.reducedMotion()){const to=box.getBoundingClientRect();box.animate([{transform:'translateY('+(from.top-to.top)+'px) scale(1.08)',opacity:.64},{transform:'translateY(0) scale(1)',opacity:1}],{duration:360,easing:'cubic-bezier(.18,.75,.26,1)'});can.animate?.([{opacity:.35,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],{duration:420,easing:'ease-out'})}
}
function clearQuestionLayout(){const q=$('question');q.classList.remove('docked','reading');document.querySelector('.floor').classList.remove('answering')}

function tick(){if(Q.length!==7||state.done||!state.started||state.results[state.index])return;
const preview=inPreview(),wasPreview=!$('previewBench').hidden;
show('previewBench',preview);show('answerForm',!preview);$('clockLabel').textContent=preview?'GET READY':'SHOT CLOCK';questionLayout(preview,wasPreview&&!preview);
if(preview){const n=Math.max(1,Math.ceil((state.readyAt-Date.now())/1000));$('previewCount').textContent=n;if(lastCue!=='p'+n)lastCue='p'+n;clock(SECONDS);return}
const remaining=(state.deadline-Date.now())/1000;clock(remaining);if(remaining<=0){expire();return}
COURT.anticipate(remaining);
if(remaining<10&&!document.hidden)window.NescacrillionSound?.crowd(remaining);
else window.NescacrillionSound?.quietCrowd();
const sec=Math.ceil(remaining);if(sec<=3&&lastCue!=='c'+sec)lastCue='c'+sec;if(wasPreview&&!document.hidden){announce('Shot clock started. 25 seconds.');if(!matchMedia('(pointer: coarse)').matches&&!$('rules').open)focusWithoutScroll('answer')}if(sec<=10&&sec>0&&lastCue!=='announce'+sec&&(sec===10||sec===5)){lastCue='announce'+sec;announce(sec+' seconds remaining.')}}
function expire(){const raw=$('answer').value.trim();const attempt=raw?resolve(state.index,raw):null;if(attempt?.answer)lock(attempt.answer,'auto');else lock(null,'timeout')}
function stop(){if(timer)clearInterval(timer);timer=null;COURT.quietCrowd?.();window.NescacrillionSound?.quietCrowd?.()}
function lock(answer,reason='correct'){if(state.done||state.results[state.index]||inPreview())return;stop();$('answer').blur();const q=Q[state.index];state.results.push({question:q.id,name:answer?.name??null,points:answer?.points??0,rank:answer?.rank??null,remaining:Math.max(0,(state.deadline-Date.now())/1000),reason});state.deadline=null;state.readyAt=null;state.draft='';save();if(answer)window.NescacrillionSound?.confirm?.();render(true)}
function begin(){if(syncDay()||Q.length!==7)return;state.started=true;state.draft='';state.readyAt=Date.now()+PREVIEW_MS;state.deadline=state.readyAt+SECONDS*1000;feedback='';attempts=0;lastCue='';save();render(false);focusWithoutScroll('prompt')}
function updateFeedback(message,error){$('feedback').textContent=message;$('feedback').classList.toggle('error',error)}
function render(animate=false){stop();const scheduled=Q.length===7;show('game',scheduled&&!state.done);show('finish',scheduled&&state.done);show('unavailable',!scheduled);if(!scheduled){COURT.idle();if(state.day<DAILY.scheduledDays()[0]){$('unavailable').querySelector('h2').textContent='Tipoff December 27';$('unavailable').querySelector('p').textContent='The first seven questions unlock at midnight Eastern.';}$('missingDate').textContent=DAILY.displayDay(state.day);return}scoreBoard();if(state.done){renderFinish();return}
const q=Q[state.index],r=state.results[state.index];
show('intro',!state.started);show('introBench',!state.started);show('question',state.started&&(!r||animate));show('previewBench',state.started&&!r&&inPreview());show('answerForm',state.started&&!r&&!inPreview());$('clockLabel').textContent=state.started&&!r&&inPreview()?'GET READY':'SHOT CLOCK';show('callout',!!r&&!animate);show('result',!!r&&!animate);show('shotBench',!!r&&animate);document.querySelector('.floor').classList.toggle('resolved',!!r);
if(!state.started){delete $('game').dataset.tier;clearQuestionLayout();COURT.idle();clock(25);$('roundLabel').textContent='DAILY GAME · '+DAILY.displayDay(state.day);return}
if(!r){$('court').setAttribute('aria-label','Illustrated basketball fieldhouse. Current question is displayed above the court.');delete $('game').dataset.tier;$('game').classList.remove('cinematic');questionLayout(inPreview());COURT.idle();$('category').textContent=q.label;$('prompt').textContent=q.prompt;$('detail').textContent=q.detail;$('answer').value=state.draft||'';updateFeedback('Keep guessing until you find a qualifying answer.',false);tick();if(!state.results[state.index])timer=setInterval(tick,100);return}
clock(r.remaining||0);$('clockLabel').textContent=r.remaining>0?'CLOCK STOPPED':'SHOT CLOCK';$('clock').setAttribute('aria-label',r.remaining>0?'Clock stopped with '+Math.ceil(r.remaining)+' seconds remaining':'Shot clock expired');const a=qualified(state.index,r.name);$('callout').classList.toggle('low',r.points<=10);$('callout').dataset.tier=r.points;$('resultLabel').textContent=r.reason==='pass'?'POSSESSION PASSED':tierLabel[r.points];$('earned').textContent='+'+r.points;$('resultName').textContent=a?a.name:'No bucket';$('lockedAnswer').textContent=a?a.name:'No qualifying answer';$('lockedStatus').textContent=a?'ANSWER CONFIRMED':r.reason==='pass'?'POSSESSION PASSED':'TIME EXPIRED';$('shotBench').classList.toggle('is-miss',!a);$('result').dataset.tier=r.points;$('resultTier').textContent='+'+r.points+' PTS';$('resultProof').textContent=a?(a.points===100?rareBrief(a):r.reason==='auto'?'Auto-submitted':''):r.reason==='pass'?'Passed.':'Time ran out.';$('playSubtitle').textContent=r.points?COURT.plays[r.points].title:r.reason==='pass'?'Possession passed':'Shot clock violation';$('next').textContent=state.index===Q.length-1?'Final score':'Next possession';
const overlay=$('question'),lockedDay=state.day,lockedIndex=state.index,game=$('game');
const valid=()=>state.day===lockedDay&&state.index===lockedIndex&&!state.done&&state.results[lockedIndex]===r;
const clearShot=()=>{game.dataset.tier=r.points;game.classList.remove('cinematic');show('shotBench',false);show('result',true);show('callout',true);$('court').setAttribute('aria-label',COURT.plays[r.points].title+'. '+r.points+' points.');announce((a?a.name+': ':'')+r.points+' points. '+$('playSubtitle').textContent.replace(/[.!]+$/,'')+'. Total score '+total()+'.');safeResultFocus()};
function reveal(){
 if(!valid())return;
 clearShot();scoreBoard();
 const final=total(),start=final-r.points,score=$('score'),reduced=COURT.reducedMotion();
 if(r.points&&!reduced){const begin=performance.now();score.textContent=String(start).padStart(3,'0');score.dataset.tier=r.points;score.classList.add('score-hit');function count(now){if(!valid())return;const f=Math.min(1,(now-begin)/460);score.textContent=String(Math.round(start+(final-start)*(1-Math.pow(1-f,3)))).padStart(3,'0');if(f<1)requestAnimationFrame(count);else score.classList.remove('score-hit')}requestAnimationFrame(count)}
}
function playResult(){if(!valid())return;show('question',false);clearQuestionLayout();if(animate)COURT.play(r.points,{onImpact:reveal});else COURT.still(r.points);}
if(animate){
 game.classList.add('cinematic');if(matchMedia('(max-width:620px)').matches)setTimeout(()=>{if(valid())game.scrollIntoView({block:'start',behavior:motionBehavior()})},120);$('score').textContent=String(total()-r.points).padStart(3,'0');
 const step=$('progress').children[lockedIndex];if(step){delete step.dataset.tier;step.className='step current';step.querySelector('b').textContent='•';step.setAttribute('aria-label','Possession '+(lockedIndex+1)+': scoring play');step.setAttribute('aria-current','step')}
 if(!COURT.reducedMotion()&&typeof overlay.animate==='function'){const a=overlay.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-104%)',opacity:.25}],{duration:230,easing:'cubic-bezier(.4,0,.2,1)',fill:'none'});a.onfinish=playResult}else playResult()
}else{game.dataset.tier=r.points;game.classList.remove('cinematic');$('court').setAttribute('aria-label',COURT.plays[r.points].title+'. '+r.points+' points.');playResult()}}
$('start').addEventListener('click',()=>{if(syncDay())return;const stored=load(state.day);if(stored.started){state=stored;render();return}if(!state.started)begin()});
$('answer').addEventListener('input',()=>{if(state.started&&!state.done&&!state.results[state.index]&&!inPreview()){state.draft=$('answer').value;save()}});
$('answerForm').addEventListener('submit',e=>{e.preventDefault();if(state.results[state.index]||!state.started||inPreview())return;if(Date.now()>=state.deadline){expire();return}const raw=$('answer').value.trim();if(!raw){updateFeedback('Enter an answer first.',true);return}const verdict=resolve(state.index,raw);if(verdict.answer){lock(verdict.answer);return}attempts++;updateFeedback(verdict.error,true);$('answer').select();$('answer').focus()});
$('pass').addEventListener('click',()=>{if(!inPreview())lock(null,'pass')});
$('next').addEventListener('click',()=>{if(!state.results[state.index])return;if(state.index===Q.length-1){state.done=true;save();render();focusWithoutScroll('finalTitle');window.scrollTo({top:0,behavior:motionBehavior()});return}state.index++;begin()});
$('how').addEventListener('click',()=>$('rules').showModal());for(const id of ['closeRules','closeRules2'])$(id).addEventListener('click',()=>$('rules').close());
function syncDay(){const current=DAILY.dayKey();if(current!==state.day){stop();state=load(current);selectDay(current);nextReset=DAILY.nextMidnight();$('shareStatus').textContent='';render();return true}return false}
function updateDailyClock(){if(syncDay())return;if(state.done&&DAILY.hasDay(DAILY.nextDayKey(state.day)))$('resetClock').textContent=DAILY.countdown(nextReset-Date.now())}
document.addEventListener('visibilitychange',()=>{if(document.hidden){COURT.quietCrowd?.();window.NescacrillionSound?.quietCrowd?.()}else{if(!syncDay())tick();updateDailyClock()}});
window.addEventListener('storage',e=>{if(e.key===PREFIX+state.day){const stored=load(state.day);if(stored.started||e.newValue===null){state=stored;selectDay(state.day);render()}}});
setInterval(updateDailyClock,1000);

function dailyBrowserId(){
 const key='nescacrillion-player-id-v1';
 try{const saved=localStorage.getItem(key);if(saved)return saved;const id=crypto.randomUUID();localStorage.setItem(key,id);return id}catch{}

 return null;
}
async function refreshRanking(force=false){
 const panel=$('rankPanel');
 if(!state.done){panel.hidden=true;return}
 panel.hidden=false;
 const attempt=state,attemptKey=state.day+':'+(state.tierVersion||1)+':'+total();
 if(rankingActive!==attemptKey){rankingActive=attemptKey;rankPercentile=null;updateXShare();rankingLast=0;rankingBusy=false;$('rankValue').textContent='Calculating your ranking…';$('rankDetail').textContent='';$('rankRetry').hidden=true}
 if(rankingBusy||(!force&&Date.now()-rankingLast<25000))return;
 rankingBusy=true;rankingLast=Date.now();
 try{
  const body={day:attempt.day,tierVersion:attempt.tierVersion||1,practice:false,browserId:dailyBrowserId(),results:attempt.results.map(r=>({question:r.question,name:r.name}))};
  const response=await fetch('https://cacinator.vercel.app/api/daily-score',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw new Error('Ranking unavailable');
  const data=await response.json();
  if(state!==attempt)return;
  if(data.status==='already-recorded'){
   $('rankValue').textContent='Daily result already recorded.';$('rankDetail').textContent='Only your first official score counts.';$('rankRetry').hidden=true;return
  }
  if(data.status!=='recorded')throw new Error('Ranking unavailable');
  if(Number.isInteger(data.percentile)&&data.percentile>=0&&data.percentile<=100){
   rankPercentile=data.percentile;updateXShare();
   $('rankValue').replaceChildren(document.createTextNode('You did better than '),node('strong','rank-number',data.percentile+'%'),document.createTextNode(' of players today.'));$('rankDetail').textContent='Updates as more players finish.';
  }else{$('rankValue').textContent='Your score is recorded.';$('rankDetail').textContent='Your percentile will appear when another player finishes.'}
  $('rankRetry').hidden=true;
 }catch{
  if(state!==attempt)return;
  $('rankValue').textContent='Daily ranking temporarily unavailable.';$('rankDetail').textContent='Your score is saved on this device.';$('rankRetry').hidden=false
 }finally{if(rankingActive===attemptKey)rankingBusy=false}
}
$('rankRetry').addEventListener('click',()=>refreshRanking(true));
setInterval(()=>{if(state.done&&!document.hidden)refreshRanking()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.done)refreshRanking()});

function renderFinish(){updateXShare();refreshRanking();const sum=total();const nextScheduled=DAILY.hasDay(DAILY.nextDayKey(state.day));show('resetPanel',nextScheduled);show('futureNotice',!nextScheduled);$('finishDate').textContent='DAILY FINAL SCORE · '+DAILY.displayDay(state.day);$('resetClock').textContent=DAILY.countdown(nextReset-Date.now());$('finalScore').textContent=sum;$('finalTitle').textContent=sum===700?'ONE IN A NESCACRILLION!':sum>=500?'Put this on the resume.':sum>=440?'You are invited to every mixer this weekend.':sum>=390?"Show 'em why the CAC is high academic.":sum>=320?'You sicko, you.':sum>=240?'You know ball.':sum>=180?'Solid rotation player.':sum>=135?'Hudl hours lacking…':sum>=95?'Do you even read the scout?':sum>=50?"I thought the 'Cac was supposed to be high academic.":'Buddy, you belong in the NEWMAC.';$('finalSub').replaceChildren(...state.results.map((r,i)=>{const el=node('span','final-chip',String(r.points));el.dataset.tier=r.points;el.setAttribute('aria-label','Possession '+(i+1)+': '+r.points+' points');return el}));$('review').replaceChildren(...Q.map((q,i)=>{
 const r=state.results[i],item=node('details','review-item'),summary=node('summary'),heading=node('div','review-heading');
 heading.append(node('b','',(i+1)+'. '+q.prompt),node('small','',r.name?'Your answer: '+r.name:'No qualifying answer'));
 const chip=node('span','review-chip',r.points+' pts');chip.dataset.tier=r.points;summary.append(heading,chip);item.append(summary);
 const controls=node('div','review-tools'),search=node('input','review-search');search.type='search';search.placeholder='Search answers…';search.setAttribute('aria-label','Search qualifying answers for question '+(i+1));
 const filter=node('select','review-filter');filter.setAttribute('aria-label','Filter by points for question '+(i+1));
 for(const v of ['all',100,85,60,30,10]){const o=node('option','',v==='all'?'All points':v+' points');o.value=String(v);filter.append(o)}
 const rows=node('div','review-rows'),empty=node('p','review-empty','No qualifying answers match your search.');
 const entries=q.answers.slice().sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name)).map(a=>{const row=node('div','answer-row');if(r.name===a.name)row.classList.add('your-answer');const info=node('div');info.append(node('b','',a.name+(r.name===a.name?' · YOUR ANSWER':'')));if(a.points===100)info.append(node('small','rare-brief',rareBrief(a)));const value=node('span','value'+(a.points===100?' perfect':''),String(a.points));value.dataset.tier=a.points;row.append(info,value);rows.append(row);return{row,a,key:norm(a.name+' '+(a.aliases||[]).join(' '))}});
 const apply=()=>{const query=norm(search.value),tier=filter.value;let matches=0;for(const {row,a,key} of entries){const visible=(!query||key.includes(query))&&(tier==='all'||String(a.points)===tier);row.hidden=!visible;if(visible)matches++}empty.hidden=matches>0;rows.scrollTop=0};
 search.addEventListener('input',apply);filter.addEventListener('change',apply);controls.append(search,filter);rows.append(empty);item.append(controls,rows);apply();return item
}))}
function scoreShareText(){
 const chips=state.results.map(r=>r.points===100?'🟨':r.points===85?'🟪':r.points===60?'🟥':r.points===30?'🟦':r.points===10?'◻️':'⬛').join(' ');
 const lines=['NESCACrillion — '+state.day,total()+' points',chips,state.results.map(r=>r.points).join(' · ')];
 if(Number.isInteger(rankPercentile))lines.push('Better than '+rankPercentile+'% of players today.');
 lines.push(new URL('./',location.href).href);return lines.join('\n');
}
function updateXShare(){const link=$('postX');if(link)link.href='https://twitter.com/intent/tweet?text='+encodeURIComponent(scoreShareText())}
$('share').addEventListener('click',async()=>{const s=scoreShareText();try{if(navigator.share){await navigator.share({text:s});return}await navigator.clipboard.writeText(s);$('shareStatus').textContent='Score copied.'}catch(e){if(e.name!=='AbortError')$('shareStatus').textContent=s}});


window.NescacrillionCore={resolve,qualified,fresh,questionIds:DAILY.questionIds};render();
})();
