import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 14: Study Progress & Mastery Analytics (SCORE Engine)
 * Computes honest real local metrics only — separates auto-graded objective accuracy
 * from self-assessed descriptive performance, never shows fake scores or pass guarantees.
 */
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { computeSubjectScore } from '../engines/scoreEngine';
import { computeSeparatedScores } from '../engines/examEngine';
import { Icon } from '../components/Icon';

export default function ProgressAnalyticsPage() {
  const { activePacks, progress, attempts, mistakes, flashcardProgress } = useApp();

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);
  const fcList = useMemo(() => [...flashcardProgress.values()], [flashcardProgress]);

  const reports = useMemo(
    () =>
      packList.map((pack) =>
        computeSubjectScore(pack, progress, attempts, mistakes, fcList)
      ),
    [packList, progress, attempts, mistakes, fcList]
  );

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Score & Mastery Analytics</h1><StudyMoment kind="focus" text="Progress is personal. Every concept counts."/>
          <p className="page-subtitle">
            Real on-device metrics computed strictly from your study sessions, self-assessed mocks, flashcards, and mistakes.
          </p>
        </div>
        <Link to="/settings" className="btn btn-secondary btn-sm">
          Export Progress Backup
        </Link>
      </div>

      <div className="notice-box info">
        <Icon name="chart" size={18} />
        <div className="stack-sm" style={{ gap: 4 }}>
          <div>
            <strong>Honest Measurement:</strong> Practice mastery reflects local revision activity and self-assessment — it is never a guarantee of your university examination score. Auto-graded objective scores and self-assessed descriptive marks are always reported separately.
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            <strong>How mastery is calculated:</strong> Syllabus coverage counts topics you marked studied. Topic mastery requires completing concepts and graduating open mistakes with 2 consecutive confident passes in LOOP. Multi-session improvement appears only after 2+ comparable completed mocks.
          </div>
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Download a subject pack to begin tracking syllabus coverage and analytics.
          </p>
        </div>
      ) : (
        <div className="stack-md">
          {reports.map((r) => (
            <div key={r.subjectId} className="card stack-md">
              <div className="row-between">
                <div>
                  <span className="badge badge-cobalt">{r.subjectCode}</span>
                  <h2 style={{ margin: '6px 0 0', fontSize: '1.2rem', fontWeight: 850 }}>
                    {r.subjectName}
                  </h2>
                </div>
                <Link to={`/subject/${r.subjectId}`} className="btn btn-sm btn-secondary">
                  Open Subject →
                </Link>
              </div>

              <div className="grid-4">
                <div className="card card-compact">
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>
                    SYLLABUS COVERAGE
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 850, marginTop: 4 }}>
                    {r.syllabusCoveragePct}%
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {r.studiedTopics}/{r.totalTopics} topics studied · {r.masteredTopics} mastered
                  </div>
                </div>

                <div className="card card-compact">
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>
                    OBJECTIVE ACCURACY
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 850, marginTop: 4 }}>
                    {r.objectiveAccuracyPct !== null ? `${r.objectiveAccuracyPct}%` : '—'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {r.objectiveQuestionsGraded > 0
                      ? `${r.objectiveQuestionsGraded} auto-graded MCQs`
                      : 'No MCQs attempted'}
                  </div>
                </div>

                <div className="card card-compact">
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>
                    SELF-ASSESSED DESCRIPTIVE
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 850, marginTop: 4 }}>
                    {r.selfAssessedDescriptivePct !== null ? `${r.selfAssessedDescriptivePct}%` : '—'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {r.descriptiveQuestionsAssessed > 0
                      ? `${r.descriptiveQuestionsAssessed} rubric-assessed answers`
                      : 'No mocks assessed yet'}
                  </div>
                </div>

                <div className="card card-compact">
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>
                    FLASHCARDS & MISTAKES
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 850, marginTop: 4 }}>
                    {r.flashcardsReviewed}/{r.flashcardsTotal}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {r.unresolvedMistakes} open · {r.masteredMistakes} loop-mastered
                  </div>
                </div>
              </div>

              {(() => {
                const pack = activePacks[r.subjectId];
                const subjAttempts = pack
                  ? attempts
                      .filter((a) => a.subjectId === r.subjectId && a.phase === 'completed')
                      .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
                      .map((a) => computeSeparatedScores(a, pack))
                      .filter((s) => s.descriptivePct !== null || s.objectivePct !== null)
                  : [];
                if (subjAttempts.length < 2) return null;
                const first = subjAttempts[0]!;
                const latest = subjAttempts[subjAttempts.length - 1]!;
                const firstPct = first.descriptivePct ?? first.objectivePct ?? 0;
                const latestPct = latest.descriptivePct ?? latest.objectivePct ?? 0;
                const delta = latestPct - firstPct;
                return (
                  <div className="notice-box success" style={{ padding: '10px 14px', fontSize: '0.86rem' }}>
                    <strong>Measured Trend ({subjAttempts.length} completed sessions):</strong>{' '}
                    Initial {firstPct}% → Latest {latestPct}% (
                    {delta >= 0 ? `+${delta}% improvement` : `${delta}% change`})
                  </div>
                );
              })()}

              {r.recurringWeakTopics.length > 0 && (
                <div>
                  <strong style={{ fontSize: '0.88rem' }}>Recurring Weak Topics:</strong>
                  <div className="row-wrap" style={{ marginTop: 6 }}>
                    {r.recurringWeakTopics.map((wt) => (
                      <Link
                        key={wt.topicId}
                        to={`/subject/${r.subjectId}/module/${wt.moduleNumber}?topic=${encodeURIComponent(wt.topicId)}`}
                        className="badge badge-peach"
                      >
                        M{wt.moduleNumber}: {wt.title} ({wt.mistakeCount})
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {r.recommendedNextTopic && (
                <div className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  <div style={{ fontSize: '0.88rem' }}>
                    <strong>Recommended next:</strong> M{r.recommendedNextTopic.moduleNumber}:{' '}
                    {r.recommendedNextTopic.title}{' '}
                    <span style={{ color: 'var(--muted)' }}>— {r.recommendedReason}</span>
                  </div>
                  <Link
                    to={`/subject/${r.subjectId}/module/${r.recommendedNextTopic.moduleNumber}?topic=${encodeURIComponent(r.recommendedNextTopic.id)}`}
                    className="btn btn-sm btn-primary"
                  >
                    Study Topic →
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Examination Attempt History */}
      <div className="card stack-md">
        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
          Examination Attempt History ({attempts.length})
        </h2>
        {attempts.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            No mock examination attempts recorded yet.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="spyll-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Paper</th>
                  <th>Status</th>
                  <th>Objective (Auto)</th>
                  <th>Descriptive (Self)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => {
                  const pack = activePacks[a.subjectId];
                  const s = pack ? computeSeparatedScores(a, pack) : null;
                  return (
                    <tr key={a.id}>
                      <td>{new Date(a.updatedAt).toLocaleDateString()}</td>
                      <td><code>{a.subjectCode}</code></td>
                      <td>{a.title}</td>
                      <td>
                        <span className={`badge ${a.phase === 'completed' ? 'badge-mint' : 'badge-yellow'}`}>
                          {a.phase.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{s && s.objectiveCount > 0 ? `${s.objectiveEarned}/${s.objectiveMax}` : '—'}</td>
                      <td>
                        {s && s.descriptiveAssessedCount > 0
                          ? `${s.descriptiveEarned}/${s.descriptiveMax}`
                          : '—'}
                      </td>
                      <td>
                        <Link
                          to={a.phase === 'in_progress' ? `/exam/${a.id}` : `/exam/${a.id}/results`}
                          className="btn btn-sm btn-secondary"
                        >
                          {a.phase === 'in_progress' ? 'Resume' : 'Review'}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
