/**
 * SPYLL — ASK: Deterministic Intelligent Academic Answer Engine
 * - 100% local, offline-first, zero runtime AI APIs, < 100 ms retrieval
 * - Lazy per-pack inverted/tokenized index cached by subjectId@packVersion
 * - Curated academic synonyms, acronyms & abbreviations + bounded typo tolerance
 * - Subject/module/topic context awareness & cross-subject ambiguity detection
 * - 8 answer presentation formats with strict honesty (never fabricates missing facts)
 * - Mode-aware preference precedence & contextual follow-up resolution
 */
import {
  sanitizeAcademicText,
  type AcademicKnowledgeEntry,
  type ComparisonRow,
  type FormulaItem,
  type FrameworkItem,
  type GlossaryItem,
  type QuestionItem,
  type SubjectPack,
  type TopicItem,
} from '../schema/contentPack';
import type { AskAnswerFormat, ProductMode, StudyMode } from '../lib/db';
import {predictLens,trainLens,type LensHit} from './lensModel';

export type AskSearchScope = 'topic' | 'module' | 'subject' | 'downloaded' | 'all_published';

export interface AskFormatOption {
  id: AskAnswerFormat;
  label: string;
  shortDesc: string;
}

export const ASK_FORMAT_OPTIONS: AskFormatOption[] = [
  { id: 'instant', label: 'Instant', shortDesc: '1–2 direct sentences for quick clarity' },
  { id: 'short', label: 'Short', shortDesc: 'Concise definition + essential points' },
  { id: 'simple', label: 'Simple', shortDesc: 'Beginner-friendly terms + plain example' },
  { id: 'detailed', label: 'Detailed', shortDesc: 'Full explanation, headings, formulas & examples' },
  { id: 'exam_ready', label: 'Exam Ready', shortDesc: 'University answer structure, model answer & rubric' },
  { id: 'headers_only', label: 'Headers Only', shortDesc: 'Key headings, keywords & memory triggers' },
  { id: 'step_by_step', label: 'Step by Step', shortDesc: 'Sequential logic, worked steps or code flow' },
  { id: 'compare', label: 'Compare', shortDesc: 'Structured differences & comparison table' },
];

export interface AskContext {
  subjectId?: string;
  moduleNumber?: number;
  topicId?: string;
  questionId?: string;
}

export interface AskSourceRef {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  moduleNumber?: number;
  moduleTitle?: string;
  topicId?: string;
  topicTitle?: string;
  questionId?: string;
  marks?: number;
  resourceLabel: string;
  provenance?: string | null;
  contentVersion: string;
  reliabilityBadge: 'Source-backed' | 'Reviewed supplementary' | 'Generated practice' | 'Unverified draft';
  caution?: string | null;
}

export interface AskFormattedAnswer {
  entryId: string;
  kind: 'knowledge' | 'question' | 'topic' | 'formula' | 'framework' | 'glossary';
  canonicalTitle: string;
  requestedFormat: AskAnswerFormat;
  deliveredFormat: AskAnswerFormat;
  variantNotice?: string;
  primaryText: string;
  bullets: string[];
  headers: string[];
  keywords: string[];
  example?: string;
  formula?: string;
  comparison?: { leftLabel: string; rightLabel: string; rows: ComparisonRow[] };
  examRelevance?: string;
  rubric?: Array<{ criterion: string; maxMarks: number }>;
  source: AskSourceRef;
  relatedQuestions: Array<{ id: string; subjectId: string; marks: number; question: string }>;
  relatedTopics: Array<{ id: string; subjectId: string; moduleNumber: number; title: string }>;
  matchScore: number;
  retrievalMs: number;
}

export interface AskQueryResponse {
  status: 'answered' | 'ambiguous' | 'no_match';
  sanitizedQuery: string;
  answer?: AskFormattedAnswer;
  alternateMatches: AskFormattedAnswer[];
  clarifyingQuestion?: string;
  ambiguousChoices?: Array<{
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    topTitle: string;
  }>;
  noMatchMessage?: string;
  suggestedTopics: Array<{ id: string; subjectId: string; subjectCode: string; moduleNumber: number; title: string }>;
  suggestedQuestions: Array<{ id: string; subjectId: string; subjectCode: string; marks: number; question: string }>;
  retrievalMs: number;
  lensEvidence?: {topicId:string;title:string;subjectId:string};
}

export interface AskSessionState {
  previousQuery: string;
  currentAnswer: AskFormattedAnswer | null;
  context: AskContext;
}

