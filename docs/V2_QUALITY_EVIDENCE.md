# V2 quality evidence

[Back to the project](../README.md) · [Engineering deep dive](ENGINEERING_DEEP_DIVE.md)

## Release candidate

[CI run 49581853719](https://github.com/SPYLEAN/spyll/actions/runs/49581853719), commit [c89ed86](https://github.com/SPYLEAN/spyll/commit/c89ed869451b7e0d2caa531c5ad38cf89cac90e9), merged through [PR #36](https://github.com/SPYLEAN/spyll/pull/36).

| Gate | Evidence |
| --- | --- |
| Unit tests | 123 passed, 29 files; local bridge tests run separately |
| Chromium | 60 core browser tests and 10 release welcome tests passed |
| WebKit | 60 core browser tests and 10 release welcome tests passed |
| Lighthouse | Both welcome configurations passed the mobile/desktop 90+ thresholds |
| Dependency security | Audit reported zero vulnerabilities |
| Built client security | No detected forbidden secret tokens or private-source artifacts; configured headers checked |
| Academic integrity | Four versioned packs; 166 topics; schema and mapping validation |
| Visual evidence | 10 Chromium screenshots across five viewports; [gallery](showcase/README.md) |
| Playback | Advisory; provider access restrictions and unverified results retained, not presented as playback confirmation |

The 140 browser-test total counts 70 tests per browser engine, not 140 different scenarios.

## What we learned during V2 QA

- A TypeScript strict-index-access failure in a test was fixed without weakening assertions.
- The video regression was updated to cover a still-mapped embedded resource, opt-in loading, and direct publisher alternatives after the resource mapping changed.
- Short landscape guide positioning was corrected and covered by an overlap assertion.
- Third-party playback classification distinguishes provider access challenges from owner-disabled or unavailable embeds.

## Reproduce

```bash
npm ci
npm run validate:packs
npm test
npm run build
npm run check:security
npx playwright install chromium webkit
npm run test:e2e
```

The full matrix, release-enabled welcome tests and Lighthouse configuration are in [study-browser.yml](../.github/workflows/study-browser.yml).

## Boundaries

CI results are historical evidence for the named candidate, not a promise that every later build, device, network, or external video works. Manual physical-device and normal-browser playback checks remain separate. No real student performance, user count, or adoption claim is inferred from automated screenshots or tests.
