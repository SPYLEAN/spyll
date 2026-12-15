/**
 * Screen 16: Settings & Local Backup
 * - Elective stream selector
 * - Four product modes + Reading typography + Stress timer visibility + Reduced motion
 * - Full JSON Local Backup Export & Validated Import (Replace or Merge)
 * - Safe Reset Progress control
 */
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { AskAnswerFormat, ReadingFontSize, StudyMode } from '../lib/db';
import { ModeSwitcher } from '../components/ModeSwitcher';
import { StreamSelector } from '../components/StreamSelector';
import { Icon } from '../components/Icon';
import {requestGuide} from '../engines/guideV2';
import {useRouter} from '../lib/router';

export default function SettingsPage() {
  const {navigate}=useRouter();
  const { settings, updateSettings, exportBackup, importBackup, resetProgress } = useApp();
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = async () => {
    setError(null);
    try {
      const payload = await exportBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spyll-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Local backup downloaded cleanly.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    try {
      if(file.size>32*1024*1024)throw Error('Backup exceeds the 32 MB import limit. Existing progress was not changed.');
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await importBackup(parsed, importMode);
      setMessage(`Backup imported cleanly (${importMode} mode). All progress restored.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="stack-lg" style={{ maxWidth: 860 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Local Backup</h1>
          <p className="page-subtitle">
            All student preferences and study history stay privately on this device.
          </p>
        </div>
      </div>

      {message && <div className="notice-box success" role="status">{message}</div>}
      {error && <div className="notice-box warning" role="alert">{error}</div>}

      {import.meta.env.VITE_V2_WELCOME==='true'&&<section className="card stack-sm"><h2 style={{margin:0,fontSize:'1.1rem'}}>Lens walkthrough</h2><p className="page-subtitle">Replay guidance, resume unfinished tips, or turn them off. Study progress is never affected.</p><div className="row-wrap"><button type="button" className="btn btn-primary btn-sm" onClick={()=>{requestGuide('enable');navigate('/dashboard')}}>Restart full tour</button><button type="button" className="btn btn-secondary btn-sm" onClick={()=>requestGuide('resume')}>Resume automatic guides</button><button type="button" className="btn btn-secondary btn-sm" onClick={()=>requestGuide('disable')}>Disable automatic guides</button></div></section>}
      {/* Cohort & Elective Stream */}
      <div className="card stack-md">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            Cohort & Elective Stream
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
            JAIN (Deemed-to-be University) · B.Tech CSE / CSETWO · Batch 2024 · Sem V · Dec 2026
          </p>
        </div>
        <StreamSelector />
      </div>

      {/* Modes & Accessibility */}
      <div className="card stack-md">
        <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
          Product Mode & Reading Comfort
        </h2>
        <ModeSwitcher />

        <div className="grid-2">
          <div>
            <div className="label">Reading Mode Font Size</div>
            <div className="row-wrap">
              {(['sm', 'md', 'lg', 'xl'] as ReadingFontSize[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`btn btn-sm ${settings.readingFontSize === sz ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => updateSettings({ readingFontSize: sz })}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="line-spacing">Reading Line Spacing</label>
            <select
              id="line-spacing"
              className="select"
              value={settings.readingLineSpacing}
              onChange={(e) =>
                updateSettings({
                  readingLineSpacing: e.target.value as 'normal' | 'relaxed' | 'spacious',
                })
              }
            >
              <option value="normal">Normal (1.6×)</option>
              <option value="relaxed">Relaxed (1.85×)</option>
              <option value="spacious">Spacious (2.05×)</option>
            </select>
          </div>
        </div>

        <div className="grid-2">
          <div>
            <label className="label" htmlFor="study-mode-sel">ASK Study Mode (distinct from visual theme)</label>
            <select
              id="study-mode-sel"
              className="select"
              value={settings.studyMode}
              onChange={(e) => updateSettings({ studyMode: e.target.value as StudyMode })}
            >
              <option value="standard">Standard (uses saved answer preference)</option>
              <option value="focus">Focus Mode (concise, minimal clutter)</option>
              <option value="simple">Simple Mode (beginner-friendly explanations)</option>
              <option value="exam_prep">Exam Prep Mode (mark-specific model answers)</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="ask-pref-sel">Preferred ASK Answer Format</label>
            <select
              id="ask-pref-sel"
              className="select"
              value={settings.askPreferredFormat ?? ''}
              onChange={(e) =>
                updateSettings({
                  askPreferredFormat: (e.target.value || null) as AskAnswerFormat | null,
                })
              }
            >
              <option value="">Ask me each time (unset)</option>
              <option value="instant">Instant (1–2 sentences)</option>
              <option value="short">Short (definition + key points)</option>
              <option value="simple">Simple (beginner-friendly)</option>
              <option value="detailed">Detailed (full explanation)</option>
              <option value="exam_ready">Exam Ready (university structure)</option>
              <option value="headers_only">Headers Only (memory triggers)</option>
              <option value="step_by_step">Step by Step (worked sequence)</option>
              <option value="compare">Compare (tables & differences)</option>
            </select>
          </div>
        </div>

        <div className="stack-sm">
          <label className="row" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.stressShowTimer}
              onChange={(e) => updateSettings({ stressShowTimer: e.target.checked })}
            />
            <span>Show time remaining countdown in Stress Mode</span>
          </label>
          <label className="row" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
            />
            <span>Enable reduced motion globally</span>
          </label>
        </div>
      </div>

      {/* Local Backup Export & Import */}
      <div className="card stack-md">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            Local Backup Export & Restore
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
            Export all studied topics, bookmarks, notes, mock exam attempts, mistakes, flashcards, and Clutch plans to a portable JSON file.
          </p>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            <Icon name="upload" size={16} />
            <span>Export Backup JSON</span>
          </button>

          <select
            className="select"
            style={{ width: 'auto' }}
            aria-label="Backup import strategy"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'replace' | 'merge')}
          >
            <option value="replace">Import: Replace local progress</option>
            <option value="merge">Import: Merge with existing</option>
          </select>

          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            <span>Import Backup JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card stack-sm">
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Reset Local Study Data</h2>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>
          Clears attempts, mistakes, flashcards, and notes from this browser. Downloaded offline subject packs can be kept.
        </p>
        {!confirmReset ? (
          <div>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => setConfirmReset(true)}
            >
              Reset study progress...
            </button>
          </div>
        ) : (
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={async () => {
                await resetProgress(true);
                setConfirmReset(false);
                setMessage('Study progress cleared (offline subject packs preserved).');
              }}
            >
              Confirm: Clear Progress Only
            </button>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
