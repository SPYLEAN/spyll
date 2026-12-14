import {useApp} from '../context/AppContext';
import {Link,useRouter} from '../lib/router';
import {PackGate} from '../components/PackGate';
import {recallHeaders} from '../lib/recallHeaders';
import {publishedCatalogue} from '../lib/publishedCatalogue';
export default function HeadersPage(){
 const {manifest}=useApp();const {params}=useRouter();
 const subjects=manifest?.subjects??publishedCatalogue.subjects;
 const subject=subjects.find(s=>s.id===params.get('subject'));
 return <div className="header-library recall-sheet stack-md">
  <header className="header-library-intro"><span className="signature-eyebrow">SPYLL. / LAST MINUTE</span><h1 className="page-title">Headers only.</h1><p className="page-subtitle">One subject. All five modules. Scroll, recall, repeat.</p></header>
  <nav className="header-subjects" aria-label="Choose subject for headers only">
   {subjects.map(s=><Link key={s.id} to={'/headers?subject='+encodeURIComponent(s.id)} ariaCurrent={subject?.id===s.id?'page':undefined} className={'header-subject'+(subject?.id===s.id?' active':'')}><strong>{s.shortCode}</strong><small>{s.name}</small></Link>)}
  </nav>
  {subject?<PackGate key={subject.id} subjectId={subject.id}>{pack=><div className="header-library-sheet">
   <div className="recall-sheet-title"><h2>{pack.subject.name}</h2><span>{pack.modules.length} modules · {pack.modules.reduce((n,m)=>n+m.topics.length,0)} topics</span></div>
   <nav className="recall-module-jumps" aria-label="Jump to module">{pack.modules.map(m=><a key={m.id} href={'#recall-'+m.id}>M{m.number}</a>)}</nav>
   {pack.modules.map(m=><section id={'recall-'+m.id} className="header-library-module" key={m.id} aria-labelledby={'recall-title-'+m.id}>
    <h2 className="recall-module-title" id={'recall-title-'+m.id}><span className="header-module-number">0{m.number}</span><span>{m.title}</span></h2>
    <div className="recall-topic-grid">{m.topics.map(t=><section key={t.id} className="header-library-topic"><h3>{t.title}</h3><ul>{recallHeaders(t).map((h,i)=><li key={i}>{h}</li>)}</ul></section>)}</div>
   </section>)}
   <div className="recall-end"><Link to={'/mocks?subject='+pack.subject.id} className="btn btn-primary">Test your recall</Link><a href="#main-content">Back to top</a></div>
  </div>}</PackGate>:<p className="header-library-empty">Choose a subject to open the complete revision sheet.</p>}
 </div>
}
