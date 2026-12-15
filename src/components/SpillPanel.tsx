/**
 * Lazy-Loaded SPILL Panel ("Just spill it.")
 * Desktop: floating right-side drawer | Mobile: responsive bottom sheet
 *
 * NOT an AI chatbot — a direct, honest human feedback, doubt, and problem-discovery
 * channel connecting students with the SPYLL team (SPYLEAN).
 */
import { useEffect, useMemo, useState } from 'react';
import {useModalFocus} from '../lib/useModalFocus';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { searchDownloadedPacks } from '../lib/search';
import {
  ALLOWED_ATTACHMENT_MIMES,
  getCategoryDef,
  MAX_ATTACHMENTS_PER_SPILL,
  SPILL_CATEGORIES,
  SPILL_STATUS_LABELS,
  validateSpillAttachment,
  type QueuedSpillDraft,
  type SpillAttachmentMeta,
  type SpillCategory,
  type SpillChangelogEntry,
  type SpillRecord,
} from '../schema/spill';
import {
  buildSpillContextSnapshot,
  createClientSubmissionId,
  deleteQueuedSpill,
  getQueuedSpills,
  getSpillChangelog,
  getStudentSpillHistory,
  lookupSpillStatus,
  saveQueuedSpill,
  submitSpillToBackend,
} from '../lib/spillStore';
import { Icon } from './Icon';
import { SpillBubbleIcon } from './SpillLauncher';
import { AskWorkspace } from './AskWorkspace';
import {TopicRequest} from './TopicRequest';
import {LensCharacter} from './LensCompanion';
import {LensNotes} from './LensNotes';
import type { SpillPrefillRequest } from '../lib/askSpillBridge';

const DRAFT_STORAGE_KEY = 'spyll.spill.activeDraft';

