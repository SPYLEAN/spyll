import {useEffect,useRef,useState} from 'react';
import {useApp} from '../context/AppContext';
import {Link,useRouter} from '../lib/router';
import type {ClutchPlan} from '../lib/db';
import {formatReadableAnswerText} from '../lib/formatAnswer';
import {decodeStudySpaces,encodeStudySpaces,elapsedStudySeconds,nextStudyTask,validStudySpace} from '../engines/studySpaces';
import {STUDY_VIDEOS,STUDY_EXTERNAL_VIDEOS,videoWatchUrl} from '../lib/studyVideos';
import {connectSpaceTimer,type SpaceTimerConnection} from '../study-with-me/space-timer.js';
import './study-spaces.css';
export default function StudySpacesPage(){
 const {clutchPlans,ready,attempts,removeClutchPlan,upsertClutchPlan,manifest,restoreStudySpaces}=useApp();
 const {params}=useRouter();
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 const [message,setMessage]=useState('');
 const spaces=clutchPlans.filter(validStudySpace).sort((a,b)=>(b.studySpace?.updatedAt??'').localeCompare(a.studySpace?.updatedAt??''));
 const active=spaces.find(p=>p.id===params.get('id'));
 if(attempts.some(a=>a.timed&&a.phase==='in_progress'))return <div className="card stack-sm"><h1>Study spaces are paused during timed exams.</h1><Link to="/dashboard">Return to study desk</Link></div>;
 if(active)return <ActiveSpace key={active.id} plan={active}/>;
 const rename=async(p:ClutchPlan)=>{const name=window.prompt('Name your study space',p.studySpace?.name);if(!name?.trim()||!p.studySpace)return;await upsertClutchPlan({...p,studySpace:{...p.studySpace,name:name.trim().slice(0,100),updatedAt:new Date().toISOString()}})};
 const exportSpaces=(plans:ClutchPlan[])=>{const url=URL.createObjectURL(new Blob([encodeStudySpaces(plans)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='spyll-study-spaces.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const run=async(action:()=>Promise<void>)=>{setBusy(true);setError('');setMessage('');try{await action()}catch{setError('Could not update the space. Please try again.')}finally{setBusy(false)}};
 return <div className="stack-lg" style={{maxWidth:960}}><header className="page-header"><div><h1 className="page-title">My Study Spaces</h1><p className="page-subtitle">Pick up right where you stopped. Your spaces are saved on this browser.</p></div><Link to="/ask" className="btn btn-primary">Create with Lens</Link></header>
 <div className="row-wrap"><button type="button" className="btn btn-secondary" disabled={!ready||!spaces.length||busy} onClick={()=>exportSpaces(spaces)}>Export study spaces</button><button type="button" className="btn btn-secondary" disabled={!ready||busy} onClick={()=>input.current?.click()}>Restore study spaces</button><input type="file" ref={input} accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;setBusy(true);setError('');setMessage('');try{if(file.size>2_000_000)throw Error('Too large');const records=decodeStudySpaces(await file.text());await restoreStudySpaces(records);setMessage('Restored '+records.length+' study space(s) as separate copies. Existing progress is unchanged.')}catch{setError('Invalid backup or storage unavailable. No existing spaces were replaced.')}finally{setBusy(false)}}}/></div>
 {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}{!ready?<p role="status">Loading your saved spaces…</p>:!spaces.length?<section className="card stack-sm"><h2>Your study desk is ready.</h2><p>Ask Lens for a plan, such as “I have 30 minutes to revise RM Module 1”, then save it here.</p><Link to="/ask" className="btn btn-primary">Ask for a plan</Link></section>:spaces.map(p=><article className="card stack-sm" key={p.id}><span className="badge badge-mint">{manifest?.subjects.find(s=>s.id===p.subjectId)?.shortCode??p.subjectId}</span><h2>{p.studySpace!.name}</h2><p className="page-subtitle">{p.studySpace!.objective}</p><progress style={{width:'100%'}} max={p.tasks.length} value={p.tasks.filter(t=>t.completed).length} aria-label="Study space progress"/><span>{Math.round(p.tasks.filter(t=>t.completed).length/p.tasks.length*100)}% complete · {p.tasks.filter(t=>t.completed).length}/{p.tasks.length} tasks · {Math.max(0,Math.ceil((p.budgetMinutes*60-p.studySpace!.elapsedSeconds)/60))} min remaining</span><Link className="btn btn-primary" to={'/study-spaces?id='+encodeURIComponent(p.id)}>Continue studying</Link><small>Last active: {new Date(p.studySpace!.updatedAt).toLocaleString()}</small><details><summary>Manage space</summary><div className="row-wrap"><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void run(()=>rename(p))}>Rename</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>exportSpaces([p])}>Export</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void run(async()=>{const now=new Date().toISOString();await upsertClutchPlan({...p,id:'space-'+crypto.randomUUID(),createdAt:now,studySpace:{...p.studySpace!,name:(p.studySpace!.name+' copy').slice(0,100),updatedAt:now,elapsedSeconds:0,activeTaskId:p.tasks[0]?.id},tasks:p.tasks.map(t=>({...t,completed:false,skipped:false}))})})}>Duplicate</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>{if(window.confirm('Delete this study space? Other academic progress will stay intact.'))void run(()=>removeClutchPlan(p.id))}}>Delete</button></div></details></article>)}
 <Link to="/settings" className="btn btn-secondary">Back up your study data</Link></div>
}
function ActiveSpace({plan:initialPlan}:{plan:ClutchPlan}){
 const {activePacks,upsertClutchPlan,isOnline,downloadSubject,getPackByVersion}=useApp();
 const {navigate}=useRouter();
 const [plan,setPlan]=useState(initialPlan);
 const meta=plan.studySpace!,pack=getPackByVersion(plan.subjectId,meta.packVersion)??activePacks[plan.subjectId];
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[start,setStart]=useState<number|null>(null),[now,setNow]=useState(Date.now());
 const [pendingWrites,setPendingWrites]=useState(0);
 const latest=useRef(initialPlan),running=useRef<number|null>(null),queue=useRef<Promise<boolean>>(Promise.resolve(true));
 const elapsed=elapsedStudySeconds(meta.elapsedSeconds,start,now,plan.budgetMinutes);
 const active=nextStudyTask(plan.tasks,meta.activeTaskId);
 const save=(p:ClutchPlan)=>{
  const updated={...p,studySpace:{...p.studySpace!,updatedAt:new Date().toISOString()}};
  latest.current=updated;setPlan(updated);setPendingWrites(n=>n+1);
  const pending=queue.current.then(async()=>{try{await upsertClutchPlan(updated);setError('');return true}catch{setError('Could not save progress. Use Save progress to retry.');return false}finally{setPendingWrites(n=>Math.max(0,n-1))}});
  queue.current=pending;return pending;
 };
 function checkpoint(stop:boolean,p=latest.current){
  const since=running.current;
  if(since===null)return stop?queue.current:save(p);
  const t=Date.now(),seconds=Math.max(0,Math.floor((t-since)/1000));
  const total=elapsedStudySeconds(p.studySpace!.elapsedSeconds,since,t,p.budgetMinutes);
  const stopNow=stop||total>=p.budgetMinutes*60;
  running.current=stopNow?null:since+seconds*1000;setStart(running.current);setNow(t);
  return save({...p,studySpace:{...p.studySpace!,elapsedSeconds:total}});
 }
 const checkpointRef=useRef(checkpoint);checkpointRef.current=checkpoint;
 const pause=()=>checkpoint(true);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden)void checkpointRef.current(true)};
  const pagehide=()=>{void checkpointRef.current(true)};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pagehide);
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pagehide);void checkpointRef.current(true)};
 },[]);
 useEffect(()=>{if(start===null)return;const timer=window.setInterval(()=>{const t=Date.now();setNow(t);if(running.current!==null&&(t-running.current>=5000||elapsedStudySeconds(latest.current.studySpace!.elapsedSeconds,running.current,t,latest.current.budgetMinutes)>=latest.current.budgetMinutes*60))void checkpointRef.current(false)},500);return()=>clearInterval(timer)},[start]);
 const mutate=async(p:ClutchPlan)=>{if(busy)return;setBusy(true);try{await checkpoint(false,p)}finally{setBusy(false)}};
 const leave=async(to:string)=>{setBusy(true);try{if(await pause())navigate(to)}finally{setBusy(false)}};
 const topic=active?.topicId&&pack?.modules.flatMap(m=>m.topics).find(t=>t.id===active.topicId);
 const video=topic?STUDY_VIDEOS[topic.id]:undefined,external=topic?STUDY_EXTERNAL_VIDEOS[topic.id]:undefined;
 const flashcards=topic&&pack?pack.flashcards.filter(f=>f.topicId===topic.id).slice(0,10):[];
 const questions=topic&&pack?pack.questions.filter(q=>q.topicId===topic.id&&q.verificationStatus!=='unverified_draft').sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||b.frequency-a.frequency).slice(0,8):[];
 const remaining=Math.max(0,plan.budgetMinutes*60-elapsed);
 const connection=useRef<SpaceTimerConnection|null>(null);
 const toggle=()=>{if(busy||!remaining)return;if(running.current!==null)void pause();else{const t=Date.now();running.current=t;setStart(t);setNow(t)}};
 const toggleRef=useRef(toggle);toggleRef.current=toggle;
 const snapshot={id:plan.id,name:meta.name,durationMs:plan.budgetMinutes*60000,remainingMs:remaining*1000,running:start!==null,canToggle:remaining>0&&!busy};
 const snapshotRef=useRef(snapshot);snapshotRef.current=snapshot;
 useEffect(()=>{const linked=connectSpaceTimer(snapshotRef.current,()=>toggleRef.current());connection.current=linked;return()=>{linked.disconnect();connection.current=null}},[plan.id]);
 useEffect(()=>connection.current?.update(snapshotRef.current),[plan.id,meta.name,plan.budgetMinutes,remaining,start,busy]);
 return <div className="stack-lg" style={{maxWidth:1000}}><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>void leave("/study-spaces")}>Back to My Study Spaces</button><header className="card stack-sm"><span className="badge badge-mint">SAVED STUDY SPACE</span><h1 className="page-title">{meta.name}</h1><p>{meta.objective}</p><p className="page-subtitle">{plan.honestNotice}</p><div className="row-wrap"><strong role="timer">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')} remaining</strong><button type="button" className="btn btn-primary" disabled={!remaining||busy} onClick={toggle}>{start!==null?'Pause study timer':'Start / resume timer'}</button></div><button type="button" className="btn btn-secondary btn-sm" onClick={()=>window.dispatchEvent(new Event('spyll:focus-open'))}>Focus sounds &amp; timer</button><small role="status">{pendingWrites?'Saving progress…':error?'Progress needs attention':'Progress saved on this device'}</small><small>Timer pauses when you leave this page or switch away. Your active time is checkpointed every five seconds.</small></header>
 {error&&<div role="alert" className="notice-box warning">{error}<button type="button" className="btn btn-secondary" onClick={()=>void save(latest.current)}>Save progress</button></div>}{pack&&pack.packVersion!==meta.packVersion&&<p className="notice-box warning">This plan was created with pack v{meta.packVersion}. Current material is v{pack.packVersion}; some topic links may have changed.</p>}{!pack&&<section className="card stack-sm"><p>Download the subject to view its study materials here.</p><button className="btn btn-primary" disabled={!isOnline||busy} onClick={async()=>{setBusy(true);try{await downloadSubject(plan.subjectId)}catch{setError('Download failed.')}finally{setBusy(false)}}}>Download subject</button></section>}
 <div className="space-layout"><section className="card stack-sm space-plan"><h2>Your plan</h2><p>{plan.tasks.filter(t=>t.completed).length}/{plan.tasks.length} completed</p>{plan.tasks.map((t,i)=><div key={t.id} className="space-task"><label className="row"><input type="checkbox" checked={t.completed} disabled={busy} onChange={()=>void mutate({...plan,tasks:plan.tasks.map(x=>x.id===t.id?{...x,completed:!x.completed}:x)})}/><span>{i+1}. {t.title} · {t.estimatedMinutes} min</span></label><button type="button" className="btn btn-sm btn-secondary" disabled={busy} aria-pressed={active?.id===t.id} onClick={()=>void mutate({...plan,studySpace:{...meta,activeTaskId:t.id}})}>Open step</button></div>)}</section>
 <section className="card stack-md space-material"><h2>{active?.title??'Plan complete'}</h2><p>{active?.subtitle}</p>{topic&&<><span className="badge badge-outline">Pack v{pack?.packVersion} · {topic.verificationStatus}</span><h3>Understand</h3><p style={{whiteSpace:'pre-wrap'}}>{topic.simpleExplanation||topic.meaning}</p><details><summary>Detailed explanation</summary><pre className="answer-block">{formatReadableAnswerText(topic.detailedExplanation)}</pre></details><h3>Quick revision</h3><p>{topic.quickSummary}</p><ul>{topic.headers.map((h,i)=><li key={i}>{h}</li>)}</ul>{topic.example&&<details><summary>Example</summary><p>{topic.example}</p></details>}<small>Sources: {topic.sourceRefs.join(' · ')||'Published course pack'}</small>{(video||external)&&<details><summary>Video lesson (optional)</summary><p>{video?.focus??external?.focus}</p><a href={video?videoWatchUrl(video):external!.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">{video?.title??external?.title}</a><small>External learning resource · internet required · not part of the verified answer key.</small></details>}{flashcards.length>0&&<details><summary>Flashcards ({flashcards.length})</summary><div className="stack-sm">{flashcards.map(card=><details key={card.id} className="card card-compact"><summary>{card.front}</summary><p style={{whiteSpace:'pre-wrap'}}>{card.back}</p></details>)}</div></details>}{questions.length>0&&<><h3>Practise related questions</h3>{questions.map(q=><details key={q.id}><summary>{q.marks}M · {q.question}</summary><pre className="answer-block">{formatReadableAnswerText(q.modelAnswer)}</pre><small>{q.sourceLabel} · {q.verificationStatus}</small></details>)}</>}</>}{active?.route&&<button type="button" className="btn btn-primary" disabled={busy} onClick={()=>void leave(active.route!)}>Open complete study material</button>}{active&&<button className="btn btn-secondary" disabled={busy} onClick={()=>void mutate({...plan,tasks:plan.tasks.map(t=>t.id===active.id?{...t,completed:true}:t),studySpace:{...meta,activeTaskId:plan.tasks.find(t=>t.id!==active.id&&!t.completed)?.id??active.id}})}>Complete step & continue</button>}</section></div></div>
}
