import fs from 'node:fs';
import {describe,expect,it} from 'vitest';
import {predictLens,trainLens,lensTokens} from '../../src/engines/lensModel';
import {runAskQuery} from '../../src/engines/askEngine';
import type {ContentManifest,SubjectPack} from '../../src/schema/contentPack';
const manifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8')) as ContentManifest;
const packs=manifest.subjects.map(e=>JSON.parse(fs.readFileSync('public'+e.url,'utf8')) as SubjectPack);
describe('spyll. Lens: trained topic model on current published packs',()=>{
 it('learns versioned topic vectors from all four subjects and caches by pack identity',()=>{
  for(const pack of packs){
   const model=trainLens(pack);
   expect(model.documents.length).toBeGreaterThan(20);
   expect(model.idf.size).toBeGreaterThan(100);
   expect(model.contentVersion).toBe(pack.packVersion);
   expect(trainLens(pack)).toBe(model);
   expect(model.documents.every(d=>d.norm>0)).toBe(true);
  }
 });
 it('locates known topics from reordered title terms and refuses unrelated vocabulary',()=>{
  for(const pack of packs){
   const model=trainLens(pack);
   const topic=model.documents.find(d=>lensTokens(d.title).length>=3)!;
   const query=lensTokens(topic.title).reverse().join(' ');
   const result=predictLens(model,query);
   expect(result.hits.map(h=>h.topicId)).toContain(topic.topicId);
   expect(predictLens(model,'quark gluon magnetosphere astrophysics').strong).toBeNull();
  }
 });
 it('honors scope restrictions and excludes unverified material from training',()=>{
  const pack=structuredClone(packs[0]!);
  const t=pack.modules[0]!.topics[0]!;
  t.verificationStatus='unverified_draft';
  const model=trainLens(pack);
  expect(model.documents.some(d=>d.topicId===t.id)).toBe(false);
  const hits=predictLens(model,'research design',{moduleNumber:2}).hits;
  expect(hits.every(h=>h.moduleNumber===2)).toBe(true);
 });
 it('does not invent an answer when the named seven-Cs framework is missing from BCST evidence',()=>{
  const pack=packs.find(p=>p.subject.shortCode==='BCST')!;
  const result=runAskQuery({query:'Explain 7Cs of communication',packs:[pack],scope:'subject',context:{subjectId:pack.subject.id},format:'short'});
  expect(result.status).toBe('no_match');
 });
});