// ============================================================================
// CURATED ACADEMIC SYNONYMS, ACRONYMS & ABBREVIATIONS (Zero external NLP)
// ============================================================================
const ACADEMIC_ALIASES: Record<string, string[]> = {
  // Research Methodology (22HSS203)
  rm: ['research', 'methodology'],
  eddh: ['exploratory', 'descriptive', 'diagnostic', 'hypothesis', 'objectives'],
  noir: ['nominal', 'ordinal', 'interval', 'ratio', 'measurement', 'scales'],
  vrp: ['validity', 'reliability', 'practicality', 'sound', 'measurement'],
  cvr: ['lawshe', 'content', 'validity', 'ratio'],
  crd: ['completely', 'randomized', 'design', 'experimental'],
  rbd: ['randomized', 'block', 'design', 'experimental'],
  lsd: ['latin', 'square', 'design', 'experimental'],
  rll: ['replication', 'randomization', 'local', 'control', 'fisher'],
  rrl: ['replication', 'randomization', 'local', 'control', 'fisher'],
  ecct: ['editing', 'coding', 'classification', 'tabulation', 'processing'],
  cdii: ['concept', 'dimensions', 'indicators', 'instrument', 'scale'],
  sd: ['standard', 'deviation', 'dispersion'],
  h0: ['null', 'hypothesis'],
  h1: ['alternative', 'hypothesis'],
  anova: ['analysis', 'variance', 'f-test'],
  alpha: ['cronbach', 'reliability', 'internal', 'consistency'],
  cronbach: ['alpha', 'reliability', 'internal', 'consistency'],
  likert: ['rating', 'scale', 'attitude', 'agreement'],
  thurstone: ['consensus', 'scale', 'judges'],
  guttman: ['cumulative', 'scalogram', 'scale'],
  mds: ['multidimensional', 'scaling'],
  cochran: ['sample', 'size', 'finite', 'correction'],
  pearson: ['correlation', 'skewness', 'regression'],
  spearman: ['brown', 'split', 'half', 'reliability', 'rank'],
  abduction: ['deduction', 'induction', 'reasoning'],

  // Business Communication & Storytelling (22HSS101)
  bcst: ['business', 'communication', 'storytelling'],
  '7cs': ['clarity', 'conciseness', 'concreteness', 'correctness', 'coherence', 'completeness', 'courtesy'],
  aida: ['attention', 'interest', 'desire', 'action', 'persuasive'],
  batna: ['negotiation', 'best', 'alternative', 'agreement'],
  swot: ['strengths', 'weaknesses', 'opportunities', 'threats'],
  gd: ['group', 'discussion'],
  cv: ['resume', 'curriculum', 'vitae', 'career'],
  resume: ['cv', 'career', 'objective', 'job'],
  memo: ['memorandum', 'internal', 'business', 'writing'],
  rapport: ['verbal', 'communication', 'listening', 'empathy'],
  nonverbal: ['body', 'language', 'kinesics', 'proxemics', 'posture'],

  // Back End Programming (23CSEDE11)
  bp: ['backend', 'back', 'end', 'programming'],
  backend: ['back', 'end', 'server', 'side'],
  frontend: ['front', 'end', 'client', 'browser'],
  node: ['nodejs', 'runtime', 'v8', 'javascript', 'server'],
  nodejs: ['node', 'runtime', 'v8', 'event', 'loop'],
  repl: ['read', 'eval', 'print', 'loop', 'nodejs'],
  npm: ['node', 'package', 'manager', 'packagejson'],
  express: ['expressjs', 'middleware', 'routing', 'rest', 'api'],
  mw: ['middleware', 'express', 'next', 'request', 'response'],
  rest: ['restful', 'crud', 'http', 'api', 'get', 'post', 'put', 'delete'],
  crud: ['create', 'read', 'update', 'delete', 'rest', 'mongodb'],
  http: ['status', 'codes', 'request', 'response', 'server'],
  jsx: ['javascript', 'xml', 'react', 'components'],
  react: ['reactjs', 'components', 'props', 'state', 'usestate', 'hooks'],
  props: ['properties', 'react', 'components', 'parent', 'child'],
  hooks: ['usestate', 'useeffect', 'react', 'state'],
  odm: ['mongoose', 'schema', 'model', 'mongodb'],
  mongo: ['mongodb', 'nosql', 'document', 'collection', 'mongoose'],
  mongodb: ['mongo', 'document', 'collection', 'mongoose', 'crud'],

  // Data Modelling with NoSQL Databases (23CSEDE21)
  dmnd: ['nosql', 'data', 'modelling', 'databases'],
  dbms: ['database', 'management', 'system', 'relational', 'rdbms'],
  rdbms: ['relational', 'database', 'sql', 'tables', 'impedance'],
  nosql: ['non', 'relational', 'aggregate', 'schemaless', 'distributed'],
  cap: ['consistency', 'availability', 'partition', 'tolerance', 'theorem'],
  acid: ['atomicity', 'consistency', 'isolation', 'durability', 'transactions'],
  base: ['basically', 'available', 'soft', 'state', 'eventual', 'consistency'],
  kv: ['key', 'value', 'store', 'redis', 'riak', 'bucket'],
  mvcc: ['multi', 'version', 'concurrency', 'control'],
  ttl: ['time', 'live', 'expiring', 'keys', 'cache'],
  sharding: ['horizontal', 'partitioning', 'distribution', 'cluster'],
  quorum: ['read', 'write', 'replication', 'consistency', 'overlap'],
  cassandra: ['column', 'family', 'wide', 'column', 'keyspace'],
  neo4j: ['graph', 'database', 'cypher', 'nodes', 'relationships'],
  cypher: ['neo4j', 'graph', 'match', 'query', 'relationships'],
  aggregate: ['domain', 'driven', 'nosql', 'document', 'key', 'value', 'column'],
};

const QUERY_STOPWORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'of', 'in', 'on', 'at', 'to',
  'for', 'from', 'with', 'by', 'as', 'about', 'into', 'this', 'that', 'these', 'those', 'it', 'its',
  'what', 'which', 'who', 'whom', 'when', 'where', 'why', 'how', 'can', 'could', 'would', 'should',
  'do', 'does', 'did', 'tell', 'me', 'us', 'please', 'explain', 'define', 'describe', 'give', 'write',
  'state', 'list', 'mean', 'means', 'meaning', 'definition', 'short', 'brief', 'note', 'notes', 'answer',
  'question', 'marks', 'mark', 'exam', 'i', 'my', 'we', 'our', 'you', 'your', 'and', 'or', 'but',
  'good', 'best', 'effective', 'important', 'strong', 'make', 'makes', 'work', 'works', 'using', 'use',
  'used', 'guidelines', 'concept', 'concepts', 'main', 'key', 'basic', 'mention', 'any', 'one', 'two',
]);

// ============================================================================
// PREFERENCE PRECEDENCE RESOLVER (Section 5)
// 1. Explicit per-question format
// 2. Active study mode OR display mode (Reading/Stress)
// 3. Saved student answer preference
// 4. Needs explicit user selection ("How would you like your answer?")
// ============================================================================
export function resolveEffectiveAnswerFormat(args: {
  explicitFormat: AskAnswerFormat | null;
  studyMode: StudyMode;
  displayMode: ProductMode;
  savedPreference: AskAnswerFormat | null;
}): { format: AskAnswerFormat | null; source: 'explicit' | 'study_mode' | 'display_mode' | 'saved' | 'unset' } {
  if (args.explicitFormat) {
    return { format: args.explicitFormat, source: 'explicit' };
  }
  if (args.studyMode === 'focus') {
    return { format: 'short', source: 'study_mode' };
  }
  if (args.studyMode === 'simple') {
    return { format: 'simple', source: 'study_mode' };
  }
  if (args.studyMode === 'exam_prep') {
    return { format: 'exam_ready', source: 'study_mode' };
  }
  if (args.displayMode === 'reading') {
    return { format: 'detailed', source: 'display_mode' };
  }
  if (args.displayMode === 'stress') {
    return { format: 'headers_only', source: 'display_mode' };
  }
  if (args.savedPreference) {
    return { format: args.savedPreference, source: 'saved' };
  }
  return { format: null, source: 'unset' };
}

// ============================================================================
// NORMALIZATION, TOKENIZATION & BOUNDED TYPO TOLERANCE
// ============================================================================
export function normalizeQueryText(input: string): string {
  return sanitizeAcademicText(input)
    .replace(/\[removed (?:script|iframe|object)\]/gi, ' ')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Fast tokenizer for already-sanitized pack content during index construction. */
function fastNorm(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTokens(norm: string): string[] {
  const raw = norm.split(/[\s-]+/).filter(Boolean);
  const meaningful = raw.filter((t) => t.length >= 2 && !QUERY_STOPWORDS.has(t));
  return meaningful.length > 0 ? meaningful : raw.filter((t) => t.length >= 2);
}

function expandTokensWithAliases(tokens: string[]): { core: string[]; expanded: Set<string> } {
  const expanded = new Set<string>(tokens);
  for (const tok of tokens) {
    const aliases = ACADEMIC_ALIASES[tok];
    if (aliases) {
      for (const a of aliases) expanded.add(a);
    }
  }
  return { core: tokens, expanded };
}

const EDIT_PREV = new Int16Array(64);
const EDIT_CURR = new Int16Array(64);

/** Zero-allocation bounded Levenshtein edit distance (exits early if > maxDist). */
function boundedEditDistance(a: string, b: string, maxDist: number): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist || lb >= 63) return maxDist + 1;
  let prev = EDIT_PREV;
  let curr = EDIT_CURR;
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j]! + 1;
      const ins = curr[j - 1]! + 1;
      const sub = prev[j - 1]! + cost;
      const val = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb]!;
}

