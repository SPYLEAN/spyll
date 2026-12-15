import 'fake-indexeddb/auto';
import {describe,it,expect} from 'vitest';
import {DEFAULT_SETTINGS,EMPTY_PROGRESS,importLocalBackup,exportLocalBackup,saveProgress,saveMistake,validateBackupPayload,type MistakeRecord} from '../../src/lib/db';
const backup=()=>({schemaVersion:'spyll.backup.v1',exportedAt:new Date().toISOString(),settings:{...DEFAULT_SETTINGS},progress:{...EMPTY_PROGRESS,topicNotes:{new:'Imported note'}},attempts:[],mistakes:[],flashcards:[],clutchPlans:[]});
describe('transactional student backups',()=>{
 it('preserves existing progress when malformed input is rejected',async()=>{
  await saveProgress({...EMPTY_PROGRESS,topicNotes:{old:'Keep me'}});
  const invalid={...backup(),attempts:[{subjectId:'rm'}]};
  expect(validateBackupPayload(invalid).valid).toBe(false);
  await expect(importLocalBackup(invalid)).rejects.toThrow();
  expect((await exportLocalBackup()).progress.topicNotes).toEqual({old:'Keep me'});
 });
 it('rolls back a transaction after an uncloneable record fails',async()=>{
  const old:MistakeRecord={id:'old',subjectId:'rm',moduleId:'m1',topicId:'t1',questionId:'q1',reason:'wrong',status:'unresolved',consecutiveConfidentPasses:0,totalRetries:0,lastSeenAt:'2026-12-15',createdAt:'2026-12-15',practicedVariantIds:[]};
  await saveMistake(old);
  await saveProgress({...EMPTY_PROGRESS,topicNotes:{old:'Keep me'}});
  await expect(importLocalBackup({...backup(),mistakes:[{...old,id:'bad',invalid:()=>{}}]})).rejects.toThrow();
  const restored=await exportLocalBackup();
  expect(restored.progress.topicNotes).toEqual({old:'Keep me'});
  expect(restored.mistakes.some(m=>m.id==='old')).toBe(true);
 });
 it('preserves bookmarked Ask items during merge and replaces only on request',async()=>{
  await saveProgress({...EMPTY_PROGRESS,topicNotes:{old:'Keep me'},bookmarkedAskIds:{a:'2026-12-15'}});
  await importLocalBackup(backup(),'merge');
  let result=await exportLocalBackup();
  expect(result.progress.topicNotes).toEqual({old:'Keep me',new:'Imported note'});
  expect(result.progress.bookmarkedAskIds).toEqual({a:'2026-12-15'});
  await importLocalBackup(backup(),'replace');
  result=await exportLocalBackup();expect(result.progress.topicNotes).toEqual({new:'Imported note'});
 });
});
