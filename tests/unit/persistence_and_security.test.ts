import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SubjectPack } from '../../src/schema/contentPack';
import {
  clearAllStudentData,
  exportLocalBackup,
  getAllAttempts,
  importLocalBackup,
  loadProgress,
  resetDbConnectionForTests,
  saveAttempt,
  saveProgress,
  validateBackupPayload,
} from '../../src/lib/db';
import {
  applyDeferredPackUpdate,
  importLocalSubjectPack,
} from '../../src/lib/packManager';
import { createExamAttempt, generateDeterministicPaper, normalizeQuestionStem } from '../../src/engines/examEngine';
import { formatReadableAnswerText } from '../../src/lib/formatAnswer';
import { checkRateLimit, verifyStudioAdminRequest } from '../../api/_lib/auth';
import studioSessionHandler from '../../api/studio/session';
import studioPublishHandler from '../../api/studio/publish';
import studioRollbackHandler from '../../api/studio/rollback';
import studioSpillsHandler from '../../api/studio/spills';
import spillSubmitHandler from '../../api/spill/submit';
import type { IncomingMessage, ServerResponse } from 'node:http';

function mockReq(method: string, headers: Record<string, string> = {}, body = ''): IncomingMessage {
  async function* gen() {
    if (body) yield Buffer.from(body, 'utf8');
  }
  return Object.assign(gen(), {
    method,
    url: '/',
    headers,
    socket: { remoteAddress: '127.0.0.1' },
  }) as unknown as IncomingMessage;
}

function mockRes() {
  const state = { status: 0, headers: {} as Record<string, string>, body: '' };
  const res = {
    writeHead(status: number, headers?: Record<string, string>) {
      state.status = status;
      if (headers) state.headers = headers;
      return res;
    },
    end(chunk?: string) {
      if (chunk) state.body += chunk;
      return res;
    },
  } as unknown as ServerResponse;
  return { res, state };
}

const rmPack: SubjectPack = JSON.parse(
  fs.readFileSync(path.resolve('public/content/packs/rm-22hss203/1.0.0/pack.json'), 'utf8')
);

