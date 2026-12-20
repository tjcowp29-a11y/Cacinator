/* CAC Higher or Lower — deterministic selection, real season averages, separate saved progress. */
(function(){
'use strict';
const CATEGORIES=[
 {key:'ppg',label:'PPG',name:'points per game',short:'points',close:30},
 {key:'rpg',label:'RPG',name:'rebounds per game',short:'rebounds',close:15},
 {key:'apg',label:'APG',name:'assists per game',short:'assists',close:9},
 {key:'mpg',label:'MPG',name:'minutes per game',short:'minutes',close:40}
];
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
function answerRun(run,lookup,direction){
 if(run.phase!=='question'||!['higher','lower'].includes(direction))return false;
 const a=lookup.get(run.anchor),b=lookup.get(run.challenger);if(!a||!b)return false;
 const diff=b[run.category]-a[run.category],correct=diff===0||(diff>0&&direction==='higher')||(diff<0&&direction==='lower');
 if(correct)run.streak++;
 run.history.push({anchor:a.id,challenger:b.id,direction,correct,tie:diff===0});
 run.phase=correct?'correct':'over';run.tie=diff===0;run.direction=direction;return true;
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
if(typeof module!=='undefined'&&module.exports){module.exports={CATEGORIES,START,easternDate,formatValue,season,hash,random,identity,poolFromRows,snapshotFor,bucketFor,pairOutlier,selectChallenger,makeRun,answerRun,advanceRun,shareText,validRun};return}
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const pools=new Map();
function poolFor(s){if(!pools.has(s.effective)){const pool=poolFromRows(s.rows);pools.set(s.effective,{pool,lookup:new Map(pool.map(p=>[p.id,p]))})}return pools.get(s.effective)}
let memory={mode:'classic',classic:null,daily:{},best:{all:0,ppg:0,rpg:0,apg:0,mpg:0}};
function load(){
 try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.daily&&x.best)return x}catch{}return memory;
}
let state=load(),run,pool,lookup,snapshot,date;
function persist(){memory=state;try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function classicSeed(){return 'classic-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function getSnapshot(effective){return CAC_HIGHER_SNAPSHOTS.find(s=>s.effective===effective)||snapshotFor(date,CAC_HIGHER_SNAPSHOTS)}
function useSnapshot(s){snapshot=s;({pool,lookup}=poolFor(s))}
function init(){
 date=easternDate();state=load();let mode=state.mode==='daily'?'daily':'classic';state.mode=mode;
 const candidate=mode==='daily'?state.daily[date]:state.classic;
 const selectedSnapshot=candidate?getSnapshot(candidate.snapshotDate):snapshotFor(date,CAC_HIGHER_SNAPSHOTS);
 useSnapshot(selectedSnapshot);
 if(validRun(candidate,lookup))run=candidate;
 else {run=makeRun(mode,mode==='daily'?'daily-'+date:classicSeed(),pool,snapshot.effective);if(mode==='daily')state.daily[date]=run;else state.classic=run}
 persist();render();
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
}
function render(animate=false){
 const a=lookup.get(run.anchor),b=lookup.get(run.challenger),category=CAT[run.category],revealed=run.phase!=='question',daily=run.mode==='daily';
 $('higherClassic').setAttribute('aria-pressed',String(!daily));$('higherDaily').setAttribute('aria-pressed',String(daily));
 $('higherStreak').textContent=run.streak;$('higherBest').textContent=state.best.all||0;
 $('higherCategoryBestLabel').textContent=category.label+' BEST';$('higherCategoryBest').textContent=state.best[category.key]||0;
 $('higherPrompt').textContent='Who averaged more '+category.short+'?';
 $('higherCategory').textContent=category.label;$('higherRound').textContent='Matchup '+run.round;
 $('higherDailyLabel').hidden=!daily;$('higherDailyLabel').textContent=daily?'Daily challenge · '+new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'}):'';
 renderCard('Known',a,category,true);renderCard('Mystery',b,category,revealed);
 const challenger=$('higherMystery');challenger.classList.toggle('is-revealed',revealed);challenger.classList.toggle('is-right',run.phase==='correct');challenger.classList.toggle('is-wrong',run.phase==='over');challenger.classList.toggle('reveal-animation',animate&&revealed);
 $('higherQuestionText').hidden=revealed;$('higherQuestionText').textContent='Did '+b.name+' average more or fewer '+category.short+' than '+a.name+'?';
 $('higherChoices').hidden=revealed;$('higherUp').disabled=revealed;$('higherDown').disabled=revealed;
 $('higherFeedback').hidden=!revealed;$('higherAfter').hidden=!revealed;$('higherNext').hidden=run.phase!=='correct';$('higherOverActions').hidden=run.phase!=='over';
 $('higherNew').hidden=daily;$('higherDailyComplete').hidden=!daily;
 $('higherShareStatus').textContent='';
 if(revealed){
   const av=a[category.key],bv=b[category.key],delta=bv-av,correct=run.phase==='correct',feedback=$('higherFeedback');
   feedback.classList.toggle('right',correct);feedback.classList.toggle('wrong',!correct);
   $('higherOutcome').textContent=correct?(run.tie?'TIE — THAT COUNTS!':'CORRECT! +1'):'STREAK OVER · '+run.streak;
   $('higherComparison').textContent=delta===0?a.name+' and '+b.name+' both averaged '+formatValue(av)+' '+category.label+'.':b.name+' averaged '+formatValue(bv)+' '+category.label+' — '+formatValue(Math.abs(delta))+' '+(delta>0?'more':'fewer')+' than '+a.name+'.';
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
 state.best.all=Math.max(state.best.all||0,run.streak);
 state.best[run.category]=Math.max(state.best[run.category]||0,run.streak);
 persist();render(true);
 if(run.phase==='correct')$('higherNext').focus({preventScroll:true});
 else $('higherCopy').focus({preventScroll:true});
}
function onNext(){
 if(!checkDate()||!advanceRun(run,pool,lookup))return;
 persist();render();$('higherUp').focus({preventScroll:true});
}
function onNew(){
 if(run.mode!=='classic')return;
 useSnapshot(snapshotFor(easternDate(),CAC_HIGHER_SNAPSHOTS));run=makeRun('classic',classicSeed(),pool,snapshot.effective);state.classic=run;persist();render();$('higherUp').focus({preventScroll:true});
}
function switchMode(mode){if(state.mode===mode){checkDate();return}state.mode=mode;persist();init()}
function renderTrophies(){
 const best=state.best.all||0,items=[
 ['🔥','Heat Check','Get 10 comparisons correct in a row.',10],
 ['📚','Box Score Scholar','Get 25 comparisons correct in a row.',25],
 ['🧠','CAC Historian','Get 50 comparisons correct in a row.',50],
 ['👑','Basketball Reference Merchant','Get 100 comparisons correct in a row.',100]
 ];
 $('higherTrophyList').replaceChildren(...items.map(([icon,name,desc,limit])=>{const won=best>=limit,d=el('div','guess-trophy'+(won?' unlocked':'')),info=el('div');info.append(el('strong','',name),el('small','',desc+' · '+Math.min(best,limit)+'/'+limit));d.append(el('div','',won?icon:'🔒'),info);return d}));
}
function message(){return shareText(run,new URL('higher.html',location.href).href)}
$('higherUp').addEventListener('click',()=>onAnswer('higher'));
$('higherDown').addEventListener('click',()=>onAnswer('lower'));
$('higherNext').addEventListener('click',onNext);
$('higherNew').addEventListener('click',onNew);
$('higherClassic').addEventListener('click',()=>switchMode('classic'));
$('higherDaily').addEventListener('click',()=>switchMode('daily'));
$('higherCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(message());$('higherShareStatus').textContent='Result copied!'}catch{$('higherShareStatus').textContent='Clipboard unavailable. Try Share on X.'}});
$('higherX').addEventListener('click',()=>window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent(message()),'_blank','noopener,noreferrer'));
for(const [id,dialog] of [['higherHelp','higherHelpDialog'],['higherTrophies','higherTrophyDialog'],['higherRecordTrophies','higherTrophyDialog']])$(id).addEventListener('click',()=>$(dialog).showModal());
document.querySelectorAll('[data-higher-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.higherClose).close()));
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
 if(run.phase==='question'&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();onAnswer(e.key==='ArrowUp'?'higher':'lower')}
});
window.addEventListener('storage',e=>{if(e.key===KEY)init()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDate()});setInterval(checkDate,30000);
init();
})();
