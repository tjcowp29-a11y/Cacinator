/* Public daily leaderboard. Free-play and local daily saves remain independent. */
(()=>{
 'use strict';
 const API='https://cacinator.vercel.app/api/leaderboard';
 const DEVICE_KEY='cacinator-rank-device-v1',NAME_KEY='cacinator-rank-nickname-v1',POSTED_KEY='cacinator-rank-receipts-v1';
 const dialog=$('leaderboardDialog'),status=$('rankStatus'),entries=$('rankEntries'),form=$('rankSubmitForm'),receipt=$('rankReceipt');
 let page=1,total=0,pageSize=50,requestId=0,postingDate=null;
 const autoAttempted=new Set(),postErrors=new Map();
 const validName=name=>name===''||/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$/.test(name);
 function get(key){try{return localStorage.getItem(key)||''}catch{return ''}}
 function set(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}
 function receipts(){try{return JSON.parse(get(POSTED_KEY))||{}}catch{return {}}}
 function device(){
  let id=get(DEVICE_KEY);
  if(!/^[a-f0-9-]{36}$/.test(id)){
   id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
   if(!set(DEVICE_KEY,id))throw Error('Enable local storage to submit a daily result.');
  }
  return id;
 }
 function selectedDate(){return $('rankDate').value}
 function localResult(date){const daily=saved.dailyRuns[date];return daily?.result&&daily.slots?.every(Boolean)?daily:null}
 function updateSubmit(){
  const date=selectedDate(),today=dailyDate(),posted=receipts()[date],current=date===today&&localResult(date),posting=postingDate===date;
  form.hidden=!current||!!posted||posting;
  receipt.hidden=!posted;
  if(posted)receipt.textContent='Posted as '+posted.nickname+' · '+posted.wins+'–'+posted.losses+' · '+posted.rating+' OVR'+(posted.nameFallback?' (nickname already taken)':'');
  $('rankSubmit').disabled=posting;
  $('rankSubmit').textContent=postErrors.has(date)?'Retry submission':'Post result';
  $('rankNextDay').disabled=date>=today;
 }
 function updateCta(){
  const btn=$('dailyResultRanks'),note=$('dailyRankStatus');btn.hidden=!(isDaily()&&run.result);note.hidden=btn.hidden;
  if(btn.hidden)return;
  const date=run.dailyDate,p=receipts()[date],posting=postingDate===date,err=postErrors.get(date),expired=date!==dailyDate();
  btn.innerHTML='<span aria-hidden="true">🏆</span> '+(p||expired?'View leaderboard':posting?'Posting result…':err?'Leaderboard · Retry':'View leaderboard');
  note.textContent=p?'Posted as '+p.nickname+(p.nameFallback?' · nickname was taken':''):posting?'Submitting your lineup automatically…':err?err+' Your result is saved; tap the leaderboard to retry.':expired?'':run.rankAutoSubmit?'Ready to submit to the public leaderboard.':'Your saved result can still be posted.';
  note.hidden=!note.textContent;
 }
 function teamColor(team){return TEAMS[team]?.color||'#29543c'}
 function lineupMarkup(entry){
  return '<div class="rank-lineup"><span class="rank-lineup-title">'+(entry.champion?'National champions':entry.confChamp?'NESCAC champions':'Daily lineup')+'</span>'+entry.lineup.map(p=>{
   const current=byId.get(p.id),role=p.role==='6'?'6th':p.role;
   return '<article style="--rank-team:'+teamColor(p.team)+'"><small>'+esc(role)+'</small>'+(current?draftJersey(current):'')+'<strong>'+esc(p.name)+'</strong><small>'+esc(p.team)+' · '+season(p.year)+'</small><b>'+esc(p.ovr)+'</b></article>';
  }).join('')+'</div>';
 }
 function renderRows(data){
  total=data.total;pageSize=data.pageSize;page=data.page;
  const ready=selectedDate()!==dailyDate()||Boolean(localResult(selectedDate()));
  entries.innerHTML=data.entries.length?'<div class="rank-head"><span>Rank</span><span>Player</span><span>Record</span><span>OVR</span></div>'+data.entries.map(p=>{
   const medal=({1:'🥇',2:'🥈',3:'🥉'})[p.rank]||'#'+p.rank;
   const core='<span class="rank-position" aria-label="Rank '+esc(p.rank)+'">'+medal+'</span><strong>'+esc(p.nickname)+'</strong><span class="rank-record">'+p.wins+'–'+p.losses+'</span><span class="rank-ovr">'+p.rating+'</span>';
   return ready?'<details class="rank-entry'+(p.rank===1?' top-rank':'')+'"><summary class="rank-row">'+core+'</summary>'+lineupMarkup(p)+'</details>':'<div class="rank-entry spoiler-locked'+(p.rank===1?' top-rank':'')+'"><div class="rank-row">'+core+'</div></div>';
  }).join(''):'';
  status.textContent=!total?'No results yet. Be the first to post.':total+' '+(total===1?'lineup':'lineups')+' · ranked by wins, then OVR.'+(ready?' Tap a name to see the lineup.':' Lock your daily lineup to reveal today’s picks.');
  $('rankPagination').hidden=total<=pageSize;
  $('rankPage').textContent='Page '+page+' of '+Math.max(1,Math.ceil(total/pageSize));
  $('rankPrevPage').disabled=page<=1;$('rankNextPage').disabled=page*pageSize>=total;
 }
 async function api(url,options){
  const response=await fetch(url,{...options,signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(10000):undefined});
  let data;try{data=await response.json()}catch{throw Error('Leaderboard is not available yet.')}
  if(!response.ok){const err=Error(data.error||'Leaderboard unavailable.');err.code=data.code;throw err}
  return data;
 }
 async function load(){
  const date=selectedDate(),id=++requestId;
  entries.innerHTML='';$('rankPagination').hidden=true;status.textContent='Loading rankings…';updateSubmit();
  try{const data=await api(API+'?date='+encodeURIComponent(date)+'&page='+page);if(id!==requestId)return;renderRows(data);if(postingDate===date&&!receipts()[date])status.textContent='Verifying your lineup…';else if(postErrors.has(date))status.textContent=postErrors.get(date)+' Your result is saved; retry below.'}
  catch(e){if(id===requestId)status.textContent=e.message||'Could not load the leaderboard.'}
 }
 function open(){
  $('rankDate').max=dailyDate();$('rankDate').value=isDaily()?run.dailyDate:dailyDate();
  $('rankNickname').value=localResult(selectedDate())?.rankNickname??get(NAME_KEY);page=1;dialog.showModal();load();
 }
 function changeDay(delta){
  const date=new Date(selectedDate()+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+delta);
  const value=date.toISOString().slice(0,10);if(value>dailyDate())return;
  $('rankDate').value=value;page=1;load();
 }
 $('dailyResultRanks').addEventListener('click',open);
 $('dailyDraftRanks').addEventListener('click',open);
 $('rankDate').addEventListener('change',()=>{if(!selectedDate()||selectedDate()>dailyDate())$('rankDate').value=dailyDate();page=1;load()});
 $('rankPrevDay').addEventListener('click',()=>changeDay(-1));
 $('rankNextDay').addEventListener('click',()=>changeDay(1));
 $('rankPrevPage').addEventListener('click',()=>{if(page>1){page--;load()}});
 $('rankNextPage').addEventListener('click',()=>{if(page*pageSize<total){page++;load()}});
 async function postResult(date,nickname){
  const daily=localResult(date);
  if(!daily||date!==dailyDate()||receipts()[date]||postingDate!==null)return;
  postingDate=date;postErrors.delete(date);updateCta();updateSubmit();
  if(dialog.open&&selectedDate()===date)status.textContent='Verifying lineup…';
  try{
   const {wins,losses,rating}=daily.result,token=device();
   const payload={date,nickname,device:token,slots:daily.slots,expected:{wins,losses,rating}};
   const send=body=>api(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   let data,nameFallback=false;
   try{data=await send(payload)}catch(err){
    if(nickname&&err.code==='nickname_taken'){data=await send({...payload,nickname:''});nameFallback=true}
    else throw err;
   }
   if(data.status==='saved')window.cacAnalytics?.track('leaderboard_submission',{game_mode:'daily'});
   const p=data.entry,all=receipts();all[date]={nickname:p.nickname,wins:p.wins,losses:p.losses,rating:p.rating,nameFallback};
   set(POSTED_KEY,JSON.stringify(all));
   if(dialog.open&&selectedDate()===date){page=1;await load()}
  }catch(err){
   const message=err.message||'Could not post your result.';
   postErrors.set(date,message);
   if(dialog.open&&selectedDate()===date)status.textContent=message+' Your result is saved; retry below.';
  }finally{postingDate=null;updateCta();updateSubmit()}
 }
 function submitLocked(date){
  const daily=localResult(date);
  if(!daily?.rankAutoSubmit||receipts()[date]||autoAttempted.has(date)||date!==dailyDate())return;
  autoAttempted.add(date);const name=String(daily.rankNickname||'').trim();
  return postResult(date,validName(name)?name:'');
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const date=selectedDate(),daily=localResult(date),nickname=$('rankNickname').value.trim();
  if(!daily||date!==dailyDate()||postingDate!==null)return;
  if(!validName(nickname)){status.textContent='Use 2–20 letters, numbers, spaces, dots, underscores or hyphens, or leave blank.';return}
  // Older daily results are never posted until their owner explicitly requests it.
  daily.rankAutoSubmit=true;daily.rankNickname=nickname;set(NAME_KEY,nickname);persist();
  autoAttempted.add(date);await postResult(date,nickname);
 });
 const draftName=$('dailyNickname'),hint=$('dailyNicknameHint');
 draftName.value=get(NAME_KEY);
 draftName.addEventListener('input',()=>{
  const name=draftName.value.trim(),valid=validName(name);
  draftName.setAttribute('aria-invalid',String(!valid));
  hint.textContent=valid?'2–20 letters, numbers, spaces, dots, underscores or hyphens.':'Invalid nickname. Your result will post anonymously unless you fix it.';
  if(valid)set(NAME_KEY,name);
 });
 window.cacLeaderboard={submitLocked};
 const previousRender=render;
 render=function(){previousRender();updateCta()};
 updateCta();
 // Retry an explicitly locked, unposted result after a reload; never auto-post older manual-only results.
 submitLocked(dailyDate());
})();
