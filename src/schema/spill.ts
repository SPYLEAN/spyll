/**
 * SPILL — Student Support, Feedback & Problem-Discovery Schema
 * Deterministic category routing, validation, sanitization, attachment limits,
 * and analytics aggregation (zero runtime AI).
 */
import { sanitizeAcademicText } from './contentPack.js';

export type SpillCategory =
  | 'academic_doubt'
  | 'incorrect_answer'
  | 'missing_material'
  | 'mock_exam_request'
  | 'website_feedback'
  | 'bug_report'
  | 'feature_request'
  | 'project_help'
  | 'hackathon_help'
  | 'technical_help'
  | 'student_life'
  | 'something_else';

export type SpillQueue =
  | 'academic_support'
  | 'content_verification'
  | 'development_issues'
  | 'product_roadmap'
  | 'future_opportunities'
  | 'general_feedback';

export type EcosystemPillar =
  | 'academics'
  | 'product'
  | 'projects'
  | 'hackathons'
  | 'technology'
  | 'careers'
  | 'entrepreneurship'
  | 'general';

export type SpillStatus =
  | 'received'
  | 'under_review'
  | 'more_info_needed'
  | 'planned'
  | 'in_progress'
  | 'resolved'
  | 'closed';

export type SpillPriority = 'low' | 'medium' | 'high' | 'urgent';

export type SpillConversionType =
  | 'academic_correction'
  | 'missing_material_request'
  | 'development_task'
  | 'feature_proposal'
  | 'educational_resource'
  | 'project_guide'
  | 'hackathon_resource';

export interface SpillCategoryDef {
  id: SpillCategory;
  label: string;
  queue: SpillQueue;
  queueLabel: string;
  ecosystem: EcosystemPillar;
  defaultPriority: SpillPriority;
  isAcademic: boolean;
  isTechnical: boolean;
  isOpportunity: boolean;
}

export const SPILL_CATEGORIES: SpillCategoryDef[] = [
  {
    id: 'academic_doubt',
    label: 'Academic doubt',
    queue: 'academic_support',
    queueLabel: 'Academic Support',
    ecosystem: 'academics',
    defaultPriority: 'medium',
    isAcademic: true,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'incorrect_answer',
    label: 'Incorrect answer or explanation',
    queue: 'content_verification',
    queueLabel: 'Content Verification',
    ecosystem: 'academics',
    defaultPriority: 'high',
    isAcademic: true,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'missing_material',
    label: 'Missing study material',
    queue: 'content_verification',
    queueLabel: 'Content Verification',
    ecosystem: 'academics',
    defaultPriority: 'high',
    isAcademic: true,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'mock_exam_request',
    label: 'Mock examination request',
    queue: 'academic_support',
    queueLabel: 'Academic Support',
    ecosystem: 'academics',
    defaultPriority: 'medium',
    isAcademic: true,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'website_feedback',
    label: 'Website feedback',
    queue: 'product_roadmap',
    queueLabel: 'Product Roadmap',
    ecosystem: 'product',
    defaultPriority: 'medium',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'bug_report',
    label: 'Report a bug',
    queue: 'development_issues',
    queueLabel: 'Development Issues',
    ecosystem: 'product',
    defaultPriority: 'high',
    isAcademic: false,
    isTechnical: true,
    isOpportunity: false,
  },
  {
    id: 'feature_request',
    label: 'Feature request',
    queue: 'product_roadmap',
    queueLabel: 'Product Roadmap',
    ecosystem: 'product',
    defaultPriority: 'medium',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: false,
  },
  {
    id: 'project_help',
    label: 'Project help',
    queue: 'future_opportunities',
    queueLabel: 'Future Opportunities',
    ecosystem: 'projects',
    defaultPriority: 'medium',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: true,
  },
  {
    id: 'hackathon_help',
    label: 'Hackathon help',
    queue: 'future_opportunities',
    queueLabel: 'Future Opportunities',
    ecosystem: 'hackathons',
    defaultPriority: 'medium',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: true,
  },
  {
    id: 'technical_help',
    label: 'Technical help',
    queue: 'future_opportunities',
    queueLabel: 'Future Opportunities',
    ecosystem: 'technology',
    defaultPriority: 'medium',
    isAcademic: false,
    isTechnical: true,
    isOpportunity: true,
  },
  {
    id: 'student_life',
    label: 'Student life suggestion',
    queue: 'general_feedback',
    queueLabel: 'General Feedback',
    ecosystem: 'careers',
    defaultPriority: 'low',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: true,
  },
  {
    id: 'something_else',
    label: 'Something else',
    queue: 'general_feedback',
    queueLabel: 'General Feedback',
    ecosystem: 'general',
    defaultPriority: 'low',
    isAcademic: false,
    isTechnical: false,
    isOpportunity: false,
  },
];

