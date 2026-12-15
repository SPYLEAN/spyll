import './education-ux.css';
import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 12: Flashcards — RECALL Engine
 * Fast mobile & keyboard-friendly flip cards (Space to flip, 1/2/3/4 for Again/Hard/Good/Easy)
 * with SM-2 spaced repetition persisted to IndexedDB.
 */
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { buildRecallQueue, scheduleFlashcardReview, type RecallRating } from '../engines/recallEngine';
import type { FlashcardKind } from '../schema/contentPack';
import { Icon } from '../components/Icon';

export default function FlashcardsPage() {
  const { activePacks, progress, flashcardProgress, upsertFlashcardProgress } = useApp();
  const { params } = useRouter();

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);
  const [subjectId, setSubjectId] = useState<string>(
    params.get('subject') || packList[0]?.subject.id || 'rm-22hss203'
  );
  const [modFilter, setModFilter] = useState<number | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<FlashcardKind | 'all'>('all');
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [index, setIndex] = useState(0);

  const pack = activePacks[subjectId] ?? packList[0];

  const deck = useMemo(() => {
    if (!pack) return null;
    const userCards = progress.customFlashcards?.[pack.subject.id] ?? [];
    const combined = [...userCards, ...pack.flashcards];
    return buildRecallQueue(combined, flashcardProgress, {
      moduleNumber: modFilter,
      kind: kindFilter,
    });
  }, [pack, progress.customFlashcards, flashcardProgress, modFilter, kindFilter]);

  const card = deck?.queue[index] ?? deck?.queue[0];

  const rateCard = async (rating: RecallRating) => {
    if (!pack || !card) return;
    const prev = flashcardProgress.get(card.id);
    const next = scheduleFlashcardReview(card, pack.subject.id, prev, rating);
    await upsertFlashcardProgress(next);
    setFlipped(false);
    setShowHint(false);
    if (deck && index + 1 < deck.queue.length) {
      setIndex((i) => i + 1);
    } else {
      setIndex(0);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === '1') rateCard('again');
      else if (flipped && e.key === '2') rateCard('hard');
      else if (flipped && e.key === '3') rateCard('good');
      else if (flipped && e.key === '4') rateCard('easy');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="stack-lg" style={{ maxWidth: 820 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Recall Flashcards</h1><StudyMoment kind="learn" text="Give your memory a little workout."/>
          <p className="page-subtitle">
            Definitions, formulas, concepts, and 2-mark rapid recall with offline spaced repetition.
          </p>
        </div>
        {pack && (
          <Link to={`/subject/${pack.subject.id}`} className="btn btn-secondary btn-sm">
            Open {pack.subject.shortCode}
          </Link>
        )}
      </div>

      {!pack || !deck ? (
        <div className="card stack-sm">
          <strong>Download a subject pack to practice flashcards offline.</strong>
          <Link to="/offline" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
            Offline Downloads
          </Link>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="card card-compact stack-sm">
            <select
              className="select"
              aria-label="Subject"
              value={pack.subject.id}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setIndex(0);
                setFlipped(false);
              }}
            >
              {packList.map((p) => (
                <option key={p.subject.id} value={p.subject.id}>
                  {p.subject.code} · {p.subject.shortCode} ({p.flashcards.length})
                </option>
              ))}
            </select>

            <select
              className="select"
              aria-label="Module filter"
              value={String(modFilter)}
              onChange={(e) => {
                setModFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setIndex(0);
                setFlipped(false);
              }}
            >
              <option value="all">All Modules</option>
              {pack.modules.map((m) => (
                <option key={m.id} value={String(m.number)}>
                  Module {m.number}: {m.title}
                </option>
              ))}
            </select>

            <details className="education-disclosure"><summary>More flashcard filters{kindFilter!=='all'?' · Active':''}</summary><select
              className="select"
              aria-label="Card type filter"
              value={kindFilter}
              onChange={(e) => {
                setKindFilter(e.target.value as FlashcardKind | 'all');
                setIndex(0);
                setFlipped(false);
              }}
            >
              <option value="all">All Card Types</option>
              <option value="definition">Definitions</option>
              <option value="formula">Formulas</option>
              <option value="concept">Concepts</option>
              <option value="short_answer">2-Mark Short Answers</option>
              <option value="qa">Header Recall (5M/10M)</option>
            </select></details>
          </div>

          {/* Deck Status Row */}
          <div className="row-wrap">
            <span className="badge badge-cobalt">Due now: {deck.dueCount}</span>
            <span className="badge badge-pink">New: {deck.newCount}</span>
            <span className="badge badge-mint">Reviewed: {deck.reviewedCount}</span>
            <span className="badge badge-outline">Total in filter: {deck.queue.length}</span>
          </div>

          {/* Flashcard Stage */}
          {card ? (
            <div className="stack-md">
              <div
                className="flashcard-stage"
                role="button"
                tabIndex={0}
                aria-label={flipped ? 'Flashcard answer shown, press to flip back' : 'Flashcard prompt, press to reveal answer'}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {e.preventDefault();setFlipped((f) => !f);}
                }}
              >
                <div className="row-between">
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <span className="badge badge-cobalt">
                      Card {Math.min(index + 1, deck.queue.length)} / {deck.queue.length}
                    </span>
                    <span className="badge badge-lavender">{card.kind.replace('_', ' ')}</span>
                    <span className="badge badge-outline">Module {card.moduleNumber}</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    {flipped ? 'Answer side' : 'Tap or press Space to flip'}
                  </span>
                </div>

                <div style={{ padding: '24px 0' }}>
                  {!flipped ? (
                    <div className="stack-sm">
                      <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.35 }}>
                        {card.front}
                      </h2>
                      {showHint && card.hint && (
                        <div className="notice-box info" style={{ marginTop: 8 }}>
                          <span>Hint: {card.hint}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <pre className="answer-block" style={{ fontSize: '1rem' }}>
                      {card.back}
                    </pre>
                  )}
                </div>

                <div className="row-between">
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHint((h) => !h);
                    }}
                  >
                    {showHint ? 'Hide hint' : 'Show hint'}
                  </button>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    {flipped ? 'Keys: 1 Again · 2 Hard · 3 Good · 4 Easy' : 'Tap anywhere to reveal'}
                  </span>
                </div>
              </div>

              {flipped ? (
                <div className="grid-4">
                  <button type="button" className="btn btn-danger" onClick={() => rateCard('again')}>
                    1 · Again (~15m)
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => rateCard('hard')}>
                    2 · Hard
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => rateCard('good')}>
                    3 · Good
                  </button>
                  <button type="button" className="btn btn-mint" onClick={() => rateCard('easy')}>
                    4 · Easy
                  </button>
                </div>
              ) : (
                <div className="row-between">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={index <= 0}
                    onClick={() => setIndex((i) => Math.max(0, i - 1))}
                  >
                    ← Previous
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setFlipped(true)}>
                    <Icon name="brain" size={16} />
                    <span>Reveal Answer</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={index + 1 >= deck.queue.length}
                    onClick={() => setIndex((i) => Math.min(deck.queue.length - 1, i + 1))}
                  >
                    Skip →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                No flashcards match this filter combination.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
