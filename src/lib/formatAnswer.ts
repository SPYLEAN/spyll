/**
 * Display-time academic answer formatter.
 * Gently cleans PDF soft-wrap multi-space indents and mid-sentence prose line breaks
 * so narrow mobile viewports and side-by-side result cards wrap like crisp textbooks,
 * WITHOUT altering wording, code snippets, JSON/Cypher examples, formulas, or aligned tables.
 */

const CODE_OR_TABLE_LINE =
  /(?:^\s*[{}\[\]();<>]|^\s*(?:const|let|var|function|import|export|return|if|else|for|while|app\.|router\.|db\.|MATCH|CREATE|RETURN|SELECT|INSERT|CREATE TABLE|npm|node|curl|GET|POST|PUT|DELETE|HTTP\/)|=>|===|\|\s+\S+\s+\||^[-=+|]{3,})/;

const LIST_OR_HEADER_START = /^(?:[•\-*–—►▪]|(?:\d+|[a-z])[.)]\s|[A-Z][A-Za-z0-9\s/&-]{1,36}:)/;

export function formatReadableAnswerText(text: string): string {
  if (!text || !text.includes('\n')) return text;
  const rawLines = text.split('\n');
  let looksLikeCodeBlock = 0;

  for (const l of rawLines) {
    if (CODE_OR_TABLE_LINE.test(l)) looksLikeCodeBlock++;
  }
  // If a substantial part of the answer is code or an ASCII table, preserve whitespace verbatim.
  if (looksLikeCodeBlock >= 3) {
    return text;
  }

  let insideFence = false;
  const cleaned = rawLines.map((line) => {
    if (line.trim().startsWith('```')) {
      insideFence = !insideFence;
      return line;
    }
    if (insideFence || CODE_OR_TABLE_LINE.test(line)) {
      return line;
    }
    if (/^\s{5,}\S/.test(line)) {
      const trimmed = line.trimStart();
      if (/^(?:[•\-*]|\d+[.)]|[a-z][.)])\s/i.test(trimmed)) {
        return `  ${trimmed}`;
      }
      return trimmed;
    }
    return line;
  });

  // Reflow prose-only mid-sentence PDF soft-wraps (never touches bullets, headers, blank lines, or code)
  const merged: string[] = [];
  for (const line of cleaned) {
    const trimmed = line.trim();
    if (merged.length === 0 || !trimmed) {
      merged.push(line);
      continue;
    }
    const prev = merged[merged.length - 1]!;
    const prevTrim = prev.trim();
    const prevEndsSentence = /[.!?:;)]$/.test(prevTrim);
    const currIsContinuation =
      /^[a-z(]/.test(trimmed) &&
      !LIST_OR_HEADER_START.test(trimmed) &&
      !CODE_OR_TABLE_LINE.test(line);

    if (prevTrim && !prevEndsSentence && currIsContinuation && !CODE_OR_TABLE_LINE.test(prev)) {
      merged[merged.length - 1] = `${prev.trimEnd()} ${trimmed}`;
    } else {
      merged.push(line);
    }
  }

  return merged.join('\n');
}
