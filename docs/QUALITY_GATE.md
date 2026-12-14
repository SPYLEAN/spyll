# spyll. 90+ release quality standard

Do not present a subjective product score as a measured Lighthouse result. Automated scores apply to a named build, route and device profile.

## Release gates
- Unit tests, content validation, security audit and both browser engines must pass.
- Current published ASK corpus: at least 92% match rate on the existing 100-query benchmark and zero unsupported false positives; this is not a full academic accuracy audit.
- Lighthouse mobile and desktop: aim for 90 or higher in performance, accessibility and best practices on public landing and dashboard; SEO target applies to landing, not the signed-in/local study workspace.
- No critical keyboard, touch, navigation, storage or offline regressions.
- Video coverage: track distinct mapped topics, not number of links or search fallbacks. Publisher metadata is a selection signal, not a full viewing/academic review.
- Physical iOS/Android/laptop acceptance must be recorded in EXAM_RELEASE_DEVICE_CHECKLIST.md by a tester.
- Optional installed browser LLM is not an independently hosted model. No new paid service or large automatic model downloads.

A failing or unmeasured gate is not a passing grade. Do not combine scores into an artificial overall 90+ rating.
