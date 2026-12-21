const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const core=require('./higher.js');
const snapshots=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'higher-data.js'),'utf8')+'\nCAC_HIGHER_SNAPSHOTS');
const snap=snapshots[0],pool=core.poolFromRows(snap.rows),lookup=new Map(pool.map(p=>[p.id,p]));
assert.equal(pool.length,668);assert.equal(new Set(pool.map(p=>p.team)).size,11);assert.equal(new Set(pool.map(p=>p.id)).size,pool.length);
assert(pool.every(p=>p.gp>0&&p.year>=2021&&p.year<=2026&&core.CATEGORIES.every(c=>Number.isInteger(p[c.key])&&p[c.key]>=0)));
assert.equal(core.season(2023),'2023–24');assert.equal(core.formatValue(143),'14.3');assert.equal(core.easternDate(new Date('2026-12-21T04:59:59Z')),'2026-12-20');assert.equal(core.easternDate(new Date('2026-12-21T05:00:00Z')),'2026-12-21');
assert.equal(core.bucketFor(.49),'close');assert.equal(core.bucketFor(.50),'outlier');assert.equal(core.bucketFor(.8),'moderate');assert.equal(core.bucketFor(.95),'obvious');
assert(pool.some(p=>p.primary==='G'&&p.outliers.rpg>0));assert(pool.some(p=>p.primary==='C'&&p.outliers.apg>0));
const start=()=>core.makeRun('daily','daily-2026-12-20',pool,snap.effective);
assert.deepEqual(start(),start());const a=start(),b=start();
let cat={},count=0,close=0,moderate=0,obvious=0,outlier=0;
for(let i=0;i<200;i++){
 const run=core.makeRun('classic','test-'+i,pool,snap.effective),threshold=core.CATEGORIES.find(c=>c.key===run.category).close;
 cat[run.category]=(cat[run.category]||0)+1;
 for(let j=0;j<30;j++){
  const known=lookup.get(run.anchor),mystery=lookup.get(run.challenger);
  assert.notEqual(known.who,mystery.who);
  assert.equal(new Set(run.used).size,run.used.length);
  const diff=mystery[run.category]-known[run.category],gap=Math.abs(diff);
  count++;if(gap<=threshold)close++;else if(gap<=2*threshold)moderate++;else obvious++;
  if(run.matchType==='outlier'){outlier++;assert(gap<=2*threshold);assert(core.pairOutlier(known,mystery,run.category)>0)}
  assert(core.answerRun(run,lookup,diff>=0?'higher':'lower'));assert.equal(run.phase,'correct');assert.equal(run.streak,j+1);
  const old=run.challenger;assert(core.advanceRun(run,pool,lookup));assert.equal(run.anchor,old);
 }
}
assert.equal(Object.keys(cat).length,4);assert(obvious/count<.085);assert((close+moderate)/count>.91);assert(outlier/count>.15);
for(let i=0;i<25;i++){
 const diff=lookup.get(a.challenger)[a.category]-lookup.get(a.anchor)[a.category];const direction=diff>=0?'higher':'lower';
 core.answerRun(a,lookup,direction);core.answerRun(b,lookup,direction);core.advanceRun(a,pool,lookup);core.advanceRun(b,pool,lookup);assert.deepEqual(a,b);
}
const tie=pool.find(p=>pool.some(q=>q.who!==p.who&&q.rpg===p.rpg)),tieOther=pool.find(q=>q.who!==tie.who&&q.rpg===tie.rpg);
for(const direction of ['higher','lower']){const r={category:'rpg',anchor:tie.id,challenger:tieOther.id,phase:'question',streak:0,history:[]};assert(core.answerRun(r,lookup,direction));assert.equal(r.phase,'correct');assert.equal(r.streak,1);assert.equal(r.tie,true)}
const wrong=start();const delta=lookup.get(wrong.challenger)[wrong.category]-lookup.get(wrong.anchor)[wrong.category];
if(delta===0){core.answerRun(wrong,lookup,'higher');core.advanceRun(wrong,pool,lookup)}
const d2=lookup.get(wrong.challenger)[wrong.category]-lookup.get(wrong.anchor)[wrong.category];if(d2!==0){assert(core.answerRun(wrong,lookup,d2>0?'lower':'higher'));assert.equal(wrong.phase,'over');assert(!core.answerRun(wrong,lookup,'higher'));assert(!core.advanceRun(wrong,pool,lookup))}
assert(core.shareText(a,'https://example.com/higher.html').includes('CAC HIGHER OR LOWER'));assert(!core.shareText(a,'https://example.com/higher.html').includes(lookup.get(a.anchor).name));
console.log('PASS:',pool.length,'seasons; '+count+' matchup simulations; category counts',cat,'close',close/count,'moderate',moderate/count,'landslide',obvious/count,'outliers',outlier/count,'daily deterministic, ties, dates, streak, no repeat players, spoiler-free share.');
const person=(name,year)=>pool.find(p=>p.name===name&&p.year===year);
const compare=(a,b,category)=>({anchor:a.id,challenger:b.id,category,phase:'question',seed:'comment-test',round:1,streak:0,history:[]});
const hank=person('Hank Morgan',2024),peek=person('Sam Peek',2021),dawkins=person('Mason Dawkins',2026),davis=person('Tristan Davis',2025),cuevasTeammate=person('Afamdi Achufusi',2024);
const low=pool.find(p=>p.ppg<20&&p.apg<10&&p.rpg<20);
let jokeRun=compare(low,hank,'ppg');assert(!jokeRun.history.length);core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/G League scouts/);
jokeRun=compare(low,peek,'ppg');core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/professional scouts/);
jokeRun=compare(peek,hank,'ppg');core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/G League contract/);
jokeRun=compare(low,dawkins,'rpg');core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/free throws/);
jokeRun=compare(low,davis,'rpg');core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/Vetter/);
jokeRun=compare(low,cuevasTeammate,'apg');core.answerRun(jokeRun,lookup,'higher');assert.match(jokeRun.history.at(-1).comment.text,/Ray Cuevas/);
jokeRun=compare(low,person('Tristan Davis',2026),'rpg');core.answerRun(jokeRun,lookup,'higher');assert(!jokeRun.history.at(-1).comment?.text.includes('Vetter'));
jokeRun=compare(low,hank,'ppg');jokeRun.history.push({comment:{key:'hankmorgan-win'}});core.answerRun(jokeRun,lookup,'higher');assert.notEqual(jokeRun.history.at(-1).comment?.key,'hankmorgan-win');
const photos=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'higher-portraits.js'),'utf8')+'\nCAC_HIGHER_PORTRAITS');
assert(Object.keys(photos).length>=650);assert(Object.keys(photos).every(id=>lookup.has(id)));assert(Object.values(photos).every(src=>src.startsWith('https://')||fs.existsSync(path.join(__dirname,src))));
console.log('PASS: curated player/season/stat commentary, recent-joke suppression, 651 exact player-season photo references.');

