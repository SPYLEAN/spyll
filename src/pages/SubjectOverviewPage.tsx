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
import './education-ux.css';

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

        const base='/subject/'+pack.subject.id;
        const next=pack.modules.flatMap(m=>m.topics).find(t=>!progress.studiedTopicIds[t.id]);
        const learn=next?base+'/module/'+next.moduleNumber+'?topic='+encodeURIComponent(next.id)+'&depth=zero':base+'/module/1?depth=zero';
        return (
          <div className="stack-lg education-subject">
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

              {pack.subject.id==='dmnd-23csede21'&&<Link to="/nosql" className="btn btn-primary">Open NoSQL exam-eve plan <Icon name="arrow-right" size={16}/></Link>}
              {pack.subject.id==='bp-23csede11'&&<Link to="/backend" className="btn btn-primary">Open Back End exam-eve plan <Icon name="arrow-right" size={16}/></Link>}
              <nav className="education-actions" aria-label="Choose how to study">
                <Link to={learn} className="card card-compact education-action card-tint-blue"><Icon name="book" size={22}/><strong>Learn</strong><small>{next?'Start or continue learning':'Revisit the syllabus'}</small></Link>
                <Link to={`/headers?subject=${pack.subject.id}`} className="card card-compact education-action"><Icon name="library" size={22}/><strong>Revise</strong><small>Headers &amp; key points</small></Link>
                <Link to={base+'/bank'} className="card card-compact education-action"><Icon name="file" size={22}/><strong>Practise</strong><small>Exam questions &amp; answers</small></Link>
                <Link to={`/ask?subject=${pack.subject.id}`} className="card card-compact education-action"><Icon name="search" size={22}/><strong>Ask Lens</strong><small>Clear a doubt or make a plan</small></Link>
              </nav>
              <details className="education-disclosure"><summary>More study tools</summary><div className="education-secondary">
                <Link to={base+'/module/1'} className="btn btn-secondary">Study modules</Link>
                <Link to={base+'/module/1?depth=zero'} className="btn btn-secondary">Learn from zero</Link>
                <Link to={base+'/module/1?depth=rapid'} className="btn btn-secondary">One-page notes</Link>
                <Link to={base+'/quiz'} className="btn btn-secondary">MCQ Practice ({pack.questions.filter(q=>q.type==='mcq').length})</Link>
                <Link to={base+'/exam/new'} className="btn btn-secondary">Mock Exam</Link>
                <Link to={`/mocks?subject=${pack.subject.id}`} className="btn btn-secondary">All mock papers</Link>
                <Link to={`/clutch?subject=${pack.subject.id}`} className="btn btn-secondary">Study plan</Link>
                <Link to={`/flashcards?subject=${pack.subject.id}`} className="btn btn-secondary">Flashcards ({pack.flashcards.length})</Link>
                {(pack.formulas.length>0||pack.subject.hasCalculators)&&<Link to={base+'/module/5?tab=formulas'} className="btn btn-secondary">Formulas &amp; Calculators</Link>}
              </div></details>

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
            {pack.subject.id==='dmnd-23csede21'&&<Link to="/review/nosql-dec-2026" className="card card-tint-mint row-between"><div><strong>December 2026 answer key</strong><p className="page-subtitle" style={{margin:0}}>Post-exam model answers and self-marking.</p></div><Icon name="arrow-right" size={20}/></Link>}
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
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Choose a module</h2>
              <div className="education-module-list">
                {pack.modules.map((mod) => {
                  const studied = mod.topics.filter((t) => Boolean(progress.studiedTopicIds[t.id])).length;
                  const modQs = pack.questions.filter((q) => q.moduleNumber === mod.number).length;
                  const pct = mod.topics.length > 0 ? Math.round((studied / mod.topics.length) * 100) : 0;

                  return (
                    <article key={mod.id} className="card stack-sm education-module-card">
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

                      <details className="education-disclosure"><summary>View all {mod.topics.length} topics</summary><div className="education-topic-links">
                        {mod.topics.map((t) => (
                          <Link
                            key={t.id}
                            to={`/subject/${pack.subject.id}/module/${mod.number}?topic=${encodeURIComponent(t.id)}`}
                            className={`badge ${progress.studiedTopicIds[t.id] ? 'badge-mint' : 'badge-outline'}`}
                          >
                            {t.title}
                          </Link>
                        ))}
                      </div></details>

                      <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 6 }}>
                        <Link
                          to={`/subject/${pack.subject.id}/module/${mod.number}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Open Module {mod.number}</span>
                          <Icon name="arrow-right" size={15} />
                        </Link>
                        <Link
                          to={`/subject/${pack.subject.id}/bank?mod=${mod.number}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Practice questions
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
            <details className="card card-compact education-disclosure"><summary>Request missing study material</summary><TopicRequest key={pack.subject.id} subjectId={pack.subject.id}/></details>
          </div>
        );
      }}
    </PackGate>
  );
}
