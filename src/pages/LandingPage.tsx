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
import { useState,useSyncExternalStore } from 'react';
import {REVIEW_PAPERS} from '../lib/paperReviews';
import {publishedCatalogue} from '../lib/publishedCatalogue';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { computeExamStatus, filterSubjectsByStream, getNextPriorityExam } from '../lib/timetable';
import { Icon } from '../components/Icon';
import { ModeSwitcher } from '../components/ModeSwitcher';
import { StreamSelector } from '../components/StreamSelector';
import { Wordmark } from '../components/Wordmark';

const desktopQuery='(min-width: 768px)';
function subscribeDesktop(callback:()=>void){const media=window.matchMedia(desktopQuery);media.addEventListener('change',callback);return()=>media.removeEventListener('change',callback)}
function desktopSnapshot(){return window.matchMedia(desktopQuery).matches}
export default function LandingPage() {
  const desktop=useSyncExternalStore(subscribeDesktop,desktopSnapshot,()=>false);
  const { manifest, settings, activePacks, isOnline } = useApp();
  const { navigate } = useRouter();
  const [heroSearch, setHeroSearch] = useState('');

  const subjects = manifest?.subjects ?? publishedCatalogue.subjects;
  const relevantSubjects = desktop?filterSubjectsByStream(subjects, settings.electiveChoice):[];
  const nextExam = desktop?getNextPriorityExam(subjects, settings.electiveChoice):null;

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
          <Link to="/roadmap">Coming soon</Link>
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
        <div className="cloud-scroll-companion" aria-hidden="true"><img src="/assets/mascots/spyll-cloud-guide.svg" width={96} height={62} alt="" loading="lazy" decoding="async"/></div>
        <section className="launch-hero" aria-label="Study with spyll">
          <div className="launch-copy">
            <span className="launch-kicker"><span className="launch-dot"/> JAIN · CSE · SEM 05</span>
            <h1>Your syllabus.<br/> <span>Less serious.</span></h1>
            <p>Study smarter. Stress less. Make your comeback, one concept at a time.</p>
            <div className="launch-actions"><Link to="/dashboard" className="launch-primary">Start studying <Icon name="arrow-right" size={19}/></Link><Link to="/headers" className="launch-secondary">Headers only <Icon name="file" size={17}/></Link></div><div className="row-wrap" style={{gap:6}}><Link to={Date.now()>=Date.parse(REVIEW_PAPERS['nosql-dec-2026'].releaseAt)?'/review/nosql-dec-2026':'/nosql'} className="launch-secondary" style={{alignSelf:"flex-start",fontSize:".84rem"}}>{Date.now()>=Date.parse(REVIEW_PAPERS['nosql-dec-2026'].releaseAt)?'NoSQL · Answer key':'NoSQL · Exam-eve edition'} <Icon name="arrow-right" size={16}/></Link><Link to="/backend" className="launch-secondary" style={{alignSelf:"flex-start",fontSize:".84rem"}}>{Date.now()>=Date.parse(REVIEW_PAPERS['nosql-dec-2026'].releaseAt)?'Back End · Key pending':'Back End · Exam-eve edition'} <Icon name="arrow-right" size={16}/></Link></div>
            <form className="launch-search" onSubmit={handleSearch} role="search"><Icon name="search" size={19}/><input type="search" aria-label="Ask or search your syllabus" placeholder="Stuck on a concept?" value={heroSearch} onChange={e=>setHeroSearch(e.target.value)}/><button type="submit" aria-label="Ask syllabus"><Icon name="arrow-right" size={18}/></button></form>
            <span className="launch-trust">No sign-up. Offline-ready. Your course, your pace.</span>
          </div>
          <div className="launch-art" aria-hidden="true">
            <span className="launch-art-index">FIELD NOTES / 001</span>
            <div className="launch-art-orbit"/><div className="launch-orbit-cloud" aria-hidden="true"><img src="/assets/mascots/spyll-cloud-guide.svg" alt="" width={108} height={70} decoding="async"/></div><svg className="launch-hero-doodles" viewBox="0 0 420 300" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M25 85q20-32 61-19m-14-10 14 10-16 8M303 238q33-24 70-7m-15-14 15 14-17 6M40 198v22m-11-11h22M345 50v21m-10-11h20"/><path d="M26 130l10 6-10 6-6-6zM365 150l8 10-8 10-8-10z"/></svg><span className="launch-art-note">brain loading...</span><div className="launch-art-sticker">NO<br/>PANIC.</div>
            <img src="/assets/mascots/spyll-hero-mascot-books.svg" className="launch-mascot" alt="" width={420} height={266} fetchPriority="high" decoding="async"/>
            <span className="launch-art-caption">THE COMEBACK CLUB <span>✳</span></span>
          </div>
        </section>
        {desktop&&<div className="launch-stats launch-desktop-only" aria-label="Published study library">
          <div><strong>{subjects.reduce((n,s)=>n+s.counts.questions,0)}</strong><span>Practice questions</span></div><div><strong>{subjects.reduce((n,s)=>n+(s.counts.mcqs??0),0)}</strong><span>MCQs</span></div><div><strong>{subjects.reduce((n,s)=>n+s.counts.flashcards,0)}</strong><span>Flashcards</span></div><div><strong>{subjects.length}</strong><span>Subjects</span></div>
        </div>}
        {nextExam&&<Link to={`/subject/${nextExam.id}`} className="launch-next launch-desktop-only"><div><span className="launch-kicker">NEXT EXAM / {nextExam.schedule.relativeLabel}</span><strong>{nextExam.name}</strong><small>{nextExam.schedule.formattedDate} · {nextExam.schedule.formattedWindow}</small></div><Icon name="arrow-right" size={22}/></Link>}
        <section className="launch-tools" aria-label="Explore learning tools">
          <div className="launch-section-title"><span className="launch-kicker">02 / THE STUDY KIT</span><h2>Pick your move.</h2></div>
          <div className="launch-tools-grid">
            <Link to="/subjects" className="launch-tool launch-tool-pink"><span className="launch-tool-index">01 / LEARN</span><div className="move-art move-art-learn" aria-hidden="true"><svg viewBox="0 0 240 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10 24q20-12 42 2m-10-12 10 12-14 4M190 20v20m-10-10h20"/></svg><img src="/assets/mascots/spyll-mascot-reading.svg" alt="" width={180} height={114} loading="lazy" decoding="async"/></div><h3>Decode it.</h3><p>Simple explanations, visual lessons and topic videos.</p><Icon name="arrow-right" size={18}/></Link>
            <Link to="/headers" className="launch-tool launch-tool-mint"><span className="launch-tool-index">02 / REVISE</span><div className="move-art move-art-revise" aria-hidden="true"><svg viewBox="0 0 240 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 24h40M10 38h26M198 16l-14 23h14l-9 25 30-33h-15l11-15z"/></svg><img src="/assets/mascots/spyll-mascot-clutch.svg" alt="" width={180} height={114} loading="lazy" decoding="async"/></div><h3>Skip the fluff.</h3><p>Headers only and quick revision for your next exam.</p><Icon name="arrow-right" size={18}/></Link>
            <Link to="/loop" className="launch-tool launch-tool-blue"><span className="launch-tool-index">03 / PRACTISE</span><div className="move-art move-art-practise" aria-hidden="true"><svg viewBox="0 0 240 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 80l10 10 20-25M196 15a16 16 0 1 0 0 32a16 16 0 1 0 0-32"/></svg><img src="/assets/mascots/spyll-practise-v2.svg" alt="" width={180} height={114} loading="lazy" decoding="async"/></div><h3>Miss. Retry. Win.</h3><p>MCQs, mock exams and the adaptive mistake loop.</p><Icon name="arrow-right" size={18}/></Link>
            <Link to="/ask" className="launch-tool launch-tool-lavender"><span className="launch-tool-index">04 / ASK</span><div className="move-art move-art-ask" aria-hidden="true"><svg viewBox="0 0 240 120" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 10h48v30H28L15 50V40H5zM190 17h29v27h-8l-8 10V44h-13z"/></svg><img src="/assets/mascots/spyll-ask-v2.svg" alt="" width={180} height={114} loading="lazy" decoding="async"/></div><h3>Clear the doubt.</h3><p>Answers grounded in your published course library.</p><Icon name="arrow-right" size={18}/></Link>
          </div>
        </section>
        {!desktop&&<section className="launch-mobile-finale" aria-labelledby="launch-finale-title"><span className="launch-kicker">03 / YOUR COMEBACK</span><img className="launch-finale-mascot" src="/assets/mascots/spyll-campus-v2.svg" alt="" width={112} height={112} loading="lazy" decoding="async"/><h2 id="launch-finale-title">Less panic.<br/>More progress.</h2><div className="campus-mobile-ticket"><span className="launch-kicker">CAMPUS EDITION / 001</span><strong>JAIN University</strong><span>B.Tech CSE · Semester 05</span><div className="campus-mobile-subjects">{subjects.map(subject=><span key={subject.id}>{subject.shortCode}</span>)}</div><small>More semesters &amp; campuses coming soon.</small></div><div className="launch-mobile-stats" aria-label="Published study library"><div><strong>{subjects.reduce((n,s)=>n+s.counts.questions,0)}</strong><small>Questions</small></div><div><strong>{subjects.reduce((n,s)=>n+s.counts.flashcards,0)}</strong><small>Flashcards</small></div><div><strong>{subjects.length}</strong><small>Subjects</small></div></div><Link to="/dashboard" className="launch-primary">Enter study desk <Icon name="arrow-right" size={19}/></Link><Link to="/subjects" className="launch-finale-link">Explore the subject library</Link><Link to="/roadmap" className="launch-finale-link">See what’s coming soon ↗</Link><small className="launch-finale-disclaimer">Independent student-built initiative. Not affiliated with JAIN University.</small></section>}
        {desktop&&<><section id="availability" className="campus-edition launch-desktop-only" aria-labelledby="availability-title">
          <div className="campus-edition-heading"><span className="launch-kicker">03 / SPYLL. CAMPUS EDITIONS</span><h2 id="availability-title">Your campus.<br/>Your comeback.</h2><p>One campus at a time. More editions are in the works.</p></div>
          <div className="campus-edition-ticket"><div className="campus-ticket-main"><span className="campus-live">AVAILABLE NOW</span><h3>JAIN University</h3><p>B.Tech CSE · Batch 2024 · Semester 05</p><div className="campus-subject-list">{subjects.map(subject=><Link key={subject.id} to={'/subject/'+subject.id}><span>{subject.shortCode}</span><span>{subject.name}</span><Icon name="arrow-right" size={15}/></Link>)}</div><Link className="launch-primary" to="/subjects">Explore this edition <Icon name="arrow-right" size={18}/></Link></div><div className="campus-ticket-art" aria-hidden="true"><span>EDITION 001</span><img src="/assets/mascots/spyll-campus-v2.svg" alt="" width={220} height={140} loading="lazy" decoding="async"/><strong>STUDY<br/>LOCAL.</strong></div></div>
          <div className="campus-coming"><strong>Next editions</strong><span>More JAIN semesters · Other campuses</span><span>Coming soon</span></div>
        </section>

        {/* Four One-Click Modes */}
        <section id="modes" className="landing-modes-section launch-desktop-only">
          <h2>Four one-click modes.</h2>
          <p>
            Switch your study environment in a tap without ever losing an active exam, scroll
            position, or saved notes.
          </p>
          <ModeSwitcher />
        </section>

        {/* Authoritative December 2026 Examination Schedule */}
        <section id="timetable" className="landing-timetable-section launch-desktop-only">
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
        </section></>}
      </main>

      {/* Oversized Brand Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <img
            src="/assets/logos/spyll-wordmark-pink.svg"
            alt="spyll."
            className="landing-footer-wordmark" loading="lazy" decoding="async"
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
                <li><Link to="/updates">You spilled. We built.</Link></li><li><Link to="/roadmap">Coming soon</Link></li>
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
            <span>Offline-first study · Source-grounded answers</span>
            <span>© 2026 spyll. · <a href="https://spylean.vercel.app/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline', fontWeight: 700 }}>Built by SPYLEAN ↗</a></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
