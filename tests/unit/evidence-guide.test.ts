import {describe,expect,it,vi,afterEach} from 'vitest';
import {generateEvidenceGuide,validateGuide,localModelAvailability} from '../../src/lib/evidenceGuide';
const evidence=[{id:1,text:'A primary key identifies a record.'},{id:2,text:'A foreign key references another table.'}];
afterEach(()=>vi.unstubAllGlobals());
describe('source-constrained generative guide',()=>{
 it('accepts only supplied evidence IDs and permitted labels',()=>{
  expect(validateGuide('[{"label":"Definition","evidenceId":1}]',evidence)).toEqual([{label:'Definition',evidenceId:1}]);
  for(const raw of ['[]','not json','[{"label":"Definition","evidenceId":99}]','[{"label":"Invented fact","evidenceId":1}]','[{"label":"Key point","evidenceId":1,"text":"fake"}]','[{"label":"Definition","evidenceId":1},{"label":"Example","evidenceId":1}]'])expect(validateGuide(raw,evidence)).toBeNull();
 });
 it('does not download an absent model or send queries to a remote endpoint',async()=>{
  const create=vi.fn();vi.stubGlobal('LanguageModel',{availability:async()=>'downloadable',create});
  expect(await localModelAvailability()).toBe('downloadable');
  expect(await generateEvidenceGuide('Explain keys',evidence,new AbortController().signal)).toBeNull();
  expect(create).not.toHaveBeenCalled();
 });
 it('validates local model output and releases the session',async()=>{
  const destroy=vi.fn(),prompt=vi.fn(async()=>'[{"label":"Definition","evidenceId":1}]');
  vi.stubGlobal('LanguageModel',{availability:async()=>'available',create:async()=>({prompt,destroy})});
  expect(await generateEvidenceGuide('Explain keys',evidence,new AbortController().signal)).toEqual([{label:'Definition',evidenceId:1}]);
  expect(destroy).toHaveBeenCalledOnce();
 });
});
