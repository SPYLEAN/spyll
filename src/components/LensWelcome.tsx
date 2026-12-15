import {useEffect,useState} from 'react';
import {Link} from '../lib/router';
import {LensCharacter} from './LensCompanion';
import {openStudyHelp} from './SpillLauncher';
const KEY='spyll.lens.guide.v1';
const steps=[
 {title:'Pick a subject.',body:'Open Subjects to choose your course. Learn from full explanations or start with the key points.',to:'/subjects',action:'Open subjects'},
 {title:'Revise in minutes.',body:'Headers Only is the quick route to every module’s essential points. No need to read everything again.',to:'/headers',action:'Try Headers Only'},
 {title:'Practise, then improve.',body:'Try a mock or MCQs. Review mistakes and repeat weak topics at your own pace.',to:'/mocks',action:'Open mock exams'},
 {title:'Spyll your doubts.',body:'Tap Lens whenever you are stuck. Ask about the syllabus, follow up, or paste your own notes.',to:'/ask',action:'Meet Lens'},
] as const;
export function LensWelcome(){
 if(import.meta.env.VITE_V2_WELCOME==='true')return null;
 return <LegacyLensWelcome/>;
}
function LegacyLensWelcome(){
 const [show,setShow]=useState(()=>{try{return localStorage.getItem(KEY)!=='done'}catch{return true}});
 const [step,setStep]=useState(0);
 useEffect(()=>{const replay=()=>{setStep(0);setShow(true)};window.addEventListener('spyll:guide-replay',replay);return()=>window.removeEventListener('spyll:guide-replay',replay)},[]);
 const finish=()=>{setShow(false);try{localStorage.setItem(KEY,'done')}catch{}};
 if(!show)return <button type="button" className="btn btn-secondary btn-sm lens-guide-replay" onClick={()=>{setStep(0);setShow(true)}}>How to use spyll.</button>;
 const item=steps[step]!;
 return <section className="card lens-welcome" aria-label="Getting started with spyll">
  <LensCharacter size={108}/>
  <div className="stack-sm lens-welcome-copy"><div className="row-between"><span className="signature-eyebrow">LENS GUIDE · {step+1}/{steps.length}</span><button type="button" className="btn btn-sm btn-secondary" onClick={finish}>Skip guide</button></div>
  <h2 aria-live="polite">{item.title}</h2><p>{item.body}</p>
  <div className="row-wrap">{step===3?<button className="btn btn-secondary btn-sm" type="button" onClick={()=>{finish();openStudyHelp()}}>Meet Lens</button>:<Link className="btn btn-secondary btn-sm" to={item.to}>{item.action}</Link>}
  {step>0&&<button type="button" className="btn btn-sm btn-secondary" onClick={()=>setStep(s=>s-1)}>Back</button>}<button type="button" className="btn btn-primary btn-sm" onClick={()=>step===steps.length-1?finish():setStep(s=>s+1)}>{step===steps.length-1?'Done':'Next'}</button></div></div>
 </section>;
}
