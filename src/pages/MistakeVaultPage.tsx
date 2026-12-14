/**
 * Screen 10: Mistake Vault
 * Displays every wrong, skipped, partial, or low-confidence question linked to its topic explanation,
 * model answer, consecutive-pass progress, and direct launch into Adaptive Revision Loop.
 */
import { useState } from 'react';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import { PASSES_REQUIRED_FOR_MASTERY } from '../engines/loopEngine';
import { Icon } from '../components/Icon';

export default function MistakeVaultPage() {
  const { mistakes, activePacks } = useApp();
  const [statusFilter, setStatusFilter] = useState<'open' | 'mastered' | 'all'>('open');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const filtered = mistakes
    .filter((m) => {
      if (statusFilter === 'open' && m.status === 'mastered') return false;
      if (statusFilter === 'mastered' && m.status !== 'mastered') return false;
      if (subjectFilter !== 'all' && m.subjectId !== subjectFilter) return false;
      return true;
    })
    .sort((a, b) => Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt));

  const openTotal = mistakes.filter((m) => m.status !== 'mastered').length;
  const masteredTotal = mistakes.filter((m) => m.status === 'mastered').length;

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mistake Vault</h1>
          <p className="page-subtitle">
            Every missed, skipped, or low-confidence response linked directly to its concept explanation.
          </p>
        </div>
        <Link to="/loop" className="btn btn-primary">
          <Icon name="loop" size={17} />
          <span>Start Adaptive Loop ({openTotal})</span>
        </Link>
      </div>

      <div className="card card-compact row-between">
        <div className="row-wrap">
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'open' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('open')}
          >
            Unresolved ({openTotal})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'mastered' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('mastered')}
          >
            Mastered ({masteredTotal})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({mistakes.length})
          </button>
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 180 }}
          aria-label="Filter mistakes by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
        >
          <option value="all">All Subjects</option>
          {Object.values(activePacks).map((p) => (
            <option key={p.subject.id} value={p.subject.id}>
              {p.subject.code} · {p.subject.shortCode}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card stack-md" style={{ textAlign: 'center', padding: 32 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
            {statusFilter === 'open' ? 'No unresolved mistakes in your vault!' : 'No records yet.'}
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Attempt a timed mock exam or add tricky questions from any Question Bank to build your targeted revision queue.
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/subjects" className="btn btn-primary btn-sm">
              Choose a Subject
            </Link>
          </div>
        </div>
      ) : (
        <div className="stack-sm">
          {filtered.map((m) => {
            const pack = activePacks[m.subjectId];
            const q = pack?.questions.find((x) => x.id === m.questionId);
            const topic = pack?.modules.flatMap((mod) => mod.topics).find((t) => t.id === m.topicId);
            const isOpen = Boolean(expanded[m.id]);

            return (
              <div key={m.id} className="card stack-sm">
                <div className="row-between">
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <span className="badge badge-cobalt">{pack?.subject.code ?? m.subjectId}</span>
                    {q && <span className="badge">{q.marks}M · M{q.moduleNumber}</span>}
                    <span className={`badge ${m.status === 'mastered' ? 'badge-mint' : 'badge-peach'}`}>
                      {m.status === 'mastered'
                        ? 'Mastered (retention tracked)'
                        : `Reason: ${m.reason.replace('_', ' ')}`}
                    </span>
                    <span className="badge badge-outline">
                      Confident passes: {m.consecutiveConfidentPasses}/{PASSES_REQUIRED_FOR_MASTERY}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => setExpanded((p) => ({ ...p, [m.id]: !p[m.id] }))}
                  >
                    {isOpen ? 'Hide' : 'Explanation & Answer'}
                  </button>
                </div>

                <div style={{ fontWeight: 750 }}>{q?.question ?? m.questionId}</div>
                {topic && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    Linked topic:{' '}
                    <Link
                      to={`/subject/${m.subjectId}/module/${topic.moduleNumber}?topic=${encodeURIComponent(topic.id)}`}
                      style={{ textDecoration: 'underline', fontWeight: 650 }}
                    >
                      M{topic.moduleNumber}: {topic.title}
                    </Link>
                  </div>
                )}

                {isOpen && (
                  <div className="stack-sm" style={{ background: 'var(--surface-alt)', padding: 14, borderRadius: 12 }}>
                    {topic && (
                      <div>
                        <strong style={{ fontSize: '0.84rem' }}>Concept Refresher ({topic.title}):</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>{topic.detailedExplanation}</p>
                      </div>
                    )}
                    {q && (
                      <div>
                        <strong style={{ fontSize: '0.84rem' }}>Model Answer:</strong>
                        <pre className="answer-block" style={{ marginTop: 6, fontSize: '0.88rem' }}>
                          {formatReadableAnswerText(q.modelAnswer)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
