/**
 * Lightweight local search across downloaded academic packs.
 * Indexes subjects, modules, topics, questions, headers, definitions,
 * formulas, frameworks, glossary terms, and model answers completely offline.
 */
import type { SubjectPack } from '../schema/contentPack';

export type SearchResultKind = 'topic' | 'question' | 'formula' | 'glossary' | 'framework';

export interface SearchHit {
  id: string;
  kind: SearchResultKind;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  moduleNumber?: number;
  title: string;
  snippet: string;
  badge: string;
  route: string;
  score: number;
}

function makeSnippet(text: string, terms: string[], maxLen = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const lower = clean.toLowerCase();
  let pos = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx;
  }
  if (pos === -1 || pos < 40) return `${clean.slice(0, maxLen).trim()}…`;
  const start = Math.max(0, pos - 40);
  const end = Math.min(clean.length, start + maxLen);
  return `${start > 0 ? '…' : ''}${clean.slice(start, end).trim()}${end < clean.length ? '…' : ''}`;
}

function scoreField(haystack: string, terms: string[], weight: number): number {
  if (!haystack) return 0;
  const lower = haystack.toLowerCase();
  let score = 0;
  let matchedAll = true;
  for (const t of terms) {
    if (lower.includes(t)) {
      score += weight;
      if (lower.startsWith(t)) score += weight * 0.4;
    } else {
      matchedAll = false;
    }
  }
  if (matchedAll && terms.length > 1) score *= 1.35;
  return score;
}

export function searchDownloadedPacks(
  packs: SubjectPack[],
  rawQuery: string,
  options?: { subjectId?: string; limit?: number }
): SearchHit[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 2) return [];
  const terms = query.split(/\s+/).filter((t) => t.length >= 2);
  if (terms.length === 0) return [];

  const limit = options?.limit ?? 40;
  const hits: SearchHit[] = [];

  for (const pack of packs) {
    if (options?.subjectId && pack.subject.id !== options.subjectId) continue;
    const sid = pack.subject.id;
    const scode = pack.subject.code;
    const sname = pack.subject.name;

    for (const mod of pack.modules) {
      for (const topic of mod.topics) {
        const s =
          scoreField(topic.title, terms, 10) +
          scoreField(topic.headers.join(' '), terms, 5) +
          scoreField(topic.detailedExplanation, terms, 3) +
          scoreField(topic.example, terms, 2);
        if (s > 0) {
          hits.push({
            id: `t:${topic.id}`,
            kind: 'topic',
            subjectId: sid,
            subjectCode: scode,
            subjectName: sname,
            moduleNumber: mod.number,
            title: topic.title,
            snippet: makeSnippet(topic.detailedExplanation, terms),
            badge: `Module ${mod.number} · Topic`,
            route: `/subject/${sid}/module/${mod.number}?topic=${encodeURIComponent(topic.id)}`,
            score: s,
          });
        }
      }
    }

    for (const q of pack.questions) {
      const s =
        scoreField(q.question, terms, 9) +
        scoreField(q.headers.join(' '), terms, 5) +
        scoreField(q.id, terms, 8) +
        scoreField(q.modelAnswer, terms, 2.5);
      if (s > 0) {
        hits.push({
          id: `q:${q.id}`,
          kind: 'question',
          subjectId: sid,
          subjectCode: scode,
          subjectName: sname,
          moduleNumber: q.moduleNumber,
          title: q.question,
          snippet: makeSnippet(q.conciseAnswer || q.modelAnswer, terms),
          badge: `${q.marks}M · M${q.moduleNumber} · ${q.id}`,
          route: `/subject/${sid}/bank?q=${encodeURIComponent(q.id)}`,
          score: s,
        });
      }
    }

    for (const f of pack.formulas) {
      const s = scoreField(f.name, terms, 10) + scoreField(f.formula, terms, 6) + scoreField(f.note, terms, 3);
      if (s > 0) {
        hits.push({
          id: `f:${f.id}`,
          kind: 'formula',
          subjectId: sid,
          subjectCode: scode,
          subjectName: sname,
          title: `${f.name}: ${f.formula}`,
          snippet: f.note,
          badge: 'Formula',
          route: `/subject/${sid}/module/5?tab=formulas`,
          score: s,
        });
      }
    }

    for (const g of pack.glossary) {
      const s = scoreField(g.term, terms, 10) + scoreField(g.definition, terms, 4);
      if (s > 0) {
        hits.push({
          id: `g:${g.id}`,
          kind: 'glossary',
          subjectId: sid,
          subjectCode: scode,
          subjectName: sname,
          title: g.term,
          snippet: g.definition,
          badge: 'Definition',
          route: `/subject/${sid}/module/1?tab=formulas`,
          score: s,
        });
      }
    }

    for (const fw of pack.frameworks) {
      const s = scoreField(fw.title, terms, 9) + scoreField(fw.steps, terms, 4);
      if (s > 0) {
        hits.push({
          id: `fw:${fw.id}`,
          kind: 'framework',
          subjectId: sid,
          subjectCode: scode,
          subjectName: sname,
          title: fw.title,
          snippet: fw.steps,
          badge: 'Answer Framework',
          route: `/subject/${sid}/module/1?tab=formulas`,
          score: s,
        });
      }
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
