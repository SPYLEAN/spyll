import {Link} from '../lib/router';
import {Wordmark} from '../components/Wordmark';
import {LensCharacter} from '../components/LensCompanion';
import {useApp} from '../context/AppContext';
const upcoming=[
 ['LENS','Deeper reasoning','More natural conversations, verified numerical working and a richer academic training library.'],
 ['LEARN','Visual learning','More diagrams, interactive examples and step-by-step revision.'],
 ['CAMPUS','More campus editions','Additional semesters and subjects, released only when the material is reviewed.'],
 ['MEMORY','Cross-device Study Spaces','Account-based backup and cross-device progress, once storage and privacy are ready.'],
 ['PRACTICE','Smarter revision','More mock papers, targeted practice and better guidance for weak topics.']
] as const;
export default function RoadmapPage(){
 const {settings}=useApp();
 return <div className="landing-page lens-roadmap"><header className="landing-nav"><Link to="/" aria-label="spyll. home"><Wordmark mode={settings.mode} height={30}/></Link><Link to="/" className="btn btn-secondary btn-sm">Back to home</Link><Link to="/dashboard" className="btn btn-primary btn-sm">Study now</Link></header><main className="roadmap-main" id="main-content"><section className="roadmap-hero card"><div><span className="launch-kicker">SPYLL. / THE BUILD LAB</span><h1>Here’s what<br/>we’re cooking.</h1><p>Built for students, one useful update at a time. These are planned improvements, not release-date promises.</p></div><LensCharacter size={210}/></section><section className="stack-md" aria-label="Upcoming updates"><h2>Coming soon.</h2><div className="roadmap-grid">{upcoming.map(([tag,title,desc])=><article key={tag} className="card stack-sm"><span className="badge badge-lavender">{tag} · Planned</span><h3>{title}</h3><p>{desc}</p></article>)}</div></section><section className="card card-tint-mint stack-sm"><span className="badge badge-mint">AVAILABLE NOW</span><h2>{import.meta.env.VITE_V2_WELCOME==='true'?'Explore spyll. V2.':'Try Lens V1.'}</h2><p>{import.meta.env.VITE_V2_WELCOME==='true'?'Local Study Spaces, academic shortlists, source-backed answers, focus sounds and interactive guides.':'Source-grounded academic questions, offline retrieval, and local question memory.'}</p><Link className="btn btn-primary" to="/ask">Meet Lens</Link><Link to="/updates">Read community updates</Link>{import.meta.env.VITE_V2_WELCOME==='true'&&<button type="button" className="btn btn-secondary" onClick={()=>{try{sessionStorage.setItem('spyll.release.v2.replay','1')}catch{}window.dispatchEvent(new Event('spyll:v2-replay'))}}>Replay V2 welcome</button>}</section></main></div>;
}
