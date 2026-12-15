/**
 * SPYLL — ASK Core Workspace Component (used by both /ask page & contextual AskDrawer)
 * Instant deterministic academic retrieval & 8-format adaptive presentation.
 * Zero external AI, zero fake typing indicators, strict source grounding.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {EvidenceGuide} from './EvidenceGuide';
import {LensCharacter,LensHistory} from './LensCompanion';
import {LENS_HISTORY_KEY,addLensTurn,readLensHistory,isLensFollowUp,type LensTurn} from '../engines/lensConversation';
import { fetchAndCacheManifest, fetchPublishedAskPack } from '../lib/packManager';
import type { SubjectPack } from '../schema/contentPack';
import { formatReadableAnswerText } from '../lib/formatAnswer';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import {
  ASK_FORMAT_OPTIONS,
  resolveAskFollowUp,
  resolveEffectiveAnswerFormat,
  runAskQuery,
  type AskContext,
  type AskFormattedAnswer,
  type AskQueryResponse,
  type AskSearchScope,
  type AskSessionState,
} from '../engines/askEngine';
import type { AskAnswerFormat, StudyMode } from '../lib/db';
import { triggerSpillPrefill } from '../lib/askSpillBridge';
import { Icon } from './Icon';
import { clearlyOutsideSyllabus, mentionedSubjects, parseStudyRequest, type StudyRequest } from '../engines/studyIntent';
import { StudyRequestCard } from './StudyRequestCard';
import { StudyResult } from './StudyResult';
import { ShortlistCard } from './ShortlistCard';
import { parseShortlist,type ShortlistIntent } from '../engines/shortlistIntent';

const STUDY_MODES: Array<{ id: StudyMode; label: string; desc: string }> = [
  { id: 'standard', label: 'Standard', desc: 'Uses your saved format' },
  { id: 'focus', label: 'Focus', desc: 'Concise, minimal clutter' },
  { id: 'simple', label: 'Simple', desc: 'Beginner-friendly terms' },
  { id: 'exam_prep', label: 'Exam Prep', desc: 'Mark-oriented model answers' },
];

export function AskWorkspace({
  initialQuery = '',
  initialContext,
  compact = false,
  quickAssistant = false,
  visible = true,
  onFeedback,
  onNavigateAway,
}: {
  initialQuery?: string;
  initialContext?: AskContext;
  compact?: boolean;
  quickAssistant?: boolean;
  visible?: boolean;
  onFeedback?: (question:string, category:'missing_material'|'incorrect_answer')=>void;
  onNavigateAway?: () => void;
}) {
  const {
    settings,
    updateSettings,
    activePacks,
    manifest,
    attempts,
    progress,
    isOnline,
    downloadSubject,
    toggleAskBookmark,
    addCustomFlashcard,
  } = useApp();
  const { navigate } = useRouter();

  const [history,setHistory]=useState<LensTurn[]>(()=>{if(compact||quickAssistant)return [];try{return readLensHistory(localStorage.getItem(LENS_HISTORY_KEY));}catch{return [];}});
  const [memoryNotice,setMemoryNotice]=useState('');
  useEffect(()=>{if(compact||quickAssistant)return;try{localStorage.setItem(LENS_HISTORY_KEY,JSON.stringify(history));setMemoryNotice('');}catch{setMemoryNotice('Browser storage is unavailable. Export your memory before leaving.');}},[history,compact,quickAssistant]);
  function recordTurn(text:string,answer:AskFormattedAnswer|undefined){if(!compact&&!quickAssistant&&answer)setHistory(prev=>addLensTurn(prev,text,answer));}
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [context, setContext] = useState<AskContext>(initialContext ?? {});
  const [scope, setScope] = useState<AskSearchScope>(
    initialContext?.topicId
      ? 'subject'
      : initialContext?.subjectId
      ? 'subject'
      : 'all_published'
  );
  const [explicitFormat, setExplicitFormat] = useState<AskAnswerFormat | null>(quickAssistant ? settings.askPreferredFormat ?? 'short' : null);
  const [rememberChoice, setRememberChoice] = useState(true);
  const [pendingQueryForFormat, setPendingQueryForFormat] = useState<string | null>(null);
  const [response, setResponse] = useState<AskQueryResponse | null>(null);
  const [session, setSession] = useState<AskSessionState>({
    previousQuery: '',
    currentAnswer: null,
    context: initialContext ?? {},
  });
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpNote, setFollowUpNote] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [flashcardSavedId, setFlashcardSavedId] = useState<string | null>(null);
  const [stressExpanded, setStressExpanded] = useState(false);
  const [studyRequest,setStudyRequest]=useState<StudyRequest|null>(null);
  const [shortlist,setShortlist]=useState<ShortlistIntent|null>(null);
  const [resultNonce,setResultNonce]=useState(0);
  const [outside,setOutside]=useState(false);
  const [neededSubject,setNeededSubject]=useState<string|null>(null);
  const [downloadBusy,setDownloadBusy]=useState(false);
  const [downloadError,setDownloadError]=useState('');
  const availableSubjects=manifest?.subjects??Object.values(activePacks).map(p=>p.subject);

  const [publishedPacks,setPublishedPacks]=useState<Record<string,SubjectPack>>({});
  const [retrievalBusy,setRetrievalBusy]=useState(false);
  const [retrievalError,setRetrievalError]=useState('');
  const [coverageNotice,setCoverageNotice]=useState('');
  const requestRef=useRef<AbortController|null>(null);
  const skipNextReformat=useRef(false);
  const lastSearch=useRef<{query:string;packs:SubjectPack[];scope:AskSearchScope;context:AskContext}|null>(null);
  const downloadedPacks=useMemo(()=>Object.values(activePacks),[activePacks]);
  const packs=useMemo(()=>Object.values({...activePacks,...publishedPacks}),[activePacks,publishedPacks]);
  useEffect(()=>()=>requestRef.current?.abort(),[]);
  const isStress = settings.mode === 'stress';
  const isFocus = settings.studyMode === 'focus';

  // Closed-book timed mock exam lock (Section 3)
  const activeClosedBookExam = attempts.find((a) => a.phase === 'in_progress' && a.timed);

  const effective = resolveEffectiveAnswerFormat({
    explicitFormat,
    studyMode: settings.studyMode,
    displayMode: settings.mode,
    savedPreference: settings.askPreferredFormat ?? 'short',
  });

  // Sync context when prop changes
  useEffect(() => {
    if (initialContext) {
      setContext(initialContext);
      if (initialContext.subjectId) setScope('subject');
    }
  }, [initialContext?.subjectId, initialContext?.moduleNumber, initialContext?.topicId]);

  const interpretRequest=(qText:string,ctx:AskContext=context)=>{
    const plan=parseStudyRequest(qText,availableSubjects,ctx);
    const short=plan?null:parseShortlist(qText,availableSubjects,ctx);
    const out=clearlyOutsideSyllabus(qText);
    const hits=mentionedSubjects(qText,availableSubjects);
    const missing=!isOnline?(hits.length===1&&!activePacks[hits[0]!] ? hits[0]! : ctx.subjectId&&!activePacks[ctx.subjectId]&&!hits.length?ctx.subjectId:null):null;
    setStudyRequest(plan);setShortlist(short);setOutside(out);setNeededSubject(plan||short||out?null:missing);setDownloadError('');
    if(plan||short||out||missing){setResultNonce(n=>n+1);requestRef.current?.abort();setRetrievalBusy(false);setRetrievalError('');setCoverageNotice('');lastSearch.current=null;setSubmittedQuery(qText);setResponse(null);setPendingQueryForFormat(null);setSession({previousQuery:qText,currentAnswer:null,context:ctx});return true;}
    return false;
  };

  const executeRetrieval = async (
    qText: string,
    targetFormat: AskAnswerFormat,
    overrideScope?: AskSearchScope,
    overrideCtx?: AskContext
  ) => {
    if (interpretRequest(qText,overrideCtx??context)) return;
    requestRef.current?.abort();
    const controller=new AbortController();
    requestRef.current=controller;
    setRetrievalBusy(true);setRetrievalError('');setCoverageNotice('');
    setResponse(null);setSubmittedQuery(qText);setFollowUpNote(null);setStressExpanded(false);
    lastSearch.current=null;
    const hits=mentionedSubjects(qText,availableSubjects);
    const named=hits.length===1?hits[0]:undefined;
    const useScope = overrideScope ?? (named && named!==context.subjectId?'subject':scope);
    const useCtx = overrideCtx ?? (named && named!==context.subjectId?{subjectId:named}:useScope==='all_published'||useScope==='downloaded'?{}:context);
    if(named&&named!==context.subjectId&&!overrideCtx){setContext(useCtx);setScope(useScope);}
    try{
      let candidates=downloadedPacks;
      if(isOnline&&useScope!=='downloaded'){
        const currentManifest=manifest??(await fetchAndCacheManifest()).manifest;
        const entries=currentManifest.subjects.filter(e=>useScope==='all_published'||!useCtx.subjectId||e.id===useCtx.subjectId);
        if(!entries.length)throw new Error('No published subject found for this scope.');
        const loaded=await Promise.all(entries.map(async entry=>{
          const cached=publishedPacks[entry.id]??activePacks[entry.id];
          if(cached?.packVersion===entry.packVersion)return cached;
          return fetchPublishedAskPack(entry,controller.signal);
        }));
        if(controller.signal.aborted)return;
        candidates=loaded;
        setPublishedPacks(prev=>({...prev,...Object.fromEntries(loaded.map(p=>[p.subject.id,p]))}));
        setCoverageNotice('Searched '+loaded.length+' published subject'+(loaded.length===1?'':'s')+' · source-grounded answers');
      }else{
        setCoverageNotice('Offline library · '+candidates.length+' downloaded subject'+(candidates.length===1?'':'s')+' available');
      }
      if(controller.signal.aborted)return;
      const res=runAskQuery({query:qText,packs:candidates,scope:useScope,context:useCtx,format:targetFormat});
      lastSearch.current={query:qText,packs:candidates,scope:useScope,context:useCtx};
      setResponse(res);setResultNonce(n=>n+1);
      recordTurn(qText,res.answer);
      setSession({previousQuery:qText,currentAnswer:res.answer??null,context:useCtx});
    }catch{
      if(!controller.signal.aborted){setRetrievalError('Could not verify the complete published library. Try again or choose downloaded subjects. No answer was invented.');setSession({previousQuery:qText,currentAnswer:null,context:useCtx});}
    }finally{
      if(requestRef.current===controller&&!controller.signal.aborted)setRetrievalBusy(false);
    }
  };

  // Run initial query automatically if provided and format is already resolved
  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 2 && !activeClosedBookExam) {
      setQuery(initialQuery);
      if (interpretRequest(initialQuery)) return;
      if (effective.format) {
        executeRetrieval(initialQuery, effective.format);
      } else {
        setPendingQueryForFormat(initialQuery);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  // Re-run a submitted query automatically once offline packs finish hydrating from IndexedDB
  useEffect(() => {
    if (submittedQuery && effective.format && packs.length > 0 && response?.status === 'no_match') {
      executeRetrieval(submittedQuery, effective.format);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [downloadedPacks.length]);

  // Reformat using precisely the same verified evidence and scope, not a new guess.
  useEffect(() => {
    if(skipNextReformat.current){skipNextReformat.current=false;return;}
    const previous=lastSearch.current;
    if (effective.format && response?.status==='answered' && previous && !retrievalBusy) {
      const res=runAskQuery({...previous,format:effective.format});
      setResponse(res);
      setSession(prev=>({...prev,currentAnswer:res.answer??null}));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effective.format]);

  if (activeClosedBookExam) {
    return (
      <div className="card card-tint-pink stack-md">
        <div className="row">
          <Icon name="graduation" size={22} />
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 850 }}>
            ASK is paused during timed closed-book mock examinations
          </h2>
        </div>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          You have an active timed examination (<strong>{activeClosedBookExam.title}</strong>).
          Complete or submit your timed attempt first to preserve exam-like recall conditions.
          ASK remains available during untimed learning practice sessions.
        </p>
        <div>
          <Link
            to={`/exam/${activeClosedBookExam.id}`}
            className="btn btn-primary btn-sm"
            onClick={onNavigateAway}
          >
            Return to Active Exam →
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    if(session.currentAnswer&&isLensFollowUp(trimmed)){handleFollowUp(trimmed);return;}
    if (interpretRequest(trimmed)) return;

    if (!effective.format) {
      setPendingQueryForFormat(trimmed);
      setResponse(null);
      return;
    }
    setPendingQueryForFormat(null);
    executeRetrieval(trimmed, effective.format);
  };

  const handlePickInitialFormat = (fmt: AskAnswerFormat) => {
    setExplicitFormat(fmt);
    if (rememberChoice) {
      updateSettings({ askPreferredFormat: fmt });
    }
    const qToRun = pendingQueryForFormat || query.trim();
    setPendingQueryForFormat(null);
    if (qToRun.length >= 2) {
      executeRetrieval(qToRun, fmt);
    }
  };

  const handleFollowUp = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed||retrievalBusy) return;
    if(interpretRequest(trimmed)){setFollowUpInput('');return;}
    const fmt = effective.format ?? 'short';
    const resolved = resolveAskFollowUp({
      followUp: trimmed,
      session,
      packs,
      currentFormat: fmt,
    });
    if (resolved.handled && resolved.response) {
      if (resolved.formatOverride){skipNextReformat.current=resolved.formatOverride!==effective.format;setExplicitFormat(resolved.formatOverride);}
      const ans=resolved.response.answer;
      lastSearch.current=ans?{query:ans.canonicalTitle,packs,scope:'subject',context:{subjectId:ans.source.subjectId,moduleNumber:ans.source.moduleNumber,topicId:ans.source.topicId}}:null;
      setSubmittedQuery(trimmed);
      setResponse(resolved.response);setResultNonce(n=>n+1);
      recordTurn(trimmed,resolved.response.answer);
      setQuery('');
      setFollowUpNote(resolved.note ?? null);
      if (resolved.response.answer) {
        setSession((prev) => ({ ...prev, previousQuery:trimmed,currentAnswer: resolved.response!.answer! }));
      }
    } else {
      setQuery(trimmed);
      executeRetrieval(trimmed, fmt);
    }
    setFollowUpInput('');
  };

  const handleCopyAnswer = async (ans: AskFormattedAnswer) => {
    const text = [
      ans.canonicalTitle,
      ans.primaryText,
      ans.bullets.length > 0 ? ans.bullets.map((b) => `• ${b}`).join('\n') : '',
      ans.formula ? `Formula: ${ans.formula}` : '',
      ans.example ? `Example: ${ans.example}` : '',
      `Source: ${ans.source.subjectCode} (${ans.source.subjectName}) · ${ans.source.resourceLabel} v${ans.source.contentVersion}`,
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(ans.entryId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback silent
    }
  };

  const handleTurnIntoFlashcard = (ans: AskFormattedAnswer) => {
    const cardId = `ASK-FC-${ans.entryId.replace(/[^a-zA-Z0-9-]/g, '_')}`;
    addCustomFlashcard(ans.source.subjectId, {
      id: cardId,
      moduleId: `${ans.source.subjectId}-m${ans.source.moduleNumber ?? 1}`,
      moduleNumber: ans.source.moduleNumber ?? 1,
      topicId: ans.source.topicId ?? `${ans.source.subjectId}-m1-t1`,
      kind: ans.formula ? 'formula' : 'qa',
      front: ans.canonicalTitle,
      back:
        ans.bullets.length > 0
          ? `${ans.primaryText}\n\n${ans.bullets.map((b) => `• ${b}`).join('\n')}`
          : ans.primaryText,
      hint: ans.headers.slice(0, 3).join(' · ') || ans.source.subjectCode,
      sourceQuestionId: ans.source.questionId,
    });
    setFlashcardSavedId(ans.entryId);
  };

  const handleSpillQuestion = (questionText: string, cat: 'missing_material' | 'incorrect_answer', ans?: AskFormattedAnswer) => {
    if(onFeedback){onFeedback(questionText,cat);return;}
    const pack = ans
      ? activePacks[ans.source.subjectId]
      : context.subjectId
      ? activePacks[context.subjectId]
      : undefined;
    triggerSpillPrefill({
      category: cat,
      message:
        cat === 'incorrect_answer' && ans
          ? `Incorrect / unclear explanation in ASK for "${ans.canonicalTitle}" (${ans.source.subjectCode}): `
          : `ASK could not find an answer for: "${questionText}" (Requested format: ${effective.format ?? 'unspecified'})`,
      subjectId: ans?.source.subjectId ?? context.subjectId,
      moduleNumber: ans?.source.moduleNumber ?? context.moduleNumber,
      topicId: ans?.source.topicId ?? context.topicId,
      questionId: ans?.source.questionId ?? context.questionId,
      requestedFormat: effective.format ?? undefined,
      contentVersion: pack?.packVersion,
    });
  };

  const currentAns = response?.answer;
  const isBookmarked = currentAns ? Boolean(progress.bookmarkedAskIds?.[currentAns.entryId]) : false;

  return (
    <div className={`stack-md ask-workspace${quickAssistant?' quick-assistant':''}`}>
      {!compact && (
        <div className="page-header" style={{ marginBottom: 4 }}>
          <div>
            <span className="badge badge-cobalt" style={{ marginBottom: 6 }}>
              <Icon name="search" size={13} /> spyll. LENS · Offline Knowledge Engine
            </span>
            <h1 className="page-title">Meet Lens.</h1>
            <p className="page-subtitle">
              Your syllabus companion. Ask, learn, and keep the conversation going.
            </p>
          </div>
          {!isStress && (
            <div className="row-wrap" role="group" aria-label="Study mode">
              {STUDY_MODES.map((sm) => (
                <button
                  key={sm.id}
                  type="button"
                  className={`btn btn-sm ${settings.studyMode === sm.id ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={settings.studyMode === sm.id}
                  title={sm.desc}
                  onClick={() => updateSettings({ studyMode: sm.id })}
                >
                  {sm.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!compact&&!quickAssistant&&<div className="card card-tint-blue row" style={{alignItems:'center',gap:12}}><LensCharacter mood={retrievalBusy?'searching':response?.status==='answered'||studyRequest||shortlist?'explaining':query.trim()?'listening':'idle'}/><div style={{minWidth:0}}><span className="signature-eyebrow">SPYLL. / LENS V1</span><h2 style={{margin:'4px 0',fontSize:'1.15rem'}}>A little focus changes everything.</h2><p className="page-subtitle" style={{margin:0}}>Ask a syllabus question, then try “explain simply” or “give me an example”. No per-question AI API calls. Download your subjects to use Lens offline.</p></div></div>}
      {!quickAssistant&&<div className="card card-compact stack-sm" style={{fontSize:'0.84rem'}}><div className="row-wrap"><span className="badge badge-cobalt">Exam syllabus only</span><span className="badge badge-mint">spyll. Knowledge Engine</span><span className="badge badge-outline">Offline-ready</span></div><strong>JAIN University · B.Tech CSE · Year 3 · Semester 5</strong><span style={{color:'var(--muted)'}}>Research Methodology · BCST · Back End Programming · NoSQL</span><span>Ask about available notes, question banks and model answers, or request a time-based revision plan. Answers come from the published course library, with source and version. spyll. Lens uses an on-device learned topic classifier, contextual follow-ups and source-backed retrieval. It does not generate new academic claims. General knowledge is not supported.</span></div>}
      {/* Search Form */}
      <form className="card card-compact stack-sm" onSubmit={handleSubmitQuestion} role="search">
        <div className="row ask-input-row" style={{ gap: 8 }}>
          <input
            type="search"
            className="input"
            style={{ flex: 1 }}
            aria-label="Ask an academic question from your syllabus"
            placeholder="Ask a doubt or make a study plan…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={retrievalBusy}>
            <Icon name="search" size={16} />
            <span>{retrievalBusy?'Searching…':'Ask'}</span>
          </button>
        </div>
        {(!quickAssistant||!submittedQuery)&&<div className="stack-sm"><strong style={{fontSize:'0.82rem'}}>Try these:</strong><div className="row-wrap" style={{gap:6}}>{['I have 30 minutes to prepare Module 1','Make a 1 hour study plan for the whole syllabus','Explain NOIR measurement scales'].map(example=><button type="button" key={example} className="spill-cat-chip" onClick={()=>{setQuery(example);if(!interpretRequest(example))executeRetrieval(example,effective.format??'short')}}>{example}</button>)}</div></div>}

        {/* Scope & Context Controls */}
        <details className="ask-options"><summary>Search options · subject and scope</summary>
        <div className="row-between" style={{ fontSize: '0.82rem' }}>
          <div className="row-wrap" style={{ gap: 6 }}>
            <select
              className="select"
              style={{ width: 'auto', minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}
              aria-label="Search scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as AskSearchScope)}
            >
              {context.topicId && <option value="topic">Current Topic</option>}
              {context.moduleNumber && <option value="module">Current Module (M{context.moduleNumber})</option>}
              {context.subjectId && <option value="subject">Current Subject</option>}
              <option value="downloaded">All Downloaded Subjects ({downloadedPacks.length})</option>
              <option value="all_published">All Published Subjects</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto', minHeight: 34, padding: '4px 10px', fontSize: '0.82rem' }}
              aria-label="Subject context"
              value={context.subjectId ?? ''}
              onChange={(e) => {
                const sid = e.target.value || undefined;
                setContext((prev) => ({ ...prev, subjectId: sid, moduleNumber: undefined, topicId: undefined }));
                setScope(sid ? 'subject' : 'all_published');
              }}
            >
              <option value="">Auto / All Published</option>
              {availableSubjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.shortCode}{!activePacks[p.id]&&!isOnline?' (not downloaded)':''}
                </option>
              ))}
            </select>
          </div>

          <span style={{ color: 'var(--muted)' }}>
            {effective.format
              ? `Format: ${ASK_FORMAT_OPTIONS.find((f) => f.id === effective.format)?.label} (${effective.source.replace('_', ' ')})`
              : 'Format: Choose below'}
          </span>
        </div>

        </details>
        {coverageNotice&&<p role="status" style={{margin:0,color:'var(--muted)',fontSize:'.8rem'}}>{coverageNotice}</p>}
        {(compact||quickAssistant)&&import.meta.env.VITE_V2_WELCOME==='true'&&<div className="row" style={{gap:8}}><LensCharacter size={38} mood={retrievalBusy?'searching':response?.status==='answered'||studyRequest||shortlist?'explaining':query.trim()?'listening':'idle'}/><small className="page-subtitle">{retrievalBusy?'Checking syllabus sources':studyRequest?'Your plan is ready':shortlist?'Your shortlist is ready':response?.status==='answered'?'Answer ready to explore':query.trim()?'Ready when you are':'Ask a doubt or build a study plan'}</small></div>}{retrievalBusy&&<p role="status" aria-live="polite" style={{margin:0}}>Verifying and searching syllabus evidence…</p>}
        {retrievalError&&<p role="alert" className="notice-box warning">{retrievalError}</p>}
      </form>

      {!compact&&!quickAssistant&&<><LensHistory history={history} onClear={()=>setHistory([])} onRestore={setHistory} onReopen={turn=>{setQuery(turn.title);setContext(turn.context);setScope('subject');void executeRetrieval(turn.title,effective.format??'short','subject',turn.context);}}/>{memoryNotice&&<p role="status">{memoryNotice}</p>}</>}
      {studyRequest&&<StudyResult title="Your study plan" active={visible} resultKey={'plan:'+resultNonce}><StudyRequestCard key={studyRequest.query} request={studyRequest} onNavigateAway={onNavigateAway}/></StudyResult>}
      {shortlist&&<StudyResult title="Your question shortlist" active={visible} resultKey={'shortlist:'+resultNonce}><ShortlistCard key={shortlist.query} intent={shortlist} onNavigateAway={onNavigateAway}/></StudyResult>}
      {outside&&<div className="card stack-sm" role="status"><span className="badge badge-yellow">Outside syllabus scope</span><strong>This is an exam study assistant, not a general AI.</strong><p style={{margin:0}}>Ask about a supported subject or request a study plan using your available time.</p><Link to="/subjects" onClick={onNavigateAway} className="btn btn-secondary btn-sm">Browse supported subjects</Link></div>}
      {neededSubject&&<div className="card stack-sm"><strong>{availableSubjects.find(s=>s.id===neededSubject)?.name??'Requested subject'} is not downloaded.</strong><span>{isOnline?'Download the published subject pack to search its notes.':'Reconnect to download this subject. Other downloaded subjects cannot answer on its behalf.'}</span>{downloadError&&<span role="alert">{downloadError}</span>}<button type="button" className="btn btn-primary" disabled={!isOnline||downloadBusy} onClick={async()=>{setDownloadBusy(true);setDownloadError('');try{const pack=await downloadSubject(neededSubject);if(pack){const nextCtx={subjectId:neededSubject};const res=runAskQuery({query:submittedQuery,packs:[pack],scope:'subject',context:nextCtx,format:effective.format??'short'});setContext(nextCtx);setScope('subject');setNeededSubject(null);setResponse(res);setSession({previousQuery:submittedQuery,currentAnswer:res.answer??null,context:nextCtx})}}catch{setDownloadError('Download failed. Try again.')}finally{setDownloadBusy(false)}}}>{downloadBusy?'Downloading…':'Download & answer'}</button></div>}
      {/* Answer Preference Prompt ("How would you like your answer?") */}
      {!studyRequest&&!shortlist&&!outside&&!neededSubject&&(pendingQueryForFormat || (!effective.format && !response)) && (
        <div className="card card-tint-lavender stack-md">
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 850 }}>
              How would you like your answer?
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--muted)' }}>
              Pick your preferred explanation style — you can switch formats anytime after seeing an answer without re-typing.
            </p>
          </div>

          <div className="grid-4">
            {ASK_FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="card card-compact stack-sm"
                style={{ textAlign: 'left', gap: 4 }}
                onClick={() => handlePickInitialFormat(opt.id)}
              >
                <strong style={{ fontSize: '0.92rem' }}>{opt.label}</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{opt.shortDesc}</span>
              </button>
            ))}
          </div>

          <label className="row" style={{ fontSize: '0.84rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
            />
            <span>Remember my preferred answer format (saves locally)</span>
          </label>
        </div>
      )}

      {/* Format Switcher Bar (Always available once an answer is open!) */}
      {!quickAssistant&&!studyRequest&&!shortlist&&!outside&&!neededSubject&&effective.format && (response?.status === 'answered' || !isStress) && (
        <div className="stack-sm"><div className="ask-format-picker"><label className="label" htmlFor="ask-format">Answer style</label><select id="ask-format" className="select" value={effective.format} onChange={e=>{const fmt=e.target.value as AskAnswerFormat;setExplicitFormat(fmt);updateSettings({askPreferredFormat:fmt})}}>{ASK_FORMAT_OPTIONS.map(opt=><option key={opt.id} value={opt.id}>{opt.label}</option>)}</select></div><div className="row-wrap ask-format-chips" role="group" aria-label="Switch answer format">
          {ASK_FORMAT_OPTIONS.map((opt) => {
            const active = effective.format === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`spill-cat-chip${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  setExplicitFormat(opt.id);
                  updateSettings({ askPreferredFormat: opt.id });
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div></div>
      )}

      {/* Ambiguous Cross-Subject Clarification */}
      {response?.status === 'ambiguous' && response.ambiguousChoices && (
        <div className="card card-tint-blue stack-md">
          <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
            {response.clarifyingQuestion}
          </h2>
          <div className="stack-sm">
            {response.ambiguousChoices.map((ch) => (
              <button
                key={ch.subjectId}
                type="button"
                className="card card-compact row-between"
                style={{ textAlign: 'left' }}
                onClick={() => {
                  const nextCtx = { ...context, subjectId: ch.subjectId };
                  setContext(nextCtx);
                  setScope('subject');
                  executeRetrieval(response.sanitizedQuery, effective.format ?? 'short', 'subject', nextCtx);
                }}
              >
                <div>
                  <span className="badge badge-cobalt">{ch.subjectCode}</span>{' '}
                  <strong>{ch.subjectName}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)', marginTop: 4 }}>
                    Closest match: {ch.topTitle}
                  </div>
                </div>
                <Icon name="arrow-right" size={16} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Honest No-Match State + ASK to SPILL Handoff */}
      {response?.status === 'no_match' && (
        <div className="card stack-md">
          <div className="stack-sm" style={{ gap: 4 }}>
            <span className="badge badge-yellow" style={{ width: 'fit-content' }}>
              Not found in searched syllabus ({response.retrievalMs} ms)
            </span>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 850 }}>
              {response.noMatchMessage}
            </h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
              We couldn&rsquo;t find a reliable grounded answer for &ldquo;{response.sanitizedQuery}&rdquo; in your
              current scope. This may be outside the published exam syllabus or the relevant pack may not be available. We do not invent answers.
            </p>
          </div>

          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleSpillQuestion(response.sanitizedQuery, 'missing_material')}
            >
              <span>Spill this question.</span>
              <Icon name="arrow-right" size={16} />
            </button>
            {scope !== 'downloaded' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setScope('downloaded');
                  executeRetrieval(response.sanitizedQuery, effective.format ?? 'short', 'downloaded', {});
                }}
              >
                Search all downloaded subjects
              </button>
            )}
          </div>

          {response.suggestedTopics.length > 0 && (
            <div className="stack-sm">
              <strong style={{ fontSize: '0.88rem' }}>Other syllabus topics you can explore:</strong>
              <div className="row-wrap">
                {response.suggestedTopics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setQuery(t.title);
                      executeRetrieval(t.title, effective.format ?? 'short', 'subject', { subjectId: t.subjectId });
                    }}
                  >
                    {t.subjectCode} M{t.moduleNumber}: {t.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grounded Answer Card */}
      {response?.status === 'answered' && currentAns && (
        <StudyResult title="Your academic answer" enabled={quickAssistant} active={visible} resultKey={'answer:'+resultNonce}>
        <article className="card stack-md">
          <div className="row-between">
            <div className="row-wrap" style={{ gap: 6 }}>
              <span className="badge badge-cobalt">{currentAns.source.subjectCode}</span>
              <span className="badge badge-pink">
                {ASK_FORMAT_OPTIONS.find((f) => f.id === currentAns.deliveredFormat)?.label}
              </span>
              <span
                className={`badge ${
                  currentAns.source.reliabilityBadge === 'Source-backed'
                    ? 'badge-mint'
                    : currentAns.source.reliabilityBadge === 'Generated practice'
                    ? 'badge-outline'
                    : 'badge-lavender'
                }`}
              >
                {currentAns.source.reliabilityBadge}
              </span>
              <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                {currentAns.retrievalMs} ms local
              </span>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${isBookmarked ? 'btn-soft' : 'btn-secondary'}`}
              onClick={() => toggleAskBookmark(currentAns.entryId)}
            >
              <Icon name="bookmark" size={14} />
              <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
            </button>
          </div>

          {response.lensEvidence&&<p className="notice-box info" style={{margin:0,fontSize:'.82rem'}}>spyll. Lens matched the source topic: <strong>{response.lensEvidence.title}</strong>. The answer below comes from the course library, not generated text.</p>}
          {quickAssistant&&<label className="stack-sm">Answer style<select className="select" value={effective.format??'short'} onChange={e=>setExplicitFormat(e.target.value as AskAnswerFormat)}>{ASK_FORMAT_OPTIONS.map(opt=><option key={opt.id} value={opt.id}>{opt.label}</option>)}</select></label>}
          <h2 style={{ margin: 0, fontSize: '1.22rem', fontWeight: 850, lineHeight: 1.3 }}>
            {currentAns.canonicalTitle}
          </h2>

          {followUpNote && <div className="notice-box info">{followUpNote}</div>}
          {currentAns.variantNotice && (
            <div className="notice-box warning" style={{ fontSize: '0.84rem' }}>
              {currentAns.variantNotice}
            </div>
          )}
          {currentAns.source.caution && (
            <div className="notice-box warning" style={{ fontSize: '0.84rem' }}>
              <strong>Academic Caution:</strong> {currentAns.source.caution}
            </div>
          )}

          {/* Answer Body */}
          <div className="reading-prose stack-sm">
            {currentAns.formula && <code className="code-block">{currentAns.formula}</code>}

            <pre className="answer-block">{formatReadableAnswerText(currentAns.primaryText)}</pre>

            {currentAns.bullets.length > 0 && (!isStress || stressExpanded) && (
              <ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>
                {currentAns.bullets.map((b, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {b}
                  </li>
                ))}
              </ul>
            )}

            {isStress && !stressExpanded && (
              <div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setStressExpanded(true)}
                >
                  Expand explanation
                </button>
              </div>
            )}

            {/* Comparison Table */}
            {currentAns.comparison && (!isStress || stressExpanded) && (
              <div className="table-wrap">
                <table className="spyll-table">
                  <thead>
                    <tr>
                      <th>Aspect</th>
                      <th>{currentAns.comparison.leftLabel}</th>
                      <th>{currentAns.comparison.rightLabel}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentAns.comparison.rows.map((row, idx) => (
                      <tr key={idx}>
                        <td><strong>{row.aspect}</strong></td>
                        <td>{row.left}</td>
                        <td>{row.right}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {currentAns.example && (!isStress || stressExpanded) && !isFocus && (
              <div className="card card-compact card-tint-pink">
                <strong>Supporting Example / Memory Anchor</strong>
                <p style={{ margin: '6px 0 0' }}>{currentAns.example}</p>
              </div>
            )}

            {currentAns.rubric && currentAns.deliveredFormat === 'exam_ready' && (
              <div className="card card-compact">
                <strong style={{ fontSize: '0.86rem' }}>
                  Exam Structure Guide ({currentAns.source.marks ?? 5}M):
                </strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                  {currentAns.rubric.map((r, i) => (
                    <li key={i}>
                      {r.criterion} ({r.maxMarks}M)
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Quick Transformation & Study Actions */}
          <div className="row-wrap" style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setExplicitFormat('instant')}>
              Make it shorter
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setExplicitFormat('simple')}>
              Explain simply
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setExplicitFormat('detailed')}>
              Explain in detail
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setExplicitFormat('headers_only')}>
              Show answer headers
            </button>
            {!isStress && (
              <>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleFollowUp('Give me an example')}>
                  Show worked example
                </button>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setExplicitFormat('exam_ready')}>
                  Exam-ready answer
                </button>
              </>
            )}
            <button type="button" className="btn btn-sm btn-soft" onClick={() => handleCopyAnswer(currentAns)}>
              {copiedId === currentAns.entryId ? 'Copied!' : 'Copy answer'}
            </button>
            <button type="button" className="btn btn-sm btn-mint" onClick={() => handleTurnIntoFlashcard(currentAns)}>
              {flashcardSavedId === currentAns.entryId ? 'Saved to Flashcards' : 'Turn into a flashcard'}
            </button>
            {currentAns.source.moduleNumber && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  onNavigateAway?.();
                  navigate(
                    `/subject/${currentAns.source.subjectId}/module/${currentAns.source.moduleNumber}${
                      currentAns.source.topicId ? `?topic=${encodeURIComponent(currentAns.source.topicId)}` : ''
                    }`
                  );
                }}
              >
                Open full module
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => {
                onNavigateAway?.();
                navigate(`/subject/${currentAns.source.subjectId}/exam/new`);
              }}
            >
              Practice this topic
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => handleSpillQuestion(currentAns.canonicalTitle, 'incorrect_answer', currentAns)}
            >
              Report an incorrect answer
            </button>
          </div>

          {/* Contextual Follow-up Bar */}
          {!isStress && (
            <form
              className="stack-sm"
              style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}
              onSubmit={(e) => {
                e.preventDefault();
                handleFollowUp(followUpInput);
              }}
            >
              <div className="row-wrap" style={{ gap: 6 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--muted)' }}>
                  Follow up:
                </span>
                {['Give me an example', 'Can I write this for 5 marks?', 'What are its limitations?', 'Step by step'].map(
                  (chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="spill-cat-chip"
                      onClick={() => handleFollowUp(chip)}
                    >
                      {chip}
                    </button>
                  )
                )}
              </div>
              <div className="row">
                <input
                  className="input"
                  placeholder="Ask a follow-up (e.g. Give me an example, Can I write this for 10 marks?)"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-primary">
                  Ask
                </button>
              </div>
            </form>
          )}

          {/* Grounded Source Reference Panel (Section 11) */}
          <div className="card card-compact" style={{ background: 'var(--surface-alt)', fontSize: '0.82rem' }}>
            <div style={{ fontWeight: 750, marginBottom: 4 }}>Source Reference & Verification</div>
            <div className="row-wrap" style={{ gap: 8, color: 'var(--muted)' }}>
              <span>
                <strong>Subject:</strong> {currentAns.source.subjectName} ({currentAns.source.subjectCode})
              </span>
              {currentAns.source.moduleNumber && (
                <span>
                  <strong>Module:</strong> M{currentAns.source.moduleNumber}
                  {currentAns.source.moduleTitle ? ` (${currentAns.source.moduleTitle})` : ''}
                </span>
              )}
              {currentAns.source.topicTitle && (
                <span>
                  <strong>Topic:</strong> {currentAns.source.topicTitle}
                </span>
              )}
              <span>
                <strong>Resource:</strong> {currentAns.source.resourceLabel}
              </span>
              <span>
                <strong>Pack:</strong> v{currentAns.source.contentVersion}
              </span>
              <span>
                <strong>Status:</strong> {currentAns.source.reliabilityBadge}
              </span>
            </div>
            {currentAns.source.provenance && (
              <div style={{ marginTop: 4, color: 'var(--muted)' }}>{currentAns.source.provenance}</div>
            )}
          </div>

          {/* Related Verified Questions */}
          {!isFocus&&!isStress&&<EvidenceGuide key={currentAns.entryId+':'+submittedQuery+':'+currentAns.deliveredFormat} answer={currentAns} query={submittedQuery}/>}
          {currentAns.relatedQuestions.length > 0 && !isFocus && (
            <div className="stack-sm">
              <strong style={{ fontSize: '0.88rem' }}>
                {isStress ? 'Most useful related question' : 'Related verified questions'}
              </strong>
              {(isStress ? currentAns.relatedQuestions.slice(0, 1) : currentAns.relatedQuestions).map((rq) => (
                <button
                  key={rq.id}
                  type="button"
                  className="card card-compact row-between"
                  style={{ textAlign: 'left' }}
                  onClick={() => {
                    setQuery(rq.question);
                    executeRetrieval(rq.question, effective.format ?? 'short', 'subject', {
                      subjectId: rq.subjectId,
                    });
                  }}
                >
                  <span style={{ fontSize: '0.88rem' }}>
                    <span className="badge badge-cobalt" style={{ marginRight: 6 }}>
                      {rq.marks}M
                    </span>
                    {rq.question}
                  </span>
                  <Icon name="arrow-right" size={15} />
                </button>
              ))}
            </div>
          )}
        </article>
        </StudyResult>
      )}
    </div>
  );
}
