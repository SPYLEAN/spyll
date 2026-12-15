import {describe,it,expect} from 'vitest';
import {searchSpilledNotes} from '../../src/engines/spilledNotes';
describe('local notes retrieval',()=>{
 const notes='CAP theorem concerns consistency, availability and partition tolerance.\nExpress is a web framework.';
 it('returns original text for relevant questions',()=>expect(searchSpilledNotes(notes,'What is partition tolerance?')).toEqual(['CAP theorem concerns consistency, availability and partition tolerance.']));
 it('abstains on unrelated questions',()=>expect(searchSpilledNotes(notes,'What is photosynthesis?')).toEqual([]));
 it('extracts original passages for key points',()=>expect(searchSpilledNotes(notes,'Key points')).toEqual(notes.split('\n')));
});