export default function SpillPanel({
  prefill,
  visible = true,
  onClose,
  onQueueChanged,
}: {
  prefill?: SpillPrefillRequest | null;
  visible?: boolean;
  onClose: () => void;
  onQueueChanged: () => void;
}) {
  const { settings, activePacks, manifest, isOnline, storageError } = useApp();
  const { pathname, params, navigate } = useRouter();

  const [tab, setTab] = useState<'study' | 'compose' | 'status' | 'changelog'>(prefill?'compose':'study');
  const [clientSubmissionId, setClientSubmissionId] = useState<string>(() => createClientSubmissionId());
  const [category, setCategory] = useState<SpillCategory>('academic_doubt');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [contactInfo, setContactInfo] = useState('');
  const [projectBrief, setProjectBrief] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [overrideSubjectId, setOverrideSubjectId] = useState<string>('');
  const [overrideQuestionRef, setOverrideQuestionRef] = useState<string>('');
  const [attachments, setAttachments] = useState<SpillAttachmentMeta[]>([]);
  const [honeypot, setHoneypot] = useState('');
  const [showOptional, setShowOptional] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [deliveredRecord, setDeliveredRecord] = useState<SpillRecord | null>(null);
  const [undeliveredNotice, setUndeliveredNotice] = useState<string | null>(null);

  // Queue, History, Status Lookup & Changelog state
  const [queuedDrafts, setQueuedDrafts] = useState<QueuedSpillDraft[]>([]);
  const [history, setHistory] = useState<SpillRecord[]>([]);
  const [changelog, setChangelog] = useState<SpillChangelogEntry[]>([]);
  const [lookupRef, setLookupRef] = useState('');
  const [lookupToken, setLookupToken] = useState('');
  const [lookupResult, setLookupResult] = useState<
    Pick<SpillRecord, 'referenceCode' | 'category' | 'status' | 'createdAt' | 'updatedAt' | 'responses'> | null
  >(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Apply ASK -> SPILL prefill cleanly (student always reviews/edits before submitting)
  useEffect(() => {
    if (!prefill) return;
    setTab('compose');
    setDeliveredRecord(null);
    setUndeliveredNotice(null);
    setCategory(prefill.category);
    setMessage(prefill.message);
    if (prefill.subjectId) setOverrideSubjectId(prefill.subjectId);
    if (prefill.questionId) setOverrideQuestionRef(prefill.questionId);
    setIncludeContext(true);
  }, [prefill]);

  // Restore in-progress unsent draft from localStorage on open
  useEffect(() => {
    if (prefill) return;
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          clientSubmissionId?: string;
          category?: SpillCategory;
          message?: string;
          isAnonymous?: boolean;
          contactInfo?: string;
          projectBrief?: string;
        };
        if (parsed.clientSubmissionId) setClientSubmissionId(parsed.clientSubmissionId);
        if (parsed.category) setCategory(parsed.category);
        if (parsed.message) setMessage(parsed.message);
        if (typeof parsed.isAnonymous === 'boolean') setIsAnonymous(parsed.isAnonymous);
        if (parsed.contactInfo) setContactInfo(parsed.contactInfo);
        if (parsed.projectBrief) setProjectBrief(parsed.projectBrief);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Persist live compose draft automatically
  useEffect(() => {
    if (deliveredRecord) return;
    try {
      if (!message.trim() && !projectBrief.trim()) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } else {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            clientSubmissionId,
            category,
            message,
            isAnonymous,
            contactInfo,
            projectBrief,
          })
        );
      }
    } catch {
      // Ignore
    }
  }, [clientSubmissionId, category, message, isAnonymous, contactInfo, projectBrief, deliveredRecord]);

  const modalRef=useModalFocus(visible,onClose);

  const refreshLocalLists = async () => {
    const [q, h, ch] = await Promise.all([
      getQueuedSpills().catch(() => []),
      getStudentSpillHistory().catch(() => []),
      getSpillChangelog().catch(() => []),
    ]);
    setQueuedDrafts(q);
    setHistory(h);
    setChangelog(ch);
    onQueueChanged();
  };

  useEffect(() => {
    refreshLocalLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const autoContext = useMemo(() => {
    const base = buildSpillContextSnapshot({
      pathname,
      searchParams: params,
      displayMode: settings.mode,
      activePacks,
      lastErrorSummary: storageError ?? undefined,
    });
    if (overrideSubjectId) {
      base.subjectId = overrideSubjectId;
      const p = activePacks[overrideSubjectId];
      if (p) {
        base.subjectCode = p.subject.code;
        base.contentVersion = p.packVersion;
      }
    }
    if (overrideQuestionRef.trim()) {
      base.questionId = overrideQuestionRef.trim();
    }
    return base;
  }, [pathname, params, settings.mode, activePacks, storageError, overrideSubjectId, overrideQuestionRef]);

  const catDef = getCategoryDef(category);

  // Deterministic pre-submission resource suggestions from SPYLL's verified local content library
  const suggestedResources = useMemo(() => {
    if (!catDef.isAcademic || message.trim().length < 5) return [];
    const packs = Object.values(activePacks);
    if (packs.length === 0) return [];
    return searchDownloadedPacks(packs, message.trim(), {
      subjectId: autoContext.subjectId,
      limit: 3,
    });
  }, [catDef.isAcademic, message, activePacks, autoContext.subjectId]);

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrors([]);
    const next = [...attachments];

    for (const file of files) {
      if (next.length >= MAX_ATTACHMENTS_PER_SPILL) {
        setErrors([`Maximum ${MAX_ATTACHMENTS_PER_SPILL} attachments allowed per spill.`]);
        break;
      }
      const check = validateSpillAttachment({
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      if (!check.valid) {
        setErrors([check.error!]);
        continue;
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      next.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataBase64: base64,
      });
    }

    setAttachments(next);
    e.target.value = '';
  };

  const resetCompose = () => {
    setClientSubmissionId(createClientSubmissionId());
    setMessage('');
    setProjectBrief('');
    setAttachments([]);
    setDeliveredRecord(null);
    setUndeliveredNotice(null);
    setErrors([]);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setUndeliveredNotice(null);
    setSubmitting(true);

    try {
      const result = await submitSpillToBackend(
        {
          clientSubmissionId,
          category,
          message,
          isAnonymous,
          contactInfo: isAnonymous ? undefined : contactInfo,
          projectBrief: projectBrief.trim() || undefined,
          includeContext,
          context: includeContext ? autoContext : undefined,
          attachments,
          websiteHoneypot: honeypot,
        },
        { isOnline }
      );

      if (result.outcome === 'validation_error') {
        setErrors(result.errors);
      } else if (result.outcome === 'delivered') {
        setDeliveredRecord(result.record);
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {}
        await refreshLocalLists();
      } else if (result.outcome === 'queued_offline' || result.outcome === 'backend_unavailable') {
        setUndeliveredNotice(result.reason);
        setClientSubmissionId(createClientSubmissionId());
        setMessage('');
        setProjectBrief('');
        setAttachments([]);
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {}
        await refreshLocalLists();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraftOnly = async () => {
    setErrors([]);
    if (message.trim().length < 5) {
      setErrors(['Write at least 5 characters before saving a draft.']);
      return;
    }
    await saveQueuedSpill({
      clientSubmissionId,
      payload: {
        clientSubmissionId,
        category,
        message,
        isAnonymous,
        contactInfo: isAnonymous ? undefined : contactInfo,
        projectBrief: projectBrief.trim() || undefined,
        includeContext,
        context: includeContext ? autoContext : undefined,
        attachments,
      },
      savedAt: new Date().toISOString(),
      deliveryState: isOnline ? 'draft' : 'queued_offline',
      lastError: isOnline
        ? 'Saved locally as a draft — not yet sent.'
        : 'Saved locally while offline — not yet delivered.',
      retryCount: 0,
    });
    setUndeliveredNotice('Draft saved locally on this device. It has not been delivered yet.');
    setClientSubmissionId(createClientSubmissionId());
    setMessage('');
    setProjectBrief('');
    setAttachments([]);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}
    await refreshLocalLists();
  };

  const handleRetryQueued = async (draft: QueuedSpillDraft) => {
    setUndeliveredNotice(null);
    const res = await submitSpillToBackend(draft.payload, { isOnline });
    if (res.outcome === 'delivered') {
      setDeliveredRecord(res.record);
      setTab('compose');
    } else if (res.outcome === 'queued_offline' || res.outcome === 'backend_unavailable') {
      setUndeliveredNotice(res.reason);
    }
    await refreshLocalLists();
  };

  const handleCheckStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    const res = await lookupSpillStatus(lookupRef, lookupToken || undefined);
    if (res.ok) setLookupResult(res.record);
    else setLookupError(res.error);
  };


  return (
    <div
      className="spill-backdrop lens-dock-backdrop"
      hidden={!visible}
      aria-hidden={!visible}
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="spyll. study help and feedback panel"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="spill-panel lens-dock-panel">
        {/* Header */}
        <div className="spill-header">
          <div className="row" style={{ alignItems: 'center', gap: 12 }}>
            <LensCharacter size={48}/>
            <div>
              <div className="row" style={{ gap: 6 }}>
                <span className="badge badge-pink" style={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                  <SpillBubbleIcon size={13} /> spyll.
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 650 }}>
                  Your independent study companion
                </span>
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: '1.3rem', fontWeight: 850, letterSpacing: '-0.02em' }}>
                Spyll it to Lens.
              </h2>
            </div>
          </div>

          <button type="button" className="btn-icon" aria-label="Close spyll. panel" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Navigation Tabs inside SPILL */}
        <div style={{ padding: '10px 20px 0', borderBottom: '1px solid var(--border)' }}>
          <div className="tabs" style={{ borderBottom: 'none', paddingBottom: 10 }}>
            <button type="button" className={`tab-btn${tab === 'study'?' active':''}`} onClick={()=>setTab('study')}>Ask Lens</button>
            <button
              type="button"
              className={`tab-btn${tab !== 'study' ? ' active' : ''}`}
              onClick={() => setTab('compose')}
            >
              Send feedback
            </button>
          </div>
          {tab!=='study'&&<div className="row-wrap" aria-label="Feedback tools" style={{paddingBottom:10}}>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'status' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('status')}
            >
              Drafts & Status{queuedDrafts.length > 0 ? ` (${queuedDrafts.length})` : ''}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'changelog' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('changelog')}
            >
              You spilled. We built.
            </button>
          </div>}
        </div>

        {/* Body */}
        <div className="spill-body">
          <div hidden={tab!=='study'} className="lens-dock-study stack-md"><div className="lens-dock-intro"><LensCharacter size={142}/><div><span className="signature-eyebrow">SPYLL. / LENS</span><h3>Empty your brain. Find your focus.</h3><p>Ask your syllabus or spill your own notes. I’ll find the relevant material without inventing facts.</p></div></div><AskWorkspace compact quickAssistant visible={visible&&tab==='study'} initialContext={{subjectId:autoContext.subjectId,moduleNumber:autoContext.moduleNumber}} onNavigateAway={onClose} onFeedback={(question,cat)=>{setCategory(cat);setMessage(question);setDeliveredRecord(null);setUndeliveredNotice(null);setTab('compose')}}/><LensNotes/><details className="card card-compact"><summary>Request missing course material</summary><TopicRequest key={autoContext.subjectId??'all'} compact subjectId={autoContext.subjectId} moduleNumber={autoContext.moduleNumber}/></details></div>
          {tab === 'compose' && (
            <>
              {deliveredRecord ? (
                /* Verified Backend Confirmation */
                <div className="card card-tint-mint stack-md">
                  <div className="row">
                    <Icon name="check-circle" size={22} />
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 850 }}>
                      Spilled. We&rsquo;re listening.
                    </h3>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.94rem' }}>
                    Your message has reached the SPYLL team. We&rsquo;ll use it to improve the
                    platform and explore possible solutions.
                  </p>
                  <div className="card card-compact stack-sm" style={{ gap: 4 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700 }}>
                      YOUR SUBMISSION REFERENCE
                    </div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 850, fontFamily: 'var(--font-mono)' }}>
                      {deliveredRecord.referenceCode}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      Status: <strong>{SPILL_STATUS_LABELS[deliveredRecord.status]}</strong> · Saved on this device so you can check status anonymously anytime.
                    </div>
                  </div>
                  <div className="row-wrap">
                    <button type="button" className="btn btn-primary btn-sm" onClick={resetCompose}>
                      Spill something else
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setTab('status')}
                    >
                      View Status Tracker
                    </button>
                  </div>
                </div>
              ) : (
                <form className="stack-md" onSubmit={handleSubmit}>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
                    Send a message to the team about a missing answer, bug, idea or concern.{' '}
                    <span style={{ fontSize: '0.82rem' }}>
                      (Need an instant syllabus answer? Use{' '}
                      <Link
                        to="/ask"
                        onClick={onClose}
                        style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'underline' }}
                      >
                        ASK
                      </Link>
                      . Feedback is separate from study help and is delivered only when the server confirms receipt.)
                    </span>
                  </p>

                  {!isOnline && (
                    <div className="notice-box warning" role="status">
                      <div>
                        <strong>You&rsquo;re offline.</strong> You can still write your spill — it will be saved locally as an undelivered draft and queued for delivery once you&rsquo;re back online.
                      </div>
                    </div>
                  )}

                  {undeliveredNotice && (
                    <div className="notice-box warning" role="status">
                      <div className="stack-sm" style={{ gap: 6 }}>
                        <div>
                          <strong>Saved locally (not yet delivered):</strong> {undeliveredNotice}
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ width: 'fit-content' }}
                          onClick={() => setTab('status')}
                        >
                          Manage Queued Drafts ({queuedDrafts.length})
                        </button>
                      </div>
                    </div>
                  )}

                  {errors.length > 0 && (
                    <div className="notice-box warning" role="alert">
                      <div>{errors.join(' ')}</div>
                    </div>
                  )}

                  {/* Category Selector */}
                  <div>
                    <div className="label">What&rsquo;s on your mind?</div>
                    <div className="spill-cat-grid" role="group" aria-label="SPILL categories">
                      {SPILL_CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`spill-cat-chip${category === c.id ? ' active' : ''}`}
                          aria-pressed={category === c.id}
                          onClick={() => setCategory(c.id)}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 6 }}>
                      Routed directly to: <strong>{catDef.queueLabel}</strong> (reviewed by real people, not an AI bot)
                    </div>
                  </div>

                  {/* Honeypot anti-spam field */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="spill-hp">Leave empty</label>
                    <input
                      id="spill-hp"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {/* Main Message */}
                  <div>
                    <label className="label" htmlFor="spill-message">
                      Your message
                    </label>
                    <textarea
                      id="spill-message"
                      className="textarea"
                      style={{ minHeight: 132 }}
                      placeholder="Don't overthink it. Just spill..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      maxLength={5000}
                      required
                    />
                    <div className="row-between" style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 4 }}>
                      <span>Draft auto-saves on this device</span>
                      <span>{message.length}/5000</span>
                    </div>
                  </div>

                  {/* Deterministic Pre-Submission Resource Suggestions (clearly labeled non-human) */}
                  {suggestedResources.length > 0 && (
                    <div className="card card-compact card-tint-blue stack-sm">
                      <div style={{ fontSize: '0.78rem', fontWeight: 750 }}>
                        Related verified notes already in spyll. (automated library match — not a human reply)
                      </div>
                      {suggestedResources.map((hit) => (
                        <button
                          key={hit.id}
                          type="button"
                          className="card card-compact"
                          style={{ textAlign: 'left', padding: '8px 10px' }}
                          onClick={() => {
                            onClose();
                            navigate(hit.route);
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                            {hit.subjectCode} · {hit.title}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{hit.snippet}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Project / Hackathon Brief when relevant */}
                  {catDef.isOpportunity && (
                    <div>
                      <label className="label" htmlFor="spill-project">
                        Optional project / hackathon context (stack, deadline, or problem statement)
                      </label>
                      <textarea
                        id="spill-project"
                        className="textarea"
                        style={{ minHeight: 74 }}
                        placeholder="e.g. Final-year mini project idea, hackathon theme, or tech stack..."
                        value={projectBrief}
                        onChange={(e) => setProjectBrief(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Context Transparency Box */}
                  <div className="card card-compact stack-sm" style={{ gap: 6 }}>
                    <label className="row" style={{ fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={includeContext}
                        onChange={(e) => setIncludeContext(e.target.checked)}
                      />
                      <span>Attach helpful page context (no private answers or history)</span>
                    </label>
                    {includeContext && (
                      <div className="row-wrap" style={{ gap: 6 }}>
                        <span className="badge badge-outline">Page: {autoContext.currentPath}</span>
                        <span className="badge badge-outline">Mode: {autoContext.displayMode}</span>
                        <span className="badge badge-outline">Device: {autoContext.deviceCategory}</span>
                        {autoContext.subjectCode && (
                          <span className="badge badge-cobalt">{autoContext.subjectCode}</span>
                        )}
                        {autoContext.moduleNumber && (
                          <span className="badge">M{autoContext.moduleNumber}</span>
                        )}
                        {autoContext.questionId && (
                          <span className="badge badge-pink">Q: {autoContext.questionId}</span>
                        )}
                        {autoContext.contentVersion && (
                          <span className="badge badge-outline">Pack v{autoContext.contentVersion}</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Optional Attachments, Academic Refs & Contact */}
                  <div>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setShowOptional((v) => !v)}
                    >
                      {showOptional ? 'Hide optional details' : 'Add screenshot, subject ref, or follow-up contact'}
                    </button>
                  </div>

                  {showOptional && (
                    <div className="card card-compact stack-sm">
                      <div className="grid-2">
                        <div>
                          <label className="label" htmlFor="spill-subj">Subject (optional)</label>
                          <select
                            id="spill-subj"
                            className="select"
                            value={overrideSubjectId || autoContext.subjectId || ''}
                            onChange={(e) => setOverrideSubjectId(e.target.value)}
                          >
                            <option value="">Auto / General</option>
                            {(manifest?.subjects ?? []).map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.code} · {s.shortCode}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="label" htmlFor="spill-qref">Question ID (optional)</label>
                          <input
                            id="spill-qref"
                            className="input"
                            placeholder="e.g. RM-M1-A1"
                            value={overrideQuestionRef}
                            onChange={(e) => setOverrideQuestionRef(e.target.value)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="label">Attachments (max {MAX_ATTACHMENTS_PER_SPILL}, 2 MB each — PNG, JPG, WebP, PDF, TXT)</label>
                        <input
                          type="file"
                          accept={[...ALLOWED_ATTACHMENT_MIMES].join(',')}
                          onChange={handleAttachmentChange}
                          style={{ fontSize: '0.84rem' }}
                        />
                        {attachments.length > 0 && (
                          <div className="row-wrap" style={{ marginTop: 6 }}>
                            {attachments.map((att) => (
                              <span key={att.id} className="badge badge-outline">
                                {att.name} ({Math.round(att.sizeBytes / 1024)} KB)
                                <button
                                  type="button"
                                  aria-label={`Remove ${att.name}`}
                                  style={{ border: 'none', background: 'none', padding: 0, marginLeft: 4 }}
                                  onClick={() =>
                                    setAttachments((prev) => prev.filter((x) => x.id !== att.id))
                                  }
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <label className="row" style={{ fontSize: '0.86rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={isAnonymous}
                          onChange={(e) => setIsAnonymous(e.target.checked)}
                        />
                        <span>Submit anonymously (recommended — no contact info needed)</span>
                      </label>

                      {!isAnonymous && (
                        <div>
                          <label className="label" htmlFor="spill-contact">
                            Email or handle for personal follow-up (optional)
                          </label>
                          <input
                            id="spill-contact"
                            className="input"
                            placeholder="name@college.edu or @handle"
                            value={contactInfo}
                            onChange={(e) => setContactInfo(e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Privacy Notice */}
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                    <strong>Privacy:</strong> Submissions go directly to the SPYLL team (SPYLEAN). Nothing is ever published publicly by default. No account required.
                  </div>

                  {/* Primary Submit CTA */}
                  <div className="row-wrap">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ flex: '1 1 180px' }}
                      disabled={submitting}
                    >
                      <SpillBubbleIcon size={17} />
                      <span>
                        {submitting
                          ? 'Sending...'
                          : isOnline
                          ? 'Spill it.'
                          : 'Queue for delivery when online'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleSaveDraftOnly}
                    >
                      Save draft
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* TAB 2: OFFLINE DRAFTS & ANONYMOUS STATUS LOOKUP */}
          {tab === 'status' && (
            <div className="stack-md">
              {/* Anonymous Reference Lookup */}
              <form className="card card-compact stack-sm" onSubmit={handleCheckStatus}>
                <strong style={{ fontSize: '0.94rem' }}>Check Submission Status</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                  Enter your reference code (e.g. <code>SPL-2026-XXXXXX</code>) to check progress anonymously.
                </div>
                <div className="row">
                  <input
                    className="input"
                    placeholder="SPL-2026-XXXXXX"
                    aria-label="Submission reference code"
                    value={lookupRef}
                    onChange={(e) => setLookupRef(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Check
                  </button>
                </div>
                {lookupError && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--danger)' }}>{lookupError}</div>
                )}
                {lookupResult && (
                  <div className="card card-compact card-tint-blue stack-sm">
                    <div className="row-between">
                      <code>{lookupResult.referenceCode}</code>
                      <span className="badge badge-cobalt">
                        {SPILL_STATUS_LABELS[lookupResult.status]}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      Category: {getCategoryDef(lookupResult.category).label}
                    </div>
                    {lookupResult.responses.length > 0 ? (
                      <div className="stack-sm">
                        {lookupResult.responses.map((r) => (
                          <div key={r.id} className="card card-compact">
                            <div style={{ fontSize: '0.76rem', fontWeight: 700 }}>{r.authorLabel}</div>
                            <div style={{ fontSize: '0.86rem', marginTop: 4 }}>{r.body}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                        No human reply posted yet — check back later.
                      </div>
                    )}
                  </div>
                )}
              </form>

              {/* Queued / Unsent Offline Drafts */}
              <div className="stack-sm">
                <strong style={{ fontSize: '0.94rem' }}>
                  Unsent Local Drafts & Queue ({queuedDrafts.length})
                </strong>
                {queuedDrafts.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>
                    No unsent drafts on this device.
                  </p>
                ) : (
                  queuedDrafts.map((d) => (
                    <div key={d.clientSubmissionId} className="card card-compact stack-sm">
                      <div className="row-between">
                        <span className="badge badge-yellow">
                          {d.deliveryState === 'backend_unavailable'
                            ? 'Backend unavailable (local only)'
                            : 'Queued · Not delivered yet'}
                        </span>
                        <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                          {getCategoryDef(d.payload.category).label}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.88rem' }}>{d.payload.message.slice(0, 180)}</div>
                      {d.lastError && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{d.lastError}</div>
                      )}
                      <div className="row-wrap">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={!isOnline}
                          onClick={() => handleRetryQueued(d)}
                        >
                          Retry Delivery
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={async () => {
                            await deleteQueuedSpill(d.clientSubmissionId);
                            await refreshLocalLists();
                          }}
                        >
                          Discard Draft
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Delivered References on this Device */}
              {history.length > 0 && (
                <div className="stack-sm">
                  <strong style={{ fontSize: '0.94rem' }}>
                    Submitted from This Device ({history.length})
                  </strong>
                  {history.map((h) => (
                    <button
                      key={h.referenceCode}
                      type="button"
                      className="card card-compact"
                      style={{ textAlign: 'left' }}
                      onClick={() => {
                        setLookupRef(h.referenceCode);
                        setLookupToken(h.statusToken || '');
                        lookupSpillStatus(h.referenceCode, h.statusToken).then((res) => {
                          if (res.ok) setLookupResult(res.record);
                        });
                      }}
                    >
                      <div className="row-between">
                        <code>{h.referenceCode}</code>
                        <span className="badge badge-mint">{SPILL_STATUS_LABELS[h.status]}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', marginTop: 4 }}>
                        {h.message.slice(0, 110)}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: YOU SPILLED. WE BUILT. */}
          {tab === 'changelog' && (
            <div className="stack-md">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 850 }}>
                  You spilled. We built.
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--muted)' }}>
                  Anonymized, administrator-approved improvements inspired directly by student submissions.
                </p>
              </div>
              {changelog.map((item) => (
                <div key={item.id} className="card card-compact stack-sm" style={{ gap: 6 }}>
                  <div className="row-between">
                    <span className="badge badge-pink">{getCategoryDef(item.category).label}</span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                      {new Date(item.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.96rem' }}>{item.title}</strong>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>{item.summary}</p>
                </div>
              ))}
              <Link
                to="/updates"
                className="btn btn-sm btn-secondary"
                onClick={onClose}
                style={{ width: 'fit-content' }}
              >
                Open full updates page →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
