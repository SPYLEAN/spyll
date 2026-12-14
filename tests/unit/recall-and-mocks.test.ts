import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import type {ContentManifest,SubjectPack} from '../../src/schema/contentPack';
import {recallHeaders} from '../../src/lib/recallHeaders';
import {buildMockSets} from '../../src/lib/mockSets';
const manifest:ContentManifest=JSON.parse(readFileSync('public/content/manifest.json','utf8'));
const packs=manifest.subjects.map(s=>JSON.parse(readFileSync('public'+s.url,'utf8')) as SubjectPack);
describe.each(packs)('$subject.shortCode revision and mock papers',pack=>{
 it('restores clipped headers from original source passages without invented text',()=>{
  for(const t of pack.modules.flatMap(m=>m.topics)){
   const actual=recallHeaders(t);
   expect(actual.length).toBeGreaterThan(0);
   for(const h of actual){
    expect(h).not.toMatch(/(?:…|\.{3})$/u);
    expect([...t.headers,t.meaning,t.simpleExplanation,t.detailedExplanation,t.quickSummary,...t.definitions].some(s=>s.includes(h))).toBe(true);
   }
   for(const h of t.headers.filter(h=>/(?:…|\.{3})$/u.test(h)))expect(actual.some(a=>a.startsWith(h.replace(/(?:…|\.{3})$/u,'')))).toBe(true);
  }
 });
 it('offers five distinct reproducible 100-mark papers with all modules represented',()=>{
  const sets=buildMockSets(pack);
  expect(sets).toHaveLength(5);
  expect(new Set(sets.map(s=>s.paper.questions.map(q=>q.id).sort().join('|'))).size).toBe(5);
  for(const {paper} of sets){
   expect(paper.satisfied).toBe(true);expect(paper.totalMarks).toBe(100);
   expect(new Set(paper.questions.map(q=>q.id)).size).toBe(paper.questions.length);
   expect(new Set(paper.questions.map(q=>q.moduleNumber)).size).toBe(5);
  }
  expect(buildMockSets(pack).map(s=>s.paper.questions.map(q=>q.id))).toEqual(sets.map(s=>s.paper.questions.map(q=>q.id)));
 });
});
