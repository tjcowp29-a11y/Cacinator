/* Guess the CAC Player: isolated, deterministic daily challenge. The draft is untouched. */
(function () {
  'use strict';
  const START='2026-12-19', LIMIT=8, DAY=86400000, KEY='cac-guess-v1';
  const FIELDS=[
    {key:'team',label:'School'},{key:'grade',label:'Class',close:1,dir:true},
    {key:'position',label:'Pos'},{key:'height',label:'Height',close:2,dir:true},
    {key:'mpg',label:'MPG',close:3,dir:true},{key:'ppg',label:'PPG',close:2,dir:true},
    {key:'rpg',label:'RPG',close:1,dir:true},{key:'apg',label:'APG',close:1,dir:true}
  ];
  const ABBR={'Amherst':'AMH','Bates':'BAT','Bowdoin':'BOW','Colby':'COL','Conn. College':'CONN','Hamilton':'HAM','Middlebury':'MID','Trinity':'TRIN','Tufts':'TUFTS','Wesleyan':'WES','Williams':'WILL'};
  const SCHOOL_STATES=Object.freeze({'Amherst':'MA','Bates':'ME','Bowdoin':'ME','Colby':'ME','Conn. College':'CT','Hamilton':'NY','Middlebury':'VT','Trinity':'CT','Tufts':'MA','Wesleyan':'CT','Williams':'MA'});
  const CLASSES=['','FR','SO','JR','SR','GR'];
  const ord=d=>Math.floor(Date.parse(d+'T00:00:00Z')/DAY);
  const fromOrd=n=>new Date(n*DAY).toISOString().slice(0,10);
  const isSunday=d=>new Date(d+'T12:00:00Z').getUTCDay()===0;
  function easternDate(now=new Date()){
    const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day;
  }
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
  const REVISED_DATE='2026-12-22';
  const puzzleRevision=date=>date===REVISED_DATE?2:1;
  function eligible(p){return p.mpg>=5&&p.gp*4>=p.teamGames}
  function choose(date,snapshots){
    const sorted=[...snapshots].sort((a,b)=>a.effective.localeCompare(b.effective));
    const s=sorted.filter(x=>x.effective<=date).pop()||sorted[0];
    const pool=s.players.filter(eligible).slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    if(!pool.length)throw new Error('No eligible players');
    const allUsed=new Set(),sundayUsed=new Set();let last=null,answer=null;
    const start=ord(s.effective),stop=Math.max(start,ord(date));
    for(let day=start;day<=stop;day++){
      const d=fromOrd(day),sun=isSunday(d);
      const subset=sun?pool.filter(p=>p.mpg<=15):d===REVISED_DATE?pool.filter(p=>p.mpg>=15):pool;
      if(!subset.length)throw new Error('No eligible Sicko Sunday players');
      let available=subset.filter(p=>!allUsed.has(p.id)&&p.id!==last);
      if(!available.length){
        if(sun){
          available=subset.filter(p=>!sundayUsed.has(p.id)&&p.id!==last);
          if(!available.length){sundayUsed.clear();available=subset.filter(p=>p.id!==last)}
        } else {allUsed.clear();available=subset.filter(p=>p.id!==last)}
      }
      if(!available.length)available=subset;
      answer=available[hash('guess-cac|'+s.effective+'|'+d)%available.length];
      allUsed.add(answer.id);if(sun)sundayUsed.add(answer.id);last=answer.id;
    }
    return {date,revision:puzzleRevision(date),number:Math.max(1,ord(date)-ord(START)+1),sunday:isSunday(date),pool,answer,snapshot:s};
  }
  function resumableRecord(old,puzzle){
    if(old&&old.answer===puzzle.answer.id&&(old.revision??1)===puzzle.revision&&Array.isArray(old.guesses))return old;
    return {answer:puzzle.answer.id,revision:puzzle.revision,guesses:[],silhouetteUsed:false,won:false};
  }
  function clue(guess,answer,f){
    const a=guess[f.key],b=answer[f.key];
    if(a==null||b==null)return {status:'none',direction:''};
    if(a===b)return {status:'exact',direction:''};
    let close=false;
    if(f.key==='team')close=Boolean(SCHOOL_STATES[a]&&SCHOOL_STATES[a]===SCHOOL_STATES[b]);
    if(f.key==='position')close=String(a).split('/').some(x=>String(b).split('/').includes(x));
    if(f.dir)close=Math.abs(a-b)<=f.close+1e-8;
    return {status:close?'close-match':'none',direction:f.dir?(b>a?'↑':'↓'):''};
  }
  function cellValue(p,key){
    const val=p[key];if(val==null)return 'N/A';
    if(key==='team')return ABBR[val]||val;
    if(key==='grade')return CLASSES[val]||'N/A';
    if(key==='height')return Math.floor(val/12)+'′'+val%12+'″';
    if(['mpg','ppg','rpg','apg'].includes(key))return Number(val).toFixed(1);
    return String(val);
  }
  function normalize(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim()}
  function won(record,puzzle){return record.guesses.includes(puzzle.answer.id)}
  function finished(record,puzzle){return won(record,puzzle)||record.guesses.length>=LIMIT}
  function resultReaction(record,puzzle){return won(record,puzzle)&&record.guesses.length<=5?'You know ball.':''}
  function resultText(record,puzzle,url){
    const byId=new Map(puzzle.pool.map(p=>[p.id,p]));
    const lines=record.guesses.map(id=>FIELDS.map(f=>({exact:'🟩','close-match':'🟨',none:'⬛'})[clue(byId.get(id),puzzle.answer,f).status]).join(''));
    return (puzzle.sunday?'SICKO SUNDAY | GUESS THE CAC PLAYER':'GUESS THE CAC PLAYER')+' #'+String(puzzle.number).padStart(3,'0')+'\n'+(won(record,puzzle)?record.guesses.length:'X')+'/8 '+(record.silhouetteUsed?'👤 Silhouette':'👀 No look')+'\n'+lines.join('\n')+'\n'+url;
  }
  function recordsStats(records,date){
    const solved=Object.entries(records).filter(([d,r])=>d<=date&&r.won===true).sort(([a],[b])=>a.localeCompare(b));
    const solvedDates=new Set(solved.map(([d])=>d));
    let streak=0,day=ord(date);if(!solvedDates.has(date))day--;
    while(solvedDates.has(fromOrd(day))){streak++;day--}
    let best=0,run=0,last=-Infinity;
    for(const [d] of solved){const n=ord(d);run=n===last+1?run+1:1;best=Math.max(best,run);last=n}
    const Sundays=solved.filter(([d])=>isSunday(d));
    return {wins:solved.length,streak,best,sundays:Sundays.length,noLook:solved.some(([,r])=>!r.silhouetteUsed),firstSunday:Sundays.some(([,r])=>r.guesses.length===1)};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={START,LIMIT,FIELDS,easternDate,ord,fromOrd,isSunday,choose,puzzleRevision,resumableRecord,clue,cellValue,eligible,resultText,recordsStats,won,finished,resultReaction};return}
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
  let memory={records:{}};
  function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.records&&typeof x.records==='object')return x}catch{}return memory}
  function save(){memory=state;try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
  let state=load(),puzzle,record,selected=null,visible=false;
  function init(){
    state=load();
    const date=easternDate();
    puzzle=choose(date,GUESS_CAC_SNAPSHOTS);
    const old=state.records[date];
    const validIds=new Set(puzzle.pool.map(p=>p.id));
    record=resumableRecord(old,puzzle);
    record.guesses=[...new Set(record.guesses.filter(id=>validIds.has(id)))].slice(0,LIMIT);
    record.won=won(record,puzzle);state.records[date]=record;save();
    selected=null;visible=!!record.silhouetteUsed;$('guessSearch').value='';$('guessOptions').hidden=true;
    $('guessSearchStatus').textContent='';$('guessShareStatus').textContent='';
    render();
  }
  function checkDate(){if(easternDate()!==puzzle.date){init();return false}return true}
  // Keep the silhouette/question mark in place until the actual portrait is ready.
  // The photo wipe and result text animate only on the transition to a finished game.
  function completePortrait(){
    if(!finished(record,puzzle))return;
    const portrait=$('guessPortrait');
    if(portrait.complete&&portrait.naturalWidth){
      portrait.hidden=false;
      $('guessPhotoFrame').classList.add('portrait-ready');
      $('guessPhotoNote').textContent='Official roster photo';
    }
    $('guessHero').classList.add('reveal-ready');
  }
  function renderPhoto(){
    const done=finished(record,puzzle), img=$('guessPhoto'), question=$('guessQuestion'),portrait=$('guessPortrait');
    const maskWanted=done?record.silhouetteUsed:visible;
    const maskSrc=maskWanted?'guess-silhouettes/'+puzzle.answer.asset+'.svg':'';
    if(maskSrc){
      if(img.getAttribute('src')!==maskSrc){img.hidden=true;question.hidden=false;img.src=maskSrc}
      else if(img.complete&&img.naturalWidth){img.hidden=false;question.hidden=true}
    }else{img.removeAttribute('src');img.hidden=true;question.hidden=false}
    $('guessSilhouette').hidden=done;
    $('guessSilhouette').textContent=visible?'Hide silhouette':'Show silhouette';
    if(done){
      const source='guess-portraits/'+puzzle.answer.asset+'.svg';
      portrait.alt=puzzle.answer.name+' roster headshot';
      $('guessPhotoNote').textContent='Revealing player…';
      if(portrait.getAttribute('src')!==source){portrait.hidden=true;portrait.src=source}
      if(portrait.complete&&portrait.naturalWidth)completePortrait();
      // Even if a photo fails, never withhold the answer.
      const day=puzzle.date;
      setTimeout(()=>{if(puzzle.date===day&&finished(record,puzzle))completePortrait()},1250);
    }else{
      portrait.removeAttribute('src');portrait.hidden=true;portrait.alt='';
      $('guessPhotoFrame').classList.remove('portrait-ready');
      $('guessPhotoNote').textContent=record.silhouetteUsed?'Silhouette used':'';
    }
  }
  $('guessPhoto').addEventListener('load',()=>{if($('guessPhoto').getAttribute('src')){$('guessPhoto').hidden=false;$('guessQuestion').hidden=true}});
  $('guessPhoto').addEventListener('error',()=>{$('guessPhoto').hidden=true;$('guessQuestion').hidden=false;if(!finished(record,puzzle))$('guessPhotoNote').textContent='Image unavailable'});
  $('guessPortrait').addEventListener('load',completePortrait);
  $('guessPortrait').addEventListener('error',()=>{if(finished(record,puzzle)){$('guessPortrait').hidden=true;$('guessPhotoNote').textContent='Headshot unavailable';$('guessHero').classList.add('reveal-ready')}});
  function render(animateReveal=false){
    const done=finished(record,puzzle), solved=won(record,puzzle);
    const hero=$('guessHero');
    hero.classList.toggle('is-complete',done);
    hero.classList.toggle('is-solved',done&&solved);
    hero.classList.toggle('animate-reveal',done&&animateReveal);
    hero.classList.remove('reveal-ready');
    if(!done)$('guessPhotoFrame').classList.remove('portrait-ready');
    $('guessHero').classList.toggle('sicko',puzzle.sunday);
    $('guessKicker').textContent=puzzle.sunday?'GUESS THE CAC PLAYER • 5–15 MPG':'2026–27 • DAILY PLAYER';
    $('guessTitle').replaceChildren(document.createTextNode(puzzle.sunday?'SICKO SUNDAY | GUESS THE CAC PLAYER':'GUESS THE CAC PLAYER'),el('span','','.'));
    $('guessSubtitle').hidden=done;
    $('guessSubtitle').textContent='KYP — Know your personnel.';
    $('guessNumber').textContent='Puzzle #'+String(puzzle.number).padStart(3,'0');
    $('guessDate').textContent=new Date(puzzle.date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'});
    $('guessCounter').textContent=record.guesses.length+' of '+LIMIT+' guesses';
    $('guessPips').replaceChildren(...Array.from({length:LIMIT},(_,i)=>el('span','guess-pip'+(i<record.guesses.length?' used':'')+(solved&&i===record.guesses.length-1?' win':''))));
    $('guessForm').hidden=done;$('guessEmpty').hidden=record.guesses.length>0;
    $('guessSubmit').disabled=done||!selected;
    const byId=new Map(puzzle.pool.map(p=>[p.id,p]));
    $('guessRows').replaceChildren(...record.guesses.map((id,i)=>{
      const p=byId.get(id),r=el('article','guess-row'),name=el('div','guess-row-name');
      name.append(el('strong','',p.name),el('span','','#'+(i+1)));r.append(name);
      const cells=el('div','guess-cells');
      FIELDS.forEach(f=>{const c=clue(p,puzzle.answer,f),cell=el('div','guess-cell '+c.status);const value=cellValue(p,f.key);cell.append(el('small','',f.label),el('strong','',value+(c.direction?' '+c.direction:'')));cell.title=f.label+': '+value+' · '+(c.status==='exact'?'Exact match':c.status==='close-match'?(f.key==='team'?'Same state, different school':'Close'):(f.key==='team'?'Different state':'Different'))+(c.direction==='↑'?'; answer is higher':c.direction==='↓'?'; answer is lower':'');cell.setAttribute('aria-label',cell.title);cells.append(cell)});
      r.append(cells);return r;
    }));
    $('guessResult').hidden=!done;
    const reaction=done?resultReaction(record,puzzle):'';
    $('guessResultReaction').textContent=reaction;$('guessResultReaction').hidden=!reaction;
    if(done){
      const a=puzzle.answer;$('guessResultKicker').textContent=solved?'SOLVED IN '+record.guesses.length+'/8':'OUT OF GUESSES';$('guessAnswer').textContent=a.name;$('guessAnswerSchool').textContent=a.team+' · '+CLASSES[a.grade]+' · '+a.position+' · '+cellValue(a,'height');$('guessResultStats').textContent=[['MPG','mpg'],['PPG','ppg'],['RPG','rpg'],['APG','apg']].map(([label,k])=>cellValue(a,k)+' '+label).join(' · ');$('guessSource').href=a.bio;
    }
    renderPhoto();
    const stats=recordsStats(state.records,puzzle.date);
    $('guessStreak').textContent=stats.streak;$('guessBest').textContent=stats.best;$('guessWins').textContent=stats.wins;
    $('guessDataNote').textContent=puzzle.pool.length+' eligible players · Stats through '+puzzle.snapshot.statDate+' · 2026–27';
    renderTrophies(stats);
    window.cacGuessStats?.update({date:puzzle.date,revision:puzzle.revision,done,guesses:[...record.guesses]});
  }
  function renderTrophies(stats){
    const items=[
      ['🏀','Ball Knower','gold','Solve your first daily puzzle.',stats.wins,1],
      ['👀','No Look','silver','Solve without revealing the silhouette.',Number(stats.noLook),1],
      ['🔥','On Fire','orange','Solve three days in a row.',stats.best,3],
      ['🧠','Certified Sicko','purple','Solve your first Sicko Sunday.',stats.sundays,1],
      ['🏆','Bench Mob Historian','emerald','Solve five Sicko Sundays.',stats.sundays,5],
      ['👑','Generational Sicko','gold','Solve a Sicko Sunday in one guess.',Number(stats.firstSunday),1]
    ];
    window.cacTrophyCase.render('guess',items,[stats.wins,stats.streak,stats.best]);
  }
  function select(p){selected=p.id;$('guessSearch').value=p.name;$('guessOptions').hidden=true;$('guessSearchStatus').textContent=p.team+' · '+CLASSES[p.grade];$('guessSubmit').disabled=false}
  function match(){
    const query=normalize($('guessSearch').value);selected=null;$('guessSubmit').disabled=true;
    $('guessOptions').replaceChildren();
    if(!query){$('guessOptions').hidden=true;$('guessSearchStatus').textContent='';return}
    const terms=query.split(/\s+/),matches=puzzle.pool.filter(p=>!record.guesses.includes(p.id)&&terms.every(t=>normalize(p.name).includes(t))).sort((a,b)=>normalize(a.name).localeCompare(normalize(b.name)));
    for(const p of matches.slice(0,10)){const b=el('button','guess-option');b.type='button';b.append(el('span','',p.name),el('small','',p.team));b.addEventListener('click',()=>select(p));$('guessOptions').append(b)}
    if(matches.length===1&&normalize(matches[0].name)===query)select(matches[0]);
    else{$('guessOptions').hidden=!matches.length;$('guessSearchStatus').textContent=matches.length?(matches.length>10?'Showing 10 of '+matches.length+' matches':'Choose a player'):'No unguessed eligible player found.'}
  }
  $('guessSearch').addEventListener('input',match);
  $('guessSearch').addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!$('guessOptions').hidden){e.preventDefault();$('guessOptions').querySelector('button')?.focus()}});
  $('guessOptions').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus()}});
  $('guessForm').addEventListener('submit',e=>{
    e.preventDefault();if(!checkDate()||finished(record,puzzle)||!selected||record.guesses.includes(selected)||!puzzle.pool.some(p=>p.id===selected))return;
    record.guesses.push(selected);record.won=won(record,puzzle);save();selected=null;$('guessSearch').value='';$('guessOptions').hidden=true;$('guessSearchStatus').textContent='';
    const done=finished(record,puzzle);render(done);
    if(done){
      const hero=$('guessHero');hero.focus({preventScroll:true});
      hero.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }else $('guessSearch').focus();
  });
  $('guessSilhouette').addEventListener('click',()=>{if(!checkDate()||finished(record,puzzle))return;visible=!visible;if(visible){record.silhouetteUsed=true;save()}renderPhoto()});
  function shareMessage(){return resultText(record,puzzle,new URL('guess.html',location.href).href)}
  $('guessCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(shareMessage());$('guessShareStatus').textContent='Result copied!'}catch{$('guessShareStatus').textContent='Clipboard unavailable. Try Share on X.'}});
  $('guessX').addEventListener('click',()=>window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(shareMessage()),'_blank','noopener,noreferrer'));
  for(const [id,dialog] of [['guessHelp','guessHelpDialog'],['guessTrophies','guessTrophyDialog'],['guessRecordTrophies','guessTrophyDialog']])$(id).addEventListener('click',()=>$(dialog).showModal());
  document.querySelectorAll('[data-guess-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.guessClose).close()));
  window.addEventListener('storage',e=>{if(e.key===KEY)init()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate()});setInterval(checkDate,30000);
  init();
})();
