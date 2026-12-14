/**
 * spyll. studio — Separate Lazy-Loaded Administrator Content Management Experience
 * Zero impact on student startup bundle (code-split into dedicated spyll-studio chunk).
 *
 * Supports:
 * - Secure Supabase Auth + Vercel Serverless API publishing (when env vars configured)
 * - Honest Local Sandbox Mode (when Supabase is unconfigured locally — never fakes remote success)
 * - Examination campaigns & timetable editing
 * - Subject, module, topic, question, model answer, and flashcard editing
 * - Structured JSON subject-pack importer with live schema validation & coverage check
 * - Immutable versioned publication, version history, and rollback
 * - Announcements & pack JSON export
 */
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  sanitizeSubjectPack,
  validateSubjectPack,
  type QuestionItem,
  type SubjectPack,
} from '../schema/contentPack';
import {
  getAllStudioVersions,
  saveStudioVersion,
  type StudioVersionRecord,
} from '../lib/db';
import { Icon } from '../components/Icon';
import { Wordmark } from '../components/Wordmark';
import { Link } from '../lib/router';
import SpillStudioTab from './SpillStudioTab';
import KnowledgeStudioTab from './KnowledgeStudioTab';

const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
const LIVE_BACKEND_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
// Local authoring is a developer-only sandbox, never a hosted admin login.
const LOCAL_SANDBOX_ALLOWED = typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

interface AdminSession {
  email: string;
  accessToken: string;
  mode: 'supabase' | 'local_sandbox';
}

