import {describe,expect,it,vi,afterEach} from 'vitest';
import {extractGuide,generateEvidenceGuide,validateGuide,localModelAvailability} from '../../src/lib/evidenceGuide';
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

describe('cross-device source-only fallback',()=>{
 it('keeps context and prioritizes question-relevant original passages',()=>{
  const passages=[{id:1,text:'Database overview'},{id:2,text:'Indexing and query plans'},{id:3,text:'Replication and availability'},{id:4,text:'Replication between nodes'},{id:5,text:'Document models'},{id:6,text:'Other data types'}];
  expect(extractGuide('Explain database replication',passages).map(x=>x.evidenceId)).toEqual([1,3,4,2,5]);
  expect(extractGuide('anything',[])).toEqual([]);
  expect(extractGuide('anything',passages)).toHaveLength(5);
 });
});

describe('local AI capability and cancellation',()=>{
 it('checks and creates with the same English language capabilities',async()=>{
  const availability=vi.fn(async(_options:unknown)=> 'available'),destroy=vi.fn(),create=vi.fn(async()=>({prompt:async()=> '[{"label":"Definition","evidenceId":1}]',destroy}));
  vi.stubGlobal('LanguageModel',{availability,create});
  const signal=new AbortController().signal;
  expect(await generateEvidenceGuide('Define key',evidence,signal)).not.toBeNull();
  expect(availability).toHaveBeenCalledWith({expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]});
  expect(create).toHaveBeenCalledWith({expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}],signal});
  expect(destroy).toHaveBeenCalledOnce();
 });
 it('discards a late response after cancellation and destroys the session',async()=>{
  const controller=new AbortController(),destroy=vi.fn();
  vi.stubGlobal('LanguageModel',{availability:async()=> 'available',create:async()=>({prompt:async()=>{controller.abort();return '[{"label":"Key point","evidenceId":1}]'},destroy})});
  expect(await generateEvidenceGuide('Explain key',evidence,controller.signal)).toBeNull();
  expect(destroy).toHaveBeenCalledOnce();
 });
});
