import { useEffect,useMemo,useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link,useRouter } from '../lib/router';
import { generateClutchPlan } from '../engines/clutchEngine';
import {validStudySpace} from '../engines/studySpaces';
import type { ClutchPlan } from '../lib/db';
import type { StudyRequest } from '../engines/studyIntent';

export function StudyRequestCard({request,onNavigateAway}:{request:StudyRequest;onNavigateAway?:()=>void}){
  const {manifest,activePacks,progress,mistakes,isOnline,downloadSubject,upsertClutchPlan}=useApp();
  const {navigate}=useRouter();
  const subjects=manifest?.subjects??Object.values(activePacks).map(p=>p.subject);
  const [sid,setSid]=useState(request.subjectId??'');
  const [module,setModule]=useState(request.invalidModule?'invalid':String(request.moduleNumber??'all'));
  const [mins,setMins]=useState(request.minutes??30);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [name,setName]=useState('');
  const pack=activePacks[sid];
  useEffect(()=>{if(!sid||pack||!isOnline)return;let live=true;setBusy(true);setError('');downloadSubject(sid).catch(()=>{if(live)setError('Download failed. Please retry.')}).finally(()=>{if(live)setBusy(false)});return()=>{live=false}},[sid,Boolean(pack),isOnline]);
  const selectedModule=module==='all'?undefined:Number(module);
  const valid=Number.isFinite(mins)&&mins>=1&&mins<=2880&&module!=='invalid';
  const plan=useMemo(()=>pack&&valid?generateClutchPlan(pack,mins,progress,mistakes,new Set(),selectedModule):null,[pack,mins,progress,mistakes,selectedModule,valid]);
  const total=plan?.tasks.reduce((sum,t)=>sum+t.estimatedMinutes,0)??0;
  return <section className="card stack-md" aria-label="Personalized study plan">
    <div><span className="badge badge-mint">CLUTCH · Syllabus-based study plan</span><h2 style={{margin:'8px 0 4px',fontSize:'1.2rem'}}>Use your next {valid?mins:'few'} minutes wisely.</h2><p style={{margin:0,color:'var(--muted)',fontSize:'0.88rem'}}>A practical plan from your actual syllabus, topic priorities and saved mistakes. No AI-generated material.</p></div>
    {(request.ambiguousSubjects||!request.subjectId)&&<div className="notice-box info">Choose the subject you want to prepare for. Each plan covers one subject.</div>}
    {request.invalidModule&&<div className="notice-box warning">This semester has modules 1–5. Choose a supported module.</div>}
    <details className="card card-compact" open={!sid||request.invalidModule||request.minutes===null?true:undefined}><summary>Adjust subject, module or time</summary><div className="stack-sm" style={{marginTop:10}}>
      <label className="label" htmlFor="study-request-subject">Subject</label>
      <select id="study-request-subject" className="select" value={sid} onChange={e=>{setSid(e.target.value);setError('')}}><option value="">Choose a subject</option>{subjects.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select>
      <label className="label" htmlFor="study-request-module">Study scope</label>
      <select id="study-request-module" className="select" value={module} onChange={e=>setModule(e.target.value)}>{module==='invalid'&&<option value="invalid">Choose a valid module</option>}<option value="all">Whole subject syllabus</option>{[1,2,3,4,5].map(n=><option key={n} value={String(n)}>Module {n}</option>)}</select>
      <label className="label" htmlFor="study-request-time">Available minutes{request.minutes===null?' (adjust the suggested 30)':''}</label>
      <input id="study-request-time" className="input" type="number" min={1} max={2880} value={mins||''} onChange={e=>setMins(Number(e.target.value))}/>
    </div></details>
    {sid&&!pack&&<div className="notice-box info stack-sm"><span>{isOnline?'Download this subject to build the plan from its published notes.':'This subject is not downloaded. Reconnect to access its syllabus.'}</span><button type="button" className="btn btn-primary btn-sm" disabled={!isOnline||busy||saving} onClick={async()=>{setBusy(true);setError('');try{await downloadSubject(sid)}catch{setError('Download failed. Please retry.')}finally{setBusy(false)}}}>{busy?'Downloading…':'Download and prepare'}</button></div>}
    {error&&<div role="alert" className="notice-box warning">{error}</div>}
    {plan&&pack&&<><div className="notice-box info"><div><strong>{pack.subject.shortCode} · {module==='all'?'Whole syllabus':'Module '+module} · {total}/{mins} min allocated</strong><p style={{margin:'4px 0 0'}}>{plan.honestNotice}</p></div></div>
      {plan.tasks.map((t,i)=><div key={t.id} className="card card-compact stack-sm"><span className="badge badge-outline">Step {i+1} · {t.estimatedMinutes} min</span><strong>{t.title}</strong><span style={{color:'var(--muted)',fontSize:'0.84rem'}}>{t.subtitle}</span>{t.route&&<Link to={t.route} onClick={onNavigateAway} className="btn btn-sm btn-secondary">Open study material →</Link>}</div>)}
      <label className="stack-sm">Name your study space (optional)<input className="input" maxLength={100} value={name} placeholder={pack.subject.shortCode+' · '+mins+' min'} onChange={e=>setName(e.target.value)}/></label>
      <button type="button" className="btn btn-primary" disabled={saving||!plan.tasks.length} onClick={async()=>{setSaving(true);setError('');try{const now=new Date().toISOString();const id='space-'+crypto.randomUUID();const space:ClutchPlan={...plan,id,createdAt:now,studySpace:{name:name.trim()||pack.subject.shortCode+' · '+mins+' min',objective:request.query.slice(0,2000),packVersion:pack.packVersion,updatedAt:now,elapsedSeconds:0,activeTaskId:plan.tasks[0]?.id}};if(!validStudySpace(space))throw Error('Invalid space');await upsertClutchPlan(space);onNavigateAway?.();navigate('/study-spaces?id='+encodeURIComponent(id));}catch{setError('Could not save your study space. Please retry.')}finally{setSaving(false)}}}>{saving?'Saving…':'Save & start studying'}</button>
      <Link to={`/clutch?subject=${sid}&mins=${mins}${selectedModule?'&mod='+selectedModule:''}`} onClick={onNavigateAway} className="btn btn-secondary">Open in planner without saving a space</Link>
    </>}
  </section>
}
