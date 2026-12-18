import {REVIEW_PAPERS} from '../lib/paperReviews';
import {Link} from '../lib/router';
import {PackGate} from '../components/PackGate';
import {Icon} from '../components/Icon';
import {getRapidSheet} from '../lib/rapidSheets';
import {buildMockSets} from '../lib/mockSets';
import {NOSQL_ID,NOSQL_BASE,EXAM_EVE_BLOCKS,NOSQL_EXAMPLES} from '../lib/nosqlExamEve';
import {BACKEND_ID,BACKEND_BLOCKS,BACKEND_EXAMPLES} from '../lib/backendExamEve';
import {STUDY_VIDEOS,STUDY_EXTERNAL_VIDEOS,videoWatchUrl} from '../lib/studyVideos';
import './education-ux.css';
import './nosql-exam-eve.css';
export default function NoSqlExamEvePage({backend=false}:{backend?:boolean}){
 const subjectId=backend?BACKEND_ID:NOSQL_ID;
 const subjectBase=backend?'/subject/'+BACKEND_ID:NOSQL_BASE;
 const blocks=backend?BACKEND_BLOCKS:EXAM_EVE_BLOCKS;
 const examples=backend?BACKEND_EXAMPLES:NOSQL_EXAMPLES;
 return <div className="stack-lg nosql-eve">
  {!backend&&<Link to="/review/nosql-dec-2026" className="card card-tint-mint row-between"><div><strong>December 2026 · Exam answer key</strong><p className="page-subtitle" style={{margin:0}}>Review the paper after the scheduled exam ends.</p></div><Icon name="arrow-right" size={20}/></Link>}
  {backend&&Date.now()>=Date.parse(REVIEW_PAPERS['nosql-dec-2026'].releaseAt)&&<section className="card card-tint-mint"><strong>Back End Programming · Answer key pending</strong><p className="page-subtitle" style={{margin:0}}>Awaiting the question paper. Study resources remain available below.</p></section>}
  <header className={"card stack-sm nosql-eve-hero "+(backend?"card-tint-mint":"card-tint-lavender")}>
   <div className="row-between"><span className="signature-eyebrow">SPYLL. / LAST MINUTE EDITION</span><span className="badge badge-outline">{backend?'23CSEDE11':'23CSEDE21'}</span></div>
   <div className="nosql-eve-title"><div><h1 className="page-title">{backend?'Back End. Before 9 AM.':'NoSQL. Before 9 AM.'}</h1><p className="page-subtitle">{backend?'Back End Programming':'Data Modelling with NoSQL Databases'} · Friday, 18 December 2026 · 9 AM–12 PM IST</p></div><img src="/assets/mascots/spyll-mascot-clutch.svg" alt="" width="100" height="80"/></div>
   <p>Five modules. One clear plan. Learn, recall, practise, correct and rest.</p>
   <div className="row-wrap"><Link to={subjectBase} className="btn btn-primary">Full subject <Icon name="arrow-right" size={16}/></Link><Link to={'/clutch?subject='+subjectId+'&mins=120'} className="btn btn-secondary">Custom 2-hour plan</Link></div>
  </header>
  <section className="card stack-md" aria-labelledby="eve-plan"><h2 id="eve-plan">Your exam-eve plan</h2><p className="page-subtitle">Suggested schedule for 17–18 December. Start at the nearest study block if joining late. Prioritise all five rapid sheets and sleep rather than cramming every mock. Adjust morning travel to your reporting time.</p>
   <ol className="nosql-plan">{blocks.map((b,i)=><li key={i}><span className="nosql-time">{b.day}<br/>{b.time}</span><div><strong>{b.title}</strong><p>{b.detail}</p>{'module' in b?<Link to={subjectBase+'/module/'+b.module+'?depth=zero'}>Learn →</Link>:'route' in b?<Link to={b.route}>Open →</Link>:null}</div></li>)}</ol>
   <div className="notice-box info"><strong>Only 2 hours left?</strong> 15 minutes per module × 5, 20 minutes MCQs, 15 minutes writing one long answer, 10 minutes error recall. Stop in time to get to the exam.</div>
  </section>
  <PackGate subjectId={subjectId}>{pack=><>
   <section className="card stack-md"><h2>Everything in one place</h2><div className="nosql-counts">{[[pack.modules.length,'Modules'],[pack.modules.flatMap(m=>m.topics).length,'Topics'],[pack.questions.length,'Questions'],[pack.questions.filter(q=>q.type==='mcq').length,'MCQs'],[pack.flashcards.length,'Flashcards'],[buildMockSets(pack).length,'Mock sets']].map(([n,l])=><div key={l}><strong>{n}</strong><small>{l}</small></div>)}</div><nav className="row-wrap" aria-label={backend?"Back End study tools":"NoSQL study tools"}><Link to={subjectBase+'/quiz'} className="btn btn-primary">Marked MCQ practice</Link><Link to={'/mocks?subject='+subjectId} className="btn btn-secondary">Five mock papers</Link><Link to={'/flashcards?subject='+subjectId} className="btn btn-secondary">Flashcards</Link><Link to={subjectBase+'/bank'} className="btn btn-secondary">Question bank</Link><Link to={'/loop?subject='+subjectId} className="btn btn-secondary">Mistake loop</Link><Link to={'/headers?subject='+subjectId} className="btn btn-secondary">Headers only</Link></nav></section>
   <section className="stack-md" aria-labelledby="eve-modules"><h2 id="eve-modules">Five modules · Learn &amp; revise</h2>{pack.modules.map(m=>{const sheet=getRapidSheet(subjectId,m.number);const worked=examples.find(x=>x.module===m.number);const base=subjectBase+'/module/'+m.number;return <article key={m.id} className="card stack-md"><div className="row-wrap"><span className="badge badge-cobalt">M{m.number}</span><span className="badge badge-outline">{m.topics.length} topics</span></div><h3>{m.title}</h3><p>{sheet?.idea??m.summary}</p>{worked&&<><div className="nosql-flow" aria-label={worked.focus}>{worked.flow.map((step,i)=><span key={step}><small>{i+1}</small>{step}</span>)}</div><details><summary>Worked example &amp; answer structure</summary><pre className="nosql-example">{worked.example}</pre><p>{worked.exam}</p></details></>}
   <div className="row-wrap"><Link className="btn btn-primary" to={base+'?depth=zero'}>Illustrated lessons</Link><Link className="btn btn-secondary" to={base+'?depth=full'}>Detailed notes</Link><Link className="btn btn-secondary" to={base+'?depth=rapid'}>One-page notes</Link><Link className="btn btn-secondary" to={subjectBase+'/quiz?mod='+m.number}>Module MCQs</Link><Link className="btn btn-secondary" to={subjectBase+'/bank?mod='+m.number}>Exam answers</Link></div>
   {sheet&&<details><summary>Rapid recall sheet</summary><ul>{sheet.points.map(x=><li key={x}>{x}</li>)}</ul><p><strong>Exam cue:</strong> {sheet.cue}</p></details>}
   <details><summary>Topic videos &amp; lesson links</summary><ul className="nosql-video-list">{m.topics.map(t=>{const v=STUDY_VIDEOS[t.id],e=STUDY_EXTERNAL_VIDEOS[t.id];return <li key={t.id}><Link to={base+'?topic='+encodeURIComponent(t.id)+'&depth=zero'}>{t.title}</Link>{v?<a href={videoWatchUrl(v)} target="_blank" rel="noopener noreferrer">{v.title} ↗</a>:e?<a href={e.url} target="_blank" rel="noopener noreferrer">{e.title} ↗</a>:<small>Read the illustrated lesson</small>}</li>})}</ul><p className="page-subtitle">Optional videos are topic-mapped supplementary resources. External playback can vary; use notes first and watch only when stuck.</p></details>
   </article>})}</section>
   <section className="card stack-md"><h2>Five practice examinations</h2><p>Each set is a reproducible full-syllabus 100-mark practice mix, not an official end-semester paper. MCQs are automatically marked; descriptive answers use self-assessment against model answers.</p>{buildMockSets(pack).map(({number,config,paper})=><Link key={number} className="card card-compact row-between" to={subjectBase+'/exam/new?template='+encodeURIComponent(config.templateId)+'&seed='+config.seed}><div><strong>Mock {number}</strong><small style={{display:'block'}}>{paper.totalMarks} marks · {paper.questions.length} questions · {config.durationMinutes} min</small></div><Icon name="arrow-right" size={16}/></Link>)}<p className="page-subtitle">Questions can repeat between sets. Use one selective mock tonight; review the other mixes only if time permits.</p></section>
   <section className="card stack-sm"><h2>Academic source note</h2><p>{pack.subject.contentNotice}</p>{pack.subject.sourceWarnings.map(w=><p key={w} className="page-subtitle">{w}</p>)}</section>
  </>}</PackGate>
 </div>
}
