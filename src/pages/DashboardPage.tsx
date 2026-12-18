/**
 * Screen 2: Student Dashboard
 * Visual reference: spyll. UI Theme System (Light, Dark, Reading & Stress Mode bento layout).
 * In Stress Mode, calmly simplifies to ONE clear next action, high-priority topics,
 * optional time remaining display, and supportive microcopy — never anxiety-inducing.
 */
import { useMemo,useState } from 'react';
import {REVIEW_PAPERS} from '../lib/paperReviews';
import {LensWelcome} from '../components/LensWelcome';
import {publishedCatalogue} from '../lib/publishedCatalogue';
import { useApp } from '../context/AppContext';
import { Link } from '../lib/router';
import {
  computeExamStatus,
  filterSubjectsByStream,
  getDynamicGreeting,
  getNextPriorityExam,
} from '../lib/timetable';
import { computeSubjectScore } from '../engines/scoreEngine';
import { Icon } from '../components/Icon';
import { StreamSelector } from '../components/StreamSelector';

export default function DashboardPage() {
  const {
    manifest,
    settings,
    updateSettings,
    activePacks,
    progress,
    attempts,
    mistakes,
    flashcardProgress,
    clutchPlans,
  } = useApp();

  const [showMobileExtras,setShowMobileExtras]=useState(false);
  const subjects = manifest?.subjects ?? publishedCatalogue.subjects;
  const announcements=manifest?.announcements??publishedCatalogue.announcements;
  const relevantSubjects = useMemo(
    () => filterSubjectsByStream(subjects, settings.electiveChoice),
    [subjects, settings.electiveChoice]
  );
  const nextExam = useMemo(
    () => getNextPriorityExam(subjects, settings.electiveChoice),
    [subjects, settings.electiveChoice]
  );

  const nextPack = nextExam ? activePacks[nextExam.id] : undefined;
  const nextScore = useMemo(() => {
    if (!nextPack) return null;
    return computeSubjectScore(
      nextPack,
      progress,
      attempts,
      mistakes,
      [...flashcardProgress.values()]
    );
  }, [nextPack, progress, attempts, mistakes, flashcardProgress]);

  const latestSpace=clutchPlans.filter(p=>p.studySpace&&p.tasks.some(t=>!t.completed)).sort((a,b)=>(b.studySpace?.updatedAt??'').localeCompare(a.studySpace?.updatedAt??''))[0];
  const activeExamAttempt = attempts.find((a) => a.phase === 'in_progress');
  const unresolvedCount = mistakes.filter((m) => m.status !== 'mastered').length;
  const isStress = settings.mode === 'stress';
  const greeting = getDynamicGreeting();
  const electiveExamEnded=Date.now()>=Date.parse(REVIEW_PAPERS['nosql-dec-2026'].releaseAt);

  const mascotSrc =
    settings.mode === 'reading'
      ? '/assets/mascots/spyll-mascot-reading.svg'
      : settings.mode === 'stress'
      ? '/assets/mascots/spyll-mascot-clutch.svg'
      : '/assets/mascots/spyll-mascot-blue.svg';

  // STRESS MODE: Calm, simplified, single-priority view
  if (isStress) {
    const highPriorityTopics = nextPack
      ? nextPack.modules
          .flatMap((m) => m.topics)
          .filter((t) => t.priority === 'high' && !progress.studiedTopicIds[t.id])
          .slice(0, 4)
      : [];

    const oneNextAction = activeExamAttempt
      ? {
          label: `Resume ${activeExamAttempt.subjectCode} practice exam`,
          to: `/exam/${activeExamAttempt.id}`,
          detail: 'Your saved answers are safe. Pick up right where you paused.',
        }
      : electiveExamEnded && settings.electiveChoice!=='elective-bp'
      ? {label:'Check the NoSQL answer key',to:'/review/nosql-dec-2026',detail:'Compare suggested answers and estimate your marks. Take it at your own pace.'}
      : unresolvedCount > 0
      ? {
          label: `Review ${unresolvedCount} open mistake${unresolvedCount > 1 ? 's' : ''} in Loop`,
          to: '/loop',
          detail: 'Clearing a few known weak spots is the calmest way to lift your score.',
        }
      : nextScore?.recommendedNextTopic && nextExam
      ? {
          label: `Focus on: ${nextScore.recommendedNextTopic.title}`,
          to: `/subject/${nextExam.id}/module/${nextScore.recommendedNextTopic.moduleNumber}?topic=${encodeURIComponent(nextScore.recommendedNextTopic.id)}&depth=quick`,
          detail: nextScore.recommendedReason,
        }
      : nextExam
      ? {
          label: `Start a calm 30-minute Clutch plan for ${nextExam.shortCode}`,
          to: `/clutch?subject=${nextExam.id}&mins=30`,
          detail: 'One small step at a time.',
        }
      : { label: 'Open Subject Library', to: '/subjects', detail: 'Choose your next subject.' };

    return (
      <div className="stack-lg" style={{ maxWidth: 820 }}>
        <div className="card card-tint-pink stack-md">
          <div className="row-between">
            <div className="stack-sm" style={{ gap: 4 }}>
              <span className="badge badge-pink">
                <Icon name="bolt" size={14} /> Stress Mode · Steady Focus
              </span>
              <h1 className="page-title">One step at a time. You&rsquo;ve got this.</h1>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Everything non-essential is tucked away. Focus only on the single best next move.
              </p>
            </div>
            <img src={mascotSrc} alt="" aria-hidden="true" width={88} height={88} />
          </div>

          {nextExam && (
            <div className="row-between" style={{ paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 750 }}>
                  Next exam: {nextExam.name} ({nextExam.code})
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                  {nextExam.schedule.formattedDate} · {nextExam.schedule.formattedWindow}
                  {settings.stressShowTimer ? ` · ${nextExam.schedule.countdownLabel}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => updateSettings({ stressShowTimer: !settings.stressShowTimer })}
              >
                <Icon name="timer" size={15} />
                {settings.stressShowTimer ? 'Hide time left' : 'Show time left'}
              </button>
            </div>
          )}

          <div className="card stack-sm">
            <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
              Your One Next Action
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{oneNextAction.label}</div>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>{oneNextAction.detail}</p>
            <div className="row-wrap" style={{ paddingTop: 4 }}>
              <Link to={oneNextAction.to} className="btn btn-primary">
                <span>Focus Now</span>
                <Icon name="arrow-right" size={16} />
              </Link>
              {nextExam && (
                <Link to={`/clutch?subject=${nextExam.id}&mins=60`} className="btn btn-secondary">
                  1-Hour Clutch Plan
                </Link>
              )}
            </div>
          </div>
        </div>

        {nextPack && highPriorityTopics.length > 0 && (
          <div className="card stack-sm">
            <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              Essential High-Priority Topics ({nextPack.subject.shortCode})
            </h2>
            {highPriorityTopics.map((t) => (
              <Link
                key={t.id}
                to={`/subject/${nextPack.subject.id}/module/${t.moduleNumber}?topic=${encodeURIComponent(t.id)}&depth=headers`}
                className="card card-compact row-between"
              >
                <div>
                  <div style={{ fontWeight: 700 }}>
                    M{t.moduleNumber}: {t.title}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    ~{t.estimatedMinutes} min · {t.questionIds.length} linked exam questions
                  </div>
                </div>
                <Icon name="arrow-right" size={16} />
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // STANDARD LIGHT / DARK / READING DASHBOARD
  return (
    <div className="stack-lg signature-desk">
      <LensWelcome/>
      <Link to="/review/nosql-dec-2026" className="card card-tint-lavender row-between"><div><strong>NoSQL · December 2026 answer key</strong><p className="page-subtitle" style={{margin:0}}>{electiveExamEnded?'Compare suggested answers for all questions and calculate your estimated marks.':'Post-exam review opens after 12 noon IST on 18 December.'}</p></div><Icon name="arrow-right" size={20}/></Link>
      {electiveExamEnded&&<div className="card card-compact"><strong>Back End Programming · Answer key pending</strong><p className="page-subtitle" style={{margin:0}}>Awaiting the question paper. No answer key has been published yet.</p></div>}
      <Link to="/nosql" className="card card-tint-lavender row-between"><div><strong>{electiveExamEnded?'NoSQL · Study archive':'NoSQL · Last-minute edition'}</strong><p className="page-subtitle" style={{margin:0}}>23CSEDE21 · 18 Dec, 9 AM · All five modules, plan and practice</p></div><Icon name="arrow-right" size={20}/></Link>
      <Link to="/backend" className="card card-tint-mint row-between"><div><strong>{electiveExamEnded?'Back End · Study archive':'Back End · Last-minute edition'}</strong><p className="page-subtitle" style={{margin:0}}>23CSEDE11 · 18 Dec, 9 AM · All five modules, plan and practice</p></div><Icon name="arrow-right" size={20}/></Link>
      <section className="card card-tint-blue stack-sm" aria-label="My Study Spaces"><div className="row-between"><strong>My Study Spaces</strong><Link to="/study-spaces" className="btn btn-secondary btn-sm">View all</Link></div>{latestSpace?<><span>{latestSpace.studySpace?.name} · {latestSpace.tasks.filter(t=>t.completed).length}/{latestSpace.tasks.length} steps done</span><Link to={'/study-spaces?id='+encodeURIComponent(latestSpace.id)} className="btn btn-primary">Continue studying</Link></>:<><p className="page-subtitle" style={{margin:0}}>Create a plan with Lens and continue whenever you're ready.</p><Link to="/study-spaces" className="btn btn-secondary btn-sm">Open study spaces</Link></>}</section>
      <Link to="/review/rm-dec-2026" className="card card-tint-mint row-between"><div><strong>RM December 2026 · Exam review</strong><p className="page-subtitle" style={{margin:0}}>Compare model answers and estimate marks after the exam.</p></div><Icon name="arrow-right" size={20}/></Link>
      {/* Signature study desk */}
      <div className="signature-hero">
        <div className="signature-hero-copy stack-sm">
          <span className="signature-eyebrow signature-hero-kicker">SPYLL. / YOUR STUDY DESK</span>
          <div className="row-wrap">
            <span className="badge badge-cobalt">JAIN CSE Sem V · Dec 2026</span>
            {nextExam && <span className="badge badge-mint">{nextExam.schedule.relativeLabel}</span>}
          </div>
          <h1 className="page-title">
            {settings.mode === 'reading' ? 'Study & Read' : `${greeting}. Ready to decode?`}
          </h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            {nextExam
              ? `Next up: ${nextExam.name} (${nextExam.code}) on ${nextExam.schedule.formattedDate} · ${nextExam.schedule.formattedWindow}`
              : 'Choose a subject below to begin studying offline.'}
          </p>
          <div className="row-wrap signature-hero-actions" style={{ paddingTop: 6 }}>
            {activeExamAttempt && (
              <Link to={`/exam/${activeExamAttempt.id}`} className="btn btn-primary">
                <span>Resume {activeExamAttempt.subjectCode} Exam</span>
                <Icon name="arrow-right" size={16} />
              </Link>
            )}
            {nextExam && (
              <Link
                to={`/subject/${nextExam.id}`}
                className={`btn ${activeExamAttempt ? 'btn-secondary' : 'btn-primary'}`}
              >
                <span>Study {nextExam.shortCode}</span>
                <Icon name="arrow-right" size={16} />
              </Link>
            )}
            {nextExam && (
              <Link to={`/clutch?subject=${nextExam.id}&mins=60`} className="btn btn-soft">
                <Icon name="bolt" size={16} />
                <span>1-Hour Clutch</span>
              </Link>
            )}
            <Link to={nextExam ? `/ask?subject=${nextExam.id}` : '/ask'} className="btn btn-secondary">
              <Icon name="search" size={16} />
              <span>Ask Syllabus</span>
            </Link>
          </div>
        </div>
        <div className="signature-hero-art" aria-hidden="true"><span>01 / DECODE</span><img src={mascotSrc} alt="" width={116} height={116}/><span>LEARN AT YOUR PACE.</span></div>
      </div>

      <nav className="signature-path" aria-label="Quick study actions">
        <Link to={nextExam?`/subject/${nextExam.id}/module/1?depth=zero`:'/subjects'}><span className="signature-path-icon"><Icon name="book" size={21}/></span><span><strong>Learn</strong><small>Understand first</small></span><span aria-hidden="true">↗</span></Link>
        <Link to={nextExam?`/subject/${nextExam.id}/module/1?depth=rapid`:'/subjects'}><span className="signature-path-icon"><Icon name="file" size={21}/></span><span><strong>Revise</strong><small>One-page notes</small></span><span aria-hidden="true">↗</span></Link>
        <Link to={nextExam?`/subject/${nextExam.id}/quiz`:'/subjects'}><span className="signature-path-icon"><Icon name="bolt" size={21}/></span><span><strong>Practise</strong><small>Test your recall</small></span><span aria-hidden="true">↗</span></Link>
        <Link to={nextExam?`/ask?subject=${nextExam.id}`:'/ask'}><span className="signature-path-icon"><Icon name="search" size={21}/></span><span><strong>Ask</strong><small>Clear a doubt</small></span><span aria-hidden="true">↗</span></Link>
      </nav>

      <nav className="mobile-study-essentials" aria-label="Essential study tools"><Link to="/headers" className="card card-compact"><Icon name="file" size={22}/><strong>Headers</strong><small>Quick revision</small></Link><Link to="/mocks" className="card card-compact"><Icon name="graduation" size={22}/><strong>Mock exams</strong><small>Test yourself</small></Link><Link to="/flashcards" className="card card-compact"><Icon name="brain" size={22}/><strong>Flashcards</strong><small>Remember more</small></Link><Link to="/offline" className="card card-compact"><Icon name="upload" size={22}/><strong>Offline</strong><small>Save your subjects</small></Link></nav>
      <button type="button" className="btn btn-secondary mobile-extra-toggle" aria-expanded={showMobileExtras} onClick={()=>setShowMobileExtras(v=>!v)}>{showMobileExtras?'Hide study details':'More study tools & progress'}</button>
      <div className={`dashboard-extra stack-lg${showMobileExtras?' mobile-expanded':''}`}>
      {/* Announcements */}
      {announcements && announcements.length > 0 && (
        <div className="notice-box info">
          <Icon name="bell" size={18} />
          <div>
            <strong>{announcements[0]!.title}</strong> — {announcements[0]!.body}
          </div>
        </div>
      )}

      {/* Bento 4-Card Workspace Grid (matches Visual Reference Board 3) */}
      <div className="grid-2">
        {/* Card 1: Your Progress */}
        <div className="card stack-sm dashboard-progress-card">
          <div className="row-between">
            <div className="row">
              <Icon name="chart" size={18} />
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>Your Progress</h2>
            </div>
            {nextScore && <span className="badge badge-cobalt">{nextScore.syllabusCoveragePct}% studied</span>}
          </div>
          {nextScore ? (
            <>
              <div style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>
                {nextScore.studiedTopics} of {nextScore.totalTopics} topics studied in{' '}
                <strong>{nextScore.subjectName}</strong> · {nextScore.completedAttempts} mock
                attempt{nextScore.completedAttempts === 1 ? '' : 's'}
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${nextScore.syllabusCoveragePct}%` }} />
              </div>
              <div className="row-between" style={{ paddingTop: 4 }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                  {nextScore.recommendedNextTopic
                    ? `Recommended next: ${nextScore.recommendedNextTopic.title}`
                    : 'Keep testing retention.'}
                </span>
                <Link to="/progress" className="btn btn-sm btn-secondary">
                  Analytics
                </Link>
              </div>
            </>
          ) : (
            <><p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>Download your next exam pack to track syllabus coverage and topic mastery.</p><div className="progress-track" aria-hidden="true"/><div className="row-between" style={{paddingTop:4}}><span style={{fontSize:'.82rem',color:'var(--muted)'}}>Your saved progress appears here.</span><Link to="/progress" className="btn btn-sm btn-secondary">Analytics</Link></div></>
          )}
        </div>

        {/* Card 2: Mock Exam */}
        <div className="card card-tint-blue stack-sm">
          <div className="row-between">
            <div className="row">
              <Icon name="graduation" size={18} />
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>Mock Exam</h2>
            </div>
            {nextExam && <span className="badge badge-cobalt">{nextExam.code}</span>}
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>
            Seeded deterministic papers with autosave, timer, model answers, and transparent
            rubric self-assessment.
          </p>
          <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 4 }}>
            <Link
              to={nextExam ? `/subject/${nextExam.id}/exam/new` : '/subjects'}
              className="btn btn-primary btn-sm"
            >
              <span>Configure Mock</span>
              <Icon name="arrow-right" size={15} />
            </Link>
            {nextExam && (
              <Link to={`/subject/${nextExam.id}/bank`} className="btn btn-secondary btn-sm">
                Question Bank
              </Link>
            )}
          </div>
        </div>

        {/* Card 3: Decode Notes & Flashcards */}
        <div className="card card-tint-pink stack-sm">
          <div className="row-between">
            <div className="row">
              <Icon name="file" size={18} />
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>Decode & Recall</h2>
            </div>
            {nextPack && (
              <span className="badge badge-pink">{nextPack.stats.flashcardCount} flashcards</span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>
            Layered module notes (Zero → Quick Revision → Headers Only), formulas, calculators, and
            spaced-repetition flashcards.
          </p>
          <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 4 }}>
            {nextExam && (
              <Link to={`/subject/${nextExam.id}/module/1`} className="btn btn-secondary btn-sm">
                Module Notes
              </Link>
            )}
            <Link to="/flashcards" className="btn btn-secondary btn-sm">
              Flashcards
            </Link>
            {nextExam && nextPack?.formulas.length ? (
              <Link to={`/subject/${nextExam.id}/module/5?tab=formulas`} className="btn btn-secondary btn-sm">
                Formulas & Calcs
              </Link>
            ) : null}
          </div>
        </div>

        {/* Card 4: Adaptive Mistake Loop */}
        <div className="card card-tint-mint stack-sm">
          <div className="row-between">
            <div className="row">
              <Icon name="loop" size={18} />
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>Mistake Loop</h2>
            </div>
            <span className="badge badge-mint">{unresolvedCount} open</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>
            {unresolvedCount > 0
              ? `${unresolvedCount} question${unresolvedCount === 1 ? '' : 's'} queued with concept explanations and alternate variants.`
              : 'No open mistakes yet — attempt a mock exam or mark tricky questions from the bank.'}
          </p>
          <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 4 }}>
            <Link to="/loop" className="btn btn-mint btn-sm">
              <span>Start Loop</span>
              <Icon name="arrow-right" size={15} />
            </Link>
            <Link to="/mistakes" className="btn btn-secondary btn-sm">
              Mistake Vault
            </Link>
          </div>
        </div>
      </div>

      {/* Upcoming Timetable & Elective Stream Switcher */}
      <section className="card stack-md">
        <div className="row-between">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              Your Upcoming Examinations
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.86rem', color: 'var(--muted)' }}>
              Elective stream preference is saved locally. Switch anytime:
            </p>
          </div>
          <StreamSelector compact />
        </div>

        <div className="grid-3">
          {relevantSubjects.map((s) => {
            const st = computeExamStatus(s.examStartIso, s.examEndIso);
            const installed = Boolean(activePacks[s.id]);
            return (
              <Link key={s.id} to={`/subject/${s.id}`} className="card card-compact stack-sm">
                <div className="row-between">
                  <span className="badge badge-cobalt">{s.code}</span>
                  <span className={`badge ${st.status === 'completed' ? 'badge-outline' : 'badge-mint'}`}>
                    {st.countdownLabel}
                  </span>
                </div>
                <div style={{ fontWeight: 800 }}>{s.name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                  {st.formattedDate} · {st.formattedWindow}
                </div>
                <div className="row-between" style={{ fontSize: '0.8rem', paddingTop: 4 }}>
                  <span style={{ color: 'var(--muted)' }}>
                    {s.counts.questions} Qs · {s.counts.modules} modules
                  </span>
                  <span className={`badge ${installed ? 'badge-mint' : 'badge-outline'}`}>
                    {installed ? 'Offline Ready' : 'Tap to load'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      </div>
    </div>
  );
}