// ============================================================================
// LAZY PER-PACK INDEX CACHE
// ============================================================================
interface IndexedDoc {
  entryId: string;
  kind: AskFormattedAnswer['kind'];
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  packVersion: string;
  moduleNumber?: number;
  moduleTitle?: string;
  topicId?: string;
  topicTitle?: string;
  questionId?: string;
  marks?: number;
  titleNorm: string;
  phrasesNorm: string[];
  titleTokens: Set<string>;
  bodyTokens: Set<string>;
  verificationRank: number;
  rawKnowledge?: AcademicKnowledgeEntry;
  rawQuestion?: QuestionItem;
  rawTopic?: TopicItem;
  rawFormula?: FormulaItem;
  rawFramework?: FrameworkItem;
  rawGlossary?: GlossaryItem;
}

interface PackIndexBundle {
  docs: IndexedDoc[];
  idf: Map<string, number>;
  defaultIdf: number;
}

const packIndexCache = new Map<string, PackIndexBundle>();

export function clearAskIndexCache(): void {
  packIndexCache.clear();
}

function getPackIndex(pack: SubjectPack): PackIndexBundle {
  const key = `${pack.subject.id}@${pack.packVersion}:${pack.questions.length}:${pack.knowledgeEntries?.length ?? 0}`;
  const cached = packIndexCache.get(key);
  if (cached) return cached;

  const docs: IndexedDoc[] = [];
  const modTitleByNum = new Map(pack.modules.map((m) => [m.number, m.title]));
  const topicById = new Map(pack.modules.flatMap((m) => m.topics.map((t) => [t.id, t] as const)));

  // 1. Authored AcademicKnowledgeEntries (highest fidelity)
  for (const ke of pack.knowledgeEntries ?? []) {
    // Drafts and generated drills are not dependable answers to student doubts.
    if(ke.verificationStatus==='unverified_draft'||ke.verificationStatus==='generated_practice') continue;
    const titleNorm = fastNorm(ke.canonicalQuestion);
    const phrasesNorm = [titleNorm, ...ke.alternatePhrasings.map(fastNorm)];
    const titleTokens = new Set([
      ...extractTokens(titleNorm),
      ...ke.keywords.flatMap((k) => extractTokens(fastNorm(k))),
      ...ke.synonyms.flatMap((s) => extractTokens(fastNorm(s))),
      ...ke.acronyms.flatMap((a) => extractTokens(fastNorm(a))),
    ]);
    const bodyText = [
      ke.instantAnswer,
      ke.shortAnswer,
      ke.simpleExplanation,
      ke.detailedExplanation,
      ke.examReadyAnswer,
      ke.headers.join(' '),
    ]
      .filter(Boolean)
      .join(' ');
    docs.push({
      entryId: ke.id,
      kind: 'knowledge',
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      packVersion: pack.packVersion,
      moduleNumber: ke.moduleNumber,
      moduleTitle: modTitleByNum.get(ke.moduleNumber),
      topicId: ke.topicId,
      topicTitle: topicById.get(ke.topicId)?.title,
      titleNorm,
      phrasesNorm,
      titleTokens,
      bodyTokens: new Set(extractTokens(fastNorm(bodyText))),
      verificationRank: ke.verificationStatus === 'verified' ? 4 : 3,
      rawKnowledge: ke,
    });
  }

  // 2. Canonical Questions
  for (const q of pack.questions) {
    // Objective drill prompts are not authoritative explanatory answers.
    if(q.type==='mcq'||q.origin==='generated_practice') continue;
    const titleNorm = fastNorm(q.question);
    const topic = topicById.get(q.topicId);
    const titleTokens = new Set([
      ...extractTokens(titleNorm),
      ...extractTokens(fastNorm(q.headers.join(' '))),
      q.id.toLowerCase(),
    ]);
    const bodyTokens = new Set(extractTokens(fastNorm(`${q.modelAnswer.slice(0, 600)} ${topic?.title ?? ''}`)));
    docs.push({
      entryId: `q:${q.id}`,
      kind: 'question',
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      packVersion: pack.packVersion,
      moduleNumber: q.moduleNumber,
      moduleTitle: modTitleByNum.get(q.moduleNumber),
      topicId: q.topicId,
      topicTitle: topic?.title,
      questionId: q.id,
      marks: q.marks,
      titleNorm,
      phrasesNorm: [titleNorm],
      titleTokens,
      bodyTokens,
      verificationRank:
        q.origin === 'past_paper' || q.origin === 'ia_paper'
          ? 4
          : q.origin === 'question_bank'
          ? 3
          : q.origin === 'senior_bank'
          ? 2
          : 1,
      rawQuestion: q,
    });
  }

  // 3. Structured Topics
  for (const mod of pack.modules) {
    for (const t of mod.topics) {
      const titleNorm = fastNorm(t.title);
      const titleTokens = new Set([
        ...extractTokens(titleNorm),
        ...extractTokens(fastNorm(t.headers.join(' '))),
      ]);
      const bodyTokens = new Set(
        extractTokens(fastNorm(`${t.detailedExplanation} ${t.example} ${mod.title}`))
      );
      docs.push({
        entryId: `t:${t.id}`,
        kind: 'topic',
        subjectId: pack.subject.id,
        subjectCode: pack.subject.code,
        subjectName: pack.subject.name,
        packVersion: pack.packVersion,
        moduleNumber: mod.number,
        moduleTitle: mod.title,
        topicId: t.id,
        topicTitle: t.title,
        titleNorm,
        phrasesNorm: [titleNorm],
        titleTokens,
        bodyTokens,
        verificationRank: 3.5,
        rawTopic: t,
      });
    }
  }

  // 4. Formulas, Frameworks & Glossary
  for (const f of pack.formulas) {
    const titleNorm = fastNorm(f.name);
    docs.push({
      entryId: `f:${f.id}`,
      kind: 'formula',
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      packVersion: pack.packVersion,
      moduleNumber: 5,
      moduleTitle: modTitleByNum.get(5),
      titleNorm,
      phrasesNorm: [titleNorm],
      titleTokens: new Set([...extractTokens(titleNorm), 'formula']),
      bodyTokens: new Set(extractTokens(fastNorm(`${f.formula} ${f.note}`))),
      verificationRank: 4,
      rawFormula: f,
    });
  }

  for (const fw of pack.frameworks) {
    const titleNorm = fastNorm(fw.title);
    docs.push({
      entryId: `fw:${fw.id}`,
      kind: 'framework',
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      packVersion: pack.packVersion,
      titleNorm,
      phrasesNorm: [titleNorm],
      titleTokens: new Set([...extractTokens(titleNorm), 'framework', 'steps']),
      bodyTokens: new Set(extractTokens(fastNorm(fw.steps))),
      verificationRank: 3.5,
      rawFramework: fw,
    });
  }

  for (const g of pack.glossary) {
    const titleNorm = fastNorm(g.term);
    docs.push({
      entryId: `g:${g.id}`,
      kind: 'glossary',
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      packVersion: pack.packVersion,
      titleNorm,
      phrasesNorm: [titleNorm],
      titleTokens: new Set(extractTokens(titleNorm)),
      bodyTokens: new Set(extractTokens(fastNorm(g.definition))),
      verificationRank: 4,
      rawGlossary: g,
    });
  }

  // Compute fast smoothed title-IDF once per pack (zero extra Set allocations)
  const titleDf = new Map<string, number>();
  for (const d of docs) {
    for (const tok of d.titleTokens) {
      titleDf.set(tok, (titleDf.get(tok) ?? 0) + 1);
    }
  }
  const N = Math.max(1, docs.length);
  const idf = new Map<string, number>();
  for (const [tok, df] of titleDf) {
    // Smooth power-scaled IDF bounded in [0.35, 2.8] so distinctive terms (email, report, questionnaire) outrank subject-wide terms (business, research, communication)
    const raw = Math.log((N + 1) / (df + 1));
    idf.set(tok, Math.min(2.8, Math.max(0.35, raw / 1.9)));
  }
  const defaultIdf = 1.1;
  const bundle: PackIndexBundle = { docs, idf, defaultIdf };
  packIndexCache.set(key, bundle);
  return bundle;
}

