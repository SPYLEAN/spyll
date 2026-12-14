/**
 * Independent 100-Query ASK Retrieval Quality Benchmark (25 queries × 4 subjects)
 * Covers: Exact, Rephrased, Acronym, Misspelling, Multi-concept, Ambiguous,
 * Unsupported (must abstain), Follow-up, Mark-specific, and Missing answer variants.
 * Prints real measured accuracy, false-positive rate, abstention rate & latency (P50/P95/Max).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ContentManifest, SubjectPack } from '../../src/schema/contentPack';
import type { AskAnswerFormat } from '../../src/lib/db';
import {
  clearAskIndexCache,
  resolveAskFollowUp,
  runAskQuery,
  type AskSearchScope,
} from '../../src/engines/askEngine';

const packsDir = path.resolve('public/content/packs');
const rmPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'rm-22hss203/1.0.0/pack.json'), 'utf8'));
const bcstPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'bcst-22hss101/1.0.0/pack.json'), 'utf8'));
const bpPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'bp-23csede11/1.0.0/pack.json'), 'utf8'));
const dmndPack: SubjectPack = JSON.parse(fs.readFileSync(path.join(packsDir, 'dmnd-23csede21/1.0.0/pack.json'), 'utf8'));
const legacyPacks = [rmPack, bcstPack, bpPack, dmndPack];
const manifest:ContentManifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8'));
const publishedPacks=manifest.subjects.map(entry=>JSON.parse(fs.readFileSync('public'+entry.url,'utf8')) as SubjectPack);

type QueryKind =
  | 'exact'
  | 'rephrased'
  | 'acronym'
  | 'misspelling'
  | 'multi_concept'
  | 'ambiguous'
  | 'unsupported'
  | 'follow_up'
  | 'mark_specific'
  | 'missing_variant';

interface EvalCase {
  id: string;
  subjectId: string | null; // null = cross-subject / downloaded scope
  scope: AskSearchScope;
  kind: QueryKind;
  query: string;
  format: AskAnswerFormat;
  expectedStatus: 'answered' | 'no_match' | 'ambiguous_or_answered';
  expectMatchRegex?: RegExp;
  expectSubjectCode?: string;
  followUp?: string;
  expectVariantNotice?: boolean;
}

const EVAL_CASES: EvalCase[] = [
  // ======================== RM (22HSS203) — 25 Queries ========================
  { id: 'RM-01', subjectId: 'rm-22hss203', scope: 'subject', kind: 'exact', query: 'Define research.', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /systematic|pertinent|scientific/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-02', subjectId: 'rm-22hss203', scope: 'subject', kind: 'exact', query: 'Differentiate between research methods and research methodology.', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /method|methodology/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-03', subjectId: 'rm-22hss203', scope: 'subject', kind: 'exact', query: 'Explain the tests of sound measurement: validity, reliability and practicality.', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /validity|reliability|practicality/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-04', subjectId: 'rm-22hss203', scope: 'subject', kind: 'rephrased', query: 'How is primary data different from secondary data?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /primary|secondary/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-05', subjectId: 'rm-22hss203', scope: 'subject', kind: 'rephrased', query: 'What are Fisher principles of experimental design?', format: 'headers_only', expectedStatus: 'answered', expectMatchRegex: /replication|randomi|local control|experimental/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-06', subjectId: 'rm-22hss203', scope: 'subject', kind: 'rephrased', query: 'Explain the difference between questionnaire and schedule', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /questionnaire|schedule/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-07', subjectId: 'rm-22hss203', scope: 'subject', kind: 'rephrased', query: 'What is a pilot study and why do researchers run it?', format: 'simple', expectedStatus: 'answered', expectMatchRegex: /pilot/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-08', subjectId: 'rm-22hss203', scope: 'subject', kind: 'acronym', query: 'Explain NOIR scales', format: 'short', expectedStatus: 'answered', expectMatchRegex: /nominal|ordinal|interval|ratio/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-09', subjectId: 'rm-22hss203', scope: 'subject', kind: 'acronym', query: 'What is EDDH in research objectives?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /exploratory|descriptive|diagnostic/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-10', subjectId: 'rm-22hss203', scope: 'subject', kind: 'acronym', query: 'CVR formula', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /cvr|n\/2|lawshe/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-11', subjectId: 'rm-22hss203', scope: 'subject', kind: 'acronym', query: 'ECCT data processing steps', format: 'step_by_step', expectedStatus: 'answered', expectMatchRegex: /edit|cod|classif|tabulat/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-12', subjectId: 'rm-22hss203', scope: 'subject', kind: 'misspelling', query: 'cronbak alpha reliability', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /cronbach|alpha|consistency/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-13', subjectId: 'rm-22hss203', scope: 'subject', kind: 'misspelling', query: 'questonaire construction guidelines', format: 'short', expectedStatus: 'answered', expectMatchRegex: /questionnaire/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-14', subjectId: 'rm-22hss203', scope: 'subject', kind: 'misspelling', query: 'hypthesis testing null and alternative', format: 'short', expectedStatus: 'answered', expectMatchRegex: /hypothesis|h0|null/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-15', subjectId: 'rm-22hss203', scope: 'subject', kind: 'multi_concept', query: 'Correlation and linear regression analysis', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /correlation|regression/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-16', subjectId: 'rm-22hss203', scope: 'subject', kind: 'multi_concept', query: 'Measures of central tendency and dispersion skewness', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /mean|median|dispersion|skewness/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-17', subjectId: 'rm-22hss203', scope: 'subject', kind: 'multi_concept', query: 'Likert scale and semantic differential rating', format: 'short', expectedStatus: 'answered', expectMatchRegex: /likert|rating|semantic/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-18', subjectId: 'rm-22hss203', scope: 'subject', kind: 'mark_specific', query: 'What is abduction? State in one line how it differs from deduction.', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /abduction|deduction/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-19', subjectId: 'rm-22hss203', scope: 'subject', kind: 'mark_specific', query: 'Explain probability and non-probability sampling methods', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /sampling|probability/i, expectSubjectCode: '22HSS203' },
  { id: 'RM-20', subjectId: 'rm-22hss203', scope: 'subject', kind: 'follow_up', query: 'Explain research design', format: 'short', expectedStatus: 'answered', expectMatchRegex: /design|blueprint/i, followUp: 'Can I write this for 5 marks?' },
  { id: 'RM-21', subjectId: 'rm-22hss203', scope: 'subject', kind: 'follow_up', query: 'Measurement scales NOIR', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /nominal|ordinal/i, followUp: 'Give me an example' },
  { id: 'RM-22', subjectId: 'rm-22hss203', scope: 'subject', kind: 'missing_variant', query: 'Type I error', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /type i|reject|h0/i, expectVariantNotice: true },
  { id: 'RM-23', subjectId: null, scope: 'downloaded', kind: 'ambiguous', query: 'case study', format: 'short', expectedStatus: 'ambiguous_or_answered' },
  { id: 'RM-24', subjectId: 'rm-22hss203', scope: 'subject', kind: 'unsupported', query: 'Explain backpropagation gradient vanishing in transformers', format: 'short', expectedStatus: 'no_match' },
  { id: 'RM-25', subjectId: 'rm-22hss203', scope: 'subject', kind: 'unsupported', query: 'Derive Navier Stokes turbulence closure equations', format: 'detailed', expectedStatus: 'no_match' },

  // ======================== BCST (22HSS101) — 25 Queries ========================
  { id: 'BCST-01', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'exact', query: 'Define storytelling in business communication.', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /storytelling|narrative|audience/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-02', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'exact', query: 'List any two personal traits of a persuasive speaker.', format: 'short', expectedStatus: 'answered', expectMatchRegex: /credibility|empathy|confidence|clarity|authentic/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-03', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'rephrased', query: 'How do you write an effective business email?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /email|subject|tone|clear/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-04', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'rephrased', query: 'What makes a strong job resume and cover letter?', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /resume|résumé|cover|career/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-05', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'rephrased', query: 'Explain barriers to effective communication', format: 'headers_only', expectedStatus: 'answered', expectMatchRegex: /barrier|noise|communication/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-06', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'rephrased', query: 'How should a candidate prepare for a job interview?', format: 'step_by_step', expectedStatus: 'answered', expectMatchRegex: /interview/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-07', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'rephrased', query: 'What are the key elements of negotiation skills?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /negotiation/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-08', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'acronym', query: 'Explain 7Cs of communication', format: 'headers_only', expectedStatus: 'answered', expectMatchRegex: /clarity|concise|complete|courtes|correct/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-09', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'acronym', query: 'What is GD in recruitment?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /group discussion/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-10', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'acronym', query: 'How to write a good CV career objective?', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /career|objective|resume|résumé/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-11', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'acronym', query: 'What is a memo in professional writing?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /memo|memorandum|internal/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-12', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'misspelling', query: 'persuasve speaking ethos pathos logos', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /ethos|pathos|logos|persuasi/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-13', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'misspelling', query: 'presentaton skills and visual aids', format: 'short', expectedStatus: 'answered', expectMatchRegex: /presentation|slide|visual/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-14', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'misspelling', query: 'negotiaton strategies win win', format: 'short', expectedStatus: 'answered', expectMatchRegex: /negotiation/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-15', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'multi_concept', query: 'Verbal communication active listening and rapport building', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /verbal|listening|rapport/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-16', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'multi_concept', query: 'Business report structure and executive summary', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /report/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-17', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'multi_concept', query: 'Nonverbal body language posture and eye contact', format: 'short', expectedStatus: 'answered', expectMatchRegex: /body|non-?verbal|eye|posture/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-18', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'mark_specific', query: 'Explain the communication process with sender message channel feedback', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /sender|message|channel|feedback/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-19', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'mark_specific', query: 'Draft a formal business letter or report', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /letter|report|formal/i, expectSubjectCode: '22HSS101' },
  { id: 'BCST-20', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'follow_up', query: 'Communication and storytelling', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /communication|storytelling/i, followUp: 'Make it shorter' },
  { id: 'BCST-21', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'follow_up', query: 'Negotiation skills', format: 'short', expectedStatus: 'answered', expectMatchRegex: /negotiation/i, followUp: 'Headers' },
  { id: 'BCST-22', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'missing_variant', query: 'Define storytelling in business communication.', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /storytelling/i, expectVariantNotice: true },
  { id: 'BCST-23', subjectId: null, scope: 'downloaded', kind: 'ambiguous', query: 'audience', format: 'short', expectedStatus: 'ambiguous_or_answered' },
  { id: 'BCST-24', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'unsupported', query: 'Explain Kubernetes pod autoscaling horizontal HPA YAML', format: 'short', expectedStatus: 'no_match' },
  { id: 'BCST-25', subjectId: 'bcst-22hss101', scope: 'subject', kind: 'unsupported', query: 'Solve Dijkstra shortest path adjacency heap complexity', format: 'detailed', expectedStatus: 'no_match' },

  // ======================== BP (23CSEDE11) — 25 Queries ========================
  { id: 'BP-01', subjectId: 'bp-23csede11', scope: 'subject', kind: 'exact', query: 'Define Back-End Development. Mention any one major responsibility of the back end.', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /server-side|back-end|data/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-02', subjectId: 'bp-23csede11', scope: 'subject', kind: 'exact', query: 'What is Node.js? Mention one important feature of Node.js.', format: 'short', expectedStatus: 'answered', expectMatchRegex: /node\.?js|v8|runtime|non-blocking|event/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-03', subjectId: 'bp-23csede11', scope: 'subject', kind: 'exact', query: 'Why is app.use(express.json()) used in an Express application?', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /json|req\.body|middleware/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-04', subjectId: 'bp-23csede11', scope: 'subject', kind: 'rephrased', query: 'How does the HTTP request response cycle work in web apps?', format: 'step_by_step', expectedStatus: 'answered', expectMatchRegex: /request|response|client|server/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-05', subjectId: 'bp-23csede11', scope: 'subject', kind: 'rephrased', query: 'Difference between front end and back end', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /front|back|browser|server/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-06', subjectId: 'bp-23csede11', scope: 'subject', kind: 'rephrased', query: 'How do props and state work in React components?', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /props|state|component/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-07', subjectId: 'bp-23csede11', scope: 'subject', kind: 'rephrased', query: 'Explain Mongoose schema and model in MongoDB', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /mongoose|schema|model/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-08', subjectId: 'bp-23csede11', scope: 'subject', kind: 'acronym', query: 'What does REPL stand for in Node?', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /read|eval|print|loop|repl/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-09', subjectId: 'bp-23csede11', scope: 'subject', kind: 'acronym', query: 'What is NPM and package.json?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /npm|package/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-10', subjectId: 'bp-23csede11', scope: 'subject', kind: 'acronym', query: 'Explain JSX in React', format: 'short', expectedStatus: 'answered', expectMatchRegex: /jsx|javascript|xml|react/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-11', subjectId: 'bp-23csede11', scope: 'subject', kind: 'acronym', query: 'REST CRUD routes in Express', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /get|post|put|delete|crud|rest/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-12', subjectId: 'bp-23csede11', scope: 'subject', kind: 'misspelling', query: 'midleware in expresjs', format: 'short', expectedStatus: 'answered', expectMatchRegex: /middleware|next|req|res/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-13', subjectId: 'bp-23csede11', scope: 'subject', kind: 'misspelling', query: 'monogdb crud operatons', format: 'short', expectedStatus: 'answered', expectMatchRegex: /mongodb|crud|insert|find|update|delete/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-14', subjectId: 'bp-23csede11', scope: 'subject', kind: 'misspelling', query: 'componets and usestate react', format: 'short', expectedStatus: 'answered', expectMatchRegex: /state|component|react/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-15', subjectId: 'bp-23csede11', scope: 'subject', kind: 'multi_concept', query: 'Express routing route parameters and query strings', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /param|query|route/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-16', subjectId: 'bp-23csede11', scope: 'subject', kind: 'multi_concept', query: 'React controlled inputs forms and event handling', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /controlled|form|input|event/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-17', subjectId: 'bp-23csede11', scope: 'subject', kind: 'multi_concept', query: 'Connect Express API with MongoDB using Mongoose', format: 'step_by_step', expectedStatus: 'answered', expectMatchRegex: /express|mongoose|mongodb/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-18', subjectId: 'bp-23csede11', scope: 'subject', kind: 'mark_specific', query: 'Explain HTTP status codes 200 201 400 404 500', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /200|404|500|status/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-19', subjectId: 'bp-23csede11', scope: 'subject', kind: 'mark_specific', query: 'Create a basic HTTP server in Node.js', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /http|createserver|listen/i, expectSubjectCode: '23CSEDE11' },
  { id: 'BP-20', subjectId: 'bp-23csede11', scope: 'subject', kind: 'follow_up', query: 'Express middleware', format: 'short', expectedStatus: 'answered', expectMatchRegex: /middleware/i, followUp: 'Explain in detail' },
  { id: 'BP-21', subjectId: 'bp-23csede11', scope: 'subject', kind: 'follow_up', query: 'React state and events', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /state|event/i, followUp: 'Can I write this for 10 marks?' },
  { id: 'BP-22', subjectId: 'bp-23csede11', scope: 'subject', kind: 'missing_variant', query: 'What does REPL stand for?', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /repl|read/i, expectVariantNotice: true },
  { id: 'BP-23', subjectId: null, scope: 'downloaded', kind: 'ambiguous', query: 'MongoDB data modeling', format: 'short', expectedStatus: 'ambiguous_or_answered' },
  { id: 'BP-24', subjectId: 'bp-23csede11', scope: 'subject', kind: 'unsupported', query: 'Explain Rust borrow checker lifetime elision rules', format: 'short', expectedStatus: 'no_match' },
  { id: 'BP-25', subjectId: 'bp-23csede11', scope: 'subject', kind: 'unsupported', query: 'Write Verilog FSM traffic light controller testbench', format: 'detailed', expectedStatus: 'no_match' },

  // ======================== DMND (23CSEDE21) — 25 Queries ========================
  { id: 'DMND-01', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'exact', query: 'What are two core benefits of traditional relational databases?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /persistent|concurrency|relational|integration/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-02', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'What is impedance mismatch in relational databases?', format: 'simple', expectedStatus: 'answered', expectMatchRegex: /impedance|mismatch|object|table/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-03', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'Explain aggregate data model in NoSQL', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /aggregate/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-04', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'How does sharding differ from replication?', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /sharding|replication/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-05', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'When should you embed documents vs reference them?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /embed|referenc|document/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-06', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'Explain column-family stores like Cassandra', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /column|cassandra|row|family/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-07', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'rephrased', query: 'How do graph databases like Neo4j model relationships?', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /graph|neo4j|node|relationship/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-08', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'acronym', query: 'What is CAP theorem?', format: 'short', expectedStatus: 'answered', expectMatchRegex: /consistency|availability|partition/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-09', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'acronym', query: 'Explain ACID vs BASE', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /acid|base|eventual|atomicity/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-10', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'acronym', query: 'What is a KV store in NoSQL?', format: 'instant', expectedStatus: 'answered', expectMatchRegex: /key.?value/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-11', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'acronym', query: 'Explain DBMS and RDBMS limitations for big clusters', format: 'short', expectedStatus: 'answered', expectMatchRegex: /relational|cluster|nosql/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-12', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'misspelling', query: 'shardng and master slave replicaton', format: 'short', expectedStatus: 'answered', expectMatchRegex: /sharding|replication|master/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-13', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'misspelling', query: 'cypehr query language neo4j', format: 'short', expectedStatus: 'answered', expectMatchRegex: /cypher|neo4j|graph/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-14', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'misspelling', query: 'quorm consistency read write', format: 'short', expectedStatus: 'answered', expectMatchRegex: /quorum|consistency|write|read/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-15', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'multi_concept', query: 'Key value store buckets expiring keys and scaling', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /key.?value|bucket|expir|scal/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-16', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'multi_concept', query: 'Document database indexing schema flexibility and queries', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /document|index|schema/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-17', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'multi_concept', query: 'Graph database vs relational database for social networks', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /graph|relational/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-18', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'mark_specific', query: 'Explain polyglot persistence with example', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /polyglot/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-19', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'mark_specific', query: 'Explain eventual consistency and read-your-writes consistency', format: 'exam_ready', expectedStatus: 'answered', expectMatchRegex: /consistency|eventual/i, expectSubjectCode: '23CSEDE21' },
  { id: 'DMND-20', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'follow_up', query: 'Graph database model', format: 'short', expectedStatus: 'answered', expectMatchRegex: /graph/i, followUp: 'Step by step' },
  { id: 'DMND-21', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'follow_up', query: 'Document databases', format: 'detailed', expectedStatus: 'answered', expectMatchRegex: /document/i, followUp: 'Explain simply' },
  { id: 'DMND-22', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'missing_variant', query: 'Explain polyglot persistence', format: 'compare', expectedStatus: 'answered', expectMatchRegex: /polyglot/i, expectVariantNotice: true },
  { id: 'DMND-23', subjectId: null, scope: 'downloaded', kind: 'ambiguous', query: 'schema design', format: 'short', expectedStatus: 'ambiguous_or_answered' },
  { id: 'DMND-24', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'unsupported', query: 'Explain CRISPR Cas9 PAM sequence gene editing', format: 'short', expectedStatus: 'no_match' },
  { id: 'DMND-25', subjectId: 'dmnd-23csede21', scope: 'subject', kind: 'unsupported', query: 'Calculate Black Scholes call option implied volatility', format: 'detailed', expectedStatus: 'no_match' },
];

describe.each([{name:'legacy pinned',allPacks:legacyPacks},{name:'current published',allPacks:publishedPacks}])('Independent 100-Query ASK Retrieval Quality Benchmark ($name)', ({allPacks}) => {
  it('evaluates all 100 real queries across RM, BCST, BP & DMND and reports precision, abstention & latency', () => {
    expect(EVAL_CASES).toHaveLength(100);
    clearAskIndexCache();

    // Warm indexes once (real app warms per active subject)
    runAskQuery({ query: 'research', packs: allPacks, scope: 'downloaded', context: {}, format: 'instant' });

    const latencies: number[] = [];
    let answerableTotal = 0;
    let answerableCorrect = 0;
    let falsePositivesOnUnsupported = 0;
    let unsupportedTotal = 0;
    let followUpPassed = 0;
    let followUpTotal = 0;
    const failures: string[] = [];

    for (const tc of EVAL_CASES) {
      const res = runAskQuery({
        query: tc.query,
        packs: allPacks,
        scope: tc.scope,
        context: tc.subjectId ? { subjectId: tc.subjectId } : {},
        format: tc.format,
      });
      latencies.push(res.retrievalMs);

      if (tc.expectedStatus === 'no_match') {
        unsupportedTotal++;
        if (res.status !== 'no_match') {
          falsePositivesOnUnsupported++;
          failures.push(`${tc.id} (UNSUPPORTED FALSE POSITIVE): got "${res.answer?.canonicalTitle}"`);
        }
        continue;
      }

      if (tc.expectedStatus === 'ambiguous_or_answered') {
        answerableTotal++;
        if (res.status === 'ambiguous' || res.status === 'answered') {
          answerableCorrect++;
        } else {
          failures.push(`${tc.id} (AMBIGUOUS MISS): got ${res.status}`);
        }
        continue;
      }

      // Expected answered
      answerableTotal++;
      if (res.status !== 'answered' || !res.answer) {
        failures.push(`${tc.id} (MISS): "${tc.query}" -> ${res.status}`);
        continue;
      }

      const fullText = `${res.answer.canonicalTitle} ${res.answer.primaryText} ${res.answer.bullets.join(' ')} ${res.answer.formula ?? ''}`;
      const regexOk = tc.expectMatchRegex ? tc.expectMatchRegex.test(fullText) : true;
      const subjOk = tc.expectSubjectCode ? res.answer.source.subjectCode === tc.expectSubjectCode : true;
      const variantOk = tc.expectVariantNotice ? Boolean(res.answer.variantNotice) : true;

      if (regexOk && subjOk && variantOk) {
        answerableCorrect++;
      } else {
        failures.push(
          `${tc.id} (WRONG/MISMATCH): regexOk=${regexOk} subjOk=${subjOk} variantOk=${variantOk} got="${res.answer.canonicalTitle}" [${res.answer.source.subjectCode}]`
        );
      }

      if (tc.followUp) {
        followUpTotal++;
        const fu = resolveAskFollowUp({
          followUp: tc.followUp,
          session: {
            previousQuery: tc.query,
            currentAnswer: res.answer,
            context: tc.subjectId ? { subjectId: tc.subjectId } : {},
          },
          packs: allPacks,
          currentFormat: tc.format,
        });
        if (fu.handled && fu.response?.status === 'answered') {
          followUpPassed++;
        } else {
          failures.push(`${tc.id} (FOLLOW-UP FAIL): "${tc.followUp}"`);
        }
      }
    }

    const sortedLat = [...latencies].sort((a, b) => a - b);
    const p50 = sortedLat[Math.floor(sortedLat.length * 0.5)]!;
    const p95 = sortedLat[Math.floor(sortedLat.length * 0.95)]!;
    const maxLat = sortedLat[sortedLat.length - 1]!;

    const accuracyPct = Math.round((answerableCorrect / answerableTotal) * 1000) / 10;
    const abstentionPct = Math.round(((unsupportedTotal - falsePositivesOnUnsupported) / unsupportedTotal) * 1000) / 10;

    console.log('\n=== SPYLL ASK 100-QUERY EVALUATION REPORT ===');
    console.log(`Answerable accuracy: ${answerableCorrect}/${answerableTotal} (${accuracyPct}%)`);
    console.log(`Unsupported honest abstention: ${unsupportedTotal - falsePositivesOnUnsupported}/${unsupportedTotal} (${abstentionPct}%) | False positives: ${falsePositivesOnUnsupported}`);
    console.log(`Contextual follow-ups passed: ${followUpPassed}/${followUpTotal}`);
    console.log(`Warm retrieval latency: P50=${p50} ms | P95=${p95} ms | Max=${maxLat} ms (target < 100 ms)`);
    if (failures.length > 0) {
      console.log('Failures:\n  ' + failures.join('\n  '));
    }

    expect(falsePositivesOnUnsupported).toBe(0);
    expect(accuracyPct).toBeGreaterThanOrEqual(92);
    expect(p95).toBeLessThan(100);
  });
});


describe('Current published CAP source regression',()=>{
 it('answers a direct CAP doubt using reviewed supplementary evidence rather than only quorum intersection',()=>{
  const pack:SubjectPack=JSON.parse(fs.readFileSync(path.join(packsDir,'dmnd-23csede21/1.2.0/pack.json'),'utf8'));
  const result=runAskQuery({query:'What is CAP theorem in NoSQL?',packs:[pack],scope:'subject',context:{subjectId:pack.subject.id},format:'short'});
  expect(result.status).toBe('answered');
  expect(result.answer?.canonicalTitle).toBe('CAP theorem');
  expect(result.answer?.primaryText).toContain('partition tolerance');
  expect(result.answer?.source.reliabilityBadge).toBe('Reviewed supplementary');
  expect(result.answer?.source.provenance).toContain('ibm.com');
 });
});
