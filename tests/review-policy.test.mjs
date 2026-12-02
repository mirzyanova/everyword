import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../review-policy.js',import.meta.url),'utf8');
const {dailyReviewSelection}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const make=(id,due,p=0.5,hard=false)=>({id,difficult:hard,fsrs:{due:due+'T06:00:00.000Z',last_review:'2026-11-20T06:00:00.000Z',stability:p*10,scheduled_days:10,difficulty:p<0.5?9:2}});
const today='2026-12-02';
const queue=(list,day=today)=>dailyReviewSelection(list,day,c=>c.fsrs.stability/10).cards;
test('only FSRS due or overdue, no new or hard-only',()=>{
 const list=[make('due',today),make('late','2026-11-30'),make('future','2027-01-20',.1,true),{id:'new',fsrs:null,difficult:true}];
 assert.deepEqual(queue(list).map(x=>x.id).sort(),['due','late']);
});
test('least probable to recall is reviewed first even if added last',()=>{
 const cards=[make('easy','2026-11-20',.95),make('middle','2026-11-29',.5),make('weak',today,.15)];
 assert.deepEqual(queue(cards).map(x=>x.id),['weak','middle','easy']);
});
test('completed today and deleted cards are excluded',()=>{
 const done={...make('done','2026-11-30',.01),lastScheduledStudyDay:today};
 const deleted={...make('deleted','2026-11-30',.02),deletedAt:'2026-12-01'};
 assert.deepEqual(queue([make('good','2026-11-30'),done,deleted]).map(x=>x.id),['good']);
});
test('mature future due cards rest despite permanent difficult flags',()=>{
 const items=Array.from({length:100},(_,i)=>make('m'+i,'2027-06-01',.95,true));
 assert.equal(queue(items).length,0);
});
test('65 due cards use consecutive 30/30/5 risk-ranked batches without overlap',()=>{
 const items=Array.from({length:65},(_,i)=>make('c'+i,'2026-11-29',(i+1)/100));
 const seen=new Set();
 for(const size of [30,30,5]){
  const next=queue(items).slice(0,30);
  assert.equal(next.length,size);
  for(const c of next){assert(!seen.has(c.id));seen.add(c.id);c.lastScheduledStudyDay=today;}
 }
 assert.equal(queue(items).length,0);
});
test('fallback preserves eligibility when retrievability cannot be computed',()=>{
 const q=dailyReviewSelection([make('due','2026-11-30'),make('future','2027-01-01',.1,true)],today,()=>NaN);
 assert.deepEqual(q.cards.map(x=>x.id),['due']);
});
test('overdue remains eligible on next day until studied',()=>{
 assert.equal(queue([make('late','2026-11-20')],'2026-12-03').length,1);
});
