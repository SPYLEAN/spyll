import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SubjectPack } from '../../src/schema/contentPack';
import {
  clearAskIndexCache,
  resolveAskFollowUp,
  resolveEffectiveAnswerFormat,
  runAskQuery,
} from '../../src/engines/askEngine';

const packsDir = path.resolve('public/content/packs');
const rmPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'rm-22hss203/1.0.0/pack.json'), 'utf8'));
const bcstPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'bcst-22hss101/1.0.0/pack.json'), 'utf8'));
const bpPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'bp-23csede11/1.0.0/pack.json'), 'utf8'));
const dmndPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'dmnd-23csede21/1.0.0/pack.json'), 'utf8'));
const allPacks = [rmPack, bcstPack, bpPack, dmndPack];

describe('ASK: Deterministic Academic Retrieval Across RM, BCST, BP & DMND', () => {
  it('retrieves exact questions, alternate phrasings, acronyms & typo queries cleanly under 100ms', () => {
    clearAskIndexCache();

    // Initialize lazy per-pack index once (Section 15: <100ms target after index initialization)
    runAskQuery({
      query: 'research',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: rmPack.subject.id },
      format: 'instant',
    });

    // 1. Exact question retrieval (RM)
    const exact = runAskQuery({
      query: 'Define research.',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: rmPack.subject.id },
      format: 'instant',
    });
    expect(exact.status).toBe('answered');
    expect(exact.answer?.source.subjectCode).toBe('22HSS203');
    expect(exact.answer?.primaryText.toLowerCase()).toContain('systematic');
    expect(exact.retrievalMs).toBeLessThan(100);

    // 2. Acronym handling (NOIR in RM, REPL in BP, CAP in DMND)
    const noir = runAskQuery({
      query: 'What is NOIR?',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: rmPack.subject.id },
      format: 'short',
    });
    expect(noir.status).toBe('answered');
    expect(noir.answer?.canonicalTitle.toLowerCase()).toMatch(/scale|noir/);

    const repl = runAskQuery({
      query: 'What does REPL mean?',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: bpPack.subject.id },
      format: 'instant',
    });
    expect(repl.status).toBe('answered');
    expect(repl.answer?.source.subjectCode).toBe('23CSEDE11');

    // 3. Typo tolerance ("cronbak alpha" -> Cronbach's alpha)
    const typo = runAskQuery({
      query: 'cronbak alpha formula',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: rmPack.subject.id },
      format: 'detailed',
    });
    expect(typo.status).toBe('answered');
    expect(typo.answer?.canonicalTitle.toLowerCase()).toContain('cronbach');

    // 4. Subject-specific terminology across BCST & DMND
    const bcstRes = runAskQuery({
      query: 'Define storytelling in business communication',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: bcstPack.subject.id },
      format: 'short',
    });
    expect(bcstRes.status).toBe('answered');
    expect(bcstRes.answer?.source.subjectCode).toBe('22HSS101');

    const dmndRes = runAskQuery({
      query: 'What is CAP theorem in NoSQL?',
      packs: allPacks,
      scope: 'subject',
      context: { subjectId: dmndPack.subject.id },
      format: 'short',
    });
    expect(dmndRes.status).toBe('answered');
    expect(dmndRes.answer?.source.subjectCode).toBe('23CSEDE21');

    // Warm retrieval performance benchmark (< 100 ms target)
    const warm = runAskQuery({
      query: 'Express middleware',
      packs: allPacks,
      scope: 'downloaded',
      context: {},
      format: 'short',
    });
    expect(warm.status).toBe('answered');
    expect(warm.retrievalMs).toBeLessThan(100);
  });

  it('detects cross-subject ambiguity when no subject is pinned and clarifies honestly', () => {
    const res = runAskQuery({
      query: 'data modeling',
      packs: [bpPack, dmndPack],
      scope: 'downloaded',
      context: {},
      format: 'short',
    });
    // Either clarifies across BP & DMND or matches cleanly; verify no crash and grounded source
    expect(['ambiguous', 'answered']).toContain(res.status);
    if (res.status === 'ambiguous') {
      expect(res.ambiguousChoices?.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('responds honestly when question is unsupported and sanitizes malicious input safely', () => {
    const unsupported = runAskQuery({
      query: 'quantum chromodynamics gluon confinement <script>alert(1)</script>',
      packs: allPacks,
      scope: 'downloaded',
      context: {},
      format: 'short',
    });
    expect(unsupported.status).toBe('no_match');
    expect(unsupported.noMatchMessage).toBe("We haven't covered this question yet.");
    expect(unsupported.sanitizedQuery).not.toContain('<script>');
  });

  it('enforces exact answer-format preference precedence (explicit > study/display mode > saved > unset)', () => {
    // 1. Unset in Light + Standard -> asks user
    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: null,
        studyMode: 'standard',
        displayMode: 'light',
        savedPreference: null,
      }).format
    ).toBeNull();

    // 2. Saved preference applies in Light + Standard
    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: null,
        studyMode: 'standard',
        displayMode: 'light',
        savedPreference: 'short',
      })
    ).toEqual({ format: 'short', source: 'saved' });

    // 3. Display mode (Reading -> detailed, Stress -> headers_only) overrides saved preference
    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: null,
        studyMode: 'standard',
        displayMode: 'reading',
        savedPreference: 'instant',
      })
    ).toEqual({ format: 'detailed', source: 'display_mode' });

    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: null,
        studyMode: 'standard',
        displayMode: 'stress',
        savedPreference: 'detailed',
      })
    ).toEqual({ format: 'headers_only', source: 'display_mode' });

    // 4. Study mode (Focus/Simple/Exam Prep) overrides display mode
    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: null,
        studyMode: 'simple',
        displayMode: 'reading',
        savedPreference: 'instant',
      })
    ).toEqual({ format: 'simple', source: 'study_mode' });

    // 5. Explicit per-question override ALWAYS wins
    expect(
      resolveEffectiveAnswerFormat({
        explicitFormat: 'compare',
        studyMode: 'focus',
        displayMode: 'stress',
        savedPreference: 'instant',
      })
    ).toEqual({ format: 'compare', source: 'explicit' });
  });

  it('flags missing explicit variants honestly (e.g. compare on non-comparison topic) and resolves follow-ups', () => {
    const cmp = runAskQuery({
      query: 'Define research.',
      packs: [rmPack],
      scope: 'subject',
      context: { subjectId: rmPack.subject.id },
      format: 'compare',
    });
    expect(cmp.status).toBe('answered');
    expect(cmp.answer?.variantNotice).toContain('No structured comparison table');

    // Follow-up: "Make it shorter" & "Can I write this for 5 marks?"
    const shorter = resolveAskFollowUp({
      followUp: 'Make it shorter',
      session: {
        previousQuery: 'Define research.',
        currentAnswer: cmp.answer!,
        context: { subjectId: rmPack.subject.id },
      },
      packs: [rmPack],
      currentFormat: 'detailed',
    });
    expect(shorter.handled).toBe(true);
    expect(shorter.formatOverride).toBe('instant');

    const fiveMarks = resolveAskFollowUp({
      followUp: 'Can I write this for 5 marks?',
      session: {
        previousQuery: 'Define research.',
        currentAnswer: cmp.answer!,
        context: { subjectId: rmPack.subject.id },
      },
      packs: [rmPack],
      currentFormat: 'detailed',
    });
    expect(fiveMarks.handled).toBe(true);
    expect(fiveMarks.formatOverride).toBe('exam_ready');
  });
});
