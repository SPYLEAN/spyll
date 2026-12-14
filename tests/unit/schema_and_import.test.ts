import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  migrateSubjectPack,
  sanitizeAcademicText,
  sanitizeSubjectPack,
  validateManifest,
  validateSubjectPack,
  type SubjectPack,
} from '../../src/schema/contentPack';

const contentDir = path.resolve('public', 'content');

describe('Academic Content Schema, Validation, Migration & Sanitization', () => {
  it('validates the production manifest and all 4 compiled Dec 2026 subject packs', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir, 'manifest.json'), 'utf8'));
    const mRes = validateManifest(manifest);
    expect(mRes.valid).toBe(true);
    expect(manifest.subjects.length).toBe(4);

    for (const entry of manifest.subjects) {
      const packPath = path.join(contentDir, entry.url.replace(/^\/content\//, ''));
      const pack = JSON.parse(fs.readFileSync(packPath, 'utf8'));
      const pRes = validateSubjectPack(pack);
      expect(pRes.valid, `Pack ${entry.id} errors: ${pRes.errors.join('; ')}`).toBe(true);
      expect(pack.modules.length).toBe(5);
      expect(pack.questions.length).toBeGreaterThan(100);
    }
  });

  it('rejects malformed or broken subject packs cleanly', () => {
    expect(validateSubjectPack(null).valid).toBe(false);
    expect(validateSubjectPack({ schemaVersion: 'unknown' }).valid).toBe(false);

    const rmPack: SubjectPack = JSON.parse(
      fs.readFileSync(path.join(contentDir, 'packs/rm-22hss203/1.0.0/pack.json'), 'utf8')
    );

    // Duplicate question ID rejection
    const dupPack = structuredClone(rmPack);
    dupPack.questions.push(structuredClone(dupPack.questions[0]!));
    const dupRes = validateSubjectPack(dupPack);
    expect(dupRes.valid).toBe(false);
    expect(dupRes.errors.some((e) => e.includes('Duplicate question id'))).toBe(true);

    // Broken topic reference rejection
    const badTopicPack = structuredClone(rmPack);
    badTopicPack.questions[0]!.topicId = 'non-existent-topic';
    const topicRes = validateSubjectPack(badTopicPack);
    expect(topicRes.valid).toBe(false);
    expect(topicRes.errors.some((e) => e.includes('unknown topicId'))).toBe(true);

    // Invalid MCQ without valid correctOptionIndex
    const badMcqPack = structuredClone(rmPack);
    badMcqPack.questions[0]!.type = 'mcq';
    badMcqPack.questions[0]!.options = ['A', 'B'];
    badMcqPack.questions[0]!.correctOptionIndex = 5;
    expect(validateSubjectPack(badMcqPack).valid).toBe(false);
  });

  it('migrates spyll.pack.v0 drafts cleanly to spyll.pack.v1', () => {
    const rmPack = JSON.parse(
      fs.readFileSync(path.join(contentDir, 'packs/rm-22hss203/1.0.0/pack.json'), 'utf8')
    );
    const v0 = { ...rmPack, schemaVersion: 'spyll.pack.v0' };
    delete v0.formulas;
    delete v0.frameworks;
    delete v0.glossary;

    const migrated = migrateSubjectPack(v0) as SubjectPack;
    expect(migrated.schemaVersion).toBe('spyll.pack.v1');
    expect(Array.isArray(migrated.formulas)).toBe(true);
    expect(validateSubjectPack(migrated).valid).toBe(true);
  });

  it('sanitizes untrusted script tags, iframes, event handlers, and javascript: URLs', () => {
    const hostile =
      'Research <script>alert(1)</script> <img src=x onerror="steal()"> <a href="javascript:evil()">link</a>';
    const clean = sanitizeAcademicText(hostile);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror=');
    expect(clean).not.toContain('javascript:');

    const rmPack: SubjectPack = JSON.parse(
      fs.readFileSync(path.join(contentDir, 'packs/rm-22hss203/1.0.0/pack.json'), 'utf8')
    );
    rmPack.questions[0]!.question = 'Define research <script>window.pwn=1</script>';
    const sanitized = sanitizeSubjectPack(rmPack);
    expect(sanitized.questions[0]!.question).not.toContain('<script>');
  });
});
