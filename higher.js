/* CAC Higher or Lower — deterministic selection, real season averages, separate saved progress. */
(function(){
'use strict';
const CATEGORIES=[
 {key:'ppg',label:'PPG',name:'points per game',short:'points',close:30},
 {key:'rpg',label:'RPG',name:'rebounds per game',short:'rebounds',close:15},
 {key:'apg',label:'APG',name:'assists per game',short:'assists',close:9},
 {key:'mpg',label:'MPG',name:'minutes per game',short:'minutes',close:40}
];
const STREAK_AWARDS=[
 ['🏀','You Know Ball','copper',5,'You know ball.'],
 ['🔥','Heat Check','orange',10,'Heat check.'],
 ['📚','Box Score Scholar','blue',15,'Box score scholar.'],
 ['🧠','CAC Historian','purple',25,'CAC historian.'],
 ['👑','CAC Sicko','gold',40,'Certified CAC sicko.']
];
function trophyItems(best={}){
 const streak=Number(best.all)||0;
 const categories=CATEGORIES.filter(c=>(Number(best[c.key])||0)>=10).length;
 return [...STREAK_AWARDS.map(([icon,name,tone,goal])=>[icon,name,tone,'Get '+goal+' comparisons correct in a row.',streak,goal]),
  ['🎯','KYP','silver','Get a streak of 10 in each stat category.',categories,CATEGORIES.length]];
}
function milestoneFor(streak){return STREAK_AWARDS.find(a=>a[3]===streak)?.[4]||''}
const COLORS={'Amherst':'#633399','Bates':'#881c36','Bowdoin':'#292b2e','Colby':'#155187','Conn. College':'#044e72','Hamilton':'#164d91','Middlebury':'#123e68','Trinity':'#154b6b','Tufts':'#2d6886','Wesleyan':'#9c253c','Williams':'#542785'};
const START='2026-12-20',KEY='cac-higher-v1';
const CAT=Object.fromEntries(CATEGORIES.map(c=>[c.key,c]));
const formatValue=n=>(n/10).toFixed(1);
const season=y=>y+'–'+String(y+1).slice(-2);
function easternDate(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function random(s){let a=hash(s);return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=t+Math.imul(t^(t>>>7),61|t)^t;return ((t^(t>>>14))>>>0)/4294967296}}
function identity(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(?:jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z0-9]/g,'')}
function primaryPosition(p){return (p||'').toUpperCase().trim().charAt(0)||'?'}
function percentile(value,list){
 let below=0,equal=0;for(const x of list){if(x<value)below++;else if(x===value)equal++}
 return (below+equal/2)/Math.max(1,list.length);
}
function poolFromRows(rows){
 const pool=rows.map(([id,name,team,year,position,gp,mpg,ppg,rpg,apg,source])=>({id,name,team,year,position,gp,mpg,ppg,rpg,apg,source,who:identity(name),primary:primaryPosition(position),outliers:{},ranks:{}}))
 .filter(p=>p.gp>0&&CATEGORIES.every(c=>Number.isFinite(p[c.key])&&p[c.key]>=0)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const groups=new Map();for(const p of pool){if(!groups.has(p.primary))groups.set(p.primary,[]);groups.get(p.primary).push(p)}
 const distributions=new Map([...groups].map(([pos,players])=>[pos,Object.fromEntries(CATEGORIES.map(c=>[c.key,players.map(p=>p[c.key])]))]));
 const medianPPG=[...pool].sort((a,b)=>a.ppg-b.ppg)[Math.floor(pool.length/2)]?.ppg??50;
 for(const p of pool){
   for(const c of CATEGORIES)p.ranks[c.key]=percentile(p[c.key],distributions.get(p.primary)[c.key]);
   // Favor the stats that run counter to typical roles. All players stay eligible.
   p.outliers.rpg=p.primary==='G'&&p.ranks.rpg>=.79?1+p.ranks.rpg:0;
   p.outliers.apg=['F','C'].includes(p.primary)&&p.ranks.apg>=.80?1+p.ranks.apg+(p.primary==='C'?.35:0):0;
   p.outliers.ppg=p.ranks.ppg>=.90?1+p.ranks.ppg+(p.primary==='C'?.18:0):0;
   p.outliers.mpg=p.ranks.mpg>=.76&&p.ppg<=medianPPG?1+p.ranks.mpg:p.ranks.mpg>=.96?1:0;
 }
 return pool;
}
function snapshotFor(date,snapshots){return snapshots.filter(s=>s.effective<=date).sort((a,b)=>a.effective.localeCompare(b.effective)).pop()||snapshots[0]}
function weighted(items,rng,weight=()=>1){
 let total=0;const weights=items.map(p=>{const n=Math.max(0,weight(p));total+=n;return n});
 if(!items.length)return null;if(!total)return items[Math.floor(rng()*items.length)];
 let draw=rng()*total;for(let i=0;i<items.length;i++){draw-=weights[i];if(draw<0)return items[i]}return items[items.length-1];
}
function bucketFor(x){return x<.50?'close':x<.80?'outlier':x<.95?'moderate':'obvious'}
function pairOutlier(a,b,cat){
 const strength=Math.max(a.outliers[cat]||0,b.outliers[cat]||0);
 return strength*(a.primary!==b.primary?1.45:1);
}
function selectChallenger(pool,anchor,category,used,rng){
 const c=CAT[category],type=bucketFor(rng()),all=pool.filter(p=>p.who!==anchor.who);
 const usedSet=new Set(used);
 let avail=all.filter(p=>!usedSet.has(p.who));
 // Long streaks exhaust unique names gracefully. Never immediately repeat the same person.
 if(!avail.length){const recent=new Set(used.slice(-12));avail=all.filter(p=>!recent.has(p.who));if(!avail.length)avail=all;}
 const gap=p=>Math.abs(p[category]-anchor[category]);
 const close=avail.filter(p=>gap(p)<=c.close);
 const moderate=avail.filter(p=>gap(p)>c.close&&gap(p)<=2*c.close);
 const outliers=avail.filter(p=>gap(p)<=2*c.close&&pairOutlier(anchor,p,category)>0);
 let obvious=avail.filter(p=>gap(p)>2*c.close&&gap(p)<=3.5*c.close);
 if(!obvious.length)obvious=avail.filter(p=>gap(p)>2*c.close);
 const tieWeight=p=>gap(p)===0?.28:1;
 const pick=(arr,w)=>weighted(arr,rng,p=>tieWeight(p)*(w?w(p):1));
 let selected=null,actual=type;
 if(type==='outlier')selected=pick(outliers,p=>pairOutlier(anchor,p,category)*(1+1/(1+gap(p)/c.close)));
 else if(type==='close')selected=pick(close,p=>1+1/(1+gap(p)/c.close));
 else if(type==='moderate')selected=pick(moderate);
 else selected=pick(obvious,p=>1/(1+gap(p)/c.close));
 if(!selected){
   actual='close';selected=pick(close);
   if(!selected){actual='outlier';selected=pick(outliers,p=>pairOutlier(anchor,p,category))}
   if(!selected){actual='moderate';selected=pick(moderate)}
   if(!selected){actual='nearest';const ranked=avail.slice().sort((a,b)=>gap(a)-gap(b));selected=pick(ranked.slice(0,Math.min(8,ranked.length)))}
 }
 return {player:selected,type:actual,requested:type,gap:selected?gap(selected):NaN};
}
function makeRun(mode,seed,pool,snapshotDate){
 if(pool.length<2)throw new Error('Not enough verified player seasons');
 const rng=random(seed+'|start'),category=CATEGORIES[Math.floor(rng()*CATEGORIES.length)].key;
 const a=weighted(pool,rng,p=>1+(p.outliers[category]||0)*.45);
 const next=selectChallenger(pool,a,category,[a.who],rng);
 return {mode,seed,snapshotDate,category,anchor:a.id,challenger:next.player.id,matchType:next.type,used:[a.who,next.player.who],round:1,streak:0,phase:'question',history:[]};
}
// Short, handmade reveal lines. Never expose them before the answer.
// Exact seasons are required for teammate jokes; wins refer to the stat, not the guess.
function isDbsMatchup(a,b,c){
 if(a[c]===b[c]||Math.abs(a[c]-b[c])<2)return false;
 const w=a[c]>b[c]?a:b,l=w===a?b:a;
 return (c==='rpg'&&w.primary==='G'&&['F','C'].includes(l.primary)&&w.rpg>=50&&w.ranks.rpg>=.79)||
 (c==='apg'&&['F','C'].includes(w.primary)&&l.primary==='G'&&w.apg>=20&&w.ranks.apg>=.80)||
 (c==='ppg'&&w.ppg>=80&&w.mpg+60<=l.mpg)||
 (c==='mpg'&&w.mpg>=230&&w.ppg<=70&&l.ppg>=90);
}
function isKypMatchup(a,b,c){
 const gap=Math.abs(a[c]-b[c]);
 return gap>0&&gap<=({ppg:10,rpg:5,apg:3,mpg:10}[c]||0);
}
function commentaryFor(a,b,run){
 const c=run.category,delta=b[c]-a[c],winner=delta>0?b:delta<0?a:null,loser=delta>0?a:delta<0?b:null;
 const pro=p=>p&&['hankmorgan','sampeek'].includes(p.who);
 const candidates=[];
 const add=(key,text)=>candidates.push({key,text});
 // Equivalent large misses in each category (stats are stored as tenths).
 if(run.phase==='over'&&Math.abs(delta)>=({ppg:40,rpg:20,apg:12,mpg:55}[c]||Infinity))add('dbs-miss','DBS. Don’t be surprised.');
 const lowAssists=c==='apg'&&a.apg<11&&b.apg<11;
 const lowRebounds=c==='rpg'&&a.rpg<10&&b.rpg<10;
 const gettings=[a,b].find(p=>p.who==='trumanngettings');
 if(gettings&&['apg','rpg'].includes(c)){
   const stat=c==='apg'?'assists':'rebounds',comparison=delta===0?'the same number of':gettings===winner?'more':'fewer';
   add('gettings-'+comparison+'-'+c,'Trumann is Gettings '+comparison+' '+stat+'.'+(lowAssists?' Swing the rock, fellas.':''));
 }
 if(lowAssists) add('swing-rock',hash((run.seed||'')+'|'+run.round+'|low-assists')%2?'Swing the rock, fellas.':'Ballhogs.');
 if(lowRebounds) add('crash-glass',hash((run.seed||'')+'|'+run.round+'|low-rebounds')%2?'Somebody crash the glass!':'Box out, fellas.');
 if(pro(a)&&pro(b))add('pro-matchup','This matchup deserves a G League contract.');
 if(pro(winner))add(winner.who+'-win',winner.who==='hankmorgan'?'The G League scouts liked what they saw.':'Turns out the professional scouts knew ball.');
 if(pro(loser)&&!pro(winner))add('pro-upset','Even the pros aren’t safe in the CAC.');
 for(const p of [b,a]){
   if(c==='apg'&&p.team==='Bowdoin'&&[2024,2025].includes(p.year)&&p.who!=='raycuevas'&&p.apg>=24)
     add('cuevas','Having Ray Cuevas to pass to certainly doesn’t hurt.');
   if(c==='rpg'&&p.who==='tristandavis'&&p.team==='Trinity'&&[2024,2025].includes(p.year)&&p.rpg>=45)
     add('davis-vetter','Someone had to be ready for the Vetter misses.');
   if(p.who==='masondawkins'&&p.team==='Bowdoin'&&p.year===2026&&['ppg','rpg','apg'].includes(c)&&p===winner)
     add('dawkins-ft','Just don’t ask about the free throws.');
 }
 if(isDbsMatchup(a,b,c)&&hash((run.seed||'')+'|'+run.round+'|dbs')%3!==0)add('dbs','DBS. Don’t be surprised.');
 if(run.phase==='correct'&&isKypMatchup(a,b,c)&&hash((run.seed||'')+'|'+run.round+'|kyp')%3===0)add('kyp','KYP. Know your personnel.');
 const recent=new Set(run.history.slice(-10).map(h=>h.comment?.key).filter(Boolean));
 const special=candidates.find(x=>!recent.has(x.key));
 if(special)return special;
 const rng=random((run.seed||'')+'|comment|'+run.round);
 if(rng()>=.18)return null;
 if(run.phase==='correct'&&Math.abs(delta)===1)add('one-tenth','Generational ball knowledge.');
 if(winner&&loser&&winner.mpg+50<loser.mpg&&c!=='mpg')add('role-upset','The box score doesn’t care about your résumé.');
 if(c==='rpg'&&winner?.primary==='G'&&winner.rpg>=65)add('guard-rebounds','Apparently nobody told him he’s a guard.');
 if(c==='mpg'&&winner&&loser&&Math.abs(delta)>=80)add('water-break',loser.name+' might need to bring '+winner.name+' a water after all those minutes.');
 if(c==='mpg'&&winner?.mpg>=330)add('minutes','Did this guy ever come off the floor?');
 if(c==='apg'&&winner?.apg>=40)add('assists','Somebody’s making the whole team look good.');
 if(run.phase==='correct'&&Math.abs(delta)<=CAT[c].close){
   const closeLines=[['sicko-guess','That’s a sicko-level guess.'],['group-chat','Send that one to the group chat.'],['coin-flip','That was a 50/50 ball.'],['scouting-report','Somebody’s got the scouting report.']];
   const available=closeLines.filter(([key])=>!recent.has(key));if(available.length){const [key,line]=available[Math.floor(rng()*available.length)];add(key,line)}
 }
 if(run.phase==='over'&&Math.abs(delta)<=2)add('close-loss','Brutal. That’s a rounding-error kind of loss.');
 return candidates.find(x=>!recent.has(x.key))||null;
}
function answerRun(run,lookup,direction){
 if(run.phase!=='question'||!['higher','lower'].includes(direction))return false;
 const a=lookup.get(run.anchor),b=lookup.get(run.challenger);if(!a||!b)return false;
 const diff=b[run.category]-a[run.category],correct=diff===0||(diff>0&&direction==='higher')||(diff<0&&direction==='lower');
 if(correct)run.streak++;
 run.history.push({anchor:a.id,challenger:b.id,direction,correct,tie:diff===0});
 run.phase=correct?'correct':'over';run.tie=diff===0;run.direction=direction;
 const line=commentaryFor(a,b,run);if(line)run.history.at(-1).comment=line;return true;
}
function advanceRun(run,pool,lookup){
 if(run.phase!=='correct')return false;
 const anchor=lookup.get(run.challenger);if(!anchor)return false;
 const rng=random(run.seed+'|'+(run.round+1));
 const next=selectChallenger(pool,anchor,run.category,run.used,rng);if(!next.player)return false;
 run.anchor=anchor.id;run.challenger=next.player.id;run.matchType=next.type;run.used.push(next.player.who);run.round++;run.phase='question';run.tie=false;run.direction=null;return true;
}
function shareText(run,url){
 const category=CAT[run.category];
 return 'CAC HIGHER OR LOWER'+(run.mode==='daily'?' · DAILY '+run.seed.replace('daily-',''):'')+'\n'+category.label+' · '+run.streak+' correct in a row 🏀\n'+run.history.slice(-24).map(h=>h.correct?'🟩':'🟥').join('')+'\n'+url;
}
function validRun(run,lookup){return Boolean(run&&CAT[run.category]&&lookup.has(run.anchor)&&lookup.has(run.challenger)&&Array.isArray(run.used)&&Array.isArray(run.history)&&['question','correct','over'].includes(run.phase))}
if(typeof module!=='undefined'&&module.exports){module.exports={CATEGORIES,START,easternDate,formatValue,season,hash,random,identity,poolFromRows,snapshotFor,bucketFor,pairOutlier,selectChallenger,makeRun,answerRun,advanceRun,shareText,validRun,commentaryFor,isDbsMatchup,isKypMatchup,trophyItems,milestoneFor};return}
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const pools=new Map();
function poolFor(s){if(!pools.has(s.effective)){const pool=poolFromRows(s.rows);pools.set(s.effective,{pool,lookup:new Map(pool.map(p=>[p.id,p]))})}return pools.get(s.effective)}
let memory={mode:'classic',classic:null,daily:{},best:{all:0,ppg:0,rpg:0,apg:0,mpg:0}};
function load(){
 try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.daily&&x.best)return x}catch{}return memory;
}
let state=load(),run,pool,lookup,snapshot,date,autoTimer=null,numberFrame=null;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function stopAuto(){if(autoTimer!==null)clearTimeout(autoTimer);autoTimer=null;$('higherAutoProgress').hidden=true;}
function cancelNumber(){if(numberFrame!==null)cancelAnimationFrame(numberFrame);numberFrame=null}
function scheduleAuto(){
 stopAuto();
 if(state.autoNext===false||run.phase!=='correct'||document.hidden||document.querySelector('dialog[open]')||$('higherFeedback').contains(document.activeElement))return;
 const current=run,round=run.round,delay=run.history.at(-1)?.comment||!$('higherMilestone').hidden?3400:2300;
 const progress=$('higherAutoProgress');progress.hidden=false;progress.style.setProperty('--auto-duration',delay+'ms');
 progress.classList.remove('running');void progress.offsetWidth;progress.classList.add('running');
 autoTimer=setTimeout(()=>{autoTimer=null;if(run===current&&run.round===round&&run.phase==='correct'&&!document.hidden&&!document.querySelector('dialog[open]'))onNext();},delay);
}
function countReveal(value){
 cancelNumber();if(reducedMotion.matches)return;
 const target=$('higherMysteryValue'),start=performance.now(),duration=330;
 // Keep accessible text stable while the visual digits count.
 target.setAttribute('aria-label',formatValue(value));
 function tick(now){const t=Math.min(1,(now-start)/duration);target.textContent=formatValue(Math.round(value*(1-Math.pow(1-t,3))));if(t<1)numberFrame=requestAnimationFrame(tick);else{numberFrame=null;target.textContent=formatValue(value)}}
 numberFrame=requestAnimationFrame(tick);
}
function persist(){memory=state;try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function classicSeed(){return 'classic-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function getSnapshot(effective){return CAC_HIGHER_SNAPSHOTS.find(s=>s.effective===effective)||snapshotFor(date,CAC_HIGHER_SNAPSHOTS)}
function useSnapshot(s){snapshot=s;({pool,lookup}=poolFor(s))}
function init(){
 stopAuto();cancelNumber();date=easternDate();state=load();let mode=state.mode==='daily'?'daily':'classic';state.mode=mode;
 const candidate=mode==='daily'?state.daily[date]:state.classic;
 const selectedSnapshot=candidate?getSnapshot(candidate.snapshotDate):snapshotFor(date,CAC_HIGHER_SNAPSHOTS);
 useSnapshot(selectedSnapshot);
 if(validRun(candidate,lookup))run=candidate;
 else {run=makeRun(mode,mode==='daily'?'daily-'+date:classicSeed(),pool,snapshot.effective);if(mode==='daily')state.daily[date]=run;else state.classic=run}
 persist();render();scheduleAuto();
}
function checkDate(){if(easternDate()!==date){init();return false}return true}
function renderCard(prefix,p,category,show){
 const card=$('higher'+prefix);card.style.setProperty('--school-color',COLORS[p.team]||'#31533b');
 $('higher'+prefix+'School').textContent=p.team;
 $('higher'+prefix+'Position').textContent=p.position||'—';
 $('higher'+prefix+'Year').textContent=season(p.year);
 $('higher'+prefix+'Year').setAttribute('aria-label','Season '+season(p.year));
 $('higher'+prefix+'Name').textContent=p.name;
 $('higher'+prefix+'Value').textContent=show?formatValue(p[category.key]):'?';
 $('higher'+prefix+'Unit').textContent=category.label;
 $('higher'+prefix+'Value').removeAttribute('aria-label');
 const photo=$('higher'+prefix+'Photo'),src=typeof CAC_HIGHER_PORTRAITS!=='undefined'?CAC_HIGHER_PORTRAITS[p.id]:null;
 $('higher'+prefix+'Initials').textContent=p.name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 if(photo.dataset.player!==p.id){
   photo.dataset.player=p.id;photo.hidden=true;photo.removeAttribute('src');
   if(src)photo.src=src;
 }

}
function render(animate=false){
 const a=lookup.get(run.anchor),b=lookup.get(run.challenger),category=CAT[run.category],revealed=run.phase!=='question',daily=run.mode==='daily';
 $('higherAuto').checked=state.autoNext!==false;
 $('higherClassic').setAttribute('aria-pressed',String(!daily));$('higherDaily').setAttribute('aria-pressed',String(daily));
 $('higherStreak').textContent=run.streak;$('higherBest').textContent=state.best.all||0;
 $('higherCategoryBestLabel').textContent=category.label+' BEST';$('higherCategoryBest').textContent=state.best[category.key]||0;
 $('higherPrompt').textContent=({ppg:'Who scored more?',rpg:'Who had more boards?',apg:'Who had more assists?',mpg:'Who played more?'})[category.key];
 $('higherCategory').textContent=category.label;$('higherRound').textContent='Matchup '+run.round;
 $('higherDailyLabel').hidden=!daily;$('higherDailyLabel').textContent=daily?'Daily challenge · '+new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}):'';
 renderCard('Known',a,category,true);renderCard('Mystery',b,category,revealed);
 const challenger=$('higherMystery');challenger.classList.toggle('is-revealed',revealed);challenger.classList.toggle('is-right',run.phase==='correct');challenger.classList.toggle('is-wrong',run.phase==='over');challenger.classList.toggle('reveal-animation',animate&&revealed);
 $('higherQuestionText').hidden=revealed;$('higherQuestionText').textContent='Higher or lower than '+formatValue(a[category.key])+' '+category.label+'?';
 $('higherChoices').hidden=revealed;$('higherUp').disabled=revealed;$('higherDown').disabled=revealed;
 $('higherFeedback').hidden=!revealed;$('higherAfter').hidden=!revealed;$('higherNext').hidden=run.phase!=='correct';$('higherOverActions').hidden=run.phase!=='over';
 $('higherNew').hidden=daily;$('higherDailyComplete').hidden=!daily;
 $('higherShareStatus').textContent='';
 if(revealed){
   const av=a[category.key],bv=b[category.key],delta=bv-av,correct=run.phase==='correct',feedback=$('higherFeedback');
   feedback.classList.toggle('right',correct);feedback.classList.toggle('wrong',!correct);
   $('higherOutcome').textContent=correct?(run.tie?'TIE — THAT COUNTS!':'CORRECT! +1'):'STREAK OVER · '+run.streak;
   $('higherComparison').textContent=delta===0?a.name+' and '+b.name+' both averaged '+formatValue(av)+' '+category.label+'.':b.name+' averaged '+formatValue(bv)+' '+category.label+' — '+formatValue(Math.abs(delta))+' '+(delta>0?'more':'fewer')+' than '+a.name+'.';
   const line=run.history.at(-1)?.comment;
   $('higherCommentary').hidden=!line;$('higherCommentary').textContent=line?.text||'';
   const milestone=correct?milestoneFor(run.streak):'';
   $('higherMilestone').hidden=!milestone;$('higherMilestone').textContent=milestone;
   const unusual=[a,b].filter(p=>p.outliers[category.key]>0).sort((x,y)=>y.outliers[category.key]-x.outliers[category.key])[0];
   $('higherOutlier').hidden=!unusual||run.matchType!=='outlier';
   if(unusual&&run.matchType==='outlier')$('higherOutlier').textContent=category.key==='mpg'&&unusual.outliers.mpg>1?unusual.name+' averaged '+formatValue(unusual.mpg)+' MPG despite scoring '+formatValue(unusual.ppg)+' PPG.':unusual.name+' ranks in the top '+Math.max(1,Math.ceil((1-unusual.ranks[category.key])*100))+'% of '+({G:'guards',F:'forwards',C:'centers'}[unusual.primary]||'players at his position')+' in this database for '+category.label+'.';
   const sources=new Map([a,b].filter(p=>/^https?:\/\//i.test(p.source)).map(p=>[p.source,p.team+' '+season(p.year)]));
   $('higherSources').replaceChildren(...[...sources].map(([url,label])=>{const link=el('a','',label+' stats');link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link}));
 }
 $('higherDataNote').textContent=pool.length+' player-seasons · 2021–22 through 2026–27 · Cacinator stats';
 $('higherCategoryRecords').replaceChildren(...CATEGORIES.map(c=>{const d=el('div');d.append(el('strong','',state.best[c.key]||0),el('span','',c.label));return d}));
 renderTrophies();
}
function onAnswer(direction){
 if(!checkDate()||!answerRun(run,lookup,direction))return;
 const oldBest=state.best.all||0;
 state.best.all=Math.max(state.best.all||0,run.streak);
 state.best[run.category]=Math.max(state.best[run.category]||0,run.streak);
 persist();render(true);countReveal(lookup.get(run.challenger)[run.category]);
 if(run.phase==='correct'){
   $('higherStreak').classList.remove('score-pop');void $('higherStreak').offsetWidth;$('higherStreak').classList.add('score-pop');
   if(run.streak>oldBest&&run.streak>1&&!run.bestCelebrated){run.bestCelebrated=true;persist();const m=$('higherMilestone');m.hidden=false;m.textContent=(m.textContent?m.textContent+' · ':'')+'New personal best!';}
   $('higherNext').focus({preventScroll:true});scheduleAuto();
 }else $('higherCopy').focus({preventScroll:true});
}
function onNext(){
 stopAuto();cancelNumber();if(!checkDate())return;
 const old=$('higherMystery').getBoundingClientRect(),focused=document.activeElement;
 if(!advanceRun(run,pool,lookup))return;
 persist();render();
 if(!reducedMotion.matches){
   const known=$('higherKnown'),now=known.getBoundingClientRect(),mystery=$('higherMystery');
   known.animate([{transform:'translate('+(old.left-now.left)+'px,'+(old.top-now.top)+'px)',zIndex:3},{transform:'translate(0,0)',zIndex:3}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});
   mystery.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:310,easing:'ease-out'});
 }
 if(focused===document.body||$('higherMatchup').contains(focused)||$('higherAfter').contains(focused))$('higherUp').focus({preventScroll:true});
}
function onNew(){
 if(run.mode!=='classic')return;
 stopAuto();cancelNumber();useSnapshot(snapshotFor(easternDate(),CAC_HIGHER_SNAPSHOTS));run=makeRun('classic',classicSeed(),pool,snapshot.effective);state.classic=run;persist();render();$('higherUp').focus({preventScroll:true});
}
function switchMode(mode){if(state.mode===mode){checkDate();return}state.mode=mode;persist();init()}
function renderTrophies(){
 const best=state.best.all||0,items=trophyItems(state.best);
 const dailyBest=Object.values(state.daily).reduce((high,r)=>Math.max(high,Number(r?.streak)||0),0);
 const categories=CATEGORIES.filter(c=>(state.best[c.key]||0)>0).length;
 window.cacTrophyCase.render('higher',items,[best,dailyBest,categories]);
}
function message(){return shareText(run,new URL('higher.html',location.href).href)}
for(const prefix of ['Known','Mystery']){
 const img=$('higher'+prefix+'Photo');
 img.addEventListener('load',()=>{if(img.naturalWidth>0)img.hidden=false});
 img.addEventListener('error',()=>{img.hidden=true});
}
$('higherFeedback').addEventListener('focusin',stopAuto);
$('higherFeedback').addEventListener('focusout',()=>setTimeout(scheduleAuto,0));
$('higherAuto').addEventListener('change',()=>{state.autoNext=$('higherAuto').checked;persist();scheduleAuto()});
$('higherUp').addEventListener('click',()=>onAnswer('higher'));
$('higherDown').addEventListener('click',()=>onAnswer('lower'));
$('higherNext').addEventListener('click',onNext);
$('higherNew').addEventListener('click',onNew);
$('higherClassic').addEventListener('click',()=>switchMode('classic'));
$('higherDaily').addEventListener('click',()=>switchMode('daily'));
$('higherCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(message());$('higherShareStatus').textContent='Result copied!'}catch{$('higherShareStatus').textContent='Clipboard unavailable. Try Share on X.'}});
$('higherX').addEventListener('click',()=>window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(message()),'_blank','noopener,noreferrer'));
for(const [id,dialog] of [['higherHelp','higherHelpDialog'],['higherTrophies','higherTrophyDialog'],['higherRecordTrophies','higherTrophyDialog']])$(id).addEventListener('click',()=>{stopAuto();$(dialog).showModal()});
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',scheduleAuto);
document.querySelectorAll('[data-higher-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.higherClose).close()));
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
 if(run.phase==='question'&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();onAnswer(e.key==='ArrowUp'?'higher':'lower')}
});
window.addEventListener('storage',e=>{if(e.key===KEY)init()});document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto();else if(checkDate())scheduleAuto()});setInterval(checkDate,30000);
init();
})();
