export const GUIDE_KEY='spyll.guide.v2';
export const TOUR_EVENT='spyll:guide-v2';
export type GuideStep={id:string;target:string;title:string;body:string;advance?:'click'|'change'};
export type GuidePage={id:string;steps:GuideStep[];next?:string};
export type GuideMemory={enabled:boolean;seen:string[];positions:Record<string,number>};
const s=(id:string,target:string,title:string,body:string,advance?:GuideStep['advance']):GuideStep=>({id,target,title,body,advance});
export function guideFor(path:string,search:string,subject:string):GuidePage|null{
 const base='/subject/'+subject,matched=path.match(/^\/subject\/([^/]+)/),here=matched?'/subject/'+matched[1]:base;
 if(path==='/dashboard')return {id:'desk',next:'/subjects',steps:[
 s('desk-actions','.signature-hero .signature-hero-actions','Your study desk','Start with the next exam, open a focused study plan, or ask Lens a doubt.'),
 s('desk-spaces','[aria-label="My Study Spaces"]','Pick up where you stopped','Saved spaces restore your tasks, remaining time and learning position.'),
 s('desk-review','a[href="/review/rm-dec-2026"]','Review after the exam','Compare the available model answers and estimate your marks. This is an unofficial self-review.'),
 s('desk-focus','.mobile-focus-entry,.swm-clock-button','Find your focus room','Open Study with me for nine lo-fi tracks, a movable radio, rain, wind and a saved countdown. Try the guided tour inside.'),
 s('desk-modes','.desktop-topbar [aria-label="Product display mode"],[aria-label="Open menu and mode switcher"]','Make spyll yours','Light for clarity, Dark for low light, Reading for comfortable notes, Stress for fewer distractions. On mobile, open the menu to switch.')]};
 if(path==='/subjects')return {id:'subjects',next:base,steps:[
 s('subject-search','#subject-search','Find your subject','Search by subject name or code. Elective options are just below.'),
 s('subject-open','.education-module-card a[href^="/subject/"]','Open a subject','Choose any available subject. Opening it takes you to its modules and learning tools.')]};
 if(/^\/subject\/[^/]+$/.test(path))return {id:'subject',next:here+'/module/1?depth=zero',steps:[
 s('subject-actions','.education-actions','Four ways to study','Learn concepts, Revise key points, Practise questions, or Ask Lens.'),
 s('subject-module','.education-module-card a[href*="/module/"]','Choose a module','Open the module you want. Expand its topic list if you need a specific concept.'),
 s('subject-more','.education-subject .education-disclosure>summary','More tools when you need them','Find MCQs, mock exams, flashcards, planners and alternate note styles here.')]};
 if(/^\/subject\/[^/]+\/module\/\d+$/.test(path))return {id:'module',next:'/headers?subject='+encodeURIComponent(matched![1]!),steps:[
 s('module-picker','#reader-module-select','Move between modules','Select the next module without returning to the subject page.'),
 s('module-style','.education-mode-buttons','Choose how to learn','Learn from zero, Revise quickly, or Practise important questions.'),
 s('module-depth','.education-study-style summary','All study styles','Open this menu for full notes, headers, one-page revision and formulas.','click'),
 s('module-topic','.reader-topic-picker select','Find a topic','Choose a topic to open its explanations and study resources.')]};
 if(path==='/headers')return {id:'headers',next:base+'/bank',steps:[
 s('headers-subject','.header-subjects','Last-minute revision','Choose a subject to open the full key-point sheet.'),
 s('headers-jump','.recall-module-jumps','Jump to a module','Tap a module number to jump straight to its essential headings.')]};
 if(/\/bank$/.test(path))return {id:'bank',next:here+'/quiz',steps:[
 s('bank-marks','[aria-label="Filter by marks"]','Shortlist by marks','Select 2, 5 or 10 marks to narrow the question bank.'),
 s('bank-filter','[aria-controls="question-extra-filters"]','More precise filters','Expand advanced filters for question source, type, numericals and bookmarks.','click')]};
 if(/\/quiz$/.test(path))return {id:'quiz',next:'/mocks?subject='+encodeURIComponent(matched?.[1]??subject),steps:[
 s('quiz-module','#quiz-module','Practise one module','Choose a module or mixed practice, then choose how many questions to attempt.'),
 s('quiz-filters','.education-disclosure>summary','Target weak areas','Expand the extra filters for difficulty, topic or unresolved mistakes.','click')]};
 if(path==='/mocks')return {id:'mocks',next:base+'/exam/new',steps:[s('mock-subject','[aria-label="Choose mock exam subject"]','Choose a mock paper','Select a subject and one of its mock papers. No questions are predicted or invented for the real exam.')]};
 if(/\/exam\/new$/.test(path))return {id:'exam-setup',next:'/ask',steps:[
 s('exam-format','.app-main .page-header','Configure a mock','Choose a paper format and syllabus scope. Timed exams hide model answers until submission.'),
 s('exam-options','.education-disclosure>summary','Advanced paper settings','Change source filters or seed only if you need them.','click')]};
 if(path==='/ask')return {id:'ask',next:'/study-spaces',steps:[
 s('ask-input','[aria-label="Ask an academic question from your syllabus"]','Ask Lens naturally','Try a syllabus doubt, a 30-minute study plan, or important five-mark questions from a module.'),
 s('ask-options','.ask-options>summary','Fine-tune your request','Subject and search scope are optional. Lens uses published course material and labels its sources.','click')]};
 if(path==='/study-spaces'&&new URLSearchParams(search).has('id'))return {id:'active-space',next:'/offline',steps:[
 s('space-timer','.app-main [role="timer"]','Your saved countdown','Start or pause your timer. Break time is not counted. Focus sounds uses the same countdown.'),
 s('space-plan','.space-plan .space-task','Work through each step','Open a step, study the matching material and mark it complete. Your position saves locally.'),
 s('space-material','.space-material h2','Everything in one place','Use notes, questions and flashcards where available, or open the complete material.')]};
 if(path==='/study-spaces')return {id:'spaces',next:'/dashboard',steps:[s('spaces-list','.app-main .page-header','My Study Spaces','Create a plan with Lens or continue a saved space. You can rename, duplicate, delete and export your spaces here.')]};
 if(path==='/flashcards')return {id:'flashcards',steps:[s('flashcards','.app-main .page-header','Recall before you reveal','Choose your subject and module, try recalling the answer, then flip the card.')]};
 if(path==='/offline')return {id:'offline',next:'/settings',steps:[s('offline','.app-main .page-header','Learn without internet','Download course packs while online and keep your study materials available locally.')]};
 if(path==='/review/rm-dec-2026')return {id:'review',steps:[s('review','.paper-review header','Check your exam','Choose the OR option you attempted and award marks for matching answer points. The estimate is not a university result.')]};
 if(path==='/settings')return {id:'settings',steps:[s('settings','.app-main .page-header','Make spyll yours','Choose reading comfort, reduced motion and local backups. You can also pause or replay the guide here.'),s('settings-study-mode','#study-mode-sel','Choose your learning style','ASK Study Mode changes answer presentation: Standard, Focus, Simple or Exam Prep. It is separate from the visual theme.')]};
 if(path==='/mistakes'||path==='/loop'||path==='/progress'||path==='/clutch')return {id:path.slice(1),steps:[s(path.slice(1),'.app-main .page-header','Improve with your own progress','Review weak topics and saved practice, or organise a focused study plan.')]};
 return null;
}
export function parseGuideMemory(raw:string|null):GuideMemory{try{const x=JSON.parse(raw??'null');return {enabled:x?.enabled===true,seen:Array.isArray(x?.seen)?x.seen.filter((v:unknown)=>typeof v==='string').slice(0,100):[],positions:x?.positions&&typeof x.positions==='object'&&!Array.isArray(x.positions)?Object.fromEntries(Object.entries(x.positions).filter(([,v])=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<20)): {}} as GuideMemory}catch{return {enabled:false,seen:[],positions:{}}}}
export function readGuideMemory(){try{return parseGuideMemory(localStorage.getItem(GUIDE_KEY))}catch{return parseGuideMemory(null)}}
export function writeGuideMemory(value:GuideMemory){try{localStorage.setItem(GUIDE_KEY,JSON.stringify(value))}catch{}}
export type GuideRequestMode='replay'|'enable'|'disable'|'resume';
type GuideRequest={mode:GuideRequestMode;pathname:string};
// The shell can request guidance before the lazily imported host mounts.
// Keep the last request in module memory until the host explicitly consumes it.
let pendingRequest:GuideRequest|null=null;
export function takeGuideRequest():GuideRequest|null{const request=pendingRequest;pendingRequest=null;return request;}
export function requestGuide(mode:GuideRequestMode='replay'){
 const current=readGuideMemory();
 if(mode==='enable')writeGuideMemory({enabled:true,seen:[],positions:{}});
 else if(mode==='disable'||mode==='resume')writeGuideMemory({...current,enabled:mode==='resume'});
 pendingRequest={mode,pathname:window.location.pathname};
 window.dispatchEvent(new CustomEvent(TOUR_EVENT,{detail:mode}));
}
