/**
 * Contextual ASK Drawer:
 * Opens smoothly alongside desktop reading content or as a responsive mobile sheet
 * whenever the student clicks "Ask about this topic" or triggers ASK contextually.
 */
import { lazy, Suspense, useEffect, useState } from 'react';
import { subscribeAskDrawer, type AskContextOpenRequest } from '../lib/askSpillBridge';
import { Icon } from './Icon';

const LazyAskWorkspace = lazy(() =>
  import('./AskWorkspace').then((m) => ({ default: m.AskWorkspace }))
);

export function AskDrawer() {
  const [req, setReq] = useState<AskContextOpenRequest | null>(null);

  useEffect(() => {
    return subscribeAskDrawer((next) => setReq(next));
  }, []);

  useEffect(() => {
    if (!req) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReq(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [req]);

  if (!req) return null;

  return (
    <div
      className="spill-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Contextual ASK academic answer panel"
      onClick={(e) => {
        if (e.target === e.currentTarget) setReq(null);
      }}
    >
      <div className="spill-panel" style={{ width: 'min(580px, 95vw)' }}>
        <div className="spill-header">
          <div>
            <span className="badge badge-cobalt">spyll. ASK · Contextual</span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.15rem', fontWeight: 850 }}>
              {req.topicTitle ? `Ask about: ${req.topicTitle}` : 'Ask anything from your syllabus.'}
            </h2>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close ASK panel"
            onClick={() => setReq(null)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="spill-body">
          <Suspense fallback={<div className="card">Loading ASK knowledge engine…</div>}>
            <LazyAskWorkspace
              compact
              initialQuery={req.initialQuery ?? ''}
              initialContext={{
                subjectId: req.subjectId,
                moduleNumber: req.moduleNumber,
                topicId: req.topicId,
                questionId: req.questionId,
              }}
              onNavigateAway={() => setReq(null)}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
