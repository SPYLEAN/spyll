import {useEffect,useMemo,useRef,useState} from 'react';
import type {AskFormattedAnswer} from '../engines/askEngine';
import {extractGuide,generateEvidenceGuide,generateSelfHostedGuide,guideEvidence,localModelAvailability,selfHostedAvailability,type GuideStep} from '../lib/evidenceGuide';
export function EvidenceGuide({query,answer}:{query:string;answer:AskFormattedAnswer}){
 const evidence=useMemo(()=>guideEvidence(answer),[answer]);
 const [availability,setAvailability]=useState('checking'),[busy,setBusy]=useState(false),[steps,setSteps]=useState<GuideStep[]|null>(null),[notice,setNotice]=useState('');
 const [method,setMethod]=useState<'local'|'self-hosted'|'extractive'>('extractive');
 const [selfHosted,setSelfHosted]=useState(false);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>{let active=true;void localModelAvailability().then(v=>{if(active)setAvailability(v)});void selfHostedAvailability().then(v=>{if(active)setSelfHosted(v)});return()=>{active=false;request.current?.abort()}},[]);
 function extract(){request.current?.abort();request.current=null;setBusy(false);setNotice('');setMethod('extractive');setSteps(extractGuide(query,evidence));}
 async function generate(provider:'local'|'self-hosted'='local'){
  request.current?.abort();const controller=new AbortController();request.current=controller;setBusy(true);setSteps(null);setNotice('');
  const timeout=window.setTimeout(()=>{
   if(request.current!==controller)return;
   controller.abort();request.current=null;setBusy(false);setMethod('extractive');setSteps(extractGuide(query,evidence));setNotice('Local AI timed out. Showing source-only revision points instead.');
  },20000);
  try{
   const result=await (provider==='self-hosted'?generateSelfHostedGuide:generateEvidenceGuide)(query,evidence,controller.signal);
   if(request.current!==controller)return;
   if(result&&!controller.signal.aborted){setMethod(provider);setSteps(result);}
   else {setMethod('extractive');setSteps(extractGuide(query,evidence));setNotice('Local AI did not return a valid guide. Showing source-only revision points instead.');}
  }catch{if(request.current===controller){setMethod('extractive');setSteps(extractGuide(query,evidence));setNotice('Local AI was unavailable or interrupted. Showing source-only revision points instead.');}}
  finally{clearTimeout(timeout);if(request.current===controller)setBusy(false);}
 }
 if(!evidence.length)return null;
 return <section className="evidence-guide stack-sm" aria-label="Optional study guide">
  <div className="row-between"><div><span className="signature-eyebrow">SPYLL. / LENS</span><h3 style={{margin:'3px 0'}}>Guided study</h3></div><span className="badge badge-outline">{availability==='available'?'Local AI ready':'Source grounded'}</span></div>
  <p className="page-subtitle" style={{margin:0}}>Organise the existing answer into short revision points. On supported devices, an installed browser model can select and arrange the same evidence. No automatic model downloads. If an owner-hosted local model is available, choosing it sends only this question and its selected source passages to that local server.</p>
  {availability!=='checking'&&availability!=='available'&&<small className="page-subtitle">Generative guidance is unavailable on this browser or its model is not installed. Source-only revision works here without a download.</small>}
  <div className="row-wrap"><button type="button" className="btn btn-secondary" onClick={extract}>Quick revision points</button>{availability==='available'&&<button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void generate()}>{busy?'Organising evidence…':'Organise with local AI'}</button>}{selfHosted&&<button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void generate('self-hosted')}>Organise with local Qwen</button>}{busy&&<button type="button" className="btn btn-sm btn-secondary" onClick={extract}>Cancel</button>}</div>
  {notice&&<p role="status">{notice}</p>}
  {steps&&<div className="stack-sm">{steps.map(step=><div className="evidence-guide-step" key={step.evidenceId}><strong>{step.label}</strong><pre className="answer-block">{evidence.find(e=>e.id===step.evidenceId)?.text}</pre></div>)}<small>{method==='self-hosted'?'Owner-hosted model selected order':method==='local'?'AI-selected order':'Extracted source passages'}; text remains from {answer.source.resourceLabel} · pack {answer.source.contentVersion}. Check against the original answer.</small></div>}
 </section>
}
