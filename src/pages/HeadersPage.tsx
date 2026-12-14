import {useApp} from '../context/AppContext';
import {Link,useRouter} from '../lib/router';
import {PackGate} from '../components/PackGate';
import {Icon} from '../components/Icon';

export default function HeadersPage(){
 const {manifest}=useApp();const {params,navigate}=useRouter();
 const subjects=manifest?.subjects??[];
 const subject=subjects.find(s=>s.id===params.get('subject'));
 return <div className="header-library stack-md">
  <header className="header-library-intro"><span className="signature-eyebrow">SPYLL. / LAST MINUTE</span><h1 className="page-title">Headers only.</h1><p className="page-subtitle">All the essential headings and key points. Nothing extra.</p></header>
  <nav className="header-subjects" aria-label="Choose subject for headers only">
   {subjects.map(s=><Link key={s.id} to={'/headers?subject='+encodeURIComponent(s.id)} className={'header-subject'+(subject?.id===s.id?' active':'')}><strong>{s.shortCode}</strong><small>{s.name}</small></Link>)}
  </nav>
  {subject?<PackGate key={subject.id} subjectId={subject.id}>{pack=><div className="header-library-sheet"><div className="row-between"><h2>{pack.subject.name}</h2><button className="btn btn-sm btn-secondary" type="button" onClick={()=>navigate('/headers')}>Change subject</button></div>{pack.modules.map(m=><details className="header-library-module" key={m.id} open={m.number===1}><summary><span className="header-module-number">0{m.number}</span><span><strong>{m.title}</strong><small>{m.topics.length} topics</small></span></summary><div className="header-module-body">{m.topics.map(t=><section key={t.id} className="header-library-topic"><h3>{t.title}</h3>{t.headers.length>0&&<ul>{[...new Set(t.headers.filter(h=>h.trim()))].map((h,i)=><li key={i}>{h}</li>)}</ul>}<Link className="header-topic-link" to={`/subject/${pack.subject.id}/module/${m.number}?depth=full&topic=${encodeURIComponent(t.id)}`}>Read topic <Icon name="arrow-right" size={13}/></Link></section>)}</div></details>)}</div>}</PackGate>:<p className="header-library-empty">Choose a subject above to open its complete five-module revision sheet.</p>}
 </div>
}