const bigMinutes=pool.find(p=>p.mpg>=340&&!['hankmorgan','sampeek'].includes(p.who)),smallMinutes=pool.find(p=>p.mpg<=200&&!['hankmorgan','sampeek'].includes(p.who));
let water;for(let i=0;i<50;i++){const r=compare(smallMinutes,bigMinutes,'mpg');r.seed='water-'+i;core.answerRun(r,lookup,'higher');if(r.history.at(-1).comment?.key==='water-break'){water=r.history.at(-1).comment.text;break;}}
assert(water&&water.includes(smallMinutes.name)&&water.includes(bigMinutes.name));console.log('PASS: name-specific water-break joke on large minutes gaps.');

const getting=person('Trumann Gettings',2022);
const small=pool.find(p=>p.rpg<getting.rpg&&p.apg<getting.apg&&!['hankmorgan','sampeek','trumanngettings'].includes(p.who));
const big=pool.find(p=>p.rpg>getting.rpg&&p.apg>getting.apg&&!['hankmorgan','sampeek'].includes(p.who));
for(const cat of ['rpg','apg']){
 for(const [other,expected] of [[small,'Gettings more'],[big,'Gettings fewer']]){
  for(const [a,b] of [[other,getting],[getting,other]]){
   const r=compare(a,b,cat);assert(core.answerRun(r,lookup,b[cat]>=a[cat]?'higher':'lower'));assert(r.history.at(-1).comment.text.includes(expected));
  }
 }
}
const lowAssists=pool.filter(p=>p.apg<11&&p.who!=='trumanngettings'),lowRebounds=pool.filter(p=>p.rpg<10);
for(const [cat,players,key] of [['apg',lowAssists,'swing-rock'],['rpg',lowRebounds,'crash-glass']]){
 const a=players[0],b=players.find(p=>p.who!==a.who);const r=compare(a,b,cat);
 core.answerRun(r,lookup,b[cat]>=a[cat]?'higher':'lower');assert.equal(r.history.at(-1).comment.key,key);
}
const lowGettings=person('Trumann Gettings',2021),otherLow=pool.find(p=>p.apg<11&&p.who!=='trumanngettings');const r=compare(lowGettings,otherLow,'apg');core.answerRun(r,lookup,otherLow.apg>=lowGettings.apg?'higher':'lower');assert.match(r.history.at(-1).comment.text,/Gettings.*Swing the rock/);
console.log('PASS: Gettings wordplay for both directions and both stats, sub-1.1 APG and sub-1 RPG commentary.');

