import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeSpillInsights,
  routeSpillCategory,
  SPILL_CATEGORIES,
  validateSpillAttachment,
  validateSpillPayload,
  type SpillSubmissionPayload,
} from '../../src/schema/spill';
import {
  createClientSubmissionId,
  createLocalSandboxSpill,
  getQueuedSpills,
  getStudentSpillHistory,
  getStudioSandboxSpills,
  submitSpillToBackend,
} from '../../src/lib/spillStore';
import { clearAllStudentData, resetDbConnectionForTests } from '../../src/lib/db';

function makePayload(overrides?: Partial<SpillSubmissionPayload>): SpillSubmissionPayload {
  return {
    clientSubmissionId: createClientSubmissionId(),
    category: 'academic_doubt',
    message: 'Could we clarify how Cochran finite population correction rounds up?',
    isAnonymous: true,
    includeContext: true,
    context: {
      appVersion: '1.0.0',
      currentPath: '/subject/rm-22hss203/module/4',
      displayMode: 'light',
      deviceCategory: 'desktop',
      subjectId: 'rm-22hss203',
      subjectCode: '22HSS203',
      moduleNumber: 4,
      contentVersion: '1.0.0',
    },
    attachments: [],
    ...overrides,
  };
}

describe('SPILL Schema, Deterministic Routing, Validation & Insights', () => {
  it('routes all 12 categories deterministically without AI', () => {
    expect(SPILL_CATEGORIES).toHaveLength(12);
    expect(routeSpillCategory('academic_doubt').queue).toBe('academic_support');
    expect(routeSpillCategory('incorrect_answer').queue).toBe('content_verification');
    expect(routeSpillCategory('bug_report').queue).toBe('development_issues');
    expect(routeSpillCategory('feature_request').queue).toBe('product_roadmap');
    expect(routeSpillCategory('project_help').queue).toBe('future_opportunities');
    expect(routeSpillCategory('hackathon_help').ecosystem).toBe('hackathons');
    expect(routeSpillCategory('student_life').queue).toBe('general_feedback');
  });

  it('rejects honeypot spam, short messages, disallowed MIME types, and oversized attachments', () => {
    const spam = validateSpillPayload(makePayload({ websiteHoneypot: 'http://spam.example' }));
    expect(spam.valid).toBe(false);

    const tooShort = validateSpillPayload(makePayload({ message: 'hi' }));
    expect(tooShort.valid).toBe(false);

    const badMime = validateSpillAttachment({
      name: 'evil.svg',
      mimeType: 'image/svg+xml',
      sizeBytes: 1024,
    });
    expect(badMime.valid).toBe(false);

    const tooBig = validateSpillAttachment({
      name: 'huge.png',
      mimeType: 'image/png',
      sizeBytes: 5 * 1024 * 1024,
    });
    expect(tooBig.valid).toBe(false);

    const xss = validateSpillPayload(
      makePayload({ message: 'Bug on page <script>alert(1)</script> when switching mode' })
    );
    expect(xss.valid).toBe(true);
    expect(xss.sanitized?.message).not.toContain('<script>');
  });

  it('computes honest SPILL Insights strictly from actual records', async () => {
    resetDbConnectionForTests();
    await clearAllStudentData(false);

    const r1 = await createLocalSandboxSpill(makePayload({ category: 'mock_exam_request' }));
    const r2 = await createLocalSandboxSpill(makePayload({ category: 'project_help' }));
    const r3 = await createLocalSandboxSpill(makePayload({ category: 'bug_report' }));
    r3.status = 'resolved';

    const insights = computeSpillInsights([r1, r2, r3]);
    expect(insights.totalSubmissions).toBe(3);
    expect(insights.unresolvedCount).toBe(2);
    expect(insights.resolvedCount).toBe(1);
    expect(insights.resolutionRatePct).toBe(33);
    expect(insights.mockExamRequests).toBe(1);
    expect(insights.projectHelpCount).toBe(1);
    expect(insights.technicalBugCount).toBe(1);
    expect(insights.topSubjects[0]).toEqual({ subjectCode: '22HSS203', count: 3 });

    const sandboxInbox = await getStudioSandboxSpills();
    expect(sandboxInbox.length).toBeGreaterThanOrEqual(3);
  });
});

describe('SPILL Offline Draft Queue, Duplicate Prevention & Honest Backend Failure Handling', () => {
  beforeEach(async () => {
    resetDbConnectionForTests();
    await clearAllStudentData(false);
  });

  it('queues drafts locally when offline and never simulates successful delivery', async () => {
    const payload = makePayload();
    const res = await submitSpillToBackend(payload, { isOnline: false });
    expect(res.outcome).toBe('queued_offline');
    const queued = await getQueuedSpills();
    expect(queued.some((q) => q.clientSubmissionId === payload.clientSubmissionId)).toBe(true);
    const history = await getStudentSpillHistory();
    expect(history.some((h) => h.clientSubmissionId === payload.clientSubmissionId)).toBe(false);
  });

  it('reports backend_unavailable honestly on HTTP 503 without faking receipt', async () => {
    const payload = makePayload();
    const fake503 = (async () =>
      new Response(JSON.stringify({ error: 'Not configured' }), { status: 503 })) as typeof fetch;

    const res = await submitSpillToBackend(payload, { isOnline: true, fetchImpl: fake503 });
    expect(res.outcome).toBe('backend_unavailable');
    const queued = await getQueuedSpills();
    expect(queued.find((q) => q.clientSubmissionId === payload.clientSubmissionId)?.deliveryState).toBe(
      'backend_unavailable'
    );
  });

  it('delivers when backend accepts and prevents duplicate submissions on retry', async () => {
    const payload = makePayload();
    let callCount = 0;
    const fake201 = (async () => {
      callCount++;
      return new Response(
        JSON.stringify({
          id: 'sub-1',
          referenceCode: 'SPL-2026-AB12CD',
          statusToken: 'secret-tok',
          status: 'received',
          createdAt: new Date().toISOString(),
        }),
        { status: 201 }
      );
    }) as typeof fetch;

    const first = await submitSpillToBackend(payload, { isOnline: true, fetchImpl: fake201 });
    expect(first.outcome).toBe('delivered');
    if (first.outcome === 'delivered') {
      expect(first.record.referenceCode).toBe('SPL-2026-AB12CD');
    }

    // Retry with same clientSubmissionId -> deduplicated locally without hitting network twice!
    const retry = await submitSpillToBackend(payload, { isOnline: true, fetchImpl: fake201 });
    expect(retry.outcome).toBe('delivered');
    expect(callCount).toBe(1);
  });
});