export const SPILL_STATUS_LABELS: Record<SpillStatus, string> = {
  received: 'Received',
  under_review: 'Under review',
  more_info_needed: 'More information needed',
  planned: 'Planned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const SPILL_CONVERSION_LABELS: Record<SpillConversionType, string> = {
  academic_correction: 'Academic content correction',
  missing_material_request: 'Missing material request',
  development_task: 'Development task',
  feature_proposal: 'Product feature proposal',
  educational_resource: 'New educational resource',
  project_guide: 'Project guide',
  hackathon_resource: 'Hackathon preparation resource',
};

export const ALLOWED_ATTACHMENT_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
]);

export const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_ATTACHMENTS_PER_SPILL = 2;

export interface SpillAttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64?: string; // Only for local draft / upload payload; stored in private bucket server-side
  storagePath?: string;
}

export interface SpillContextSnapshot {
  appVersion: string;
  currentPath: string;
  displayMode: 'light' | 'dark' | 'reading' | 'stress';
  deviceCategory: 'mobile' | 'tablet' | 'desktop';
  subjectId?: string;
  subjectCode?: string;
  moduleId?: string;
  moduleNumber?: number;
  topicId?: string;
  questionId?: string;
  contentVersion?: string;
  errorSummary?: string;
}

export interface SpillSubmissionPayload {
  clientSubmissionId: string;
  category: SpillCategory;
  message: string;
  isAnonymous: boolean;
  contactInfo?: string;
  projectBrief?: string;
  includeContext: boolean;
  context?: SpillContextSnapshot;
  attachments: SpillAttachmentMeta[];
  websiteHoneypot?: string; // Spam trap — must remain empty
}

export interface SpillAdminResponse {
  id: string;
  authorLabel: string;
  body: string;
  createdAt: string;
}

export interface SpillAdminNote {
  id: string;
  authorEmail: string;
  body: string;
  createdAt: string;
}

export interface SpillStatusHistoryEntry {
  status: SpillStatus;
  changedBy: string;
  note?: string;
  changedAt: string;
}

export interface SpillRecord {
  id: string;
  referenceCode: string;
  clientSubmissionId: string;
  statusToken?: string; // Held locally on student device for anonymous lookup
  category: SpillCategory;
  queue: SpillQueue;
  ecosystem: EcosystemPillar;
  priority: SpillPriority;
  status: SpillStatus;
  message: string;
  isAnonymous: boolean;
  contactInfo?: string;
  projectBrief?: string;
  context?: SpillContextSnapshot;
  attachments: SpillAttachmentMeta[];
  tags: string[];
  duplicateOf?: string;
  conversionType?: SpillConversionType;
  conversionNote?: string;
  responses: SpillAdminResponse[];
  internalNotes: SpillAdminNote[];
  statusHistory: SpillStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  deliveryMode: 'live' | 'local_sandbox';
}

export interface QueuedSpillDraft {
  clientSubmissionId: string;
  payload: SpillSubmissionPayload;
  savedAt: string;
  deliveryState: 'draft' | 'queued_offline' | 'backend_unavailable' | 'failed';
  lastError?: string;
  retryCount: number;
}

