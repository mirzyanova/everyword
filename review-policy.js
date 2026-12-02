// Only FSRS-due cards enter the mandatory review queue.
// Other modes handle new words, ever-difficult flags, and free repetition.
export function localDay(value){
 if(!value)return '';
 const date=value instanceof Date?value:new Date(value);
 if(!Number.isFinite(date.getTime()))return '';
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function daysApart(older,newer){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(older||'')||!/^\d{4}-\d{2}-\d{2}$/.test(newer||''))return NaN;
 const parse=s=>Date.UTC(Number(s.slice(0,4)),Number(s.slice(5,7))-1,Number(s.slice(8,10)));
 return Math.round((parse(newer)-parse(older))/86400000);
}
export function distinctStudyDays(card){
 const days=new Set();
 for(const event of card?.history||[]){if(event?.practice===true)continue;const d=localDay(event?.at);if(d)days.add(d)}
 if(card?.lastScheduledStudyDay)days.add(card.lastScheduledStudyDay);
 return [...days].sort();
}
export function hasScheduledToday(card,day){
 return card?.lastScheduledStudyDay===day||localDay(card?.fsrs?.last_review)===day;
}
function probability(x){return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1?x:null}
/**
 * Choose only cards with FSRS due date on/before browser-local day, excluding
 * cards already scheduled today. Sort ascending by actual FSRS retrievability.
 * The optional callback provides ts-fsrs get_retrievability(card, now, false).
 * Until the model is available, use relative lateness as sorting fallback.
 */
export function dailyReviewSelection(cards,day,getRetrievability){
 const ranked=[];
 for(const card of cards||[]){
  if(!card||card.deletedAt||!card.fsrs?.due||!card.fsrs?.last_review)continue;
  const dueDay=localDay(card.fsrs.due);
  if(!dueDay||dueDay>day||hasScheduledToday(card,day))continue;
  let recall=null;
  if(typeof getRetrievability==='function')try{recall=probability(getRetrievability(card))}catch{}
  const overdueDays=Math.max(0,daysApart(dueDay,day));
  const interval=Number(card.fsrs.scheduled_days);
  const relativeLate=(overdueDays+1)/Math.max(1,Number.isFinite(interval)?interval:1);
  const difficulty=Number(card.fsrs.difficulty);
  ranked.push({card,recall,relativeLate,difficulty:Number.isFinite(difficulty)?difficulty:0,dueDay});
 }
 ranked.sort((a,b)=>{
  if(a.recall!==null&&b.recall!==null&&a.recall!==b.recall)return a.recall-b.recall;
  if((a.recall===null)!==(b.recall===null))return a.recall===null?1:-1;
  if(a.relativeLate!==b.relativeLate)return b.relativeLate-a.relativeLate;
  if(a.difficulty!==b.difficulty)return b.difficulty-a.difficulty;
  if(a.dueDay!==b.dueDay)return a.dueDay.localeCompare(b.dueDay);
  return String(a.card.id).localeCompare(String(b.card.id));
 });
 return {cards:ranked.map(x=>x.card),required:ranked.length};
}
