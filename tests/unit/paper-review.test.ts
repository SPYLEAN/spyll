import {describe,it,expect} from 'vitest';
import {isReviewReleased,reviewScore,validateReviewPaper,readReviewState,type ReviewPaper} from '../../src/engines/paperReview';
import {REVIEW_PAPERS} from '../../src/lib/paperReviews';
const q=(id:string)=>({id,label:id,question:'Example question',marks:5,answer:'Example model answer',points:[{id:'a',text:'Definition',marks:2},{id:'b',text:'Application',marks:3}]});
const paper:ReviewPaper={id:'example',subjectId:'example',title:'Example',examDate:'15 December 2026',releaseAt:'2026-12-15T12:00:00+05:30',maxMarks:10,groups:[{id:'1',part:'A',options:[q('1a')]},{id:'2',part:'B',options:[q('2a'),q('2b')]}]};
describe('post-exam review',()=>{
 it('requires the scheduled exam to have ended',()=>{expect(isReviewReleased(paper,Date.parse('2026-12-15T11:59:59+05:30'))).toBe(false);expect(isReviewReleased(paper,Date.parse(paper.releaseAt))).toBe(true)});
 it('counts only the selected OR answer and clamps point awards',()=>expect(reviewScore(paper,{choices:{'2':'2b'},awards:{'1a:a':99,'1a:b':2,'2a:a':2,'2a:b':3,'2b:a':1,'2b:b':2}})).toBe(7));
 it('validates the total and every marking rubric',()=>{expect(validateReviewPaper(paper)).toBe(true);expect(validateReviewPaper({...paper,maxMarks:15})).toBe(false);expect(validateReviewPaper({...paper,groups:[{id:'1',part:'A',options:[{...q('1a'),points:[{id:'a',text:'Definition',marks:1}]}]}]})).toBe(false)});
 it('recovers from malformed local review data',()=>expect(readReviewState('bad json')).toEqual({choices:{},awards:{}}));
});

it('keeps the elective review closed until the scheduled end',()=>{const meta=REVIEW_PAPERS['nosql-dec-2026'];expect(isReviewReleased(meta,Date.parse('2026-12-18T11:59:59+05:30'))).toBe(false);expect(isReviewReleased(meta,Date.parse(meta.releaseAt))).toBe(true)});
it('accepts valid visuals and links but rejects unsafe reference schemes',()=>{const question={...q('1a'),visual:{title:'Demo',description:'Demo',items:['One','Two'],kind:'compare' as const},references:[{title:'Docs',url:'https://example.com'}]};const p={...paper,maxMarks:5,groups:[{id:'1',part:'A' as const,options:[question]}]};expect(validateReviewPaper(p)).toBe(true);expect(validateReviewPaper({...p,groups:[{...p.groups[0],options:[{...question,references:[{title:'unsafe',url:'javascript:alert(1)'}]}]}]})).toBe(false)});
