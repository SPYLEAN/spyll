import {describe,it,expect} from 'vitest';
import {addLensTurn,readLensHistory,isLensFollowUp,LENS_HISTORY_LIMIT} from '../../src/engines/lensConversation';
import type {AskFormattedAnswer} from '../../src/engines/askEngine';
const answer={canonicalTitle:'CAP theorem',source:{subjectId:'dmnd',subjectCode:'DMND',resourceLabel:'Course notes',contentVersion:'1.2.0',moduleNumber:2,topicId:'cap',reliabilityBadge:'Source-backed'}} as AskFormattedAnswer;
describe('Lens conversation memory',()=>{
 it('stores verified references without storing generated answers',()=>{
  const h=addLensTurn([],'Explain CAP',answer,100);
  expect(h[0]?.context.topicId).toBe('cap');
  expect(readLensHistory(JSON.stringify(h))).toEqual(h);
  expect(h[0]).not.toHaveProperty('primaryText');
  expect(addLensTurn(h,'Explain CAP',answer,200)).toHaveLength(1);
 });
 it('rejects unreviewed answers and malformed backups',()=>{
  expect(addLensTurn([],'test',{...answer,source:{...answer.source,reliabilityBadge:'Unverified draft'}})).toEqual([]);
  expect(readLensHistory('{')).toEqual([]);
  expect(readLensHistory('[null,{},{"query":"hi"}]')).toEqual([]);
 });
 it('bounds the local memory',()=>{
  let h=addLensTurn([],'first',answer,1);
  for(let i=0;i<50;i++)h=addLensTurn(h,'question '+i,answer,i+2);
  expect(h).toHaveLength(LENS_HISTORY_LIMIT);
 });
 it('distinguishes contextual commands from explicit new topics',()=>{
  for(const q of ['Explain simply','Give me an example','Can I write this for 5 marks?','What are its limitations?'])expect(isLensFollowUp(q)).toBe(true);
  for(const q of ['Explain MongoDB simply','Compare CAP and ACID','Give me an example of Express middleware','What is sampling?'])expect(isLensFollowUp(q)).toBe(false);
 });
});
