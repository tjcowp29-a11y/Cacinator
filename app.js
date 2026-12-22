'use strict';
const $=id=>document.getElementById(id);
const TEAMS={
'Amherst':{abbr:'AMH',color:'#5c368b'},'Bates':{abbr:'BAT',color:'#842641'},'Bowdoin':{abbr:'BOW',color:'#38434e'},'Colby':{abbr:'COL',color:'#24598d'},'Conn. College':{abbr:'CONN',color:'#185882'},'Hamilton':{abbr:'HAM',color:'#21548b'},'Middlebury':{abbr:'MID',color:'#23476e'},'Trinity':{abbr:'TRIN',color:'#174e72'},'Tufts':{abbr:'TUF',color:'#367b9f'},'Wesleyan':{abbr:'WES',color:'#a83443'},'Williams':{abbr:'WIL',color:'#583787'}};
const YEARS=[2021,2022,2023,2024,2025,2026];
const SLOTS=[{short:'G',name:'Guard'},{short:'G',name:'Guard'},{short:'F',name:'Forward'},{short:'F',name:'Forward'},{short:'C',name:'Center'},{short:'6',name:'Sixth man'}];
const byId=new Map(PLAYERS.map(p=>[p.id,p]));
const key='nescac-dynasty-challenge-v1';
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const season=y=>y+'–'+String(y+1).slice(-2);
const random=arr=>arr[Math.floor(Math.random()*arr.length)];
const uniform=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
function read(){try{return JSON.parse(localStorage.getItem(key))||{runs:[]}}catch{return {runs:[]}}}
let saved=read(),run=saved.run,query='',toastTimer;
saved.runs ||= [];
if(!saved.dailyRuns||typeof saved.dailyRuns!=='object'||Array.isArray(saved.dailyRuns))saved.dailyRuns={};
function isDaily(){return !!run&&run.mode==='daily'}
function persist(){if(isDaily()){saved.dailyRuns[run.dailyDate]=run;saved.activeMode='daily'}else{saved.run=run;saved.activeMode='regular'}try{localStorage.setItem(key,JSON.stringify(saved))}catch{}}
function dailyDate(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
function dailyDateLabel(date){return new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}).format(new Date(date+'T12:00:00-05:00'))}
function seededRandom(seed){
 let h=2166136261;for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,16777619)}
 return ()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^(h>>>15),h|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
}
function seededChoice(arr,rng){return arr[Math.floor(rng()*arr.length)]}
function dailyDrawsFor(date){
 const rng=seededRandom('cacinator-daily-v1:'+date),options=Object.keys(TEAMS).flatMap(team=>YEARS.map(year=>({team,year,players:PLAYERS.filter(p=>p.team===team&&p.year===year)}))).filter(d=>d.players.length);
 // Construct a solvable slate: choose six distinct schools with at least one distinct eligible player for every slot, then shuffle out position order.
 for(let attempt=0;attempt<64;attempt++){
  const chosen=[],teams=new Set(),names=new Set();let failed=false;
  for(const slot of [4,0,1,2,3,5]){
   const viable=options.filter(d=>!teams.has(d.team)&&d.players.some(p=>eligible(p,slot)&&!names.has(norm(p.name))));
   if(!viable.length){failed=true;break}
   const school=seededChoice([...new Set(viable.map(d=>d.team))],rng),d=seededChoice(viable.filter(d=>d.team===school),rng);
   const witness=seededChoice(d.players.filter(p=>eligible(p,slot)&&!names.has(norm(p.name))),rng);
   chosen.push({team:d.team,year:d.year});teams.add(d.team);names.add(norm(witness.name));
  }
  if(!failed){for(let i=chosen.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[chosen[i],chosen[j]]=[chosen[j],chosen[i]]}return chosen}
 }
 throw Error('Daily slate unavailable');
}
function validRun(candidate){return !!candidate&&Array.isArray(candidate.slots)&&candidate.slots.length===6&&candidate.draw&&candidate.slots.every(id=>id===null||byId.has(id))&&!!TEAMS[candidate.draw.team]}
function validDailyRun(candidate,date){
 if(!validRun(candidate)||candidate.mode!=='daily'||candidate.dailyDate!==date||!Array.isArray(candidate.dailyDraws)||candidate.dailyDraws.length!==6||!Array.isArray(candidate.roundSlots)||candidate.roundSlots.length!==6||!Number.isInteger(candidate.activeRound)||candidate.activeRound<0||candidate.activeRound>5)return false;
 if(!candidate.dailyDraws.every(d=>d&&TEAMS[d.team]&&YEARS.includes(d.year))||new Set(candidate.dailyDraws.map(d=>d.team)).size!==6)return false;
 const used=new Set(),names=new Set();
 for(let round=0;round<6;round++){const slot=candidate.roundSlots[round];if(slot===null)continue;const p=byId.get(candidate.slots[slot]),d=candidate.dailyDraws[round];if(!Number.isInteger(slot)||slot<0||slot>5||used.has(slot)||!p||p.team!==d.team||p.year!==d.year||!eligible(p,slot)||names.has(norm(p.name)))return false;used.add(slot);names.add(norm(p.name))}
 return candidate.slots.every((id,i)=>id===null?!used.has(i):used.has(i))&&(!candidate.result||used.size===6);
}
function dailyRunFor(date){
 const existing=saved.dailyRuns[date];if(validDailyRun(existing,date)){existing.draw=existing.dailyDraws[existing.activeRound];return existing}
 const draws=dailyDrawsFor(date);
 return {id:'daily-'+date,mode:'daily',dailyDate:date,dailyDraws:draws,activeRound:0,roundSlots:Array(6).fill(null),slots:Array(6).fill(null),teamSkips:0,yearChanges:0,draw:draws[0],result:null};
}
function dailyCurrentSlot(){return isDaily()?run.roundSlots[run.activeRound]:null}
function resetSearch(){query='';$('search').value=''}
function switchMode(mode){
 if(mode==='daily'&&isDaily()&&run.dailyDate===dailyDate()||mode==='regular'&&!isDaily()&&validRun(run))return;
 if(validRun(run))persist();
 dismissBallPick();clearTimeout(confettiTimer);$('championshipConfetti').hidden=true;$('championshipConfetti').innerHTML='';
 resetSearch();
 if(mode==='daily'){run=dailyRunFor(dailyDate());persist();render()}
 else{run=saved.run;if(!validRun(run)||isDaily()){makeRun();return}persist();render()}
 window.scrollTo({top:0,behavior:'smooth'});
}
function currentDaily(){if(!isDaily())return false;if(run.dailyDate!==dailyDate()){switchMode('daily');return false}return !run.result}
function goDailyRound(index){
 if(!currentDaily()||!Number.isInteger(index)||index<0||index>5)return;
 dismissBallPick();run.activeRound=index;run.draw=run.dailyDraws[index];resetSearch();persist();render();
}
function clearDailyPick(index=run.activeRound){
 if(!currentDaily()||!Number.isInteger(index)||index<0||index>5)return;
 const slot=run.roundSlots[index];if(slot===null)return;
 const player=byId.get(run.slots[slot]);
 dismissBallPick();run.slots[slot]=null;run.roundSlots[index]=null;
 // Stay on the cleared school and reset the search, without changing any other pick.
 run.activeRound=index;run.draw=run.dailyDraws[index];resetSearch();persist();render();
 document.querySelector('[data-daily-round="'+index+'"]')?.focus({preventScroll:true});
 if(player)notify(player.name+' cleared. Choose a replacement.');
}
function submitDaily(){
 if(!currentDaily()||!run.slots.every(Boolean)||!run.roundSlots.every(s=>s!==null)||!validDailyRun(run,run.dailyDate))return;
 const name=$('dailyNickname').value.trim();
 run.rankAutoSubmit=true;run.rankNickname=/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$/.test(name)?name:'';
 dismissBallPick();run.result=finishGame();run.result.dailyDate=run.dailyDate;
 for(const p of roster())recordBallDiscovery(p);
 saveResult();persist();render();window.scrollTo({top:0,behavior:'smooth'});
 window.cacLeaderboard?.submitLocked(run.dailyDate);
}
function roster(){return run.slots.map(id=>byId.get(id)||null)}
function picks(){return roster().filter(Boolean)}
function pool(d){const editing=dailyCurrentSlot();const names=new Set(roster().filter((p,i)=>p&&i!==editing).map(p=>norm(p.name)));return PLAYERS.filter(p=>p.team===d.team&&p.year===d.year&&!names.has(norm(p.name)))}
function eligible(p,i){return i===5||(p.eligiblePositions||p.position.split('/')).includes(SLOTS[i].short)}
function openSlots(){const editing=dailyCurrentSlot();return run.slots.map((id,i)=>id===null||i===editing?i:null).filter(i=>i!==null)}
function availableSlots(d=run.draw){const candidates=pool(d);return openSlots().filter(i=>candidates.some(p=>eligible(p,i)))}
function availableRoles(p){return [...new Set(openSlots().filter(i=>eligible(p,i)).map(i=>SLOTS[i].short))]}
function drawCandidates(){return Object.keys(TEAMS).flatMap(team=>YEARS.map(year=>({team,year}))).filter(d=>pool(d).length)}
// Persist a shuffle bag across games. All schools get a turn before the bag
// refills on unrestricted draws; skip/redraw restrictions may require a fallback.
function shuffledTeam(available){
 const schools=Object.keys(TEAMS);
 if(!saved.teamShuffle||!Array.isArray(saved.teamShuffle.remaining)){
  const previous=saved.run?.draw?.team;
  saved.teamShuffle={remaining:schools.filter(t=>t!==previous),last:schools.includes(previous)?previous:null};
 }
 const bag=saved.teamShuffle;
 bag.remaining=[...new Set(bag.remaining)].filter(t=>schools.includes(t));
 if(!bag.remaining.length)bag.remaining=[...schools];
 const nonRepeats=available.filter(t=>t!==bag.last);
 const allowed=nonRepeats.length?nonRepeats:available;
 const fresh=bag.remaining.filter(t=>allowed.includes(t));
 const team=random(fresh.length?fresh:allowed);
 bag.remaining=bag.remaining.filter(t=>t!==team);
 bag.last=team;
 return team;
}
// Keep the original balanced season weights, conditional on the shuffled school.
// This preserves equal long-run season odds across the unrestricted school cycles.
function balancedDraw(ds){
 const teams=[...new Set(ds.map(d=>d.team))],years=[...new Set(ds.map(d=>d.year))];
 const a=ds.map(d=>({...d,w:1}));
 for(let j=0;j<60;j++){
  for(const t of teams){const row=a.filter(d=>d.team===t),sum=row.reduce((n,d)=>n+d.w,0);for(const d of row)d.w*=1/(teams.length*sum)}
  for(const y of years){const row=a.filter(d=>d.year===y),sum=row.reduce((n,d)=>n+d.w,0);for(const d of row)d.w*=1/(years.length*sum)}
 }
 const team=shuffledTeam(teams), choices=a.filter(d=>d.team===team);
 let r=Math.random()*choices.reduce((n,d)=>n+d.w,0);
 const found=choices.find(d=>(r-=d.w)<=0)||choices.at(-1);
 return {team:found.team,year:found.year};
}
function alternatives(kind){return drawCandidates().filter(d=>kind==='team'?d.year===run.draw.year&&d.team!==run.draw.team:d.team===run.draw.team&&d.year!==run.draw.year)}
function newDraw(kind){
 const choices=kind?alternatives(kind):drawCandidates();if(!choices.length)return;
 run.draw=kind==='year'?random(choices):balancedDraw(choices);query='';$('search').value='';persist();
}
function makeRun(){dismissBallPick();clearTimeout(confettiTimer);$('championshipConfetti').hidden=true;$('championshipConfetti').innerHTML='';run={id:Date.now()+'-'+Math.random().toString(36).slice(2),slots:Array(6).fill(null),teamSkips:3,yearChanges:2,draw:null,result:null};newDraw();render()}
function fit(p,i){const role=SLOTS[i].short;if(eligible(p,i))return 0;if(p.position.includes('F')||role==='F')return 1.5;return 3;}
function teamRating(){const r=roster();if(r.some(p=>!p))return null;return clamp(Math.round(r.reduce((n,p,i)=>n+(p.ovr-fit(p,i))*(i===5?.5:1),0)/5.5),43,99)}
function initials(n){return n.split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase()}
function jersey(p){return JERSEY_NUMBERS[p.id]??initials(p.name)}
function position(p){if(p.position==='ANY')return 'Any position';const specific={'PG':'PG','Point Guard':'PG','SG':'SG','Shooting Guard':'SG','SF':'SF','Small Forward':'SF','PF':'PF','Power Forward':'PF'};return p.centerCrosslisted?p.eligiblePositions.join('/'):(specific[p.positionDetail]||p.position)}
function positionSourceLabel(p){return p.positionVerification==='prior-season-team-roster'?'Previous-season roster':p.positionVerification==='team-publication'?'Official team article':p.positionVerification==='user-specified'?'User-specified position':'Official roster'}
function positionFootnote(p){return p.positionVerification==='prior-season-team-roster'?' · Prior roster':''}
function shownOVR(p){if(p.unicorn)return p.ovr;return run.result&&!run.result.ratingVersion?(p.ratingOverride==='user-requested'?91:(p.ratingBeforeRotationAdjustment??p.ovr)):p.ovr}
const jerseyPalette={"Amherst":["#633399","#ffffff"],"Bates":["#881c36","#ffffff"],"Bowdoin":["#171717","#ffffff"],"Colby":["#004b91","#ffffff"],"Conn. College":["#004b76","#ffffff"],"Hamilton":["#0055a5","#ffffff"],"Middlebury":["#123e68","#ffffff"],"Trinity":["#004477","#ffcf40"],"Tufts":["#417fa6","#ffffff"],"Wesleyan":["#b51232","#ffffff"],"Williams":["#542785","#ffd33d"]};
function draftJersey(p){
 const [base,trim]=jerseyPalette[p.team]||['#24598d','#ffffff'];
 return '<svg class="draft-jersey" viewBox="0 0 48 58" aria-hidden="true"><path d="M12 3L18 6Q24 17 30 6L36 3L39 17L45 24L43 54H5L3 24L9 17Z" fill="'+base+'" stroke="'+trim+'" stroke-width="2.4"/><path d="M8 25L10 51M40 25L38 51M18 6Q24 19 30 6M7 50H41" stroke="'+trim+'" stroke-width="2" fill="none"/><text x="24" y="24" text-anchor="middle" font-size="7" font-weight="900" fill="'+trim+'">'+esc(TEAMS[p.team].abbr)+'</text><text x="24" y="43" text-anchor="middle" font-size="20" font-weight="900" fill="'+trim+'">'+esc(jersey(p))+'</text></svg>';
}
function renderRoster(){
 const r=roster(),complete=!!run.result;
 $('roster').classList.toggle('draft-compact',!complete);
 $('picked').textContent=picks().length+' / 6';
 $('roster').innerHTML=r.map((p,i)=>p?'<div class="lineup-slot filled"><span class="slot-label">'+SLOTS[i].name+'</span><div class="slot-initials" style="--team-color:'+TEAMS[p.team].color+'">'+esc(jersey(p))+'</div>'+(!complete?draftJersey(p):'')+'<strong class="slot-name">'+esc(p.name)+'</strong><span class="slot-short" title="'+esc(p.name)+'">'+esc(p.name.split(' ').at(-1))+'</span><span class="slot-mini-meta">'+esc(TEAMS[p.team].abbr)+' ’'+String(Number(p.year)+1).slice(-2)+'</span><span class="slot-meta">'+esc(p.team)+' · '+season(p.year)+' · '+esc(position(p))+'</span>'+(complete?'<span class="slot-ovr">'+shownOVR(p)+' <small>OVR</small></span>'+(p.unicorn?'<span class="unicorn-label">UNICORN</span>':''):'')+'</div>':'<div class="lineup-slot empty"><span class="slot-label">'+SLOTS[i].name+'</span><div class="slot-empty-mark">+</div><span class="slot-meta">Open</span></div>').join('');
}
function renderDraft(){
 const d=run.draw,t=TEAMS[d.team],n=picks().length,daily=isDaily();
 $('roundTitle').textContent=daily?'Daily options · '+n+'/6':'Pick '+(n+1)+' of 6';
 $('steps').hidden=daily;$('drawActions').hidden=daily;$('dailyRoundsPanel').hidden=!daily;
 if(daily)renderDailyRounds();
 $('steps').innerHTML=Array.from({length:6},(_,i)=>'<span class="step '+(i<n?'done':i===n?'active':'')+'"></span>').join('');
 $('drawCard').style.setProperty('--team',t.color);$('teamMark').textContent=t.abbr;$('drawTeam').textContent=d.team;$('drawEra').textContent=season(d.year)+(d.year===2026?' · Partial':'');
 $('skipCount').textContent=run.teamSkips+' left';$('yearCount').textContent=run.yearChanges+' left';
 $('skipTeam').disabled=daily||run.teamSkips<=0||!alternatives('team').length;$('changeYear').disabled=daily||run.yearChanges<=0||!alternatives('year').length;
 renderList();
}
function renderDailyRounds(){
 $('dailyRoundsDate').textContent=dailyDateLabel(run.dailyDate);
 $('dailyRounds').innerHTML=run.dailyDraws.map((d,index)=>{
  const slot=run.roundSlots[index],p=slot===null?null:byId.get(run.slots[slot]),active=index===run.activeRound;
  const option='<button type="button" class="daily-option'+(active?' current':'')+(p?' chosen':'')+'" data-daily-round="'+index+'" aria-pressed="'+active+'" style="--daily-team:'+TEAMS[d.team].color+'"><strong>'+esc(d.team)+'</strong><span>'+season(d.year)+'</span><small>'+(p?esc(p.name)+' · '+esc(SLOTS[slot].short==='6'?'6th':SLOTS[slot].short):'Choose player')+'</small></button>';
  const clear=p?'<button type="button" class="daily-pick-clear" data-daily-clear="'+index+'" aria-label="Clear '+esc(p.name)+' from '+esc(d.team)+'" title="Clear pick">×</button>':'';
  return '<div class="daily-option-wrap'+(p?' has-pick':'')+'">'+option+clear+'</div>';
 }).join('');
 const picked=picks().length;
 $('dailyClear').disabled=dailyCurrentSlot()===null;
 $('dailySubmit').disabled=picked!==6;
 $('dailySubmit').textContent=picked===6?'Lock & post result':'Lock lineup ('+picked+'/6)';
}
function renderList(){
 const palette={"Amherst":["#633399","#ffffff"],"Bates":["#881c36","#ffffff"],"Bowdoin":["#171717","#ffffff"],"Colby":["#004b91","#ffffff"],"Conn. College":["#004b76","#ffffff"],"Hamilton":["#0055a5","#ffffff"],"Middlebury":["#123e68","#ffffff"],"Trinity":["#004477","#ffcf40"],"Tufts":["#417fa6","#ffffff"],"Wesleyan":["#b51232","#ffffff"],"Williams":["#542785","#ffd33d"]};
 const [bg,fg]=palette[run.draw.team]||['#17392b','#ffffff'];
 for(const el of [$('prospects'),$('drawCard')]){el.style.setProperty('--pick-bg',bg);el.style.setProperty('--pick-fg',fg);}
 const all=pool(run.draw),legal=all.filter(p=>availableRoles(p).length>0);
 const list=legal.filter(p=>!query||norm(p.name).includes(norm(query))).sort((a,b)=>a.name.split(' ').at(-1).localeCompare(b.name.split(' ').at(-1))||a.name.localeCompare(b.name));
 $('availableCount').textContent=list.length+(list.length===1?' player':' players');
 $('prospects').innerHTML=list.map(p=>'<div class="player-card role-card"><span class="avatar">'+esc(jersey(p))+'</span><span class="player-info"><span class="p-name">'+esc(p.name)+'</span><span class="p-season">'+esc(position(p))+(p.heightInches?' · '+Math.floor(p.heightInches/12)+'′'+(p.heightInches%12)+'″':'')+positionFootnote(p)+'</span></span><div class="role-actions" aria-label="Draft position for '+esc(p.name)+'">'+availableRoles(p).map(role=>{const label=role==='6'?'6th':role;const name=SLOTS.find(x=>x.short===role).name;return '<button type="button" class="role-button" data-pick="'+esc(p.id)+'" data-role="'+role+'" aria-label="Draft '+esc(p.name)+' as '+name+'">'+label+'</button>'}).join('')+'</div></div>').join('')||'<p class="empty-message">'+(!legal.length?(isDaily()?'No eligible players for these positions. Revisit or clear an earlier option.':'No eligible players for remaining slots. Use the free redraw below.'):'No matching players.')+'</p>';
 $('freeRedraw').hidden=isDaily()||legal.length!==0;
 const source=all.find(p=>p.source)?.source,rs=all.find(p=>p.positionVerification==='team-roster'&&p.positionSource)?.positionSource;
 $('sourceLine').innerHTML=(source?'<a href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">Official season stats</a>':'')+(rs?' · <a href="'+esc(rs)+'" target="_blank" rel="noopener noreferrer">Official team roster</a>':'');
}
function selectPlayer(id,role){
 if(isDaily()&&!currentDaily())return;
 const previousSlot=dailyCurrentSlot(),i=previousSlot!==null&&SLOTS[previousSlot].short===role?previousSlot:openSlots().find(i=>SLOTS[i].short===role);
 if(run.result||i===undefined||!pool(run.draw).some(p=>p.id===id&&eligible(p,i)))return;
 dismissBallPick();
 const p=byId.get(id);
 if(isDaily()&&previousSlot!==null&&previousSlot!==i)run.slots[previousSlot]=null;
 run.slots[i]=id;
 if(isDaily())run.roundSlots[run.activeRound]=i;
 // Count a draft only after an actual legal pick, not an automatically created empty game.
 if(!run.analyticsStarted&&window.cacAnalytics?.track('draft_start',{game_mode:isDaily()?'daily':'regular'}))run.analyticsStarted=true;
 window.cacAnalytics?.track('player_pick',{game_mode:isDaily()?'daily':'regular',player_name:p.name,school:p.team,season:String(p.year),draft_position:SLOTS[i].short});
 const ballPick=knowsBall(p),newDiscovery=ballPick&&(isDaily()?!ballCollection().has(norm(p.name)):recordBallDiscovery(p));
 const rare=norm(p.name)==='davidstewart'&&p.team==='Colby';
 if(isDaily()){
  if(previousSlot===null){const next=run.roundSlots.findIndex((slot,index)=>index>run.activeRound&&slot===null),first=run.roundSlots.indexOf(null);if(next!==-1||first!==-1){run.activeRound=next!==-1?next:first;run.draw=run.dailyDraws[run.activeRound]}}
  resetSearch();persist();render();if(!ballPick)notify(p.name+' drafted as '+SLOTS[i].name);
  if(window.matchMedia('(max-width:720px)').matches)requestAnimationFrame(()=>{const card=$('roster').closest('.lineup-panel');window.scrollTo({top:Math.max(0,card.getBoundingClientRect().top+window.scrollY-12),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
 }else if(picks().length===6){run.result=finishGame();saveResult();persist();render();window.scrollTo({top:0,behavior:'smooth'});}
 else{newDraw();render();if(!ballPick)notify(p.name+' drafted as '+SLOTS[i].name);if(window.matchMedia('(max-width: 720px)').matches){requestAnimationFrame(()=>{const card=$('roster').closest('.lineup-panel');const top=Math.max(0,card.getBoundingClientRect().top+window.scrollY-12);window.scrollTo({top,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});}}
 if(ballPick)celebrateBallPick(p,i,newDiscovery);
 if(rare)$('stewartDialog').showModal();
}
// Draft strength is the main determinant. Only close matchups have uncertain outcomes.
function playGame(rating,difficulty,variation=1.5,rng=Math.random){
 return rating>=difficulty+(-variation+rng()*(variation*2));
}
function finishGame(){
 const gameRng=isDaily()?seededRandom('cacinator-daily-sim-v1:'+run.dailyDate):Math.random;
 const play=(rating,difficulty,variation=1.5)=>playGame(rating,difficulty,variation,gameRng);
 const rating=teamRating();
 const phases=[];
 // 13 nonconference games and 10 league matchups against progressively stronger CAC opposition.
 const nonconference=[72,75,77,78,80,81,82,83,84,85,87,88,90];
 const leagueSchedule=[79,81,83,85,86,88,89,90,92,92.5];
 const regularSchedule=[...nonconference,...leagueSchedule];
 const regular=regularSchedule.map((difficulty,i)=>({
  label:i<nonconference.length?'Nonconference game '+(i+1):'NESCAC game '+(i-nonconference.length+1),
  win:play(rating,difficulty,i<nonconference.length?4.5:6)
 }));
 // A perfect season requires a 94+ team OVR and all six players at 91+ OVR.
 if((rating<94||roster().some(p=>p.ovr<91))&&regular.every(g=>g.win))regular[regularSchedule.indexOf(Math.max(...regularSchedule))].win=false;
 phases.push({name:'Regular season',games:regular});
 const regularWins=regular.filter(g=>g.win).length;
 const leagueWins=regular.slice(nonconference.length).filter(g=>g.win).length;
 const conf=[];let confAlive=leagueWins>=4||(leagueWins===3&&regularWins>=14);
 const conferenceRounds=['Quarterfinal','Semifinal','NESCAC final'];
 for(let i=0;i<3;i++){const win=confAlive?play(rating,[84.5,88,91][i],5):null;conf.push({label:conferenceRounds[i],win});if(win!==true)confAlive=false}
 phases.push({name:'NESCAC tournament',games:conf});
 const confChamp=conf.every(g=>g.win===true);const confWins=conf.filter(g=>g.win===true).length;
 let ncaaAlive=confChamp||(regularWins>=15&&regularWins+confWins>=17);
 const nationals=[];const nationalRounds=['Round of 64','Round of 32','Sweet 16','Elite Eight','Final Four','National final'];
 for(let i=0;i<6;i++){const win=ncaaAlive?play(rating,[82,85,88,90.5,92.5,93][i],i>=4?6:5):null;nationals.push({label:nationalRounds[i],win});if(win!==true)ncaaAlive=false}
 phases.push({name:'National tournament',games:nationals});
 const all=phases.flatMap(p=>p.games);
 const wins=all.filter(g=>g.win===true).length,losses=all.filter(g=>g.win===false).length;
 return {ratingVersion:'rotation-v2',difficultyVersion:'championship-v7-nescac',rating,phases,wins,losses,champion:nationals.every(g=>g.win===true),confChamp};
}
function saveResult(){
 if(saved.runs.some(r=>r.id===run.id))return;
 saved.runs.unshift({id:run.id,date:new Date().toISOString(),...run.result});saved.runs=saved.runs.slice(0,100);
 window.cacTrophies?.recordCompletion(run);
 const r=run.result,game_mode=isDaily()?'daily':'regular',event={game_mode,wins:r.wins,losses:r.losses,team_ovr:r.rating,conference_champion:r.confChamp?1:0,national_champion:r.champion?1:0,ball_knowledge_picks:roster().filter(p=>knowsBall(p)).length};
 window.cacAnalytics?.track('draft_complete',event);
 if(r.champion)window.cacAnalytics?.track('national_championship',event);
 if(r.confChamp)window.cacAnalytics?.track('conference_championship',event);
 if(r.wins===32&&r.losses===0&&r.champion)window.cacAnalytics?.track('perfect_season',event);
 if(isDaily())window.cacAnalytics?.track('daily_challenge_complete',event);
 roster().forEach((p,i)=>window.cacAnalytics?.track('lineup_player',{game_mode,player_name:p.name,school:p.team,season:String(p.year),draft_position:SLOTS[i].short}));
}
function postseasonResult(phase, champion){
 if(champion)return 'Champion';
 const game=phase?.games?.find(g=>g.win===false);
 if(!game)return 'Did not qualify';
 if(game.label==='National final'||game.label==='NESCAC final')return 'Runner-up';
 return 'Eliminated: '+game.label;
}
// All player statistics are historical season averages, never simulated box scores.
function statAvg(p,field){return Number.isFinite(p[field])&&Number.isFinite(p.gp)&&p.gp>0?(p[field]/p.gp).toFixed(1):'—'}
function statNum(v){return Number.isFinite(v)?v.toFixed(1):'—'}
function statPct(v){return Number.isFinite(v)?(v*100).toFixed(1)+'%':'—'}
function postseasonJoke(p){
 switch(norm(p.name)){
  case 'kubacwalina':return p.year===2025?'Offensive threat.':'';
  case 'dancivello':return 'Great pick. Just hope he doesn’t hit the transfer portal before tip-off.';
  case 'tatecowperthwait':return 'Colby team manager.';
  case 'paulippolito':return p.year===2025?'The Bantams’ second platoon point guard, now at Redlands averaging 12.8 PPG, 4.3 RPG and 2.7 APG through six games in 2026–27.':'';
  case 'raycuevas':return 'Went from Bowdoin to Division I at Brown and is playing well for the Bears.';
  case 'hankmorgan':return p.year===2024?'From Hamilton to the NBA G League, playing for the Salt Lake City Stars and Maine Celtics.':'';
  case 'sampeek':return 'From Wesleyan to Stetson to the NBA G League. Good luck replacing him.';
  case 'dylanthoerner':return 'Went on to play at UC Irvine after Tufts.';
  case 'davidmurray':return 'Went on to play at Merrimack after his time at Connecticut College.';
  case 'alexstoddard':return 'Transferred from Williams to Babson, averaging 10.5 PPG and making 53 three-pointers. Off the court, Stoddard is a producer.';
  case 'afamdiachufusi':return 'Now a Coaching Analytics for the Washington Wizards';
  case 'jadenbobbett':return 'Went to LSU after his time at Middlebury.';
  case 'drewlazarre':return 'Steals every pass. 2026 NESCAC Defensive Player of the Year.';
  case 'danasmith':return 'An incredible defender. 2024 NESCAC Defensive Player of the Year.';
  case 'eliasespinosa':return 'Ethical buckets only.';
  case 'jarrelokorougo':return 'Tween, middy, repeat.';
  case 'grantrobinson':return 'Does a little bit of everything. A really good all-around player.';
  case 'tejasingh':return p.year===2023?'Torched St. John Fisher for 38 points, including eight threes.':'';
  case 'tristandavis':return 'A strong, physical player who brings real consistency to the lineup.';
  case 'kjneville':return '2025–26 NESCAC Rookie of the Year.';
  case 'lukerogers':return 'An absolute force inside. A double-double machine for Tufts.';
  case 'joshuabernstein':return p.year!==2025?'If you squint, he looks a little like Luke Rogers.':'';
  case 'willking':return 'Just an absolute stud.';
  case 'marcbeginii':return (p.year===2023?'Went for 47 points against St. Joe’s (Maine), one shy of the Bates single-game record. ':'')+'Now playing at Babson after transferring from Bates.';
  case 'devanwilliams':return 'devgetbusy.';
  case 'scottgyimesi':return 'Generational CAC talent. Now playing professionally for Moy Tolka Rovers in Ireland.';
  case 'henryvetter':return 'Generational CAC talent. Three straight Final Fours at Trinity, now playing professionally for BC Orbi in Georgia.';
  case 'shaneregan':return 'Took his talents to the UAA and was a stud at UChicago: 19.4 PPG, 5.3 APG and First Team All-Region in 2025–26.';
  case 'alexlee':return 'Took his talents to Carnegie Mellon as a graduate student in 2026–27, averaging 14.8 PPG through December 5, 2026.';
  case 'alexsobel':return 'A CAC legend: 2023 NESCAC Player and Defensive Player of the Year, then on to Division I at Sacred Heart.';
  case 'bencallahangold':return 'BCG went from Tulane to a Final Four at Trinity, then back to Division I at Binghamton.';
  case 'nickyjohnson':return 'A standout player at Wesleyan. Johnson traded his jersey for a clipboard, joining the Wesleyan coaching staff in 2025–26.';
  case 'kylebutler':return 'Back at Colby as an assistant coach for the 2026–27 season.';
  case 'noahtyson':return 'Tyson is now on the other sideline: associate head coach at Wesleyan.';
  case 'stephbaxter':return 'Transferred from Bates to Babson, averaging 19.3 PPG and earning NEWMAC Tournament MVP.';
  case 'cooperwirkala':return 'Stayed in Waterville after Colby, leading Thomas College with 14.4 PPG.';
  case 'jarronflynn':return 'Transferred from Connecticut College to Springfield and became a key starter.';
  case 'prestonmaccoux':return 'After Wesleyan, averaged 9.3 PPG and shot 43.2% from three at Case Western Reserve, reaching the Sweet Sixteen.';
  case 'griffinkornaker':return 'After Middlebury, set a Case Western Reserve single-season school record with 171 assists.';
  case 'maxpoulton':return 'Ask him about corporate finance.';
  case 'evanflaks':return 'Dropped 32 on Bowdoin in 2025–26, including 26 in the first half. Now an associate consultant at Bain & Company.';
  case 'davidbrennan':return 'Somehow grabbed 28 rebounds vs Plattsburgh State on December 6, 2023.';
  case 'trumanngettings':return 'Also played football at Tufts.';
  default:return '';
 }
}
function lineupConnections(players){
 const notes=[];
 const joinNames=names=>names.length===1?names[0]:names.length===2?names.join(' and '):names.slice(0,-1).join(', ')+', and '+names[names.length-1];
 const coaches=[
  {name:'Kyle Butler',team:'Colby',years:[2026],verb:'coaches',season:' in 2026–27'},
  {name:'Noah Tyson',team:'Wesleyan',years:[2025,2026],verb:'has coached',season:''},
  {name:'Nicky Johnson',team:'Wesleyan',years:[2025],verb:'coached',season:' in 2025–26'}
 ];
 for(const coach of coaches){
  if(!players.some(p=>p&&norm(p.name)===norm(coach.name)))continue;
  const names=players.filter(p=>p&&p.team===coach.team&&coach.years.includes(p.year)&&norm(p.name)!==norm(coach.name)).map(p=>p.name);
  if(names.length)notes.push('Coach and player, now teammates: '+coach.name+' '+coach.verb+' '+joinNames(names)+' at '+coach.team+coach.season+'.');
 }
 if(players.some(p=>p&&['joehoch','josephhoch'].includes(norm(p.name)))&&players.some(p=>p&&norm(p.name)==='ricardonieves')){
  notes.push('Small world: Joe Hoch was Ricardo Nieves’ assistant strength coach. Now they’re teammates.');
 }
 return notes;
}
// Curated Easter eggs: independent of ratings, position, season simulation and scoring.
const BALL_KNOWLEDGE=new Set([
 'paulippolito','davidomasombo','liamkennelly','tyleraronson','milesdrake','dominickducree','onyeraluobuchibuogwu','willphelan','simonmccormick','jadenhill','andrewszwez','bobbystewart','willbrady','trumanngettings','willscherer','billywhelan','jameslafrance','seanmacarchuk','mattdevine','ianplankey','khaichampion','omarsarr','taigakagitomi','shackylledezonie','westonreardon'
]);
const BALL_KNOWLEDGE_SEASONS=new Map([['paulippolito',2025],['milesdrake',2025],['onyeraluobuchibuogwu',2025]]);
function knowsBall(p){
 const name=norm(p.name);
 return BALL_KNOWLEDGE.has(name)&&(!BALL_KNOWLEDGE_SEASONS.has(name)||p.year===BALL_KNOWLEDGE_SEASONS.get(name));
}
// Collection is keyed by unique player, not by season or repeated selection.
function ballCollection(){
 const found=new Map();
 for(const id of Array.isArray(saved.ballKnowledge)?saved.ballKnowledge:[]){
  const p=byId.get(id);
  if(p&&knowsBall(p)&&!found.has(norm(p.name)))found.set(norm(p.name),p);
 }
 return found;
}
function recordBallDiscovery(p){
 if(!p||!knowsBall(p))return false;
 const found=ballCollection(),name=norm(p.name);
 if(found.has(name))return false;
 found.set(name,p);
 saved.ballKnowledge=[...found.values()].map(player=>player.id);
 window.cacTrophies?.recordDiscovery();
 return true;
}
function updateBallCollectionCount(){
 const total=BALL_KNOWLEDGE.size,discovered=ballCollection().size;
 document.querySelectorAll('[data-ball-collection]').forEach(button=>{
  button.querySelector('.ball-collection-count').textContent=discovered+'/'+total;
  button.setAttribute('aria-label','Ball Knowledge collection: '+discovered+' of '+total+' discovered');
 });
}
function showBallCollection(){
 dismissBallPick();
 const found=ballCollection(),total=BALL_KNOWLEDGE.size;
 $('ballCollectionTotal').textContent=found.size+'/'+total;
 const progress=$('ballCollectionProgress');progress.max=total;progress.value=found.size;
 $('ballCollectionGrid').innerHTML=[...found.values()].map(p=>'<article class="ball-collection-card unlocked">'+draftJersey(p)+'<strong>'+esc(p.name)+'</strong><small>'+esc(p.team)+' · '+season(p.year)+'</small></article>').join('')+Array.from({length:total-found.size},()=>'<div class="ball-collection-card locked" aria-hidden="true"><div class="ball-collection-unknown">?</div><strong>Locked</strong></div>').join('');
 $('ballCollectionDialog').showModal();
}
function ballKnowledgeBadge(p){
 return knowsBall(p)?'<div class="ball-knowledge-badge"><span class="ball-knowledge-sparkle" aria-hidden="true">✦</span><strong>YOU KNOW BALL.</strong><span class="ball-knowledge-sparkle" aria-hidden="true">✦</span></div>':'';
}
let ballKnowledgeObserver;
function watchBallKnowledgeBadges(){
 ballKnowledgeObserver?.disconnect();
 const badges=$('recap').querySelectorAll('.ball-knowledge-badge');
 if(!badges.length||typeof IntersectionObserver==='undefined'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 ballKnowledgeObserver=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   entry.target.classList.add('ball-knowledge-reveal');
   ballKnowledgeObserver.unobserve(entry.target);
  }
 },{threshold:0.3});
 badges.forEach(badge=>ballKnowledgeObserver.observe(badge));
}
function renderRecap(){
 const players=roster(), connections=lineupConnections(players);
 const connectionRecap=connections.length?'<aside class="recap-joke" style="grid-column:1/-1;margin-top:0"><span>Lineup connection'+(connections.length===1?'':'s')+'</span>'+connections.map(note=>'<p>'+esc(note)+'</p>').join('')+'</aside>':'';
 $('recap').innerHTML=connectionRecap+players.map((p,i)=>{
  const color=TEAMS[p.team].color, joke=postseasonJoke(p);
  const stats=[['PPG',statAvg(p,'pts')],['RPG',statAvg(p,'reb')],['APG',statAvg(p,'ast')],['TS%',statPct(p.ts)],['MPG',statNum(p.mpg)],['GP',Number.isFinite(p.gp)?String(p.gp):'—']];
  const note=Number.isFinite(p.gp)&&p.gp>0?(Number.isFinite(p.gs)?'Started '+p.gs+' of '+p.gp+' games.':'Appeared in '+p.gp+' games.'):'No official season statistics in the game dataset.';
  return '<article class="recap-player" style="--team-color:'+color+'"><header class="recap-player-head"><div class="recap-jersey" aria-hidden="true">'+esc(jersey(p))+'</div><div class="recap-identity"><strong>'+esc(p.name)+'</strong><span>'+esc(SLOTS[i].name)+' · '+esc(p.team)+' · '+season(p.year)+(p.year===2026?' (partial)':'')+'</span></div><div class="recap-rating"><b>'+shownOVR(p)+'</b><small>OVR</small></div></header><dl class="recap-stats">'+stats.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl><p class="recap-note">'+esc(note)+(p.source?' <a href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">Season stats</a>':'')+'</p>'+(joke?'<div class="recap-joke"><span>'+(joke.startsWith('Per D3boards')?'Around the NESCAC':['kubacwalina','willking','devanwilliams','drewlazarre','danasmith','eliasespinosa','jarrelokorougo','grantrobinson','tristandavis','lukerogers','joshuabernstein','tatecowperthwait','davidbrennan'].includes(norm(p.name))?'Player notes':(norm(p.name)==='marcbeginii'&&p.year===2023||['tejasingh','kjneville'].includes(norm(p.name)))?'Season highlight':['nickyjohnson','noahtyson','alexsobel','bencallahangold','scottgyimesi','henryvetter','shaneregan','alexlee','hankmorgan','sampeek','kylebutler','marcbeginii','davidmurray','alexstoddard','afamdiachufusi','jadenbobbett','dylanthoerner','stephbaxter','cooperwirkala','jarronflynn','prestonmaccoux','griffinkornaker','raycuevas','paulippolito','evanflaks'].includes(norm(p.name))?'Career update':norm(p.name)==='dancivello'?'Cacinator universe':'Cacinator universe')+'</span><p>'+esc(joke)+'</p></div>':'')+ballKnowledgeBadge(p)+'</article>';
 }).join('');
 watchBallKnowledgeBadges();
}
function isPerfect(r){return !!r&&r.wins===32&&r.losses===0&&r.champion}
let confettiTimer;
function celebratePerfect(){
 if(!isPerfect(run.result))return;
 const layer=$('championshipConfetti'),hero=$('resultHero');
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 clearTimeout(confettiTimer);
 hero.classList.add('perfect-celebrate');
 const colors=['#eacb71','#f7f6e8','#c34c2f','#306baa','#b8d0ab','#f49c5d'];
 layer.innerHTML=Array.from({length:72},(_,i)=>'<i style="--x:'+((i*71)%101)+'%;--drift:'+((i*43)%301-150)+'px;--size:'+(6+i%6)+'px;--duration:'+(2.1+(i%11)*.11)+'s;--delay:'+((i*17)%70/100)+'s;--spin:'+((i%2?1:-1)*(360+i*13))+'deg;--confetti:'+colors[i%colors.length]+'"></i>').join('');
 layer.hidden=false;
 confettiTimer=setTimeout(()=>{layer.hidden=true;layer.innerHTML='';hero.classList.remove('perfect-celebrate')},4300);
}
function celebrateConference(){
 if(!run.result?.confChamp||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const layer=$('championshipConfetti'),hero=$('resultHero');clearTimeout(confettiTimer);
 hero.classList.add('conference-celebrate');
 const colors=['#ffd571','#f7e6b3','#3e7750','#eab44a'];
 layer.innerHTML=Array.from({length:28},(_,i)=>'<i style="--x:'+((i*71)%101)+'%;--drift:'+((i*17)%51-25)+'px;--size:'+(5+i%5)+'px;--duration:'+(1.3+(i%8)*.11)+'s;--delay:'+((i%6)*.07)+'s;--spin:'+(i%2?-1:1)*(150+i*4)+'deg;--confetti:'+colors[i%colors.length]+'"></i>').join('');
 layer.hidden=false;confettiTimer=setTimeout(()=>{layer.hidden=true;layer.innerHTML='';hero.classList.remove('conference-celebrate')},2400);
}
function resultCaption(r){return isPerfect(r)?'PERFECT NATIONAL CHAMPIONS':r.champion?'NATIONAL CHAMPIONS':r.confChamp?'NESCAC CHAMPIONS':'FINAL RECORD'}
function gameResultPlan(r){
 let index=0;
 return (r.phases||[]).map((phase,phaseIndex)=>({label:phase.name,phaseIndex,games:(phase.games||[]).map(game=>({index:index++,phaseIndex,label:game.label,state:game.win===true?'win':game.win===false?'loss':'unplayed'}))}));
}
function renderGameProgress(r){
 const plan=gameResultPlan(r),labels=['Regular season','NESCAC','NCAA'];
 $('gameProgress').innerHTML=plan.map((phase,i)=>'<div class="game-phase" style="--game-count:'+phase.games.length+'" data-phase="'+i+'"><div class="game-dots">'+phase.games.map(game=>'<span class="game-dot '+game.state+'" data-game-index="'+game.index+'" title="'+esc(game.label+': '+game.state)+'"></span>').join('')+'</div><span class="game-phase-label">'+esc(labels[i]||phase.label)+'</span></div>').join('');
 $('gameProgress').setAttribute('aria-label',r.wins+' wins, '+r.losses+' losses; gold dots are wins, red dots are losses, outlined dots are unplayed.');
}
function revealSeason(r){
 const record=$('finalRecord'),hero=$('resultHero'),progress=$('gameProgress'),summary=$('summary');
 if(!record||!progress||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const plan=gameResultPlan(r),played=plan.flatMap(phase=>phase.games.filter(game=>game.state!=='unplayed'));
 if(!played.length)return;
 const dots=[...progress.querySelectorAll('.game-dot')],caption=hero.querySelector('.result-caption');
 const conf=summary.querySelector('[data-tournament="conference"]'),national=summary.querySelector('[data-tournament="national"]');
 const lastByPhase=new Map();played.forEach((g,i)=>lastByPhase.set(g.phaseIndex,i));
 record.innerHTML='0<span>–</span>0';caption.textContent='SEASON IN PROGRESS';
 hero.classList.add('season-revealing');conf?.classList.add('season-pending');national?.classList.add('season-pending');
 played.forEach(g=>{dots[g.index]?.classList.remove(g.state);dots[g.index]?.classList.add('pending')});
 let threshold=80,previousPhase=0;
 // Sprint through the regular season, then briefly hesitate on the tournament rounds and final dot.
 const timings=played.map((g,i)=>{if(g.phaseIndex!==previousPhase){threshold+=65;previousPhase=g.phaseIndex}threshold+=[16,24,30][g.phaseIndex]??30;if(i===played.length-1)threshold+=60;return threshold});
 let start=null,index=0,wins=0,losses=0;
 const valid=()=>record.isConnected&&run.result===r;
 function tick(now){
  if(!valid())return;
  if(start===null)start=now;
  while(index<played.length&&now-start>=timings[index]){
   const game=played[index],dot=dots[game.index];dot?.classList.remove('pending');dot?.classList.add(game.state,'just-revealed');
   if(game.state==='win')wins++;else losses++;
   if(index===lastByPhase.get(0)&&!lastByPhase.has(1))conf?.classList.remove('season-pending');
   if(index===lastByPhase.get(1)){
    conf?.classList.remove('season-pending');
    if(r.confChamp){caption.textContent='NESCAC CHAMPIONS!';hero.classList.add('conference-clinched');conf?.classList.add('title-clinched')}
   }
   if(index===lastByPhase.get(2))national?.classList.remove('season-pending');
   index++;
  }
  record.innerHTML=wins+'<span>–</span>'+losses;
  if(index<played.length){requestAnimationFrame(tick);return}
  record.innerHTML=r.wins+'<span>–</span>'+r.losses;caption.textContent=resultCaption(r);
  hero.classList.remove('season-revealing');conf?.classList.remove('season-pending');national?.classList.remove('season-pending');
  if(isPerfect(r))celebratePerfect();else if(r.confChamp)celebrateConference();
 }
 function begin(){if(!valid())return;const dialog=$('stewartDialog');if(dialog?.open){dialog.addEventListener('close',begin,{once:true});return}requestAnimationFrame(tick)}
 requestAnimationFrame(begin);
}
function renderResultLineup(){
 $('resultLineup').innerHTML=roster().map((p,i)=>{
  const [base,trim]=jerseyPalette[p.team]||['#24598d','#ffffff'];
  const rating=shownOVR(p);
  return '<article class="result-pick" style="--result-team:'+base+';--result-trim:'+trim+'"><span class="result-pick-role">'+esc(SLOTS[i].short==='6'?'6th':SLOTS[i].short)+'</span>'+draftJersey(p)+'<strong class="result-pick-name">'+esc(p.name)+'</strong><span class="result-pick-meta">'+esc(TEAMS[p.team].abbr)+' ’'+String(Number(p.year)+1).slice(-2)+'</span><span class="result-pick-ovr">'+rating+'<small> OVR</small></span></article>';
 }).join('');
}
function updateResultView(){
 const finished=!!run.result;
 $('resultScoreboard').hidden=!finished;
 $('resultsPanel').hidden=!finished;
 $('lineupPanel').hidden=finished;
}
function seasonChirp(wins,id){
 if(!Number.isInteger(wins)||wins<0||wins>10)return '';
 const lighter=['Oof. Welcome to the NEWMAC.','I’m sure they’ll have successful careers in finance.','Start looking in the portal.','Run it back? 😬'];
 const brutal=['The admissions office has launched an investigation.','Great team GPA, though.','More last names on library buildings than wins.'];
 const pool=wins<=3?[...brutal,...lighter]:lighter;
 return pool[Math.floor(seededRandom('cacinator-season-chirp-v1:'+id)()*pool.length)];
}
function renderResults(){
 const r=run.result,perfect=isPerfect(r),chirp=seasonChirp(r.wins,run.id);
 const conf=postseasonResult(r.phases.find(p=>p.name==='NESCAC tournament'),r.confChamp);
 const nationals=postseasonResult(r.phases.find(p=>p.name==='National tournament'),r.champion);
 $('resultHero').className='results-hero'+(r.champion?' champion':'')+(perfect?' perfect':'')+(r.confChamp?' conference-champion':'');
 $('resultHero').innerHTML='<span class="result-caption">'+resultCaption(r)+'</span><div id="finalRecord" class="final-record" data-record="'+r.wins+'–'+r.losses+'">'+r.wins+'<span>–</span>'+r.losses+'</div>'+(perfect?'<h2>Undefeated. National champions.</h2>':r.champion?'<h2>National champions!</h2>':'')+(chirp?'<h2 class="season-chirp">'+esc(chirp)+'</h2>':'')+(perfect?'<div class="championship-trophy" aria-hidden="true"><div class="trophy-glow"></div><div class="trophy-handles"></div><div class="trophy-cup"><span>32–0</span></div><div class="trophy-stem"></div><div class="trophy-base"></div></div>':'');
 $('summary').innerHTML='<div><span>Team OVR</span><strong id="teamOVR">'+r.rating+'</strong></div><div data-tournament="conference" class="'+(r.confChamp?'tournament-champion':'')+'"><span>NESCAC tournament</span><strong class="postseason-result '+(r.confChamp?'won-title':'')+'">'+esc(conf)+'</strong></div><div data-tournament="national" class="'+(r.champion?'tournament-champion':'')+'"><span>National tournament</span><strong class="postseason-result '+(r.champion?'won-title':'')+'">'+esc(nationals)+'</strong></div>';
 renderGameProgress(r);
}
function renderMode(){const daily=isDaily(),date=dailyDate(),today=saved.dailyRuns[date];$('regularMode').setAttribute('aria-pressed',String(!daily));$('dailyMode').setAttribute('aria-pressed',String(daily));$('dailyModeStatus').textContent=today?.result?'Completed':today?.slots?.some(Boolean)?'In progress':'Today';$('dailyResultLabel').hidden=!(daily&&run.result);$('dailyResultLabel').dataset.date=daily&&run.result?run.dailyDate:'';$('dailyResultLabel').textContent=daily&&run.result?'Daily challenge · '+dailyDateLabel(run.dailyDate):'';$('playAgain').innerHTML=daily?'Play regular <span aria-hidden="true">↻</span>':'New lineup <span aria-hidden="true">↻</span>';$('recapReplay').textContent=daily?'Play regular':'New lineup';}
function render(){renderRoster();renderMode();$('draftPanel').hidden=!!run.result;$('challengeMast').hidden=!!run.result||isDaily();if(run.result){renderResults();renderResultLineup();renderRecap()}else{ballKnowledgeObserver?.disconnect();$('recap').innerHTML='';$('resultLineup').innerHTML='';$('gameProgress').innerHTML='';renderDraft()}updateResultView();updateBallCollectionCount()}
function dismissBallPick(){ $('ballPickPopup').hidden=true; }
function celebrateBallPick(p,index,newDiscovery){
 // A compact non-modal popup stays until acknowledged or the player moves on.
 clearTimeout(toastTimer);
 $('toast').classList.remove('visible');
 const popup=$('ballPickPopup'),banner=$('ballPickBanner');
 banner.classList.remove('ball-knowledge-reveal');
 popup.hidden=true;
 $('ballPickPlayer').textContent=p.name;
 $('ballPickCollection').textContent=(newDiscovery?(isDaily()?'Unlocks on submit':'New discovery'):'Collected')+' · '+ballCollection().size+'/'+BALL_KNOWLEDGE.size;
 popup.hidden=false;
 void popup.offsetWidth;
 banner.classList.add('ball-knowledge-reveal');
 const slot=(run.result?$('resultLineup'):$('roster'))?.children[index];
 slot?.classList.add('ball-pick-locked');
 if(slot)setTimeout(()=>slot.classList.remove('ball-pick-locked'),900);
}
function notify(msg){clearTimeout(toastTimer);const toast=$('toast');toast.textContent=msg;toast.classList.add('visible');toastTimer=setTimeout(()=>toast.classList.remove('visible'),2600)}
$('ballPickDismiss').addEventListener('click',dismissBallPick);
document.querySelectorAll('[data-ball-collection]').forEach(button=>button.addEventListener('click',showBallCollection));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ballPickPopup').hidden&&!document.querySelector('dialog[open]'))dismissBallPick()});
function showHistory(){$('historyContent').innerHTML=saved.runs.length?saved.runs.map(r=>'<div class="history-game"><div><strong>'+r.wins+'–'+r.losses+'</strong><br><span>'+r.rating+' team OVR · '+(r.dailyDate?'Daily '+esc(r.dailyDate):new Date(r.date).toLocaleDateString())+'</span></div><span>'+(r.champion?'National champion':'Completed')+'</span></div>').join(''):'<p>No finished games yet.</p>';$('historyDialog').showModal()}
$('regularMode').addEventListener('click',()=>switchMode('regular'));
$('dailyMode').addEventListener('click',()=>switchMode('daily'));
$('dailyRounds').addEventListener('click',e=>{const c=e.target.closest('[data-daily-clear]');if(c){clearDailyPick(Number(c.dataset.dailyClear));return}const b=e.target.closest('[data-daily-round]');if(b)goDailyRound(Number(b.dataset.dailyRound))});
$('dailyClear').addEventListener('click',()=>clearDailyPick());
$('dailySubmit').addEventListener('click',submitDaily);
$('skipTeam').addEventListener('click',()=>{if(isDaily()||run.result||run.teamSkips<=0||!alternatives('team').length)return;run.teamSkips--;newDraw('team');render()});
$('changeYear').addEventListener('click',()=>{if(isDaily()||run.result||run.yearChanges<=0||!alternatives('year').length)return;run.yearChanges--;newDraw('year');render()});
$('search').addEventListener('input',e=>{query=e.target.value;renderList()});
$('prospects').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)selectPlayer(b.dataset.pick,b.dataset.role)});
$('freeRedraw').addEventListener('click',()=>{if(isDaily()||run.result||availableSlots().length)return;const valid=drawCandidates().filter(d=>availableSlots(d).length);if(!valid.length)return;run.draw=balancedDraw(valid);query='';$('search').value='';persist();render()});
$('newDraft').addEventListener('click',()=>{if(!run.result&&picks().length&&!confirm('Start a new game? Your unfinished draft will be replaced.'))return;makeRun()});
$('playAgain').addEventListener('click',()=>{if(isDaily())switchMode('regular');else makeRun();window.scrollTo({top:0,behavior:'smooth'})});
$('recapReplay').addEventListener('click',()=>$('playAgain').click());
$('recapShare').addEventListener('click',()=>$('shareRun').click());
$('shareRun').addEventListener('click',async()=>{const r=run.result;const message='Cacinator | '+r.wins+'–'+r.losses+' | '+r.rating+' OVR'+' | NCAA: '+postseasonResult(r.phases.find(p=>p.name==='National tournament'),r.champion)+'\n'+roster().map((p,i)=>SLOTS[i].short+' '+p.name+' ('+p.team+' '+season(p.year)+') — '+shownOVR(p)).join('\n')+'\n'+location.href;try{await navigator.clipboard.writeText(message);notify('Result copied.')}catch{notify('Could not copy result.')}});
$('help').addEventListener('click',()=>$('helpDialog').showModal());$('history').addEventListener('click',showHistory);$('ratings').addEventListener('click',()=>$('ratingsDialog').showModal());
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
if(saved.activeMode==='daily'){run=dailyRunFor(dailyDate());persist()}
if(!validRun(run))makeRun();else{let recovered=false;if(!isDaily()||run.result)for(const p of roster())if(recordBallDiscovery(p))recovered=true;if(recovered)persist();render();}


/* Draft motion: presentation only; never changes draw or simulation state. */
(()=>{
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const motion=(el,frames,options)=>{if(el&&!reduced()&&el.animate){for(const a of el.getAnimations())if(a.id==='draft-motion')a.cancel();const a=el.animate(frames,options);a.id='draft-motion';}};
 const timing={duration:600,easing:'cubic-bezier(.2,.75,.25,1)'};
 let previousTeam=$('drawTeam').textContent,previousEra=$('drawEra').textContent;
 let previousSlots=run.slots.slice(),previousResult=!!run.result,previousRunId=run.id;
 const originalRender=render;
 render=function(){
   originalRender();
   const team=$('drawTeam').textContent,era=$('drawEra').textContent;
   if(!run.result){
     if(team!==previousTeam){
       motion($('teamMark'),[{transform:'translateX(-12px) rotate(-9deg) scale(.85)',opacity:.25},{transform:'none',opacity:1}],timing);
       motion($('drawTeam'),[{transform:'translateX(12px)',opacity:0},{transform:'none',opacity:1}],timing);
     }
     if(era!==previousEra)motion($('drawEra'),[{transform:'translateY(-8px)',opacity:0},{transform:'none',opacity:1}],{...timing,duration:450});
     if(team!==previousTeam||era!==previousEra)motion($('prospects'),[{transform:'translateY(7px)',opacity:.35},{transform:'none',opacity:1}],timing);
   }
   run.slots.forEach((id,i)=>{if(id&&id!==previousSlots[i])motion($('roster').children[i],[{transform:'scale(.88)',opacity:.45},{transform:'scale(1.045)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:600,easing:'ease-out'});});
   if(run.result&&!previousResult&&run.id===previousRunId){
     motion($('resultHero'),[{transform:'translateY(10px)',opacity:.3},{transform:'none',opacity:1}],{duration:700,easing:'ease-out'});
     revealSeason(run.result);
   }
   previousTeam=team;previousEra=era;previousSlots=run.slots.slice();previousResult=!!run.result;previousRunId=run.id;
 };
 const style=document.createElement('style');
 style.textContent='@media (prefers-reduced-motion: no-preference){button:not(:disabled){transition:transform 220ms ease,filter 220ms ease}button:not(:disabled):hover{filter:brightness(1.07)}button:not(:disabled):active{transform:scale(.96)}.lineup-slot.empty{transition:border-color 150ms ease}.lineup-slot.empty:hover{border-color:currentColor}}';
 document.head.appendChild(style);
})();

/* Arcade presentation layer; no rating or simulation changes. */
(()=>{
 const colors={'Amherst':'#6335a5','Bates':'#a51e40','Bowdoin':'#20232b','Colby':'#1754c8','Conn. College':'#00618b','Hamilton':'#17499d','Middlebury':'#17456e','Trinity':'#17466b','Tufts':'#236da7','Wesleyan':'#bd203b','Williams':'#6536a0'};
 function tint(el,n){
  if(!el||!Number.isFinite(n))return;
  const pair=n>=95?['#e7c77d','#493500']:n>=90?['#245b40','#fff']:n>=85?['#d3e4bc','#203a0d']:n>=80?['#35618c','#fff']:n>=75?['#d5deed','#26344d']:n>=70?['#edc8a0','#563000']:['#b92d3c','#fff'];
  el.style.setProperty('--rating-bg',pair[0]);el.style.setProperty('--rating-fg',pair[1]);el.classList.toggle('rating-elite',n>=95);
 }
 const prior=render;
 function decorate(){
  if(!run.result){const c=colors[run.draw.team]||TEAMS[run.draw.team].color;$('drawCard').style.setProperty('--team',c);$('draftPanel').style.setProperty('--draw-accent',c);}
  const eligibleSlots=run.result?[]:availableSlots();
  roster().forEach((p,i)=>{const el=$('roster').children[i];if(!el)return;el.classList.toggle('eligible-slot',!p&&eligibleSlots.includes(i));if(p){el.style.setProperty('--slot-team',colors[p.team]||TEAMS[p.team].color);el.classList.toggle('rare-slot',!!p.unicorn||(norm(p.name)==='davidstewart'&&p.team==='Colby'));if(run.result)tint(el.querySelector('.slot-ovr'),shownOVR(p));}});
  if(run.result){document.querySelectorAll('#recap .recap-rating').forEach((el,i)=>{const p=roster()[i];if(p)tint(el,shownOVR(p));});tint($('teamOVR'),run.result.rating);}
 }
 render=function(){prior();decorate();};
 decorate();
})();

$('roster').addEventListener('click',e=>{if(run.result||!window.matchMedia('(max-width:720px)').matches)return;const slot=e.target.closest('.lineup-slot');if(!slot)return;const p=roster()[Array.from($('roster').children).indexOf(slot)];if(p)notify(p.name+' · '+p.team+' · '+season(p.year));});
