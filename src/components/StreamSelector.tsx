/**
 * Simple persistent elective stream selector for JAIN B.Tech CSE Sem V Dec 2026:
 * - Back End Programming (23CSEDE11)
 * - Data Modelling with NoSQL Databases (23CSEDE21)
 * - Show Both
 */
import { useApp } from '../context/AppContext';
import type { ElectiveChoice } from '../schema/contentPack';

const OPTIONS: Array<{ value: ElectiveChoice; label: string; short: string }> = [
  { value: 'elective-bp', label: 'Back End Programming (23CSEDE11)', short: 'Back End (23CSEDE11)' },
  { value: 'elective-dmnd', label: 'NoSQL Data Modelling (23CSEDE21)', short: 'NoSQL (23CSEDE21)' },
  { value: 'both', label: 'Show Both Electives', short: 'Both' },
];

export function StreamSelector({ compact = false, onSelect }: { compact?: boolean; onSelect?: (choice: ElectiveChoice)=>void }) {
  const { settings, setElectiveChoice } = useApp();

  return (
    <div className="row-wrap" role="group" aria-label="Select elective stream">
      {OPTIONS.map((opt) => {
        const active = settings.electiveChoice === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
            aria-pressed={active}
            onClick={() => {setElectiveChoice(opt.value);onSelect?.(opt.value);}}
          >
            {compact ? opt.short : opt.label}
          </button>
        );
      })}
    </div>
  );
}
