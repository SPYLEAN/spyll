import {recallHeaders} from '../lib/recallHeaders';
import {StudyMoment} from '../components/StudyMoment';
/**
 * Screen 5: Module & Topic Reader — DECODE Engine
 * Supports 6 preparation depths:
 * - Learn from Zero | Full Exam Prep | Quick Revision | Headers Only | Definitions & Formulas | Important Questions
 * Plus Reading Mode typography controls (font size, line spacing, collapsible outline),
 * personal notes saved to IndexedDB, linked exam questions, and interactive RM/DMND Calculators!
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { STUDY_CALCULATORS } from '../engines/calculators';
import type { ReadingFontSize } from '../lib/db';
import { Icon } from '../components/Icon';
import { PackGate } from '../components/PackGate';
import {VisualLesson,LessonCheck} from '../components/VisualLesson';
import {TopicRequest} from '../components/TopicRequest';
import {TopicWatch} from '../components/TopicWatch';
import {getRapidSheet} from '../lib/rapidSheets';
import { triggerAskDrawer } from '../lib/askSpillBridge';
import './education-ux.css';

type StudyDepth = 'zero' | 'full' | 'quick' | 'rapid' | 'headers' | 'formulas' | 'important';

const DEPTHS: Array<{ id: StudyDepth; label: string }> = [
  { id: 'zero', label: 'Learn from Zero' },
  { id: 'full', label: 'Full Exam Prep' },
  { id: 'quick', label: 'Quick Revision' },
  { id: 'rapid', label: 'One-page Notes' },
  { id: 'headers', label: 'Headers Only' },
  { id: 'formulas', label: 'Definitions & Formulas' },
  { id: 'important', label: 'Important Questions' },
];

function readDepth(params: URLSearchParams): StudyDepth {
  if (params.get('tab') === 'formulas') return 'formulas';
  const value = params.get('depth');
  return DEPTHS.find(d => d.id === value)?.id ?? 'full';
}

export default function ModuleReaderPage({
  subjectId,
  moduleNum,
}: {
  subjectId: string;
  moduleNum: number;
}) {
  const {
    settings,
    isOnline,
    updateSettings,
    progress,
    toggleTopicStudied,
    toggleTopicBookmark,
    saveTopicNote,
    addCustomFlashcard,
  } = useApp();
  const { params, navigate } = useRouter();

  const initialDepth = readDepth(params);

  const [depth, setDepth] = useState<StudyDepth>(initialDepth);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(params.get('topic'));
  const headersDialog = useRef<HTMLDialogElement>(null);
  const [showOutline, setShowOutline] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1080 : true
  );
  const [expandedQIds, setExpandedQIds] = useState<Record<string, boolean>>({});
  const [savedCardTopicIds, setSavedCardTopicIds] = useState<Record<string, boolean>>({});
  const [activeCalcId, setActiveCalcId] = useState<string>('alpha');
  const [calcInputs, setCalcInputs] = useState<Record<string, string>>({});
  const [calcOutput, setCalcOutput] = useState<string>('');
  const [calcError, setCalcError] = useState<string>('');

  useEffect(() => {
    setSelectedTopicId(params.get('topic'));
    setDepth(readDepth(params));
    setExpandedQIds({});
  }, [params, subjectId, moduleNum]);

  const selectDepth = (next: StudyDepth, topicId = selectedTopicId) => {
    setDepth(next);
    const query = new URLSearchParams({ depth: next });
    if (topicId) query.set('topic', topicId);
    navigate(`/subject/${subjectId}/module/${moduleNum}?${query.toString()}`);
  };

  const subjectCalcs = useMemo(
    () =>
      STUDY_CALCULATORS.filter(
        (c) =>
          (subjectId.startsWith('rm-') && c.subjectShortCode === 'RM') ||
          (subjectId.startsWith('dmnd-') && c.subjectShortCode === 'DMND')
      ),
    [subjectId]
  );

  useEffect(() => {
    const first = subjectCalcs[0];
    if (first && !subjectCalcs.some((c) => c.id === activeCalcId)) {
      setActiveCalcId(first.id);
    }
  }, [subjectCalcs, activeCalcId]);

  const currentCalc = subjectCalcs.find((c) => c.id === activeCalcId) ?? subjectCalcs[0];

  useEffect(() => {
    if (!currentCalc) return;
    const defaults: Record<string, string> = {};
    for (const f of currentCalc.fields) defaults[f.key] = f.defaultValue;
    setCalcInputs(defaults);
    try {
      setCalcOutput(currentCalc.compute(defaults));
      setCalcError('');
    } catch {
      setCalcOutput('');
    }
  }, [currentCalc]);

  return (
    <PackGate subjectId={subjectId}>
      {(pack) => {
        const mod = pack.modules.find((m) => m.number === moduleNum) ?? pack.modules[0]!;
        const qById = new Map(pack.questions.map((q) => [q.id, q]));
        const activeTopic =
          mod.topics.find((t) => t.id === selectedTopicId) ?? mod.topics[0]!;

        const rapidSheet = getRapidSheet(pack.subject.id, mod.number);
        const topicIndex = mod.topics.findIndex(t=>t.id===activeTopic.id);
        const modImportantQuestions = pack.questions
          .filter((q) => q.moduleNumber === mod.number)
          .sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0) || b.frequency - a.frequency);

        const isStudied = Boolean(progress.studiedTopicIds[activeTopic.id]);
        const isBookmarked = Boolean(progress.bookmarkedTopicIds[activeTopic.id]);
        const noteValue = progress.topicNotes[activeTopic.id] ?? '';

        return (
          <div className="stack-md mobile-reader education-reader">
            <nav className="education-breadcrumb" aria-label="Study location"><Link to="/subjects">Subjects</Link><span aria-hidden="true">/</span><Link to={`/subject/${pack.subject.id}`}>{pack.subject.shortCode}</Link><span aria-hidden="true">/</span><span aria-current="page">Module {mod.number}</span></nav>
            <div className="card card-compact education-module-nav">
              <div><label className="label" htmlFor="reader-module-select">Module</label><select id="reader-module-select" className="select" value={mod.number} onChange={e=>{setSelectedTopicId(null);navigate(`/subject/${pack.subject.id}/module/${e.target.value}?depth=${depth}`)}}>{pack.modules.map(m=><option key={m.id} value={m.number}>Module {m.number}: {m.title}</option>)}</select></div>
              <div className="row-wrap"><button type="button" className="btn btn-secondary btn-sm" disabled={mod.number===pack.modules[0]?.number} onClick={()=>navigate(`/subject/${pack.subject.id}/module/${mod.number-1}?depth=${depth}`)}>Previous module</button><button type="button" className="btn btn-secondary btn-sm" disabled={mod.number===pack.modules[pack.modules.length-1]?.number} onClick={()=>navigate(`/subject/${pack.subject.id}/module/${mod.number+1}?depth=${depth}`)}>Next module</button></div>
            </div>
            <h2 className="education-module-title">{mod.title}</h2>
            <div className="reader-fast-actions">
              <button type="button" className="btn btn-primary" aria-haspopup="dialog" onClick={()=>headersDialog.current?.showModal()}><Icon name="library" size={16}/> Headers only</button>
              <button type="button" className="btn btn-secondary" onClick={()=>selectDepth('rapid',activeTopic.id)}>One-page notes</button>
            </div>
            <dialog ref={headersDialog} className="revision-headers-dialog" aria-labelledby="revision-headers-title" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
              <div className="revision-headers-shell">
                <header className="revision-headers-top">
                  <div><span className="badge badge-outline">{pack.subject.shortCode} · All modules</span><h2 id="revision-headers-title">Headers only</h2><p>{pack.subject.name}</p></div>
                  <button type="button" className="btn-icon" aria-label="Close key points" autoFocus onClick={()=>headersDialog.current?.close()}><Icon name="close" size={20}/></button>
                </header>
                <div className="revision-headers-scroll">
                  {pack.modules.map(m=><section key={m.id} className="revision-module">
                    <h3 className="recall-drawer-module-title"><span>M{m.number}</span> {m.title}</h3>
                    {m.topics.map(t=><section className="revision-topic" key={t.id}>
                      <h3>{t.title}</h3>
                      {t.headers.length>0&&<ul>{recallHeaders(t).map((h,i)=><li key={i}>{h}</li>)}</ul>}
                    </section>)}
                  </section>)}
                </div>
              </div>
            </dialog>
            <section className="card card-compact stack-sm education-study-style" aria-label="Learning modes and tools">
              <div className="education-mode-buttons" role="group" aria-label="Choose learning mode">
                <button type="button" className={`btn ${['zero','full'].includes(depth)?'btn-primary':'btn-secondary'}`} aria-pressed={['zero','full'].includes(depth)} onClick={()=>selectDepth('zero',activeTopic.id)}>Learn</button>
                <button type="button" className={`btn ${['quick','rapid','headers','formulas'].includes(depth)?'btn-primary':'btn-secondary'}`} aria-pressed={['quick','rapid','headers','formulas'].includes(depth)} onClick={()=>selectDepth('quick',activeTopic.id)}>Revise</button>
                <button type="button" className={`btn ${depth==='important'?'btn-primary':'btn-secondary'}`} aria-pressed={depth==='important'} onClick={()=>selectDepth('important',activeTopic.id)}>Practise</button>
              </div>
              <div className="row-between"><small>Current: {DEPTHS.find(d=>d.id===depth)?.label}</small>{['zero','full','quick'].includes(depth)&&<button type="button" className="btn btn-secondary btn-sm education-outline-button" aria-expanded={showOutline} onClick={()=>setShowOutline(v=>!v)}>{showOutline?'Hide topics':'Show topics'}</button>}</div>
              <details className="education-disclosure"><summary>All study styles &amp; tools</summary><div className="stack-sm"><label className="label" htmlFor="mobile-study-depth">Study style</label><select id="mobile-study-depth" className="select" value={depth} onChange={e=>selectDepth(e.target.value as StudyDepth,activeTopic.id)}><optgroup label="Learn">{DEPTHS.filter(d=>['zero','full'].includes(d.id)).map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</optgroup><optgroup label="Revise">{DEPTHS.filter(d=>['quick','rapid','headers','formulas'].includes(d.id)).map(d=><option key={d.id} value={d.id}>{d.label}</option>)}</optgroup><optgroup label="Practice"><option value="important">Important Questions</option></optgroup></select><div className="row-wrap"><Link to={`/subject/${pack.subject.id}/quiz`} className="btn btn-secondary btn-sm">MCQ practice</Link><Link to={`/flashcards?subject=${pack.subject.id}`} className="btn btn-secondary btn-sm">Flashcards</Link><Link to={`/subject/${pack.subject.id}/bank?mod=${mod.number}`} className="btn btn-secondary btn-sm">Question bank</Link></div></div></details>
            </section>
            {(depth === 'zero' || depth === 'full' || depth === 'quick') && (
              <div className="card card-compact reader-topic-picker">
                <label className="label" htmlFor="decode-topic">Module {mod.number} · Choose a topic</label>
                <select id="decode-topic" className="select" value={activeTopic.id} onChange={(e) => { setSelectedTopicId(e.target.value); selectDepth(depth, e.target.value); }}>
                  {mod.topics.map((t) => <option key={t.id} value={t.id}>{t.order}. {t.title}</option>)}
                </select>
                <div className="mobile-topic-position"><span>Topic {topicIndex+1} of {mod.topics.length}</span><progress aria-label="Position in module" value={topicIndex+1} max={mod.topics.length}/></div>
              </div>
            )}

            {/* Reading Mode Typography Toolbar */}
            {settings.mode === 'reading' && (
              <div className="card card-compact row-between">
                <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>Reading Typography</span>
                <div className="row-wrap">
                  {(['sm', 'md', 'lg', 'xl'] as ReadingFontSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`btn btn-sm ${settings.readingFontSize === sz ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateSettings({ readingFontSize: sz })}
                    >
                      A {sz.toUpperCase()}
                    </button>
                  ))}
                  <select
                    className="select"
                    style={{ width: 'auto', minHeight: 36, padding: '4px 10px' }}
                    aria-label="Line spacing"
                    value={settings.readingLineSpacing}
                    onChange={(e) =>
                      updateSettings({
                        readingLineSpacing: e.target.value as 'normal' | 'relaxed' | 'spacious',
                      })
                    }
                  >
                    <option value="normal">Spacing 1.6×</option>
                    <option value="relaxed">Spacing 1.85×</option>
                    <option value="spacious">Spacing 2.05×</option>
                  </select>
                </div>
              </div>
            )}

            {/* Definitions, Formulas & Interactive Calculators View */}
            {depth === 'rapid' ? (
              <section className="card stack-md" aria-labelledby="rapid-sheet-heading">
                <div className="row-between"><span className="badge badge-cobalt">LAST MINUTE EDITION</span><span className="badge badge-outline">{pack.subject.shortCode} · M{mod.number}</span></div>
                <h2 id="rapid-sheet-heading" style={{margin:0}}>One-page notes: {mod.title}</h2><StudyMoment kind="focus" text="The short version. Make every minute count."/>
                <p style={{margin:0,color:'var(--muted)',fontSize:'.84rem'}}>Supplementary revision from the supplied Semester V Last Minute Edition; use full notes for context and official course material for verification.</p>
                {rapidSheet ? <>
                  <div className="card card-compact stack-sm" style={{background:'var(--surface-alt)'}}><strong>In one sentence</strong><p style={{margin:0}}>{rapidSheet.idea}</p></div>
                  <div className="stack-sm"><strong>Concept flow</strong><ol aria-label="Concept flow" style={{display:'flex',flexWrap:'wrap',gap:8,listStyle:'none',padding:0,margin:0}}>{rapidSheet.flow.map((step,i)=><li key={i} className="badge badge-outline" style={{whiteSpace:'normal'}}>{i+1}. {step}</li>)}</ol></div>
                  <div className="stack-sm"><strong>What to remember</strong><ul style={{paddingInlineStart:20,margin:0,lineHeight:1.65}}>{rapidSheet.points.map((point,i)=><li key={i} style={{marginBottom:8}}>{point}</li>)}</ul></div>
                  <div className="card card-compact stack-sm" style={{background:'var(--surface-alt)'}}><strong>Exam cue</strong><p style={{margin:0}}>{rapidSheet.cue}</p></div>
                  <div className="row-wrap"><button type="button" className="btn btn-primary" onClick={()=>selectDepth('full',activeTopic.id)}>Full explanations</button><button type="button" className="btn btn-secondary" onClick={()=>selectDepth('important',activeTopic.id)}>Practice questions</button></div>
                </> : <p>One-page notes are not available for this module. Use Quick Revision or Full Exam Prep instead.</p>}
              </section>
            ) : depth === 'formulas' ? (
              <div className="stack-lg">
                {subjectCalcs.length > 0 && currentCalc && (
                  <div className="card stack-md">
                    <div className="row-between">
                      <div>
                        <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                          Interactive Exam Calculators ({pack.subject.shortCode})
                        </h2>
                        <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.88rem' }}>
                          Verify numerical working step-by-step completely offline.
                        </p>
                      </div>
                      <select
                        className="select"
                        style={{ width: 'auto', minWidth: 240 }}
                        aria-label="Select calculator"
                        value={currentCalc.id}
                        onChange={(e) => setActiveCalcId(e.target.value)}
                      >
                        {subjectCalcs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="code-block">{currentCalc.formula}</div>

                    <div className="grid-3">
                      {currentCalc.fields.map((f) => (
                        <div key={f.key}>
                          <label className="label" htmlFor={`calc-${f.key}`}>
                            {f.label}
                          </label>
                          <input
                            id={`calc-${f.key}`}
                            className="input"
                            value={calcInputs[f.key] ?? ''}
                            onChange={(e) => {
                              const next = { ...calcInputs, [f.key]: e.target.value };
                              setCalcInputs(next);
                              try {
                                setCalcOutput(currentCalc.compute(next));
                                setCalcError('');
                              } catch (err) {
                                setCalcError(err instanceof Error ? err.message : 'Invalid input');
                              }
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    {calcError ? (
                      <div className="notice-box warning">{calcError}</div>
                    ) : (
                      <pre className="code-block" style={{ margin: 0 }}>
                        {calcOutput}
                      </pre>
                    )}
                  </div>
                )}

                {pack.formulas.length > 0 && (
                  <div className="card stack-md">
                    <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                      Subject-wide Formula Sheet ({pack.formulas.length})
                    </h2>
                    <div className="grid-2">
                      {pack.formulas.map((f) => (
                        <div key={f.id} className="card card-compact stack-sm" style={{ gap: 4 }}>
                          <strong>{f.name}</strong>
                          <code className="code-block">{f.formula}</code>
                          <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>{f.note}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {pack.frameworks.length > 0 && (
                  <div className="card stack-md">
                    <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                      Subject-wide 10-Mark Answer Frameworks ({pack.frameworks.length})
                    </h2>
                    <div className="stack-sm">
                      {pack.frameworks.map((fw) => (
                        <div key={fw.id} className="card card-compact">
                          <div style={{ fontWeight: 750, marginBottom: 4 }}>{fw.title}</div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>{fw.steps}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="card stack-md">
                  <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                    Module {mod.number} · Key Definitions ({mod.topics.length})
                  </h2>
                  <div className="grid-2">
                    {mod.topics.map((t) => ({ id: t.id, term: t.title, def: t.definitions.length ? t.definitions.join(' · ') : t.simpleExplanation })).map((item) => (
                      <div key={item.id} className="card card-compact">
                        <strong>{item.term}</strong>
                        <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
                          {item.def}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : depth === 'important' ? (
              /* Module Important Questions View */
              <div className="stack-md">
                <div className="row-between">
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                    Module {mod.number} Exam Questions ({modImportantQuestions.length})
                  </h2>
                  <Link to={`/subject/${pack.subject.id}/bank?mod=${mod.number}`} className="btn btn-sm btn-secondary">
                    Open Full Bank Filters
                  </Link>
                </div>
                {modImportantQuestions.map((q) => {
                  const open = Boolean(expandedQIds[q.id]);
                  return (
                    <div key={q.id} className="card stack-sm">
                      <div className="row-between">
                        <div className="row-wrap" style={{ gap: 6 }}>
                          <span className="badge badge-cobalt">{q.marks}M</span>
                          <span className="badge badge-outline">{q.origin.replace('_', ' ')}</span>
                          {q.numeric && <span className="badge badge-yellow">Numerical</span>}
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{q.id}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => setExpandedQIds((p) => ({ ...p, [q.id]: !p[q.id] }))}
                        >
                          {open ? 'Hide answer' : 'Show model answer'}
                        </button>
                      </div>
                      <div style={{ fontWeight: 750 }}>{q.question}</div>
                      {q.headers.length > 0 && (
                        <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                          <strong>Headers:</strong> {q.headers.join(' → ')}
                        </div>
                      )}
                      {open && (
                        <div className="card card-compact" style={{ background: 'var(--surface-alt)' }}>
                          <pre className="answer-block">{formatReadableAnswerText(q.modelAnswer)}</pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : depth === 'headers' ? (
              /* Headers-Only Cram Sheet */
              <div className="card stack-md">
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  Module {mod.number} — Headers-Only Memory Sheet
                </h2>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
                  Read these headings aloud without peeking at full answers; expand any topic to verify.
                </p>
                <div className="stack-sm">
                  {mod.topics.map((t, i) => (
                    <div key={t.id} className="card card-compact stack-sm" style={{ gap: 6 }}>
                      <div className="row-between">
                        <strong>
                          {i + 1}. {t.title}
                        </strong>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setSelectedTopicId(t.id);
                            selectDepth('full', t.id);
                          }}
                        >
                          Full notes
                        </button>
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.9rem' }}>
                        {recallHeaders(t).map((h, hi) => (
                          <li key={hi}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Main Topic Reader Layout (Zero / Full / Quick) */
              <div className={`reading-layout${showOutline ? ' with-outline' : ''}`}>
                {showOutline && (
                  <aside className="card card-compact reading-outline stack-sm" aria-label="Module topics">
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      M{mod.number}: {mod.title}
                    </div>
                    {mod.topics.map((t, idx) => {
                      const active = t.id === activeTopic.id;
                      const done = Boolean(progress.studiedTopicIds[t.id]);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={`sidebar-link${active ? ' active' : ''}`}
                          style={{
                            border: 'none',
                            background: active ? 'var(--soft)' : 'transparent',
                            textAlign: 'left',
                            width: '100%',
                          }}
                          onClick={() => selectDepth(depth,t.id)}
                        >
                          <span style={{ fontSize: '0.78rem', opacity: 0.7 }}>{idx + 1}.</span>
                          <span style={{ flex: 1, fontSize: '0.86rem' }}>{t.title}</span>
                          {done && <Icon name="check-circle" size={15} />}
                        </button>
                      );
                    })}
                  </aside>
                )}

                <article className="card stack-md reader-article">
                  <div className="row-between">
                    <div className="row-wrap" style={{ gap: 6 }}>
                      <span className="badge badge-cobalt">
                        Module {mod.number} · Topic {activeTopic.order}/{mod.topics.length}
                      </span>
                      <span className="badge badge-outline">~{activeTopic.estimatedMinutes} min</span>
                      <span className={`badge ${activeTopic.priority === 'high' ? 'badge-pink' : 'badge-outline'}`}>
                        {activeTopic.priority} priority
                      </span>
                    </div>
                    <div className="row-wrap" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-soft"
                        onClick={() =>
                          triggerAskDrawer({
                            initialQuery: activeTopic.title,
                            subjectId: pack.subject.id,
                            moduleNumber: mod.number,
                            topicId: activeTopic.id,
                            topicTitle: activeTopic.title,
                          })
                        }
                      >
                        <Icon name="search" size={14} />
                        <span>Ask about this topic</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isBookmarked ? 'btn-soft' : 'btn-secondary'}`}
                        onClick={() => toggleTopicBookmark(activeTopic.id)}
                      >
                        <Icon name="bookmark" size={15} />
                        <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isStudied ? 'btn-mint' : 'btn-primary'}`}
                        onClick={() => toggleTopicStudied(activeTopic.id)}
                      >
                        <Icon name="check" size={15} />
                        <span>{isStudied ? 'Studied' : 'Mark studied'}</span>
                      </button>
                    </div>
                  </div>

                  <h1 className="page-title">{activeTopic.title}</h1><StudyMoment kind={isStudied?'win':'learn'} text={mod.topics.every(t=>progress.studiedTopicIds[t.id])?'Module complete. Nice work.':isStudied?'One concept down. Keep going.':'One concept at a time.'}/>

                  <div className="reading-prose stack-md">
                    {depth === 'zero' && (
                      <>
                        <div className="card card-compact card-tint-blue">
                          <span className="badge badge-cobalt">START FROM ZERO</span><h2 style={{margin:'8px 0 0',fontSize:'1.08rem'}}>What does this mean?</h2>
                          <p style={{ margin: '6px 0 0' }}>{activeTopic.simpleExplanation}</p>
                        </div>
                        <div className="card card-compact">
                          <strong>Why it matters for {pack.subject.code}</strong>
                          <p style={{ margin: '6px 0 0', color: 'var(--muted)' }}>
                            {activeTopic.whyItMatters}
                          </p>
                        </div>
                      </>
                    )}

                    {depth==='zero'&&<VisualLesson pack={pack} topic={activeTopic}/>}
                    {depth !== 'quick' && (
                      <div>
                        <h2 style={{ fontSize: '1.08rem', margin: '0 0 8px' }}>Detailed Explanation</h2>
                        <p style={{ margin: 0 }}>{activeTopic.detailedExplanation}</p>
                      </div>
                    )}

                    {depth === 'quick' && (
                      <div className="card card-compact card-tint-mint">
                        <strong>Quick Revision Summary</strong>
                        <p style={{ margin: '6px 0 0' }}>{activeTopic.quickSummary || activeTopic.simpleExplanation || activeTopic.meaning}</p>
                      </div>
                    )}

                    {activeTopic.example && (
                      <div className="card card-compact card-tint-pink">
                        <strong>Worked Example / Memory Anchor</strong>
                        <p style={{ margin: '6px 0 0' }}>{activeTopic.example}</p>
                      </div>
                    )}

                    {depth==='zero'&&<LessonCheck key={pack.packVersion+activeTopic.id} pack={pack} topic={activeTopic}/>}
                    {activeTopic.headers.length > 0 && (
                      <div>
                        <h2 style={{ fontSize: '1.04rem', margin: '0 0 8px' }}>
                          University Answer-Writing Headers
                        </h2>
                        <ol style={{ margin: 0, paddingLeft: 20 }}>
                          {recallHeaders(activeTopic).map((h, i) => (
                            <li key={i} style={{ marginBottom: 4 }}>
                              {h}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {depth === 'full' && (
                      <div className="notice-box info">
                        <div>
                          <strong>Answer Structure Guide:</strong> {activeTopic.answerStructure}
                        </div>
                      </div>
                    )}
                  </div>

                  {(depth==='zero'||depth==='full')&&settings.mode!=='stress'&&<TopicWatch key={activeTopic.id} subject={pack.subject.name} topicId={activeTopic.id} title={activeTopic.title} online={isOnline}/>}
                  <details className="education-disclosure"><summary>Request missing study material</summary><TopicRequest key={activeTopic.id} subjectId={pack.subject.id} moduleNumber={mod.number} topicTitle={activeTopic.title}/></details>
                  {/* Personal Offline Study Note */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <label className="label" htmlFor="topic-note">
                      Your local note for this topic (saved on-device)
                    </label>
                    <textarea
                      id="topic-note"
                      className="textarea"
                      style={{ minHeight: 82 }}
                      placeholder="Jot mnemonics, teacher emphasis, or tricky edge cases..."
                      value={noteValue}
                      onChange={(e) => saveTopicNote(activeTopic.id, e.target.value)}
                    />
                  </div>

                  {/* Linked Exam Questions */}
                  {activeTopic.questionIds.length > 0 && (
                    <div className="stack-sm" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                      <h2 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800 }}>
                        Associated descriptive &amp; numerical questions ({activeTopic.questionIds.filter(id=>qById.get(id)?.type!=='mcq').length})
                      </h2>
                      {activeTopic.questionIds.filter(id=>qById.get(id)?.type!=='mcq').slice(0, 8).map((qid) => {
                        const q = qById.get(qid);
                        if (!q) return null;
                        const open = Boolean(expandedQIds[q.id]);
                        return (
                          <div key={q.id} className="card card-compact stack-sm">
                            <div className="row-between">
                              <div className="row-wrap" style={{ gap: 6 }}>
                                <span className="badge badge-cobalt">{q.marks}M</span>
                                <span className="badge badge-outline">{q.origin.replace('_', ' ')}</span>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{q.id}</span>
                              </div>
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                onClick={() => setExpandedQIds((p) => ({ ...p, [q.id]: !p[q.id] }))}
                              >
                                {open ? 'Hide' : 'Model answer'}
                              </button>
                            </div>
                            <div style={{ fontWeight: 650, fontSize: '0.94rem' }}>{q.question}</div>
                            {open && (
                              <pre
                                className="answer-block"
                                style={{
                                  background: 'var(--surface-alt)',
                                  padding: 12,
                                  borderRadius: 10,
                                  fontSize: '0.88rem',
                                }}
                              >
                                {formatReadableAnswerText(q.modelAnswer)}
                              </pre>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Connected Learning Journey Actions (DECODE -> ASK / RECALL / EXAM) */}
                  <div
                    className="card card-compact row-wrap"
                    style={{ background: 'var(--surface-alt)', justifyContent: 'space-between', gap: 8 }}
                  >
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}>
                      Keep building mastery on this concept:
                    </span>
                    <div className="row-wrap" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-soft"
                        onClick={() =>
                          triggerAskDrawer({
                            initialQuery: `Explain ${activeTopic.title} simply`,
                            subjectId: pack.subject.id,
                            moduleNumber: mod.number,
                            topicId: activeTopic.id,
                            topicTitle: activeTopic.title,
                          })
                        }
                      >
                        Explain simply
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        disabled={Boolean(savedCardTopicIds[activeTopic.id])}
                        onClick={() => {
                          addCustomFlashcard(pack.subject.id, {
                            id: `fc-topic-${activeTopic.id}`,
                            moduleId: mod.id,
                            moduleNumber: mod.number,
                            topicId: activeTopic.id,
                            kind: 'concept',
                            front: activeTopic.title,
                            back:
                              activeTopic.headers.length > 0
                                ? `${activeTopic.simpleExplanation}\n\nKey headers: ${activeTopic.headers.join(' · ')}`
                                : activeTopic.simpleExplanation,
                            hint: activeTopic.headers[0] ?? `Module ${mod.number} core concept`,
                          });
                          setSavedCardTopicIds((prev) => ({ ...prev, [activeTopic.id]: true }));
                        }}
                      >
                        {savedCardTopicIds[activeTopic.id] ? 'Saved to Flashcards ✓' : 'Add to flashcards'}
                      </button>
                      <Link
                        to={`/subject/${pack.subject.id}/exam/new?mod=${mod.number}`}
                        className="btn btn-sm btn-secondary"
                      >
                        Practice Module {mod.number}
                      </Link>
                      <Link to={`/subject/${pack.subject.id}/quiz?mod=${mod.number}`} className="btn btn-sm btn-primary">Module MCQs</Link>
                    </div>
                  </div>

                  {/* Previous / Next Topic Footer */}
                  <div className="row-between reader-topic-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={topicIndex <= 0}
                      onClick={() => {
                        const prev = mod.topics[topicIndex - 1];
                        if (prev) selectDepth(depth,prev.id);
                      }}
                    >
                      ← Previous topic
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={topicIndex >= mod.topics.length-1}
                      onClick={() => {
                        const next = mod.topics[topicIndex + 1];
                        if (next) selectDepth(depth,next.id);
                      }}
                    >
                      Next topic →
                    </button>
                  </div>
                </article>
              </div>
            )}
          </div>
        );
      }}
    </PackGate>
  );
}
