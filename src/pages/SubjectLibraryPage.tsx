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

export default function SubjectLibraryPage() {
  const { manifest, settings, activePacks, downloads, downloadSubject, isOnline } = useApp();
  const [showArchive, setShowArchive] = useState(false);

  const subjects = manifest?.subjects ?? [];
  const visibleSubjects = filterSubjectsByStream(subjects, settings.electiveChoice);
  const completedArchive = manifest?.completedArchive ?? [];

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subject Library</h1>
          <p className="page-subtitle">
            JAIN University · B.Tech CSE / CSETWO · Semester V · December 2026 Regular Examinations
          </p>
        </div>
        <Link to="/offline" className="btn btn-secondary btn-sm">
          <Icon name="upload" size={16} />
          <span>Manage Offline Storage</span>
        </Link>
      </div>

      <div className="card card-compact row-between">
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>Your Elective Stream</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Choose your Dec 18 elective so only your relevant timetable appears as active priority.
          </div>
        </div>
        <StreamSelector />
      </div>

      <div className="grid-2">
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
            <div key={s.id} className={`card ${tint} stack-md`}>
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
                  <Link to={`/subject/${s.id}/exam/new`} className="btn btn-secondary btn-sm">
                    Mock Exam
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
