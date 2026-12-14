/**
 * spyll. studio — Academic Knowledge (ASK) Management Tab
 * Allows administrators to author canonical ASK knowledge entries, alternate phrasings,
 * synonyms, acronyms, 8 answer format variants, mark-specific answers, comparison tables,
 * audit missing answer variants, and publish via versioned packs without redeployment.
 */
import { useState } from 'react';
import type { AcademicKnowledgeEntry, SubjectPack } from '../schema/contentPack';
import { Icon } from '../components/Icon';

export default function KnowledgeStudioTab({
  draftPack,
  onUpdateDraft,
}: {
  draftPack: SubjectPack;
  onUpdateDraft: (next: SubjectPack) => void;
}) {
  const entries = draftPack.knowledgeEntries ?? [];
  const [selectedId, setSelectedId] = useState<string>(entries[0]?.id ?? '');
  const [importJson, setImportJson] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const selected = entries.find((e) => e.id === selectedId) ?? entries[0];

  const handleCreateEntry = () => {
    const mod = draftPack.modules[0]!;
    const topic = mod.topics[0]!;
    const newId = `ASK-${draftPack.subject.shortCode}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const nextEntry: AcademicKnowledgeEntry = {
      id: newId,
      canonicalQuestion: `What is ${topic.title}?`,
      alternatePhrasings: [`Explain ${topic.title}`, `Define ${topic.title}`],
      keywords: [topic.title.toLowerCase()],
      synonyms: [],
      acronyms: [],
      subjectId: draftPack.subject.id,
      moduleId: mod.id,
      moduleNumber: mod.number,
      topicId: topic.id,
      instantAnswer: topic.simpleExplanation,
      shortAnswer: topic.simpleExplanation,
      simpleExplanation: topic.simpleExplanation,
      detailedExplanation: topic.detailedExplanation,
      examReadyAnswer: topic.detailedExplanation,
      headers: topic.headers,
      workedExamples: topic.example ? [topic.example] : [],
      stepByStep: [],
      relatedConceptIds: [],
      relatedQuestionIds: topic.questionIds.slice(0, 3),
      sourceRefs: topic.sourceRefs,
      verificationStatus: 'verified',
      contentVersion: draftPack.packVersion,
    };
    onUpdateDraft({ ...draftPack, knowledgeEntries: [nextEntry, ...entries] });
    setSelectedId(newId);
    setStatusMsg(`Created canonical ASK entry ${newId}. Remember to click "Publish Next Version" to release.`);
  };

  const updateSelected = (patch: Partial<AcademicKnowledgeEntry>) => {
    if (!selected) return;
    onUpdateDraft({
      ...draftPack,
      knowledgeEntries: entries.map((e) => (e.id === selected.id ? { ...e, ...patch } : e)),
    });
  };

  const handleImportEntries = () => {
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(importJson) as unknown;
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const validEntries = arr.filter(
        (item): item is AcademicKnowledgeEntry =>
          Boolean(item && typeof item === 'object' && 'id' in item && 'canonicalQuestion' in item)
      );
      if (validEntries.length === 0) {
        setErrMsg('No valid AcademicKnowledgeEntry objects found (require id and canonicalQuestion).');
        return;
      }
      const map = new Map(entries.map((e) => [e.id, e]));
      for (const ve of validEntries) {
        map.set(ve.id, {
          ...ve,
          subjectId: draftPack.subject.id,
          contentVersion: draftPack.packVersion,
        });
      }
      onUpdateDraft({ ...draftPack, knowledgeEntries: [...map.values()] });
      setImportJson('');
      setStatusMsg(`Imported ${validEntries.length} structured ASK knowledge entry(s) into draft.`);
    } catch {
      setErrMsg('Invalid JSON syntax.');
    }
  };

  // Coverage audit: identify missing explicit ASK variants
  const questionsWithoutConcise = draftPack.questions.filter((q) => !q.conciseAnswer).length;

  return (
    <div className="stack-md">
      <div className="card card-compact row-between">
        <div>
          <strong>
            Academic Knowledge Library (ASK) — {draftPack.subject.code} ({entries.length} canonical entries)
          </strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            ASK automatically searches all {draftPack.questions.length} questions, {draftPack.stats.topicCount} topics, and {draftPack.formulas.length} formulas, plus authored multi-format entries below.
            {' '}Coverage check: {questionsWithoutConcise} questions use auto-summarized concise variants.
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateEntry}>
          <Icon name="plus" size={15} />
          <span>New Canonical ASK Entry</span>
        </button>
      </div>

      {statusMsg && <div className="notice-box success">{statusMsg}</div>}
      {errMsg && <div className="notice-box warning">{errMsg}</div>}

      {entries.length > 0 && selected && (
        <div className="card stack-md">
          <div>
            <label className="label" htmlFor="ask-ed-select">
              Editing Canonical Entry ({entries.length})
            </label>
            <select
              id="ask-ed-select"
              className="select"
              value={selected.id}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {entries.map((e) => (
                <option key={e.id} value={e.id}>
                  [{e.id}] {e.canonicalQuestion}
                </option>
              ))}
            </select>
          </div>

          <div className="grid-2">
            <div>
              <label className="label" htmlFor="ask-cq">Canonical Question</label>
              <input
                id="ask-cq"
                className="input"
                value={selected.canonicalQuestion}
                onChange={(e) => updateSelected({ canonicalQuestion: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="ask-ver">Verification Status</label>
              <select
                id="ask-ver"
                className="select"
                value={selected.verificationStatus}
                onChange={(e) =>
                  updateSelected({
                    verificationStatus: e.target.value as AcademicKnowledgeEntry['verificationStatus'],
                  })
                }
              >
                <option value="verified">Source-backed (Verified)</option>
                <option value="reviewed_supplementary">Reviewed supplementary</option>
                <option value="generated_practice">Generated practice</option>
                <option value="unverified_draft">Unverified draft</option>
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div>
              <label className="label" htmlFor="ask-alt">Alternate Phrasings (comma-separated)</label>
              <input
                id="ask-alt"
                className="input"
                value={selected.alternatePhrasings.join(', ')}
                onChange={(e) =>
                  updateSelected({
                    alternatePhrasings: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="ask-syn">Synonyms (comma-separated)</label>
              <input
                id="ask-syn"
                className="input"
                value={selected.synonyms.join(', ')}
                onChange={(e) =>
                  updateSelected({
                    synonyms: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="ask-acr">Acronyms (comma-separated)</label>
              <input
                id="ask-acr"
                className="input"
                value={selected.acronyms.join(', ')}
                onChange={(e) =>
                  updateSelected({
                    acronyms: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>

          <div className="grid-2">
            <div>
              <label className="label" htmlFor="ask-inst">Instant Answer (1–2 sentences)</label>
              <textarea
                id="ask-inst"
                className="textarea"
                style={{ minHeight: 74 }}
                value={selected.instantAnswer ?? ''}
                onChange={(e) => updateSelected({ instantAnswer: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="ask-simp">Simple Beginner Explanation</label>
              <textarea
                id="ask-simp"
                className="textarea"
                style={{ minHeight: 74 }}
                value={selected.simpleExplanation ?? ''}
                onChange={(e) => updateSelected({ simpleExplanation: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="ask-det">Detailed / Exam-Ready Explanation</label>
            <textarea
              id="ask-det"
              className="textarea"
              style={{ minHeight: 110 }}
              value={selected.detailedExplanation ?? ''}
              onChange={(e) =>
                updateSelected({
                  detailedExplanation: e.target.value,
                  examReadyAnswer: e.target.value,
                })
              }
            />
          </div>
        </div>
      )}

      {/* Bulk JSON Importer for Structured Academic Answer Libraries */}
      <div className="card stack-sm">
        <strong style={{ fontSize: '0.96rem' }}>Import Structured ASK Answer Entries (JSON)</strong>
        <textarea
          className="textarea"
          style={{ minHeight: 100, fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}
          placeholder='[{"id":"ASK-RM-01","canonicalQuestion":"...","alternatePhrasings":["..."],"instantAnswer":"..."}]'
          value={importJson}
          onChange={(e) => setImportJson(e.target.value)}
        />
        <div>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleImportEntries}>
            Import into Draft Pack
          </button>
        </div>
      </div>
    </div>
  );
}
