import {beforeEach,describe,expect,it} from 'vitest';
import fs from 'node:fs';
import type {ClutchPlan} from '../../src/lib/db';
import type {SubjectPack} from '../../src/schema/contentPack';
import {clearAllStudentData,EMPTY_PROGRESS,exportLocalBackup,getAllClutchPlans,saveStudySpacesAtomically,importLocalBackup,resetDbConnectionForTests} from '../../src/lib/db';
import {generateClutchPlan} from '../../src/engines/clutchEngine';
import {validStudySpace,encodeStudySpaces,decodeStudySpaces,elapsedStudySeconds,nextStudyTask,focusMinutes,editStudySpace,rememberStudyReading,validReadingPosition} from '../../src/engines/studySpaces';
const pack=JSON.parse(fs.readFileSync('public/content/packs/rm-22hss203/1.2.0/pack.json','utf8')) as SubjectPack;
const createSpace=(id='space-a'):ClutchPlan=>{const p=generateClutchPlan(pack,30,EMPTY_PROGRESS,[],new Set(),1);return {...p,id,studySpace:{name:'RM revision',objective:'30 minute plan',packVersion:pack.packVersion,updatedAt:p.createdAt,elapsedSeconds:123,activeTaskId:p.tasks[0]?.id}}};
describe('Study spaces',()=>{
 beforeEach(async()=>{resetDbConnectionForTests();await clearAllStudentData(false)});
 it('validates real generated plans and preserves active task and elapsed time',()=>{const p=createSpace();expect(validStudySpace(p)).toBe(true);expect(decodeStudySpaces(encodeStudySpaces([p]))).toEqual([p]);expect(nextStudyTask(p.tasks,p.studySpace!.activeTaskId)).toEqual(p.tasks[0]);});
 it('counts only active time and clamps to the budget',()=>{expect(elapsedStudySeconds(123,1000,3000,30)).toBe(125);expect(elapsedStudySeconds(125,null,3600000,30)).toBe(125);expect(elapsedStudySeconds(1799,1000,5000,30)).toBe(1800)});
 it('rejects corrupted and unsafe imported task routes',()=>{const p=createSpace();p.tasks[0]!.route='//evil.example';expect(validStudySpace(p)).toBe(false);expect(()=>decodeStudySpaces(JSON.stringify({schema:'spyll.study-spaces.v1',spaces:[p]}))).toThrow();expect(()=>decodeStudySpaces(encodeStudySpaces([createSpace(),createSpace()]))).toThrow();});
 it('restores atomically without overwriting existing spaces',async()=>{const p=createSpace();await saveStudySpacesAtomically([p]);await expect(saveStudySpacesAtomically([createSpace('space-b'),p])).rejects.toThrow();expect((await getAllClutchPlans()).map(x=>x.id)).toEqual([p.id]);await saveStudySpacesAtomically([createSpace('space-b')]);expect(await getAllClutchPlans()).toHaveLength(2);const backup=await exportLocalBackup();await clearAllStudentData();await importLocalBackup(backup);expect(await getAllClutchPlans()).toHaveLength(2);});
});

describe('Study Spaces V2 refinements',()=>{
 it('edits the name, objective and independent timer without changing the plan or progress',()=>{
  const p=createSpace();p.tasks[0]!.completed=true;
  const edited=editStudySpace(p,{name:'Focused revision',objective:'Review core definitions',focusMinutes:10});
  expect(focusMinutes(p)).toBe(30);expect(focusMinutes(edited)).toBe(10);
  expect(edited.budgetMinutes).toBe(30);expect(edited.tasks).toEqual(p.tasks);
  expect(edited.studySpace!.elapsedSeconds).toBe(123);expect(validStudySpace(edited)).toBe(true);
  expect(()=>editStudySpace(p,{name:'x',objective:'x',focusMinutes:2})).toThrow();
  expect(()=>editStudySpace(p,{name:'x',objective:'x',focusMinutes:2.5})).toThrow();
 });
 it('round-trips reading anchors and disclosure state in a portable backup',()=>{
  const p=createSpace();const task=p.tasks[0]!.id;
  const position={packVersion:pack.packVersion,anchor:'explanation',offset:-42,openSections:['explanation','flashcards']};
  const edited=rememberStudyReading(p,task,position);
  expect(edited.studySpace!.readingPositions?.[task]).toEqual(position);
  expect(decodeStudySpaces(encodeStudySpaces([edited]))).toEqual([edited]);
  expect(rememberStudyReading(edited,task,position)).toBe(edited);
  expect(rememberStudyReading(p,'unknown',position)).toBe(p);
  expect(validReadingPosition({...position,offset:Infinity})).toBe(false);
  expect(validStudySpace({...edited,studySpace:{...edited.studySpace!,readingPositions:{unknown:position}}})).toBe(false);
 });
});
