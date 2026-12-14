import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 8: Examination Attempt Interface
 * - Preserves exact pinned packVersion
 * - Supports objective MCQs & descriptive/numerical/code/case text answers
 * - Instant IndexedDB autosave on every answer, flag, navigation, or mode switch
 * - Flagging for review, live countdown (respecting Stress Mode toggle), question palette
 * - Submission confirmation dialog showing answered, unanswered, and flagged totals
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { gradeObjectiveQuestions } from '../engines/examEngine';
import { extractMistakesFromAttempt } from '../engines/loopEngine';
import type { ExamAttempt } from '../lib/db';
import { Icon } from '../components/Icon';

function formatClock(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export default function ExamAttemptPage({ attemptId }: { attemptId: string }) {
  const { attempts, settings, getPackByVersion, upsertAttempt, mistakes, upsertMistakes } = useApp();
  const { navigate } = useRouter();

  const stored = attempts.find((a) => a.id === attemptId);
  const [draft, setDraft] = useState<ExamAttempt | null>(stored ?? null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpenMobile, setPaletteOpenMobile] = useState(false);
  const [savedIndicator, setSavedIndicator] = useState('Saved locally');

  const submittingRef = useRef(false);
  const draftRef = useRef<ExamAttempt | null>(draft);
  draftRef.current = draft;

  useEffect(() => {
    if (stored && !draft) {
      setDraft(stored);
    }
  }, [stored, draft]);

  // If already submitted, redirect cleanly to results
  useEffect(() => {
    if (draft && draft.phase !== 'in_progress') {
      navigate(`/exam/${draft.id}/results`, { replace: true });
    }
  }, [draft, navigate]);

  // Live timer (persisted every 10 seconds to IndexedDB)
  useEffect(() => {
    if (!draft || draft.phase !== 'in_progress') return;
    const interval = window.setInterval(() => {
      setDraft((prev) => {
        if (!prev || prev.phase !== 'in_progress' || submittingRef.current) return prev;
        const nextElapsed = prev.templateId === 'mcq-timed' ? Math.max(prev.elapsedSeconds, Math.floor((Date.now() - Date.parse(prev.startedAt))/1000)) : prev.elapsedSeconds + 1;
        const next: ExamAttempt = {
          ...prev,
          elapsedSeconds: nextElapsed,
          updatedAt: new Date().toISOString(),
        };
        if (nextElapsed % 10 === 0) {
          upsertAttempt(next).catch(() => {});
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [draft?.id, draft?.phase, upsertAttempt]);

  // Save on beforeunload
  useEffect(() => {
    const onUnload = () => {
      if (draftRef.current?.phase === 'in_progress' && !submittingRef.current) {
        upsertAttempt(draftRef.current).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [upsertAttempt]);

  const pack = draft ? getPackByVersion(draft.subjectId, draft.packVersion) : null;
  const qById = useMemo(() => new Map((pack?.questions ?? []).map((q) => [q.id, q])), [pack]);

  const submit = async () => {
    const latest = draftRef.current;
    if (!latest || latest.phase !== 'in_progress' || !pack || submittingRef.current) return;
    submittingRef.current = true;
    const hasDescriptive = latest.questionIds.some(id => qById.get(id)?.type !== 'mcq');
    const now = new Date().toISOString();
    const submitted: ExamAttempt = { ...latest, submittedAt: now, updatedAt: now, objectiveGrades: gradeObjectiveQuestions(latest, pack), phase: hasDescriptive ? 'self_assess' : 'completed' };
    try {
      if (!hasDescriptive) {
        const extracted = extractMistakesFromAttempt(submitted, pack, mistakes);
        if (extracted.length) await upsertMistakes(extracted);
      }
      await upsertAttempt(submitted);
      draftRef.current = submitted;
      setDraft(submitted);
      setConfirmOpen(false);
      navigate(`/exam/${submitted.id}/results`);
    } catch {
      submittingRef.current = false;
      setSavedIndicator('Submit failed. Retry.');
    }
  };

  useEffect(() => {
    if (draft?.phase === 'in_progress' && draft.templateId === 'mcq-timed' && (draft.elapsedSeconds >= draft.durationMinutes * 60 || Date.now() - Date.parse(draft.startedAt) >= draft.durationMinutes * 60000)) {
      void submit();
    }
  }, [draft, pack]);

  if (!draft) {
    return (
      <div className="card stack-md" style={{ maxWidth: 560, margin: '24px auto' }}>
        <h1 className="page-title">Examination attempt not found</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          This attempt may have been cleared or created on another device.
        </p>
        <Link to="/subjects" className="btn btn-primary">
          Go to Subject Library
        </Link>
      </div>
    );
  }

  if (!pack) {
    return (
      <div className="card stack-md" style={{ maxWidth: 560, margin: '24px auto' }}>
        <h1 className="page-title">Subject pack unavailable</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Download {draft.subjectCode} (v{draft.packVersion}) in Offline Downloads to resume this exam.
        </p>
        <Link to="/offline" className="btn btn-primary">
          Open Offline Downloads
        </Link>
      </div>
    );
  }

  const currentQId = draft.questionIds[draft.currentIndex] ?? draft.questionIds[0]!;
  const currentQ = qById.get(currentQId);
  const currentAns = draft.answers[currentQId] ?? {
    questionId: currentQId,
    textAnswer: '',
    flagged: false,
    updatedAt: draft.updatedAt,
  };

  const persist = (next: ExamAttempt) => {
    if (submittingRef.current) return;
    draftRef.current = next;
    setDraft(next);
    setSavedIndicator('Saving...');
    upsertAttempt(next)
      .then(() => setSavedIndicator('Saved offline'))
      .catch(() => setSavedIndicator('Save warning'));
  };

  const updateAnswer = (patch: Partial<typeof currentAns>) => {
    const now = new Date().toISOString();
    const updatedAns = { ...currentAns, ...patch, updatedAt: now };
    persist({
      ...draft,
      updatedAt: now,
      answers: { ...draft.answers, [currentQId]: updatedAns },
    });
  };

  const goToIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(draft.questionIds.length - 1, idx));
    persist({ ...draft, currentIndex: clamped, updatedAt: new Date().toISOString() });
    setPaletteOpenMobile(false);
    window.scrollTo({top:0,behavior:'auto'});
  };

  const answeredCount = draft.questionIds.filter((id) => {
    const a = draft.answers[id];
    const q = qById.get(id);
    if (!a || !q) return false;
    return q.type === 'mcq' ? a.selectedOptionIndex !== undefined : a.textAnswer.trim().length > 0;
  }).length;

  const flaggedCount = draft.questionIds.filter((id) => Boolean(draft.answers[id]?.flagged)).length;
  const remainingSec = Math.max(0, draft.durationMinutes * 60 - draft.elapsedSeconds);
  const showClock = !(settings.mode === 'stress' && !settings.stressShowTimer);

  const learnMode = draft.templateId === 'mcq-learn';
  const locked = learnMode && currentAns.selectedOptionIndex !== undefined;
  const handleConfirmSubmit = submit;

  return (
    <div className="stack-md mobile-exam">
      {/* Top Exam Status Bar */}
      <div className="card card-compact row-between exam-status-bar">
        <div className="stack-sm" style={{ gap: 2 }}>
          <div className="row-wrap" style={{ gap: 6 }}>
            <span className="badge badge-cobalt">{draft.subjectCode}</span>
            <span className="badge badge-outline">
              Q {draft.currentIndex + 1} / {draft.questionIds.length}
            </span>
            <span className="badge badge-mint">{answeredCount} answered</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{savedIndicator}</span>
          </div>
          <div style={{ fontWeight: 750, fontSize: '0.95rem' }}>{draft.title}</div>
        </div>

        <div className="row-wrap">
          {showClock && (
            <div className="badge badge-lavender" style={{ fontSize: '0.88rem', padding: '6px 12px' }}>
              <Icon name="timer" size={15} />
              <span>
                {draft.timed ? formatClock(remainingSec) : formatClock(draft.elapsedSeconds)}
              </span>
            </div>
          )}
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setPaletteOpenMobile(true)}
          >
            Navigator
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setConfirmOpen(true)}
          >
            Submit Paper
          </button>
        </div>
      </div>

      {/* Main Attempt Layout */}
      <div className="exam-layout">
        {/* Question Card */}
        {currentQ && (
          <div className="card stack-md exam-question-card">
            <div className="row-between">
              <div className="row-wrap" style={{ gap: 6 }}>
                <span className="badge badge-cobalt">{currentQ.marks} Marks</span>
                <span className="badge">Module {currentQ.moduleNumber}</span>
                <span className="badge badge-outline">{currentQ.type.replace('_', ' ')}</span>
                {currentQ.numeric && <span className="badge badge-yellow">Numerical</span>}
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{currentQ.id}</span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${currentAns.flagged ? 'btn-soft' : 'btn-secondary'}`}
                aria-pressed={currentAns.flagged}
                onClick={() => updateAnswer({ flagged: !currentAns.flagged })}
              >
                <Icon name="bookmark" size={15} />
                <span>{currentAns.flagged ? 'Flagged' : 'Flag for review'}</span>
              </button>
            </div>

            <h1 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 800, lineHeight: 1.4 }}>
              Q{draft.currentIndex + 1}. {currentQ.question}
            </h1>

            {currentQ.type === 'mcq' && currentQ.options ? (
              <div className="stack-sm" role="radiogroup" aria-label="Answer options">
                {currentQ.options.map((opt, idx) => {
                  const chosen = currentAns.selectedOptionIndex === idx;
                  return (
                    <label
                      key={idx}
                      className={`card card-compact row exam-answer-option${locked && idx === currentQ.correctOptionIndex ? ' card-tint-mint' : locked && chosen ? ' card-tint-pink' : chosen ? ' card-tint-blue' : ''}`}
                      style={{
                        cursor: 'pointer',
                        borderColor: chosen ? 'var(--accent)' : 'var(--border)',
                        borderWidth: chosen ? 2 : 1,
                      }}
                    >
                      <input
                        type="radio"
                        name={`mcq-${currentQ.id}`}
                        checked={chosen}
                        disabled={locked}
                        onChange={() => updateAnswer({ selectedOptionIndex: idx })}
                      />
                      <span>
                        <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                      </span>
                    </label>
                  );
                })}
                {locked && <div className="card card-compact stack-sm" role="status"><strong>{currentAns.selectedOptionIndex === currentQ.correctOptionIndex ? 'Correct!' : 'Not quite. Here is why:'}</strong><StudyMoment kind={currentAns.selectedOptionIndex===currentQ.correctOptionIndex?'win':'retry'} text={currentAns.selectedOptionIndex===currentQ.correctOptionIndex?'That one clicked.':'Good catch. Learn from this one.'}/><span>{currentQ.modelAnswer}</span><span style={{fontSize:'0.8rem',color:'var(--muted)'}}>First answer recorded. Continue when ready.</span></div>}
              </div>
            ) : (
              <div className="stack-sm">
                <label className="label" htmlFor="exam-answer-box">
                  Your structured answer (autosaved on every change)
                </label>
                <textarea
                  id="exam-answer-box"
                  className="textarea"
                  style={{ minHeight: currentQ.marks >= 10 ? 250 : 160 }}
                  placeholder={
                    currentQ.numeric
                      ? 'State formula, show substitution, calculation steps, final answer with units, and interpretation...'
                      : currentQ.type === 'code'
                      ? 'Write clear explanation + clean, syntactically valid code / query + edge cases...'
                      : 'Write key definition, structured headings, relevant example, and brief conclusion...'
                  }
                  value={currentAns.textAnswer}
                  onChange={(e) => updateAnswer({ textAnswer: e.target.value })}
                />
                <div className="row-between" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                  <span>
                    Words: {currentAns.textAnswer.trim() ? currentAns.textAnswer.trim().split(/\s+/).length : 0}
                  </span>
                  <span>Model answer & rubric unlock after submission</span>
                </div>
              </div>
            )}

            <div className="row-between exam-question-actions" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={draft.currentIndex === 0}
                onClick={() => goToIndex(draft.currentIndex - 1)}
              >
                ← Previous
              </button>
              {draft.currentIndex < draft.questionIds.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => goToIndex(draft.currentIndex + 1)}
                >
                  Next Question →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setConfirmOpen(true)}
                >
                  Review & Submit →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Question Navigator Palette */}
        <aside className="card card-compact stack-sm exam-desktop-palette" aria-label="Question navigator">
          <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>Question Palette</div>
          <div className="exam-palette-grid">
            {draft.questionIds.map((qId, i) => {
              const a = draft.answers[qId];
              const q = qById.get(qId);
              const isAns =
                q?.type === 'mcq'
                  ? a?.selectedOptionIndex !== undefined
                  : Boolean(a?.textAnswer?.trim());
              return (
                <button
                  key={qId}
                  type="button"
                  className={`palette-btn${i === draft.currentIndex ? ' current' : ''}${isAns ? ' answered' : ''}${a?.flagged ? ' flagged' : ''}`}
                  onClick={() => goToIndex(i)}
                  aria-label={`Question ${i + 1}${isAns ? ', answered' : ''}${a?.flagged ? ', flagged' : ''}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
            Answered: {answeredCount}/{draft.questionIds.length} · Flagged: {flaggedCount}
          </div>
        </aside>
      </div>

      {/* Mobile Navigator Modal */}
      {paletteOpenMobile && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Question navigator"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaletteOpenMobile(false);
          }}
        >
          <div className="modal-panel stack-md">
            <div className="row-between">
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Jump to Question</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close navigator"
                onClick={() => setPaletteOpenMobile(false)}
              >
                <Icon name="close" size={18} />
              </button>
            </div>
            <div className="exam-palette-grid">
              {draft.questionIds.map((qId, i) => {
                const a = draft.answers[qId];
                const q = qById.get(qId);
                const isAns =
                  q?.type === 'mcq'
                    ? a?.selectedOptionIndex !== undefined
                    : Boolean(a?.textAnswer?.trim());
                return (
                  <button
                    key={qId}
                    type="button"
                    className={`palette-btn${i === draft.currentIndex ? ' current' : ''}${isAns ? ' answered' : ''}${a?.flagged ? ' flagged' : ''}`}
                    onClick={() => goToIndex(i)}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Submission Confirmation Modal */}
      {confirmOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm submission"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false);
          }}
        >
          <div className="modal-panel stack-md">
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 850 }}>Submit Examination?</h2>
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              You have answered <strong>{answeredCount}</strong> of{' '}
              <strong>{draft.questionIds.length}</strong> questions
              {flaggedCount > 0 ? ` (${flaggedCount} flagged for review)` : ''}. Unanswered
              questions will automatically enter your Mistake Vault.
            </p>
            <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmOpen(false)}
              >
                Keep writing
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmSubmit}>
                Submit & Review Model Answers
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
