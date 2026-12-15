/**
 * Screen 4: Subject Overview
 * Shows exam schedule, real progress metrics, source verification notices & errata warnings,
 * direct entry into all learning engines, and all 5 syllabus modules.
 */
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { computeExamStatus } from '../lib/timetable';
import { computeSubjectScore } from '../engines/scoreEngine';
import { Icon } from '../components/Icon';
import { PackGate } from '../components/PackGate';
import {TopicRequest} from '../components/TopicRequest';

export default function SubjectOverviewPage({ subjectId }: { subjectId: string }) {
  const { progress, attempts, mistakes, flashcardProgress } = useApp();

  return (
    <PackGate subjectId={subjectId}>
      {(pack) => {
        const schedule = computeExamStatus(pack.subject.examStartIso, pack.subject.examEndIso);
        const score = computeSubjectScore(
          pack,
          progress,
          attempts,
          mistakes,
          [...flashcardProgress.values()]
        );

        return (
          <div className="stack-lg">
            {/* Header */}
            <div className="card stack-md">
              <div className="row-between">
                <div className="row-wrap">
                  <Link to="/subjects" className="badge badge-outline">
                    ← All Subjects
                  </Link>
                  <span className="badge badge-cobalt">{pack.subject.code}</span>
                  <span className="badge badge-mint">{schedule.relativeLabel}</span>
                  <span className="badge badge-outline">Pack v{pack.packVersion} · Offline Ready</span>
                </div>
                <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>{schedule.countdownLabel}</span>
              </div>

              <div>
                <h1 className="page-title">{pack.subject.name}</h1>
                <p className="page-subtitle">
                  {schedule.formattedDate} · {schedule.formattedWindow} · {pack.subject.streamLabel}
                </p>
              </div>

              <div className="row-wrap subject-study-actions">
                <Link to={`/subject/${pack.subject.id}/module/1`} className="btn btn-primary">
                  <Icon name="book" size={16} />
                  <span>Study modules</span>
                </Link>
                <Link to={`/subject/${pack.subject.id}/module/1?depth=zero`} className="btn btn-secondary"><Icon name="brain" size={16}/><span>Learn from zero</span>
                </Link>
                <Link to={`/subject/${pack.subject.id}/module/1?depth=headers`} className="btn btn-secondary"><Icon name="library" size={16}/><span>Headers &amp; key points</span></Link>
                <Link to={`/subject/${pack.subject.id}/module/1?depth=rapid`} className="btn btn-secondary"><Icon name="file" size={16}/><span>One-page notes</span></Link>
                <Link to={`/subject/${pack.subject.id}/quiz`} className="btn btn-primary">
                  <Icon name="bolt" size={16} />
                  <span>MCQ Practice ({pack.questions.filter(q => q.type === 'mcq').length})</span>
                </Link>
                <Link to={`/subject/${pack.subject.id}/exam/new`} className="btn btn-secondary">
                  <Icon name="graduation" size={16} />
                  <span>Mock Exam</span>
                </Link>
                <Link to={`/subject/${pack.subject.id}/bank`} className="btn btn-secondary">
                  <Icon name="file" size={16} />
                  <span>Question Bank ({pack.questions.length})</span>
                </Link>
                <Link to={`/ask?subject=${pack.subject.id}`} className="btn btn-soft">
                  <Icon name="search" size={16} />
                  <span>Ask {pack.subject.shortCode}</span>
                </Link>
                <Link to={`/clutch?subject=${pack.subject.id}`} className="btn btn-soft">
                  <Icon name="bolt" size={16} />
                  <span>Study plan</span>
                </Link>
                <Link to={`/flashcards?subject=${pack.subject.id}`} className="btn btn-secondary">
                  <Icon name="brain" size={16} />
                  <span>Flashcards ({pack.flashcards.length})</span>
                </Link>
                {(pack.formulas.length > 0 || pack.subject.hasCalculators) && (
                  <Link
                    to={`/subject/${pack.subject.id}/module/5?tab=formulas`}
                    className="btn btn-secondary"
                  >
                    <Icon name="target" size={16} />
                    <span>Formulas & Calculators</span>
                  </Link>
                )}
              </div>

              {/* Coverage Bar */}
              <div className="stack-sm" style={{ gap: 6 }}>
                <div className="row-between" style={{ fontSize: '0.86rem' }}>
                  <span>
                    Syllabus studied: <strong>{score.studiedTopics}/{score.totalTopics}</strong> topics
                    · Questions mastered: <strong>{score.masteredQuestions}/{score.totalQuestions}</strong>
                    · Open mistakes: <strong>{score.unresolvedMistakes}</strong>
                  </span>
                  <strong>{score.syllabusCoveragePct}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${score.syllabusCoveragePct}%` }} />
                </div>
              </div>
            </div>

            {pack.subject.id==='rm-22hss203'&&<Link to="/review/rm-dec-2026" className="card card-tint-mint row-between"><div><strong>December 2026 exam review</strong><p className="page-subtitle" style={{margin:0}}>Post-exam model answers and self-marking.</p></div><Icon name="arrow-right" size={20}/></Link>}
            <TopicRequest key={pack.subject.id} subjectId={pack.subject.id}/>
            {/* Content Provenance & Source Errata Warnings */}
            <div className="notice-box info">
              <Icon name="file" size={18} />
              <div className="stack-sm" style={{ gap: 6 }}>
                <div>
                  <strong>Source & Verification Notice:</strong> {pack.subject.contentNotice}
                </div>
                {pack.subject.sourceWarnings.length > 0 && (
                  <details>
                    <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.86rem' }}>
                      View {pack.subject.sourceWarnings.length} important source warning
                      {pack.subject.sourceWarnings.length === 1 ? '' : 's'} & exam errata
                    </summary>
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                      {pack.subject.sourceWarnings.map((w, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>
                          {w}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </div>

            {/* 5 Modules Grid */}
            <div className="stack-md">
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Syllabus Modules (1–5)</h2>
              <div className="grid-2">
                {pack.modules.map((mod) => {
                  const studied = mod.topics.filter((t) => Boolean(progress.studiedTopicIds[t.id])).length;
                  const modQs = pack.questions.filter((q) => q.moduleNumber === mod.number).length;
                  const pct = mod.topics.length > 0 ? Math.round((studied / mod.topics.length) * 100) : 0;

                  return (
                    <div key={mod.id} className="card stack-sm">
                      <div className="row-between">
                        <span className="badge badge-cobalt">Module {mod.number}</span>
                        <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                          ~{mod.estimatedMinutes} min · {modQs} Qs
                        </span>
                      </div>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.12rem', fontWeight: 800 }}>
                        {mod.title}
                      </h3>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                        {studied}/{mod.topics.length} topics studied
                      </div>

                      <div className="row-wrap" style={{ gap: 6 }}>
                        {mod.topics.slice(0, 5).map((t) => (
                          <Link
                            key={t.id}
                            to={`/subject/${pack.subject.id}/module/${mod.number}?topic=${encodeURIComponent(t.id)}`}
                            className={`badge ${progress.studiedTopicIds[t.id] ? 'badge-mint' : 'badge-outline'}`}
                          >
                            {t.title}
                          </Link>
                        ))}
                        {mod.topics.length > 5 && (
                          <span className="badge badge-outline">+{mod.topics.length - 5} more</span>
                        )}
                      </div>

                      <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <Link
                          to={`/subject/${pack.subject.id}/module/${mod.number}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Decode Module {mod.number}</span>
                          <Icon name="arrow-right" size={15} />
                        </Link>
                        <Link
                          to={`/subject/${pack.subject.id}/bank?mod=${mod.number}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Module Qs
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }}
    </PackGate>
  );
}