// ============================================================================
// SAFE DETERMINISTIC MULTI-FORMAT ANSWER PRESENTATION
// ============================================================================
function firstSentences(text: string, count: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const parts = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  return parts.slice(0, count).join(' ');
}

function splitIntoPoints(text: string): string[] {
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^[\s•\-*\d.)]+/, '').trim())
    .filter((l) => l.length > 8);
  if (lines.length >= 2) return lines.slice(0, 8);
  return text
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10)
    .slice(0, 6);
}

function tryBuildComparisonFromText(title: string, text: string): { leftLabel: string; rightLabel: string; rows: ComparisonRow[] } | undefined {
  // Detect "X vs Y" or "Differentiate between X and Y"
  const m =
    title.match(/(?:differentiate|distinguish|compare)\s+between\s+(.+?)\s+and\s+([^.?]+)/i) ||
    title.match(/(.+?)\s+(?:vs\.?|versus)\s+([^.?]+)/i);
  if (!m) return undefined;
  const leftLabel = m[1]!.trim().slice(0, 42);
  const rightLabel = m[2]!.trim().slice(0, 42);
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^[\s•\-*]+/, '').trim())
    .filter((l) => l.length > 12);

  const rows: ComparisonRow[] = [];
  for (const line of lines.slice(0, 6)) {
    const colon = line.indexOf(':');
    const sep = line.includes(' vs ') ? ' vs ' : line.includes(' whereas ') ? ' whereas ' : line.includes(' while ') ? ' while ' : null;
    if (sep) {
      const [lPart, rPart] = line.split(sep);
      rows.push({
        aspect: colon > 0 && colon < 28 ? line.slice(0, colon) : `Point ${rows.length + 1}`,
        left: (colon > 0 && colon < 28 ? lPart!.slice(colon + 1) : lPart!).trim(),
        right: (rPart || '').trim(),
      });
    } else if (colon > 0 && colon < 34) {
      rows.push({
        aspect: line.slice(0, colon).trim(),
        left: line.slice(colon + 1).trim(),
        right: 'See full verified explanation for contrast',
      });
    }
  }
  return rows.length >= 2 ? { leftLabel, rightLabel, rows } : undefined;
}

