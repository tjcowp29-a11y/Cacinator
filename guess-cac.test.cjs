const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const core=require('./guess-cac.js'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const snapshots=vm.runInNewContext(read('guess-data.js')+'\nGUESS_CAC_SNAPSHOTS');
const pool=snapshots[0].players;
assert.equal(new Set(pool.map(p=>p.team)).size,11);
assert.equal(new Set(pool.map(p=>p.id)).size,pool.length);
for(const p of pool){
 assert(core.eligible(p));assert(p.grade>=1&&p.grade<=5&&p.position&&p.height);
 assert(fs.existsSync(path.join(__dirname,'guess-silhouettes',p.asset+'.svg')));
 assert(fs.existsSync(path.join(__dirname,'guess-portraits',p.asset+'.svg')));
}
assert.equal(core.easternDate(new Date('2026-12-20T04:59:59Z')),'2026-12-19');
assert.equal(core.easternDate(new Date('2026-12-20T05:00:00Z')),'2026-12-20');
let previous=null;const firstCycle=new Set();
for(let i=0;i<365;i++){
 const date=core.fromOrd(core.ord(core.START)+i),puzzle=core.choose(date,snapshots);
 assert.equal(puzzle.answer.id,core.choose(date,snapshots).answer.id);
 assert.notEqual(puzzle.answer.id,previous);previous=puzzle.answer.id;
 if(i<pool.length){assert(!firstCycle.has(previous));firstCycle.add(previous)}
 if(puzzle.sunday)assert(puzzle.answer.mpg>=5&&puzzle.answer.mpg<=15);
 for(const field of core.FIELDS)assert.equal(core.clue(puzzle.answer,puzzle.answer,field).status,'exact');
}
const p=core.choose('2026-12-20',snapshots);
const model={guesses:[p.answer.id],silhouetteUsed:false,won:true};
assert(core.finished(model,p)&&core.won(model,p));
const shared=core.resultText(model,p,'https://example.com/guess.html');
assert(!shared.includes(p.answer.name));assert(shared.includes('🟩'.repeat(8)));assert(shared.includes('GUESS THE CAC PLAYER'));
assert.equal(core.recordsStats({'2026-12-20':model},'2026-12-20').sundays,1);
assert.equal(core.recordsStats({'2026-12-20':model},'2026-12-21').streak,1);
assert.equal(core.recordsStats({'2026-12-20':model},'2026-12-22').streak,0);
console.log('PASS: eligibility, roster data, silhouette assets, daily selection, Eastern reset, Sunday selection, clues, sharing, streaks.');

for(let n=1;n<=8;n++){
 const wrong=p.pool.filter(x=>x.id!==p.answer.id).slice(0,n-1).map(x=>x.id),r={guesses:[...wrong,p.answer.id],silhouetteUsed:n%2===0,won:true};
 assert.equal(core.resultReaction(r,p),n<=5?'You know ball.':'');
}
assert.equal(core.resultReaction({guesses:p.pool.filter(x=>x.id!==p.answer.id).slice(0,8).map(x=>x.id)},p),'');
console.log('PASS: You know ball reaction for solves in five guesses or fewer, with or without silhouette.');

// The school column gives geographic feedback, but never reveals a school name.
const schoolGroups=[['Wesleyan','Trinity','Conn. College'],['Amherst','Williams','Tufts'],['Bates','Bowdoin','Colby'],['Hamilton'],['Middlebury']];
const schoolField=core.FIELDS.find(f=>f.key==='team');
for(const [i,group] of schoolGroups.entries())for(const team of group)for(const [j,other] of schoolGroups.entries())for(const answer of other){
 const expected=team===answer?'exact':i===j?'close-match':'none';
 assert.deepEqual(core.clue({team},{team:answer},schoolField),{status:expected,direction:''});
}
assert.equal(core.clue({team:'Unknown A'},{team:'Unknown B'},schoolField).status,'none');
const playerA={id:'a',team:'Wesleyan',grade:3,position:'G',height:74,mpg:20,ppg:8,rpg:3,apg:2};
const playerB={...playerA,id:'b',team:'Conn. College'};
const schoolShare=core.resultText({guesses:['a','b'],silhouetteUsed:false},{answer:playerB,pool:[playerA,playerB],number:3},'https://example.com/guess.html');
assert(schoolShare.includes('🟨'+'🟩'.repeat(7)));
console.log('PASS: all 121 school pairs, unknown schools, same-state yellow shared tiles, no arrows.');

const revised=core.choose('2026-12-22',snapshots),prior=core.choose('2026-12-21',snapshots);
assert(revised.answer.mpg>=15);assert.equal(revised.revision,2);assert.equal(prior.revision,1);assert.equal(core.puzzleRevision('2026-12-23'),1);
const stale={answer:revised.answer.id,guesses:[revised.answer.id],silhouetteUsed:true,won:true};
const reset=core.resumableRecord(stale,revised);assert.equal(reset.revision,2);assert.deepEqual(reset.guesses,[]);assert.equal(reset.won,false);assert.equal(reset.silhouetteUsed,false);
assert.strictEqual(core.resumableRecord(reset,revised),reset);assert.strictEqual(core.resumableRecord({answer:prior.answer.id,guesses:[]},prior).answer,prior.answer.id);
console.log('PASS: Dec 22 revision resets old attempts, keeps new attempts and prior dates.');
