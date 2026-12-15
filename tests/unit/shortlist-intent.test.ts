import {describe,it,expect} from 'vitest';
import {parseShortlist} from '../../src/engines/shortlistIntent';
const subjects=[{id:'rm-22hss203',name:'Research Methodology',code:'22HSS203',shortCode:'RM'},{id:'dmnd-23csede21',name:'NoSQL',code:'23CS EDE21',shortCode:'DMND'}];
describe('natural question filters',()=>{
 it('extracts named subject, module, marks and importance',()=>expect(parseShortlist('Give me important five-mark questions from Research Methodology Module 3',subjects)).toMatchObject({subjectId:'rm-22hss203',moduleNumber:3,marks:5,important:true}));
 it('uses current subject context',()=>expect(parseShortlist('show bookmarked numericals',subjects,{subjectId:'rm-22hss203',moduleNumber:2})).toMatchObject({moduleNumber:2,bookmarked:true,numeric:true}));
 it('does not hijack single concept questions',()=>expect(parseShortlist('What is CAP theorem in NoSQL?',subjects)).toBeNull());
 it('does not pick an arbitrary subject when ambiguous',()=>expect(parseShortlist('show questions from RM and NoSQL',subjects)?.subjectId).toBeNull());
});
