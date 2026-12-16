/**
 * Globally accessible one-click switcher for all four SPYLL modes:
 * Light, Dark, Reading Mode, and Stress Mode.
 * Mode switches persist immediately and never reset active exams or reading progress.
 */
import { useApp } from '../context/AppContext';
import type { ProductMode } from '../lib/db';
import { Icon, type IconName } from './Icon';

const MODES: Array<{ id: ProductMode; label: string; shortLabel: string; icon: IconName }> = [
  { id: 'light', label: 'Light', shortLabel: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', shortLabel: 'Dark', icon: 'moon' },
  { id: 'reading', label: 'Reading Mode', shortLabel: 'Read', icon: 'book' },
  { id: 'stress', label: 'Stress Mode', shortLabel: 'Stress', icon: 'bolt' },
];

export function ModeSwitcher({ compact = false }: { compact?: boolean }) {
  const { settings, setMode } = useApp();

  if (compact) {
    return (
      <><div className="mode-compact-grid" role="group" aria-label="Product display mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mode-compact-btn${settings.mode === m.id ? ' active' : ''}`}
            aria-pressed={settings.mode === m.id}
            onClick={() => setMode(m.id)}
            title={m.label}
          >
            <Icon name={m.icon} size={15} />
            <span>{m.shortLabel}</span>
          </button>
        ))}
      </div>
      {import.meta.env.VITE_V2_WELCOME==='true'&&<details className="v2-inline-guide mode-guide"><summary>Which mode should I use?</summary><p><strong>Light:</strong> a bright study desk. <strong>Dark:</strong> a dimmer interface. <strong>Reading:</strong> comfortable typography and fewer distractions. <strong>Stress:</strong> a calmer, simplified workspace. Your progress stays the same.</p><p>For Standard, Focus, Simple or Exam Prep answers, choose ASK Study Mode in Settings.</p></details>}
      </>
    );
  }

  return (
    <div className="mode-pill-bar" role="group" aria-label="Product display mode">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          className={`mode-pill-btn${settings.mode === m.id ? ' active' : ''}`}
          aria-pressed={settings.mode === m.id}
          onClick={() => setMode(m.id)}
        >
          <Icon name={m.icon} size={16} />
          <span>{m.label}</span>
        </button>
      ))}
    </div>
  );
}
