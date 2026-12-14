import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 9: Examination Results & Transparent Self-Assessment
 * - Auto-graded objective scores & self-assessed descriptive marks kept strictly separate
 * - Side-by-side student answer vs structured model answer & mark-specific rubric
 * - Sends wrong, skipped, partial (<65%), and low-confidence answers into Mistake Vault
 */
import { useMemo, useState } from 'react';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { computeSeparatedScores } from '../engines/examEngine';
import { extractMistakesFromAttempt } from '../engines/loopEngine';
import type { ConfidenceLevel, DescriptiveSelfAssessment, ExamAttempt } from '../lib/db';
import { Icon } from '../components/Icon';

export default function ExamResultsPage({ attemptId }: { attemptId: string }) {
  const { attempts, mistakes, getPackByVersion, upsertAttempt, upsertMistakes } = useApp();
  const attempt = attempts.find((a) => a.id === attemptId);
  const [syncedMessage, setSyncedMessage] = useState<string | null>(null);

  const pack = attempt ? getPackByVersion(attempt.subjectId, attempt.packVersion) : null;
  const qById = useMemo(() => new Map((pack?.questions ?? []).map((q) => [q.id, q])), [pack]);

  if (!attempt || !pack) {
    return (
      <div className="card stack-md" style={{ maxWidth: 560, margin: '24px auto' }}>
        <h1 className="page-title">Results unavailable</h1>
        <Link to="/subjects" className="btn btn-primary">
          Back to Subjects
        </Link>
      </div>
    );
  }

  if (attempt.phase === 'in_progress') return <div className="card stack-md"><h1 className="page-title">Finish your examination first</h1><Link to={`/exam/${attempt.id}`} className="btn btn-primary">Resume examination</Link></div>;
  const summary = computeSeparatedScores(attempt, pack);
  const isMcqPractice = attempt.templateId.startsWith('mcq-');

  const saveSelfAssessment = async (
    questionId: string,
    maxMarks: number,
    patch: Partial<DescriptiveSelfAssessment>
  ) => {
    const prev = attempt.descriptiveAssessments[questionId] ?? {
      questionId,
      awardedMarks: 0,
      maxMarks,
      confidence: 'medium' as ConfidenceLevel,
      checkedCriteria: [],
      assessedAt: new Date().toISOString(),
    };
    const nextRec: DescriptiveSelfAssessment = {
      ...prev,
      ...patch,
      maxMarks,
      assessedAt: new Date().toISOString(),
    };
    const updated: ExamAttempt = {
      ...attempt,
      updatedAt: new Date().toISOString(),
      descriptiveAssessments: {
        ...attempt.descriptiveAssessments,
        [questionId]: nextRec,
      },
    };
    await upsertAttempt(updated);
  };

  const handleFinalizeAndSyncMistakes = async () => {
    const finalized: ExamAttempt = {
      ...attempt,
      phase: 'completed',
      updatedAt: new Date().toISOString(),
    };
    await upsertAttempt(finalized);
    const extracted = extractMistakesFromAttempt(finalized, pack, mistakes);
    if (extracted.length > 0) {
      await upsertMistakes(extracted);
    }
    setSyncedMessage(
      extracted.length > 0
        ? `Assessment finalized! ${extracted.length} missed, skipped, or low-confidence item${extracted.length > 1 ? 's' : ''} added to your Mistake Vault.`
        : 'Assessment finalized! All questions met your confidence target — great work.'
    );
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="row-wrap" style={{ marginBottom: 6 }}>
            <Link to={`/subject/${pack.subject.id}`} className="badge badge-outline">
              ← {pack.subject.code}
            </Link>
            <span className={`badge ${attempt.phase === 'completed' ? 'badge-mint' : 'badge-yellow'}`}>
              {attempt.phase === 'completed' ? 'Finalized' : 'Self-Assessment In Progress'}
            </span>
          </div>
          <h1 className="page-title">{attempt.title} — Results</h1><StudyMoment kind="win" text="Practice finished. Every answer is a chance to learn."/>
          <p className="page-subtitle">
            Objective items are graded automatically. Descriptive answers require transparent self-assessment against the model answer and rubric.
          </p>
        </div>
        <div className="row-wrap">
          <Link to="/loop" className="btn btn-primary btn-sm">
            <Icon name="loop" size={16} />
            <span>Open Mistake Loop</span>
          </Link>
          {isMcqPractice && <Link to={`/subject/${pack.subject.id}/quiz?mistakes=1`} className="btn btn-secondary btn-sm">Retry missed MCQs</Link>}
          <Link to={isMcqPractice ? `/subject/${pack.subject.id}/quiz` : `/subject/${pack.subject.id}/exam/new`} className="btn btn-secondary btn-sm">
            {isMcqPractice ? 'New MCQ Practice' : 'New Mock Exam'}
          </Link>
        </div>
      </div>

      {/* Separated Score Summary Cards */}
      <div className="grid-4">
        <div className="card card-compact">
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
            AUTO-GRADED OBJECTIVE
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 850, marginTop: 4 }}>
            {summary.objectiveCount > 0
              ? `${summary.objectiveEarned}/${summary.objectiveMax} (${summary.objectivePct}%)`
              : 'N/A'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            {summary.objectiveCount} MCQ item{summary.objectiveCount === 1 ? '' : 's'}
          </div>
        </div>

        <div className="card card-compact">
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
            SELF-ASSESSED DESCRIPTIVE
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 850, marginTop: 4 }}>
            {summary.descriptiveAssessedCount > 0
              ? `${summary.descriptiveEarned}/${summary.descriptiveMax} (${summary.descriptivePct}%)`
              : `0/${summary.descriptiveMax}`}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            {summary.descriptiveAssessedCount}/{summary.descriptiveCount} assessed
          </div>
        </div>

        <div className="card card-compact">
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
            SKIPPED QUESTIONS
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 850, marginTop: 4 }}>
            {summary.skippedCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Sent to Mistake Vault</div>
        </div>

        <div className="card card-compact">
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
            PACK VERSION
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 6 }}>
            v{attempt.packVersion}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Seed #{attempt.seed}</div>
        </div>
      </div>

      {syncedMessage && (
        <div className="notice-box success row-between">
          <div>{syncedMessage}</div>
          <Link to="/loop" className="btn btn-sm btn-primary">
            Practice what you missed →
          </Link>
        </div>
      )}

      {/* Deterministic Post-Exam Guidance (computed from weakest/skipped modules in this paper) */}
      {(() => {
        const modMisses = new Map<number, number>();
        for (const qId of attempt.questionIds) {
          const q = qById.get(qId);
          if (!q) continue;
          const ans = attempt.answers[qId];
          const obj = attempt.objectiveGrades[qId];
          const self = attempt.descriptiveAssessments[qId];
          const weak =
            (q.type === 'mcq' && (!obj || !obj.isCorrect)) ||
            (q.type !== 'mcq' &&
              (!ans?.textAnswer?.trim() || (self && self.awardedMarks / q.marks < 0.65)));
          if (weak) modMisses.set(q.moduleNumber, (modMisses.get(q.moduleNumber) ?? 0) + 1);
        }
        const weakest = [...modMisses.entries()].sort((a, b) => b[1] - a[1])[0];
        if (!weakest) return null;
        const weakMod = pack.modules.find((m) => m.number === weakest[0]);
        return (
          <div className="card card-tint-lavender row-between">
            <div className="stack-sm" style={{ gap: 4 }}>
              <strong style={{ fontSize: '0.94rem' }}>
                Recommended next focus: Module {weakest[0]}
                {weakMod ? ` — ${weakMod.title}` : ''}
              </strong>
              <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                {weakest[1]} question{weakest[1] === 1 ? '' : 's'} in this module were skipped or need strengthening. Revise the core notes, then re-test in LOOP.
              </span>
            </div>
            <div className="row-wrap" style={{ gap: 8 }}>
              <Link to={`/subject/${pack.subject.id}/module/${weakest[0]}`} className="btn btn-sm btn-primary">
                Revise Module {weakest[0]} →
              </Link>
              <Link to={`/ask?subject=${pack.subject.id}`} className="btn btn-sm btn-secondary">
                Ask a doubt
              </Link>
            </div>
          </div>
        );
      })()}

      {/* Question-by-Question Review & Rubric Grading */}
      <div className="stack-md">
        {attempt.questionIds.map((qId, idx) => {
          const q = qById.get(qId);
          if (!q) return null;
          const ans = attempt.answers[qId];
          const objGrade = attempt.objectiveGrades[qId];
          const self = attempt.descriptiveAssessments[qId];

          return (
            <div key={qId} className="card stack-md">
              <div className="row-between">
                <div className="row-wrap" style={{ gap: 6 }}>
                  <span className="badge badge-cobalt">Q{idx + 1} · {q.marks}M</span>
                  <span className="badge">Module {q.moduleNumber}</span>
                  <span className="badge badge-outline">{q.id}</span>
                  {q.type === 'mcq' && objGrade && (
                    <span className={`badge ${objGrade.isCorrect ? 'badge-mint' : 'badge-peach'}`}>
                      {objGrade.isCorrect ? 'Correct (Auto-graded)' : 'Incorrect (Auto-graded)'}
                    </span>
                  )}
                </div>
                {q.type !== 'mcq' && self && (
                  <span className="badge badge-lavender">
                    Self-assessed: {self.awardedMarks}/{q.marks}M ({self.confidence} confidence)
                  </span>
                )}
              </div>

              <div style={{ fontWeight: 750, fontSize: '1rem' }}>{q.question}</div>

              {q.type === 'mcq' && q.options ? (
                <div className="stack-sm">
                  {q.options.map((opt, oi) => {
                    const isCorrect = oi === q.correctOptionIndex;
                    const isChosen = oi === ans?.selectedOptionIndex;
                    return (
                      <div
                        key={oi}
                        className={`card card-compact ${isCorrect ? 'card-tint-mint' : isChosen ? 'card-tint-pink' : ''}`}
                      >
                        <strong>{String.fromCharCode(65 + oi)}.</strong> {opt}{' '}
                        {isCorrect && <span className="badge badge-mint">Correct</span>}
                        {isChosen && !isCorrect && <span className="badge badge-peach">Your answer</span>}
                      </div>
                    );
                  })}
                  <div className="card card-compact card-tint-blue"><strong>Explanation</strong><p style={{margin:'6px 0 0'}}>{q.modelAnswer}</p><div style={{fontSize:'0.8rem',color:'var(--muted)'}}>{q.sourceLabel}</div></div>
                </div>
              ) : (
                <>
                  <div className="grid-2">
                    <div className="card card-compact" style={{ background: 'var(--surface-alt)' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
                        YOUR WRITTEN ANSWER
                      </div>
                      <pre className="answer-block" style={{ fontSize: '0.88rem' }}>
                        {ans?.textAnswer?.trim() || '(Skipped — no answer written)'}
                      </pre>
                    </div>
                    <div className="card card-compact card-tint-blue">
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
                        STRUCTURED MODEL ANSWER
                      </div>
                      <pre className="answer-block" style={{ fontSize: '0.88rem' }}>
                        {formatReadableAnswerText(q.modelAnswer)}
                      </pre>
                    </div>
                  </div>

                  {/* Rubric Checklist & Honest Self-Score */}
                  <div className="card card-compact stack-sm">
                    <div style={{ fontWeight: 750, fontSize: '0.9rem' }}>
                      Transparent Self-Assessment Rubric (Study Guide — not official university grading)
                    </div>
                    <div className="stack-sm" style={{ gap: 6 }}>
                      {q.rubric.map((r, ri) => {
                        const checked = self?.checkedCriteria.includes(ri) ?? false;
                        return (
                          <label key={ri} className="row" style={{ fontSize: '0.86rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const prevSet = new Set(self?.checkedCriteria ?? []);
                                if (checked) prevSet.delete(ri);
                                else prevSet.add(ri);
                                const criteriaArr = [...prevSet];
                                const autoSum = Math.min(
                                  q.marks,
                                  Math.round(
                                    criteriaArr.reduce((s, ci) => s + (q.rubric[ci]?.maxMarks ?? 0), 0) * 2
                                  ) / 2
                                );
                                saveSelfAssessment(q.id, q.marks, {
                                  checkedCriteria: criteriaArr,
                                  awardedMarks: autoSum,
                                });
                              }}
                            />
                            <span>
                              {r.criterion} (<strong>{r.maxMarks}M</strong>)
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="row-wrap" style={{ paddingTop: 6 }}>
                      <label className="row" style={{ fontSize: '0.86rem' }}>
                        <span>Marks earned:</span>
                        <input
                          type="number"
                          min={0}
                          max={q.marks}
                          step={0.5}
                          className="input"
                          style={{ width: 88, minHeight: 36 }}
                          value={self?.awardedMarks ?? 0}
                          onChange={(e) =>
                            saveSelfAssessment(q.id, q.marks, {
                              awardedMarks: Math.min(q.marks, Math.max(0, Number(e.target.value) || 0)),
                            })
                          }
                        />
                        <span>/ {q.marks}</span>
                      </label>

                      <div className="row" style={{ gap: 6 }}>
                        <span style={{ fontSize: '0.86rem' }}>Confidence:</span>
                        {(['low', 'medium', 'high'] as ConfidenceLevel[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            className={`btn btn-sm ${(self?.confidence ?? 'medium') === lvl ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => saveSelfAssessment(q.id, q.marks, { confidence: lvl })}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Finalize Action Bar */}
      {isMcqPractice ? <div className="card row-between"><strong>Missed and skipped questions saved to your local Mistake Vault.</strong><Link to="/loop" className="btn btn-primary">Review mistakes</Link></div> : <div className="card row-between">
        <div>
          <strong>Ready to update your Mistake Vault?</strong>
          <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
            Wrong, skipped, partial (&lt;65%), and low-confidence items enter your Adaptive Loop automatically.
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleFinalizeAndSyncMistakes}>
          <Icon name="check-circle" size={18} />
          <span>Finalize & Sync Mistake Vault</span>
        </button>
      </div>}
    </div>
  );
}
