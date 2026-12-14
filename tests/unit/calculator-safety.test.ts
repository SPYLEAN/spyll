import {describe,expect,it} from 'vitest';
import {STUDY_CALCULATORS} from '../../src/engines/calculators';
const calc=(id:string)=>STUDY_CALCULATORS.find(c=>c.id===id)!.compute;
describe('numerical input and interpretation safety',()=>{
 it('all calculator defaults produce finite output',()=>{
  for(const c of STUDY_CALCULATORS)expect(c.compute(Object.fromEntries(c.fields.map(f=>[f.key,f.defaultValue])))).not.toMatch(/NaN|Infinity/);
 });
 it('rejects blank and infinite input, fractional counts and impossible alpha',()=>{
  expect(()=>calc('alpha')({k:'',iv:'5',tv:'10'})).toThrow();
  expect(()=>calc('alpha')({k:'Infinity',iv:'5',tv:'10'})).toThrow();
  expect(()=>calc('alpha')({k:'2.5',iv:'5',tv:'10'})).toThrow();
  expect(()=>calc('alpha')({k:'2',iv:'1',tv:'10'})).toThrow(/alpha/);
  expect(()=>calc('cvr')({N:'12.5',e:'10'})).toThrow();
  expect(()=>calc('raw')({a:'1,2,Infinity'})).toThrow();
 });
 it('rejects invalid grouped frequency tables and does not fabricate a unique mode',()=>{
  expect(()=>calc('group')({mids:'15,25,35',freqs:'2,-1,4',width:'10'})).toThrow();
  expect(()=>calc('group')({mids:'15,30,35',freqs:'2,1,4',width:'10'})).toThrow();
  expect(calc('group')({mids:'15,25,35',freqs:'4,4,2',width:'10'})).toContain('No unique modal class');
 });
 it('does not round replica counts or claim that quorum alone ensures strong consistency',()=>{
  expect(()=>calc('quorum')({N:'3',R:'1.5',W:'2'})).toThrow(/whole numbers/);
  expect(calc('quorum')({N:'3',R:'2',W:'2'})).toContain('does not guarantee linearizability');
  expect(calc('quorum')({N:'3',R:'1',W:'1'})).toContain('NO GUARANTEED READ/WRITE OVERLAP');
 });
 it('rejects invalid sample size parameters',()=>{
  expect(()=>calc('sample')({N:'100',z:'1.96',p:'0.5',e:'2',rr:'0.5'})).toThrow();
 });
});