for(const [cat,players,expected] of [['apg',lowAssists,['Swing the rock, fellas.','Ballhogs.']],['rpg',lowRebounds,['Somebody crash the glass!','Box out, fellas.']]]){
 const a=players[0],b=players.find(p=>p.who!==a.who),lines=new Set();
 for(let i=0;i<20;i++){const r=compare(a,b,cat);r.seed='variant-'+i;core.answerRun(r,lookup,b[cat]>=a[cat]?'higher':'lower');lines.add(r.history.at(-1).comment.text)}
 assert(expected.every(x=>lines.has(x)));
}
console.log('PASS: both low-stat comeback variations.');
let rarePairs=0,dbsLines=0;
for(let i=0;i<80;i++){
 const run=core.makeRun('classic','dbs-test-'+i,pool,snap.effective);
 for(let j=0;j<15;j++){
  const a=lookup.get(run.anchor),b=lookup.get(run.challenger),rare=core.isDbsMatchup(a,b,run.category);
  if(rare)rarePairs++;
  core.answerRun(run,lookup,b[run.category]>=a[run.category]?'higher':'lower');
  if(run.history.at(-1).comment?.key==='dbs'){assert(rare);dbsLines++}
  core.advanceRun(run,pool,lookup);
 }
}
assert(rarePairs>0&&dbsLines>0&&dbsLines<rarePairs&&dbsLines/1200>=.02&&dbsLines/1200<.09);
console.log('PASS: Rare-only DBS commentary:',dbsLines,'of 1200 rounds (',rarePairs,'qualifying rare comparisons).');
let kypLines=0,eligibleKyp=0;
for(let i=0;i<80;i++){
 const run=core.makeRun('classic','kyp-test-'+i,pool,snap.effective);
 for(let j=0;j<15;j++){
  const a=lookup.get(run.anchor),b=lookup.get(run.challenger),close=core.isKypMatchup(a,b,run.category);
  if(close)eligibleKyp++;
  core.answerRun(run,lookup,b[run.category]>=a[run.category]?'higher':'lower');
  if(run.history.at(-1).comment?.key==='kyp'){assert(close);kypLines++}
  core.advanceRun(run,pool,lookup);
 }
}
assert(kypLines>0&&kypLines<eligibleKyp);
const kypLoser=compare(low,person('Trumann Gettings',2022),'ppg');
assert(core.answerRun(kypLoser,lookup,'lower'));assert.notEqual(kypLoser.history.at(-1).comment?.key,'kyp');
console.log('PASS: KYP reaction triggers only on close correct guesses:',kypLines,'of 1200 rounds.');

for(const [c,margin] of Object.entries({ppg:40,rpg:20,apg:12,mpg:55})){
 const a=pool.find(p=>pool.some(q=>q.who!==p.who&&q[c]===p[c]+margin));
 const b=pool.find(q=>q.who!==a.who&&q[c]===a[c]+margin);
 for(const [anchor,challenger,direction] of [[a,b,'lower'],[b,a,'higher']]){
  const r=compare(anchor,challenger,c);core.answerRun(r,lookup,direction);
  assert.equal(r.phase,'over');assert.equal(r.history.at(-1).comment.key,'dbs-miss');
 }
 const r=compare(a,b,c);core.answerRun(r,lookup,'higher');assert.notEqual(r.history.at(-1).comment?.key,'dbs-miss');
 const boundaryA=pool.find(p=>pool.some(q=>q.who!==p.who&&q[c]===p[c]+margin-1)),boundaryB=pool.find(q=>q.who!==boundaryA.who&&q[c]===boundaryA[c]+margin-1);
 const boundary=compare(boundaryA,boundaryB,c);core.answerRun(boundary,lookup,'lower');assert.notEqual(boundary.history.at(-1).comment?.key,'dbs-miss');
}
console.log('PASS: category-scaled DBS on incorrect guesses (4 PPG, 2 RPG, 1.2 APG, 5.5 MPG).');

// The revised trophy ladder is driven by saved bests; previously earned trophies stay earned.
const awards=core.trophyItems({all:40,ppg:10,rpg:11,apg:9,mpg:10});
assert.deepEqual(awards.map(a=>a[1]),['You Know Ball','Heat Check','Box Score Scholar','CAC Historian','CAC Sicko','KYP']);
assert.deepEqual(awards.map(a=>a[5]),[5,10,15,25,40,4]);
assert.equal(awards.filter(a=>a[4]>=a[5]).length,5);
assert.equal(awards.at(-1)[4],3);
assert.equal(core.trophyItems({all:40,ppg:10,rpg:10,apg:10,mpg:10}).filter(a=>a[4]>=a[5]).length,6);
assert.equal(core.trophyItems({}).filter(a=>a[4]>=a[5]).length,0);
for(const a of awards.slice(0,-1))assert(core.milestoneFor(a[5]));
assert.equal(core.milestoneFor(5),'You know ball.');
assert.equal(core.milestoneFor(40),'Certified CAC sicko.');
assert.equal(core.milestoneFor(60),'');
assert.equal(core.milestoneFor(100),'');
console.log('PASS: revised streak trophy thresholds, CAC Sicko at 40, KYP across all four stats, saved bests, matching milestone reactions.');
