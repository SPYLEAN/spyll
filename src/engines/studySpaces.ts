import type {ClutchPlan,ClutchTask} from '../lib/db';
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
 const m=raw.studySpace;if(!str(m.name,100)||!m.name.trim()||!str(m.objective,2000)||!str(m.packVersion,80)||!date(m.updatedAt)||!bounded(m.elapsedSeconds,0,raw.budgetMinutes*60)||!Number.isInteger(m.elapsedSeconds))return false;
 const ids=new Set<string>();let total=0;
 for(const t of raw.tasks){if(!record(t)||!id(t.id)||ids.has(t.id)||t.subjectId!==raw.subjectId||!kinds.includes(String(t.kind))||!moduleOk(t.moduleNumber)||(t.topicId!==undefined&&!id(t.topicId))||!str(t.title,500)||!str(t.subtitle,2000)||!bounded(t.estimatedMinutes,1,2880)||!['high','medium','low'].includes(String(t.priority))||typeof t.completed!=='boolean'||typeof t.skipped!=='boolean'||!safeRoute(t.route,raw.subjectId))return false;ids.add(t.id);total+=t.estimatedMinutes;}
 return total<=raw.budgetMinutes&&(m.activeTaskId===undefined||(typeof m.activeTaskId==='string'&&ids.has(m.activeTaskId)));
}
export function encodeStudySpaces(spaces:ClutchPlan[]){return JSON.stringify({schema:'spyll.study-spaces.v1',spaces:spaces.filter(validStudySpace)},null,2);}
export function decodeStudySpaces(text:string):ClutchPlan[]{if(text.length>2_000_000)throw Error('Backup too large');const data:unknown=JSON.parse(text);if(!record(data)||data.schema!=='spyll.study-spaces.v1'||!Array.isArray(data.spaces)||!data.spaces.length||data.spaces.length>100||!data.spaces.every(validStudySpace))throw Error('Invalid study space backup');const ids=new Set(data.spaces.map(p=>p.id));if(ids.size!==data.spaces.length)throw Error('Duplicate space identifiers');return data.spaces;}
export function elapsedStudySeconds(previous:number,startedAt:number|null,now:number,budgetMinutes:number){return Math.min(budgetMinutes*60,Math.max(0,Math.floor(previous))+Math.max(0,startedAt===null?0:Math.floor((now-startedAt)/1000)));}
export function nextStudyTask(tasks:ClutchTask[],activeId:string|undefined){return tasks.find(t=>t.id===activeId)??tasks.find(t=>!t.completed&&!t.skipped)??tasks[0];}
