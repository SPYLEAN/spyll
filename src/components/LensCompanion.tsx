import {useRef,useState} from 'react';
import './lens-character.css';
export type LensMood='idle'|'welcome'|'listening'|'searching'|'explaining'|'guide'|'celebrate'|'resting';
import {LENS_HISTORY_LIMIT,readLensHistory,type LensTurn} from '../engines/lensConversation';
/** Original responsive vector mascot: an orbiting optical lens with a book-shaped base. */
export function LensCharacter({size=92,mood='idle'}:{size?:number;mood?:LensMood}){
 return <svg width={size} height={size} viewBox="0 0 112 112" className="lens-character" data-mood={mood} role="img" aria-label="Lens, a blue optical study companion" style={{flexShrink:0,maxWidth:'100%'}}>
 <ellipse cx="56" cy="103" rx="34" ry="4" fill="#17234A" opacity=".12"/>
 <path d="M31 85Q21 99 36 100L55 94L75 100Q90 99 80 85" fill="#A6F0D1" stroke="#182751" strokeWidth="3.5" strokeLinejoin="round"/>
 <g className="lens-character-body"><path d="M18 55Q6 58 13 73L28 78M94 55Q106 58 99 73L84 78" fill="none" stroke="#182751" strokeWidth="5" strokeLinecap="round"/>
 <rect x="20" y="20" width="72" height="71" rx="27" fill="#4C6BF3" stroke="#182751" strokeWidth="3.5"/>
 <path d="M29 44Q32 29 48 29" fill="none" stroke="#B8C8FF" strokeWidth="5" strokeLinecap="round"/>
 <path d="M57 20L60 9" stroke="#182751" strokeWidth="3.5" strokeLinecap="round"/>
 <circle cx="61" cy="8" r="5" fill="#FFCF75" stroke="#182751" strokeWidth="2.5"/>
 <circle cx="56" cy="54" r="25" fill="#F7FAFF" stroke="#182751" strokeWidth="3.5"/>
 <g className="lens-character-eye"><circle cx="56" cy="54" r="17" fill="#A6F0D1" stroke="#182751" strokeWidth="3"/>
 <circle cx="56" cy="54" r="9" fill="#182751"/>
 <circle cx="59" cy="50" r="3" fill="white"/></g>
 <path d={mood==='resting'?'M48 83H64':mood==='searching'?'M50 83Q56 79 62 83':mood==='celebrate'?'M43 80Q56 96 69 80':'M44 82Q56 88 68 82'} fill="none" stroke="#182751" strokeWidth="3" strokeLinecap="round"/>
 <path className="lens-character-spark" d="M88 23l3-8 3 8 8 3-8 3-3 8-3-8-8-3z" fill="#FFB9D7" stroke="#182751" strokeWidth="2" strokeLinejoin="round"/>
 </g></svg>;
}
export function LensHistory({history,onReopen,onClear,onRestore}:{history:LensTurn[];onReopen:(turn:LensTurn)=>void;onClear:()=>void;onRestore:(turns:LensTurn[])=>void}){
 const input=useRef<HTMLInputElement>(null);
 const [message,setMessage]=useState('');
 function exportHistory(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'spyll.lens.history.v1',turns:history},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='spyll-lens-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <details className="card card-compact" style={{fontSize:'.85rem'}}>
  <summary style={{cursor:'pointer',fontWeight:750}}>Conversation memory · {history.length} saved {history.length===1?'question':'questions'}</summary>
  <div className="stack-sm" style={{marginTop:12}}>
   <p className="page-subtitle">Saved only in this browser. Reopening a question searches the current course pack again. Export a backup before clearing browser storage.</p>
   {history.map(t=><button type="button" key={t.id} className="card card-compact stack-sm" style={{textAlign:'left',overflowWrap:'anywhere'}} onClick={()=>onReopen(t)}><strong>{t.query}</strong><span>{t.title}</span><small style={{color:'var(--muted)'}}>{t.source} · v{t.version}</small></button>)}
   {!history.length&&<span style={{color:'var(--muted)'}}>Your source-backed conversations will appear here.</span>}
   <div className="row-wrap"><button type="button" className="btn btn-secondary btn-sm" onClick={exportHistory} disabled={!history.length}>Export memory</button><button type="button" className="btn btn-secondary btn-sm" onClick={()=>input.current?.click()}>Import backup</button><button type="button" className="btn btn-secondary btn-sm" disabled={!history.length} onClick={()=>{if(window.confirm('Clear Lens conversation memory on this device? Your study progress will stay intact.')){onClear();setMessage('Conversation memory cleared.')}}}>Clear memory</button></div>
   <input ref={input} type="file" accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>200000)throw Error();const data=JSON.parse(await file.text());if(data.schema!=='spyll.lens.history.v1'||!Array.isArray(data.turns))throw Error();const turns=readLensHistory(JSON.stringify(data.turns));if(!turns.length&&data.turns.length)throw Error();onRestore([...history,...turns].sort((a,b)=>b.at-a.at).filter((t,i,all)=>all.findIndex(x=>x.id===t.id)===i).slice(0,LENS_HISTORY_LIMIT));setMessage('Backup imported. Questions are re-checked against current course data.');}catch{setMessage('Could not read this Lens backup. Existing memory was preserved.');}}}/>
   {message&&<p role="status">{message}</p>}
  </div>
 </details>;
}
