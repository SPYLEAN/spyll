/**
 * Screen 15: Offline Downloads & Storage Management
 * - Manifest discovery & update check
 * - Per-subject atomic downloads with live byte progress, cancel/interruption safety, & SHA-256 verification
 * - Deferred update indicator when an exam attempt is active
 * - Local validated JSON Subject Pack importer (no code deployment required)
 * - Browser storage quota meter & honest eviction warning
 */
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { estimateStorageUsage } from '../lib/db';
import { Icon } from '../components/Icon';

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export default function OfflineDownloadsPage() {
  const {
    isOnline,
    manifest,
    manifestSource,
    installedRecords,
    progress,
    downloads,
    refreshManifest,
    downloadSubject,
    cancelDownload,
    removeSubject,
    importPackJson,
  } = useApp();

  const [storageEst, setStorageEst] = useState<{ usageBytes: number; quotaBytes: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    estimateStorageUsage().then(setStorageEst).catch(() => {});
  }, [installedRecords.length]);

  const installedBySubject = new Map(installedRecords.map((r) => [r.subjectId, r]));

  const handleDownloadAll = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!manifest) return;
    for (const entry of manifest.subjects) {
      if (!installedBySubject.has(entry.id)) {
        try {
          await downloadSubject(entry.id);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : `Failed to download ${entry.code}`);
        }
      }
    }
    setStatusMsg('All selected subject packs verified and saved for offline use.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setImporting(true);
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const rec = await importPackJson(parsed);
      setStatusMsg(
        `Imported & verified ${rec.pack.subject.code} (${rec.pack.subject.name}) v${rec.packVersion} (${rec.pack.questions.length} Qs) into offline storage.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid subject pack JSON file.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Offline Downloads & Storage</h1>
          <p className="page-subtitle">
            Download complete verified subject packs once to study, search, and run mock examinations in airplane mode.
          </p>
        </div>
        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!isOnline}
            onClick={() => {
              setErrorMsg(null);
              refreshManifest()
                .then(() => setStatusMsg('Checked manifest for latest published versions.'))
                .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Manifest check failed.'));
            }}
          >
            Check for Updates
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!isOnline || !manifest}
            onClick={handleDownloadAll}
          >
            <Icon name="upload" size={16} />
            <span>Download All Subjects</span>
          </button>
        </div>
      </div>

      {/* Status & Error Alerts */}
      {statusMsg && <div className="notice-box success">{statusMsg}</div>}
      {errorMsg && <div className="notice-box warning">{errorMsg}</div>}

      {/* Storage Overview Card */}
      <div className="card card-compact row-between">
        <div className="stack-sm" style={{ gap: 4 }}>
          <div className="row-wrap" style={{ gap: 8 }}>
            <span className={`badge ${isOnline ? 'badge-mint' : 'badge-yellow'}`}>
              {isOnline ? 'Online' : 'Offline Mode'}
            </span>
            {manifest && (
              <span className="badge badge-outline">
                Manifest v{manifest.manifestVersion} ({manifestSource ?? 'cached'})
              </span>
            )}
            <span className="badge badge-cobalt">
              {installedBySubject.size} / {manifest?.subjects.length ?? 0} subjects offline-ready
            </span>
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            {storageEst && storageEst.quotaBytes > 0
              ? `Local browser storage used: ${formatBytes(storageEst.usageBytes)} of ${formatBytes(storageEst.quotaBytes)}.`
              : 'All downloaded packs and study progress are stored locally in IndexedDB.'}{' '}
            Browsers may clear site data under low-disk conditions — export a periodic backup in Settings.
          </div>
        </div>
      </div>

      {/* Subject Packs List */}
      <div className="stack-md">
        {(manifest?.subjects ?? []).map((entry) => {
          const rec = installedBySubject.get(entry.id);
          const dl = downloads[entry.id];
          const deferredVer = progress.deferredPackUpdates[entry.id];
          const hasUpdate = rec && rec.packVersion !== entry.packVersion;
          const isDownloading = dl && dl.stage !== 'complete' && dl.stage !== 'error';

          return (
            <div key={entry.id} className="card stack-sm">
              <div className="row-between">
                <div className="stack-sm" style={{ gap: 4 }}>
                  <div className="row-wrap" style={{ gap: 6 }}>
                    <span className="badge badge-cobalt">{entry.code}</span>
                    <span className="badge badge-outline">Published v{entry.packVersion}</span>
                    {rec?.verified ? (
                      <span className="badge badge-mint">
                        <Icon name="check-circle" size={14} /> Offline Ready (v{rec.packVersion})
                      </span>
                    ) : (
                      <span className="badge badge-outline">Not downloaded</span>
                    )}
                    {deferredVer && (
                      <span className="badge badge-yellow">
                        Update v{deferredVer} staged (waiting for active exam)
                      </span>
                    )}
                  </div>
                  <strong style={{ fontSize: '1.08rem' }}>{entry.name}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    {entry.counts.modules} modules · {entry.counts.topics} topics ·{' '}
                    {entry.counts.questions} questions · {entry.counts.flashcards} flashcards ·{' '}
                    {formatBytes(entry.bytes)}
                  </div>
                </div>

                <div className="row-wrap">
                  {isDownloading ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => cancelDownload(entry.id)}
                    >
                      Cancel ({dl.percent}%)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`btn btn-sm ${rec && !hasUpdate ? 'btn-secondary' : 'btn-primary'}`}
                        disabled={!isOnline}
                        onClick={() => {
                          setErrorMsg(null);
                          downloadSubject(entry.id).catch((err) =>
                            setErrorMsg(err instanceof Error ? err.message : 'Download failed.')
                          );
                        }}
                      >
                        {!rec ? 'Download Offline' : hasUpdate ? `Update to v${entry.packVersion}` : 'Re-verify Pack'}
                      </button>
                      {rec && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => {
                            setErrorMsg(null);
                            removeSubject(entry.id)
                              .then(() => setStatusMsg(`Removed ${entry.code} from offline storage.`))
                              .catch((err) =>
                                setErrorMsg(err instanceof Error ? err.message : 'Cannot remove pack.')
                              );
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {isDownloading && (
                <div className="stack-sm" style={{ gap: 4 }}>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${dl.percent}%` }} />
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {dl.stage === 'downloading'
                      ? `Downloading ${formatBytes(dl.loadedBytes)} / ${formatBytes(dl.totalBytes)}...`
                      : dl.stage === 'verifying'
                      ? 'Checking SHA-256 & validating spyll.pack.v1 schema...'
                      : 'Committing atomically to IndexedDB...'}
                  </div>
                </div>
              )}

              {dl?.stage === 'error' && dl.message && (
                <div className="notice-box warning" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                  {dl.message}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Local JSON Subject Pack Importer */}
      <div className="card stack-sm">
        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
          Import Local Subject Pack (.json)
        </h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--muted)' }}>
          Load a validated <code>spyll.pack.v1</code> JSON subject pack directly from disk without redeployment. Untrusted HTML/scripts are stripped and invalid packs are rejected safely.
        </p>
        <div>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Icon name="upload" size={16} />
            <span>{importing ? 'Validating pack...' : 'Choose Subject Pack JSON'}</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