function bumpPatch(version: string): string {
  const parts = version.split('.').map((n) => Number(n) || 0);
  while (parts.length < 3) parts.push(0);
  parts[2] = (parts[2] ?? 0) + 1;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export default function StudioPage() {
  const { activePacks, importPackJson, settings } = useApp();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'subjects' | 'editor' | 'knowledge' | 'import' | 'versions' | 'timetable' | 'spill'>('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('rm-22hss203');
  const [draftPack, setDraftPack] = useState<SubjectPack | null>(null);
  const [editingQId, setEditingQId] = useState<string>('');
  const [changeNote, setChangeNote] = useState('');
  const [versions, setVersions] = useState<StudioVersionRecord[]>([]);
  const [importText, setImportText] = useState('');
  const [importValidation, setImportValidation] = useState<{ valid: boolean; errors: string[]; warnings: string[]; parsed?: SubjectPack } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errToast, setErrToast] = useState<string | null>(null);

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);

  useEffect(() => {
    getAllStudioVersions().then(setVersions).catch(() => {});
  }, []);

  useEffect(() => {
    const base = activePacks[selectedSubjectId] ?? packList[0];
    if (base && (!draftPack || draftPack.subject.id !== base.subject.id)) {
      setDraftPack(structuredClone(base));
      setEditingQId(base.questions[0]?.id ?? '');
    }
  }, [selectedSubjectId, activePacks, packList, draftPack]);

  const handleSupabaseSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!LIVE_BACKEND_CONFIGURED) {
      setAuthError('Administrator authentication is not configured for this deployment.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { access_token?: string; error_description?: string; msg?: string };
      if (!res.ok || !data.access_token) {
        throw new Error(data.error_description || data.msg || 'Authentication failed.');
      }
      // Verify server-side admin role via protected /api/studio/session endpoint
      const verify = await fetch('/api/studio/session', {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      if (!verify.ok) {
        throw new Error('Account signed in, but is not authorized as a SPYLL Studio administrator.');
      }
      setSession({ email, accessToken: data.access_token, mode: 'supabase' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleValidateImport = () => {
    setErrToast(null);
    try {
      const parsed: unknown = JSON.parse(importText);
      const res = validateSubjectPack(parsed);
      setImportValidation({
        ...res,
        parsed: res.valid ? sanitizeSubjectPack(parsed as SubjectPack) : undefined,
      });
    } catch {
      setImportValidation({ valid: false, errors: ['Malformed JSON syntax.'], warnings: [] });
    }
  };

  const handleCommitImportedDraft = async () => {
    if (!importValidation?.valid || !importValidation.parsed) return;
    setDraftPack(importValidation.parsed);
    setSelectedSubjectId(importValidation.parsed.subject.id);
    setTab('editor');
    setToast(`Loaded validated draft ${importValidation.parsed.subject.code} v${importValidation.parsed.packVersion} into Editor.`);
  };

  const handlePublish = async () => {
    if (!draftPack || !session) return;
    setToast(null);
    setErrToast(null);
    const nextVersion = bumpPatch(draftPack.packVersion);
    const candidate: SubjectPack = sanitizeSubjectPack({
      ...draftPack,
      packVersion: nextVersion,
      publishedAt: new Date().toISOString(),
      stats: {
        ...draftPack.stats,
        moduleCount: draftPack.modules.length,
        topicCount: draftPack.modules.reduce((s, m) => s + m.topics.length, 0),
        questionCount: draftPack.questions.length,
        flashcardCount: draftPack.flashcards.length,
      },
    });

    const check = validateSubjectPack(candidate);
    if (!check.valid) {
      setErrToast(`Publication blocked — schema validation errors: ${check.errors.join(' ')}`);
      return;
    }

    if (session.mode === 'supabase') {
      try {
        const res = await fetch('/api/studio/publish', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ pack: candidate, changeNote: changeNote || 'Studio update' }),
        });
        const body = (await res.json()) as { error?: string; manifestVersion?: string };
        if (!res.ok) throw new Error(body.error || 'Server publication rejected.');
        await importPackJson(candidate);
        setToast(`Published immutable v${nextVersion} to live manifest (${body.manifestVersion ?? 'updated'}) without frontend redeployment!`);
      } catch (err) {
        setErrToast(err instanceof Error ? err.message : 'Live publish failed.');
        return;
      }
    } else {
      // Honest Local Sandbox publish into local IndexedDB student store
      await importPackJson(candidate);
      setToast(
        `Local Sandbox Published: ${candidate.subject.code} v${nextVersion} activated in this browser's student app (no remote server configured).`
      );
    }

    const vRec: StudioVersionRecord = {
      id: `${candidate.subject.id}@${nextVersion}`,
      subjectId: candidate.subject.id,
      packVersion: nextVersion,
      publishedAt: candidate.publishedAt,
      authorEmail: session.email,
      changeNote: changeNote || 'Content update',
      status: 'published',
      pack: candidate,
    };
    await saveStudioVersion(vRec);
    setDraftPack(candidate);
    setChangeNote('');
    setVersions(await getAllStudioVersions());
  };

  const handleRollback = async (rec: StudioVersionRecord) => {
    setToast(null);
    setErrToast(null);
    if (session?.mode === 'supabase') {
      const res = await fetch('/api/studio/rollback', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ subjectId: rec.subjectId, targetVersion: rec.packVersion }),
      });
      if (!res.ok) {
        setErrToast('Server rollback failed.');
        return;
      }
    }
    await importPackJson(rec.pack);
    setDraftPack(structuredClone(rec.pack));
    setToast(`Rolled back ${rec.pack.subject.code} to immutable version v${rec.packVersion}.`);
  };

  const handleExportPackJson = () => {
    if (!draftPack) return;
    const blob = new Blob([JSON.stringify(draftPack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draftPack.subject.id}-v${draftPack.packVersion}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Sign-In Gate
  if (!session) {
    return (
      <div className="stack-lg" style={{ maxWidth: 520, margin: '28px auto' }}>
        <div className="card stack-md">
          <div className="row-between">
            <div className="row">
              <Wordmark mode={settings.mode} height={24} />
              <span className="badge badge-cobalt">studio</span>
            </div>
            <Link to="/dashboard" className="btn btn-sm btn-secondary">
              ← Student App
            </Link>
          </div>

          <div>
            <h1 className="page-title" style={{ fontSize: '1.5rem' }}>
              spyll. studio — Administrator Sign In
            </h1>
            <p className="page-subtitle">
              Manage examination campaigns, validate JSON subject packs, edit model answers, publish immutable versions, and roll back releases.
            </p>
          </div>

          {!LIVE_BACKEND_CONFIGURED && (
            <div className="notice-box info">
              <div>
                <strong>Studio unavailable:</strong> Administrator authentication has not been configured. {LOCAL_SANDBOX_ALLOWED && 'Local authoring is available for developer testing below.'}
              </div>
            </div>
          )}

          {authError && <div className="notice-box warning">{authError}</div>}

          <form className="stack-sm" onSubmit={handleSupabaseSignIn}>
            <div>
              <label className="label" htmlFor="studio-email">Administrator Email</label>
              <input
                id="studio-email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@spyll.edu"
              />
            </div>
            <div>
              <label className="label" htmlFor="studio-pass">Password</label>
              <input
                id="studio-pass"
                type="password"
                className="input"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={authLoading || !LIVE_BACKEND_CONFIGURED}
            >
              {authLoading ? 'Verifying authorization...' : 'Sign In via Supabase Auth'}
            </button>
          </form>

          {LOCAL_SANDBOX_ALLOWED && (<div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }} className="stack-sm">
            <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
              Testing locally without remote Supabase credentials?
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                setSession({
                  email: 'local-sandbox@spyll.dev',
                  accessToken: 'local-sandbox-only',
                  mode: 'local_sandbox',
                })
              }
            >
              Open Local Authoring Sandbox (On-Device Only)
            </button>
          </div>)}
        </div>
      </div>
    );
  }

  const editingQuestion: QuestionItem | undefined = draftPack?.questions.find(
    (q) => q.id === editingQId
  );

  const updateQuestionField = (patch: Partial<QuestionItem>) => {
    if (!draftPack || !editingQuestion) return;
    setDraftPack({
      ...draftPack,
      questions: draftPack.questions.map((q) =>
        q.id === editingQuestion.id ? { ...q, ...patch } : q
      ),
    });
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="row-wrap" style={{ marginBottom: 6 }}>
            <span className="badge badge-cobalt">spyll. studio</span>
            <span className={`badge ${session.mode === 'supabase' ? 'badge-mint' : 'badge-yellow'}`}>
              {session.mode === 'supabase' ? 'Live Supabase Backend' : 'Local Sandbox Mode (On-Device)'}
            </span>
            <span className="badge badge-outline">{session.email}</span>
          </div>
          <h1 className="page-title">Academic Content Operations</h1>
          <p className="page-subtitle">
            Workflow: College materials → ChatGPT High → Structured JSON → Studio Import → Review → Publish immutable version.
          </p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportPackJson}>
            Export Draft JSON
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handlePublish}>
            <Icon name="upload" size={15} />
            <span>Publish Next Version</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSession(null)}>
            Sign Out
          </button>
        </div>
      </div>

      {toast && <div className="notice-box success">{toast}</div>}
      {errToast && <div className="notice-box warning">{errToast}</div>}

      <div className="tabs" role="tablist">
        {(
          [
            ['subjects', 'Subjects & Coverage'],
            ['editor', 'Question & Answer Editor'],
            ['knowledge', 'Academic Knowledge (ASK)'],
            ['import', 'JSON Pack Importer'],
            ['timetable', 'Timetable & Metadata'],
            ['versions', `Versions & Rollback (${versions.length})`],
            ['spill', 'spyll. Inbox & Insights'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab-btn${tab === id ? ' active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Subjects & Coverage Validator */}
      {tab === 'subjects' && (
        <div className="grid-2">
          {packList.map((p) => {
            const validation = validateSubjectPack(p);
            return (
              <div key={p.subject.id} className="card stack-sm">
                <div className="row-between">
                  <span className="badge badge-cobalt">{p.subject.code}</span>
                  <span className={`badge ${validation.valid ? 'badge-mint' : 'badge-peach'}`}>
                    {validation.valid ? `Valid v${p.packVersion}` : `${validation.errors.length} errors`}
                  </span>
                </div>
                <strong>{p.subject.name}</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Exam: {p.subject.examDate} · {p.modules.length} modules · {p.stats.topicCount} topics ·{' '}
                  {p.questions.length} Qs · {p.flashcards.length} flashcards
                </div>
                <div className="row-wrap">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      setSelectedSubjectId(p.subject.id);
                      setDraftPack(structuredClone(p));
                      setEditingQId(p.questions[0]?.id ?? '');
                      setTab('editor');
                    }}
                  >
                    Edit Subject Pack
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Question & Model Answer Editor */}
      {tab === 'editor' && draftPack && (
        <div className="card stack-md">
          <div className="row-between">
            <div className="row-wrap">
              <strong>{draftPack.subject.code} — {draftPack.subject.name}</strong>
              <span className="badge badge-outline">Draft base v{draftPack.packVersion}</span>
            </div>
            <div className="row-wrap">
              <input
                className="input"
                style={{ width: 220, minHeight: 36 }}
                placeholder="Release note (e.g. Fixed M2 Q3)"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  const newId = `${draftPack.subject.shortCode}-NEW-${Date.now().toString(36).slice(-4).toUpperCase()}`;
                  const firstMod = draftPack.modules[0]!;
                  const firstTopic = firstMod.topics[0]!;
                  const newQ: QuestionItem = {
                    id: newId,
                    aliases: [],
                    moduleId: firstMod.id,
                    moduleNumber: firstMod.number,
                    topicId: firstTopic.id,
                    marks: 2,
                    type: 'mcq',
                    question: 'New sample objective question?',
                    modelAnswer: 'Explanation for the correct option.',
                    conciseAnswer: null,
                    alternateAnswers: [],
                    headers: ['Key Concept'],
                    rubric: [{ criterion: 'Correct option selected', maxMarks: 2 }],
                    options: ['Option A', 'Option B', 'Option C', 'Option D'],
                    correctOptionIndex: 0,
                    numeric: false,
                    difficulty: 'easy',
                    priority: 'medium',
                    origin: 'generated_practice',
                    sourceLabel: 'spyll. studio authored',
                    provenance: null,
                    paperRef: null,
                    frequency: 0,
                    caution: null,
                    verificationStatus: 'verified',
                  };
                  setDraftPack({ ...draftPack, questions: [newQ, ...draftPack.questions] });
                  setEditingQId(newId);
                }}
              >
                <Icon name="plus" size={14} /> Add Question
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="studio-q-select">
              Select Question to Edit ({draftPack.questions.length} total)
            </label>
            <select
              id="studio-q-select"
              className="select"
              value={editingQId}
              onChange={(e) => setEditingQId(e.target.value)}
            >
              {draftPack.questions.map((q) => (
                <option key={q.id} value={q.id}>
                  [{q.id}] ({q.marks}M · M{q.moduleNumber}) {q.question.slice(0, 85)}
                </option>
              ))}
            </select>
          </div>

          {editingQuestion && (
            <div className="stack-sm">
              <div className="grid-3">
                <div>
                  <label className="label" htmlFor="ed-marks">Marks</label>
                  <input
                    id="ed-marks"
                    type="number"
                    className="input"
                    value={editingQuestion.marks}
                    onChange={(e) => updateQuestionField({ marks: Math.max(1, Number(e.target.value) || 2) })}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="ed-type">Question Type</label>
                  <select
                    id="ed-type"
                    className="select"
                    value={editingQuestion.type}
                    onChange={(e) =>
                      updateQuestionField({ type: e.target.value as QuestionItem['type'] })
                    }
                  >
                    <option value="descriptive">Descriptive</option>
                    <option value="numerical">Numerical</option>
                    <option value="code">Code / Query</option>
                    <option value="case_study">Case Study</option>
                    <option value="mcq">Objective MCQ</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="ed-origin">Provenance Origin</label>
                  <select
                    id="ed-origin"
                    className="select"
                    value={editingQuestion.origin}
                    onChange={(e) =>
                      updateQuestionField({ origin: e.target.value as QuestionItem['origin'] })
                    }
                  >
                    <option value="past_paper">Past University Paper</option>
                    <option value="ia_paper">Internal Assessment</option>
                    <option value="question_bank">Official Question Bank</option>
                    <option value="senior_bank">Senior Bank</option>
                    <option value="generated_practice">Generated Practice</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="ed-prompt">Question Prompt</label>
                <textarea
                  id="ed-prompt"
                  className="textarea"
                  style={{ minHeight: 80 }}
                  value={editingQuestion.question}
                  onChange={(e) => updateQuestionField({ question: e.target.value })}
                />
              </div>

              <div>
                <label className="label" htmlFor="ed-answer">Model Answer</label>
                <textarea
                  id="ed-answer"
                  className="textarea"
                  style={{ minHeight: 160 }}
                  value={editingQuestion.modelAnswer}
                  onChange={(e) => updateQuestionField({ modelAnswer: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2b: Academic Knowledge (ASK) */}
      {tab === 'knowledge' && draftPack && (
        <KnowledgeStudioTab draftPack={draftPack} onUpdateDraft={setDraftPack} />
      )}

      {/* Tab 3: Structured JSON Importer + Preview */}
      {tab === 'import' && (
        <div className="card stack-md">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              Import & Validate Structured Subject Pack (spyll.pack.v1)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--muted)' }}>
              Paste JSON generated from your external authoring workflow. Schema, ID uniqueness, referential integrity, and HTML sanitization are verified before loading.
            </p>
          </div>
          <textarea
            className="textarea"
            style={{ minHeight: 200, fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}
            placeholder='{"schemaVersion": "spyll.pack.v1", ...}'
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <div className="row-wrap">
            <button type="button" className="btn btn-secondary" onClick={handleValidateImport}>
              Validate & Preview
            </button>
            {importValidation?.valid && (
              <button type="button" className="btn btn-primary" onClick={handleCommitImportedDraft}>
                Load Validated Draft into Editor →
              </button>
            )}
          </div>
          {importValidation && (
            <div className={`notice-box ${importValidation.valid ? 'success' : 'warning'}`}>
              <div>
                <strong>{importValidation.valid ? 'Validation Passed!' : 'Validation Failed'}</strong>
                {importValidation.parsed && (
                  <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                    Preview: <strong>{importValidation.parsed.subject.code}</strong> —{' '}
                    {importValidation.parsed.subject.name} ({importValidation.parsed.modules.length} modules,{' '}
                    {importValidation.parsed.questions.length} questions,{' '}
                    {importValidation.parsed.flashcards.length} flashcards)
                  </div>
                )}
                {importValidation.errors.length > 0 && (
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {importValidation.errors.map((er, i) => (
                      <li key={i}>{er}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Timetable & Metadata Editor */}
      {tab === 'timetable' && draftPack && (
        <div className="card stack-md">
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            Subject Schedule & Campaign Metadata ({draftPack.subject.code})
          </h2>
          <div className="grid-2">
            <div>
              <label className="label" htmlFor="tt-name">Subject Name</label>
              <input
                id="tt-name"
                className="input"
                value={draftPack.subject.name}
                onChange={(e) =>
                  setDraftPack({ ...draftPack, subject: { ...draftPack.subject, name: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="tt-start">Exam Start ISO (Asia/Kolkata +05:30)</label>
              <input
                id="tt-start"
                className="input"
                value={draftPack.subject.examStartIso}
                onChange={(e) =>
                  setDraftPack({
                    ...draftPack,
                    subject: { ...draftPack.subject, examStartIso: e.target.value },
                  })
                }
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="tt-notice">Content & Verification Notice</label>
            <textarea
              id="tt-notice"
              className="textarea"
              style={{ minHeight: 80 }}
              value={draftPack.subject.contentNotice}
              onChange={(e) =>
                setDraftPack({
                  ...draftPack,
                  subject: { ...draftPack.subject, contentNotice: e.target.value },
                })
              }
            />
          </div>
        </div>
      )}

      {/* Tab 5: Version History & Rollback */}
      {tab === 'versions' && (
        <div className="card stack-md">
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            Published Content Version History & Rollback
          </h2>
          {versions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              Publish an edited subject pack to create immutable version snapshots you can roll back to anytime.
            </p>
          ) : (
            <div className="stack-sm">
              {versions.map((v) => (
                <div key={v.id} className="card card-compact row-between">
                  <div>
                    <div className="row-wrap" style={{ gap: 6 }}>
                      <span className="badge badge-cobalt">{v.pack.subject.code}</span>
                      <span className="badge badge-mint">v{v.packVersion}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {new Date(v.publishedAt).toLocaleString()} · by {v.authorEmail}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.88rem', marginTop: 4 }}>{v.changeNote}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleRollback(v)}
                  >
                    Roll Back to v{v.packVersion}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Tab 6: SPILL Student Support, Insights & Changelog */}
      {tab === 'spill' && (
        <SpillStudioTab
          session={session}
          onJumpToContentEditor={(subjId, qId) => {
            const target = activePacks[subjId];
            if (target) {
              setSelectedSubjectId(subjId);
              setDraftPack(structuredClone(target));
              setEditingQId(qId && target.questions.some((q) => q.id === qId) ? qId : target.questions[0]?.id ?? '');
              setTab('editor');
            }
          }}
        />
      )}
    </div>
  );
}
