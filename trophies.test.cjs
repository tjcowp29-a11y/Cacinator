const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'trophies.js'),'utf8');
const reeves=year=>'Bowdoin:'+year+':Kevin Reeves';
function completed(id,year=2025,date){
 const slots=[reeves(year),'Bates:2025:A','Colby:2025:B','Tufts:2025:C','Williams:2025:D','Amherst:2025:E'];
 return {id,slots,result:{wins:18,losses:9,champion:false,...(date?{dailyDate:date}:{})}};
}
function start(saved){
 const nodes=new Map(),$=id=>{
  if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',open:false,hidden:true,events:{},setAttribute(){},addEventListener(k,f){this.events[k]=f},showModal(){this.open=true}});
  return nodes.get(id);
 };
 let persists=0;
 const window={addEventListener(){}};
 vm.runInNewContext(code,{$,saved,window,document:{addEventListener(){}},localStorage:{getItem(){return null}},persist(){persists++},ballCollection:()=>new Set(),dailyDate:()=>'2026-12-21',esc:s=>s,setTimeout:()=>1,clearTimeout(){}});
 return {api:window.cacTrophies,$,persists:()=>persists};
}
const past=completed('daily-2026-12-20',2022,'2026-12-20'),existing=completed('retained',2023);
const saved={trophyProgress:{version:1,drafts:3,seenIds:[past.id,existing.id,'old-regular'],unlocked:{}},runs:[{...past.result,id:past.id},{...existing.result,id:existing.id},{...existing.result,id:'old-regular'}],dailyRuns:{'2026-12-20':past},run:existing};
let ctx=start(saved);
assert.equal(saved.trophyProgress.drafts,3);
assert.equal(saved.trophyProgress.reevesDraftIds.length,2);
assert.equal(ctx.$('trophyNavCount').textContent,'0/12');
ctx.$('trophyNav').events.click();
assert.match(ctx.$('trophyGrid').innerHTML,/Kevin Reeves Award, locked, 2 of 5/);
ctx.api.recordCompletion(existing);
ctx.api.recordCompletion(past);
ctx.api.recordCompletion({id:'no-roster',result:existing.result});
ctx.api.recordCompletion({id:'unfinished',slots:existing.slots});
ctx.api.recordCompletion({...completed('other'),slots:['Bowdoin:2025:Someone Else',...existing.slots.slice(1)]});
assert.equal(saved.trophyProgress.reevesDraftIds.length,2);
for(const [i,y] of [2024,2025,2022].entries())ctx.api.recordCompletion(completed('fresh-'+i,y));
assert.equal(saved.trophyProgress.reevesDraftIds.length,5);
assert.ok(saved.trophyProgress.unlocked['kevin-reeves']);
assert.equal(ctx.$('trophyNavCount').textContent,'1/12');
assert.match(ctx.$('trophyGrid').innerHTML,/Kevin Reeves Award, unlocked/);
ctx=start(saved);
ctx.api.recordCompletion(completed('fresh-0',2024));
assert.equal(saved.trophyProgress.reevesDraftIds.length,5);
assert.equal(ctx.$('trophyNavCount').textContent,'1/12');
console.log('PASS: migration of retained lineups, cross-season Reeves picks, completed-only tracking, duplicate rejection, unlock at five, persisted unlock.');
