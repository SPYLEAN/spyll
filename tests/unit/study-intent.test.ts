import fs from 'node:fs';
import {describe,it,expect} from 'vitest';
import {parseStudyRequest,clearlyOutsideSyllabus} from '../../src/engines/studyIntent';
import {generateClutchPlan} from '../../src/engines/clutchEngine';
import {EMPTY_PROGRESS} from '../../src/lib/db';
import type {SubjectPack,ContentManifest} from '../../src/schema/contentPack';
const manifest:ContentManifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8'));
const pack:SubjectPack=JSON.parse(fs.readFileSync('public/content/packs/rm-22hss203/1.1.0/pack.json','utf8'));
describe('Exam study intent',()=>{
it('understands spoken module numbers and times',()=>{expect(parseStudyRequest('I have 30 minutes please help me prepare for module one RM',manifest.subjects)).toMatchObject({minutes:30,moduleNumber:1,subjectId:pack.subject.id});});
it('supports entire syllabus and combined durations',()=>{expect(parseStudyRequest('prepare for the whole syllabus in 1 hour 15 minutes',manifest.subjects,{subjectId:pack.subject.id,moduleNumber:2})).toMatchObject({minutes:75,moduleNumber:null,subjectId:pack.subject.id});});
it('accepts shorthand time and subject',()=>{expect(parseStudyRequest('30 minutes for RM',manifest.subjects)).toMatchObject({minutes:30,subjectId:pack.subject.id,moduleNumber:null});});
it('does not guess a subject or unsupported module',()=>{expect(parseStudyRequest('I have 30 minutes to prepare module 8',manifest.subjects)).toMatchObject({subjectId:null,invalidModule:true});});
it('separates ordinary concepts and obvious unrelated requests',()=>{expect(parseStudyRequest('Explain research methods',manifest.subjects)).toBeNull();expect(clearlyOutsideSyllabus('What is the weather today?')).toBe(true);expect(clearlyOutsideSyllabus('What is NOIR?')).toBe(false);});
it('scopes 30-minute plans to module one and reserves active recall',()=>{const plan=generateClutchPlan(pack,30,EMPTY_PROGRESS,[],new Set(),1);expect(plan.tasks.filter(t=>t.kind==='topic').length).toBeGreaterThan(0);expect(plan.tasks.filter(t=>t.kind==='topic').every(t=>t.moduleNumber===1)).toBe(true);expect(plan.tasks.reduce((n,t)=>n+t.estimatedMinutes,0)).toBeLessThanOrEqual(30);expect(plan.tasks.some(t=>t.route?.includes('/quiz?mod=1'))).toBe(true);});
it('does not exceed a short or full-day budget',()=>{for(const n of [5,15,30,60,90,720,1440]){const p=generateClutchPlan(pack,n,EMPTY_PROGRESS,[]);expect(p.tasks.reduce((sum,t)=>sum+t.estimatedMinutes,0)).toBeLessThanOrEqual(n);}});
});
