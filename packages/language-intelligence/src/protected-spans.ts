import type { ProtectedSpan } from './contracts';

export interface ProtectedText { text: string; spans: ProtectedSpan[] }
const patterns: Array<{ kind: ProtectedSpan['kind']; regex: RegExp }> = [
  { kind: 'code', regex: /```[\s\S]*?```|`[^`\n]+`/g },
  { kind: 'url', regex: /https?:\/\/[^\s)\]]+/g },
  { kind: 'citation', regex: /\[(?:\d+|[A-Z][A-Za-z]+\s+et\s+al\.?[,]?\s*\d{4})\]/g },
  { kind: 'formula', regex: /\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\)/g },
  { kind: 'identifier', regex: /\b(?:DOI:\s*\S+|ORCID:\s*\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b/gi },
];

export function extractProtectedSpans(text: string): ProtectedText {
  const candidates: ProtectedSpan[] = [];
  for (const { kind, regex } of patterns) {
    regex.lastIndex = 0;
    for (const match of text.matchAll(regex)) {
      const start = match.index ?? 0;
      candidates.push({ kind, start, end: start + match[0].length, value: match[0] });
    }
  }
  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const spans: ProtectedSpan[] = [];
  for (const candidate of candidates) {
    const previous = spans.at(-1);
    if (!previous || candidate.start >= previous.end) spans.push(candidate);
  }
  return { text, spans };
}

export function verifyProtectedSpans(original: string, translated: string, spans: readonly ProtectedSpan[]): boolean {
  return spans.every((span) => original.slice(span.start, span.end) === span.value && translated.includes(span.value));
}
