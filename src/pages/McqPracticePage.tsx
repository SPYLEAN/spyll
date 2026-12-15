import './education-ux.css';
import {StudyMoment} from '../components/StudyMoment';
/** Offline-first, source-labeled objective practice using the existing pinned exam engine. */
import { useState } from 'react';
import { PackGate } from '../components/PackGate';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { createExamAttempt, generateDeterministicPaper, type ExamGenerationConfig } from '../engines/examEngine';
import type { SubjectPack, DifficultyLevel } from '../schema/contentPack';
import { Icon } from '../components/Icon';

const SIZES = [5,10,15,25,50];
export default function McqPracticePage({ subjectId }: { subjectId: string }) {
  return <PackGate subjectId={subjectId}>{pack => <QuizSetup key={pack.subject.id} pack={pack} />}</PackGate>;
}

function QuizSetup({pack}: {pack: SubjectPack}) {
  const {params,navigate}=useRouter();
  const {attempts,mistakes,upsertAttempt}=useApp();
  const [mode,setMode]=useState<'learn'|'timed'>(params.get('mode')==='timed'?'timed':'learn');
  const [count,setCount]=useState(10);
  const [module,setModule]=useState(params.get('mod') ?? 'all');
  const [topic,setTopic]=useState(params.get('topic') ?? 'all');
  const [difficulty,setDifficulty]=useState<'all'|DifficultyLevel>('all');
  const [wrongOnly,setWrongOnly]=useState(params.get('mistakes')==='1');
  const [seed,setSeed]=useState(()=>Math.floor(Date.now()%1000000));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const active=attempts.find(a=>a.subjectId===pack.subject.id && a.phase==='in_progress');
  const missed=new Set(mistakes.filter(m=>m.subjectId===pack.subject.id && m.status!=='mastered').map(m=>m.questionId));
  const topics=pack.modules.filter(m=>module==='all'||String(m.number)===module).flatMap(m=>m.topics);
  const bank=pack.questions.filter(q=>q.type==='mcq' && q.options && q.options.length>1 && Number.isInteger(q.correctOptionIndex) && q.correctOptionIndex!>=0 && q.correctOptionIndex!<q.options.length);
  const eligible=bank.filter(q=>(module==='all'||String(q.moduleNumber)===module)&&(topic==='all'||q.topicId===topic)&&(difficulty==='all'||q.difficulty===difficulty)&&(!wrongOnly||missed.has(q.id)));
  const allowed=new Set(eligible.map(q=>q.id));
  const config: ExamGenerationConfig={
    title:`${pack.subject.shortCode} · ${mode==='learn'?'Learn as You Go':'Timed MCQ Practice'}`,
    templateId:mode==='learn'?'mcq-learn':'mcq-timed', officialPattern:false,
    sections:[{name:'MCQ practice',marksPerQuestion:1,count,perModuleSpread:module==='all'}],
    modules:module==='all'?[]:[Number(module)], types:['mcq'],
    excludeQuestionIds:bank.filter(q=>!allowed.has(q.id)).map(q=>q.id),
    timed:mode==='timed',durationMinutes:Math.max(1,Math.min(count,eligible.length)),seed
  };
  const paper=generateDeterministicPaper(pack,config);
  async function start(){
    if(busy||active||paper.questions.length===0)return;
    setBusy(true);setError('');
    try {const attempt=createExamAttempt(pack,paper,config);await upsertAttempt(attempt);navigate(`/exam/${attempt.id}`);}
    catch{setError('Could not save the practice session. Check your device storage and retry.');setBusy(false);}
  }
  return <div className="stack-lg">
    <div className="page-header"><div><Link to={`/subject/${pack.subject.id}`} className="badge badge-outline">← {pack.subject.shortCode}</Link><h1 className="page-title">MCQ Quick Practice</h1><p className="page-subtitle">{pack.subject.name} · {bank.length} objective practice questions · Works offline after download.</p></div><Link to={`/subject/${pack.subject.id}/bank?type=mcq`} className="btn btn-secondary btn-sm">Question bank</Link></div>
    <StudyMoment kind="learn" text="Brain warm-up. Take it one question at a time."/><div className="notice-box info">Supplementary syllabus-based revision. These are not official university questions or predicted examination questions.</div>
    {active&&<div className="notice-box warning row-between"><span>Resume or finish your existing session before starting another for this subject.</span><Link to={`/exam/${active.id}`} className="btn btn-sm btn-primary">Resume session</Link></div>}
    <div className="grid-2">
      <button type="button" aria-pressed={mode==='learn'} className={`card stack-sm ${mode==='learn'?'card-tint-pink':''}`} style={{textAlign:'left'}} onClick={()=>setMode('learn')}><span className="badge badge-pink">Recommended</span><strong>Learn as You Go</strong><span>Choose once, see why immediately, then move on.</span></button>
      <button type="button" aria-pressed={mode==='timed'} className={`card stack-sm ${mode==='timed'?'card-tint-blue':''}`} style={{textAlign:'left'}} onClick={()=>setMode('timed')}><span className="badge badge-cobalt">Timed</span><strong>Timed MCQ Practice</strong><span>No answer reveals until submission. One minute per available question.</span></button>
    </div>
    <section className="card stack-md">
      <h2 style={{margin:0,fontSize:'1.15rem'}}>Choose your practice scope</h2>
      <div className="stack-sm">
        <div><label className="label" htmlFor="quiz-module">Module</label><select id="quiz-module" className="select" value={module} onChange={e=>{setModule(e.target.value);setTopic('all');}}><option value="all">All modules · Mixed</option>{pack.modules.map(m=><option key={m.id} value={String(m.number)}>M{m.number}: {m.title}</option>)}</select></div>
      </div>
      <details className="education-disclosure"><summary>More practice filters{topic!=='all'||difficulty!=='all'||wrongOnly?' · Active':''}</summary><div className="stack-sm">
        <div><label className="label" htmlFor="quiz-topic">Topic</label><select id="quiz-topic" className="select" value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">All topics</option>{topics.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
        <div><label className="label" htmlFor="quiz-difficulty">Difficulty</label><select id="quiz-difficulty" className="select" value={difficulty} onChange={e=>setDifficulty(e.target.value as typeof difficulty)}><option value="all">Mixed difficulty</option><option value="easy">Foundation</option><option value="medium">Intermediate</option><option value="hard">Advanced</option></select></div>
      <label className="row"><input type="checkbox" checked={wrongOnly} onChange={e=>setWrongOnly(e.target.checked)}/> Mistakes only (unresolved)</label></div></details>
      <div className="label">Number of questions</div>
      <div className="row-wrap">{SIZES.map(n=><button key={n} type="button" className={`btn btn-sm ${count===n?'btn-primary':'btn-secondary'}`} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</button>)}<button type="button" className="btn btn-sm btn-soft" onClick={()=>setSeed((s)=>(s+104729)%1000000)}>New mix</button></div>
      <div className="card card-compact card-tint-mint row-between"><strong>{paper.questions.length} of {eligible.length} matching questions selected</strong><span>{mode==='timed'?`${config.durationMinutes} min`:'Untimed · instant explanations'}</span></div>
      {paper.questions.length<count&&<div className="notice-box warning">{eligible.length===0?'No matching MCQs in this scope. Change filters, or update your offline pack.':`Only ${paper.questions.length} unique matching MCQs are available. The session will use those questions without repeating or inventing any.`}</div>}
      {bank.length===0&&<Link to="/offline" className="btn btn-secondary">Update offline subject pack</Link>}
      {error&&<div role="alert" className="notice-box warning">{error}</div>}
      <button type="button" disabled={busy||Boolean(active)||paper.questions.length===0} className="btn btn-primary" onClick={start}><Icon name="graduation" size={16}/>{busy?'Saving…':`Start ${paper.questions.length} MCQs`}</button>
    </section>
  </div>;
}