describe('IndexedDB Persistence, Backup, Deferred Updates & Server Authorization', () => {
  beforeEach(async () => {
    resetDbConnectionForTests();
    await clearAllStudentData(false);
  });

  it('autosaves and recovers exam attempts and exports/imports full backups', async () => {
    await importLocalSubjectPack(rmPack);
    const q = rmPack.questions[0]!;
    const attempt = createExamAttempt(
      rmPack,
      { questions: [q], totalMarks: q.marks, requestedMarks: q.marks, satisfied: true, shortfalls: [], seed: 11 },
      { title: 'Recovery Test', templateId: 'custom', officialPattern: false, timed: true, durationMinutes: 30 }
    );
    attempt.answers[q.id] = {
      questionId: q.id,
      textAnswer: 'Research is systematic and objective.',
      flagged: true,
      updatedAt: new Date().toISOString(),
    };
    await saveAttempt(attempt);

    // Export backup
    const backup = await exportLocalBackup();
    expect(validateBackupPayload(backup).valid).toBe(true);
    expect(backup.attempts).toHaveLength(1);

    // Wipe and restore
    await clearAllStudentData(true);
    expect(await getAllAttempts()).toHaveLength(0);
    await importLocalBackup(backup, 'replace');

    const restored = await getAllAttempts();
    expect(restored).toHaveLength(1);
    expect(restored[0]!.answers[q.id]?.textAnswer).toContain('systematic');
  });

  it('rejects malformed backup payloads safely', () => {
    expect(validateBackupPayload({ schemaVersion: 'wrong' }).valid).toBe(false);
    expect(validateBackupPayload(null).valid).toBe(false);
  });

  it('defers pack version updates while an exam is active and activates after submission', async () => {
    await importLocalSubjectPack(rmPack);
    const attempt = createExamAttempt(
      rmPack,
      { questions: [rmPack.questions[0]!], totalMarks: 2, requestedMarks: 2, satisfied: true, shortfalls: [], seed: 3 },
      { title: 'Pinned Version Exam', templateId: 'custom', officialPattern: false, timed: false, durationMinutes: 30 }
    );
    await saveAttempt(attempt);

    // Import v1.0.1 while exam is active -> must defer activation!
    const v2 = { ...structuredClone(rmPack), packVersion: '1.0.1' };
    await importLocalSubjectPack(v2);
    const pDuring = await loadProgress();
    expect(pDuring.activePackVersions[rmPack.subject.id]).toBe('1.0.0');
    expect(pDuring.deferredPackUpdates[rmPack.subject.id]).toBe('1.0.1');

    // Complete exam -> deferred update can now apply cleanly
    await saveAttempt({ ...attempt, phase: 'completed' });
    const applied = await applyDeferredPackUpdate(rmPack.subject.id);
    expect(applied).toBe('1.0.1');
    const pAfter = await loadProgress();
    expect(pAfter.activePackVersions[rmPack.subject.id]).toBe('1.0.1');
    expect(pAfter.deferredPackUpdates[rmPack.subject.id]).toBeUndefined();
  });

  it('supports rolling back active pack version to previous immutable version', async () => {
    await importLocalSubjectPack(rmPack);
    const v2 = { ...structuredClone(rmPack), packVersion: '1.0.1' };
    await importLocalSubjectPack(v2);
    expect((await loadProgress()).activePackVersions[rmPack.subject.id]).toBe('1.0.1');

    // Roll back to v1.0.0
    await importLocalSubjectPack(rmPack);
    const p = await loadProgress();
    expect(p.activePackVersions[rmPack.subject.id]).toBe('1.0.0');

    // Also test saveProgress directly
    await saveProgress(p);
  });

  it('enforces real server-side Studio authorization and rate limiting', async () => {
    const noEnv = await verifyStudioAdminRequest(undefined);
    expect(noEnv.ok).toBe(false);
    if (!noEnv.ok) expect(noEnv.status).toBe(503);

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-not-real';
    const noToken = await verifyStudioAdminRequest(undefined);
    expect(noToken.ok).toBe(false);
    if (!noToken.ok) expect(noToken.status).toBe(401);

    const badToken = await verifyStudioAdminRequest('Bearer short');
    expect(badToken.ok).toBe(false);
    if (!badToken.ok) expect(badToken.status).toBe(401);

    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Rate limit enforcement
    const key = `unit-rl-${Date.now()}`;
    for (let i = 0; i < 30; i++) {
      expect(checkRateLimit(key).allowed).toBe(true);
    }
    expect(checkRateLimit(key).allowed).toBe(false);
  });

  it('rejects unauthorized requests on all /api/studio/* handlers and honestly returns 503 when unconfigured', async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    // 1. Unconfigured environment -> honest 503 (never fakes remote delivery/publish)
    const rSpill503 = mockRes();
    await spillSubmitHandler(mockReq('POST', {}, '{}'), rSpill503.res);
    expect(rSpill503.state.status).toBe(503);

    const rPub503 = mockRes();
    await studioPublishHandler(mockReq('POST', {}, '{}'), rPub503.res);
    expect(rPub503.state.status).toBe(503);

    // 2. Configured environment without Bearer token -> 401 across every Studio endpoint
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-not-real';

    for (const [handler, method] of [
      [studioSessionHandler, 'GET'],
      [studioPublishHandler, 'POST'],
      [studioRollbackHandler, 'POST'],
      [studioSpillsHandler, 'GET'],
    ] as const) {
      const r = mockRes();
      await handler(mockReq(method, {}), r.res);
      expect(r.state.status).toBe(401);
    }

    // 3. Invalid short token -> 401
    const rBad = mockRes();
    await studioRollbackHandler(mockReq('POST', { authorization: 'Bearer bad' }, '{}'), rBad.res);
    expect(rBad.state.status).toBe(401);

    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it('prevents punctuation-only near-duplicate RM questions from appearing together in a generated mock exam', () => {
    const paper = generateDeterministicPaper(rmPack, {
      title: 'Full Exhaustive Dedupe Audit',
      templateId: 'custom',
      officialPattern: false,
      sections: [
        { name: '2M', marksPerQuestion: 2, count: 60, perModuleSpread: true },
        { name: '5M', marksPerQuestion: 5, count: 50, perModuleSpread: true },
        { name: '10M', marksPerQuestion: 10, count: 40, perModuleSpread: true },
      ],
      modules: [],
      timed: false,
      durationMinutes: 180,
      seed: 20261215,
    });

    const stems = paper.questions.map((q) => normalizeQuestionStem(q.question));
    expect(new Set(stems).size).toBe(stems.length);
  });

  it('tidies PDF soft-wrap indentation and mid-sentence prose wraps without altering code snippets or academic wording', () => {
    const ragged = '1. First point\n         continued soft-wrap line\n         • indented bullet';
    expect(formatReadableAnswerText(ragged)).toBe('1. First point continued soft-wrap line\n  • indented bullet');

    const codeAnswer = 'const app = express();\napp.use(express.json());\napp.get("/api", (req, res) => {\n    return res.json({ ok: true });\n});';
    expect(formatReadableAnswerText(codeAnswer)).toBe(codeAnswer);
  });
});
