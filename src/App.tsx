/**
 * Root SPYLL Router & Code-Split Application Entry.
 * Every screen and spyll. studio is route-level code-split via React.lazy
 * to keep the initial student JavaScript transfer far below the 150 KB gzip budget.
 */
import React, { Suspense, lazy } from 'react';
import { AppProvider } from './context/AppContext';
import { RouterProvider, matchPath, useRouter } from './lib/router';
import { AppShell } from './components/AppShell';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { SpillLauncher } from './components/SpillLauncher';

// Eagerly loaded tiny landing view; all other screens & Studio are lazy-split!
const LandingPage = lazy(() => import('./pages/LandingPage'));
const HeadersPage = lazy(() => import('./pages/HeadersPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SubjectLibraryPage = lazy(() => import('./pages/SubjectLibraryPage'));
const SubjectOverviewPage = lazy(() => import('./pages/SubjectOverviewPage'));
const ModuleReaderPage = lazy(() => import('./pages/ModuleReaderPage'));
const QuestionBankPage = lazy(() => import('./pages/QuestionBankPage'));
const McqPracticePage = lazy(() => import('./pages/McqPracticePage'));
const ExamConfigPage = lazy(() => import('./pages/ExamConfigPage'));
const ExamAttemptPage = lazy(() => import('./pages/ExamAttemptPage'));
const ExamResultsPage = lazy(() => import('./pages/ExamResultsPage'));
const MistakeVaultPage = lazy(() => import('./pages/MistakeVaultPage'));
const AdaptiveLoopPage = lazy(() => import('./pages/AdaptiveLoopPage'));
const FlashcardsPage = lazy(() => import('./pages/FlashcardsPage'));
const ClutchPlannerPage = lazy(() => import('./pages/ClutchPlannerPage'));
const ProgressAnalyticsPage = lazy(() => import('./pages/ProgressAnalyticsPage'));
const OfflineDownloadsPage = lazy(() => import('./pages/OfflineDownloadsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const CommunityUpdatesPage = lazy(() => import('./pages/CommunityUpdatesPage'));
const AskPage = lazy(() => import('./pages/AskPage'));
const AskDrawer = lazy(() => import('./components/AskDrawer').then((m) => ({ default: m.AskDrawer })));
const StudentReview = lazy(() => import('./components/StudentReview'));
const StudyWithMe = lazy(() => import('./components/StudyWithMe'));
const StudioPage = lazy(() => import('./studio/StudioPage'));

function RouteLoader() {
  return (
    <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--muted)' }}>
      <span role="status" className="route-loading"><img src="/assets/mascots/spyll-mascot-blue.svg" alt="" width={72} height={46}/><span>Loading your study space…</span></span>
    </div>
  );
}

function AppRoutes() {
  const { pathname } = useRouter();

  // Standalone editorial landing page
  if (pathname === '/' || pathname === '/index.html') {
    return (
      <Suspense fallback={<RouteLoader />}>
        <LandingPage />
      </Suspense>
    );
  }

  let page: React.ReactNode;
  let m: Record<string, string> | null;

  if (pathname === '/dashboard') {
    page = <DashboardPage />;
  } else if (pathname === '/headers') {
    page = <HeadersPage />;
  } else if (pathname === '/subjects') {
    page = <SubjectLibraryPage />;
  } else if ((m = matchPath('/subject/:subjectId', pathname))) {
    page = <SubjectOverviewPage subjectId={m.subjectId!} />;
  } else if ((m = matchPath('/subject/:subjectId/module/:moduleNum', pathname))) {
    page = <ModuleReaderPage key={m.subjectId!} subjectId={m.subjectId!} moduleNum={Number(m.moduleNum) || 1} />;
  } else if ((m = matchPath('/subject/:subjectId/bank', pathname))) {
    page = <QuestionBankPage key={m.subjectId!} subjectId={m.subjectId!} />;
  } else if ((m = matchPath('/subject/:subjectId/quiz', pathname))) {
    page = <McqPracticePage key={m.subjectId!} subjectId={m.subjectId!} />;
  } else if ((m = matchPath('/subject/:subjectId/exam/new', pathname))) {
    page = <ExamConfigPage key={m.subjectId!} subjectId={m.subjectId!} />;
  } else if ((m = matchPath('/exam/:attemptId', pathname))) {
    page = <ExamAttemptPage attemptId={m.attemptId!} />;
  } else if ((m = matchPath('/exam/:attemptId/results', pathname))) {
    page = <ExamResultsPage attemptId={m.attemptId!} />;
  } else if (pathname === '/mistakes') {
    page = <MistakeVaultPage />;
  } else if (pathname === '/loop') {
    page = <AdaptiveLoopPage />;
  } else if (pathname === '/flashcards') {
    page = <FlashcardsPage />;
  } else if (pathname === '/clutch') {
    page = <ClutchPlannerPage />;
  } else if (pathname === '/progress') {
    page = <ProgressAnalyticsPage />;
  } else if (pathname === '/offline') {
    page = <OfflineDownloadsPage />;
  } else if (pathname === '/settings') {
    page = <SettingsPage />;
  } else if (pathname === '/updates') {
    page = <CommunityUpdatesPage />;
  } else if (pathname === '/ask') {
    page = <AskPage />;
  } else if (pathname === '/studio' || pathname.startsWith('/studio/')) {
    return <Suspense fallback={<RouteLoader />}><StudioPage /></Suspense>;
  } else {
    page = <DashboardPage />;
  }

  return (
    <AppShell>
      <Suspense fallback={<RouteLoader />}>{page}</Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AppProvider>
        <AppRoutes />
        <GlobalSearchModal />
        <Suspense fallback={null}>
          <AskDrawer />
        </Suspense>
        <SpillLauncher />
        <Suspense fallback={null}><StudyWithMe /><StudentReview /></Suspense>
      </AppProvider>
    </RouterProvider>
  );
}
