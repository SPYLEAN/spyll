import {useState} from 'react';
import {searchSpilledNotes} from '../engines/spilledNotes';
export function LensNotes(){
 const [notes,setNotes]=useState(''),[question,setQuestion]=useState(''),[result,setResult]=useState<string[]|null>(null);
 return <details className="card card-compact lens-notes"><summary>Spill your own notes</summary><div className="stack-sm">
 <p className="page-subtitle">Paste text and ask a question about it, or request key points. Nothing is sent to a server. These are your own unverified notes, not course-verified answers.</p>
 <label className="label" htmlFor="lens-notes-input">Your material</label><textarea id="lens-notes-input" className="textarea" maxLength={24000} value={notes} onChange={e=>{setNotes(e.target.value);setResult(null)}} placeholder="Paste your notes or question material…"/>
 <form className="stack-sm" onSubmit={e=>{e.preventDefault();setResult(searchSpilledNotes(notes,question))}}><label className="label" htmlFor="lens-notes-question">Ask about your material</label><input id="lens-notes-question" className="input" maxLength={500} value={question} onChange={e=>{setQuestion(e.target.value);setResult(null)}} placeholder="What does this mean?"/><div className="row-wrap"><button className="btn btn-primary btn-sm" disabled={!notes.trim()||!question.trim()}>Find in notes</button><button type="button" className="btn btn-secondary btn-sm" disabled={!notes.trim()} onClick={()=>{setQuestion('Key points');setResult(searchSpilledNotes(notes,'Key points'))}}>Key points</button><button type="button" className="btn btn-secondary btn-sm" onClick={()=>{setNotes('');setQuestion('');setResult(null)}}>Clear notes</button></div></form>
 {result&&<div role="status" className="stack-sm"><strong>{result.length?'Relevant passages from your notes':'I could not find a matching passage.'}</strong>{result.map((s,i)=><p key={i} className="answer-block">{s}</p>)}<small>{result.length?'Extracted text, not a generated explanation or verified fact.':'Try the exact term used in your notes or add more information.'}</small></div>}
 </div></details>;
}
