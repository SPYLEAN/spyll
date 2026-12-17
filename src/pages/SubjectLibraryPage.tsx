/**
 * Screen 3: Subject Library
 * Displays cohort subjects filtered by elective stream + optional Archive of earlier Dec 2026 exams.
 */
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { computeExamStatus, filterSubjectsByStream } from '../lib/timetable';
import { Icon } from '../components/Icon';
import { StreamSelector } from '../components/StreamSelector';
import {publishedCatalogue} from '../lib/publishedCatalogue';
import './education-ux.css';

export default function SubjectLibraryPage() {
  const { manifest, settings, activePacks, downloads, downloadSubject, isOnline } = useApp();
  const [showArchive, setShowArchive] = useState(false);
  const [search,setSearch]=useState('');
  const [allStreams,setAllStreams]=useState(true);

  const subjects = manifest?.subjects ?? publishedCatalogue.subjects;
  const visibleSubjects = (allStreams||search.trim()?subjects:filterSubjectsByStream(subjects, settings.electiveChoice)).filter(s=>[s.name,s.code,s.shortCode].join(' ').toLowerCase().includes(search.trim().toLowerCase())).slice().sort((a,b)=>Number(computeExamStatus(a.examStartIso,a.examEndIso).status==='completed')-Number(computeExamStatus(b.examStartIso,b.examEndIso).status==='completed')||a.examStartIso.localeCompare(b.examStartIso));
  const completedArchive = manifest?.completedArchive ?? [];

  return (
    <div className="stack-lg education-library">
      <div className="page-header">
        <div>
          <h1 className="page-title">Choose a subject</h1>
          <p className="page-subtitle">
            JAIN University · B.Tech CSE / CSETWO · Semester V · December 2026 Regular Examinations
          </p>
        </div>
        <Link to="/offline" className="btn btn-secondary btn-sm">
          <Icon name="upload" size={16} />
          <span>Manage Offline Storage</span>
        </Link>
      </div>

      <Link to="/nosql" className="card card-tint-lavender row-between"><div><strong>NoSQL · Last-minute edition</strong><p className="page-subtitle" style={{margin:0}}>Open the exam-eve plan, even if a different elective is selected.</p></div><Icon name="arrow-right" size={20}/></Link>
      <Link to="/backend" className="card card-tint-mint row-between"><div><strong>Back End · Last-minute edition</strong><p className="page-subtitle" style={{margin:0}}>Open the exam-eve plan, even if a different elective is selected.</p></div><Icon name="arrow-right" size={20}/></Link>
      <section className="card card-compact stack-sm">
        <label className="label" htmlFor="subject-search">Find your subject</label>
        <input id="subject-search" type="search" className="input" placeholder="Search by subject name or code" value={search} onChange={e=>setSearch(e.target.value)}/>
        <details className="education-disclosure"><summary>Elective &amp; subject options{allStreams?' · All streams':''}</summary>
          <div className="stack-sm"><p className="page-subtitle">Choose your elective for relevant exam priorities.</p><StreamSelector onSelect={choice=>setAllStreams(choice==='both')}/><label className="row"><input type="checkbox" checked={allStreams} onChange={e=>setAllStreams(e.target.checked)}/> Show all elective streams</label></div>
        </details>
      </section>
      <p className="page-subtitle" role="status">{visibleSubjects.length} subjects available{search.trim()?' matching your search':''}.</p>
      {!visibleSubjects.length&&<div className="card stack-sm"><strong>No subjects found</strong><button className="btn btn-secondary" type="button" onClick={()=>{setSearch('');setAllStreams(true)}}>Show all subjects</button></div>}

      <div className="education-module-list">
        {visibleSubjects.map((s) => {
          const st = computeExamStatus(s.examStartIso, s.examEndIso);
          const installed = activePacks[s.id];
          const dl = downloads[s.id];
          const tint =
            s.accentToken === 'pink'
              ? 'card-tint-pink'
              : s.accentToken === 'mint'
              ? 'card-tint-mint'
              : s.accentToken === 'lavender'
              ? 'card-tint-lavender'
              : 'card-tint-blue';

          return (
            <div key={s.id} className={`card ${tint} stack-md education-module-card`}>
              <div className="row-between">
                <div className="row-wrap" style={{ gap: 6 }}>
                  <span className="badge badge-cobalt">{s.code}</span>
                  <span className="badge badge-outline">{s.streamLabel}</span>
                </div>
                <span className={`badge ${st.status === 'completed' ? 'badge-outline' : 'badge-mint'}`}>
                  {st.relativeLabel}
                </span>
              </div>

              <div>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 850 }}>{s.name}</h2>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>{s.tagline}</p>
              </div>

              <div className="row-wrap" style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                <span className="row" style={{ gap: 5 }}>
                  <Icon name="calendar" size={15} />
                  {st.formattedDate} · {st.formattedWindow}
                </span>
              </div>

              <div className="row-wrap" style={{ fontSize: '0.84rem' }}>
                <span className="badge">{s.counts.modules} Modules</span>
                <span className="badge">{s.counts.topics} Topics</span>
                <span className="badge">{s.counts.questions} Questions</span>
                <span className="badge">{s.counts.flashcards} Flashcards</span>
              </div>

              {dl && dl.stage !== 'complete' && dl.stage !== 'error' && (
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${dl.percent}%` }} />
                </div>
              )}

              <div className="row-between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                <div className="row-wrap">
                  <Link to={`/subject/${s.id}`} className="btn btn-primary btn-sm">
                    <span>Open Subject</span>
                    <Icon name="arrow-right" size={15} />
                  </Link>

                </div>
                {installed ? (
                  <span className="badge badge-mint">
                    <Icon name="check-circle" size={14} /> Offline Ready (v{installed.packVersion})
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    disabled={!isOnline}
                    onClick={() => downloadSubject(s.id).catch(() => {})}
                  >
                    Download ({Math.round(s.bytes / 1024)} KB)
                  </button>
                )}
              </div>
              <details className="education-disclosure"><summary>More subject tools</summary><div className="education-secondary"><Link to={`/mocks?subject=${s.id}`} className="btn btn-secondary btn-sm">Mock papers</Link><Link to={`/subject/${s.id}/exam/new`} className="btn btn-secondary btn-sm">Create mock exam</Link><Link to={`/headers?subject=${s.id}`} className="btn btn-secondary btn-sm">Headers Only</Link></div></details>
            </div>
          );
        })}
      </div>

      {/* Completed Early December Archive (Collapsed by default, never shown as upcoming) */}
      {completedArchive.length > 0 && (
        <div className="card card-compact stack-sm">
          <div className="row-between">
            <div>
              <strong>Completed Earlier in Dec 2026 ({completedArchive.length} exams)</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                Archived timetable entries only — not shown as upcoming priorities.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setShowArchive((p) => !p)}
            >
              {showArchive ? 'Hide archive' : 'View archive'}
            </button>
          </div>
          {showArchive && (
            <div className="table-wrap">
              <table className="spyll-table">
                <thead>
                  <tr>
                    <th>Date (IST)</th>
                    <th>Code</th>
                    <th>Subject</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {completedArchive.map((c) => (
                    <tr key={c.code}>
                      <td>{c.examDate}</td>
                      <td><code>{c.code}</code></td>
                      <td>{c.name}</td>
                      <td><span className="badge badge-outline">Completed · No pack bundled</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
