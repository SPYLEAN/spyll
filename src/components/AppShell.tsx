/**
 * Responsive Student Application Shell:
 * - Desktop: Left sidebar (collapsible in Reading Mode) + top bar with ModeSwitcher & Search
 * - Mobile: Sticky header + native-app-like 5-tab bottom nav + expandable drawer for secondary screens
 * - Stress Mode: Simplified navigation showing only essential study destinations
 */
import React, { useEffect, useState } from 'react';
import {useModalFocus} from '../lib/useModalFocus';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { Icon, type IconName } from './Icon';
import { ModeSwitcher } from './ModeSwitcher';
import { Wordmark } from './Wordmark';
import {requestGuide} from '../engines/guideV2';
import {LensCharacter} from './LensCompanion';
import { openStudyHelp } from './SpillLauncher';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  badgeCount?: number;
  essential?: boolean;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { settings, isOnline, storageError, mistakes, attempts, activePacks, setSearchOpen } = useApp();
  const { pathname } = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studyHelpOpen,setStudyHelpOpen]=useState(false);
  useEffect(()=>{const update=(e:Event)=>setStudyHelpOpen(Boolean((e as CustomEvent<boolean>).detail));window.addEventListener('spyll:study-help-state',update);return()=>window.removeEventListener('spyll:study-help-state',update)},[]);

  const unresolvedMistakes = mistakes.filter((m) => m.status !== 'mastered').length;
  const activeExam = attempts.find((a) => a.phase === 'in_progress');
  const isClosedBookExamActive = Boolean(
    activeExam?.timed && pathname.startsWith('/exam/') && !pathname.endsWith('/results')
  );
  const isExamRoute = pathname.startsWith('/exam/') && !pathname.endsWith('/results');
  const subjectMatch=pathname.match(/^\/subject\/([^/]+)(?:\/|$)/);
  const mocksTo=subjectMatch?'/mocks?subject='+encodeURIComponent(subjectMatch[1]!):'/mocks';
  const headersTo=subjectMatch?'/headers?subject='+encodeURIComponent(subjectMatch[1]!):'/headers';
  useEffect(()=>setMobileMenuOpen(false),[pathname]);
  const mobileMenuRef=useModalFocus(mobileMenuOpen,()=>setMobileMenuOpen(false));
  const isStress = settings.mode === 'stress';
  const isReading = settings.mode === 'reading';
  useEffect(()=>{if(!isReading)setSidebarCollapsed(false)},[isReading]);

  const primaryNav: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: 'home', essential: true },
    { to: '/ask', label: 'Ask Lens', icon: 'search', essential: true },
    { to: '/subjects', label: 'Subjects', icon: 'library', essential: true },
    { to: headersTo, label: 'Headers Only', icon: 'file', essential: true },
    { to: mocksTo, label: 'Mock Exams', icon: 'graduation', essential: true },
    { to: '/study-spaces', label: 'My Study Spaces', icon: 'book', essential: true },
    { to: '/clutch', label: 'Clutch Planner', icon: 'bolt', essential: true },
    { to: '/loop', label: 'Mistake Loop', icon: 'loop', badgeCount: unresolvedMistakes, essential: true },
    { to: '/mistakes', label: 'Mistake Vault', icon: 'target', essential: false },
    { to: '/flashcards', label: 'Flashcards', icon: 'brain', essential: false },
    { to: '/progress', label: 'Score & Mastery', icon: 'chart', essential: false },
  ];

  const utilityNav: NavItem[] = [
    { to: '/offline', label: 'Offline Downloads', icon: 'upload' },
    { to: '/settings', label: 'Settings & Backup', icon: 'settings' },
  ];

  const visiblePrimary = isStress ? primaryNav.filter((n) => n.essential) : primaryNav;
  const mobileMenuItems = isStress ? visiblePrimary : [...primaryNav, ...utilityNav];
  const isActive = (to: string) => {const path=to.split('?')[0]!;return pathname === path || (path !== '/' && pathname.startsWith(path + '/'));};

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}${isExamRoute?' is-exam-route':''}${isStress?' is-stress-mode':''}`}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside className="app-sidebar" aria-label="Main navigation">
        <div className="row-between" style={{ padding: '0 6px' }}>
          <Link to="/" aria-label="spyll. home">
            <Wordmark mode={settings.mode} height={26} />
          </Link>
          {isReading && (
            <button
              type="button"
              className="btn-icon"
              aria-label="Hide sidebar for distraction-free reading"
              title="Collapse sidebar"
              onClick={() => setSidebarCollapsed(true)}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>

        {!isClosedBookExamActive&&<Link to={headersTo} className={`sidebar-revision-entry${isActive('/headers')?' active':''}`} ariaCurrent={isActive('/headers')?'page':undefined} aria-label="Headers Only"><span className="sidebar-revision-icon"><Icon name="file" size={20}/></span><span className="sidebar-revision-copy"><strong>Headers Only</strong><small>Last-minute revision</small></span><Icon name="arrow-right" size={15}/></Link>}

        {!isClosedBookExamActive&&<Link to={mocksTo} className={`sidebar-revision-entry sidebar-mock-entry${isActive('/mocks')?' active':''}`} ariaCurrent={isActive('/mocks')?'page':undefined} aria-label="Mock Exams"><span className="sidebar-revision-icon"><Icon name="graduation" size={20}/></span><span className="sidebar-revision-copy"><strong>Mock Exams</strong><small>Five papers per subject</small></span><Icon name="arrow-right" size={15}/></Link>}
        {activeExam && (
          <Link
            to={`/exam/${activeExam.id}`}
            className="card card-compact card-tint-pink"
            style={{ padding: '10px 12px' }}
          >
            <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase' }}>
              Active Exam Saved
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{activeExam.subjectCode}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Resume without losing answers</div>
          </Link>
        )}

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">{isStress ? 'Focus Path' : 'Study tools'}</div>
          {visiblePrimary.filter(item=>item.label!=='Headers Only'&&item.label!=='Mock Exams').map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`sidebar-link${isActive(item.to) ? ' active' : ''}`}
              ariaCurrent={isActive(item.to) ? 'page' : undefined}
            >
              <Icon name={item.icon} size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badgeCount !== undefined && item.badgeCount > 0 && (
                <span className="badge badge-pink">{item.badgeCount}</span>
              )}
            </Link>
          ))}

          {!isStress && (
            <>
              <div className="sidebar-section-label" style={{ marginTop: 10 }}>
                System
              </div>
              {utilityNav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link${isActive(item.to) ? ' active' : ''}`}
                  ariaCurrent={isActive(item.to) ? 'page' : undefined}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </>
          )}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)' }} className="stack-sm">
          <Link
            to="/offline"
            className="sidebar-link"
            style={{ fontSize: '0.82rem', justifyContent: 'space-between', background: 'var(--surface-alt)' }}
          >
            <span className="row" style={{ gap: 7 }}>
              <Icon name={isOnline ? 'check-circle' : 'bolt'} size={15} />
              <span>{isOnline ? 'Offline Ready' : 'Offline Mode'}</span>
            </span>
            <span className="badge badge-mint" style={{ fontSize: '0.7rem' }}>
              {Object.keys(activePacks).length}/4
            </span>
          </Link>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="app-mobile-header">
        <div className="row mobile-header-brand">
          {subjectMatch&&pathname!==`/subject/${subjectMatch[1]}`&&<Link to={`/subject/${subjectMatch[1]}`} className="btn-icon" aria-label="Back to subject"><span aria-hidden="true">←</span></Link>}
          <Link to="/" aria-label="spyll. home"><Wordmark mode={settings.mode} height={24}/></Link>
        </div>
        <div className="row mobile-header-actions" style={{ gap: 6 }}>
          <button type="button" className="btn-icon mobile-focus-entry" aria-label="Open Study With Me" title="Study With Me" aria-haspopup="dialog" onClick={()=>window.dispatchEvent(new Event('spyll:focus-open'))}><Icon name="timer" size={20}/></button>
          {!isClosedBookExamActive && !isStress && (
            <button
              type="button"
              className="btn-icon"
              aria-label="Search downloaded content"
              onClick={() => setSearchOpen(true)}
            >
              <Icon name="search" size={18} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            aria-label="Open menu and mode switcher"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Icon name="menu" size={18} />
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {!isOnline && (
          <div className="offline-banner" role="status">
            <Icon name="bolt" size={15} />
            <span>Offline mode active — all downloaded subjects, mocks, flashcards & progress work locally.</span>
          </div>
        )}
        {storageError && (
          <div className="offline-banner" role="alert">
            <span>Storage warning: {storageError} Export a backup in Settings.</span>
          </div>
        )}

        <main id="main-content" className="app-main">
          {/* Desktop Top Utility Bar */}
          <div className="desktop-topbar">
            <div className="row">
              {sidebarCollapsed && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setSidebarCollapsed(false)}
                >
                  <Icon name="menu" size={16} />
                  Show menu
                </button>
              )}
              {sidebarCollapsed&&!isClosedBookExamActive&&<Link to={headersTo} className="btn btn-sm btn-secondary desktop-headers-shortcut"><Icon name="file" size={16}/>Headers Only</Link>}
              {isClosedBookExamActive ? (
                <div className="badge badge-yellow" style={{ padding: '7px 14px', fontSize: '0.82rem' }}>
                  <Icon name="bolt" size={14} />
                  <span>Closed-book exam active — search &amp; ASK paused</span>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setSearchOpen(true)}
                  style={{ minWidth: 240, justifyContent: 'space-between', color: 'var(--muted)' }}
                >
                  <span className="row" style={{ gap: 8 }}>
                    <Icon name="search" size={15} />
                    <span>Search syllabus, Qs, formulas...</span>
                  </span>
                  <kbd style={{ fontSize: '0.72rem', opacity: 0.75 }}>Ctrl K</kbd>
                </button>
              )}
            </div>
            <ModeSwitcher />
          </div>

          {import.meta.env.VITE_V2_WELCOME==='true'&&!isExamRoute&&!isClosedBookExamActive&&<div className="row" style={{justifyContent:'flex-end',marginBottom:8}}><button type="button" className="btn btn-secondary btn-sm" onClick={()=>requestGuide()}>Show me how</button></div>}
          {children}
        </main>
      </div>

      {/* Mobile Native-App-Like Bottom Navigation */}
      {!isExamRoute && <nav className="app-mobile-nav" aria-label="Mobile navigation">
        <Link to="/dashboard" className={`mobile-nav-item${isActive('/dashboard') ? ' active' : ''}`} ariaCurrent={isActive('/dashboard')?'page':undefined}>
          <Icon name="home" size={20} />
          <span>Home</span>
        </Link>
        <Link to="/subjects" className={`mobile-nav-item${isActive('/subjects') || pathname.startsWith('/subject/') ? ' active' : ''}`} ariaCurrent={isActive('/subjects')||pathname.startsWith('/subject/')?'page':undefined}>
          <Icon name="library" size={20} />
          <span>Subjects</span>
        </Link>
        {isStress ? <Link to={headersTo} className={`mobile-nav-item${isActive('/headers')?' active':''}`} ariaCurrent={isActive('/headers')?'page':undefined}><Icon name="file" size={20}/><span>Headers</span></Link> : <button type="button" className={`mobile-nav-item mobile-study-help${studyHelpOpen?' active':''}`} onClick={openStudyHelp} aria-expanded={studyHelpOpen} aria-haspopup="dialog" aria-label="Open spyll. study help and feedback panel">
          <span aria-hidden="true"><LensCharacter size={30}/></span>
          <span>Lens</span>
        </button>}
        <Link to="/clutch" className={`mobile-nav-item${isActive('/clutch') ? ' active' : ''}`} ariaCurrent={isActive('/clutch')?'page':undefined}>
          <Icon name="bolt" size={20} />
          <span>Plan</span>
        </Link>
        {!isStress && <button
          type="button"
          className="mobile-nav-item"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="More screens and settings"
        >
          <Icon name="menu" size={20} />
          <span>More</span>
          {unresolvedMistakes>0&&<span className="mobile-nav-count" aria-label={`${unresolvedMistakes} unresolved mistakes`}>{unresolvedMistakes>99?'99+':unresolvedMistakes}</span>}
        </button>}
      </nav>}

      {/* Mobile Drawer Modal */}
      {mobileMenuOpen && (
        <div
          className="modal-backdrop mobile-menu-backdrop"
          ref={mobileMenuRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation and mode menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="modal-panel stack-md mobile-menu-panel">
            <div className="row-between">
              <Wordmark mode={settings.mode} height={24} />
              <button
                type="button"
                className="btn-icon"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            <div>
              <div className="label">Switch Product Mode</div>
              <ModeSwitcher compact />
            </div>

            <div className="stack-sm">
              {!isStress && <button type="button" className="sidebar-link" onClick={()=>{setMobileMenuOpen(false);window.setTimeout(()=>window.dispatchEvent(new Event('spyll:review')),100)}}><Icon name="sparkle" size={18}/> Rate or share spyll.</button>}
              {mobileMenuItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link${isActive(item.to) ? ' active' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon name={item.icon} size={18} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.badgeCount !== undefined && item.badgeCount > 0 && (
                    <span className="badge badge-pink">{item.badgeCount}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
