/**
 * Global Offline Search Modal across all downloaded academic packs.
 * Finds subjects, topics, questions, headers, definitions, formulas, and answers.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { searchDownloadedPacks } from '../lib/search';
import { useRouter } from '../lib/router';
import { Icon } from './Icon';

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, searchInitialQuery, activePacks } = useApp();
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      if (searchInitialQuery) setQuery(searchInitialQuery);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchOpen, searchInitialQuery]);

  useEffect(() => {
    if (!searchOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [searchOpen, setSearchOpen]);

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);
  const results = useMemo(
    () =>
      searchDownloadedPacks(packList, query, {
        subjectId: subjectFilter === 'all' ? undefined : subjectFilter,
        limit: 35,
      }),
    [packList, query, subjectFilter]
  );

  if (!searchOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Global local search"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="modal-panel stack-md">
        <div className="row-between">
          <div className="row">
            <Icon name="search" size={20} />
            <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
              Search downloaded syllabus
            </h2>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="row-wrap">
          <input
            ref={inputRef}
            type="search"
            className="input"
            style={{ flex: '1 1 220px' }}
            placeholder="Search topics, questions, formulas, definitions (e.g. Cronbach, NOIR, Express, CAP)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            aria-label="Filter by downloaded subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
          >
            <option value="all">All downloaded ({packList.length})</option>
            {packList.map((p) => (
              <option key={p.subject.id} value={p.subject.id}>
                {p.subject.shortCode} · {p.subject.code}
              </option>
            ))}
          </select>
        </div>

        {query.trim().length >= 2 && (
          <div className="row-between card card-compact card-tint-blue">
            <span style={{ fontSize: '0.86rem' }}>
              Want a formatted answer (Instant, Simple, Exam-Ready, Compare)?
            </span>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                setSearchOpen(false);
                navigate(
                  `/ask?q=${encodeURIComponent(query.trim())}${
                    subjectFilter !== 'all' ? `&subject=${encodeURIComponent(subjectFilter)}` : ''
                  }`
                );
              }}
            >
              Ask in spyll. ASK →
            </button>
          </div>
        )}

        {packList.length === 0 ? (
          <div className="notice-box warning">
            <div>
              <strong>No subjects downloaded yet.</strong> Download Research Methodology or any
              subject in <button className="btn btn-sm btn-secondary" onClick={() => { setSearchOpen(false); navigate('/offline'); }}>Offline Downloads</button> to search locally.
            </div>
          </div>
        ) : query.trim().length < 2 ? (
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
            Type at least 2 characters to search {packList.reduce((s, p) => s + p.questions.length, 0)}{' '}
            questions, {packList.reduce((s, p) => s + p.stats.topicCount, 0)} topics, formulas, and definitions
            100% offline.
          </p>
        ) : results.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
            No matches for &ldquo;{query}&rdquo; in downloaded subjects.
          </p>
        ) : (
          <div className="stack-sm">
            {results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                className="card card-compact"
                style={{ textAlign: 'left', width: '100%' }}
                onClick={() => {
                  setSearchOpen(false);
                  navigate(hit.route);
                }}
              >
                <div className="row-between" style={{ marginBottom: 4 }}>
                  <span className="badge badge-cobalt">{hit.subjectCode}</span>
                  <span className="badge badge-outline">{hit.badge}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{hit.title}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>{hit.snippet}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
