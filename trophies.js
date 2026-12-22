/* Persistent career awards. No ratings, odds, draft rules or ranking scores are modified. */
(()=>{
 'use strict';
 const AWARDS=[
  {id:'first-banner',name:'First Banner',icon:'🏆',tone:'gold',measure:'championships',goal:1,description:'Win your first national championship.'},
  {id:'dynasty',name:'Dynasty',icon:'💍',tone:'emerald',measure:'championships',goal:10,description:'Win 10 national championships.'},
  {id:'perfection',name:'Perfection',icon:'👑',tone:'gold',measure:'perfect',goal:1,description:'Finish a perfect 32–0 season.'},
  {id:'unstoppable',name:'Unstoppable',icon:'🔥',tone:'orange',measure:'perfect',goal:5,description:'Go 32–0 five times.'},
  {id:'ball-knower',name:'Ball Knower',icon:'🧠',tone:'purple',measure:'ball',goal:6,description:'Discover 6 elite ball knowledge players.'},
  {id:'deep-cuts',name:'Deep Cuts',icon:'💎',tone:'purple',measure:'ball',goal:12,description:'Discover 12 elite ball knowledge players.'},
  {id:'encyclopedia',name:'Encyclopedia',icon:'🌌',tone:'blue',measure:'ball',goal:BALL_KNOWLEDGE.size,description:'Discover all '+BALL_KNOWLEDGE.size+' elite ball knowledge players.'},
  {id:'cac-regular',name:'CAC Regular',icon:'📅',tone:'emerald',measure:'dailies',goal:7,description:'Complete 7 daily challenges.'},
  {id:'king-of-cac',name:'King of the CAC',icon:'🥇',tone:'gold',measure:'dailyWins',goal:1,description:'Finish alone in first on a finalized daily leaderboard.'},
  {id:'dedicated',name:'Dedicated',icon:'🏀',tone:'copper',measure:'drafts',goal:100,description:'Complete 100 drafts.'},
  {id:'mixer-all-star',name:'Mixer All-Star',icon:'🪩',tone:'silver',measure:'zeroWins',goal:1,description:'Finish a season with zero wins.'},
  {id:'kevin-reeves',name:'Kevin Reeves Award',icon:'🐻‍❄️',tone:'silver',measure:'reeves',goal:5,description:'Complete 5 drafts featuring Kevin Reeves.'}
 ];
 const dialog=$('trophyDialog'),grid=$('trophyGrid'),popup=$('trophyUnlockPopup');
 const previous=saved.trophyProgress;
 const integer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
 const strings=x=>Array.isArray(x)?[...new Set(x.filter(v=>typeof v==='string'&&v.length<=150))]:[];
 const fresh=()=>({version:1,drafts:0,championships:0,perfect:0,zeroWins:0,dailyDates:[],dailyWinDates:[],checkedDailyDates:[],seenIds:[],reevesDraftIds:[],unlocked:{}});
 const state=previous&&previous.version===1?{
  version:1,drafts:integer(previous.drafts),championships:integer(previous.championships),perfect:integer(previous.perfect),zeroWins:integer(previous.zeroWins),
  dailyDates:strings(previous.dailyDates),dailyWinDates:strings(previous.dailyWinDates),checkedDailyDates:strings(previous.checkedDailyDates),seenIds:strings(previous.seenIds),reevesDraftIds:strings(previous.reevesDraftIds),
  unlocked:Object.fromEntries(AWARDS.filter(a=>typeof previous.unlocked?.[a.id]==='string').map(a=>[a.id,previous.unlocked[a.id]]))
 }:fresh();
 saved.trophyProgress=state;
 const seen=new Set(state.seenIds),reevesSeen=new Set(state.reevesDraftIds);
 let queued=[],revealTimer,hideTimer,checking=false;
 function countCompleted(record){
  const result=record?.result||record;
  if(!result||!Number.isInteger(result.wins)||result.wins<0||!Number.isInteger(result.losses)||result.losses<0)return false;
  const date=result.dailyDate||record.dailyDate;
  const id=date?'daily-'+date:record.id;
  if(typeof id!=='string'||!id||seen.has(id))return false;
  seen.add(id);state.seenIds.push(id);state.drafts++;
  if(result.champion)state.championships++;
  if(result.champion&&result.wins===32&&result.losses===0)state.perfect++;
  if(result.wins===0)state.zeroWins++;
  if(typeof date==='string'&&!state.dailyDates.includes(date))state.dailyDates.push(date);
  return true;
 }
 // Track lineup-specific awards independently so retained historical drafts can be backfilled.
 function countReeves(record){
  const result=record?.result||record;
  if(!result||!Number.isInteger(result.wins)||result.wins<0||!Number.isInteger(result.losses)||result.losses<0)return false;
  const slots=record.slots;
  if(!Array.isArray(slots)||slots.length!==6||!slots.every(id=>typeof id==='string'&&id.length>0)||!slots.some(id=>id.split(':').pop().trim().toLowerCase()==='kevin reeves'))return false;
  const date=result.dailyDate||record.dailyDate,id=date?'daily-'+date:record.id;
  if(typeof id!=='string'||!id||reevesSeen.has(id))return false;
  reevesSeen.add(id);state.reevesDraftIds.push(id);return true;
 }
 function importCompleted(record){const completed=countCompleted(record),reeves=countReeves(record);return completed||reeves}
 function metrics(){return {drafts:state.drafts,championships:state.championships,perfect:state.perfect,zeroWins:state.zeroWins,ball:ballCollection().size,dailies:state.dailyDates.length,dailyWins:state.dailyWinDates.length,reeves:state.reevesDraftIds.length}}
 function earnedCount(){return AWARDS.filter(a=>Boolean(state.unlocked[a.id])).length}
 function renderCase(){
  const m=metrics(),count=earnedCount();
  $('trophyCount').textContent=count+'/'+AWARDS.length;$('trophyOverallProgress').max=AWARDS.length;$('trophyOverallProgress').value=count;
  $('trophyDrafts').textContent=m.drafts;$('trophyTitles').textContent=m.championships;$('trophyPerfect').textContent=m.perfect;
  grid.innerHTML=AWARDS.map(a=>{
   const earned=!!state.unlocked[a.id],progress=earned?a.goal:Math.min(a.goal,m[a.measure]||0);
   return '<article class="trophy-card '+(earned?'unlocked':'locked')+'" data-tone="'+a.tone+'" aria-label="'+esc(a.name)+', '+(earned?'unlocked':'locked, '+progress+' of '+a.goal)+'"><div class="trophy-medal-wrap" aria-hidden="true"><div class="trophy-medal"><span>'+a.icon+'</span></div></div><h3>'+esc(a.name)+'</h3><p>'+esc(a.description)+'</p><div class="trophy-card-progress"><progress max="'+a.goal+'" value="'+progress+'" aria-label="'+esc(a.name)+' progress"></progress><span>'+(earned?'✓ Unlocked':progress+' / '+a.goal)+'</span></div></article>';
  }).join('');
 }
 function updateNav(){
  const count=earnedCount();$('trophyNavCount').textContent=count+'/'+AWARDS.length;
  $('trophyNav').setAttribute('aria-label','Trophy case, '+count+' of '+AWARDS.length+' unlocked');
 }
 function hidePopup(){clearTimeout(hideTimer);popup.hidden=true}
 function showQueued(){
  if(!queued.length)return;
  const awards=queued.splice(0),first=awards[0];
  $('trophyUnlockIcon').textContent=first.icon;
  $('trophyUnlockKicker').textContent=awards.length===1?'TROPHY UNLOCKED':awards.length+' TROPHIES UNLOCKED';
  $('trophyUnlockName').textContent=first.name;
  $('trophyUnlockExtra').textContent=awards.length>1?'Also: '+awards.slice(1).map(a=>a.name).join(', '):first.description;
  popup.hidden=true;void popup.offsetWidth;popup.hidden=false;
  clearTimeout(hideTimer);hideTimer=setTimeout(hidePopup,6500);
 }
 function queueAwards(awards,delay){
  if(!awards.length)return;
  queued.push(...awards);clearTimeout(revealTimer);revealTimer=setTimeout(showQueued,delay);
 }
 function sync({announce=false,changed=false,delay=450}={}){
  const m=metrics(),newly=[];
  for(const a of AWARDS)if(!state.unlocked[a.id]&&(m[a.measure]||0)>=a.goal){
   state.unlocked[a.id]=new Date().toISOString();newly.push(a);changed=true;
  }
  if(changed)persist();
  updateNav();if(dialog.open)renderCase();
  if(announce)queueAwards(newly,delay);
 }
 function recordCompletion(record){sync({announce:true,changed:importCompleted(record),delay:1050})}
 function recordDiscovery(){sync({announce:true,delay:450})}
 function readReceipts(){try{const r=JSON.parse(localStorage.getItem('cacinator-rank-receipts-v1')||'{}');return r&&typeof r==='object'&&!Array.isArray(r)?r:{}}catch{return {}}}
 async function checkDailyWinner(){
  if(checking||state.unlocked['king-of-cac'])return;
  const today=dailyDate(),receipts=readReceipts(),verified=new Set(state.checkedDailyDates);
  const dates=Object.keys(receipts).filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<today&&!verified.has(date)&&receipts[date]?.nickname).sort().reverse().slice(0,5);
  if(!dates.length)return;
  checking=true;$('trophySyncNote').textContent='Checking completed daily leaderboards…';
  try{
   const results=await Promise.all(dates.map(async date=>{
    try{
     const response=await fetch('https://cacinator.vercel.app/api/leaderboard?date='+encodeURIComponent(date)+'&page=1',{signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(8000):undefined,cache:'no-store'});
     if(!response.ok)return null;
     const data=await response.json();
     if(data.date!==date||!Array.isArray(data.entries)||!data.entries.length||!Number.isInteger(data.total)||data.total<1)return null;
     const first=data.entries[0],mine=receipts[date];
     const outright=first.rank===1&&(data.total===1||(data.entries.length>=2&&data.entries[1].rank!==1));
     const won=outright&&first.nickname===mine.nickname&&first.wins===mine.wins&&first.losses===mine.losses&&first.rating===mine.rating;
     return {date,won};
    }catch{return null}
   }));
   let changed=false;
   for(const result of results){
    if(!result)continue;
    if(!state.checkedDailyDates.includes(result.date)){state.checkedDailyDates.push(result.date);changed=true}
    if(result.won&&!state.dailyWinDates.includes(result.date)){state.dailyWinDates.push(result.date);changed=true}
   }
   sync({announce:true,changed,delay:500});
  }finally{checking=false;$('trophySyncNote').textContent='Achievements are saved on this browser. Daily leaderboard awards are verified after the day ends.'}
 }
 function openCase(){hidePopup();renderCase();if(!dialog.open)dialog.showModal();checkDailyWinner()}
 $('trophyNav').addEventListener('click',openCase);
 $('trophyUnlockView').addEventListener('click',openCase);
 $('trophyUnlockDismiss').addEventListener('click',hidePopup);
 window.cacTrophies={recordCompletion,recordDiscovery};
 // Migrate the retained run history and every saved daily. Future drafts accumulate beyond the 100-run history cap.
 let changed=!previous||previous.version!==1||!Array.isArray(previous.reevesDraftIds);
 for(const r of Array.isArray(saved.runs)?saved.runs:[])changed=importCompleted(r)||changed;
 for(const r of Object.values(saved.dailyRuns||{}))if(r?.result)changed=importCompleted(r)||changed;
 if(saved.run?.result)changed=importCompleted(saved.run)||changed;
 sync({changed});
 checkDailyWinner();
 window.addEventListener('focus',checkDailyWinner);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkDailyWinner()});
})();
