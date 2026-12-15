import {useEffect,useRef,useState,type ReactNode} from 'react';
import './study-result.css';
import {GuideInline} from './GuideInline';
/** Native top-layer dialog, safe above the existing custom assistant drawer. */
export function StudyResult({title,children,enabled=true,active=true,resultKey}:{title:string;children:ReactNode;enabled?:boolean;active?:boolean;resultKey:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(enabled);
 const lastKey=useRef(resultKey);
 useEffect(()=>{if(lastKey.current!==resultKey){lastKey.current=resultKey;setOpen(true)}},[resultKey]);
 useEffect(()=>{const node=dialog.current;if(!enabled||!node)return;
  if(active&&open&&!node.open){try{node.showModal()}catch{setOpen(false)}}
  else if((!active||!open)&&node.open)node.close();
 },[enabled,active,open]);
 useEffect(()=>()=>{if(dialog.current?.open)dialog.current.close()},[]);
 if(!enabled)return <>{children}</>;
 return <><div className="card card-compact stack-sm" aria-live="polite"><strong>{title} is ready.</strong><button type="button" className="btn btn-primary" onClick={()=>setOpen(true)}>Open study result</button></div>
 <dialog ref={dialog} className="study-result-dialog" aria-label={title} onCancel={e=>{e.preventDefault();setOpen(false)}} onClose={()=>{if(active&&!dialog.current?.open)setOpen(false)}}>
 <header className="study-result-header"><div><span className="signature-eyebrow">SPYLL. / STUDY WORKSPACE</span><strong>{title}</strong></div><button type="button" className="btn btn-secondary" autoFocus onClick={()=>setOpen(false)}>Back to chat</button></header>
 <div className="study-result-body stack-md"><GuideInline key={title} id={title} steps={title.includes('plan')?['Review the suggested tasks, duration and module scope. Adjust the plan before saving.','Save and start studying to open your Study Space. You can resume it from the dashboard.']:title.includes('shortlist')?['Review the selected modules, marks and question types. Adjust filters to narrow your list.','Open a question to study the answer and its source. These are revision suggestions, not exam predictions.']:['Read the syllabus-backed answer and check the source label.','Use Back to chat to ask a follow-up, request simpler notes or make a study plan.']}/>{children}</div>
 </dialog></>;
}
