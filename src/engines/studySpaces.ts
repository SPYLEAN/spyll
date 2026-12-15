import type {ClutchPlan,ClutchTask,StudyReadingPosition} from '../lib/db';
const str=(x:unknown,max:number):x is string=>typeof x==='string'&&x.length<=max;
const date=(x:unknown)=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const bounded=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const id=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,180}$/.test(x);
const moduleOk=(x:unknown)=>x===undefined||(bounded(x,1,5)&&Number.isInteger(x));
const safeRoute=(route:unknown,subject:string)=>{if(route===undefined)return true;if(!str(route,1024)||!route.startsWith('/')||route.startsWith('//')||/[\\\u0000-\u001f]/.test(route))return false;try{const u=new URL(route,'https://spyll.invalid');if(u.origin!=='https://spyll.invalid'||u.hash)return false;return u.pathname===('/loop')||['bank','quiz','exam/new','module/1','module/2','module/3','module/4','module/5'].some(p=>u.pathname==='/subject/'+subject+'/'+p);}catch{return false;}};
const kinds=['topic','mistake_review','practice_drill','formulas','break','sleep'];
export function validStudySpace(raw:unknown):raw is ClutchPlan{
 if(!record(raw)||!id(raw.id)||!raw.id.startsWith('space-')||!id(raw.subjectId)||!moduleOk(raw.moduleNumber)||!bounded(raw.budgetMinutes,1,2880)||!Number.isInteger(raw.budgetMinutes)||!date(raw.createdAt)||!str(raw.honestNotice,4000)||!bounded(raw.estimatedCoveragePct,0,100)||!Array.isArray(raw.tasks)||!raw.tasks.length||raw.tasks.length>300||!record(raw.studySpace))return false;
 const m=raw.studySpace;if(!str(m.name,100)||!m.name.trim()||!str(m.objective,2000)||!str(m.packVersion,80)||!date(m.updatedAt)||(m.focusMinutes!==undefined&&(!bounded(m.focusMinutes,1,2880)||!Number.isInteger(m.focusMinutes)))||!bounded(m.elapsedSeconds,0,(typeof m.focusMinutes==='number'?m.focusMinutes:raw.budgetMinutes)*60)||!Number.isInteger(m.elapsedSeconds))return false;
 const ids=new Set<string>();let total=0;
 for(const t of raw.tasks){if(!record(t)||!id(t.id)||ids.has(t.id)||t.subjectId!==raw.subjectId||!kinds.includes(String(t.kind))||!moduleOk(t.moduleNumber)||(t.topicId!==undefined&&!id(t.topicId))||!str(t.title,500)||!str(t.subtitle,2000)||!bounded(t.estimatedMinutes,1,2880)||!['high','medium','low'].includes(String(t.priority))||typeof t.completed!=='boolean'||typeof t.skipped!=='boolean'||!safeRoute(t.route,raw.subjectId))return false;ids.add(t.id);total+=t.estimatedMinutes;}
 if(m.readingPositions!==undefined){if(!record(m.readingPositions)||Object.keys(m.readingPositions).length>300)return false;for(const [taskId,p] of Object.entries(m.readingPositions)){if(!ids.has(taskId)||!validReadingPosition(p))return false;}}
 return total<=raw.budgetMinutes&&(m.activeTaskId===undefined||(typeof m.activeTaskId==='string'&&ids.has(m.activeTaskId)));
}
export function encodeStudySpaces(spaces:ClutchPlan[]){return JSON.stringify({schema:'spyll.study-spaces.v1',spaces:spaces.filter(validStudySpace)},null,2);}
export function decodeStudySpaces(text:string):ClutchPlan[]{if(text.length>2_000_000)throw Error('Backup too large');const data:unknown=JSON.parse(text);if(!record(data)||data.schema!=='spyll.study-spaces.v1'||!Array.isArray(data.spaces)||!data.spaces.length||data.spaces.length>100||!data.spaces.every(validStudySpace))throw Error('Invalid study space backup');const ids=new Set(data.spaces.map(p=>p.id));if(ids.size!==data.spaces.length)throw Error('Duplicate space identifiers');return data.spaces;}
export function elapsedStudySeconds(previous:number,startedAt:number|null,now:number,budgetMinutes:number){return Math.min(budgetMinutes*60,Math.max(0,Math.floor(previous))+Math.max(0,startedAt===null?0:Math.floor((now-startedAt)/1000)));}
export function nextStudyTask(tasks:ClutchTask[],activeId:string|undefined){return tasks.find(t=>t.id===activeId)??tasks.find(t=>!t.completed&&!t.skipped)??tasks[0];}

const sectionKey=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,180}$/.test(v);
export function validReadingPosition(p:unknown):p is StudyReadingPosition{
 return record(p)&&str(p.packVersion,80)&&sectionKey(p.anchor)&&bounded(p.offset,-500000,500000)&&Array.isArray(p.openSections)&&p.openSections.length<=100&&p.openSections.every(sectionKey)&&new Set(p.openSections).size===p.openSections.length;
}
export function focusMinutes(plan:ClutchPlan){return plan.studySpace?.focusMinutes??plan.budgetMinutes;}
export function editStudySpace(plan:ClutchPlan,values:{name:string;objective:string;focusMinutes:number}):ClutchPlan{
 const m=plan.studySpace;if(!m)throw Error('Missing study space');
 const name=values.name.trim(),objective=values.objective.trim(),duration=values.focusMinutes;
 if(!name||name.length>100||!objective||objective.length>2000||!Number.isInteger(duration)||duration<Math.max(1,Math.ceil(m.elapsedSeconds/60))||duration>2880)throw Error('Use a name, objective and focus duration that preserves elapsed time.');
 const next={...plan,studySpace:{...m,name,objective,focusMinutes:duration}};
 if(!validStudySpace(next))throw Error('Invalid study space');
 return next;
}
export function rememberStudyReading(plan:ClutchPlan,taskId:string,position:StudyReadingPosition):ClutchPlan{
 const m=plan.studySpace;if(!m||!plan.tasks.some(t=>t.id===taskId)||!validReadingPosition(position))return plan;
 const old=m.readingPositions?.[taskId];if(old&&JSON.stringify(old)===JSON.stringify(position))return plan;
 return {...plan,studySpace:{...m,readingPositions:{...m.readingPositions,[taskId]:position}}};
}
