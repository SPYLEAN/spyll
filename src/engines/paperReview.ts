/** Post-exam review scoring. Only one OR option counts in each group. */
export interface ReviewPoint {id:string; text:string; marks:number}
export interface ReviewDiagram {title:string;description:string;items:string[];kind:'flow'|'compare'|'scale'}
export interface ReviewReference {title:string;url:string}
export interface ReviewQuestion {id:string; label:string; question:string; marks:number; answer:string; points:ReviewPoint[];visual?:ReviewDiagram;references?:ReviewReference[]}
export interface ReviewGroup {id:string; part:'A'|'B'|'C'; options:ReviewQuestion[]}
export interface ReviewPaper {id:string; subjectId:string; title:string; examDate:string; releaseAt:string; maxMarks:number; groups:ReviewGroup[]}
export interface ReviewState {choices:Record<string,string>; awards:Record<string,number>}
export const EMPTY_REVIEW:ReviewState={choices:{},awards:{}};
export function isReviewReleased(paper:Pick<ReviewPaper,'releaseAt'>,now=Date.now()){const release=Date.parse(paper.releaseAt);return Number.isFinite(release)&&now>=release;}
export function selectedQuestion(group:ReviewGroup,state:ReviewState){return group.options.length===1?group.options[0]:group.options.find(q=>q.id===state.choices[group.id]);}
export function pointAward(q:ReviewQuestion,p:ReviewPoint,state:ReviewState){const n=state.awards[q.id+':'+p.id];return Number.isFinite(n)?Math.max(0,Math.min(p.marks,n!)):0;}
export function questionAward(q:ReviewQuestion,state:ReviewState){return Math.min(q.marks,q.points.reduce((sum,p)=>sum+pointAward(q,p,state),0));}
export function reviewScore(paper:ReviewPaper,state:ReviewState){return Math.min(paper.maxMarks,paper.groups.reduce((sum,g)=>{const q=selectedQuestion(g,state);return sum+(q?questionAward(q,state):0);},0));}
export function validateReviewPaper(value:unknown):value is ReviewPaper{
 if(!value||typeof value!=='object')return false;
 const p=value as ReviewPaper;
 if(typeof p.id!=='string'||typeof p.subjectId!=='string'||typeof p.title!=='string'||typeof p.examDate!=='string'||typeof p.releaseAt!=='string'||!Array.isArray(p.groups))return false;
 const ids=new Set<string>(),groups=new Set<string>();
 if(!p.groups.length||!Number.isFinite(Date.parse(p.releaseAt))||!Number.isFinite(p.maxMarks)||p.maxMarks<=0)return false;
 let total=0;
 for(const g of p.groups){if(!g||typeof g.id!=='string'||!['A','B','C'].includes(g.part)||groups.has(g.id)||!Array.isArray(g.options)||!g.options.length||g.options.length>2||!g.options[0])return false;groups.add(g.id);const marks=g.options[0]!.marks;total+=marks;
 for(const q of g.options){if(!q||typeof q.id!=='string'||typeof q.label!=='string'||typeof q.question!=='string'||typeof q.answer!=='string'||!Array.isArray(q.points)||ids.has(q.id)||q.marks!==marks||!q.question.trim()||!q.answer.trim()||!Number.isFinite(q.marks)||q.marks<=0)return false;ids.add(q.id);if(q.visual&&(!['flow','compare','scale'].includes(q.visual.kind)||typeof q.visual.title!=='string'||typeof q.visual.description!=='string'||!Array.isArray(q.visual.items)||!q.visual.items.length||q.visual.items.some(item=>typeof item!=='string'||!item.trim())))return false;if(q.references!==undefined&&(!Array.isArray(q.references)||q.references.some(r=>!r||typeof r.title!=='string'||typeof r.url!=='string'||!/^https:\/\//i.test(r.url))))return false;const points=new Set<string>();let sum=0;for(const pt of q.points){if(!pt||typeof pt.id!=='string'||typeof pt.text!=='string'||points.has(pt.id)||!pt.text.trim()||!Number.isFinite(pt.marks)||pt.marks<=0)return false;points.add(pt.id);sum+=pt.marks;}if(Math.abs(sum-q.marks)>1e-8)return false;}}
 return total===p.maxMarks;
}
export function readReviewState(raw:string|null):ReviewState{try{const data=JSON.parse(raw??'null');if(!data||typeof data!=='object')return EMPTY_REVIEW;return {choices:Object.fromEntries(Object.entries(data.choices??{}).filter(([,v])=>typeof v==='string')),awards:Object.fromEntries(Object.entries(data.awards??{}).filter(([,v])=>typeof v==='number'&&Number.isFinite(v)))} as ReviewState;}catch{return EMPTY_REVIEW;}}
