/**
 * Screen 6: Question Bank
 * Filterable by Module, Marks, Provenance/Origin, Numeric, Bookmarked, and Keyword.
 * Clearly distinguishes past university papers from generated practice questions.
 */
import { useEffect, useState } from 'react';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { makeMistakeId } from '../engines/loopEngine';
import type { QuestionOrigin } from '../schema/contentPack';
import { Icon } from '../components/Icon';
import { PackGate } from '../components/PackGate';
import './education-ux.css';

const ORIGIN_LABELS: Record<QuestionOrigin, string> = {
  past_paper: 'Past End-Sem',
  ia_paper: '2026 / Past IA',
  question_bank: 'Question Bank',
  senior_bank: 'Senior Revision Bank',
  generated_practice: 'Practice (Generated)',
};

export default function QuestionBankPage({ subjectId }: { subjectId: string }) {
  const {
    progress,
    mistakes,
    toggleQuestionBookmark,
    toggleQuestionMastered,
    upsertMistakes,
  } = useApp();
  const { params } = useRouter();

  const [modFilter, setModFilter] = useState<string>(params.get('mod') ?? 'all');
  const [marksFilter, setMarksFilter] = useState<string>(params.get('marks') ?? 'all');
  const [typeFilter, setTypeFilter] = useState<string>(params.get('type') ?? 'all');
  const [originFilter, setOriginFilter] = useState<string>('all');
  const [numericOnly, setNumericOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [pageLimit, setPageLimit] = useState(25);
  const [advancedFilters,setAdvancedFilters]=useState(false);

  useEffect(() => {
    const qParam = params.get('q') ?? '';
    setSearch(qParam);
    setModFilter(params.get('mod') ?? 'all');
    setMarksFilter(params.get('marks') ?? 'all');
    setTypeFilter(params.get('type') ?? 'all');
    setOriginFilter('all');
    setNumericOnly(false);
    setBookmarkedOnly(false);
    setOpenIds(qParam ? { [qParam]: true } : {});
  }, [params, subjectId]);

  useEffect(() => { setPageLimit(25); }, [modFilter, marksFilter, typeFilter, originFilter, numericOnly, bookmarkedOnly, search]);

  const mistakeSet = new Set(mistakes.filter((m) => m.status !== 'mastered').map((m) => m.questionId));

  return (
    <PackGate subjectId={subjectId}>
      {(pack) => {
        const filtered = pack.questions.filter((q) => {
          if (modFilter !== 'all' && q.moduleNumber !== Number(modFilter)) return false;
          if (typeFilter !== 'all' && q.type !== typeFilter) return false;
          if (marksFilter !== 'all' && q.marks !== Number(marksFilter)) return false;
          if (originFilter !== 'all' && q.origin !== originFilter) return false;
          if (numericOnly && !q.numeric) return false;
          if (bookmarkedOnly && !progress.bookmarkedQuestionIds[q.id]) return false;
          if (search.trim()) {
            const needle = search.trim().toLowerCase();
            const hay = `${q.id} ${q.aliases.join(' ')} ${q.question} ${q.headers.join(' ')} ${q.modelAnswer}`.toLowerCase();
            if (!hay.includes(needle)) return false;
          }
          return true;
        });

        const visible = filtered.slice(0, pageLimit);

        return (
          <div className="stack-md mobile-question-bank">
            <div className="page-header">
              <div>
                <div className="row-wrap" style={{ marginBottom: 6 }}>
                  <Link to={`/subject/${pack.subject.id}`} className="badge badge-outline">
                    ← {pack.subject.code}
                  </Link>
                  <span className="badge badge-cobalt">{pack.questions.length} canonical Qs</span>
                </div>
                <h1 className="page-title">{pack.subject.name} — Question Bank</h1>
                <p className="page-subtitle">
                  Find questions by module or marks. Open a model answer to compare your work.
                </p>
              </div>
              <div className="row-wrap">
                <Link to={`/ask?subject=${pack.subject.id}`} className="btn btn-soft btn-sm">
                  <Icon name="search" size={15} />
                  <span>Ask {pack.subject.shortCode}</span>
                </Link>
                <Link to={`/subject/${pack.subject.id}/exam/new`} className="btn btn-primary btn-sm">
                  <Icon name="graduation" size={16} />
                  <span>Create mock exam</span>
                </Link>
              </div>
            </div>

            {/* Filters Card */}
            <div className="card card-compact stack-sm question-filters">
              <div className="grid-4 question-filter-grid">
                <input
                  type="search"
                  className="input"
                  placeholder="Search ID, question, headers..."
                  aria-label="Search question bank"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPageLimit(25);
                  }}
                />
                <select
                  className="select"
                  aria-label="Filter by module"
                  value={modFilter}
                  onChange={(e) => setModFilter(e.target.value)}
                >
                  <option value="all">All Modules (1–5)</option>
                  {pack.modules.map((m) => (
                    <option key={m.id} value={String(m.number)}>
                      Module {m.number}: {m.title}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  aria-label="Filter by marks"
                  value={marksFilter}
                  onChange={(e) => setMarksFilter(e.target.value)}
                >
                  <option value="all">All Marks</option>
                  <option value="1">1 Mark (MCQ practice)</option>
                  <option value="2">2 Marks (Part A)</option>
                  <option value="5">5 Marks (Part B)</option>
                  <option value="10">10 Marks (Part C)</option>
                </select>

              </div>

              <button type="button" className="btn btn-sm btn-secondary education-filter-toggle" aria-expanded={advancedFilters} aria-controls="question-extra-filters" onClick={()=>setAdvancedFilters(v=>!v)}>{advancedFilters?'Fewer filters':'More filters'}{(originFilter!=='all'||typeFilter!=='all'||numericOnly||bookmarkedOnly)?' · active':''}</button>
              <div id="question-extra-filters" className={`stack-sm question-extra-filters education-filter-panel${advancedFilters?' filters-open':''}`}>
              <div className="row-wrap">
                <select
                  className="select"
                  aria-label="Filter by provenance origin"
                  value={originFilter}
                  onChange={(e) => setOriginFilter(e.target.value)}
                >
                  <option value="all">All Origins</option>
                  <option value="past_paper">Past End-Sem Papers</option>
                  <option value="ia_paper">2026 / Past IA Papers</option>
                  <option value="question_bank">Official Question Bank</option>
                  <option value="senior_bank">Senior Revision Bank</option>
                  <option value="generated_practice">Practice (Generated)</option>
                </select>
                <select className="select" aria-label="Filter by question type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ width: 'auto', maxWidth: '100%' }}>
                  <option value="all">All question types</option><option value="mcq">MCQs</option><option value="descriptive">Descriptive</option><option value="numerical">Numerical</option><option value="code">Code</option><option value="case_study">Case study</option>
                </select>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setModFilter('all'); setMarksFilter('all'); setTypeFilter('all'); setOriginFilter('all'); setSearch(''); setNumericOnly(false); setBookmarkedOnly(false); setPageLimit(25); }}>Clear filters</button>
              </div>
              <div className="row-between">
                <div className="row-wrap">
                  <label className="row" style={{ fontSize: '0.86rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={numericOnly}
                      onChange={(e) => setNumericOnly(e.target.checked)}
                    />
                    <span>Numericals only</span>
                  </label>
                  <label className="row" style={{ fontSize: '0.86rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={bookmarkedOnly}
                      onChange={(e) => setBookmarkedOnly(e.target.checked)}
                    />
                    <span>Bookmarked only</span>
                  </label>
                </div>
              </div>
              </div>
              <div className="row-between question-filter-status"><span role="status">Showing {visible.length} of {filtered.length} matching questions</span><button type="button" className="btn btn-sm btn-secondary education-filter-toggle" onClick={()=>{setModFilter('all');setMarksFilter('all');setTypeFilter('all');setOriginFilter('all');setSearch('');setNumericOnly(false);setBookmarkedOnly(false);setPageLimit(25)}}>Reset</button></div>
            </div>

            {/* Question List */}
            {visible.length === 0 ? (
              <div className="card">
                <p style={{ margin: 0, color: 'var(--muted)' }}>
                  No questions match those filters. Clear a filter to view more items.
                </p>
              </div>
            ) : (
              <div className="stack-sm">
                {visible.map((q) => {
                  const open = Boolean(openIds[q.id]);
                  const isMastered = Boolean(progress.masteredQuestionIds[q.id]);
                  const isSaved = Boolean(progress.bookmarkedQuestionIds[q.id]);
                  const inVault = mistakeSet.has(q.id);

                  return (
                    <article key={q.id} className="card stack-sm question-card">
                      <div className="row-between">
                        <div className="row-wrap" style={{ gap: 6 }}>
                          <span className="badge badge-cobalt">{q.marks}M</span>
                          <span className="badge">M{q.moduleNumber}</span>
                          <span
                            className={`badge ${
                              q.origin === 'past_paper' || q.origin === 'ia_paper'
                                ? 'badge-pink'
                                : q.origin === 'generated_practice'
                                ? 'badge-outline'
                                : 'badge-lavender'
                            }`}
                          >
                            {ORIGIN_LABELS[q.origin]}
                          </span>
                          {q.numeric && <span className="badge badge-yellow">Numerical</span>}
                          {q.frequency >= 2 && (
                            <span className="badge badge-mint">Asked {q.frequency}×</span>
                          )}
                          <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{q.id}</span>
                        </div>

                        <div className="row" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${isSaved ? 'btn-soft' : 'btn-secondary'}`}
                            onClick={() => toggleQuestionBookmark(q.id)}
                          >
                            <Icon name="bookmark" size={14} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${isMastered ? 'btn-mint' : 'btn-secondary'}`}
                            onClick={() => toggleQuestionMastered(q.id)}
                          >
                            <Icon name="check" size={14} />
                            <span>{isMastered ? 'Mastered' : 'Master'}</span>
                          </button>
                        </div>
                      </div>

                      <div style={{ fontWeight: 750, fontSize: '0.98rem' }}>{q.question}</div>
                      {q.type === 'mcq' && q.options && <ol type="A" style={{ margin: 0, paddingLeft: 22 }}>{q.options.map((option, i) => <li key={i}>{option}</li>)}</ol>}

                      {q.provenance && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{q.provenance}</div>
                      )}

                      {q.caution && (
                        <div className="notice-box warning" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>
                          <strong>Review Caution:</strong> {q.caution}
                        </div>
                      )}

                      {q.headers.length > 0 && (
                        <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                          <strong>Answer Headers:</strong> {q.headers.join(' → ')}
                        </div>
                      )}

                      <div className="row-wrap question-card-actions">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          aria-expanded={open}
                          onClick={() => setOpenIds((p) => ({ ...p, [q.id]: !p[q.id] }))}
                        >
                          {open ? 'Hide answer' : 'Reveal answer'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          disabled={inVault}
                          onClick={() => {
                            const now = new Date().toISOString();
                            upsertMistakes([
                              {
                                id: makeMistakeId(pack.subject.id, q.id),
                                subjectId: pack.subject.id,
                                moduleId: q.moduleId,
                                topicId: q.topicId,
                                questionId: q.id,
                                reason: 'manual',
                                status: 'unresolved',
                                consecutiveConfidentPasses: 0,
                                totalRetries: 0,
                                lastSeenAt: now,
                                createdAt: now,
                                practicedVariantIds: [],
                              },
                            ]);
                          }}
                        >
                          <Icon name="loop" size={14} />
                          <span>{inVault ? 'In Mistake Vault' : 'Add to Mistake Vault'}</span>
                        </button>
                      </div>

                      {open && (
                        <div className="stack-sm" style={{ background: 'var(--surface-alt)', padding: 14, borderRadius: 12 }}>
                          <div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 6 }}>
                              Model Answer ({q.sourceLabel})
                            </div>
                            <pre className="answer-block">{formatReadableAnswerText(q.modelAnswer)}</pre>
                          </div>

                          {q.conciseAnswer && (
                            <details>
                              <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}>
                                View concise revision variant
                              </summary>
                              <pre className="answer-block" style={{ marginTop: 8, fontSize: '0.88rem' }}>
                                {q.conciseAnswer}
                              </pre>
                            </details>
                          )}

                          <div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>
                              Self-Assessment Rubric (Study Guide · {q.marks} Marks)
                            </div>
                            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.85rem' }}>
                              {q.rubric.map((r, i) => (
                                <li key={i}>
                                  {r.criterion} (<strong>{r.maxMarks}M</strong>)
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {filtered.length > pageLimit && (
              <div style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setPageLimit((n) => n + 25)}
                >
                  Load 25 more ({filtered.length - pageLimit} remaining)
                </button>
              </div>
            )}
          </div>
        );
      }}
    </PackGate>
  );
}
