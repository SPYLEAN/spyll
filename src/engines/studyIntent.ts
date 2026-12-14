/** Rule-based intent parsing, never an AI model or external request. */
export interface StudySubject {id:string; name:string; code:string; shortCode:string}
export interface StudyRequest {minutes:number|null; moduleNumber:number|null; subjectId:string|null; ambiguousSubjects:boolean; invalidModule:boolean; query:string}
const ALIASES: Record<string,string[]> = {
  'rm-22hss203':['research methodology','research methods','rm','22hss203'],
  'bcst-22hss101':['business communication and story telling','business communication and storytelling','business communication','bcst','22hss101'],
  'bp-23csede11':['back end programming','backend programming','back-end programming','backend','bp','23csede11'],
  'dmnd-23csede21':['data modelling with nosql databases','data modeling with nosql databases','nosql','dmnd','23csede21']
};
const normal=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function mentionedSubjects(query:string,subjects:StudySubject[]):string[]{
  const q=' '+normal(query)+' ';
  return subjects.filter(s=>[s.name,s.code,s.shortCode,...(ALIASES[s.id]??[])].some(a=>{const n=normal(a);return n.length>=2&&q.includes(' '+n+' ')})).map(s=>s.id);
}
export function clearlyOutsideSyllabus(query:string):boolean{
  const q=normal(query);
  return /^(?:hi|hello|hey|good morning|good evening|how are you|what can you do|who are you)$/.test(q)||
    /^(?:tell me (?:a |an )?joke|write me (?:a |an )?(?:song|poem)|what is (?:the )?(?:weather|temperature|capital of)|who is (?:the )?(?:president|prime minister)|what is the (?:live )?(?:score|stock price)|how to cook)\b/.test(q);
}
export function parseStudyRequest(query:string,subjects:StudySubject[],context:{subjectId?:string;moduleNumber?:number}={}):StudyRequest|null{
  const q=query.toLowerCase().trim();
  const intent=/\b(?:study|revise|revision|prepare|preparation|cram|learn|cover|plan|schedule|help me|exam|syllabus|module)\b/.test(q);
  const durationHint=/\b(?:minutes?|mins?|hours?|hrs?|days?|half an hour)\b|\b\d+\s*[hm]\b/.test(q);
  const planning=/\b(?:study plan|revision plan|study schedule|prepare for|help me (?:study|prepare|revise)|whole syllabus|entire syllabus|full syllabus|all modules|cram)\b/.test(q);
  const hits=mentionedSubjects(query,subjects);
  if(clearlyOutsideSyllabus(query)||(!intent&&!(durationHint&&(hits.length>0||context.subjectId||/^\s*\d/.test(q))))||(!durationHint&&!planning))return null;
  let mins=0,found=false;
  for(const m of q.matchAll(/\b(\d+(?:\.\d+)?)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m)\b/g)){const unit=m[2]??'';mins+=Number(m[1])*(unit.startsWith('d')?1440:unit.startsWith('h')?60:1);found=true;}
  if(!found&&/\bhalf an hour\b/.test(q)){mins=30;found=true;}
  if(!found&&/\b(?:an|one) hour\b/.test(q)){mins=60;found=true;}
  const names:Record<string,number>={one:1,two:2,three:3,four:4,five:5,first:1,second:2,third:3,fourth:4,fifth:5,i:1,ii:2,iii:3,iv:4,v:5};
  const mod=q.match(/\b(?:module|unit|m)\s*[-:]?\s*(\d+|one|two|three|four|five|first|second|third|fourth|fifth|iv|iii|ii|i|v)\b/);
  const all=/\b(?:whole|entire|full|complete|all)\s+(?:subject|syllabus|modules?)\b/.test(q);
  const modN=mod?(names[mod[1]??'']??Number(mod[1])):null;
  const sid=hits.length===1?hits[0]!:hits.length>1?null:context.subjectId??null;
  return {query,minutes:found&&mins>0?Math.max(1,Math.min(2880,Math.round(mins))):null,subjectId:sid,ambiguousSubjects:hits.length>1,moduleNumber:all?null:modN??(sid===context.subjectId?context.moduleNumber??null:null),invalidModule:Boolean(modN!==null&&(modN<1||modN>5)),};
}
