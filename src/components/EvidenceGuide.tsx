import {useEffect,useMemo,useRef,useState} from 'react';
import type {AskFormattedAnswer} from '../engines/askEngine';
import {generateEvidenceGuide,guideEvidence,localModelAvailability,type GuideStep} from '../lib/evidenceGuide';
export function EvidenceGuide({query,answer}:{query:string;answer:AskFormattedAnswer}){
 const evidence=useMemo(()=>guideEvidence(answer),[answer]);
 const [availability,setAvailability]=useState('checking'),[busy,setBusy]=useState(false),[steps,setSteps]=useState<GuideStep[]|null>(null),[notice,setNotice]=useState('');
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{let active=true;void localModelAvailability().then(v=>{if(active)setAvailability(v)});return()=>{active=false;request.current?.abort()}},[]);
 async function generate(){
  request.current?.abort();const controller=new AbortController();request.current=controller;setBusy(true);setSteps(null);setNotice('');
  const timeout=window.setTimeout(()=>controller.abort(),20000);
  try{
   const result=await generateEvidenceGuide(query,evidence,controller.signal);
   if(request.current!==controller)return;
   if(result&&!controller.signal.aborted)setSteps(result);
   else setNotice('No valid study guide was returned. Use the source-backed answer above.');
  }catch{if(request.current===controller)setNotice('The local model could not finish. The original answer is unchanged.');}
  finally{clearTimeout(timeout);if(request.current===controller)setBusy(false);}
 }
 if(!evidence.length||availability!=='available')return null;
 return <section className="evidence-guide stack-sm" aria-label="Optional AI study guide">
  <div className="row-between"><div><span className="signature-eyebrow">SPYLL. / LENS</span><h3 style={{margin:'3px 0'}}>Guided study</h3></div><span className="badge badge-outline">On-device beta</span></div>
  <p className="page-subtitle" style={{margin:0}}>Use your browser’s installed language model to organise existing course evidence. No new academic claims, uploads or automatic downloads.</p>
  <div className="row-wrap"><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void generate()}>{busy?'Organising evidence…':'Organise this answer'}</button>{busy&&<button type="button" className="btn btn-sm btn-secondary" onClick={()=>request.current?.abort()}>Cancel</button>}</div>
  {notice&&<p role="status">{notice}</p>}
  {steps&&<div className="stack-sm">{steps.map(step=><div className="evidence-guide-step" key={step.evidenceId}><strong>{step.label}</strong><pre className="answer-block">{evidence.find(e=>e.id===step.evidenceId)?.text}</pre></div>)}<small>AI-selected order; text remains from {answer.source.resourceLabel} · pack {answer.source.contentVersion}. Check against the original answer.</small></div>}
 </section>
}
