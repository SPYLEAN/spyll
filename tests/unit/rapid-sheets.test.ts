import {describe,it,expect} from 'vitest';
import {getRapidSheet,RAPID_SHEETS} from '../../src/lib/rapidSheets';
describe('Last Minute Edition revision sheets',()=>{
 it('covers all twenty active modules with meaningful revision content',()=>{
  expect(Object.keys(RAPID_SHEETS).sort()).toEqual(['bcst-22hss101','bp-23csede11','dmnd-23csede21','rm-22hss203']);
  for(const subject of Object.keys(RAPID_SHEETS)){
   expect(RAPID_SHEETS[subject]).toHaveLength(5);
   for(let n=1;n<=5;n++){
    const s=getRapidSheet(subject,n)!;
    expect(s.idea.length).toBeGreaterThan(20);
    expect(s.flow.length).toBeGreaterThanOrEqual(3);
    expect(s.points.length).toBeGreaterThanOrEqual(5);
    expect(s.cue.length).toBeGreaterThan(20);
   }
  }
 });
 it('does not invent missing content',()=>{
  expect(getRapidSheet('unknown',1)).toBeUndefined();
  expect(getRapidSheet('rm-22hss203',6)).toBeUndefined();
 });
});
