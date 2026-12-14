/**
 * spyll. studio — SPILL Inbox, Triage, Conversion Workflows, Insights & "You spilled. We built." Publisher
 * Lives inside the lazy-loaded /studio chunk — zero student startup bundle cost.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  computeSpillInsights,
  getCategoryDef,
  routeSpillCategory,
  SPILL_CATEGORIES,
  SPILL_CONVERSION_LABELS,
  SPILL_STATUS_LABELS,
  type SpillCategory,
  type SpillChangelogEntry,
  type SpillConversionType,
  type SpillPriority,
  type SpillQueue,
  type SpillRecord,
  type SpillStatus,
} from '../schema/spill';
import {
  createLocalSandboxSpill,
  getQueuedSpills,
  getSpillChangelog,
  getStudioSandboxSpills,
  saveSpillChangelogEntry,
  saveStudioSandboxSpill,
} from '../lib/spillStore';
import { Icon } from '../components/Icon';
import {parseReview} from '../lib/studentReview';
import {parseTopicRequest} from '../lib/topicRequest';

interface StudioSessionRef {
  email: string;
  accessToken: string;
  mode: 'supabase' | 'local_sandbox';
}

const QUEUE_TABS: Array<{ id: SpillQueue | 'all'; label: string }> = [
  { id: 'all', label: 'Unified Inbox' },
  { id: 'academic_support', label: 'Academic Support' },
  { id: 'content_verification', label: 'Content Verification' },
  { id: 'development_issues', label: 'Bug Reports' },
  { id: 'product_roadmap', label: 'Feature & Product' },
  { id: 'future_opportunities', label: 'Projects & Hackathons' },
  { id: 'general_feedback', label: 'General' },
];

export default function SpillStudioTab({
  session,
  onJumpToContentEditor,
}: {
  session: StudioSessionRef;
  onJumpToContentEditor?: (subjectId: string, questionId?: string) => void;
}) {
  const [records, setRecords] = useState<SpillRecord[]>([]);
  const [changelog, setChangelog] = useState<SpillChangelogEntry[]>([]);
  const [queueFilter, setQueueFilter] = useState<SpillQueue | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<SpillStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [subView, setSubView] = useState<'inbox' | 'insights' | 'changelog' | 'reviews' | 'topics'>('inbox');

  // Detail editors
  const [noteInput, setNoteInput] = useState('');
  const [replyInput, setReplyInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [dupInput, setDupInput] = useState('');
  const [conversionType, setConversionType] = useState<SpillConversionType>('academic_correction');
  const [conversionNote, setConversionNote] = useState('');

  // Changelog composer
  const [chgTitle, setChgTitle] = useState('');
  const [chgSummary, setChgSummary] = useState('');
  const [chgCategory, setChgCategory] = useState<SpillCategory>('feature_request');

  const [toast, setToast] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadInbox = async () => {
    setErrMsg(null);
    if (session.mode === 'supabase') {
      try {
        const res = await fetch('/api/studio/spills', {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        if (!res.ok) throw new Error(`Failed loading live SPILL inbox (HTTP ${res.status})`);
        const data = (await res.json()) as { records: SpillRecord[] };
        setRecords(data.records || []);
      } catch (err) {
        setErrMsg(err instanceof Error ? err.message : 'Unable to fetch live SPILL inbox.');
      }
    } else {
      const local = await getStudioSandboxSpills().catch(() => []);
      setRecords(local);
    }
    const ch = await getSpillChangelog().catch(() => []);
    setChangelog(ch);
  };

  useEffect(() => {
    loadInbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.mode]);

  const reviews=useMemo(()=>records.filter(r=>r.category==='website_feedback').flatMap(r=>{const review=parseReview(r.message);return review?[{record:r,...review}]:[]}),[records]);
  const topicRequests=useMemo(()=>records.filter(r=>r.category==='missing_material').flatMap(r=>{const req=parseTopicRequest(r.message);return req?[{record:r,...req}]:[]}),[records]);
  const insights = useMemo(() => computeSpillInsights(records), [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (queueFilter !== 'all' && r.queue !== queueFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const needle = search.trim().toLowerCase();
        const hay = `${r.referenceCode} ${r.message} ${r.tags.join(' ')} ${r.context?.subjectCode ?? ''} ${r.context?.questionId ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [records, queueFilter, statusFilter, search]);

  const selected = records.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const persistUpdate = async (
    updated: SpillRecord,
    actionLabel: string,
    extra?: { newResponse?: string; newAdminNote?: string }
  ) => {
    setErrMsg(null);
    setToast(null);
    if (session.mode === 'supabase') {
      const res = await fetch('/api/studio/spills', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ record: updated, actionLabel, ...extra }),
      });
      if (!res.ok) {
        setErrMsg('Failed to update SPILL submission on server.');
        return;
      }
    } else {
      await saveStudioSandboxSpill(updated);
    }
    setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setToast(`${updated.referenceCode}: ${actionLabel}`);
  };

  const handleImportLocalDraftsToSandbox = async () => {
    const drafts = await getQueuedSpills();
    if (drafts.length === 0) {
      setToast('No queued local student drafts found on this browser.');
      return;
    }
    let imported = 0;
    const existingClientIds = new Set(records.map((r) => r.clientSubmissionId));
    for (const d of drafts) {
      if (existingClientIds.has(d.clientSubmissionId)) continue;
      await createLocalSandboxSpill(d.payload);
      imported++;
    }
    await loadInbox();
    setToast(
      imported > 0
        ? `Imported ${imported} local queued draft${imported > 1 ? 's' : ''} into Studio Local Sandbox for triage testing.`
        : 'All queued drafts on this browser are already in the Local Sandbox inbox.'
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spyll-spill-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePublishChangelog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chgTitle.trim() || !chgSummary.trim()) return;
    const entry: SpillChangelogEntry = {
      id: `chg-${Date.now().toString(36)}`,
      title: chgTitle.trim(),
      summary: chgSummary.trim(),
      category: chgCategory,
      publishedAt: new Date().toISOString(),
      relatedCount: 1,
      approved: true,
    };
    if (session.mode === 'supabase') {
      await fetch('/api/studio/spills', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'publish_changelog', entry }),
      });
    }
    await saveSpillChangelogEntry(entry);
    setChangelog(await getSpillChangelog());
    setChgTitle('');
    setChgSummary('');
    setToast('Published anonymized update to "You spilled. We built."');
  };

  return (
    <div className="stack-md">
      {/* Sub-navigation & Export */}
      <div className="row-between">
        <div className="row-wrap">
          <button
            type="button"
            className={`btn btn-sm ${subView === 'inbox' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubView('inbox')}
          >
            Inbox & Queues ({records.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${subView === 'insights' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubView('insights')}
          >
            SPILL Insights
          </button>
          <button type="button" className={`btn btn-sm ${subView==='reviews'?'btn-primary':'btn-secondary'}`} onClick={()=>setSubView('reviews')}>Student Reviews ({reviews.length})</button>
          <button type="button" className={`btn btn-sm ${subView==='topics'?'btn-primary':'btn-secondary'}`} onClick={()=>setSubView('topics')}>Topic Requests ({topicRequests.length})</button>
          <button
            type="button"
            className={`btn btn-sm ${subView === 'changelog' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSubView('changelog')}
          >
            You spilled. We built. ({changelog.length})
          </button>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-sm btn-secondary" onClick={()=>void loadInbox()}>Refresh inbox</button>
          {session.mode === 'local_sandbox' && (
            <button
              type="button"
              className="btn btn-sm btn-soft"
              onClick={handleImportLocalDraftsToSandbox}
            >
              Pull Local Queued Drafts
            </button>
          )}
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleExportJson}>
            Export JSON
          </button>
        </div>
      </div>

      {toast && <div className="notice-box success">{toast}</div>}
      {errMsg && <div className="notice-box warning">{errMsg}</div>}

      {/* SUBVIEW 1: UNIFIED INBOX & TRIAGE */}
      {subView === 'inbox' && (
        <div className="stack-md">
          <div className="row-wrap">
            {QUEUE_TABS.map((qt) => (
              <button
                key={qt.id}
                type="button"
                className={`btn btn-sm ${queueFilter === qt.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setQueueFilter(qt.id)}
              >
                {qt.label}
                {qt.id !== 'all' ? ` (${insights.byQueue[qt.id]})` : ` (${records.length})`}
              </button>
            ))}
          </div>

          <div className="grid-3">
            <input
              type="search"
              className="input"
              placeholder="Search ref code, message, tag, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as SpillStatus | 'all')}
            >
              <option value="all">All statuses</option>
              {(Object.keys(SPILL_STATUS_LABELS) as SpillStatus[]).map((st) => (
                <option key={st} value={st}>
                  {SPILL_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.84rem', color: 'var(--muted)' }}>
              Showing {filtered.length} of {records.length} submissions
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="card stack-sm">
              <strong>No SPILL submissions in this queue yet.</strong>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--muted)' }}>
                {session.mode === 'local_sandbox'
                  ? 'Submit a draft using the floating "Spill." button on any student screen, then click "Pull Local Queued Drafts" above to test Studio triage locally.'
                  : 'Real student submissions will appear here automatically as students use SPILL.'}
              </p>
            </div>
          ) : (
            <div className="grid-2" style={{ alignItems: 'start' }}>
              {/* Left list */}
              <div className="stack-sm">
                {filtered.map((rec) => {
                  const isSel = selected?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      className={`card card-compact stack-sm${isSel ? ' card-tint-blue' : ''}`}
                      style={{
                        textAlign: 'left',
                        borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                        borderWidth: isSel ? 2 : 1,
                      }}
                      onClick={() => setSelectedId(rec.id)}
                    >
                      <div className="row-between">
                        <code>{rec.referenceCode}</code>
                        <div className="row" style={{ gap: 4 }}>
                          <span className="badge badge-cobalt">{SPILL_STATUS_LABELS[rec.status]}</span>
                          <span className="badge badge-outline">{rec.priority}</span>
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {getCategoryDef(rec.category).label}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        {rec.message.slice(0, 120)}
                        {rec.message.length > 120 ? '…' : ''}
                      </div>
                      <div className="row-wrap" style={{ gap: 4 }}>
                        {rec.context?.subjectCode && (
                          <span className="badge">{rec.context.subjectCode}</span>
                        )}
                        {rec.conversionType && (
                          <span className="badge badge-mint">
                            → {SPILL_CONVERSION_LABELS[rec.conversionType]}
                          </span>
                        )}
                        {rec.duplicateOf && (
                          <span className="badge badge-yellow">Dup of {rec.duplicateOf}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Detail & Triage Workspace */}
              {selected && (
                <div className="card stack-md">
                  <div className="row-between">
                    <div>
                      <code style={{ fontWeight: 800, fontSize: '1rem' }}>{selected.referenceCode}</code>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {new Date(selected.createdAt).toLocaleString()} ·{' '}
                        {selected.isAnonymous ? 'Anonymous' : selected.contactInfo || 'Contact omitted'}
                      </div>
                    </div>
                    <span className="badge badge-pink">{selected.ecosystem}</span>
                  </div>

                  <pre className="answer-block" style={{ background: 'var(--surface-alt)', padding: 12, borderRadius: 10 }}>
                    {selected.message}
                  </pre>

                  {selected.projectBrief && (
                    <div className="card card-compact card-tint-lavender">
                      <strong style={{ fontSize: '0.8rem' }}>Project / Hackathon Brief:</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>{selected.projectBrief}</p>
                    </div>
                  )}

                  {selected.context && (
                    <div className="stack-sm" style={{ gap: 4 }}>
                      <strong style={{ fontSize: '0.82rem' }}>Attached Context:</strong>
                      <div className="row-wrap" style={{ gap: 6 }}>
                        <span className="badge badge-outline">Path: {selected.context.currentPath}</span>
                        <span className="badge badge-outline">Mode: {selected.context.displayMode}</span>
                        <span className="badge badge-outline">Device: {selected.context.deviceCategory}</span>
                        {selected.context.subjectCode && (
                          <span className="badge badge-cobalt">{selected.context.subjectCode}</span>
                        )}
                        {selected.context.questionId && (
                          <span className="badge badge-pink">Q: {selected.context.questionId}</span>
                        )}
                        {selected.context.contentVersion && (
                          <span className="badge badge-outline">v{selected.context.contentVersion}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Status, Priority, Category Controls */}
                  <div className="grid-3">
                    <div>
                      <label className="label" htmlFor="st-status">Status</label>
                      <select
                        id="st-status"
                        className="select"
                        value={selected.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as SpillStatus;
                          persistUpdate(
                            {
                              ...selected,
                              status: nextStatus,
                              updatedAt: new Date().toISOString(),
                              statusHistory: [
                                ...selected.statusHistory,
                                {
                                  status: nextStatus,
                                  changedBy: session.email,
                                  changedAt: new Date().toISOString(),
                                },
                              ],
                            },
                            `Status set to ${SPILL_STATUS_LABELS[nextStatus]}`
                          );
                        }}
                      >
                        {(Object.keys(SPILL_STATUS_LABELS) as SpillStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {SPILL_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="label" htmlFor="st-prio">Priority</label>
                      <select
                        id="st-prio"
                        className="select"
                        value={selected.priority}
                        onChange={(e) =>
                          persistUpdate(
                            {
                              ...selected,
                              priority: e.target.value as SpillPriority,
                              updatedAt: new Date().toISOString(),
                            },
                            `Priority set to ${e.target.value}`
                          )
                        }
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>

                    <div>
                      <label className="label" htmlFor="st-cat">Re-categorize</label>
                      <select
                        id="st-cat"
                        className="select"
                        value={selected.category}
                        onChange={(e) => {
                          const nextCat = e.target.value as SpillCategory;
                          const routed = routeSpillCategory(nextCat);
                          persistUpdate(
                            {
                              ...selected,
                              category: nextCat,
                              queue: routed.queue,
                              ecosystem: routed.ecosystem,
                              updatedAt: new Date().toISOString(),
                            },
                            `Re-routed to ${getCategoryDef(nextCat).queueLabel}`
                          );
                        }}
                      >
                        {SPILL_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Tags & Duplicate Grouping */}
                  <div className="grid-2">
                    <div className="row">
                      <input
                        className="input"
                        placeholder="Add tag (e.g. rm-ia2)"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          if (!tagInput.trim()) return;
                          const nextTags = [...new Set([...selected.tags, tagInput.trim().toLowerCase()])];
                          setTagInput('');
                          persistUpdate({ ...selected, tags: nextTags }, `Added tag "${tagInput.trim()}"`);
                        }}
                      >
                        Tag
                      </button>
                    </div>
                    <div className="row">
                      <input
                        className="input"
                        placeholder="Group duplicate ref (SPL-...)"
                        value={dupInput}
                        onChange={(e) => setDupInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          if (!dupInput.trim()) return;
                          persistUpdate(
                            { ...selected, duplicateOf: dupInput.trim().toUpperCase() },
                            `Grouped as duplicate of ${dupInput.trim().toUpperCase()}`
                          );
                          setDupInput('');
                        }}
                      >
                        Group
                      </button>
                    </div>
                  </div>

                  {/* Convert Submission Into Actionable Work */}
                  <div className="card card-compact stack-sm">
                    <strong style={{ fontSize: '0.86rem' }}>Convert Submission Into Action</strong>
                    <div className="row-wrap">
                      <select
                        className="select"
                        style={{ flex: '1 1 200px' }}
                        value={conversionType}
                        onChange={(e) => setConversionType(e.target.value as SpillConversionType)}
                      >
                        {(Object.keys(SPILL_CONVERSION_LABELS) as SpillConversionType[]).map((ct) => (
                          <option key={ct} value={ct}>
                            {SPILL_CONVERSION_LABELS[ct]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          persistUpdate(
                            {
                              ...selected,
                              conversionType,
                              conversionNote: conversionNote.trim() || SPILL_CONVERSION_LABELS[conversionType],
                              status: selected.status === 'received' ? 'planned' : selected.status,
                              updatedAt: new Date().toISOString(),
                            },
                            `Converted to ${SPILL_CONVERSION_LABELS[conversionType]}`
                          );
                          setConversionNote('');
                        }}
                      >
                        Convert
                      </button>
                      {selected.context?.subjectId && onJumpToContentEditor && (
                        <button
                          type="button"
                          className="btn btn-sm btn-soft"
                          onClick={() =>
                            onJumpToContentEditor(selected.context!.subjectId!, selected.context!.questionId)
                          }
                        >
                          Open in Content Editor →
                        </button>
                      )}
                    </div>
                    <input
                      className="input"
                      placeholder="Optional task / roadmap note..."
                      value={conversionNote}
                      onChange={(e) => setConversionNote(e.target.value)}
                    />
                  </div>

                  {/* Post Public Response (Visible via Anonymous Reference Check) */}
                  <div className="stack-sm">
                    <label className="label" htmlFor="st-reply">
                      Human Response to Student (visible via reference lookup)
                    </label>
                    <div className="row">
                      <input
                        id="st-reply"
                        className="input"
                        placeholder="Write a real human reply from the SPYLL team..."
                        value={replyInput}
                        onChange={(e) => setReplyInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          if (!replyInput.trim()) return;
                          const resp = {
                            id: `resp-${Date.now()}`,
                            authorLabel: 'SPYLL Team',
                            body: replyInput.trim(),
                            createdAt: new Date().toISOString(),
                          };
                          setReplyInput('');
                          persistUpdate(
                            { ...selected, responses: [...selected.responses, resp] },
                            'Posted human response',
                            { newResponse: resp.body }
                          );
                        }}
                      >
                        Send Reply
                      </button>
                    </div>
                  </div>

                  {/* Internal Admin Notes */}
                  <div className="stack-sm">
                    <label className="label" htmlFor="st-note">
                      Internal Administrator Note (private)
                    </label>
                    <div className="row">
                      <input
                        id="st-note"
                        className="input"
                        placeholder="Internal triage note..."
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          if (!noteInput.trim()) return;
                          const note = {
                            id: `note-${Date.now()}`,
                            authorEmail: session.email,
                            body: noteInput.trim(),
                            createdAt: new Date().toISOString(),
                          };
                          setNoteInput('');
                          persistUpdate(
                            { ...selected, internalNotes: [...selected.internalNotes, note] },
                            'Added internal note',
                            { newAdminNote: note.body }
                          );
                        }}
                      >
                        Add Note
                      </button>
                    </div>
                    {selected.internalNotes.map((n) => (
                      <div key={n.id} style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        <strong>{n.authorEmail}:</strong> {n.body}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subView==='reviews'&&<section className="stack-md"><div className="grid-2"><div className="card stack-sm"><span className="label">Average rating (loaded inbox)</span><strong style={{fontSize:'2rem'}}>{reviews.length?(reviews.reduce((n,r)=>n+r.stars,0)/reviews.length).toFixed(1)+' / 5':'No reviews yet'}</strong><span>{reviews.length} submitted reviews</span></div><div className="card stack-sm">{[5,4,3,2,1].map(n=><div key={n} className="row-between"><span>{n} stars</span><strong>{reviews.filter(r=>r.stars===n).length}</strong></div>)}</div></div><p className="page-subtitle">Based on the currently loaded inbox (up to 200 recent submissions). No invented reviews.</p>{reviews.map(r=><article key={r.record.id} className="card stack-sm"><div className="row-between"><strong>{r.stars}/5 stars</strong><span className="badge badge-outline">{new Date(r.record.createdAt).toLocaleDateString()}</span></div><p style={{whiteSpace:'pre-wrap',margin:0}}>{r.comment}</p><button className="btn btn-secondary btn-sm" onClick={()=>{setSelectedId(r.record.id);setQueueFilter('all');setStatusFilter('all');setSearch('');setSubView('inbox')}}>Open in inbox</button></article>)}</section>}
      {subView==='topics'&&<section className="stack-md"><h2>Requested topics</h2><p className="page-subtitle">Actual student requests from the loaded inbox. Review the most useful additions before publishing.</p>{topicRequests.length===0&&<p className="notice-box info">No topic requests received yet.</p>}{topicRequests.map(r=><article key={r.record.id} className="card stack-sm"><div className="row-between"><strong>{r.topic}</strong><span className="badge badge-outline">{SPILL_STATUS_LABELS[r.record.status]}</span></div><span>{r.subject} · {r.scope}</span><span className="badge badge-pink">{r.kind}</span><p style={{whiteSpace:'pre-wrap',margin:0}}>{r.details}</p><button type="button" className="btn btn-secondary btn-sm" onClick={()=>{setSelectedId(r.record.id);setQueueFilter('all');setStatusFilter('all');setSearch('');setSubView('inbox')}}>Review request in inbox</button></article>)}</section>}
      {/* SUBVIEW 2: REAL SPILL INSIGHTS (Zero Fabricated Numbers) */}
      {subView === 'insights' && (
        <div className="stack-md">
          <div className="grid-4">
            <div className="card card-compact">
              <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>TOTAL SPILLS</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 850 }}>{insights.totalSubmissions}</div>
            </div>
            <div className="card card-compact">
              <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>UNRESOLVED</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 850 }}>{insights.unresolvedCount}</div>
            </div>
            <div className="card card-compact">
              <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>RESOLUTION RATE</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 850 }}>
                {insights.resolutionRatePct !== null ? `${insights.resolutionRatePct}%` : '—'}
              </div>
            </div>
            <div className="card card-compact">
              <div style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>
                PROJECTS & HACKATHONS
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 850 }}>
                {insights.projectHelpCount + insights.hackathonHelpCount}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card stack-sm">
              <strong style={{ fontSize: '0.96rem' }}>Demand Breakdown by Category</strong>
              {insights.byCategory.length === 0 ? (
                <span style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                  No submissions recorded yet — real trends will appear as students spill.
                </span>
              ) : (
                insights.byCategory.map((row) => (
                  <div key={row.category} className="row-between" style={{ fontSize: '0.88rem' }}>
                    <span>{row.label}</span>
                    <span className="badge badge-cobalt">{row.count}</span>
                  </div>
                ))
              )}
            </div>

            <div className="card stack-sm">
              <strong style={{ fontSize: '0.96rem' }}>Most Reported Subjects & Signals</strong>
              <div className="row-between" style={{ fontSize: '0.88rem' }}>
                <span>Mock examination requests</span>
                <span className="badge">{insights.mockExamRequests}</span>
              </div>
              <div className="row-between" style={{ fontSize: '0.88rem' }}>
                <span>Technical bug reports</span>
                <span className="badge">{insights.technicalBugCount}</span>
              </div>
              <div className="row-between" style={{ fontSize: '0.88rem' }}>
                <span>Feature requests</span>
                <span className="badge">{insights.featureRequestCount}</span>
              </div>
              {insights.topSubjects.map((s) => (
                <div key={s.subjectCode} className="row-between" style={{ fontSize: '0.88rem' }}>
                  <code>{s.subjectCode}</code>
                  <span className="badge badge-pink">{s.count} spills</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: "YOU SPILLED. WE BUILT." CHANGELOG PUBLISHER */}
      {subView === 'changelog' && (
        <div className="stack-md">
          <form className="card stack-sm" onSubmit={handlePublishChangelog}>
            <strong style={{ fontSize: '1rem' }}>
              Publish Anonymized Update to &ldquo;You spilled. We built.&rdquo;
            </strong>
            <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
              Summarize shipped improvements inspired by student feedback. Never include student names or private contact details.
            </div>
            <div className="grid-2">
              <input
                className="input"
                placeholder="Update headline (e.g. Added 2 new RM numerical drills)"
                value={chgTitle}
                onChange={(e) => setChgTitle(e.target.value)}
                required
              />
              <select
                className="select"
                value={chgCategory}
                onChange={(e) => setChgCategory(e.target.value as SpillCategory)}
              >
                {SPILL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              className="textarea"
              style={{ minHeight: 84 }}
              placeholder="Clear anonymized summary of what students reported and what was built..."
              value={chgSummary}
              onChange={(e) => setChgSummary(e.target.value)}
              required
            />
            <div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Icon name="check-circle" size={15} />
                <span>Approve & Publish Anonymized Entry</span>
              </button>
            </div>
          </form>

          <div className="stack-sm">
            {changelog.map((c) => (
              <div key={c.id} className="card card-compact stack-sm" style={{ gap: 4 }}>
                <div className="row-between">
                  <span className="badge badge-pink">{getCategoryDef(c.category).label}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {new Date(c.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <strong>{c.title}</strong>
                <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>{c.summary}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
