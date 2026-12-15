import './education-ux.css';
/**
 * Screen 7: Mock Examination Configuration
 * Supports verified templates, custom marks & section counts, module/origin/numeric filters,
 * timed vs untimed sessions, deterministic seed, honest bank-shortfall warnings, and resuming active attempts.
 */
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import {
  createExamAttempt,
  generateDeterministicPaper,
  type ExamGenerationConfig,
} from '../engines/examEngine';
import type { ExamSectionRule, QuestionOrigin } from '../schema/contentPack';
import { Icon } from '../components/Icon';
import { PackGate } from '../components/PackGate';

export default function ExamConfigPage({ subjectId }: { subjectId: string }) {
  const { attempts, progress, upsertAttempt } = useApp();
  const { navigate, params } = useRouter();

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(()=>params.get('template')??'first');
  const [custom2M, setCustom2M] = useState(5);
  const [custom5M, setCustom5M] = useState(4);
  const [custom10M, setCustom10M] = useState(2);
  const [selectedModules, setSelectedModules] = useState<number[]>(() => { const n = Number(params.get('mod')); return n >= 1 && n <= 5 ? [n] : [1,2,3,4,5]; });
  const [originMode, setOriginMode] = useState<'all' | 'verified_only'>('all');
  const [numericOnly, setNumericOnly] = useState(false);
  const [excludeMastered, setExcludeMastered] = useState(false);
  const [timed, setTimed] = useState(true);
  const [customDuration, setCustomDuration] = useState(90);
  const [seed, setSeed] = useState(() => {const requested=Number(params.get('seed'));return Number.isSafeInteger(requested)&&requested>0?requested:Math.floor(Date.now()%100000);});

  useEffect(() => { const n = Number(params.get('mod')); setSelectedModules(n >= 1 && n <= 5 ? [n] : [1,2,3,4,5]); }, [subjectId, params]);

  const activeForSubject = useMemo(
    () => attempts.find((a) => a.subjectId === subjectId && a.phase === 'in_progress'),
    [attempts, subjectId]
  );

  return (
    <PackGate subjectId={subjectId}>
      {(pack) => {
        const templates = pack.examTemplates;
        const activeTemplate =
          selectedTemplateId === 'custom'
            ? null
            : templates.find((t) => t.id === selectedTemplateId) ?? templates[0] ?? null;

        const sections: ExamSectionRule[] = activeTemplate
          ? activeTemplate.sections
          : [
              { name: 'Part A (2M)', marksPerQuestion: 2, count: custom2M, perModuleSpread: true },
              { name: 'Part B (5M)', marksPerQuestion: 5, count: custom5M, perModuleSpread: true },
              { name: 'Part C (10M)', marksPerQuestion: 10, count: custom10M, perModuleSpread: true },
            ];

        const durationMinutes = activeTemplate ? activeTemplate.durationMinutes : customDuration;
        const origins: QuestionOrigin[] | undefined =
          originMode === 'verified_only'
            ? ['past_paper', 'ia_paper', 'question_bank', 'senior_bank']
            : undefined;

        const config: ExamGenerationConfig = {
          title: activeTemplate
            ? `${pack.subject.shortCode} · ${activeTemplate.name}`
            : `${pack.subject.shortCode} · Custom Practice Paper`,
          templateId: activeTemplate?.id ?? 'custom',
          officialPattern: activeTemplate?.officialPattern ?? false,
          sections,
          modules: selectedModules,
          origins,
          types: ['descriptive', 'numerical', 'code', 'case_study'],
          numericOnly,
          excludeQuestionIds: excludeMastered ? Object.keys(progress.masteredQuestionIds) : [],
          timed,
          durationMinutes,
          seed,
        };

        const preview = generateDeterministicPaper(pack, config);

        const toggleModule = (m: number) => {
          setSelectedModules((prev) =>
            prev.includes(m) ? (prev.length > 1 ? prev.filter((x) => x !== m) : prev) : [...prev, m].sort()
          );
        };

        const handleStart = async () => {
          if (preview.questions.length === 0) return;
          const attempt = createExamAttempt(pack, preview, config);
          await upsertAttempt(attempt);
          navigate(`/exam/${attempt.id}`);
        };

        return (
          <div className="stack-lg">
            <div className="page-header">
              <div>
                <div className="row-wrap" style={{ marginBottom: 6 }}>
                  <Link to={`/subject/${pack.subject.id}`} className="badge badge-outline">
                    ← {pack.subject.code}
                  </Link>
                  <span className="badge badge-cobalt">Pack v{pack.packVersion}</span>
                </div>
                <h1 className="page-title">Create a mock exam</h1>
                <p className="page-subtitle">
                  Choose a paper, check the syllabus and start practising. Questions come from the existing bank with source labels.
                </p>
              </div>
            </div>

            {activeForSubject && (
              <div className="notice-box info row-between">
                <div>
                  <strong>Unfinished attempt saved:</strong> {activeForSubject.title} (
                  {Object.keys(activeForSubject.answers).length}/{activeForSubject.questionIds.length} answered).
                </div>
                <Link to={`/exam/${activeForSubject.id}`} className="btn btn-primary btn-sm">
                  Resume Exam →
                </Link>
              </div>
            )}

            <div className="card card-tint-pink row-between"><div className="stack-sm"><strong>Want quick objective revision?</strong><span>Choose module-based or mixed MCQs with immediate explanations or timed practice.</span></div><Link to={`/subject/${pack.subject.id}/quiz${selectedModules.length===1?`?mod=${selectedModules[0]}`:''}`} className="btn btn-primary">MCQ Practice</Link></div>
            {/* Template Cards */}
            <div className="stack-sm">
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>1. Choose Paper Format</h2>
              <div className="grid-3">
                {templates.map((t) => {
                  const selected = activeTemplate?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`card card-compact stack-sm${selected ? ' card-tint-blue' : ''}`}
                      style={{
                        textAlign: 'left',
                        borderColor: selected ? 'var(--accent)' : 'var(--border)',
                        borderWidth: selected ? 2 : 1,
                      }}
                      onClick={() => setSelectedTemplateId(t.id)}
                    >
                      <div className="row-between">
                        <span className="badge badge-cobalt">{t.totalMarks} Marks</span>
                        <span className={`badge ${t.officialPattern ? 'badge-mint' : 'badge-outline'}`}>
                          {t.officialPattern ? 'Verified Pattern' : 'Practice Paper'}
                        </span>
                      </div>
                      <strong style={{ fontSize: '1rem' }}>{t.name}</strong>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
                        {t.description}
                      </p>
                      <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        {t.evidenceNote}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  className={`card card-compact stack-sm${selectedTemplateId === 'custom' ? ' card-tint-pink' : ''}`}
                  style={{
                    textAlign: 'left',
                    borderColor: selectedTemplateId === 'custom' ? 'var(--accent)' : 'var(--border)',
                    borderWidth: selectedTemplateId === 'custom' ? 2 : 1,
                  }}
                  onClick={() => setSelectedTemplateId('custom')}
                >
                  <div className="row-between">
                    <span className="badge badge-pink">Custom</span>
                    <span className="badge badge-outline">Practice Paper</span>
                  </div>
                  <strong style={{ fontSize: '1rem' }}>Custom Marks & Modules</strong>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
                    Pick exact counts of 2M, 5M, and 10M questions, specific modules, and time limit.
                  </p>
                </button>
              </div>
            </div>

            {/* Custom Controls + Filters */}
            <div className="card stack-md">
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>2. Syllabus Scope & Session Rules</h2>

              {selectedTemplateId === 'custom' && (
                <div className="grid-4">
                  <div>
                    <label className="label" htmlFor="c2">2-Mark Questions</label>
                    <input
                      id="c2"
                      type="number"
                      min={0}
                      max={30}
                      className="input"
                      value={custom2M}
                      onChange={(e) => setCustom2M(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="c5">5-Mark Questions</label>
                    <input
                      id="c5"
                      type="number"
                      min={0}
                      max={30}
                      className="input"
                      value={custom5M}
                      onChange={(e) => setCustom5M(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="c10">10-Mark Questions</label>
                    <input
                      id="c10"
                      type="number"
                      min={0}
                      max={20}
                      className="input"
                      value={custom10M}
                      onChange={(e) => setCustom10M(Math.max(0, Number(e.target.value)))}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="cdur">Duration (min)</label>
                    <input
                      id="cdur"
                      type="number"
                      min={10}
                      max={240}
                      className="input"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(Math.max(10, Number(e.target.value)))}
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="label">Included Modules</div>
                <div className="row-wrap">
                  {pack.modules.map((m) => {
                    const active = selectedModules.includes(m.number);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                        aria-pressed={active}
                        onClick={() => toggleModule(m.number)}
                      >
                        M{m.number}: {m.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="row"><input type="checkbox" checked={timed} onChange={e=>setTimed(e.target.checked)}/> Timed exam ({durationMinutes} min)</label>
              <details className="education-disclosure"><summary>Advanced paper options{originMode!=='all'||numericOnly||excludeMastered?' · Active':''}</summary><div className="grid-3">
                <div>
                  <label className="label" htmlFor="origin-mode">Question Source Filter</label>
                  <select
                    id="origin-mode"
                    className="select"
                    value={originMode}
                    onChange={(e) => setOriginMode(e.target.value as 'all' | 'verified_only')}
                  >
                    <option value="all">All bank questions (past + IA + practice)</option>
                    <option value="verified_only">Exclude generated practice (bank & papers only)</option>
                  </select>
                </div>

                <div>
                  <label className="label" htmlFor="paper-seed">Paper Seed (reproducible shuffle)</label>
                  <div className="row">
                    <input
                      id="paper-seed"
                      type="number"
                      className="input"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value) || 1)}
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setSeed(Math.floor(Math.random() * 99999) + 1)}
                    >
                      New mix
                    </button>
                  </div>
                </div>

                <div className="stack-sm" style={{ justifyContent: 'center', paddingTop: 18 }}>
                  <label className="row" style={{ fontSize: '0.88rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={excludeMastered}
                      onChange={(e) => setExcludeMastered(e.target.checked)}
                    />
                    <span>Exclude already-mastered questions</span>
                  </label>
                  {pack.questions.some((q) => q.numeric) && (
                    <label className="row" style={{ fontSize: '0.88rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={numericOnly}
                        onChange={(e) => setNumericOnly(e.target.checked)}
                      />
                      <span>Numericals only</span>
                    </label>
                  )}
                </div>
              </div></details>
            </div>

            {/* Honest Coverage Preview & Launch */}
            <div className="card stack-md">
              <div className="row-between">
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                    Paper Summary ({preview.questions.length} unique questions · {preview.totalMarks} Marks)
                  </h2>
                  <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                    {timed ? `Timed: ${durationMinutes} minutes` : 'Untimed practice session'} · Seed #{seed} · Autosaves locally every keystroke
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={preview.questions.length === 0}
                  onClick={handleStart}
                >
                  <Icon name="graduation" size={18} />
                  <span>Start Examination</span>
                </button>
              </div>

              {preview.shortfalls.length > 0 && (
                <div className="notice-box warning">
                  <div>
                    <strong>Bank Coverage Notice (no questions duplicated or invented):</strong>
                    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                      {preview.shortfalls.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </PackGate>
  );
}