export interface SpillChangelogEntry {
  id: string;
  title: string;
  summary: string;
  category: SpillCategory;
  publishedAt: string;
  relatedCount: number;
  approved: boolean;
}

export function getCategoryDef(category: SpillCategory): SpillCategoryDef {
  return SPILL_CATEGORIES.find((c) => c.id === category) ?? SPILL_CATEGORIES[SPILL_CATEGORIES.length - 1]!;
}

/** Deterministic category-based routing (zero AI). */
export function routeSpillCategory(category: SpillCategory): {
  queue: SpillQueue;
  ecosystem: EcosystemPillar;
  defaultPriority: SpillPriority;
} {
  const def = getCategoryDef(category);
  return {
    queue: def.queue,
    ecosystem: def.ecosystem,
    defaultPriority: def.defaultPriority,
  };
}

export function validateSpillAttachment(att: Pick<SpillAttachmentMeta, 'name' | 'mimeType' | 'sizeBytes'>): {
  valid: boolean;
  error?: string;
} {
  if (!ALLOWED_ATTACHMENT_MIMES.has(att.mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type (${att.mimeType || 'unknown'}). Allowed: PNG, JPEG, WebP, PDF, TXT, MD.`,
    };
  }
  if (att.sizeBytes <= 0 || att.sizeBytes > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      error: `Attachment "${att.name}" exceeds the 2 MB limit.`,
    };
  }
  return { valid: true };
}

export function validateSpillPayload(raw: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: SpillSubmissionPayload;
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Submission must be a JSON object.'] };
  }
  const obj = raw as Partial<SpillSubmissionPayload>;

  // Honeypot spam prevention
  if (typeof obj.websiteHoneypot === 'string' && obj.websiteHoneypot.trim().length > 0) {
    return { valid: false, errors: ['Spam protection triggered.'] };
  }

  const validCatIds = new Set(SPILL_CATEGORIES.map((c) => c.id));
  if (!obj.category || !validCatIds.has(obj.category)) {
    errors.push('Please select a valid SPILL category.');
  }

  const cleanMsg = sanitizeAcademicText(obj.message ?? '');
  if (cleanMsg.length < 5) {
    errors.push('Please write at least 5 characters so we understand what happened.');
  }
  if (cleanMsg.length > 5000) {
    errors.push('Message exceeds the 5,000-character limit.');
  }

  const clientId = sanitizeAcademicText(obj.clientSubmissionId ?? '');
  if (!clientId || clientId.length < 8) {
    errors.push('Missing clientSubmissionId for duplicate protection.');
  }

  const attachments = Array.isArray(obj.attachments) ? obj.attachments : [];
  if (attachments.length > MAX_ATTACHMENTS_PER_SPILL) {
    errors.push(`Maximum ${MAX_ATTACHMENTS_PER_SPILL} attachments allowed per submission.`);
  }
  const cleanAttachments: SpillAttachmentMeta[] = [];
  for (const att of attachments.slice(0, MAX_ATTACHMENTS_PER_SPILL)) {
    const check = validateSpillAttachment(att);
    if (!check.valid) {
      errors.push(check.error!);
    } else {
      cleanAttachments.push({
        id: sanitizeAcademicText(att.id || `att-${Date.now()}`),
        name: sanitizeAcademicText(att.name).slice(0, 140),
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        dataBase64: att.dataBase64,
        storagePath: att.storagePath,
      });
    }
  }

  const isAnonymous = obj.isAnonymous !== false;
  const cleanContact = isAnonymous ? undefined : sanitizeAcademicText(obj.contactInfo ?? '').slice(0, 160) || undefined;
  const cleanProjectBrief = sanitizeAcademicText(obj.projectBrief ?? '').slice(0, 1500) || undefined;

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    sanitized: {
      clientSubmissionId: clientId,
      category: obj.category!,
      message: cleanMsg,
      isAnonymous,
      contactInfo: cleanContact,
      projectBrief: cleanProjectBrief,
      includeContext: Boolean(obj.includeContext),
      context: obj.includeContext && obj.context ? {
        appVersion: sanitizeAcademicText(obj.context.appVersion || '1.0.0'),
        currentPath: sanitizeAcademicText(obj.context.currentPath || '/'),
        displayMode: obj.context.displayMode || 'light',
        deviceCategory: obj.context.deviceCategory || 'desktop',
        subjectId: obj.context.subjectId ? sanitizeAcademicText(obj.context.subjectId) : undefined,
        subjectCode: obj.context.subjectCode ? sanitizeAcademicText(obj.context.subjectCode) : undefined,
        moduleId: obj.context.moduleId ? sanitizeAcademicText(obj.context.moduleId) : undefined,
        moduleNumber: typeof obj.context.moduleNumber === 'number' ? obj.context.moduleNumber : undefined,
        topicId: obj.context.topicId ? sanitizeAcademicText(obj.context.topicId) : undefined,
        questionId: obj.context.questionId ? sanitizeAcademicText(obj.context.questionId) : undefined,
        contentVersion: obj.context.contentVersion ? sanitizeAcademicText(obj.context.contentVersion) : undefined,
        errorSummary: obj.context.errorSummary ? sanitizeAcademicText(obj.context.errorSummary).slice(0, 300) : undefined,
      } : undefined,
      attachments: cleanAttachments,
    },
  };
}

export interface SpillInsightsSummary {
  totalSubmissions: number;
  unresolvedCount: number;
  resolvedCount: number;
  resolutionRatePct: number | null;
  byCategory: Array<{ category: SpillCategory; label: string; count: number }>;
  byQueue: Record<SpillQueue, number>;
  topSubjects: Array<{ subjectCode: string; count: number }>;
  mockExamRequests: number;
  technicalBugCount: number;
  featureRequestCount: number;
  projectHelpCount: number;
  hackathonHelpCount: number;
}

/** Computes real administrative SPILL Insights strictly from actual submissions (zero fabricated metrics). */
export function computeSpillInsights(records: SpillRecord[]): SpillInsightsSummary {
  const catCounts = new Map<SpillCategory, number>();
  const queueCounts: Record<SpillQueue, number> = {
    academic_support: 0,
    content_verification: 0,
    development_issues: 0,
    product_roadmap: 0,
    future_opportunities: 0,
    general_feedback: 0,
  };
  const subjCounts = new Map<string, number>();

  let resolvedCount = 0;
  let unresolvedCount = 0;

  for (const r of records) {
    catCounts.set(r.category, (catCounts.get(r.category) ?? 0) + 1);
    queueCounts[r.queue] = (queueCounts[r.queue] ?? 0) + 1;
    if (r.status === 'resolved' || r.status === 'closed') {
      resolvedCount++;
    } else {
      unresolvedCount++;
    }
    const sc = r.context?.subjectCode;
    if (sc) subjCounts.set(sc, (subjCounts.get(sc) ?? 0) + 1);
  }

  const byCategory = [...catCounts.entries()]
    .map(([category, count]) => ({ category, label: getCategoryDef(category).label, count }))
    .sort((a, b) => b.count - a.count);

  const topSubjects = [...subjCounts.entries()]
    .map(([subjectCode, count]) => ({ subjectCode, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalSubmissions: records.length,
    unresolvedCount,
    resolvedCount,
    resolutionRatePct: records.length > 0 ? Math.round((resolvedCount / records.length) * 100) : null,
    byCategory,
    byQueue: queueCounts,
    topSubjects,
    mockExamRequests: catCounts.get('mock_exam_request') ?? 0,
    technicalBugCount: catCounts.get('bug_report') ?? 0,
    featureRequestCount: catCounts.get('feature_request') ?? 0,
    projectHelpCount: catCounts.get('project_help') ?? 0,
    hackathonHelpCount: catCounts.get('hackathon_help') ?? 0,
  };
}

export function generateSpillReferenceCode(seedDate = new Date()): string {
  const year = seedDate.getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `SPL-${year}-${suffix}`;
}
