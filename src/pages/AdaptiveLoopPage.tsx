import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 11: Adaptive Revision Loop (Signature SPYLL LOOP Engine)
 * - Takes unresolved mistakes & due retention rechecks
 * - Shows concept refresher first (optional peek), then tests using alternate variants on the same topic when available
 * - Requires 2 consecutive confident passes to graduate to Mastered
 * - Clearly explains when alternate bank questions for a concept are exhausted
 */
import { useMemo, useState } from 'react';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import {
  buildAdaptiveLoopQueue,
  PASSES_REQUIRED_FOR_MASTERY,
  recordLoopOutcome,
} from '../engines/loopEngine';
import type { ConfidenceLevel } from '../lib/db';
import { Icon } from '../components/Icon';

export default function AdaptiveLoopPage() {
  const { activePacks, mistakes, upsertMistakes } = useApp();
  const { params } = useRouter();

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    params.get('subject') || packList[0]?.subject.id || 'rm-22hss203'
  );
  const [sessionIndex, setSessionIndex] = useState(0);
  const [phase, setPhase] = useState<'concept' | 'attempt' | 'reveal'>('concept');
  const [draftAnswer, setDraftAnswer] = useState('');
  const [sessionDoneCount, setSessionDoneCount] = useState(0);

  const activePack = activePacks[selectedSubjectId] ?? packList[0];
  const queueResult = useMemo(() => {
    if (!activePack) return null;
    return buildAdaptiveLoopQueue(activePack, mistakes, { maxItems: 10, includeRetention: true });
  }, [activePack, mistakes]);

  const currentItem = queueResult?.items[sessionIndex] ?? queueResult?.items[0];
  const topic = useMemo(() => {
    if (!activePack || !currentItem) return null;
    return activePack.modules
      .flatMap((m) => m.topics)
      .find((t) => t.id === currentItem.mistake.topicId);
  }, [activePack, currentItem]);

  const handleGrade = async (passed: boolean, confidence: ConfidenceLevel) => {
    if (!currentItem) return;
    const updated = recordLoopOutcome(currentItem.mistake, {
      passed,
      confidence,
      practicedQuestionId: currentItem.question.id,
    });
    await upsertMistakes([updated]);
    setSessionDoneCount((c) => c + 1);
    setDraftAnswer('');
    setPhase('concept');
    if (queueResult && sessionIndex + 1 < queueResult.items.length) {
      setSessionIndex((i) => i + 1);
    } else {
      setSessionIndex(0);
    }
  };

  return (
    <div className="stack-lg" style={{ maxWidth: 880 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Adaptive Mistake Loop</h1><StudyMoment kind={sessionDoneCount>0?'win':'retry'} text={sessionDoneCount>0?'Small wins add up.':'Miss it. Learn it. Try again.'}/>
          <p className="page-subtitle">
            Turn weak spots into solid recall using concept explanations, alternate topic variants, and 2-pass retention verification.
          </p>
        </div>
        <div className="row-wrap">
          <select
            className="select"
            style={{ width: 'auto', minWidth: 200 }}
            aria-label="Select subject for revision loop"
            value={activePack?.subject.id ?? ''}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setSessionIndex(0);
              setPhase('concept');
            }}
          >
            {packList.map((p) => (
              <option key={p.subject.id} value={p.subject.id}>
                {p.subject.code} · {p.subject.shortCode}
              </option>
            ))}
          </select>
          <Link to="/mistakes" className="btn btn-secondary btn-sm">
            Mistake Vault
          </Link>
        </div>
      </div>

      {!activePack ? (
        <div className="card stack-sm">
          <strong>No subject packs downloaded yet.</strong>
          <Link to="/offline" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
            Download a Subject
          </Link>
        </div>
      ) : !queueResult || queueResult.items.length === 0 ? (
        <div className="card card-tint-mint stack-md" style={{ textAlign: 'center', padding: 32 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>
            Zero open mistakes for {activePack.subject.name}!
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            {sessionDoneCount > 0
              ? `You completed ${sessionDoneCount} targeted review${sessionDoneCount === 1 ? '' : 's'} this session. Take a fresh mock exam to test retention under timed conditions.`
              : 'Attempt a mock exam or add challenging questions from the Question Bank to populate your adaptive loop.'}
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <Link to={`/subject/${activePack.subject.id}/exam/new`} className="btn btn-primary">
              Attempt Mock Exam
            </Link>
            <Link to={`/subject/${activePack.subject.id}/bank`} className="btn btn-secondary">
              Browse Question Bank
            </Link>
          </div>
        </div>
      ) : (
        <>
          {queueResult.exhaustedNotice && (
            <div className="notice-box warning">
              <Icon name="bolt" size={18} />
              <div>{queueResult.exhaustedNotice}</div>
            </div>
          )}

          {currentItem && (
            <div className="card stack-md">
              <div className="row-between">
                <div className="row-wrap" style={{ gap: 6 }}>
                  <span className="badge badge-cobalt">
                    Item {Math.min(sessionIndex + 1, queueResult.items.length)} / {queueResult.items.length}
                  </span>
                  <span className="badge">{currentItem.question.marks}M · M{currentItem.question.moduleNumber}</span>
                  {currentItem.isAlternateVariant && (
                    <span className="badge badge-pink">Alternate Topic Variant</span>
                  )}
                  {currentItem.isRetentionRecheck && (
                    <span className="badge badge-mint">Mixed Retention Check</span>
                  )}
                  <span className="badge badge-outline">
                    Mastery progress: {currentItem.mistake.consecutiveConfidentPasses}/{PASSES_REQUIRED_FOR_MASTERY} confident passes
                  </span>
                </div>
                <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                  Reviewed this session: {sessionDoneCount}
                </span>
              </div>

              {/* Step 1: Concept Explanation Refresher */}
              {phase === 'concept' && (
                <div className="stack-md">
                  <div className="card card-compact card-tint-blue stack-sm">
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase' }}>
                      Step 1 · Concept Refresher ({topic?.title ?? 'Underlying Topic'})
                    </div>
                    <p style={{ margin: 0 }}>
                      {topic?.detailedExplanation ?? 'Review the core headings below before re-testing.'}
                    </p>
                    {topic?.example && (
                      <div style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                        <strong>Anchor:</strong> {topic.example}
                      </div>
                    )}
                  </div>
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setPhase('attempt')}
                    >
                      <span>Test Me on This Concept</span>
                      <Icon name="arrow-right" size={16} />
                    </button>
                    {topic && (
                      <Link
                        to={`/subject/${activePack.subject.id}/module/${topic.moduleNumber}?topic=${encodeURIComponent(topic.id)}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Open Full Topic Notes
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Active Recall Attempt */}
              {phase === 'attempt' && (
                <div className="stack-md">
                  <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                    {currentItem.question.question}
                  </h2>
                  <textarea
                    className="textarea"
                    placeholder="Recall key headings, definitions, formula, or worked steps without peeking..."
                    value={draftAnswer}
                    onChange={(e) => setDraftAnswer(e.target.value)}
                  />
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setPhase('reveal')}
                    >
                      Reveal Model Answer & Rate Recall
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPhase('concept')}
                    >
                      Re-read Concept
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Compare & Honest Self-Rating */}
              {phase === 'reveal' && (
                <div className="stack-md">
                  <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
                    {currentItem.question.question}
                  </h2>

                  <div className="grid-2">
                    <div className="card card-compact" style={{ background: 'var(--surface-alt)' }}>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
                        YOUR RECALL
                      </div>
                      <pre className="answer-block" style={{ fontSize: '0.88rem' }}>
                        {draftAnswer.trim() || '(No text entered — mental recall)'}
                      </pre>
                    </div>
                    <div className="card card-compact card-tint-blue">
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
                        MODEL ANSWER
                      </div>
                      <pre className="answer-block" style={{ fontSize: '0.88rem' }}>
                        {formatReadableAnswerText(currentItem.question.modelAnswer)}
                      </pre>
                    </div>
                  </div>

                  <div className="stack-sm">
                    <div style={{ fontWeight: 750, fontSize: '0.92rem' }}>
                      How solid was your recall? (Needs {PASSES_REQUIRED_FOR_MASTERY} consecutive confident passes to graduate)
                    </div>
                    <div className="row-wrap">
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleGrade(false, 'low')}
                      >
                        Still missed / Keep in Loop
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleGrade(true, 'low')}
                      >
                        Got it, Low Confidence (Retry again)
                      </button>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => handleGrade(true, 'medium')}
                      >
                        Solid Recall (+1 Pass)
                      </button>
                      <button
                        type="button"
                        className="btn btn-mint btn-sm"
                        onClick={() => handleGrade(true, 'high')}
                      >
                        Confident & Exam-Ready (+1 Pass)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
