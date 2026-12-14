/**
 * Responsive Student Application Shell:
 * - Desktop: Left sidebar (collapsible in Reading Mode) + top bar with ModeSwitcher & Search
 * - Mobile: Sticky header + native-app-like 5-tab bottom nav + expandable drawer for secondary screens
 * - Stress Mode: Simplified navigation showing only essential study destinations
 */
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { Icon, type IconName } from './Icon';
import { ModeSwitcher } from './ModeSwitcher';
import { Wordmark } from './Wordmark';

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

  const unresolvedMistakes = mistakes.filter((m) => m.status !== 'mastered').length;
  const activeExam = attempts.find((a) => a.phase === 'in_progress');
  const isClosedBookExamActive = Boolean(
    activeExam?.timed && pathname.startsWith('/exam/') && !pathname.endsWith('/results')
  );
  const isStress = settings.mode === 'stress';
  const isReading = settings.mode === 'reading';

  const primaryNav: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: 'home', essential: true },
    { to: '/ask', label: 'Ask Syllabus', icon: 'search', essential: true },
    { to: '/subjects', label: 'Subjects', icon: 'library', essential: true },
    { to: '/clutch', label: 'Clutch Planner', icon: 'bolt', essential: true },
    { to: '/loop', label: 'Mistake Loop', icon: 'loop', badgeCount: unresolvedMistakes, essential: true },
    { to: '/mistakes', label: 'Mistake Vault', icon: 'target', essential: false },
    { to: '/flashcards', label: 'Flashcards', icon: 'brain', essential: false },
    { to: '/progress', label: 'Score & Mastery', icon: 'chart', essential: false },
  ];

  const utilityNav: NavItem[] = [
    { to: '/offline', label: 'Offline Downloads', icon: 'upload' },
    { to: '/settings', label: 'Settings & Backup', icon: 'settings' },
    { to: '/studio', label: 'spyll. studio', icon: 'sparkle' },
  ];

  const visiblePrimary = isStress ? primaryNav.filter((n) => n.essential) : primaryNav;
  const isActive = (to: string) => pathname === to || (to !== '/' && pathname.startsWith(to + '/'));

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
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
          <div className="sidebar-section-label">{isStress ? 'Focus Path' : 'Study OS'}</div>
          {visiblePrimary.map((item) => (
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
        <Link to="/" aria-label="spyll. home">
          <Wordmark mode={settings.mode} height={24} />
        </Link>
        <div className="row" style={{ gap: 6 }}>
          {!isClosedBookExamActive && (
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

          {children}
        </main>
      </div>

      {/* Mobile Native-App-Like Bottom Navigation */}
      <nav className="app-mobile-nav" aria-label="Mobile navigation">
        <Link to="/dashboard" className={`mobile-nav-item${isActive('/dashboard') ? ' active' : ''}`}>
          <Icon name="home" size={20} />
          <span>Home</span>
        </Link>
        <Link to="/subjects" className={`mobile-nav-item${isActive('/subjects') || pathname.startsWith('/subject/') ? ' active' : ''}`}>
          <Icon name="library" size={20} />
          <span>Subjects</span>
        </Link>
        <Link to="/loop" className={`mobile-nav-item${isActive('/loop') ? ' active' : ''}`}>
          <Icon name="loop" size={20} />
          <span>Loop{unresolvedMistakes > 0 ? ` (${unresolvedMistakes})` : ''}</span>
        </Link>
        <Link to="/clutch" className={`mobile-nav-item${isActive('/clutch') ? ' active' : ''}`}>
          <Icon name="bolt" size={20} />
          <span>Clutch</span>
        </Link>
        <button
          type="button"
          className="mobile-nav-item"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="More screens and settings"
        >
          <Icon name="menu" size={20} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer Modal */}
      {mobileMenuOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation and mode menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="modal-panel stack-md">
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
              {[...primaryNav, ...utilityNav].map((item) => (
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
