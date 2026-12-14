/**
 * Ensures a subject pack is loaded from IndexedDB or offers one-click atomic download
 * with live progress & honest offline error handling.
 */
import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { SubjectPack } from '../schema/contentPack';
import { Link } from '../lib/router';
import { Icon } from './Icon';

export function PackGate({
  subjectId,
  children,
}: {
  subjectId: string;
  children: (pack: SubjectPack) => React.ReactNode;
}) {
  const { activePacks, manifest, downloads, downloadSubject, cancelDownload, isOnline } = useApp();
  const [error, setError] = useState<string | null>(null);
  const pack = activePacks[subjectId];
  const dl = downloads[subjectId];
  const entry = manifest?.subjects.find((s) => s.id === subjectId);

  useEffect(() => {
    if (!pack && entry && isOnline && (!dl || dl.stage === 'complete')) {
      downloadSubject(subjectId).catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to download subject pack.');
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId, Boolean(pack), Boolean(entry), isOnline]);

  if (pack) {
    return <>{entry && entry.packVersion !== pack.packVersion && <div className="notice-box info row-between" style={{marginBottom:12}}><span>New subject pack v{entry.packVersion} available. Update to access the latest practice content; existing progress and active attempts are preserved.</span><Link to="/offline" className="btn btn-sm btn-secondary">Update offline pack</Link></div>}{children(pack)}</>;
  }

  return (
    <div className="card stack-md" style={{ maxWidth: 640, margin: '24px auto' }}>
      <div className="row">
        <Icon name="upload" size={22} />
        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
          {entry ? `${entry.code} — ${entry.name}` : `Subject ${subjectId}`}
        </h2>
      </div>

      {dl && dl.stage !== 'error' ? (
        <div className="stack-sm">
          <div className="row-between" style={{ fontSize: '0.88rem' }}>
            <span>
              {dl.stage === 'downloading'
                ? 'Downloading verified subject pack...'
                : dl.stage === 'verifying'
                ? 'Verifying SHA-256 & academic schema...'
                : 'Saving to offline storage...'}
            </span>
            <strong>{dl.percent}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${dl.percent}%` }} />
          </div>
          <div>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => cancelDownload(subjectId)}
            >
              Cancel download
            </button>
          </div>
        </div>
      ) : (
        <>
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            {!isOnline
              ? 'You are currently offline and this subject pack has not been downloaded yet.'
              : error || dl?.message || 'Download this subject pack once to study, search, and run mock exams offline.'}
          </p>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!isOnline && !entry}
              onClick={() => {
                setError(null);
                downloadSubject(subjectId).catch((err) =>
                  setError(err instanceof Error ? err.message : 'Download failed.')
                );
              }}
            >
              <Icon name="upload" size={16} />
              Download subject pack{entry ? ` (${Math.round(entry.bytes / 1024)} KB)` : ''}
            </button>
            <Link to="/subjects" className="btn btn-secondary">
              Back to Subject Library
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
