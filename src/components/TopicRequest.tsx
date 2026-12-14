import {useState,useRef} from 'react';
import {useApp} from '../context/AppContext';
import {createClientSubmissionId,submitSpillToBackend} from '../lib/spillStore';
import {TOPIC_REQUEST_KINDS,topicRequestMessage} from '../lib/topicRequest';
import {Icon} from './Icon';
export function TopicRequest({subjectId='',moduleNumber,topicTitle='',compact=false}:{subjectId?:string;moduleNumber?:number;topicTitle?:string;compact?:boolean}){
 const {manifest,activePacks,isOnline}=useApp();
 const subjects=manifest?.subjects??Object.values(activePacks).map(p=>p.subject);
 const [open,setOpen]=useState(false),[subject,setSubject]=useState(subjectId),[module,setModule]=useState(String(moduleNumber??'unknown')),[topic,setTopic]=useState(topicTitle),[kind,setKind]=useState<string>(topicTitle?'Beginner explanation':'Missing topic'),[details,setDetails]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[status,setStatus]=useState('');
 const id=useRef(createClientSubmissionId());
 async function send(){if(!subject||topic.trim().length<2||busy||done)return;setBusy(true);setStatus('');try{const name=subjects.find(s=>s.id===subject)?.name??'Other / not available';const result=await submitSpillToBackend({clientSubmissionId:id.current,category:'missing_material',message:topicRequestMessage(topic,name,module==='unknown'?'Not specified':module==='all'?'Whole subject':'Module '+module,kind,details),isAnonymous:true,includeContext:false,attachments:[]},{isOnline});if(result.outcome==='validation_error'){setStatus(result.errors.join(' '));return}setDone(true);setStatus(result.outcome==='delivered'?'Request received by the team. Reference: '+result.record.referenceCode:'Request saved on this device. It has not reached the team yet. You can retry from the spyll. feedback panel.')}catch{setStatus('Could not save the request. Please try again.')}finally{setBusy(false)}}
 return <section className={'card card-compact stack-sm topic-request'+(compact?' topic-request-compact':'')}>
 <div className="row-between"><div><strong>{topicTitle?'Need a better explanation?':'Missing a topic?'}</strong><p style={{margin:'3px 0 0',fontSize:'.84rem',color:'var(--muted)'}}>Tell us what you want to learn next.</p></div><button type="button" className="btn btn-secondary btn-sm" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Icon name="plus" size={16}/>{open?'Close':'Request topic'}</button></div>
 {open&&<form className="stack-sm" onSubmit={e=>{e.preventDefault();void send()}}>
 <label className="stack-sm"><span className="label">Subject</span><select className="select" value={subject} required disabled={done} onChange={e=>{setSubject(e.target.value);setModule('unknown')}}><option value="">Choose a subject</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}<option value="other">Other / not yet available</option></select></label>
 <label className="stack-sm"><span className="label">Module</span><select className="select" value={module} disabled={done} onChange={e=>setModule(e.target.value)}><option value="unknown">Not sure</option><option value="all">Whole subject</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>Module {n}</option>)}</select></label>
 <label className="stack-sm"><span className="label">Specific topic</span><input className="input" value={topic} maxLength={180} minLength={2} required disabled={done} onChange={e=>setTopic(e.target.value)} placeholder="e.g. Cronbach alpha numericals"/></label>
 <label className="stack-sm"><span className="label">What would help?</span><select className="select" value={kind} disabled={done} onChange={e=>setKind(e.target.value)}>{TOPIC_REQUEST_KINDS.map(k=><option key={k}>{k}</option>)}</select></label>
 <label className="stack-sm"><span className="label">Extra details (optional)</span><textarea className="textarea" maxLength={1000} value={details} disabled={done} onChange={e=>setDetails(e.target.value)} placeholder="Which part is difficult?"/></label>
 <small style={{color:'var(--muted)'}}>Anonymous request. The team reviews requests before adding material; no automatic AI answer or promised publication date.</small>
 {status&&<div className="notice-box info" role="status">{status}</div>}
 {!done?<button type="submit" className="btn btn-primary" disabled={busy||!subject||topic.trim().length<2}>{busy?'Saving…':'Send topic request'}</button>:<button type="button" className="btn btn-secondary" onClick={()=>{setDone(false);setStatus('');setTopic('');setDetails('');id.current=createClientSubmissionId()}}>Request another topic</button>}
 </form>}
 </section>
}