export function formatDocToAnswer(
  doc: IndexedDoc,
  pack: SubjectPack,
  requestedFormat: AskAnswerFormat,
  matchScore: number,
  retrievalMs: number
): AskFormattedAnswer {
  const topicById = new Map(pack.modules.flatMap((m) => m.topics.map((t) => [t.id, t] as const)));
  const linkedTopic = doc.topicId ? topicById.get(doc.topicId) : undefined;

  let canonicalTitle = '';
  let baseDetailed = '';
  let baseSimple = '';
  let baseConcise = '';
  let example: string | undefined;
  let formula: string | undefined;
  let headers: string[] = [];
  let keywords: string[] = [];
  let stepByStep: string[] = [];
  let comparison: { leftLabel: string; rightLabel: string; rows: ComparisonRow[] } | undefined;
  let rubric: Array<{ criterion: string; maxMarks: number }> | undefined;
  let examRelevance: string | undefined;
  let reliabilityBadge: AskSourceRef['reliabilityBadge'] = 'Source-backed';
  let resourceLabel = `${pack.subject.code} Syllabus Notes`;
  let provenance: string | null | undefined = null;
  let caution: string | null | undefined = null;

  if (doc.rawKnowledge) {
    const ke = doc.rawKnowledge;
    canonicalTitle = ke.canonicalQuestion;
    baseDetailed = ke.detailedExplanation || ke.examReadyAnswer || ke.shortAnswer || ke.instantAnswer || '';
    baseSimple = ke.simpleExplanation || ke.shortAnswer || firstSentences(baseDetailed, 2);
    baseConcise = ke.instantAnswer || ke.shortAnswer || firstSentences(baseDetailed, 2);
    headers = ke.headers;
    keywords = ke.keywords;
    example = ke.workedExamples[0];
    stepByStep = ke.stepByStep;
    comparison = ke.comparison;
    resourceLabel = ke.sourceRefs.join(', ') || `${pack.subject.code} Knowledge Library`;
    reliabilityBadge =
      ke.verificationStatus === 'verified'
        ? 'Source-backed'
        : ke.verificationStatus === 'reviewed_supplementary'
        ? 'Reviewed supplementary'
        : ke.verificationStatus === 'generated_practice'
        ? 'Generated practice'
        : 'Unverified draft';
  } else if (doc.rawQuestion) {
    const q = doc.rawQuestion;
    canonicalTitle = q.question;
    baseDetailed = q.modelAnswer;
    baseConcise = q.conciseAnswer || firstSentences(q.modelAnswer, 2);
    baseSimple = linkedTopic?.simpleExplanation || firstSentences(baseConcise, 2);
    example = linkedTopic?.example || undefined;
    headers = q.headers.length > 0 ? q.headers : linkedTopic?.headers ?? [];
    keywords = [...new Set([...headers.slice(0, 4), ...extractTokens(doc.titleNorm).slice(0, 5)])];
    rubric = q.rubric;
    examRelevance = `${q.marks}-Mark ${q.type.replace('_', ' ')} · Module ${q.moduleNumber}${q.frequency >= 2 ? ` · Asked ${q.frequency}× in past papers` : ''}`;
    resourceLabel = q.sourceLabel;
    provenance = q.provenance;
    caution = q.caution;
    comparison = tryBuildComparisonFromText(q.question, q.modelAnswer);
    reliabilityBadge =
      q.origin === 'generated_practice'
        ? 'Generated practice'
        : q.origin === 'senior_bank'
        ? 'Reviewed supplementary'
        : 'Source-backed';
  } else if (doc.rawTopic) {
    const t = doc.rawTopic;
    canonicalTitle = t.title;
    baseDetailed = t.detailedExplanation;
    baseSimple = t.simpleExplanation;
    baseConcise = firstSentences(t.detailedExplanation, 2);
    example = t.example || undefined;
    headers = t.headers;
    keywords = extractTokens(doc.titleNorm).slice(0, 6);
    examRelevance = `Module ${t.moduleNumber} · ${t.priority} priority · ${t.questionIds.length} linked exam questions`;
    resourceLabel = t.sourceRefs.join(', ') || `Module ${t.moduleNumber} Notes`;
    comparison = tryBuildComparisonFromText(t.title, t.detailedExplanation);
    reliabilityBadge = 'Source-backed';
  } else if (doc.rawFormula) {
    const f = doc.rawFormula;
    canonicalTitle = `Formula: ${f.name}`;
    formula = f.formula;
    baseDetailed = `${f.name}: ${f.formula}\n\n${f.note}`;
    baseSimple = `${f.name} is calculated as ${f.formula}. ${f.note}`;
    baseConcise = `${f.formula} — ${f.note}`;
    headers = ['Formula', 'Variable meanings', 'Exam working note'];
    keywords = extractTokens(doc.titleNorm);
    examRelevance = 'High-yield numerical formula — always state formula before substitution.';
    resourceLabel = `${pack.subject.code} Formula Sheet`;
    reliabilityBadge = 'Source-backed';
  } else if (doc.rawFramework) {
    const fw = doc.rawFramework;
    canonicalTitle = fw.title;
    baseDetailed = fw.steps;
    baseSimple = fw.steps;
    baseConcise = fw.steps;
    stepByStep = fw.steps.split(/\s*(?:→|->)\s*/).filter(Boolean);
    headers = stepByStep;
    keywords = extractTokens(doc.titleNorm);
    examRelevance = '10-mark structured answer blueprint.';
    resourceLabel = `${pack.subject.code} Answer Frameworks`;
    reliabilityBadge = 'Reviewed supplementary';
  } else if (doc.rawGlossary) {
    const g = doc.rawGlossary;
    canonicalTitle = g.term;
    baseDetailed = g.definition;
    baseSimple = g.definition;
    baseConcise = g.definition;
    headers = [g.term];
    keywords = extractTokens(doc.titleNorm);
    examRelevance = 'Key 2-mark statistical / conceptual definition.';
    resourceLabel = `${pack.subject.code} Key Definitions`;
    reliabilityBadge = 'Source-backed';
  }

  // Format presentation deterministically — never inventing missing variants!
  let deliveredFormat: AskAnswerFormat = requestedFormat;
  let variantNotice: string | undefined;
  let primaryText = baseDetailed;
  let bullets: string[] = [];

  switch (requestedFormat) {
    case 'instant':
      primaryText = firstSentences(baseConcise || baseDetailed, 2);
      break;
    case 'short':
      primaryText = firstSentences(baseConcise || baseDetailed, 2);
      bullets = (headers.length > 0 ? headers : splitIntoPoints(baseDetailed)).slice(0, 4);
      break;
    case 'simple':
      primaryText = baseSimple || firstSentences(baseDetailed, 3);
      if (!doc.rawKnowledge?.simpleExplanation && !doc.rawTopic?.simpleExplanation) {
        variantNotice =
          'No separately authored beginner rewrite exists for this item — showing the clearest concise summary from verified notes.';
      }
      break;
    case 'detailed':
      primaryText = baseDetailed;
      bullets = headers;
      break;
    case 'exam_ready':
      primaryText = doc.rawKnowledge?.examReadyAnswer || baseDetailed;
      bullets = headers;
      if (!doc.rawQuestion && !doc.rawKnowledge?.examReadyAnswer) {
        variantNotice =
          'Showing structured syllabus notes formatted with standard 2M/5M/10M exam guidance. Open linked questions below for mark-specific model answers.';
      }
      break;
    case 'headers_only':
      if (headers.length > 0) {
        primaryText = 'Key revision headings & memory triggers:';
        bullets = headers;
      } else {
        primaryText = 'Extracted key points from verified answer:';
        bullets = splitIntoPoints(baseDetailed).slice(0, 6);
      }
      break;
    case 'step_by_step':
      if (stepByStep.length > 0) {
        primaryText = 'Sequential steps:';
        bullets = stepByStep;
      } else {
        const steps = splitIntoPoints(baseDetailed);
        primaryText = 'Structured step sequence from verified material:';
        bullets = steps;
        if (steps.length < 2) {
          variantNotice = 'No dedicated step-by-step walkthrough is authored for this concept; displaying full verified explanation.';
          deliveredFormat = 'detailed';
          primaryText = baseDetailed;
        }
      }
      break;
    case 'compare':
      if (comparison && comparison.rows.length > 0) {
        primaryText = `Structured comparison: ${comparison.leftLabel} vs ${comparison.rightLabel}`;
      } else {
        deliveredFormat = 'detailed';
        primaryText = baseDetailed;
        variantNotice =
          'No structured comparison table is authored for this topic yet — showing the closest verified explanation. You can request a comparison table via SPILL.';
      }
      break;
  }

  // Related verified questions & topics from the same pack
  const relatedQuestions = pack.questions
    .filter(
      (q) =>
        q.id !== doc.questionId &&
        ((doc.topicId && q.topicId === doc.topicId) || (doc.moduleNumber && q.moduleNumber === doc.moduleNumber))
    )
    .slice(0, 4)
    .map((q) => ({ id: q.id, subjectId: pack.subject.id, marks: q.marks, question: q.question }));

  const relatedTopics = pack.modules
    .flatMap((m) => m.topics)
    .filter(
      (t) =>
        t.id !== doc.topicId &&
        (doc.moduleNumber ? t.moduleNumber === doc.moduleNumber : true)
    )
    .slice(0, 4)
    .map((t) => ({ id: t.id, subjectId: pack.subject.id, moduleNumber: t.moduleNumber, title: t.title }));

  return {
    entryId: doc.entryId,
    kind: doc.kind,
    canonicalTitle,
    requestedFormat,
    deliveredFormat,
    variantNotice,
    primaryText,
    bullets,
    headers,
    keywords,
    example,
    formula,
    comparison,
    examRelevance,
    rubric,
    source: {
      subjectId: pack.subject.id,
      subjectCode: pack.subject.code,
      subjectName: pack.subject.name,
      moduleNumber: doc.moduleNumber,
      moduleTitle: doc.moduleTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      questionId: doc.questionId,
      marks: doc.marks,
      resourceLabel,
      provenance,
      contentVersion: pack.packVersion,
      reliabilityBadge,
      caution,
    },
    relatedQuestions,
    relatedTopics,
    matchScore,
    retrievalMs,
  };
}

// ============================================================================
// MAIN DETERMINISTIC RETRIEVAL ENGINE
// ============================================================================
const MIN_RELIABLE_SCORE = 14;

