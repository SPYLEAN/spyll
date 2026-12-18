/**
 * Root SPYLL Router & Code-Split Application Entry.
 * Every screen and spyll. studio is route-level code-split via React.lazy
 * to keep the initial student JavaScript transfer far below the 150 KB gzip budget.
 */
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import {getNextPriorityExam} from './lib/timetable';
import { RouterProvider, matchPath, useRouter } from './lib/router';
import { AppShell } from './components/AppShell';
const GlobalSearchModal = lazy(()=>import('./components/GlobalSearchModal').then(m=>({default:m.GlobalSearchModal})));
import { SpillLauncher } from './components/SpillLauncher';

// Eagerly loaded tiny landing view; all other screens & Studio are lazy-split!
const GuideV2 = lazy(() => import('./components/GuideV2'));
const V2ReleaseWelcome = lazy(() => import('./components/V2ReleaseWelcome'));
const StudySpacesPage = lazy(() => import('./pages/StudySpacesPage'));
const PaperReviewPage = lazy(() => import('./pages/PaperReviewPage'));
const RoadmapPage = lazy(() => import('./pages/RoadmapPage'));
import LandingPage from './pages/LandingPage';
const NoSqlExamEvePage = lazy(() => import('./pages/NoSqlExamEvePage'));
const MockLibraryPage = lazy(() => import('./pages/MockLibraryPage'));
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

// Keep heavy workspace utilities off the public marketing route. Once the workspace
// has been opened, preserve the mounted timer/audio across subsequent navigation.
function WorkspaceTools(){
 const {pathname}=useRouter();
 const {searchOpen,ready,manifest,settings,activePacks,isOnline,downloads,downloadSubject}=useApp();
 const workspace=pathname!=='/'&&pathname!=='/index.html'&&pathname!=='/roadmap'&&!pathname.startsWith('/studio');
 const [visited,setVisited]=useState(workspace);
 const attempted=useRef(new Set<string>());
 useEffect(()=>{if(workspace)setVisited(true)},[workspace]);
 const targetId=pathname==='/dashboard'&&isOnline&&ready&&manifest?(getNextPriorityExam(manifest.subjects,settings.electiveChoice)?.id??manifest.subjects[0]?.id):undefined;
 const shouldWarm=pathname==='/dashboard'&&isOnline&&Boolean(targetId&&!activePacks[targetId]&&!downloads[targetId]);
 useEffect(()=>{
   if(!shouldWarm||!targetId||attempted.current.has(targetId))return;
   const start=()=>{if(attempted.current.has(targetId))return;attempted.current.add(targetId);void downloadSubject(targetId).catch(()=>{});};
   // Prioritize visible controls; the direct subject route still loads immediately via PackGate.
   if(typeof window.requestIdleCallback==='function'){
     const id=window.requestIdleCallback(start,{timeout:3000});
     return()=>window.cancelIdleCallback(id);
   }
   const id=window.setTimeout(start,500);
   return()=>window.clearTimeout(id);
 },[shouldWarm,targetId,downloadSubject]);
 return <Suspense fallback={null}>
   {searchOpen&&<GlobalSearchModal/>}
   {(workspace||visited)&&<><AskDrawer/><StudyWithMe/><StudentReview/></>}
 </Suspense>;
}

function AppRoutes() {
  const { pathname } = useRouter();

  if(pathname==='/roadmap')return <Suspense fallback={<RouteLoader/>}><RoadmapPage/></Suspense>;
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
  } else if (pathname === '/study-spaces') {
    page = <StudySpacesPage />;
  } else if (pathname === '/review/rm-dec-2026') {
    page = <PaperReviewPage key="rm-dec-2026" paperId="rm-dec-2026" />;
  } else if (pathname === '/review/nosql-dec-2026') {
    page = <PaperReviewPage key="nosql-dec-2026" paperId="nosql-dec-2026" />;
  } else if (pathname === '/backend') {
    page = <NoSqlExamEvePage backend />;
  } else if (pathname === '/nosql') {
    page = <NoSqlExamEvePage />;
  } else if (pathname === '/mocks') {
    page = <MockLibraryPage />;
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

function ReleaseExperience(){
 const {pathname}=useRouter();
 const {ready}=useApp();
 const publicRoute=pathname==='/'||pathname==='/index.html'||pathname==='/roadmap';
 if(import.meta.env.VITE_V2_WELCOME!=='true'||!ready)return null;
 return <><Suspense fallback={null}><V2ReleaseWelcome/></Suspense>{!publicRoute&&!pathname.startsWith('/studio')&&<Suspense fallback={null}><GuideV2/></Suspense>}</>;
}

export default function App() {
  return (
    <RouterProvider>
      <AppProvider>
        <AppRoutes />
        <SpillLauncher />
        <WorkspaceTools />
        <ReleaseExperience/>
      </AppProvider>
    </RouterProvider>
  );
}
