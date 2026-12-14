import {useApp} from '../context/AppContext';
import {Link,useRouter} from '../lib/router';
import {PackGate} from '../components/PackGate';
import {publishedCatalogue} from '../lib/publishedCatalogue';
import {buildMockSets} from '../lib/mockSets';
import {Icon} from '../components/Icon';
export default function MockLibraryPage(){
 const {manifest,attempts}=useApp();const {params}=useRouter();
 const subjects=manifest?.subjects??publishedCatalogue.subjects;
 const subject=subjects.find(s=>s.id===params.get('subject'));
 return <div className="stack-md mock-library">
 <header className="header-library-intro"><span className="signature-eyebrow">SPYLL. / PRACTISE</span><h1 className="page-title">Mock exams.</h1><p className="page-subtitle">Five reproducible full-syllabus paper mixes per subject. Try a different set whenever you're ready.</p></header>
 <nav className="header-subjects" aria-label="Choose mock exam subject">{subjects.map(s=><Link key={s.id} to={'/mocks?subject='+s.id} ariaCurrent={subject?.id===s.id?'page':undefined} className={'header-subject'+(subject?.id===s.id?' active':'')}><strong>{s.shortCode}</strong><small>{s.name}</small></Link>)}</nav>
 {subject?<PackGate key={subject.id} subjectId={subject.id}>{pack=><>
 <div className="row-between"><h2>{pack.subject.name}</h2><Link to={'/subject/'+pack.subject.id+'/exam/new'} className="btn btn-secondary">Custom paper</Link></div>
 <div className="mock-paper-list">{buildMockSets(pack).map(({number,config,paper})=>{
 const previous=attempts.filter(a=>a.subjectId===pack.subject.id&&a.seed===config.seed&&a.templateId===config.templateId);
 const active=previous.find(a=>a.phase==='in_progress');
 return <article className="mock-paper-row" key={number}><span className="mock-paper-number">0{number}</span><div className="mock-paper-copy"><h3>Mock paper {number}</h3><span>{paper.totalMarks} marks · {paper.questions.length} questions · {config.durationMinutes} min</span><small>{config.officialPattern?'Verified format · practice mix':'Supplementary practice format'}{previous.length?' · '+previous.length+' saved attempt(s)':''}</small>{!paper.satisfied&&<small>Bank shortfall: {paper.shortfalls.join(' ')}</small>}</div><Link className="btn btn-primary" to={active?'/exam/'+active.id:'/subject/'+pack.subject.id+'/exam/new?template='+encodeURIComponent(config.templateId)+'&seed='+config.seed}>{active?'Resume':'Open paper'}<Icon name="arrow-right" size={15}/></Link></article>
 })}</div><p className="page-subtitle">Papers are generated from the published question bank. Different mixes may share questions; they are not official new past papers.</p>
 <div className="row-wrap"><Link className="btn btn-secondary" to={'/subject/'+pack.subject.id+'/quiz'}>MCQ practice</Link><Link className="btn btn-secondary" to={'/subject/'+pack.subject.id+'/exam/new'}>IA, sprint &amp; custom formats</Link></div>
 </>}</PackGate>:<p className="header-library-empty">Choose a subject to see its five mock papers.</p>}
 {attempts.length>0&&<section className="stack-sm"><h2>Saved attempts</h2>{attempts.filter(a=>!subject||a.subjectId===subject.id).map(a=><Link key={a.id} className="mock-history-row" to={'/exam/'+a.id+(a.phase==='in_progress'?'':'/results')}><span>{a.title}</span><small>{a.phase==='in_progress'?'Resume':'Results'}</small></Link>)}</section>}
 </div>
}
