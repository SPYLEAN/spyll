import {mentionedSubjects,type StudySubject} from './studyIntent';
import type {AskContext} from './askEngine';
import type {QuestionItem,SubjectPack} from '../schema/contentPack';
import type {StudentProgressState,MistakeRecord} from '../lib/db';
export interface ShortlistIntent {subjectId:string|null;moduleNumber:number|null;marks:number|null;important:boolean;numeric:boolean;bookmarked:boolean;weak:boolean;difficulty:'easy'|'medium'|'hard'|null;query:string}
export function parseShortlist(query:string,subjects:StudySubject[],context:AskContext={}):ShortlistIntent|null{
 const q=query.toLowerCase().replace(/[–—-]/g,' ');
 if(!/\b(?:questions|question bank|mcqs|numericals)\b/.test(q)||!/\b(?:give|list|show|find|shortlist|important|high priority|frequently asked|bookmarked|weak|\d+\s*marks?|mcqs|numericals)\b/.test(q))return null;
 const hit=mentionedSubjects(query,subjects);const subjectId=hit.length===1?hit[0]!:hit.length>1?null:context.subjectId??null;
 const words:Record<string,number>={one:1,two:2,three:3,four:4,five:5,ten:10};
 const mod=q.match(/\b(?:module|unit)\s+(\d+|one|two|three|four|five)\b/);
 const marks=q.match(/\b(1|2|5|10|one|two|five|ten)\s*marks?\b/);
 const number=(s:string|undefined)=>s?(words[s]??Number(s)):null;
 const d=q.match(/\b(easy|medium|hard)\b/);
 return {subjectId,moduleNumber:mod?number(mod[1]):subjectId===context.subjectId?context.moduleNumber??null:null,marks:/\bmcqs\b/.test(q)?1:number(marks?.[1]),important:/\b(important|high priority|frequently asked)\b/.test(q),numeric:/\b(numerical|numericals)\b/.test(q),bookmarked:/\b(bookmarked|saved questions)\b/.test(q),weak:/\b(weak|mistakes|wrong)\b/.test(q),difficulty:(d?.[1] as ShortlistIntent['difficulty'])??null,query};
}
export function shortlistQuestions(pack:SubjectPack,filter:ShortlistIntent,progress:StudentProgressState,mistakes:MistakeRecord[]):QuestionItem[]{
 const weak=new Set(mistakes.filter(m=>m.subjectId===pack.subject.id&&m.status!=='mastered').map(m=>m.questionId));
 return pack.questions.filter(q=>(filter.moduleNumber===null||q.moduleNumber===filter.moduleNumber)&&(filter.marks===null||q.marks===filter.marks)&&(!filter.important||q.priority==='high'||q.frequency>=2)&&(!filter.numeric||q.numeric)&&(!filter.bookmarked||Boolean(progress.bookmarkedQuestionIds[q.id]))&&(!filter.weak||weak.has(q.id))&&(!filter.difficulty||q.difficulty===filter.difficulty)&&q.verificationStatus!=='unverified_draft').sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||b.frequency-a.frequency||a.moduleNumber-b.moduleNumber);
}
