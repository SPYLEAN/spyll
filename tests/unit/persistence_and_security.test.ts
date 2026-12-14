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
import { createExamAttempt } from '../../src/engines/examEngine';
import { checkRateLimit, verifyStudioAdminRequest } from '../../api/_lib/auth';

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
});
