/**
 * Screen 1: Landing Page & Examination Overview
 * Visual source of truth: supplied Bolty-inspired editorial homepage reference.
 * - Pink spyll. SVG wordmark, clean nav (no pricing), Cobalt CTA
 * - Bold editorial headline "Tomorrow's exam. Today's comeback." + pink underline SVG
 * - Local syllabus search pill
 * - Dynamic Asia/Kolkata next-exam strip + elective stream switcher
 * - Hero mascot peeking over 4 pastel sticky-note cards with paper tape & micro-graphics
 * - Interactive "Four one-click modes." segmented bar
 * - Oversized Cobalt #1460FF footer with large pink spyll. SVG wordmark
 */
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { computeExamStatus, filterSubjectsByStream, getNextPriorityExam } from '../lib/timetable';
import { Icon } from '../components/Icon';
import { ModeSwitcher } from '../components/ModeSwitcher';
import { StreamSelector } from '../components/StreamSelector';
import { Wordmark } from '../components/Wordmark';

export default function LandingPage() {
  const { manifest, settings, activePacks, isOnline } = useApp();
  const { navigate } = useRouter();
  const [heroSearch, setHeroSearch] = useState('');

  const subjects = manifest?.subjects ?? [];
  const relevantSubjects = filterSubjectsByStream(subjects, settings.electiveChoice);
  const nextExam = getNextPriorityExam(subjects, settings.electiveChoice);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    if (trimmed.length >= 2) {
      navigate(`/ask?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/ask');
    }
  };

  return (
    <div className="landing-page">
      <a href="#landing-main" className="skip-link">
        Skip to content
      </a>

      {!isOnline && (
        <div className="offline-banner" role="status">
          <Icon name="bolt" size={15} />
          <span>Offline mode — open any downloaded subject to continue preparing.</span>
        </div>
      )}

      {/* Top Navigation */}
      <header className="landing-nav">
        <Link to="/" aria-label="spyll. home">
          <Wordmark mode={settings.mode} height={30} />
        </Link>

        <nav className="landing-nav-links" aria-label="Primary">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/ask">Ask Syllabus</Link>
          <Link to="/subjects">Subjects</Link>
          <a href="#availability">Availability</a>
          <a href="#modes">Modes</a>
          <a href="#timetable">Dec 2026 Schedule</a>
        </nav>

        <Link to="/dashboard" className="btn btn-primary btn-sm">
          <span>Start studying</span>
          <Icon name="arrow-right" size={16} />
        </Link>
      </header>

      <main id="landing-main">
        <section className="pocket-landing" aria-label="Study with spyll">
          <div className="pocket-hero">
            <span className="pocket-cohort"><Icon name="graduation" size={15}/> JAIN University · CSE · Sem 5</span>
            <h1>Your syllabus.<br/><span>Decoded.</span></h1>
            <p>Your exam preparation companion. Learn from zero, understand difficult concepts, and practice your actual syllabus.</p>
            <img className="pocket-mascot" src="/assets/mascots/spyll-hero-mascot-books.svg" alt="" width={190} height={121}/>
            <Link to="/dashboard" className="btn btn-primary pocket-start">Start studying <Icon name="arrow-right" size={18}/></Link>
            <Link to="/subjects" className="btn btn-secondary pocket-start">Explore subjects</Link>
            <div className="pocket-trust">No sign-up · Offline-ready · No AI model</div>
          </div>
          {nextExam&&<Link to={`/subject/${nextExam.id}`} className="card pocket-exam"><span className="badge badge-cobalt">Next exam · {nextExam.schedule.relativeLabel}</span><strong>{nextExam.name}</strong><span>{nextExam.schedule.formattedDate} · {nextExam.schedule.formattedWindow}</span><span className="pocket-exam-arrow" aria-hidden="true">→</span></Link>}
          <section className="pocket-intro" aria-labelledby="pocket-intro-title"><span className="pocket-section-kicker">BUILT FOR THE WAY YOU STUDY</span><h2 id="pocket-intro-title">From blank mind to exam-ready.</h2><p>One place for the notes, questions, explanations and revision tools you need. Even when you have only 30 minutes left.</p><div className="pocket-learning-steps"><Link to="/subjects" className="pocket-step"><span className="pocket-step-icon pocket-step-pink"><Icon name="book" size={20}/></span><div><strong>Understand first.</strong><small>Beginner lessons, concept diagrams and worked examples.</small></div><Icon name="arrow-right" size={16}/></Link><Link to="/loop" className="pocket-step"><span className="pocket-step-icon pocket-step-mint"><Icon name="loop" size={20}/></span><div><strong>Practice. Retry. Improve.</strong><small>MCQs, mock exams and a mistake loop that helps you revisit weak areas.</small></div><Icon name="arrow-right" size={16}/></Link><Link to="/clutch" className="pocket-step"><span className="pocket-step-icon pocket-step-blue"><Icon name="timer" size={20}/></span><div><strong>Make every minute count.</strong><small>Time-based study plans and a Study With Me focus room.</small></div><Icon name="arrow-right" size={16}/></Link></div></section>
          <section className="pocket-quick" aria-label="Quick learning tools"><h2>Pick your next move.</h2><div className="pocket-tools">
            <Link to="/ask" className="card card-tint-blue"><Icon name="search" size={20}/><strong>Ask spyll.</strong><small>Exam syllabus only</small></Link>
            <Link to={nextExam?`/subject/${nextExam.id}/quiz`:'/subjects'} className="card card-tint-pink"><Icon name="bolt" size={20}/><strong>MCQ practice</strong><small>Test yourself</small></Link>
            <Link to="/clutch" className="card card-tint-mint"><Icon name="timer" size={20}/><strong>Study plan</strong><small>Make time count</small></Link>
            <Link to="/flashcards" className="card card-tint-lavender"><Icon name="brain" size={20}/><strong>Flashcards</strong><small>Recall faster</small></Link>
          </div></section>
          <section className="pocket-library" aria-label="Current subject library"><div><span className="pocket-section-kicker">AVAILABLE NOW</span><h2>JAIN · Semester 5</h2><p>Research Methodology, BCST, Back End Programming and NoSQL.</p></div>{subjects.length>0&&<div className="pocket-library-stats"><span><strong>{subjects.reduce((n,s)=>n+s.counts.questions,0)}</strong> questions</span><span><strong>{subjects.reduce((n,s)=>n+(s.counts.mcqs??0),0)}</strong> MCQs</span><span><strong>{subjects.reduce((n,s)=>n+s.counts.flashcards,0)}</strong> flashcards</span></div>}<Link to="/subjects" className="btn btn-secondary pocket-start">Open subject library <Icon name="arrow-right" size={16}/></Link><p className="pocket-availability">B.Tech CSE · Third Year. Other years, semesters and colleges coming soon.</p></section>
        </section>
        {/* Hero */}
        <section className="landing-hero desktop-landing-section">
          <div className="landing-eyebrow">
            <Icon name="graduation" size={15} />
            <span>Exclusively for JAIN University students.</span>
          </div>

          <h1 className="landing-h1">
            Tomorrow&rsquo;s exam.{' '}
            <span>Today&rsquo;s </span>
            <span className="landing-underline-wrap">
              comeback.
              <img
                src="/assets/decorations/underline-pink.svg"
                alt=""
                aria-hidden="true"
                className="landing-underline-svg"
              />
            </span>
          </h1>

          <p className="landing-subtitle">
            <strong>Understand your subjects. Master your mistakes. Prepare with confidence.</strong>{' '}
            Your syllabus, decoded into structured notes, instant offline ASK answers, mock exams,
            and adaptive mistake loops. Start learning without creating an account; download a subject to study offline.
          </p>

          {/* Local Search & Instant ASK Bar */}
          <form className="landing-search-form" onSubmit={handleSearch} role="search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Exam question or study plan (e.g. 30 minutes for RM Module 1)"
              aria-label="Ask or search your syllabus"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
            />
            <button type="submit" className="landing-search-submit" aria-label="Ask syllabus">
              <Icon name="arrow-right" size={18} />
            </button>
          </form>

          <div className="stack-sm" style={{fontSize:'0.84rem',marginTop:8}}><strong>Only your exam syllabus. No general-purpose AI.</strong><span style={{color:'var(--muted)'}}>JAIN · B.Tech CSE · Semester 5. Answers from available academic packs, plus time-based revision plans.</span><div className="row-wrap"><Link to="/ask?q=I%20have%2030%20minutes%20to%20prepare%20Module%201" className="btn btn-sm btn-secondary">30-minute module revision</Link><Link to="/ask?q=Make%20a%201%20hour%20study%20plan%20for%20the%20whole%20syllabus" className="btn btn-sm btn-secondary">Whole syllabus plan</Link></div></div>
          {/* Dynamic Next Priority Examination Strip */}
          {nextExam && (
            <div className="landing-next-exam-strip">
              <div className="stack-sm" style={{ gap: 4 }}>
                <div className="row-wrap" style={{ gap: 8 }}>
                  <span className="badge badge-cobalt">Next Priority · {nextExam.code}</span>
                  <span className="badge badge-mint">{nextExam.schedule.relativeLabel}</span>
                  {activePacks[nextExam.id] && (
                    <span className="badge badge-outline">Offline Ready</span>
                  )}
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>{nextExam.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  {nextExam.schedule.formattedDate} · {nextExam.schedule.formattedWindow} ·{' '}
                  <strong>{nextExam.schedule.countdownLabel}</strong>
                </div>
              </div>
              <div className="row-wrap">
                <Link to={`/subject/${nextExam.id}`} className="btn btn-primary">
                  <span>Open {nextExam.shortCode}</span>
                  <Icon name="arrow-right" size={16} />
                </Link>
                <Link to={`/clutch?subject=${nextExam.id}`} className="btn btn-secondary">
                  <Icon name="bolt" size={16} />
                  <span>1-Hr Clutch</span>
                </Link>
              </div>
            </div>
          )}
        </section>

        <section id="availability" className="landing-timetable-section desktop-landing-section" aria-labelledby="availability-title">
          <div className="card stack-md">
            <div>
              <h2 id="availability-title" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>Currently available.</h2>
              <p style={{ margin: '4px 0 0', color: 'var(--muted)' }}>Starting with JAIN. More undergraduate resources coming soon.</p>
            </div>
            <div className="grid-3">
              <Link to="/subjects" className="card card-compact stack-sm card-tint-mint">
                <span className="badge badge-mint">Available now</span>
                <strong>JAIN University</strong>
                <span> B.Tech CSE · Third Year · Semester 5</span>
                <span>Batch 2024 · Back End Programming and NoSQL</span>
                <span>{subjects.length > 0 ? `${subjects.length} published subjects · Explore subjects →` : 'Explore subjects →'}</span>
              </Link>
              <div className="card card-compact stack-sm">
                <span className="badge badge-outline">Coming soon</span>
                <strong>Other years &amp; semesters</strong>
                <span>More JAIN academic resources.</span>
              </div>
              <div className="card card-compact stack-sm">
                <span className="badge badge-outline">Coming soon</span>
                <strong>Other colleges</strong>
                <span>More undergraduate communities.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Mascot + 4 Sticky-Note Engine Cards */}
        <section className="landing-mascot-stage desktop-landing-section" aria-label="Core learning engines">
          <img
            src="/assets/mascots/spyll-hero-mascot-books.svg"
            alt="spyll. mascot peeking over study books"
            className="landing-mascot-img"
            width={320}
            height={203}
          />

          <div className="sticky-grid">
            <Link
              to={nextExam ? `/subject/${nextExam.id}/module/1` : '/subjects'}
              className="sticky-card card-tint-pink"
            >
              <img src="/assets/decorations/paper-tape.svg" alt="" aria-hidden="true" className="sticky-tape" />
              <div className="row">
                <span className="badge badge-pink">
                  <Icon name="book" size={14} /> Study
                </span>
              </div>
              <h3>Decode modules.</h3>
              <p>
                Learn from zero to exam-ready with simple explanations, answer headers, formulas, and
                worked calculators.
              </p>
              <img src="/assets/decorations/squiggle-pink.svg" alt="" aria-hidden="true" className="sticky-deco" />
            </Link>

            <Link to="/loop" className="sticky-card card-tint-blue">
              <img src="/assets/decorations/paper-tape.svg" alt="" aria-hidden="true" className="sticky-tape" />
              <div className="row">
                <span className="badge badge-cobalt">
                  <Icon name="loop" size={14} /> Practice
                </span>
              </div>
              <h3>Loop mistakes.</h3>
              <p>
                Missed, skipped, or low-confidence answers automatically become targeted revision sets
                with alternate questions.
              </p>
              <img src="/assets/decorations/rays-cobalt.svg" alt="" aria-hidden="true" className="sticky-deco" />
            </Link>

            <Link to="/clutch" className="sticky-card card-tint-mint">
              <img src="/assets/decorations/paper-tape.svg" alt="" aria-hidden="true" className="sticky-tape" />
              <div className="row">
                <span className="badge badge-mint">
                  <Icon name="bolt" size={14} /> Revise
                </span>
              </div>
              <h3>Clutch last-minute prep.</h3>
              <p>
                Pick 15 minutes, 1 hour, or a full day to get a realistic, prerequisite-aware study
                sequence with built-in breaks.
              </p>
              <img src="/assets/decorations/growth-arrow-mint.svg" alt="" aria-hidden="true" className="sticky-deco" />
            </Link>

            <Link to="/flashcards" className="sticky-card card-tint-lavender">
              <img src="/assets/decorations/paper-tape.svg" alt="" aria-hidden="true" className="sticky-tape" />
              <div className="row">
                <span className="badge badge-lavender">
                  <Icon name="brain" size={14} /> Remember
                </span>
              </div>
              <h3>Recall faster.</h3>
              <p>
                Spaced-repetition flashcards for definitions, formulas, and 2-mark rapid recall that
                work cleanly in airplane mode.
              </p>
              <img src="/assets/decorations/sparkle-cobalt.svg" alt="" aria-hidden="true" className="sticky-deco" />
            </Link>
          </div>
        </section>

        <section className="landing-timetable-section desktop-landing-section" aria-label="Explore learning tools"><div className="card stack-md"><h2 style={{margin:0,fontSize:'1.35rem'}}>From first revision to exam day.</h2><p style={{margin:0,color:'var(--muted)'}}>Read, ask, test, learn from mistakes and track progress. Every tool connects to your downloaded syllabus.</p><div className="grid-3">
          <Link to="/ask" className="card card-compact stack-sm card-tint-blue"><strong>ASK · Syllabus answers</strong><span>Understand concepts in your preferred answer format.</span></Link>
          <Link to={nextExam ? `/subject/${nextExam.id}/quiz` : '/subjects'} className="card card-compact stack-sm card-tint-pink"><strong>MCQ Quick Practice</strong><span>{subjects.reduce((sum,s)=>sum+(s.counts.mcqs??0),0)} supplementary MCQs · Learn as You Go or timed.</span></Link>
          <Link to={nextExam ? `/subject/${nextExam.id}/exam/new` : '/subjects'} className="card card-compact stack-sm"><strong>EXAM · Mock papers</strong><span>Test your preparation with realistic formats.</span></Link>
          <Link to="/progress" className="card card-compact stack-sm card-tint-mint"><strong>SCORE · Your progress</strong><span>See actual learning activity and weak topics.</span></Link>
          <Link to="/offline" className="card card-compact stack-sm"><strong>VAULT · Offline learning</strong><span>Download once. Study without connectivity.</span></Link>
          <Link to="/subjects" className="card card-compact stack-sm card-tint-lavender"><strong>Explore all subjects</strong><span>Open the complete current semester library.</span></Link>
        </div></div></section>

        {/* Four One-Click Modes */}
        <section id="modes" className="landing-modes-section desktop-landing-section">
          <h2>Four one-click modes.</h2>
          <p>
            Switch your study environment in a tap without ever losing an active exam, scroll
            position, or saved notes.
          </p>
          <ModeSwitcher />
        </section>

        {/* Authoritative December 2026 Examination Schedule */}
        <section id="timetable" className="landing-timetable-section desktop-landing-section">
          <div className="card stack-md">
            <div className="row-between">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>
                  December 2026 CSE / CSETWO Timetable
                </h2>
                <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
                  Select your elective stream to personalize your schedule (all times in Asia/Kolkata).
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
                        {st.relativeLabel}
                      </span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{s.name}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      {st.formattedDate} · {st.formattedWindow}
                    </div>
                    <div className="row-between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {s.counts.questions} Qs · {s.counts.topics} topics
                      </span>
                      <span className={`badge ${installed ? 'badge-mint' : 'badge-outline'}`}>
                        {installed ? 'Offline Ready' : 'Download'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Oversized Brand Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <img
            src="/assets/logos/spyll-wordmark-pink.svg"
            alt="spyll."
            className="landing-footer-wordmark"
          />

          <div className="landing-footer-cols">
            <div>
              <h4>Study Engines</h4>
              <ul>
                <li><Link to="/dashboard">Student Dashboard</Link></li>
                <li><Link to="/subjects">Subject Library</Link></li>
                <li><Link to="/clutch">Clutch Planner</Link></li>
                <li><Link to="/loop">Adaptive Mistake Loop</Link></li>
              </ul>
            </div>
            <div>
              <h4>Active Exams</h4>
              <ul>
                <li><Link to="/subject/rm-22hss203">Research Methodology (22HSS203)</Link></li>
                <li><Link to="/subject/bcst-22hss101">BCST (22HSS101)</Link></li>
                <li><Link to="/subject/bp-23csede11">Back End Programming (23CSEDE11)</Link></li>
                <li><Link to="/subject/dmnd-23csede21">NoSQL Data Modelling (23CSEDE21)</Link></li>
              </ul>
            </div>
            <div>
              <h4>Offline & System</h4>
              <ul>
                <li><Link to="/offline">Offline Downloads</Link></li>
                <li><Link to="/progress">Score & Mastery</Link></li>
                <li><Link to="/updates">You spilled. We built.</Link></li>
                <li><Link to="/settings">Settings & Backup</Link></li>
              </ul>
            </div>
            <div>
              <h4>About This Release</h4>
              <ul>
                <li>JAIN (Deemed-to-be University)</li>
                <li>B.Tech CSE · Batch 2024 · Sem V</li>
                <li>Build once. Publish every exam season.</li>
                <li>An independent student-built initiative for JAIN University students.</li>
                <li>Not officially affiliated with or endorsed by the university.</li>
              </ul>
            </div>
          </div>

          <p className="pocket-footer-disclaimer">Independent student-built initiative. Not officially affiliated with JAIN University.</p>
          <div className="landing-footer-bottom">
            <span>spyll. — Your syllabus. Decoded. Don&rsquo;t just pass. Understand. Excel.</span>
            <span>On-device privacy · Offline-first PWA · Zero runtime AI</span>
            <span>© 2026 spyll. · <a href="https://spylean.vercel.app/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline', fontWeight: 700 }}>Built by SPYLEAN ↗</a></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
