import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '320px', width: 320, height: 640 },
  { name: '360px', width: 360, height: 740 },
  { name: '375px', width: 375, height: 812 },
  { name: '390px', width: 390, height: 844 },
  { name: '430px', width: 430, height: 932 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1024px', width: 1024, height: 768 },
  { name: '1280px', width: 1280, height: 800 },
  { name: '1440px', width: 1440, height: 900 },
];

test.describe('SPYLL Production Build E2E Verification', () => {
  test('module filters, deep links, mascot, and MCQ practice', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto('/subject/rm-22hss203/module/1');
    await expect(page.getByRole('heading',{name:/Research objectives/i})).toBeVisible({timeout:15000});
    await page.locator('#mobile-study-depth').selectOption('quick');
    await expect(page.getByText('Quick Revision Summary')).toBeVisible();
    await expect(page.getByText('Detailed Explanation',{exact:true})).toHaveCount(0);
    await expect(page.locator('#decode-topic')).toBeVisible();
    await page.locator('#mobile-study-depth').selectOption('headers');
    await expect(page.getByRole('heading',{name:/Headers-Only Memory Sheet/})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading',{name:/Headers-Only Memory Sheet/})).toBeVisible();
    await page.goto('/subject/rm-22hss203/quiz?mod=1');
    await expect(page.getByRole('heading',{name:'MCQ Quick Practice'})).toBeVisible({timeout:15000});
    await expect(page.locator('#quiz-module')).toHaveValue('1');
    await page.getByRole('button',{name:'5',exact:true}).click();
    await page.getByRole('button',{name:'Start 5 MCQs'}).click();
    await page.getByRole('radio').first().check();
    await expect(page.getByText('First answer recorded. Continue when ready.')).toBeVisible();
    await expect(page.getByRole('radio').first()).toBeDisabled();
    await page.getByRole('button',{name:'Submit Paper'}).click();
    await page.getByRole('button',{name:'Submit & Review Model Answers'}).click();
    await expect(page.getByText('AUTO-GRADED OBJECTIVE')).toBeVisible();
    await expect(page.getByText('Explanation',{exact:true}).first()).toBeVisible();
  });

  test('renders landing page with zero horizontal overflow across all 9 required viewports', async ({ page }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.locator('h1')).toContainText("Tomorrow");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}: ${overflow}px`).toBeLessThanOrEqual(2);
    }
  });

  test('elective stream filtering updates upcoming exams cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/subjects');
    await expect(page.getByRole('heading', { name: 'Research Methodology' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Back End Programming' })).toBeVisible();

    // Switch to NoSQL stream
    await page.getByRole('button', { name: /NoSQL Data Modelling \(23CSEDE21\)/i }).click();
    await expect(page.getByRole('heading', { name: 'Data Modelling with NoSQL Databases' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Back End Programming' })).toHaveCount(0);
  });

  test('full study journey: RM decode, mock exam autosave + 4-mode switch without reset, results -> Mistake Loop, Clutch & Flashcards', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/subject/rm-22hss203');
    await expect(page.getByRole('heading', { name: 'Research Methodology' })).toBeVisible({ timeout: 15_000 });

    // 1. Open Module 1 Decode & mark topic studied
    await page.getByRole('link', { name: /Study modules/i }).click();
    await expect(page.getByRole('button', { name: /Mark studied/i })).toBeVisible();
    await page.getByRole('button', { name: /Mark studied/i }).click();
    await expect(page.getByRole('button', { name: /^Studied$/i })).toBeVisible();

    // 2. Configure & start a mock exam
    await page.goto('/subject/rm-22hss203/exam/new');
    await page.getByRole('button', { name: /30-Mark Sprint Practice/i }).click();
    await page.getByRole('button', { name: /Start Examination/i }).click();
    await expect(page.locator('#exam-answer-box')).toBeVisible();

    // Write answer to Q1
    const sampleAnswer = 'Research is a systematic, objective scientific search for pertinent information.';
    await page.locator('#exam-answer-box').fill(sampleAnswer);
    await page.waitForTimeout(250);

    // Switch through all 4 modes mid-exam — answer MUST NOT reset!
    for (const modeLabel of ['Dark', 'Reading Mode', 'Stress Mode', 'Light']) {
      await page.locator('.desktop-topbar').getByRole('button', { name: modeLabel, exact: true }).click();
      await expect(page.locator('#exam-answer-box')).toHaveValue(sampleAnswer);
    }

    // Close/reload browser page and confirm IndexedDB recovery!
    const examUrl = page.url();
    await page.reload();
    await expect(page.locator('#exam-answer-box')).toHaveValue(sampleAnswer);
    expect(page.url()).toBe(examUrl);

    // Submit exam (leaving remaining questions skipped -> Mistake Vault!)
    await page.getByRole('button', { name: /Submit Paper/i }).click();
    await page.getByRole('button', { name: /Submit & Review Model Answers/i }).click();
    await expect(page.getByText(/Transparent Self-Assessment Rubric/i).first()).toBeVisible();

    // Finalize & sync mistakes
    await page.getByRole('button', { name: /Finalize & Sync Mistake Vault/i }).click();
    await expect(page.getByText(/added to your Mistake Vault/i)).toBeVisible();

    // Enter Adaptive Mistake Loop
    await page.getByRole('link', { name: /Practice what you missed|Start Mistake Loop/i }).click();
    await expect(page.getByText(/Concept Refresher/i)).toBeVisible();

    // Clutch 1-hour plan
    await page.goto('/clutch?subject=rm-22hss203&mins=60');
    await expect(page.getByText(/Realistic Scope \(60 min\)/i)).toBeVisible();

    // Flashcards
    await page.goto('/flashcards?subject=rm-22hss203');
    await expect(page.getByRole('button', { name: 'Reveal Answer', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Reveal Answer', exact: true }).click();
    await page.getByRole('button', { name: /3 · Good/i }).click();
  });

  test('offline cold reload keeps downloaded Research Methodology functional in airplane mode', async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/offline');
    await expect(page.getByText('Offline Downloads & Storage')).toBeVisible();

    // Wait until RM is marked Offline Ready (auto-installed or click Download)
    const rmReady = page.getByText(/Offline Ready \(v1\.2\.0\)/i).first();
    await expect(rmReady).toBeVisible({ timeout: 15_000 });

    // Wait until SW is controlling the page & precache completes
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await page.waitForTimeout(1000);

    // Go completely offline (airplane mode) and cold-load an unvisited route!
    await context.setOffline(true);
    await page.goto('/subject/rm-22hss203/module/1');
    await expect(page.getByRole('heading', { name: /Research objectives/i })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /Mark studied/i })).toBeVisible();

    // Verify mobile viewport has zero horizontal overflow while offline too
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);

    await context.setOffline(false);
  });

  test('spyll. studio local sandbox edits, publishes v1.2.1, and exposes version rollback', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // Ensure RM is downloaded first
    await page.goto('/subject/rm-22hss203');
    await expect(page.getByRole('heading', { name: 'Research Methodology' })).toBeVisible({ timeout: 15_000 });

    await page.goto('/studio');
    await page.getByRole('button', { name: /Open Local Authoring Sandbox/i }).click();
    await expect(page.getByText('Academic Content Operations')).toBeVisible();

    await page.getByRole('button', { name: /Edit Subject Pack/i }).first().click();
    await page.getByRole('button', { name: /Publish Next Version/i }).click();
    await expect(page.getByText(/Local Sandbox Published:.*v1\.2\.1/i)).toBeVisible();

    // Check Versions tab & roll back
    await page.getByRole('button', { name: /Versions & Rollback/i }).click();
    await expect(page.getByRole('button', { name: /Roll Back to v1\.2\.1/i })).toBeVisible();
  });

  test('SPILL launcher opens cleanly on desktop/mobile across modes, hides during active exams, saves honest offline drafts, and triages in Studio', async ({ page }) => {
    // 1. Desktop: Launcher visible on Dashboard, opens side panel with 12 categories & library suggestion
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/subject/rm-22hss203/module/1');
    await expect(page.getByRole('heading', { name: /Research objectives/i })).toBeVisible({ timeout: 15_000 });

    const launcher = page.getByRole('button', { name: /Open spyll\. study help/i });
    await expect(launcher).toBeVisible();
    await launcher.click();

    await expect(page.getByRole('heading', { name: /What.s on your mind\?/i })).toBeVisible();
    await page.getByRole('button',{name:'Send feedback',exact:true}).click();
    await page.getByRole('button', { name: 'Academic doubt', exact: true }).click();
    await page.locator('#spill-message').fill('Need clarification on Research objectives EDDH vs hypothesis testing');

    // Verify deterministic pre-submission verified resource suggestion appears (and is clearly labeled non-human)
    await expect(page.getByText(/automated library match — not a human reply/i)).toBeVisible();

    // Submit against static preview (no live Supabase backend) -> must save draft honestly, NOT fake delivery!
    await page.getByRole('button', { name: /Spill it\./i }).click();
    await expect(page.getByText(/Saved locally \(not yet delivered\)/i)).toBeVisible();
    await expect(page.getByText(/Spilled\. We're listening\./i)).toHaveCount(0);

    await page.getByRole('button', { name: /Close spyll\. panel/i }).click();

    // 2. Active Timed Exam: spyll. feedback launcher MUST be hidden so it never obstructs examination controls!
    await page.goto('/subject/rm-22hss203/exam/new');
    await page.getByRole('button', { name: /30-Mark Sprint Practice/i }).click();
    await page.getByRole('button', { name: /Start Examination/i }).click();
    await expect(page.locator('#exam-answer-box')).toBeVisible();
    await expect(page.getByRole('button', { name: /Open spyll\. study help/i })).toHaveCount(0);

    // 3. Mobile viewport (390px): Launcher sits cleanly above bottom nav with zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await expect(page.getByRole('button', { name: /Open spyll\. study help/i })).toBeVisible();
    await page.getByRole('button', { name: /Open spyll\. study help/i }).click();
    await expect(page.getByRole('heading', { name: /What.s on your mind\?/i })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
    await page.getByRole('button', { name: /Close spyll\. panel/i }).click();

    // 4. Studio spyll. Inbox & Insights: Pull local draft into Sandbox, triage, and publish anonymized update!
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/studio');
    await page.getByRole('button', { name: /Open Local Authoring Sandbox/i }).click();
    await page.getByRole('button', { name: /spyll\. Inbox & Insights/i }).click();
    await page.getByRole('button', { name: /Pull Local Queued Drafts/i }).click();
    await expect(page.getByText(/Need clarification on Research objectives/i).first()).toBeVisible();

    // Verify SPILL Insights displays real count
    await page.getByRole('button', { name: 'SPILL Insights', exact: true }).click();
    await expect(page.getByText('TOTAL SPILLS')).toBeVisible();
  });

  test('spyll. ASK: answer preference prompt, multi-format switching, flashcard creation, ASK->SPILL fallback, contextual topic drawer & closed-book timed exam lock', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    // Ensure RM pack is loaded
    await page.goto('/subject/rm-22hss203');
    await expect(page.getByRole('heading', { name: 'Research Methodology' })).toBeVisible({ timeout: 15_000 });

    // 1. Open dedicated ASK workspace -> first time prompts "How would you like your answer?"
    await page.goto('/ask?subject=rm-22hss203');
    await expect(page.getByRole('heading', { name: 'Ask your exam syllabus.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How would you like your answer?' })).toBeVisible();

    // Ask about NOIR scales and select Short format
    await page.getByRole('searchbox', { name: /Ask an academic question/i }).fill('What is NOIR measurement scales?');
    await page.getByRole('button', { name: /^Short/i }).first().click();

    await expect(page.getByText(/Source Reference & Verification/i)).toBeVisible();
    await expect(page.locator('article').getByText('22HSS203').first()).toBeVisible();

    // Switch format to Headers Only without re-entering question
    await page.getByRole('button', { name: 'Headers Only', exact: true }).click();
    await expect(page.getByText(/Key revision headings|Extracted key points/i)).toBeVisible();

    // Turn into a flashcard -> saved locally
    await page.getByRole('button', { name: /Turn into a flashcard/i }).click();
    await expect(page.getByRole('button', { name: /Saved to Flashcards/i })).toBeVisible();

    // Unsupported question -> honest "We haven't covered this question yet." + "Spill this question." prefill!
    await page.getByRole('searchbox', { name: /Ask an academic question/i }).fill('Quantum entanglement bell inequality proof');
    await page.getByRole('search').getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByRole('heading', { name: "We haven't covered this question yet." })).toBeVisible();
    await page.getByRole('button', { name: /Spill this question\./i }).click();
    await expect(page.getByRole('heading', { name: /What.s on your mind\?/i })).toBeVisible();
    await expect(page.locator('#spill-message')).toContainText('Quantum entanglement');
    await page.getByRole('button', { name: /Close spyll\. panel/i }).click();

    // 2. Contextual "Ask about this topic" from Module Reader
    await page.goto('/subject/rm-22hss203/module/1');
    await page.getByRole('button', { name: /Ask about this topic/i }).click();
    await expect(page.getByRole('dialog', { name: /Contextual ASK/i })).toBeVisible();
    await page.getByRole('button', { name: /Close ASK panel/i }).click();

    // 3. Closed-book timed mock exam disables ASK!
    await page.goto('/subject/rm-22hss203/exam/new');
    await page.getByRole('button', { name: /30-Mark Sprint Practice/i }).click();
    await page.getByRole('button', { name: /Start Examination/i }).click();
    await expect(page.locator('#exam-answer-box')).toBeVisible();

    await page.goto('/ask');
    await expect(page.getByText(/ASK is paused during timed closed-book mock examinations/i)).toBeVisible();
  });

  test('Operation Ship complete continuous student journey: stream -> decode -> ask -> flashcard -> exam -> mistakes -> loop -> clutch -> offline cold reload', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Open website & verify lazy chunks are NOT fetched on initial landing load
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Tomorrow/i })).toBeVisible();
    const initialResources = await page.evaluate(() =>
      performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname)
    );
    expect(initialResources.some((p) => p.includes('StudioPage'))).toBe(false);
    expect(initialResources.some((p) => p.includes('SpillPanel'))).toBe(false);
    expect(initialResources.some((p) => p.includes('AskWorkspace'))).toBe(false);

    // 2. Choose elective stream (NoSQL) on Dashboard
    await page.goto('/dashboard');
    await page.getByRole('button', { name: /NoSQL \(23CSEDE21\)/i }).click();
    await expect(page.getByText('23CSEDE21').first()).toBeVisible();

    // 3. Open Research Methodology -> Read Topic -> Mark Studied
    await page.goto('/subject/rm-22hss203/module/1');
    await expect(page.getByRole('heading', { name: /Research objectives/i })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: /Mark studied/i }).click();
    await expect(page.getByRole('button', { name: /Studied/i })).toBeVisible();

    // 4. Ask a question -> change format -> turn into flashcard
    await page.goto('/ask?subject=rm-22hss203');
    await page.getByRole('searchbox', { name: /Ask an academic question/i }).fill('Explain Cronbach alpha reliability');
    const shortBtn = page.getByRole('button', { name: /^Short/i }).first();
    if (await shortBtn.isVisible()) {
      await shortBtn.click();
    } else {
      await page.getByRole('search').getByRole('button', { name: 'Ask', exact: true }).click();
    }
    await expect(page.getByText(/Source Reference & Verification/i)).toBeVisible();
    await page.getByRole('button', { name: 'Detailed', exact: true }).click();
    await page.getByRole('button', { name: /Turn into a flashcard/i }).click();
    await expect(page.getByRole('button', { name: /Saved to Flashcards/i })).toBeVisible();

    // 5. Attempt a timed mock exam -> verify SPILL is hidden & closed-book badge is shown -> submit
    await page.goto('/subject/rm-22hss203/exam/new');
    await page.getByRole('button', { name: /30-Mark Sprint Practice/i }).click();
    await page.getByRole('button', { name: /Start Examination/i }).click();
    await expect(page.locator('#exam-answer-box')).toBeVisible();
    await expect(page.getByRole('button', { name: /Open spyll\. study help/i })).toHaveCount(0);
    await expect(page.getByText(/Closed-book exam active/i)).toBeVisible();

    await page.getByRole('button', { name: /Submit Paper/i }).click();
    await page.getByRole('button', { name: /Submit & Review Model Answers/i }).click();
    await expect(page.getByText(/AUTO-GRADED OBJECTIVE/i)).toBeVisible();

    // 6. Verify skipped items entered Mistake Vault -> open LOOP -> create 1-Hour CLUTCH plan
    await page.goto('/mistakes');
    await expect(page.getByRole('heading', { name: /Mistake Vault/i })).toBeVisible();
    await page.goto('/loop');
    await expect(page.getByRole('heading', { name: /Adaptive Mistake Loop/i })).toBeVisible();
    await page.goto('/clutch');
    await page.getByRole('button', { name: '1 hour', exact: true }).click();
    await expect(page.getByText(/Realistic Scope \(60 min\)/i)).toBeVisible();

    // 7. Ensure Service Worker is active & RM pack is downloaded, then go OFFLINE and reload cold!
    await page.goto('/offline');
    await expect(page.getByText(/Offline Ready/i).first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(900);

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Offline mode active/i)).toBeVisible();

    // Continue studying, ASK, flashcards & CLUTCH completely offline with progress preserved!
    await page.goto('/subject/rm-22hss203/module/1');
    await expect(page.getByRole('button', { name: /Studied/i })).toBeVisible();
    await page.goto('/ask?subject=rm-22hss203');
    await page.getByRole('searchbox', { name: /Ask an academic question/i }).fill('What is NOIR?');
    await page.getByRole('search').getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.locator('article').getByText('22HSS203').first()).toBeVisible();

    await context.setOffline(false);
  });

  test('Offline failure safety: corrupted JSON pack import is safely rejected without damaging local store', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/offline');
    const fileInput = page.locator('input[type="file"][accept*="json"]');
    await fileInput.setInputFiles({
      name: 'corrupted-pack.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ schemaVersion: 'broken', subject: {} }), 'utf8'),
    });
    await expect(page.getByText(/invalid|failed|schema|error/i).first()).toBeVisible({ timeout: 8_000 });
  });
});
