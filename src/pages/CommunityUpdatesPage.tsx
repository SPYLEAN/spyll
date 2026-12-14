/**
 * Public Anonymized Community Changelog: "You spilled. We built."
 * Communicates meaningful academic & platform improvements inspired by student submissions.
 * Never exposes private submissions, student names, or contact details.
 */
import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import { getCategoryDef, type SpillChangelogEntry } from '../schema/spill';
import { getSpillChangelog } from '../lib/spillStore';
import { Icon } from '../components/Icon';

export default function CommunityUpdatesPage() {
  const [entries, setEntries] = useState<SpillChangelogEntry[]>([]);

  useEffect(() => {
    getSpillChangelog().then(setEntries).catch(() => {});
  }, []);

  return (
    <div className="stack-lg" style={{ maxWidth: 860 }}>
      <div className="page-header">
        <div>
          <span className="badge badge-pink" style={{ marginBottom: 8 }}>
            Community Changelog
          </span>
          <h1 className="page-title">You spilled. We built.</h1>
          <p className="page-subtitle">
            Real improvements shipped in response to student doubts, bug reports, and ideas. All entries are anonymized and administrator-approved.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-secondary btn-sm">
          ← Back to Dashboard
        </Link>
      </div>

      <div className="stack-md">
        {entries.map((entry) => (
          <article key={entry.id} className="card stack-sm">
            <div className="row-between">
              <div className="row-wrap" style={{ gap: 6 }}>
                <span className="badge badge-cobalt">{getCategoryDef(entry.category).label}</span>
                {entry.relatedCount > 0 && (
                  <span className="badge badge-mint">
                    <Icon name="check-circle" size={13} /> Inspired by student feedback
                  </span>
                )}
              </div>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                {new Date(entry.publishedAt).toLocaleDateString()}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{entry.title}</h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.94rem' }}>{entry.summary}</p>
          </article>
        ))}
      </div>

      <div className="card card-tint-lavender stack-sm">
        <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
          Future Student Solutions Ecosystem (Tell us what you need via SPILL)
        </h2>
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>
          Beyond December 2026 examinations, SPILL collects real student demand across{' '}
          <strong>Projects</strong>, <strong>Hackathons</strong>, <strong>Technology</strong>,{' '}
          <strong>Careers</strong>, and <strong>Student Entrepreneurship</strong>. Tap the{' '}
          <strong>Spill.</strong> button in the corner anytime to share what you wish existed.
        </p>
      </div>
    </div>
  );
}
