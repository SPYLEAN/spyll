# V2 release welcome

Staged on the combined release branch. No production merge or manual deployment as part of this work.

Enable the build-time flag `VITE_V2_WELCOME=true` only in the final combined release after all verification succeeds. The native dialog appears on the first eligible visit on each browser (including returning V1 users), stores a separate version-specific acknowledgement, and may be replayed from the roadmap. It never opens while an active timed exam or studio route is in use. The intro has explicit dismissal, a reduced-motion alternative and no audio autoplay. "Show me around" resets only the basic tutorial state and takes the student to the dashboard. It does not delete academic progress.

Before release:
- Replace the initial showcase cards with a verified final feature list, including Study Spaces once complete.
- Connect "Show me around" to the platform-wide route-aware contextual spotlight guide when implemented; the current link starts the existing four-step guide.
- Verify on desktop and mobile, including 320px, 390px, keyboard, reduced motion, exam locks and overlay conflicts.
- Run the standard CI suite with the flag off, then the V2-specific browser spec with the flag on in both the built app and the test runner; audit Lighthouse on the welcome-enabled build as well.
- Confirm no production deployment until the owner approves the combined release.

No claim that the complete platform-wide guide is implemented by this component.

## Follow-up: focus and display-mode tour
The dashboard adds two contextual steps for the focus room and display modes. The focus room guide is inline inside the native dialog so the main guide remains suppressed during modal use; it is replayable without changing progress or playing audio. Mobile users can expand the display-mode explanation. The Settings guide separately explains ASK Study Mode.
