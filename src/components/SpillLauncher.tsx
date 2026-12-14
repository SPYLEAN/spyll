/**
 * Branded global SPILL launcher ("Spill.") with custom rounded speech-container vector icon.
 * - Ultra-lightweight in initial bundle; lazy-loads SpillPanel only on first open.
 * - Hidden during active timed examinations (/exam/:id) and inside /studio.
 * - Supports all 4 modes and respects mobile bottom nav + safe areas.
 * - Auto-retries queued offline drafts cleanly when connectivity returns (duplicate-safe).
 */
import { Suspense, lazy, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useRouter } from '../lib/router';
import { getQueuedSpills, submitSpillToBackend } from '../lib/spillStore';
import { subscribeSpillPrefill, type SpillPrefillRequest } from '../lib/askSpillBridge';

const SpillPanel = lazy(() => import('./SpillPanel'));
export function openStudyHelp(){window.dispatchEvent(new Event('spyll:study-help'));}

export function SpillBubbleIcon({ size = 19 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M4 11.5C4 7.36 7.58 4 12 4s8 3.36 8 7.5S16.42 19 12 19c-1.26 0-2.46-.27-3.52-.75L4.5 19.5l1.05-3.32A7.15 7.15 0 0 1 4 11.5Z" />
      <circle cx="9.2" cy="11.5" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11.5" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="11.5" r="0.85" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SpillLauncher() {
  const { isOnline } = useApp();
  const { pathname } = useRouter();
  const [open, setOpen] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);
  const [prefill, setPrefill] = useState<SpillPrefillRequest | null>(null);

  useEffect(() => {
    return subscribeSpillPrefill((req) => {
      setPrefill(req);
      setOpen(true);
    });
  }, []);

  useEffect(()=>{const show=()=>{setPrefill(null);setOpen(true)};window.addEventListener('spyll:study-help',show);return()=>window.removeEventListener('spyll:study-help',show)},[]);
  // Hide during active timed examinations and inside admin studio
  const isActiveExamRoute =
    pathname.startsWith('/exam/') && !pathname.endsWith('/results');
  const isStudioRoute = pathname === '/studio' || pathname.startsWith('/studio/');
  const panelVisible = open && !isActiveExamRoute && !isStudioRoute;
  useEffect(()=>{
    window.dispatchEvent(new CustomEvent('spyll:study-help-state',{detail:panelVisible}));
    return()=>{window.dispatchEvent(new CustomEvent('spyll:study-help-state',{detail:false}));};
  },[panelVisible,pathname]);
  useEffect(()=>{if(isActiveExamRoute||isStudioRoute){setOpen(false);setPrefill(null)}},[isActiveExamRoute,isStudioRoute]);

  const refreshQueueCount = () => {
    getQueuedSpills()
      .then((q) => setQueuedCount(q.length))
      .catch(() => {});
  };

  useEffect(() => {
    refreshQueueCount();
  }, [open, pathname]);

  // Duplicate-safe background delivery retry when connectivity returns
  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    (async () => {
      try {
        const queued = await getQueuedSpills();
        for (const item of queued) {
          if (cancelled) break;
          if (item.deliveryState === 'queued_offline') {
            await submitSpillToBackend(item.payload, { isOnline: true });
          }
        }
        if (!cancelled) refreshQueueCount();
      } catch {
        // Silent; user can manually retry inside SPILL panel
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOnline]);

  if (isActiveExamRoute || isStudioRoute) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        className={`spill-launcher${pathname === '/' || pathname === '/index.html' ? ' spill-landing-launcher' : ' spill-desktop-launcher'}`}
        aria-label="Open spyll. study help and feedback panel"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <img className="spill-launcher-mascot" src="/assets/mascots/spyll-chat-bubble-v1.webp" alt="" aria-hidden="true" width={48} height={48} />
        <span style={{ letterSpacing: '-0.03em' }}>
          spyll<span className="spill-launcher-dot">.</span>
        </span>
        {queuedCount > 0 && (
          <span className="spill-launcher-badge" title={`${queuedCount} unsent draft(s)`}>
            {queuedCount}
          </span>
        )}
      </button>

      {open && (
        <Suspense fallback={null}>
          <SpillPanel
            prefill={prefill}
            onClose={() => {
              setOpen(false);
              setPrefill(null);
              refreshQueueCount();
            }}
            onQueueChanged={refreshQueueCount}
          />
        </Suspense>
      )}
    </>
  );
}
