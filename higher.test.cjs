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