export function runAskQuery(args: {
  query: string;
  packs: SubjectPack[];
  scope: AskSearchScope;
  context: AskContext;
  format: AskAnswerFormat;
}): AskQueryResponse {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const sanitizedQuery = sanitizeAcademicText(args.query);
  const norm = normalizeQueryText(sanitizedQuery);

  if (norm.length < 2 || args.packs.length === 0) {
    const ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
    return {
      status: 'no_match',
      sanitizedQuery,
      alternateMatches: [],
      noMatchMessage: "We haven't covered this question yet.",
      suggestedTopics: [],
      suggestedQuestions: [],
      retrievalMs: ms,
    };
  }

  const coreTokens = extractTokens(norm);
  const { expanded } = expandTokensWithAliases(coreTokens);
  const packMap = new Map(args.packs.map((p) => [p.subject.id, p]));

  // Filter packs by requested scope
  const targetPacks = args.packs.filter((p) => {
    if (args.scope === 'topic' || args.scope === 'module' || args.scope === 'subject') {
      return args.context.subjectId ? p.subject.id === args.context.subjectId : true;
    }
    return true;
  });

  // Reviewed supplementary evidence: CAP is distinct from quorum intersection.
  // Scope to the relevant course and topic; do not claim this is a university-authored answer.
  if (/\bcap theorem\b/.test(norm) && /^(what is|explain|define|describe|cap theorem)/.test(norm) && !/\b(compare|versus|vs|difference)\b/.test(norm)) {
    const pack=targetPacks.find(p=>p.subject.shortCode==='DMND');
    if(pack){
      const {docs}=getPackIndex(pack);
      const doc=docs.find(d=>d.kind==='topic'&&d.topicId==='dmnd-23csede21-m2-t6-consistency-availability-quorum'&&(!args.context.moduleNumber||args.scope!=='module'||d.moduleNumber===args.context.moduleNumber)&&(!args.context.topicId||args.scope!=='topic'||d.topicId===args.context.topicId));
      if(doc){
        const ms=Math.round(((typeof performance!=='undefined'?performance.now():Date.now())-t0)*100)/100;
        const answer=formatDocToAnswer(doc,pack,args.format,100,ms);
        const points=['Consistency: successful reads reflect the latest completed write, under the single-copy consistency model.','Availability: every request to a non-failing node eventually receives a valid response.','Partition tolerance: the system must cope with communication failures between nodes.','During a network partition, a distributed system cannot guarantee both consistency and availability. Quorum overlap is a separate property, not a proof of linearizability.'];
        answer.canonicalTitle='CAP theorem';
        answer.primaryText=args.format==='headers_only'?'Key revision headings:':'CAP stands for consistency, availability and partition tolerance. During a network partition, a distributed data system must sacrifice either the guarantee of consistency or the guarantee of availability.';
        answer.headers=['Consistency','Availability','Partition tolerance','Trade-off during a network partition'];
        answer.bullets=args.format==='instant'?[]:args.format==='headers_only'?answer.headers:points;
        answer.keywords=['CAP','consistency','availability','partition tolerance'];
        answer.example=undefined;answer.comparison=undefined;answer.formula=undefined;answer.rubric=undefined;
        answer.variantNotice='Reviewed supplementary explanation of CAP; the linked university pack topic covers quorum overlap.';
        answer.deliveredFormat=args.format==='compare'||args.format==='step_by_step'?'detailed':args.format;
        answer.source={...answer.source,resourceLabel:'IBM: What is the CAP theorem?',provenance:'https://www.ibm.com/think/topics/cap-theorem (reviewed 14 Dec 2026; supplementary, not university-authored)',reliabilityBadge:'Reviewed supplementary',caution:null};
        return {status:'answered',sanitizedQuery,answer,alternateMatches:[],suggestedTopics:[],suggestedQuestions:[],retrievalMs:ms};
      }
    }
  }

  // Route explicit BCST report-format questions to the actual sourced report-writing topic.
  // The source does not cover an executive summary as a separate section; disclose that gap.
  if (/\breport\b/.test(norm) && /\b(structure|format|writing|summary)\b/.test(norm) && !/\bproposal\b/.test(norm)) {
    for (const pack of targetPacks) {
      if (pack.subject.shortCode !== 'BCST') continue;
      const { docs } = getPackIndex(pack);
      const doc = docs.find(d => d.kind === 'topic' && d.titleNorm === 'report writing' &&
        (!args.context.moduleNumber || args.scope !== 'module' || d.moduleNumber === args.context.moduleNumber) &&
        (!args.context.topicId || args.scope !== 'topic' || d.topicId === args.context.topicId));
      if (!doc) continue;
      const ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;
      const answer = formatDocToAnswer(doc, pack, args.format, 100, ms);
      if (/\bexecutive summary\b/.test(norm)) answer.variantNotice = 'The published report-writing notes cover the report structure, but do not separately explain an executive summary. That part needs a reviewed source.';
      return {status:'answered',sanitizedQuery,answer,alternateMatches:[],suggestedTopics:[],suggestedQuestions:[],retrievalMs:ms};
    }
  }
  const scored: Array<{ doc: IndexedDoc; pack: SubjectPack; score: number }> = [];
  const lensBySubject=new Map<string,LensHit>();

  for (const pack of targetPacks) {
    const { docs, idf, defaultIdf } = getPackIndex(pack);
    const prediction=predictLens(trainLens(pack),sanitizedQuery,{
      moduleNumber:args.scope==='module'?args.context.moduleNumber:undefined,
      topicId:args.scope==='topic'?args.context.topicId:undefined
    });
    if(prediction.strong)lensBySubject.set(pack.subject.id,prediction.strong);
    const weightOf = (tok: string) => idf.get(tok) ?? defaultIdf;

    // Pre-resolve out-of-vocabulary typos ONCE against the pack's unique title vocabulary (O(V) instead of O(Docs * Tokens))
    const typoTargets = new Map<string, string[]>();
    for (const tok of coreTokens) {
      if (tok.length >= 5 && !idf.has(tok)) {
        const maxD = tok.length >= 8 ? 2 : 1;
        const matches: string[] = [];
        for (const vocabWord of idf.keys()) {
          if (vocabWord.length >= 5 && boundedEditDistance(tok, vocabWord, maxD) <= maxD) {
            matches.push(vocabWord);
          }
        }
        if (matches.length > 0) typoTargets.set(tok, matches);
      }
    }

    for (const doc of docs) {
      if (args.scope === 'topic' && args.context.topicId && doc.topicId !== args.context.topicId) {
        continue;
      }
      if (args.scope === 'module' && args.context.moduleNumber && doc.moduleNumber !== args.context.moduleNumber) {
        continue;
      }

      // Named frameworks must be supported explicitly; generic communication notes
      // are not evidence for the seven Cs.
      if(coreTokens.includes('7cs')&&!doc.titleTokens.has('7cs')&&!doc.bodyTokens.has('7cs')){
        const supported=ACADEMIC_ALIASES['7cs']!.filter(t=>doc.titleTokens.has(t)||doc.bodyTokens.has(t));
        if(supported.length<5)continue;
      }
      let score = 0;
      let exactPhraseMatched = false;

      // 1. Exact canonical or alternate phrase match
      for (const phrase of doc.phrasesNorm) {
        if (phrase === norm) {
          score += 95;
          exactPhraseMatched = true;
        } else if (phrase.includes(norm) && norm.length >= 5) {
          score += 44;
          exactPhraseMatched = true;
        } else if (norm.includes(phrase) && phrase.length >= 6) {
          score += 36;
          exactPhraseMatched = true;
        }
      }

      // 2. Core token & prefix & bounded typo-tolerant matching (IDF-weighted)
      let coreMatched = 0;
      let titleExactOrTypoMatches = 0;
      for (const tok of coreTokens) {
        const w = weightOf(tok);
        if (doc.titleTokens.has(tok)) {
          score += 18 * w;
          coreMatched++;
          titleExactOrTypoMatches++;
          continue;
        }
        // Prefix match in title
        let matched = false;
        if (tok.length >= 3) {
          for (const dt of doc.titleTokens) {
            if (dt.startsWith(tok) || (dt.length >= 4 && tok.startsWith(dt))) {
              score += 13 * weightOf(dt);
              coreMatched++;
              titleExactOrTypoMatches++;
              matched = true;
              break;
            }
          }
        }
        if (matched) continue;

        // If token is a known academic acronym/alias, check if its primary expansion hits the title
        const tokAliases = ACADEMIC_ALIASES[tok];
        if (tokAliases && tokAliases.length > 0) {
          const primaryHits = tokAliases.slice(0, 3).filter((a) => doc.titleTokens.has(a));
          if (primaryHits.length >= 2 || (tokAliases.length <= 2 && primaryHits.length >= 1)) {
            score += 17 * primaryHits.reduce((acc, a) => acc + weightOf(a), 0) / primaryHits.length;
            coreMatched++;
            titleExactOrTypoMatches++;
            continue;
          }
        }

        // Pre-resolved OOV bounded typo matches in title (O(1) lookup per doc)
        const typoCandidates = typoTargets.get(tok);
        if (typoCandidates) {
          for (const dt of typoCandidates) {
            if (doc.titleTokens.has(dt)) {
              score += 14 * weightOf(dt);
              coreMatched++;
              titleExactOrTypoMatches++;
              matched = true;
              break;
            }
          }
        }
        if (matched) continue;

        if (doc.bodyTokens.has(tok)) {
          score += 6.5 * w;
          coreMatched++;
          continue;
        }
      }

      // 3. Synonym / Acronym expansion bonus (IDF-weighted, capped so noisy aliases don't overwhelm exact title terms)
      let aliasScore = 0;
      for (const exp of expanded) {
        if (coreTokens.includes(exp)) continue;
        const w = weightOf(exp);
        if (doc.titleTokens.has(exp)) aliasScore += 8.5 * w;
        else if (doc.bodyTokens.has(exp)) aliasScore += 2.5 * w;
      }
      score += Math.min(34, aliasScore);

      if (score <= 0 || (!exactPhraseMatched && coreMatched===0)) continue;

      // Multi-term coverage guard: reject weak coincidental hits on unrelated / out-of-syllabus queries
      if (coreTokens.length >= 2 && !exactPhraseMatched) {
        const ratio = coreMatched / coreTokens.length;
        if (coreTokens.length >= 4 && ratio < 0.45 && titleExactOrTypoMatches === 0) continue;
        if (coreTokens.length >= 4 && ratio < 0.35) continue;
        if (ratio >= 0.8) score *= 1.32;
        else if (ratio < 0.4 && score < 36) continue;
      }

      // Prefer the actual requested topic over incidental mentions in long case-study answers.
      if(pack.subject.shortCode==='BCST'){
        if(/\breport\b/.test(norm)&&/\b(structure|format|writing|summary)\b/.test(norm)&&!/\bproposal\b/.test(norm)&&/\bproposal\b/.test(doc.titleNorm))continue;
        if(/\binterview\b/.test(norm)&&/\b(prepar\w*|candidate)\b/.test(norm)&&/interview types and preparation/.test(doc.titleNorm))score+=95;
        if(/\breport\b/.test(norm)&&/\b(structure|format|writing|summary)\b/.test(norm)&&/^(report writing|business report)/.test(doc.titleNorm))score+=95;
      }
      // Context boost (current subject / module / topic)
      if (args.context.subjectId && doc.subjectId === args.context.subjectId) score += 8;
      if (args.context.moduleNumber && doc.moduleNumber === args.context.moduleNumber) score += 4;
      if (args.context.topicId && doc.topicId === args.context.topicId) score += 6;

      // Locally learned topic alignment: modest bonus only after lexical evidence gates.
      if(prediction.strong&&doc.topicId===prediction.strong.topicId)score+=12;
      // Verification & comparison bonus
      score += doc.verificationRank;
      if (args.format === 'compare' && (doc.titleNorm.includes('vs') || doc.titleNorm.includes('differentiate') || doc.titleNorm.includes('compare'))) {
        score += 14;
      }
      if (args.format === 'exam_ready' && doc.kind === 'question') {
        score += 6;
      }

      if (score >= MIN_RELIABLE_SCORE) {
        scored.push({ doc, pack, score });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const elapsed = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 100) / 100;

  // No reliable match -> Honest fallback ("We haven't covered this question yet.")
  if (scored.length === 0) {
    const fallbackPack = (args.context.subjectId ? packMap.get(args.context.subjectId) : undefined) ?? targetPacks[0];
    const suggestedTopics = fallbackPack
      ? fallbackPack.modules
          .flatMap((m) => m.topics)
          .slice(0, 4)
          .map((t) => ({
            id: t.id,
            subjectId: fallbackPack.subject.id,
            subjectCode: fallbackPack.subject.code,
            moduleNumber: t.moduleNumber,
            title: t.title,
          }))
      : [];
    const suggestedQuestions = fallbackPack
      ? fallbackPack.questions.slice(0, 4).map((q) => ({
          id: q.id,
          subjectId: fallbackPack.subject.id,
          subjectCode: fallbackPack.subject.code,
          marks: q.marks,
          question: q.question,
        }))
      : [];

    return {
      status: 'no_match',
      sanitizedQuery,
      alternateMatches: [],
      noMatchMessage: "We haven't covered this question yet.",
      suggestedTopics,
      suggestedQuestions,
      retrievalMs: elapsed,
    };
  }

  // Cross-subject ambiguity check (only when user hasn't pinned a subject context & 2+ subjects score closely)
  if (!args.context.subjectId && (args.scope === 'downloaded' || args.scope === 'all_published')) {
    const topBySubject = new Map<string, { doc: IndexedDoc; pack: SubjectPack; score: number }>();
    for (const item of scored) {
      if (!topBySubject.has(item.pack.subject.id)) {
        topBySubject.set(item.pack.subject.id, item);
      }
    }
    const rankedSubjects = [...topBySubject.values()].sort((a, b) => b.score - a.score);
    if (
      rankedSubjects.length >= 2 &&
      rankedSubjects[1]!.score >= rankedSubjects[0]!.score * 0.85 &&
      rankedSubjects[0]!.score < 85
    ) {
      return {
        status: 'ambiguous',
        sanitizedQuery,
        alternateMatches: rankedSubjects
          .slice(0, 3)
          .map((item) => formatDocToAnswer(item.doc, item.pack, args.format, item.score, elapsed)),
        clarifyingQuestion: `“${sanitizedQuery}” appears across multiple subjects. Which subject are you studying?`,
        ambiguousChoices: rankedSubjects.slice(0, 3).map((item) => ({
          subjectId: item.pack.subject.id,
          subjectCode: item.pack.subject.code,
          subjectName: item.pack.subject.name,
          topTitle: item.doc.rawQuestion?.question || item.doc.rawTopic?.title || item.doc.titleNorm,
        })),
        suggestedTopics: [],
        suggestedQuestions: [],
        retrievalMs: elapsed,
      };
    }
  }

  const best = scored[0]!;
  const primaryAnswer = formatDocToAnswer(best.doc, best.pack, args.format, best.score, elapsed);
  const lens=lensBySubject.get(best.pack.subject.id);
  const alternates = scored
    .slice(1, 5)
    .map((item) => formatDocToAnswer(item.doc, item.pack, args.format, item.score, elapsed));

  return {
    status: 'answered',
    sanitizedQuery,
    answer: primaryAnswer,
    lensEvidence:lens&&lens.topicId===best.doc.topicId?{topicId:lens.topicId,title:lens.title,subjectId:best.pack.subject.id}:undefined,
    alternateMatches: alternates,
    suggestedTopics: [],
    suggestedQuestions: [],
    retrievalMs: elapsed,
  };
}

// ============================================================================
// DETERMINISTIC CONTEXTUAL FOLLOW-UP RESOLVER (Section 10)
// ============================================================================
export function resolveAskFollowUp(args: {
  followUp: string;
  session: AskSessionState;
  packs: SubjectPack[];
  currentFormat: AskAnswerFormat;
}): { handled: boolean; formatOverride?: AskAnswerFormat; response?: AskQueryResponse; note?: string } {
  const clean = normalizeQueryText(args.followUp);
  const prev = args.session.currentAnswer;
  if (!prev) return { handled: false };

  const pack = args.packs.find((p) => p.subject.id === prev.source.subjectId);
  if (!pack) return { handled: false };

  // Format-switching follow-ups
  if (/^(make it shorter|shorter|brief|tldr|instant|one line)$/.test(clean)) {
    const res = runAskQuery({
      query: prev.canonicalTitle,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: 'instant',
    });
    return { handled: true, formatOverride: 'instant', response: res, note: 'Shortened using verified summary.' };
  }

  if (/(explain simply|simpler|simple|beginner|easy words)/.test(clean)) {
    const res = runAskQuery({
      query: prev.canonicalTitle,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: 'simple',
    });
    return { handled: true, formatOverride: 'simple', response: res };
  }

  if (/(in detail|more detail|detailed|expand|elaborate)/.test(clean)) {
    const res = runAskQuery({
      query: prev.canonicalTitle,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: 'detailed',
    });
    return { handled: true, formatOverride: 'detailed', response: res };
  }

  if (/(headers|headings|key points|bullet)/.test(clean)) {
    const res = runAskQuery({
      query: prev.canonicalTitle,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: 'headers_only',
    });
    return { handled: true, formatOverride: 'headers_only', response: res };
  }

  if (/(step by step|steps|procedure|worked)/.test(clean)) {
    const res = runAskQuery({
      query: prev.canonicalTitle,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: 'step_by_step',
    });
    return { handled: true, formatOverride: 'step_by_step', response: res };
  }

  // Example follow-up
  if (/(give me an example|example|real life|illustration)/.test(clean)) {
    if (prev.example) {
      return {
        handled: true,
        response: {
          status: 'answered',
          sanitizedQuery: args.followUp,
          answer: {
            ...prev,
            primaryText: `Worked Example / Anchor for ${prev.canonicalTitle}:\n\n${prev.example}`,
            variantNotice: 'Retrieved directly from verified syllabus topic examples.',
          },
          alternateMatches: [],
          suggestedTopics: [],
          suggestedQuestions: [],
          retrievalMs: 0.5,
        },
      };
    }
    return {
      handled: true,
      response: {
        status: 'answered',
        sanitizedQuery: args.followUp,
        answer: {
          ...prev,
          variantNotice: 'No standalone example is tagged separately for this item — review the full explanation or related questions below.',
        },
        alternateMatches: [],
        suggestedTopics: [],
        suggestedQuestions: [],
        retrievalMs: 0.5,
      },
    };
  }

  // Mark-specific follow-up ("Can I write this for 5 marks?" / "for 2 marks" / "for 10 marks")
  const markMatch = clean.match(/\b(2|5|10|two|five|ten)\s*marks?\b/);
  if (markMatch) {
    const markMap: Record<string, number> = { '2': 2, two: 2, '5': 5, five: 5, '10': 10, ten: 10 };
    const targetMarks = markMap[markMatch[1]!] ?? 5;
    const topicQs = pack.questions.filter(
      (q) => q.marks === targetMarks && (prev.source.topicId ? q.topicId === prev.source.topicId : q.moduleNumber === prev.source.moduleNumber)
    );
    if (topicQs[0]) {
      const res = runAskQuery({
        query: topicQs[0].question,
        packs: [pack],
        scope: 'subject',
        context: { subjectId: pack.subject.id, moduleNumber: topicQs[0].moduleNumber, topicId: topicQs[0].topicId },
        format: 'exam_ready',
      });
      return {
        handled: true,
        formatOverride: 'exam_ready',
        response: res,
        note: `Found a verified ${targetMarks}-mark question on this exact topic.`,
      };
    }
    return {
      handled: true,
      formatOverride: 'exam_ready',
      response: {
        status: 'answered',
        sanitizedQuery: args.followUp,
        answer: {
          ...prev,
          requestedFormat: 'exam_ready',
          deliveredFormat: 'exam_ready',
          variantNotice: `No dedicated ${targetMarks}-mark past question exists for this exact item. Guidance for ${targetMarks}M: ${
            targetMarks === 2
              ? 'Write crisp definition + 1 distinguishing point or example.'
              : targetMarks === 5
              ? 'Write definition + 4–5 headings + relevant example/formula.'
              : 'Write introduction + 6–8 headings + diagram/code/working + limitations + conclusion.'
          }`,
        },
        alternateMatches: [],
        suggestedTopics: [],
        suggestedQuestions: [],
        retrievalMs: 0.5,
      },
    };
  }

  // Contextual expansion ("advantages", "disadvantages", "limitations", "difference", "second point")
  if (/(advantage|disadvantage|limitation|merit|demerit|difference|compare|point)/.test(clean)) {
    const combinedQuery = `${prev.source.topicTitle || prev.canonicalTitle} ${clean}`;
    const res = runAskQuery({
      query: combinedQuery,
      packs: [pack],
      scope: 'subject',
      context: { subjectId: pack.subject.id, moduleNumber: prev.source.moduleNumber, topicId: prev.source.topicId },
      format: clean.includes('difference') || clean.includes('compare') ? 'compare' : args.currentFormat,
    });
    return { handled: true, response: res };
  }

  return { handled: false };
}
