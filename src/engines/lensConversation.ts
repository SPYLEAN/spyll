/** Private, device-local Lens conversation memory. Never an authoritative answer cache. */
import type {AskFormattedAnswer,AskContext} from './askEngine';
export const LENS_HISTORY_KEY='spyll.lens.history.v1';
export const LENS_HISTORY_LIMIT=40;
export interface LensTurn {id:string;query:string;title:string;source:string;version:string;context:AskContext;at:number}
export function readLensHistory(raw:string|null):LensTurn[]{
 try{
  const parsed:unknown=JSON.parse(raw??'[]');
  if(!Array.isArray(parsed))return [];
  const out:LensTurn[]=[];
  for(const item of parsed.slice(0,LENS_HISTORY_LIMIT)){
   if(!item||typeof item!=='object'||typeof item.id!=='string'||typeof item.query!=='string'||typeof item.title!=='string'||typeof item.source!=='string'||typeof item.version!=='string'||typeof item.at!=='number'||!Number.isFinite(item.at)||!item.context||typeof item.context.subjectId!=='string')continue;
   const ctx:AskContext={subjectId:item.context.subjectId.slice(0,120)};
   if(typeof item.context.topicId==='string')ctx.topicId=item.context.topicId.slice(0,200);
   if(Number.isInteger(item.context.moduleNumber)&&item.context.moduleNumber>0&&item.context.moduleNumber<=100)ctx.moduleNumber=item.context.moduleNumber;
   out.push({id:item.id.slice(0,100),query:item.query.slice(0,500),title:item.title.slice(0,500),source:item.source.slice(0,240),version:item.version.slice(0,100),context:ctx,at:item.at});
  }
  return out.filter((x,i)=>out.findIndex(t=>t.id===x.id)===i);
 }catch{return [];}
}
export function addLensTurn(history:LensTurn[],query:string,answer:AskFormattedAnswer,at=Date.now()):LensTurn[]{
 if(!['Source-backed','Reviewed supplementary'].includes(answer.source.reliabilityBadge))return history;
 const clean=query.trim().slice(0,500);
 if(!clean)return history;
 const source=answer.source;
 const turn:LensTurn={id:at+':'+Math.random().toString(36).slice(2,10),query:clean,title:answer.canonicalTitle.slice(0,500),source:source.subjectCode+' · '+source.resourceLabel,version:source.contentVersion,context:{subjectId:source.subjectId,moduleNumber:source.moduleNumber,topicId:source.topicId},at};
 return [turn,...history.filter(t=>!(t.query===turn.query&&t.context.subjectId===turn.context.subjectId&&t.title===turn.title))].slice(0,LENS_HISTORY_LIMIT);
}
/** Deliberately narrow: explicit new subject/topic questions go through normal retrieval. */
export function isLensFollowUp(input:string):boolean{
 const q=input.trim().toLowerCase().replace(/[?!.,]+$/,'').replace(/\s+/g,' ');
 return /^(make it shorter|shorter|brief|tldr|one line|explain simply|simpler|simple|easy words|in detail|more detail|detailed|expand|elaborate|headers|headings|key points|step by step|steps|procedure|give me an example|example|show an example|what are its limitations|what are its advantages|what are its disadvantages|what is its purpose|can i write this for (2|5|10|two|five|ten) marks?|for (2|5|10|two|five|ten) marks?)$/.test(q);
}
